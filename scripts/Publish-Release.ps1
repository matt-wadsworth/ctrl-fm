<#
.SYNOPSIS
Publishes a staged CTRL 27 release to the public releases repo.

.DESCRIPTION
Run this from the releases repo after Prepare-Release.ps1 and
Package-Release.ps1 have staged dist/<version> in the skin source repo.

It hashes the staged files, compares them with the manifest that is live now,
writes and signs the new manifest, uploads only the assets that changed, and
commits channels/stable.json last. The manual ZIPs go on the v<version>
release. The files the app downloads go on a separate files-<version> release,
so the release people browse stays short.
The release goes live for app users only at that final commit.

It refuses to publish when styles/TESTING.uss has active rules, when a bundle
has no baseline, or when the signed manifest does not verify against the key
built into the app.

.EXAMPLE
./scripts/Publish-Release.ps1 -Version 1.2.0 -GameBuild 27.1.1 -DryRun

.EXAMPLE
./scripts/Publish-Release.ps1 -Version 1.1.0 -GameBuild 27.1.1 -Date 2026-11-28 -HistoryVersion 1.0.0
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidatePattern('\A[0-9]+\.[0-9]+\.[0-9]+\z')]
    [string]$Version,

    # The game build this release supports. It needs a recorded baseline.
    [Parameter(Mandatory)]
    [ValidatePattern('\A[0-9]+(\.[0-9]+)*\z')]
    [string]$GameBuild,

    # Release date as YYYY-MM-DD. Defaults to today.
    [ValidatePattern('\A[0-9]{4}-[0-9]{2}-[0-9]{2}\z')]
    [string]$Date,

    # Platforms to publish. A platform left out is not in the manifest, so the
    # app tells its users the release does not support them yet. Its staged
    # bundles need no baseline. Publish the same version again without this
    # to add the platform later.
    [ValidateSet('Win', 'Mac')]
    [string[]]$Platform = @('Win', 'Mac'),

    # Ignore the manifest that is live now, so every file is uploaded again
    # and nothing points at an older release. For repairing a release.
    [switch]$Fresh,

    # Older staged releases to list in the manifest history, so the app
    # recognises files they left behind. Only needed for releases that were
    # never published through this script.
    [string[]]$HistoryVersion = @(),

    # Oldest CTRL Companion version that can install this release.
    [string]$MinApp = '0.1.0',

    [string]$SkinRoot,
    [string]$Repo = 'matt-wadsworth/ctrl-fm',

    # The website repo. Defaults to CTRL_SITE_REPO, then ../ctrl-fm-site.
    [string]$SiteRoot,

    # Leave the website alone.
    [switch]$SkipSite,

    # The manifest signing key. It must never be inside a repo.
    [string]$KeyPath = (Join-Path $HOME '.ctrl-fm/keys/manifest.key'),

    # Build, sign and verify the manifest, then stop. Nothing is uploaded and
    # no file in channels/ is changed.
    [switch]$DryRun
)

. (Join-Path $PSScriptRoot 'Common.ps1')

$skin = Get-SkinRoot -SkinRoot $SkinRoot
$dist = Join-Path $skin "dist/$Version"
if (-not (Test-Path -LiteralPath $dist -PathType Container)) {
    throw "No staged release at '$dist'. Run Prepare-Release.ps1 and Package-Release.ps1 in the skin source repo first."
}
if (-not (Test-Path -LiteralPath $KeyPath -PathType Leaf)) {
    throw "No signing key at '$KeyPath'. Pass -KeyPath."
}
if (-not $Date) {
    $Date = (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd')
}

if (-not $SkipSite) {
    if (-not $SiteRoot) {
        $SiteRoot = if ($env:CTRL_SITE_REPO) { $env:CTRL_SITE_REPO } else { Join-Path (Split-Path -Parent $RepoRoot) 'ctrl-fm-site' }
    }
    if (-not (Test-Path -LiteralPath (Join-Path $SiteRoot 'scripts/sync-release.mjs') -PathType Leaf)) {
        throw "No website repo at '$SiteRoot'. Pass -SiteRoot, set CTRL_SITE_REPO, or pass -SkipSite."
    }
}

# Pulls the release into the website and checks that it builds. The sync reads
# channels/stable.json, or the dry run's manifest, for the game version.
function Sync-Site {
    Push-Location $SiteRoot
    try {
        $env:CTRL_SKIN_SOURCE = $skin
        $env:CTRL_RELEASES_REPO = $RepoRoot
        & npm run --silent sync
        if ($LASTEXITCODE -ne 0) { throw 'The website sync failed.' }
        & npm run --silent build
        if ($LASTEXITCODE -ne 0) { throw 'The website does not build with this release.' }
    }
    finally {
        Pop-Location
    }
}

$cli = Get-CtrlCli -Rebuild
$work = Join-Path $RepoRoot ".publish/$Version"
if (Test-Path -LiteralPath $work) {
    Remove-Item -LiteralPath $work -Recurse -Force
}
New-Item -ItemType Directory -Path $work | Out-Null

$live = Join-Path $RepoRoot 'channels/stable.json'
$manifest = Join-Path $work 'stable.json'
$uploadsFile = Join-Path $work 'uploads.json'
$changelog = Join-Path $skin 'CHANGELOG.md'

# 1. Build the manifest from the staged files.
$arguments = @(
    'build-manifest',
    '--version', $Version,
    '--date', $Date,
    '--repo', $Repo,
    '--min-app', $MinApp,
    '--dist', $dist,
    '--work-dir', $work,
    '--baselines', (Join-Path $RepoRoot 'baselines'),
    '--changelog', $changelog,
    '--out', $manifest,
    '--uploads', $uploadsFile
)
foreach ($build in $GameBuild) {
    $arguments += @('--game-build', $build)
}
foreach ($name in $Platform) {
    $arguments += @('--platform', $name.ToLowerInvariant())
}
if (-not $Fresh -and (Test-Path -LiteralPath $live -PathType Leaf)) {
    $arguments += @('--previous', $live)
}
foreach ($old in $HistoryVersion) {
    $oldDist = Join-Path $skin "dist/$old"
    if (-not (Test-Path -LiteralPath $oldDist -PathType Container)) {
        throw "No staged release for history version $old at '$oldDist'."
    }
    $arguments += @('--history', "$old=$oldDist")
}
Invoke-Cli -Cli $cli @arguments

# 2. Sign it, then check it the way the app will.
Invoke-Cli -Cli $cli sign $manifest --key $KeyPath
Invoke-Cli -Cli $cli verify $manifest

$uploads = @(Get-Content -LiteralPath $uploadsFile -Raw | ConvertFrom-Json)
Write-Host ''
foreach ($group in $uploads | Group-Object tag) {
    Write-Host "Assets to upload to $($group.Name):"
    foreach ($upload in $group.Group) {
        Write-Host ('  {0,-70} {1,8:N1} MB' -f $upload.name, ($upload.size / 1MB))
    }
}

if ($DryRun) {
    if (-not $SkipSite) {
        Write-Host ''
        Write-Host "Updating the website in $SiteRoot (not committed):"
        Sync-Site
    }
    Write-Host ''
    Write-Host "Dry run. The signed manifest is at $manifest. Nothing was uploaded."
    if (-not $SkipSite) {
        Write-Host "The website files are updated locally. Preview with: npm run preview, in $SiteRoot"
    }
    return
}

# 3. Create the release and upload what changed.
Push-Location $RepoRoot
try {
    & gh auth status | Out-Null
    if ($LASTEXITCODE -ne 0) {
        throw 'gh is not signed in. Run: gh auth login'
    }
    if (& git status --porcelain -- channels CHANGELOG.md) {
        throw 'channels/ or CHANGELOG.md has uncommitted changes. Commit or discard them first.'
    }

    # Release notes: this version's changelog section, then the checksums.
    $section = [regex]::Match(
        (Get-Content -LiteralPath $changelog -Raw),
        "(?ms)^## \[?$([regex]::Escape($Version))\]?.*?\r?\n(.*?)(?=^## |\z)"
    ).Groups[1].Value.Trim()
    $notes = @($section, '', '## SHA-256', '', '```')
    # gh names an asset after its file, so give each file its asset name.
    $assetDir = Join-Path $work 'assets'
    New-Item -ItemType Directory -Path $assetDir | Out-Null
    $mainTag = "v$Version"
    $filesTag = "files-$Version"
    $byTag = @{ $mainTag = @(); $filesTag = @() }
    foreach ($upload in $uploads) {
        $link = Join-Path $assetDir $upload.name
        try {
            New-Item -ItemType HardLink -Path $link -Target $upload.path -ErrorAction Stop | Out-Null
        }
        catch {
            Copy-Item -LiteralPath $upload.path -Destination $link
        }
        # The release people browse lists checksums for the manual ZIPs only.
        if ($upload.tag -eq $mainTag) {
            $notes += '{0}  {1}' -f (Get-FileHash -LiteralPath $link -Algorithm SHA256).Hash.ToLowerInvariant(), $upload.name
        }
        $byTag[$upload.tag] += $link
    }
    $notes += '```'
    $notesFile = Join-Path $work 'notes.md'
    Set-Content -LiteralPath $notesFile -Value $notes -Encoding utf8
    $filesNotes = Join-Path $work 'files-notes.md'
    Set-Content -LiteralPath $filesNotes -Encoding utf8 -Value @(
        "The files CTRL Companion downloads for CTRL 27 $Version. They are checked against the signed manifest before anything is installed.",
        '',
        "To install by hand, use the ZIPs on [$mainTag](https://github.com/$Repo/releases/tag/$mainTag) instead."
    )

    # The app's files first, so the manual release is the newest on the page.
    function Publish-Assets {
        param([string]$Tag, [string]$Title, [string]$Notes, [string[]]$Files, [string[]]$Flags = @())
        & gh release view $Tag --repo $Repo *> $null
        if ($LASTEXITCODE -ne 0) {
            if (-not $Files) { return }
            & gh release create $Tag --repo $Repo --title $Title --notes-file $Notes @Flags
            if ($LASTEXITCODE -ne 0) { throw "Could not create release $Tag." }
        }
        else {
            # Skip files the release already holds unchanged, so publishing a
            # version again never takes a download offline to replace it.
            $held = @{}
            foreach ($asset in (& gh release view $Tag --repo $Repo --json assets | ConvertFrom-Json).assets) {
                $held[$asset.name] = $asset.digest
            }
            $Files = @($Files | Where-Object {
                    $digest = $held[(Split-Path -Leaf $_)]
                    -not $digest -or $digest -ne ('sha256:' + (Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLowerInvariant())
                })
        }
        if ($Files) {
            & gh release upload $Tag @Files --repo $Repo --clobber
            if ($LASTEXITCODE -ne 0) { throw 'Upload failed. Run the script again: finished uploads are replaced, not duplicated.' }
        }
    }
    Publish-Assets -Tag $filesTag -Title "CTRL 27 $Version app files" -Notes $filesNotes -Files $byTag[$filesTag] -Flags '--latest=false'
    Publish-Assets -Tag $mainTag -Title "CTRL 27 $Version" -Notes $notesFile -Files $byTag[$mainTag]

    # 4. Switch the release on. This commit is what the app sees.
    Copy-Item -LiteralPath $manifest -Destination $live -Force
    Copy-Item -LiteralPath "$manifest.sig" -Destination "$live.sig" -Force
    Copy-Item -LiteralPath $changelog -Destination (Join-Path $RepoRoot 'CHANGELOG.md') -Force
    & git add -- channels/stable.json channels/stable.json.sig CHANGELOG.md
    & git commit -m "release: publish ctrl 27 $Version"
    if ($LASTEXITCODE -ne 0) { throw 'Could not commit the manifest.' }
    & git push
    if ($LASTEXITCODE -ne 0) { throw 'The manifest is committed but not pushed. Run: git push' }
}
finally {
    Pop-Location
}

Write-Host ''
Write-Host "CTRL 27 $Version is live on the stable channel."

# 5. The website, last, so it never offers a release the app cannot see yet.
# Only the synced files are committed, so other work in the site repo is left alone.
# The site is then deployed, unless that would put uncommitted work live.
if (-not $SkipSite) {
    Write-Host ''
    Write-Host "Updating the website in ${SiteRoot}:"
    Sync-Site
    Push-Location $SiteRoot
    try {
        $synced = @('src/content/CHANGELOG.md', 'src/data/sync.json')
        & git add -- @synced
        & git diff --cached --quiet -- @synced
        if ($LASTEXITCODE -eq 0) {
            Write-Host 'The website already shows this release.'
        }
        else {
            & git commit -m "release: ctrl 27 $Version" -- @synced
            if ($LASTEXITCODE -ne 0) { throw 'Could not commit the website update. The skin release is live.' }
            & git push
            if ($LASTEXITCODE -ne 0) { throw "The website update is committed but not pushed. Run git push in $SiteRoot." }
            Write-Host 'The website update is pushed.'
        }

        # Deploy, so the site offers the release now. The deploy uploads the
        # working tree, so it is skipped when that holds unfinished work.
        if (& git status --porcelain) {
            Write-Warning "The website repo has uncommitted changes, so it was not deployed. Run npm run deploy in $SiteRoot when they are ready."
        }
        else {
            & npm run --silent deploy
            if ($LASTEXITCODE -ne 0) { throw "The website did not deploy. The skin release is live. Run npm run deploy in $SiteRoot." }
            Write-Host 'The website is deployed.'
        }
    }
    finally {
        Pop-Location
    }
}

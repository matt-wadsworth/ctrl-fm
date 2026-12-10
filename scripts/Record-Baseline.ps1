<#
.SYNOPSIS
Hashes the clean bundles of a verified game install.

.DESCRIPTION
CTRL Companion only replaces a game bundle when it matches the exact original a
patch was built from. This script records those originals for one game build
on one platform, as baselines/<game build>/<platform>.json.

Run it after every game update, on each platform, BEFORE patching any bundle.
In Steam, use Verify integrity of game files first so every bundle is clean.
The script refuses to record a file it recognises as a CTRL 27 bundle.

The game build is read from the game files, so it does not need typing.

.EXAMPLE
./scripts/Record-Baseline.ps1

.EXAMPLE
./scripts/Record-Baseline.ps1 -GameDir '/Applications/Football Manager 27.app'

.EXAMPLE
./scripts/Record-Baseline.ps1 -GameBuild 27.1.1
#>
[CmdletBinding()]
param(
    # The game build, such as 27.1.1. It names the baseline folder and is
    # listed in the manifest as a supported build. Read from the game files
    # when omitted. The app compares it with the version each user has, so it
    # must be the version the game itself reports.
    [ValidatePattern('\A[0-9]+(\.[0-9]+)*\z')]
    [string]$GameBuild,

    # The game folder (Windows) or the game app (macOS). Detected when omitted.
    [string]$GameDir,

    [ValidateSet('Win', 'Mac')]
    [string]$Platform,

    # Only bundles whose names start with one of these are hashed. The skin
    # patches UI bundles and settings_assets_all.bundle.
    [string[]]$Prefix = @('ui-', 'settings_'),

    # Replace an existing baseline for this build and platform.
    [switch]$Force
)

. (Join-Path $PSScriptRoot 'Common.ps1')

if (-not $Platform) {
    $Platform = if ($IsMacOS) { 'Mac' } else { 'Win' }
}
$key = $Platform.ToLowerInvariant()
# Rebuild so the tool always matches the source. An unchanged build is quick.
$cli = Get-CtrlCli -Rebuild

if (-not $GameDir) {
    # Ask the engine where the game is. This reads nothing but folder names.
    $snapshot = & $cli status --json --platform $key 2>$null | ConvertFrom-Json
    if (-not $snapshot.game) {
        throw 'Football Manager 27 was not found. Pass -GameDir.'
    }
    $GameDir = $snapshot.game.root
}

$bundleDir = if ($key -eq 'mac') {
    Join-Path $GameDir 'Contents/Resources/Data/StreamingAssets/aa/StandaloneOSX'
}
else {
    Join-Path $GameDir 'fm_Data/StreamingAssets/aa/StandaloneWindows64'
}
if (-not (Test-Path -LiteralPath $bundleDir -PathType Container)) {
    throw "No bundle folder at '$bundleDir'. Check -GameDir points at the game."
}

$detected = & $cli game-version --game-dir $GameDir --platform $key 2>$null
if ($LASTEXITCODE -ne 0) { $detected = $null }
if (-not $GameBuild) {
    if (-not $detected) {
        throw 'The game build could not be read from the game files. Pass -GameBuild, such as 27.1.1.'
    }
    $GameBuild = $detected
    Write-Host "Game build $GameBuild"
}
elseif ($detected -and $detected -ne $GameBuild) {
    Write-Warning "The game files report build $detected, not $GameBuild. The app tells users on $detected that their game is unsupported unless the manifest lists $detected."
}

$out = Join-Path $RepoRoot "baselines/$GameBuild/$key.json"
if ((Test-Path -LiteralPath $out) -and -not $Force) {
    throw "A baseline already exists at '$out'. A baseline should be recorded once, from clean files. Pass -Force only if the first recording was wrong."
}

$arguments = @(
    'baseline',
    '--bundle-dir', $bundleDir,
    '--game-build', $GameBuild,
    '--platform', $key,
    '--out', $out
)
foreach ($p in $Prefix) {
    $arguments += @('--prefix', $p)
}
# The published manifest lists every CTRL 27 hash, which lets the engine
# refuse an install that is not clean.
$published = Join-Path $RepoRoot 'channels/stable.json'
if (Test-Path -LiteralPath $published -PathType Leaf) {
    $arguments += @('--known', $published)
}
else {
    Write-Warning 'No published manifest yet, so the script cannot check these are clean files. Make sure Steam has verified the game files.'
}

Write-Host "Hashing bundles in $bundleDir"
Invoke-Cli -Cli $cli @arguments
Write-Host "Commit $out, then patch and stage the release."

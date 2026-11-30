# Shared helpers for the release scripts. Dot-source this file.

$ErrorActionPreference = 'Stop'

$script:RepoRoot = Split-Path -Parent $PSScriptRoot

function Get-SkinRoot {
    # The skin source repo. Pass -SkinRoot, set CTRL_SKIN_SOURCE, keep it beside
    # this repo as ctrl-fm-skin, or keep it checked out as the ctrl-27 folder in
    # the game's skins folder.
    param([string]$SkinRoot)

    $candidates = @($SkinRoot, $env:CTRL_SKIN_SOURCE)
    $candidates += Join-Path (Split-Path -Parent $script:RepoRoot) 'ctrl-fm-skin'
    $relative = 'Sports Interactive/Football Manager 27/skins/ctrl-27'
    if ($IsMacOS) {
        $candidates += Join-Path $HOME "Library/Application Support/$relative"
    }
    else {
        $candidates += Join-Path ([Environment]::GetFolderPath('MyDocuments')) $relative
    }
    foreach ($candidate in $candidates | Where-Object { $_ }) {
        if (Test-Path -LiteralPath (Join-Path $candidate 'skin.json') -PathType Leaf) {
            return (Resolve-Path -LiteralPath $candidate).Path
        }
    }
    throw 'The skin source repo was not found. Pass -SkinRoot or set CTRL_SKIN_SOURCE.'
}

function Get-CtrlCli {
    # Path to ctrl-cli. It is built on first use and whenever -Rebuild is set.
    param([switch]$Rebuild)

    $name = if ($IsWindows -or $env:OS -eq 'Windows_NT') { 'ctrl-cli.exe' } else { 'ctrl-cli' }
    $path = Join-Path $script:RepoRoot "app/target/release/$name"
    if ($Rebuild -or -not (Test-Path -LiteralPath $path -PathType Leaf)) {
        Write-Host 'Building ctrl-cli...'
        & cargo build --release --package ctrl-cli --manifest-path (Join-Path $script:RepoRoot 'app/Cargo.toml')
        if ($LASTEXITCODE -ne 0) {
            throw 'ctrl-cli did not build. Check that Rust is installed, then try again.'
        }
    }
    return $path
}

function Invoke-Cli {
    # Runs ctrl-cli and stops the script if it fails.
    param([Parameter(Mandatory)][string]$Cli, [Parameter(ValueFromRemainingArguments)][string[]]$Arguments)

    & $Cli @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "ctrl-cli $($Arguments[0]) failed. Nothing was published."
    }
}

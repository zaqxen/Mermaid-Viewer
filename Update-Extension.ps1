#requires -Version 5.1
<#
.SYNOPSIS
Build, validate, package and install zaqxen Merkdown — Markdown & Mermaid Preview into local VS Code.
.EXAMPLE
.\Update-Extension.ps1
.EXAMPLE
.\Update-Extension.ps1 -NodePath 'C:\Program Files\nodejs\node.exe' -RefreshDependencies
#>
[CmdletBinding()]
param(
    [string]$NodePath,
    [string]$CodePath,
    [switch]$RefreshDependencies
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$minimumNode = [Version]'22.12.0'

function Get-NodeVersion([string]$Candidate) {
    if (-not (Test-Path -LiteralPath $Candidate -PathType Leaf)) { return $null }
    try {
        $versionText = & $Candidate --version 2>$null
        if ($LASTEXITCODE -eq 0 -and $versionText -match '^v(\d+\.\d+\.\d+)') {
            return [Version]$Matches[1]
        }
    } catch { return $null }
    return $null
}

function Invoke-Step([string]$Label, [string]$Executable, [string[]]$Arguments) {
    Write-Host "`n$Label" -ForegroundColor Cyan
    & $Executable @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$Label failed (exit $LASTEXITCODE). Installation stopped." }
}

# Prefer the installed runtime. Reuse a previously downloaded project-local
# Node runtime when this machine's default Node is too old; never change NVM.
if ($NodePath) {
    $NodePath = (Resolve-Path -LiteralPath $NodePath).Path
    $nodeVersion = Get-NodeVersion $NodePath
    if (-not $nodeVersion -or $nodeVersion -lt $minimumNode) { throw 'Node.js 22.12 or newer is required. Supply a suitable -NodePath.' }
} else {
    $candidates = @()
    $nodeCommand = Get-Command node -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($nodeCommand) { $candidates += $nodeCommand.Source }
    $cachedNodes = Get-ChildItem -Path (Join-Path $projectRoot '.npm-cache\_npx\*\node_modules\node\bin\node.exe') -File -ErrorAction SilentlyContinue
    foreach ($cachedNode in $cachedNodes) { $candidates += $cachedNode.FullName }
    foreach ($candidate in $candidates) {
        $candidateVersion = Get-NodeVersion $candidate
        if ($candidateVersion -and $candidateVersion -ge $minimumNode) { $NodePath = $candidate; $nodeVersion = $candidateVersion; break }
    }
    if (-not $NodePath) { throw 'Install Node.js 22.12 or newer, or supply -NodePath pointing to node.exe.' }
}

if ($CodePath) {
    $CodePath = (Resolve-Path -LiteralPath $CodePath).Path
} else {
    $codeCommand = Get-Command code -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($codeCommand) { $CodePath = $codeCommand.Source }
    elseif ($env:LOCALAPPDATA) {
        $CodePath = Join-Path $env:LOCALAPPDATA 'Programs\Microsoft VS Code\bin\code.cmd'
    }
    if (-not $CodePath -or -not (Test-Path -LiteralPath $CodePath -PathType Leaf)) { throw 'VS Code CLI was not found. Add code to PATH or supply -CodePath.' }
}

$oldPath = $env:PATH
$oldBrowserPath = $env:PLAYWRIGHT_BROWSERS_PATH
Push-Location -LiteralPath $projectRoot
try {
    $env:PATH = (Split-Path -Parent $NodePath) + [IO.Path]::PathSeparator + $oldPath
    $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $projectRoot '.browsers'
    $manifest = Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json
    $extensionId = "$($manifest.publisher).$($manifest.name)"
    $packageName = "$($manifest.name)-$($manifest.version).vsix"
    if ([IO.Path]::GetFileName($packageName) -ne $packageName) { throw 'Invalid extension package filename.' }
    $packagePath = Join-Path $projectRoot $packageName
    Write-Host "Updating $($manifest.displayName) $($manifest.version) using Node $nodeVersion"

    if ($RefreshDependencies -or -not (Test-Path -LiteralPath 'node_modules\@vscode\vsce\package.json')) {
        $npmCommand = Get-Command npm.cmd -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
        if (-not $npmCommand) { throw 'npm.cmd was not found. Install npm alongside Node.js.' }
        $npmCli = Join-Path (Split-Path -Parent $npmCommand.Source) 'node_modules\npm\bin\npm-cli.js'
        if (-not (Test-Path -LiteralPath $npmCli)) { throw 'npm-cli.js was not found beside npm.cmd.' }
        Invoke-Step 'Installing locked dependencies' $NodePath @($npmCli, 'ci', '--cache', '.npm-cache', '--prefer-offline', '--no-audit', '--no-fund')
    }

    Invoke-Step 'Checking TypeScript' $NodePath @('node_modules/typescript/bin/tsc', '--noEmit')
    Invoke-Step 'Preparing local test browser' $NodePath @('node_modules/playwright/cli.js', 'install', 'chromium')
    Invoke-Step 'Rendering extension icon' $NodePath @('scripts/build-icon.mjs')
    Invoke-Step 'Building extension' $NodePath @('scripts/build.mjs')
    Invoke-Step 'Running source and extension tests' $NodePath @('--test', 'tests/document.test.cjs', 'tests/extension.test.cjs')
    Invoke-Step 'Running browser checks' $NodePath @('node_modules/@playwright/test/cli.js', 'test')

    if (Test-Path -LiteralPath $packagePath) {
        $archiveDirectory = Join-Path $projectRoot 'artifacts\releases'
        New-Item -ItemType Directory -Path $archiveDirectory -Force | Out-Null
        $archiveName = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fff') + '-' + $packageName
        Copy-Item -LiteralPath $packagePath -Destination (Join-Path $archiveDirectory $archiveName)
    }
    Invoke-Step 'Packaging extension' $NodePath @('scripts/package.mjs')
    if (-not (Test-Path -LiteralPath $packagePath -PathType Leaf)) { throw 'Packaging did not produce the expected VSIX.' }

    # The Details tab cannot resolve relative README image paths inside a VSIX.
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $archive = [IO.Compression.ZipFile]::OpenRead($packagePath)
    try {
        $readmeEntry = $archive.GetEntry('extension/README.md')
        if (-not $readmeEntry) { throw 'The package is missing its README.' }
        $reader = [IO.StreamReader]::new($readmeEntry.Open())
        try { $readmeText = $reader.ReadToEnd() } finally { $reader.Dispose() }
        foreach ($image in [regex]::Matches($readmeText, '!\[[^\]]*\]\(([^)\s]+)\)')) {
            if ($image.Groups[1].Value -notmatch '^https://') { throw "Unresolved Details image URL: $($image.Groups[1].Value)" }
        }
    } finally { $archive.Dispose() }
    Write-Host 'Verified packaged Details image URLs.'

    # Force is intentional: source changes must install even without a version bump.
    Invoke-Step 'Installing into VS Code' $CodePath @('--install-extension', $packagePath, '--force')
    $installed = @(& $CodePath --list-extensions --show-versions)
    if ($LASTEXITCODE -ne 0 -or $installed -notcontains "$extensionId@$($manifest.version)") { throw 'VS Code did not confirm the installed extension version.' }
    Write-Host "`nInstalled $($manifest.displayName) $($manifest.version)." -ForegroundColor Green
    Write-Host 'In VS Code, run Developer: Reload Window, then reopen the preview to load the updated code.'
} finally {
    $env:PATH = $oldPath
    $env:PLAYWRIGHT_BROWSERS_PATH = $oldBrowserPath
    Pop-Location
}

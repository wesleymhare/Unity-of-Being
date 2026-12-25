# Every check in one command, from anywhere:  powershell -NoProfile -ExecutionPolicy Bypass -File data\check.ps1
# Add -Build to also run the production build. Uses node if it is on PATH, else GitHub Desktop's Electron as Node.
param([switch]$Build)
$ErrorActionPreference = 'Continue'
Set-Location (Join-Path $PSScriptRoot '..')

$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
    $node = Get-ChildItem "$env:LOCALAPPDATA\GitHubDesktop\app-*\GitHubDesktop.exe" -ErrorAction SilentlyContinue |
        Sort-Object { [version]($_.Directory.Name -replace '^app-', '' -replace '-.*$', '') } |
        Select-Object -Last 1 -ExpandProperty FullName
    $env:ELECTRON_RUN_AS_NODE = '1'
}
if (-not $node) { Write-Host 'No Node and no GitHub Desktop found.'; exit 1 }
$python = "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe"
if (-not (Test-Path $python)) { $python = 'python' }

$failed = @()
function Invoke-Check($name, $exe, $arguments) {
    Write-Host "== $name"
    # Piping makes PowerShell wait for Electron, which is a windowed program, and gives its exit code.
    & $exe @arguments | Out-Host
    if ($LASTEXITCODE -ne 0) { $script:failed += $name }
}

Invoke-Check 'types' 'node_modules\@typescript\typescript-win32-x64\lib\tsc.exe' @('--noEmit')
foreach ($t in 'tiles', 'conquest', 'occupation', 'happiness', 'yields', 'fill', 'map-conquest', 'history-eras', 'painted', 'street', 'game', 'era-packs', 'march', 'grand', 'shared-world', 'sprawl', 'deep', 'descent') {
    Invoke-Check "test-$t" $node @("data\test-$t.mjs")
}
Invoke-Check 'research' $python @('-m', 'unittest', 'discover', '-s', 'data\research', '-p', 'test_*.py')
if ($Build) { Invoke-Check 'build' $node @('node_modules\vite\bin\vite.js', 'build') }

if ($failed.Count) { Write-Host "FAILED: $($failed -join ', ')"; exit 1 }
Write-Host 'All checks passed.'

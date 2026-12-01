$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
Write-Host "=== SpriteForge Studio: One-Time Setup & Desktop Build ===" -ForegroundColor Cyan

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    Write-Warning "winget not found. Ensure Rust, Node.js, and MSVC Build Tools are installed."
} else {
    if (-not (Get-Command cargo -ErrorAction SilentlyContinue)) {
        Write-Host "[1/3] Installing Rust..." -ForegroundColor Yellow
        winget install --id Rustlang.Rustup -e --accept-package-agreements --accept-source-agreements
        $env:PATH += ";$env:USERPROFILE\.cargo\bin"
    }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        Write-Host "[2/3] Installing Node.js LTS..." -ForegroundColor Yellow
        winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements
        $env:PATH += ";$env:ProgramFiles\nodejs"
    }
}

Write-Host "[3/3] Installing Tauri CLI & building installer..." -ForegroundColor Yellow
npm install
npm run build

Write-Host "`n=== Build Complete! ===" -ForegroundColor Green
$bundleDir = Join-Path $PSScriptRoot "src-tauri\target\release\bundle"
Write-Host "Installers created in: $bundleDir"
if (Test-Path $bundleDir) { Invoke-Item $bundleDir }

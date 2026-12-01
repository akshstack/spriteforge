param([string]$Mode = "all")
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$OutDir = Join-Path $Root "dist-builds"
$SdkDir = Join-Path $env:USERPROFILE ".spriteforge-sdk"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

Write-Host "=== SpriteForge Studio: One-Time Setup & Build ($Mode) ===" -ForegroundColor Cyan

if ($Mode -ne "apk") {
    Write-Host "`n--- [Desktop] Building Windows Installer ---" -ForegroundColor Yellow
    & (Join-Path $Root "desktop\install-and-build.ps1")
    Get-ChildItem -Path (Join-Path $Root "desktop\src-tauri\target\release\bundle") -Recurse -Include *.exe,*.msi -ErrorAction SilentlyContinue | ForEach-Object {
        Copy-Item $_.FullName -Destination $OutDir -Force
    }
}

if ($Mode -ne "desktop") {
    Write-Host "`n--- [Android] Setting up JDK 17, Android SDK & Gradle 8.7 ---" -ForegroundColor Yellow
    if (-not (Get-Command java -ErrorAction SilentlyContinue)) {
        if (Get-Command winget -ErrorAction SilentlyContinue) {
            winget install --id EclipseAdoptium.Temurin.17.JDK -e --accept-package-agreements --accept-source-agreements
            $env:PATH += ";$env:ProgramFiles\Eclipse Adoptium\jdk-17*\bin"
        }
    }
    $CmdDir = Join-Path $SdkDir "cmdline-tools\latest"
    if (-not (Test-Path (Join-Path $CmdDir "bin\sdkmanager.bat"))) {
        New-Item -ItemType Directory -Force -Path (Join-Path $SdkDir "cmdline-tools") | Out-Null
        $Zip = Join-Path $env:TEMP "sf-cmdline.zip"
        Invoke-WebRequest -Uri "https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip" -OutFile $Zip
        Expand-Archive -Path $Zip -DestinationPath (Join-Path $env:TEMP "sf-cmdline") -Force
        Move-Item -Path (Join-Path $env:TEMP "sf-cmdline\cmdline-tools") -Destination $CmdDir -Force
        Remove-Item $Zip, (Join-Path $env:TEMP "sf-cmdline") -Recurse -Force
    }
    $env:ANDROID_HOME = $SdkDir
    $env:ANDROID_SDK_ROOT = $SdkDir
    $SdkMgr = Join-Path $CmdDir "bin\sdkmanager.bat"
    "y`ny`ny`ny`ny`ny`ny" | & $SdkMgr --licenses | Out-Null
    & $SdkMgr "platform-tools" "platforms;android-34" "build-tools;34.0.0"

    $GradleBin = Join-Path $SdkDir "gradle\gradle-8.7\bin\gradle.bat"
    if (-not (Get-Command gradle -ErrorAction SilentlyContinue) -and -not (Test-Path $GradleBin)) {
        $GZip = Join-Path $env:TEMP "gradle-8.7.zip"
        Invoke-WebRequest -Uri "https://services.gradle.org/distributions/gradle-8.7-bin.zip" -OutFile $GZip
        Expand-Archive -Path $GZip -DestinationPath (Join-Path $SdkDir "gradle") -Force
        Remove-Item $GZip -Force
    }
    if (Test-Path $GradleBin) { $env:PATH = (Split-Path $GradleBin) + ";" + $env:PATH }

    Push-Location (Join-Path $Root "android")
    gradle assembleDebug
    Pop-Location
    Copy-Item (Join-Path $Root "android\app\build\outputs\apk\debug\app-debug.apk") (Join-Path $OutDir "SpriteForge-debug.apk") -Force
}

Write-Host "`n=== ALL DONE! ===" -ForegroundColor Green
Write-Host "Installers & APK saved in: $OutDir"
$Exe = Join-Path $Root "desktop\src-tauri\target\release\spriteforge-studio.exe"
if (Test-Path $Exe) { Start-Process $Exe }

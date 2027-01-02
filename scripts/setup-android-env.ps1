<#
.SYNOPSIS
    Installs JDK 17, Gradle, and Android Studio on Windows via winget
    and configures environment variables for Capacitor Android APK builds.
#>

$ErrorActionPreference = "Stop"

Write-Host "=== Setting up Android APK build environment ===" -ForegroundColor Cyan

if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    Write-Host "Error: winget not found. Install App Installer from Microsoft Store." -ForegroundColor Red
    exit 1
}

function Install-WingetPackage {
    param (
        [string]$Id,
        [string]$Name
    )
    Write-Host "`nChecking / installing $Name ($Id)..." -ForegroundColor Yellow
    winget install --id $Id --exact --accept-source-agreements --accept-package-agreements
}

Install-WingetPackage -Id "EclipseAdoptium.Temurin.17.JDK" -Name "Eclipse Temurin JDK 17"
Install-WingetPackage -Id "Gradle.Gradle" -Name "Gradle"
Install-WingetPackage -Id "Google.AndroidStudio" -Name "Android Studio"

$env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")

$defaultSdkPath = Join-Path $env:LOCALAPPDATA "Android\Sdk"
if (Test-Path $defaultSdkPath) {
    Write-Host "`nFound Android SDK: $defaultSdkPath" -ForegroundColor Green
    [System.Environment]::SetEnvironmentVariable("ANDROID_HOME", $defaultSdkPath, "User")
    $env:ANDROID_HOME = $defaultSdkPath
} else {
    Write-Host "`nAndroid SDK is not downloaded yet." -ForegroundColor Yellow
    Write-Host "Open Android Studio -> More Actions -> SDK Manager and install Android SDK." -ForegroundColor Yellow
}

$androidDir = Join-Path $PSScriptRoot "..\android"
$gradlewPath = Join-Path $androidDir "gradlew.bat"

if ((Test-Path $androidDir) -and (-not (Test-Path $gradlewPath))) {
    if (Get-Command gradle -ErrorAction SilentlyContinue) {
        Write-Host "`nGenerating Gradle Wrapper (gradlew.bat) in android/..." -ForegroundColor Yellow
        Push-Location $androidDir
        try {
            gradle wrapper
            Write-Host "gradlew.bat created successfully." -ForegroundColor Green
        } finally {
            Pop-Location
        }
    } else {
        Write-Host "`nRestart your terminal so 'gradle' is in PATH, then run 'npm run build:apk'." -ForegroundColor Yellow
    }
}

Write-Host "`n=== Done! ===" -ForegroundColor Cyan
Write-Host "Next steps:"
Write-Host "1. Restart your terminal (to apply updated PATH and JAVA_HOME)."
Write-Host "2. Launch Android Studio at least once to download the Android SDK."
Write-Host "3. Run 'npm run build:apk' to build the debug APK."

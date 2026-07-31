param(
  [switch]$SkipBuild,
  [string]$Architectures
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$defaultSdkPath = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$androidSdkPath = @(
  $env:ANDROID_HOME
  $env:ANDROID_SDK_ROOT
  $defaultSdkPath
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1

if (-not $androidSdkPath) {
  throw 'Android SDK was not found. Install it with Android Studio or set ANDROID_HOME.'
}

$adb = Join-Path $androidSdkPath 'platform-tools\adb.exe'
if (-not (Test-Path $adb)) {
  throw "adb was not found at $adb."
}

$env:ANDROID_HOME = $androidSdkPath
$env:ANDROID_SDK_ROOT = $androidSdkPath
$env:NODE_ENV = 'production'

Set-Location $projectRoot

$connectedDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '\sdevice$' }
)
if ($connectedDevices.Count -eq 0) {
  throw 'No Android device is connected. Enable USB debugging and try again.'
}
if ($connectedDevices.Count -gt 1) {
  throw 'More than one Android device is connected. Keep only one device connected and try again.'
}

$deviceArchitecture = (& $adb shell getprop ro.product.cpu.abi).Trim()
$supportedArchitectures = @('armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64')
if (-not $Architectures) {
  if ($supportedArchitectures -notcontains $deviceArchitecture) {
    throw "Unsupported device architecture: $deviceArchitecture. Pass -Architectures explicitly."
  }
  $Architectures = $deviceArchitecture
}

if (-not $SkipBuild) {
  Write-Host "Building the standalone APK for device architecture: $Architectures"
  & (Join-Path $PSScriptRoot 'build-android-standalone.ps1') -Architectures $Architectures
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path $apkPath)) {
  throw "APK was not found at $apkPath. Run again without -SkipBuild."
}

& $adb install -r $apkPath
if ($LASTEXITCODE -ne 0) {
  throw "APK installation failed with exit code $LASTEXITCODE."
}

$reverseRules = @(& $adb reverse --list 2>$null)
if ($reverseRules -match 'tcp:8081') {
  & $adb reverse --remove tcp:8081 | Out-Null
}
& $adb shell am force-stop vn.giaphaviet.mobile
& $adb shell monkey -p vn.giaphaviet.mobile -c android.intent.category.LAUNCHER 1 | Out-Null

Write-Host 'Gia Pha Viet was installed and launched on the device.'
Write-Host 'The release APK includes its JavaScript bundle and local SQLite database.'
Write-Host 'Metro, USB, Wi-Fi and an API server are not required after installation.'

param(
  [switch]$SkipBuild,
  [string]$ApiUrl = 'http://127.0.0.1:3000/api',
  [string]$Architectures = 'arm64-v8a'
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
$env:NODE_ENV = 'development'
$env:EXPO_PUBLIC_API_URL = $ApiUrl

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

if (-not $SkipBuild) {
  & (Join-Path $PSScriptRoot 'build-android-debug.ps1') -Architectures $Architectures
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path $apkPath)) {
  throw "APK was not found at $apkPath. Run again without -SkipBuild."
}

& $adb install -r $apkPath
if ($LASTEXITCODE -ne 0) {
  throw "APK installation failed with exit code $LASTEXITCODE."
}

$metroListener = Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1
if (-not $metroListener) {
  $expoDirectory = Join-Path $projectRoot '.expo'
  New-Item -ItemType Directory -Path $expoDirectory -Force | Out-Null
  $metroOutput = Join-Path $expoDirectory 'metro-device.log'
  $metroError = Join-Path $expoDirectory 'metro-device-error.log'
  $npx = (Get-Command npx.cmd -ErrorAction Stop).Source

  Start-Process `
    -FilePath $npx `
    -ArgumentList @('expo', 'start', '--dev-client', '--host', 'lan') `
    -WorkingDirectory $projectRoot `
    -WindowStyle Hidden `
    -RedirectStandardOutput $metroOutput `
    -RedirectStandardError $metroError

  $metroReady = $false
  for ($attempt = 0; $attempt -lt 45; $attempt++) {
    Start-Sleep -Seconds 1
    if (Get-NetTCPConnection -LocalPort 8081 -State Listen -ErrorAction SilentlyContinue) {
      $metroReady = $true
      break
    }
  }
  if (-not $metroReady) {
    throw "Metro did not open port 8081. Read $metroOutput and $metroError."
  }
} else {
  Write-Warning 'Metro is already running; its current EXPO_PUBLIC_API_URL will be kept.'
}

& $adb reverse tcp:8081 tcp:8081 | Out-Null
& $adb reverse tcp:3000 tcp:3000 | Out-Null
& $adb shell am force-stop vn.giaphaviet.mobile
& $adb shell monkey -p vn.giaphaviet.mobile -c android.intent.category.LAUNCHER 1 | Out-Null

Write-Host 'Gia Pha Viet was installed and launched on the device.'
Write-Host "API: $ApiUrl"
Write-Host 'The NestJS backend and PostgreSQL must be running on port 3000 before login.'

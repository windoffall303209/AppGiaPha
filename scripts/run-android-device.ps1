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

$connectedDeviceSerials = @(
  & $adb devices | Select-Object -Skip 1 | ForEach-Object {
    if ($_ -match '^(\S+)\s+device$') {
      $Matches[1]
    }
  }
)
if ($connectedDeviceSerials.Count -eq 0) {
  throw 'No Android device is connected. Enable USB debugging and try again.'
}

$supportedArchitectures = @('armeabi-v7a', 'arm64-v8a', 'x86', 'x86_64')
if (-not $Architectures) {
  $deviceArchitectures = @(
    foreach ($serial in $connectedDeviceSerials) {
      $deviceArchitecture = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
      if ($supportedArchitectures -notcontains $deviceArchitecture) {
        throw "Unsupported architecture $deviceArchitecture on device $serial."
      }
      Write-Host "Detected $deviceArchitecture on device $serial."
      $deviceArchitecture
    }
  )
  $Architectures = ($deviceArchitectures | Select-Object -Unique) -join ','
} else {
  foreach ($architecture in ($Architectures -split ',')) {
    if ($supportedArchitectures -notcontains $architecture) {
      throw "Unsupported architecture: $architecture."
    }
  }
}

if (-not $SkipBuild) {
  Write-Host "Building the standalone APK for device architecture: $Architectures"
  & (Join-Path $PSScriptRoot 'build-android-standalone.ps1') -Architectures $Architectures
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path $apkPath)) {
  throw "APK was not found at $apkPath. Run again without -SkipBuild."
}

foreach ($serial in $connectedDeviceSerials) {
  Write-Host "Installing the standalone APK on device $serial."
  & $adb -s $serial install -r $apkPath
  if ($LASTEXITCODE -ne 0) {
    throw "APK installation failed on device $serial with exit code $LASTEXITCODE."
  }

  & $adb -s $serial shell am force-stop vn.giaphaviet.mobile
  & $adb -s $serial shell monkey -p vn.giaphaviet.mobile -c android.intent.category.LAUNCHER 1 | Out-Null
}

Write-Host "Gia Pha Viet was installed and launched on $($connectedDeviceSerials.Count) device(s)."
Write-Host 'The release APK includes its JavaScript bundle and local SQLite database.'
Write-Host 'No development server or backend API server is required after installation.'

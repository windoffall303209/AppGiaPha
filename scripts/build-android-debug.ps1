param(
  [switch]$SkipPrebuild,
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
  throw 'Không tìm thấy Android SDK. Hãy cài SDK bằng Android Studio hoặc khai báo ANDROID_HOME.'
}

if (-not (Test-Path (Join-Path $androidSdkPath 'platform-tools'))) {
  throw "Android SDK không đầy đủ tại $androidSdkPath. Hãy cài Android SDK Platform-Tools."
}

$env:ANDROID_HOME = $androidSdkPath
$env:ANDROID_SDK_ROOT = $androidSdkPath
$env:NODE_ENV = 'development'

Set-Location $projectRoot
if (-not $SkipPrebuild) {
  & npx expo prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) {
    throw "Expo prebuild thất bại với mã $LASTEXITCODE."
  }
}

Set-Location (Join-Path $projectRoot 'android')
& .\gradlew.bat --stop
$gradleArguments = @(
  ':app:assembleDebug'
  '--stacktrace'
  '--no-daemon'
  '--max-workers=1'
  '-Pkotlin.compiler.execution.strategy=in-process'
)
if ($Architectures) {
  $gradleArguments += "-PreactNativeArchitectures=$Architectures"
}

& .\gradlew.bat @gradleArguments
if ($LASTEXITCODE -ne 0) {
  throw "Gradle assembleDebug thất bại với mã $LASTEXITCODE."
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\debug\app-debug.apk'
Write-Host "Đã tạo APK: $apkPath"

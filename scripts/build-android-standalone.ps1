param(
  [switch]$SkipPrebuild,
  [string]$Architectures = 'armeabi-v7a,arm64-v8a,x86,x86_64'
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

if (-not (Test-Path (Join-Path $androidSdkPath 'platform-tools'))) {
  throw "Android SDK is incomplete at $androidSdkPath. Install Android SDK Platform-Tools."
}

$env:ANDROID_HOME = $androidSdkPath
$env:ANDROID_SDK_ROOT = $androidSdkPath
$env:NODE_ENV = 'production'

Set-Location $projectRoot
if (-not $SkipPrebuild) {
  & npx expo prebuild --platform android --no-install
  if ($LASTEXITCODE -ne 0) {
    throw "Expo prebuild failed with exit code $LASTEXITCODE."
  }
}

$androidDirectory = Join-Path $projectRoot 'android'
if (-not (Test-Path $androidDirectory)) {
  throw "Android project was not found at $androidDirectory."
}

$localPropertiesPath = Join-Path $androidDirectory 'local.properties'
$gradleSdkPath = $androidSdkPath.Replace('\', '/')
[System.IO.File]::WriteAllText(
  $localPropertiesPath,
  "sdk.dir=$gradleSdkPath`n",
  [System.Text.UTF8Encoding]::new($false)
)
Write-Host "Android SDK location saved to $localPropertiesPath"

Set-Location $androidDirectory
& .\gradlew.bat --stop
$gradleArguments = @(
  ':app:assembleRelease'
  '--stacktrace'
  '--no-daemon'
  '--max-workers=1'
  '-Pkotlin.compiler.execution.strategy=in-process'
)
$gradleArguments += "-PreactNativeArchitectures=$Architectures"

& .\gradlew.bat @gradleArguments
if ($LASTEXITCODE -ne 0) {
  throw "Gradle assembleRelease failed with exit code $LASTEXITCODE."
}

$apkPath = Join-Path $projectRoot 'android\app\build\outputs\apk\release\app-release.apk'
if (-not (Test-Path $apkPath)) {
  throw "Release APK was not found at $apkPath."
}

Write-Host "Standalone APK created: $apkPath"
Write-Host "Packaged architectures: $Architectures"
Write-Host 'The JavaScript bundle and application database are packaged for standalone use.'

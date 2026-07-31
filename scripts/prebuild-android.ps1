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

$env:ANDROID_HOME = $androidSdkPath
$env:ANDROID_SDK_ROOT = $androidSdkPath
$env:NODE_ENV = 'production'

Set-Location $projectRoot
& npx expo prebuild --platform android --no-install
if ($LASTEXITCODE -ne 0) {
  throw "Expo prebuild failed with exit code $LASTEXITCODE."
}

$androidDirectory = Join-Path $projectRoot 'android'
$localPropertiesPath = Join-Path $androidDirectory 'local.properties'
$gradleSdkPath = $androidSdkPath.Replace('\', '/')
[System.IO.File]::WriteAllText(
  $localPropertiesPath,
  "sdk.dir=$gradleSdkPath`n",
  [System.Text.UTF8Encoding]::new($false)
)

Write-Host "Android project prepared with SDK location: $androidSdkPath"

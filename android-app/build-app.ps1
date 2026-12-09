# Builds the ACFM FUTA Android app (signed .aab for Google Play + .apk for testing).
# Run it from PowerShell:
#   powershell -ExecutionPolicy Bypass -File "android-app\build-app.ps1"
# It asks YOU for the signing-key passwords. Nobody else should ever see them.

$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$jdk = Get-ChildItem -Directory "$env:USERPROFILE\.bubblewrap" -Filter 'jdk-17*' | Select-Object -First 1
$env:JAVA_HOME = $jdk.FullName
$env:ANDROID_HOME = "$env:USERPROFILE\.bubblewrap\android_sdk"
$env:Path = "$($jdk.FullName)\bin;$env:Path"

# 1. Signing key (made only once). Keep this file and its password safe forever:
#    without them you can never publish an update to the app.
if (-not (Test-Path '.\acfmfuta-upload.keystore')) {
  Write-Host ''
  Write-Host '=== STEP 1: create the app signing key ===' -ForegroundColor Cyan
  Write-Host 'Choose a strong password (at least 6 characters), type it twice.'
  Write-Host 'Nothing shows on screen while you type: that is normal.'
  Write-Host 'WRITE THE PASSWORD DOWN and keep it somewhere safe.'
  & keytool -genkeypair -v -keystore '.\acfmfuta-upload.keystore' -storetype PKCS12 `
    -alias acfmfuta -keyalg RSA -keysize 2048 -validity 10000 `
    -dname 'CN=ACFM FUTA, O=All Christian Fellowship Ministry FUTA Assembly, L=Akure, ST=Ondo, C=NG'
  if ($LASTEXITCODE -ne 0) { throw 'Creating the signing key failed.' }
}

# 2. Google's Android SDK licence (asked once). Read it and type y to accept.
Write-Host ''
Write-Host "=== STEP 2: Google's Android SDK licence ===" -ForegroundColor Cyan
Write-Host 'If asked, read each licence and type y then Enter to accept.'
& "$env:ANDROID_HOME\tools\bin\sdkmanager.bat" "--sdk_root=$env:ANDROID_HOME" --licenses

# 3. Build. Bubblewrap asks for the key password twice (key store, then key):
#    type the same password you chose in step 1 both times.
Write-Host ''
Write-Host '=== STEP 3: build the app (first time takes 5-15 minutes) ===' -ForegroundColor Cyan
Write-Host 'When asked for "KeyStore" and "Key" passwords, type your step-1 password both times.'
& node "$env:USERPROFILE\.bubblewrap\cli\node_modules\@bubblewrap\cli\bin\bubblewrap.js" build --skipPwaValidation
if ($LASTEXITCODE -ne 0) { throw 'The build failed. Copy the red text above and send it to Claude.' }

Write-Host ''
Write-Host 'DONE. Files made in android-app:' -ForegroundColor Green
Write-Host '  app-release-bundle.aab  -> upload this to Google Play'
Write-Host '  app-release-signed.apk  -> install this on a phone to test'

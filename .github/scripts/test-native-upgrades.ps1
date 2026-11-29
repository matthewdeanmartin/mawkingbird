# The installers use the runner's real profile and registry. Use a fresh hosted VM.
$ErrorActionPreference = 'Stop'
if ($env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows') {
    throw 'Windows upgrade acceptance requires a disposable GitHub-hosted runner.'
}
$installDir = Join-Path $env:RUNNER_TEMP 'mawkingbird-upgrade'
$exe = Join-Path $installDir 'mawkingbird-native.exe'
$archive = Join-Path $env:APPDATA 'com.mawkingbird.native/archive.sqlite3'
if ((Test-Path $installDir) -or (Test-Path $archive)) { throw 'Expected a fresh runner profile.' }
$hashes = [ordered]@{
    '0.1.0' = 'fad3c86e914acbfb8f1a2e51f903ab0281de3e90227b0747006d5289f6d883fc'
    '0.2.0' = 'a16dc9dac3572a668d99c4ca5aeda1c75e001594d45c7cd9c49c07b44b01cba1'
    '0.3.0' = 'fc0911c9ff065baf00c47d054ab2e0727a21ffcadcde447fc3620072684e6b16'
}
foreach ($version in (@($hashes.Keys) + '0.4.0')) {
    if ($hashes.Contains($version)) {
        $name = "Mawkingbird.Native_${version}_x64-setup.exe"
        gh release download "native-v$version" --repo matthewdeanmartin/mawkingbird --pattern $name --dir $env:RUNNER_TEMP
        if ($LASTEXITCODE) { throw "Could not download $name" }
        $installer = Join-Path $env:RUNNER_TEMP $name
        if ((Get-FileHash -LiteralPath $installer).Hash -ne $hashes[$version]) { throw "Hash mismatch for $name" }
    } else {
        $installers = @(Get-ChildItem -Path 'native/src-tauri/target/release/bundle/nsis/*0.4.0*x64*setup.exe')
        if ($installers.Count -ne 1) { throw 'Expected one Windows candidate installer.' }
        $installer = $installers[0].FullName
    }
    $setup = Start-Process -FilePath $installer -ArgumentList "/S /D=$installDir" -Wait -PassThru -WindowStyle Hidden
    if ($setup.ExitCode -ne 0) { throw "Installer $version exited with $($setup.ExitCode)" }
    if ((Get-Item -LiteralPath $exe).VersionInfo.ProductVersion -ne $version) { throw "Expected embedded version $version" }
    Write-Host "Installed and verified Mawkingbird $version. Checking its WebView2 profile."
    node .github/scripts/test-native-upgrade-profile.mjs $exe $version $archive
    if ($LASTEXITCODE) {
        $runtimeKey = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
        foreach ($key in "HKLM:\SOFTWARE\WOW6432Node\$runtimeKey", "HKCU:\Software\$runtimeKey") {
            $runtime = Get-ItemPropertyValue -LiteralPath $key -Name pv -ErrorAction SilentlyContinue
            if ($runtime) { Write-Host "WebView2 runtime $runtime at $key" }
        }
        throw "Profile check failed on $version"
    }
    if ($version -eq '0.4.0') {
        node .github/scripts/test-native-upgrade-profile.mjs $exe $version $archive --reopen
        if ($LASTEXITCODE) { throw 'Candidate profile failed after restart' }
    }
}

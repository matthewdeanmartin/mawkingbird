param([ValidateSet('hidden','demo','interactive')] [string]$Mode = 'hidden')
$ErrorActionPreference = 'Stop'
$root = Resolve-Path (Join-Path $PSScriptRoot '../../..')
Push-Location $root
$previous = $env:P7_CHROMIUM
try {
    $artifacts = node ui/scripts/artifacts.mjs p7
    $logs = node ui/scripts/artifacts.mjs logs
    if (!$logs -or !$artifacts) { throw 'Artifact paths unavailable' }
    $env:P7_CHROMIUM = node -p "require('./ui/node_modules/playwright').chromium.executablePath()"
    if (!$env:P7_CHROMIUM -or !(Test-Path -LiteralPath $env:P7_CHROMIUM)) {
        throw 'Install the UI Playwright Chromium browser first.'
    }
    $project = Join-Path $PSScriptRoot 'Fixture.csproj'
    dotnet build $project --artifacts-path $artifacts *> "$logs/p7-build.log"
    if ($LASTEXITCODE) { throw "See $logs/p7-build.log" }
    $options = @()
    if ($Mode -ne 'hidden') { $options += "--$Mode" }
    & "$artifacts/bin/Fixture/debug/Fixture.exe" @options *> "$logs/p7-$Mode.log"
    $result = $LASTEXITCODE
    Get-Content "$logs/p7-$Mode.log" -Tail 10
    if ($result) { throw "See $logs/p7-$Mode.log" }
} finally {
    $env:P7_CHROMIUM = $previous
    Pop-Location
}

# For fresh Windows CI machines only. Never uninstall an existing copy.
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Run this test on a clean GitHub-hosted Windows machine.' }
$path = Join-Path $env:LOCALAPPDATA 'Programs\Huishenglu'
$shortcut = Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) '回声录.lnk'
$start = Join-Path ([Environment]::GetFolderPath('Programs')) '回声录.lnk'
$uninstall = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Huishenglu'
foreach ($target in @($path, $shortcut, $start, $uninstall)) {
    if (Test-Path $target) { throw 'A previous installation exists' }
}
$setup = "$PSScriptRoot\out\Huishenglu-Windows-x64-Setup.exe"
$installed = Start-Process $setup -ArgumentList '/S' -PassThru -Wait
if ($installed.ExitCode) { throw "Installation failed with code $($installed.ExitCode)" }
foreach ($target in @($shortcut, $start, $uninstall, "$path\Huishenglu.exe", "$path\ai\voice.mjs", "$path\ai\voice-worker.mjs", "$path\年度故事.html", "$path\Uninstall.exe")) {
    if (!(Test-Path $target)) { throw "Missing after install: $target" }
}
Write-Output 'PASS installation, registry and shortcuts'
if ((Get-ItemPropertyValue -Path $uninstall -Name DisplayVersion) -ne '1.3.0') { throw 'Incorrect installed version' }
if ([Diagnostics.FileVersionInfo]::GetVersionInfo("$path\Huishenglu.exe").FileVersion -ne '1.3.0.0') { throw 'Incorrect executable version' }
& "$path\node.exe" "$PSScriptRoot\..\test\voice-native.mjs" "$path\ai\voice.mjs" --required --all
if ($LASTEXITCODE) { throw 'Bundled Kokoro test failed' }
$env:ECHO_SMOKE_LOG = "$env:RUNNER_TEMP\echo-smoke.log"
$app = Start-Process "$path\Huishenglu.exe" -ArgumentList '--smoke' -PassThru
$finished = $app.WaitForExit(135000)
if (Test-Path $env:ECHO_SMOKE_LOG) { Get-Content $env:ECHO_SMOKE_LOG }
if (!$finished -or $app.ExitCode -ne 0) { throw "Windows app smoke test failed (exit $($app.ExitCode))" }
if (!(Select-String -Path $env:ECHO_SMOKE_LOG -Pattern 'PASS synthetic JSON')) { throw 'Incomplete test' }
if (!(Select-String -Path $env:ECHO_SMOKE_LOG -Pattern 'PASS annual movie')) { throw 'Incomplete movie test' }
if (!(Select-String -Path $env:ECHO_SMOKE_LOG -Pattern 'PASS GPT journey')) { throw 'Missing GPT reader checks' }
if (!(Select-String -Path $env:ECHO_SMOKE_LOG -Pattern 'PASS local narration')) { throw 'Missing voice or fallback check' }
$uninstalled = Start-Process "$path\Uninstall.exe" -ArgumentList '/S' -PassThru -Wait
if ($uninstalled.ExitCode) { throw 'Uninstallation failed' }
foreach ($target in @($path, $shortcut, $start, $uninstall)) {
    if (Test-Path $target) { throw "Not removed by uninstaller: $target" }
}
Write-Output 'PASS clean uninstall'
Get-FileHash $setup

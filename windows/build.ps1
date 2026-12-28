# Windows x64, PowerShell 7 and Visual Studio C# desktop build tools.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot
$out = Join-Path $PSScriptRoot 'out'
$stage = Join-Path ([IO.Path]::GetTempPath()) ('echo-' + [guid]::NewGuid().ToString('N'))
$app = Join-Path $stage 'app'
New-Item -ItemType Directory -Force -Path $out, "$app\ai" | Out-Null
function Fetch-Archive($url, $name, $sha256) {
    $zip = "$stage\$name.zip"
    Invoke-WebRequest $url -OutFile $zip -MaximumRetryCount 2
    if ((Get-FileHash $zip).Hash -ne $sha256) { throw "Unexpected digest for $name" }
    Expand-Archive $zip "$stage\$name"
}
function Check-Exit($label) {
    if ($LASTEXITCODE -ne 0) { throw "$label exited with $LASTEXITCODE" }
}
try {
    Fetch-Archive 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' node '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
    Fetch-Archive 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3405.78/microsoft.web.webview2.1.0.3405.78.nupkg' sdk 'd035807b2aaba871e8c014759626f566e96934e6ce6f0587056ee81d5228c373'
    Fetch-Archive 'https://community.chocolatey.org/api/v2/package/nsis.portable/3.13.0' packager 'c3597a5bbb40521bad9e762b3175b8bcde4768fb8a51376471a3d8293a2e86f2'
    $tool = "$stage\packager\tools\nsis-3.13.zip"
    if ((Get-FileHash $tool).Hash -ne 'ba63dffc4410ee89193e1cb5a41989991bd77c61068da17e3156d136b7b0b3d8') { throw 'Invalid NSIS distribution' }
    Expand-Archive $tool $stage

    $setup = "$stage\MicrosoftEdgeWebview2Setup.exe"
    Invoke-WebRequest 'https://go.microsoft.com/fwlink/p/?LinkId=2124703' -OutFile $setup -MaximumRetryCount 2
    $signature = Get-AuthenticodeSignature $setup
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch 'CN=Microsoft Corporation,') {
        throw 'Invalid Microsoft WebView2 bootstrapper signature'
    }
    $node = "$stage\node\node-v24.24.0-win-x64"
    Copy-Item "$node\node.exe" $app
    Copy-Item "$node\LICENSE" "$app\Node-LICENSE.txt"
    Copy-Item "$stage\sdk\LICENSE.txt" "$app\WebView2-LICENSE.txt"
    Copy-Item "$stage\sdk\NOTICE.txt" "$app\WebView2-NOTICE.txt"
    Copy-Item "$stage\sdk\runtimes\win-x64\native\WebView2Loader.dll" $app
    foreach ($component in @('Core','WinForms')) {
        Copy-Item "$stage\sdk\lib\net462\Microsoft.Web.WebView2.$component.dll" $app
    }

    # Test the same reader/validator that is shipped. Normalize only the test
    # process time zone because the evidence was authored in Shanghai.
    $savedTZ = $env:TZ
    try {
        $env:TZ = 'Asia/Shanghai'
        foreach ($case in @('journey-data','journey-plan','ai-journey','journey-book')) {
            & "$app\node.exe" "$root\test\$case.cjs"
            Check-Exit $case
        }
    } finally {
        $env:TZ = $savedTZ
    }

    & "$app\node.exe" "$root\annual\build.mjs" --desktop
    Check-Exit 'Page compilation'
    $page = "$root\desktop\年度故事.html"
    if (!(Get-Content -Raw $page).Contains('/*AI_SETTINGS*/null')) { throw 'Missing account placeholder' }
    Copy-Item $page $app
    foreach ($service in @('share-server','account','plan-server','plan-model','stream','voice','voice-worker')) {
        $source = if ($service -in @('voice','voice-worker')) { "$root\desktop\$service.mjs" } else { "$root\ai\$service.mjs" }
        & "$app\node.exe" --check $source
        Check-Exit $service
        Copy-Item $source "$app\ai"
    }
    if (Select-String -Path "$app\*.html","$app\ai\*.mjs" -Pattern 'TEST-ACCESS|TEST-REFRESH|/Users/|私享试读|rewind-bridge|echo-reader-check') {
        throw 'Unexpected development material in app'
    }

    & python "$root\desktop\pack_speech.py" "$app\ai\speech" win-x64 --uninstall "$stage\speech-uninstall.nsh"
    Check-Exit 'Offline voice kit'

    $vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
    $compiler = & $vswhere -latest -products '*' -find 'MSBuild\Current\Bin\Roslyn\csc.exe' | Select-Object -First 1
    if (!$compiler) { throw 'Visual Studio C# compiler not found' }
    & $compiler /nologo /target:winexe /platform:x64 /langversion:7.3 /codepage:65001 /optimize+ /deterministic /debug- `
        "/win32icon:$PSScriptRoot\Echo.ico" "/win32manifest:$PSScriptRoot\Echo.manifest" "/out:$app\Huishenglu.exe" `
        '/r:System.dll,System.Core.dll,System.Drawing.dll,System.Windows.Forms.dll,System.Web.dll' `
        "/r:$app\Microsoft.Web.WebView2.Core.dll" "/r:$app\Microsoft.Web.WebView2.WinForms.dll" "$PSScriptRoot\Window.cs"
    Check-Exit 'Windows host compilation'
    Copy-Item "$PSScriptRoot\installer.nsi","$PSScriptRoot\Echo.ico" $stage
    & "$stage\nsis-3.13\makensis.exe" /V3 /INPUTCHARSET UTF8 "$stage\installer.nsi"
    Check-Exit 'NSIS'
    $name = 'Huishenglu-Windows-x64-Setup.exe'
    Copy-Item "$stage\$name" $out
    Get-FileHash "$out\$name"
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -Recurse -Force -LiteralPath $stage }
}

Unicode True
!include "MUI2.nsh"
!include "x64.nsh"
!include "WinVer.nsh"
!define PRODUCT "回声录"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Huishenglu"
!define RUNTIME_KEY "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
Name "${PRODUCT}"
OutFile "Huishenglu-Windows-x64-Setup.exe"
InstallDir "$LOCALAPPDATA\Programs\Huishenglu"
RequestExecutionLevel user
SetCompressor /SOLID lzma
ManifestDPIAware True
VIProductVersion "1.3.0.0"
VIAddVersionKey "ProductName" "回声录"
VIAddVersionKey "FileDescription" "回声录 Windows 安装程序"
VIAddVersionKey "FileVersion" "1.3.0"
VIAddVersionKey "LegalCopyright" "Luyi210"
!define MUI_ICON "Echo.ico"
!define MUI_UNICON "Echo.ico"
!define MUI_WELCOMEPAGE_TITLE "安装回声录"
!define MUI_WELCOMEPAGE_TEXT "导入 ChatGPT 对话，回看成长轨迹，制作带字幕和旁白的年度电影。$\r$\n$\r$\n将为当前用户安装回声录，并在桌面和开始菜单创建快捷方式。若缺少 Microsoft Edge WebView2 运行时，安装程序会联网从微软获取。$\r$\n$\r$\n如果正在使用旧版，请先保存报告并退出。"
!define MUI_WELCOMEPAGE_TITLE_3LINES
!define MUI_WELCOMEPAGE_BUTTON "安装"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\Huishenglu.exe"
!define MUI_FINISHPAGE_RUN_TEXT "打开回声录"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
    ${IfNot} ${IsNativeAMD64}
    ${OrIfNot} ${AtLeastWin10}
        MessageBox MB_OK|MB_ICONSTOP "请使用 Windows 10 或 Windows 11 的 x64 电脑。" /SD IDOK
        Abort
    ${EndIf}
    SetRegView 64
    ReadRegDWORD $0 HKLM "SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full" "Release"
    ${If} $0 < 528040
        MessageBox MB_OK|MB_ICONSTOP "请先通过 Windows 更新安装 .NET Framework 4.8，再运行安装程序。" /SD IDOK
        Abort
    ${EndIf}
FunctionEnd

Function CheckWebView
    SetRegView 32
    ReadRegStr $0 HKLM "${RUNTIME_KEY}" "pv"
    ${If} $0 == ""
    ${OrIf} $0 == "0.0.0.0"
        ReadRegStr $0 HKCU "${RUNTIME_KEY}" "pv"
    ${EndIf}
    SetRegView 64
FunctionEnd

Section
    Call CheckWebView
    ${If} $0 == ""
    ${OrIf} $0 == "0.0.0.0"
        DetailPrint "正在安装 Microsoft Edge WebView2 运行时…"
        InitPluginsDir
        SetOutPath "$PLUGINSDIR"
        File "MicrosoftEdgeWebview2Setup.exe"
        ExecWait '"$PLUGINSDIR\MicrosoftEdgeWebview2Setup.exe" /silent /install' $1
        Call CheckWebView
        ${If} $0 == ""
        ${OrIf} $0 == "0.0.0.0"
            MessageBox MB_OK|MB_ICONSTOP "无法安装 WebView2。请检查网络，或在微软官网下载 WebView2 Evergreen 运行时后重试。" /SD IDOK
            SetErrorLevel 2
            Abort
        ${EndIf}
    ${EndIf}
    SetOutPath "$INSTDIR"
    File /r "app\*"
    WriteUninstaller "$INSTDIR\Uninstall.exe"
    CreateShortCut "$SMPROGRAMS\回声录.lnk" "$INSTDIR\Huishenglu.exe"
    CreateShortCut "$DESKTOP\回声录.lnk" "$INSTDIR\Huishenglu.exe"
    WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "回声录"
    WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "1.3.0"
    WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "Luyi210"
    WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\Huishenglu.exe"
    WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
    WriteRegStr HKCU "${UNINSTALL_KEY}" "HelpLink" "https://luyi210.github.io/huishenglu/"
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
    WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
    SetRegView 64
    DeleteRegKey HKCU "${UNINSTALL_KEY}"
    Delete "$SMPROGRAMS\回声录.lnk"
    Delete "$DESKTOP\回声录.lnk"
    Delete "$INSTDIR\ai\account.mjs"
    Delete "$INSTDIR\ai\share-server.mjs"
    Delete "$INSTDIR\ai\plan-server.mjs"
    Delete "$INSTDIR\ai\plan-model.mjs"
    Delete "$INSTDIR\ai\voice.mjs"
    Delete "$INSTDIR\ai\voice-worker.mjs"
    !include "speech-uninstall.nsh"
    Delete "$INSTDIR\ai\stream.mjs"
    RMDir "$INSTDIR\ai"
    Delete "$INSTDIR\Huishenglu.exe"
    Delete "$INSTDIR\年度故事.html"
    Delete "$INSTDIR\node.exe"
    Delete "$INSTDIR\Node-LICENSE.txt"
    Delete "$INSTDIR\WebView2-LICENSE.txt"
    Delete "$INSTDIR\WebView2-NOTICE.txt"
    Delete "$INSTDIR\Microsoft.Web.WebView2.WinForms.dll"
    Delete "$INSTDIR\Microsoft.Web.WebView2.Core.dll"
    Delete "$INSTDIR\WebView2Loader.dll"
    Delete "$INSTDIR\Uninstall.exe"
    RMDir "$INSTDIR"
SectionEnd

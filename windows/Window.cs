// Windows x64 desktop client. The UI runs only on the bundled loopback origin.
// Imports stay in WebView2; the .NET host never receives chats or account tokens.
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyVersion("1.3.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("1.3.0.0")]

internal sealed class Reader : Form
{
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly string profile = Path.Combine(Path.GetTempPath(), "Huishenglu-" + Guid.NewGuid().ToString("N"));
    readonly Timer watchdog = new Timer { Interval = 60000 };
    readonly bool smoke;
    WebView2 browser;
    Process service;
    string origin, home;
    bool closing, loaded, smokeAuth, smokeExport;
    int result;

    [STAThread]
    static int Main(string[] args)
    {
        bool test = args.Length == 1 && args[0] == "--smoke";
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.ThrowException);
        try
        {
            using (var app = new Reader(test))
            {
                try { Application.Run(app); }
                finally { app.Shutdown(); }
                return app.result;
            }
        }
        catch (Exception ex)
        {
            if (test) Log("FAIL " + ex.GetType().Name + " " + ex.HResult);
            else MessageBox.Show("回声录无法启动。请检查安装是否完整，并更新 Microsoft Edge WebView2 运行时。", "回声录");
            return 1;
        }
    }

    Reader(bool test)
    {
        smoke = test;
        result = smoke ? 1 : 0;
        Text = "回声录";
        Icon = System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.PrimaryScreen.WorkingArea;
        Size = new Size(Math.Min(1260, area.Width * 92 / 100), Math.Min(900, area.Height * 92 / 100));
        MinimumSize = new Size(Math.Min(660, Width), Math.Min(540, Height));
        Controls.Add(new Label {
            Dock = DockStyle.Fill, TextAlign = ContentAlignment.MiddleCenter,
            Text = "正在打开回声录…", Font = new Font("Microsoft YaHei UI", 13)
        });
        watchdog.Tick += (s, e) => Fail("启动超时，请关闭后重新打开回声录。");
        Shown += StartReader;
    }

    async void StartReader(object sender, EventArgs e)
    {
        watchdog.Start();
        string problem = "无法启动内置服务，请检查安装是否完整。";
        try
        {
            // Keep stdin open for exactly the lifetime of this window. A broken pipe
            // also shuts down the service if the host terminates unexpectedly.
            var info = new ProcessStartInfo(Path.Combine(root, "node.exe"), @"ai\share-server.mjs") {
                WorkingDirectory = root, CreateNoWindow = true, UseShellExecute = false,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
            };
            info.EnvironmentVariables.Clear();
            foreach (var name in new[] {
                "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "LOCALAPPDATA", "APPDATA",
                "USERPROFILE", "HOMEDRIVE", "HOMEPATH", "HTTPS_PROXY", "NO_PROXY",
                "NODE_USE_ENV_PROXY", "NODE_USE_SYSTEM_CA", "NODE_EXTRA_CA_CERTS"
            })
            {
                string value = Environment.GetEnvironmentVariable(name);
                if (!string.IsNullOrEmpty(value)) info.EnvironmentVariables[name] = value;
            }
            info.EnvironmentVariables["ECHO_NATIVE"] = "1";
            service = Process.Start(info);
            service.BeginErrorReadLine();
            string line = await service.StandardOutput.ReadLineAsync();
            if (closing) return;
            var ready = Regex.Match(line ?? "", @"\AECHO_READY (http://127\.0\.0\.1:([1-9][0-9]{3,4}))/chatgpt\z");
            ushort port;
            if (!ready.Success || !ushort.TryParse(ready.Groups[2].Value, out port) || port < 1024)
                throw new InvalidDataException();
            origin = ready.Groups[1].Value;
            home = origin + "/chatgpt";
            service.SynchronizingObject = this;
            service.Exited += (s, args) => {
                if (closing) return;
                if (!loaded || smoke) Fail("本机服务意外退出。");
                else Notice("本机服务已断开。请先保存当前报告，再退出并重新打开回声录。");
            };
            service.EnableRaisingEvents = true;

            problem = "无法打开阅读窗口，请安装或更新 Microsoft Edge WebView2 运行时后重试。";
            CoreWebView2Environment.SetLoaderDllFolderPath(root);
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            if (closing) return;
            var options = env.CreateCoreWebView2ControllerOptions();
            options.IsInPrivateModeEnabled = true;
            browser = new WebView2 { Dock = DockStyle.Fill };
            Controls.Add(browser);
            await browser.EnsureCoreWebView2Async(env, options);
            if (closing) return;
            browser.AllowExternalDrop = true;
            var core = browser.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsGeneralAutofillEnabled = false;
            core.Settings.IsPasswordAutosaveEnabled = false;
            core.Settings.IsWebMessageEnabled = true;
            core.PermissionRequested += (s, a) => a.State = CoreWebView2PermissionState.Deny;
            core.FrameNavigationStarting += (s, a) => a.Cancel = true;
            core.NavigationStarting += (s, a) => a.Cancel = loaded || a.Uri != home;
            core.NewWindowRequested += (s, a) => {
                a.Handled = true;
                if (a.IsUserInitiated && core.Source == home) OpenOfficial(a.Uri);
            };
            core.WebMessageReceived += (s, a) => {
                if (core.Source != home || a.Source != home) return;
                string raw;
                try { raw = a.TryGetWebMessageAsString(); }
                catch (ArgumentException) { return; }
                if (raw != null && raw.StartsWith("https://auth.openai.com/", StringComparison.Ordinal))
                    OpenOfficial(raw);
            };
            core.DownloadStarting += SaveReport;
            core.ProcessFailed += (s, a) => {
                if (a.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited ||
                    a.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited)
                    Fail("阅读窗口意外关闭，请重新打开回声录。");
            };
            core.NavigationCompleted += (s, a) => {
                if (closing || loaded) return;
                if (!a.IsSuccess || core.Source != home) { Fail("没有连上本机服务，请重新打开回声录。"); return; }
                loaded = true;
                browser.BringToFront();
                browser.Focus();
                if (smoke) BeginInvoke(new Action(RunSmoke));
                else watchdog.Stop();
            };
            await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                if (window === top && location.href === '" + home + @"') {
                  Object.defineProperty(window, 'echoDesktopOpen', {value: function(raw) {
                    if (typeof raw !== 'string' || !raw.startsWith('https://auth.openai.com/')) return false;
                    window.chrome.webview.postMessage(raw);
                    return true;
                  }});
                  window.addEventListener('keydown', event => {
                    if (!event.ctrlKey || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'o') return;
                    event.preventDefault();
                    if (!document.body.classList.contains('reading') && !document.querySelector('dialog[open]'))
                      document.getElementById('choose')?.click();
                  });
                }");
            if (!closing) core.Navigate(home);
        }
        catch (Exception ex) { Fail(problem, ex); }
    }

    void OpenOfficial(string raw)
    {
        if (closing || string.IsNullOrEmpty(raw) || raw.Length >= 16384) return;
        const string prefix = "https://auth.openai.com/api/accounts/authorize?";
        if (raw.StartsWith(prefix, StringComparison.Ordinal))
        {
            string query = raw.Substring(prefix.Length);
            if (!Regex.IsMatch(query, @"\A[A-Za-z0-9%&=_+.~*-]+\z")) return;
            var targets = HttpUtility.ParseQueryString(query).GetValues("redirect_uri");
            if (targets == null || targets.Length != 1 || targets[0] != origin + "/auth/callback") return;
            if (smoke) smokeAuth = true;
        }
        else if (raw != "https://chatgpt.com/settings/data-controls" &&
                 raw != "https://chatgpt.com/settings/usage" &&
                 raw != "https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data") return;
        if (smoke) return;
        try { Process.Start(new ProcessStartInfo(raw) { UseShellExecute = true }); }
        catch { Notice("无法打开网页，请检查默认浏览器设置后重试。"); }
    }

    void SaveReport(object sender, CoreWebView2DownloadStartingEventArgs args)
    {
        args.Handled = true;
        var download = args.DownloadOperation;
        if (closing || !loaded || browser.CoreWebView2.Source != home ||
            !download.Uri.StartsWith("blob:" + origin + "/", StringComparison.Ordinal))
        {
            args.Cancel = true;
            return;
        }

        string name = Path.GetFileName(args.ResultFilePath);
        string ext = Path.GetExtension(name).ToLowerInvariant();
        if (!Regex.IsMatch(ext, @"\A\.(html|png|jpe?g|txt|md|json|pdf|mp4|webm|zip)\z"))
        {
            args.Cancel = true;
            if (smoke) Fail("Unexpected download type.");
            else Notice("未能识别报告格式，已停止保存。");
            return;
        }
        if (smoke)
        {
            // Exercise the real Blob download without prompting or saving on the desktop.
            args.Cancel = true;
            smokeExport = ext == ".html";
            return;
        }

        // A modal dialog must run outside the WebView2 event callback.
        var deferral = args.GetDeferral();
        BeginInvoke(new Action(() => {
            try
            {
                bool movie = ext == ".mp4" || ext == ".webm";
                using (var dialog = new SaveFileDialog {
                    Title = movie ? "保存回声录影片" : "保存回声录报告", FileName = name, DefaultExt = ext.Substring(1),
                    Filter = (movie ? "视频文件 (*" : "报告文件 (*") + ext + ")|*" + ext, OverwritePrompt = true,
                    AddExtension = true, RestoreDirectory = true
                })
                {
                    if (closing || dialog.ShowDialog(this) != DialogResult.OK)
                    {
                        args.Cancel = true;
                        return;
                    }
                    if (!string.Equals(Path.GetExtension(dialog.FileName), ext, StringComparison.OrdinalIgnoreCase))
                    {
                        args.Cancel = true;
                        Notice("请保留文件原有的扩展名 " + ext + " 后重试。");
                        return;
                    }
                    args.ResultFilePath = dialog.FileName;
                    download.StateChanged += (s, a) => {
                        if (!closing && download.State == CoreWebView2DownloadState.Interrupted)
                            Notice("保存中断，请确认磁盘空间和文件夹的写入权限后重试。");
                    };
                }
            }
            catch { args.Cancel = true; Notice("保存失败，请另选位置后重试。"); }
            finally { deferral.Complete(); }
        }));
    }

    void Notice(string message)
    {
        if (!closing && !smoke) BeginInvoke(new Action(() => {
            if (!closing) MessageBox.Show(this, message, Text, MessageBoxButtons.OK, MessageBoxIcon.Information);
        }));
    }

    void Fail(string message, Exception ex = null)
    {
        if (closing) return;
        closing = true;
        result = 1;
        watchdog.Stop();
        if (smoke) Log("FAIL " + message + (ex == null ? "" : " " + ex.GetType().Name + " " + ex.HResult));
        BeginInvoke(new Action(() => {
            if (!smoke) MessageBox.Show(this, message, Text, MessageBoxButtons.OK, MessageBoxIcon.Warning);
            Close();
        }));
    }

    protected override void OnFormClosing(FormClosingEventArgs e)
    {
        closing = true;
        watchdog.Stop();
        base.OnFormClosing(e);
    }

    void Shutdown()
    {
        closing = true;
        watchdog.Dispose();
        if (service != null)
        {
            service.EnableRaisingEvents = false;
            try { service.StandardInput.Close(); } catch (IOException) { }
            if (!service.WaitForExit(1500))
            {
                try { service.Kill(); } catch (InvalidOperationException) { }
            }
            service.Dispose();
        }
        if (browser != null) browser.Dispose();
        // Chromium releases the private profile asynchronously after its last window closes.
        for (int attempt = 0; attempt < 20 && Directory.Exists(profile); attempt++)
        {
            try { Directory.Delete(profile, true); break; }
            catch (IOException) { }
            catch (UnauthorizedAccessException) { }
            System.Threading.Thread.Sleep(100);
        }
    }

    static void Log(string message)
    {
        string path = Environment.GetEnvironmentVariable("ECHO_SMOKE_LOG");
        if (!string.IsNullOrEmpty(path)) File.AppendAllText(path, message + Environment.NewLine);
        else Console.WriteLine(message);
    }

    // Uses only synthetic data. No external browser, account, or inference request.
    async void RunSmoke()
    {
        try
        {
            var core = browser.CoreWebView2;
            Log("Window loaded");
            string demo = await core.ExecuteScriptAsync(@"(() => {
              if (!document.body.classList.contains('nativeApp') || !window.echoDesktopOpen) return false;
              window.echoDesktopOpen('https://auth.openai.com/api/accounts/authorize?redirect_uri=' +
                encodeURIComponent(location.origin + '/auth/callback'));
              el('demo').click();
              if (document.querySelectorAll('#desktopLibrary [data-lens]').length !== 6) return false;
              el('deskDeep').click();
              if (document.querySelectorAll('#collection [data-part]').length !== 6 ||
                  document.querySelectorAll('.deskNote').length !== 5) return false;
              document.querySelector('[data-part=tree]').click();
              if (!el('deskBranch') || !document.querySelector('#partBody [data-skill]')) return false;
              el('saveCollection').click();
              el('saveFile').click();
              return true;
            })()");
            if (demo != "true") { Fail("Demo checks failed."); return; }
            Log("Demo, six reports and skills OK");
            for (int i = 0; i < 100 && !(smokeAuth && smokeExport); i++) await Task.Delay(100);
            if (!smokeAuth || !smokeExport) { Fail("Auth bridge=" + smokeAuth + " download=" + smokeExport); return; }
            Log("Auth bridge and HTML download dialog OK");
            // Reuse the built-in report. Test the silent recording path without
            // waiting for a whole movie or requiring a sound device on the runner.
            string film = await core.ExecuteScriptAsync(@"(() => {
              el('returnToBook').click();
              if (!el('deskCinema')) return false;
              el('bookCinema').click();
              const frame = el('cinFrame'), cuts = document.querySelectorAll('#cinema [data-cut]');
              if (!frame || frame.width !== 1280 || frame.height !== 720 || cuts.length !== 8 ||
                  !el('cinTitle').value || !el('cinSkills').value) return false;
              for (const [id, value] of [['cinRatio','tall'], ['cinScore','mute']]) {
                el(id).value = value;
                el(id).dispatchEvent(new Event('change'));
              }
              cuts[5].click();
              if (frame.width !== 720 || frame.height !== 1280 || cuts[5].getAttribute('aria-pressed') !== 'true' ||
                  !frame.getContext('2d').getImageData(4,4,1,1).data.slice(0,3).some(x => x > 0) ||
                  el('cinMake').disabled) return false;
              el('cinMake').click();
              if (el('cinCancel').hidden) return false;
              el('cinCancel').click();
              return !el('cinMake').hidden && !el('cinPanel').disabled;
            })()");
            if (film != "true") { Fail("Annual movie checks failed."); return; }
            Log("PASS annual movie editor, landscape, portrait, skill frame and silent recorder start/cancel");
            // Exercise all four AI views using the same offline paper bridge
            // example as a first-time user. Neither a login nor an API key is needed.
            string journey = await core.ExecuteScriptAsync(@"(() => {
              el('dismiss').click();
              el('exit').click();
              el('journeyDemo').click();
              const ai = deepJob?.result?.journey;
              const count = selector => document.querySelectorAll(selector).length;
              if (!isDemo || ai?.sampled !== 28 || count('[data-journey]') !== 4 ||
                  el('jYear').value !== 'ai' || count('.jDeepTraits article .jProof') !== 4) return false;
              document.querySelector('[data-journey=project]').click();
              if (el('jPick').value !== 'ai' || count('.jThread li') !== 7) return false;
              el('jAll').click();
              if (count('.jThread .jProof[open]') !== 7) return false;
              document.querySelector('[data-journey=changes]').click();
              if (count('.jChanges article .jProof') !== 3) return false;
              document.querySelector('[data-journey=film]').click();
              if (count('[data-jump-shot]') !== 8 || !el('jCover')) return false;
              el('jEdit').click();
              const cuts = document.querySelectorAll('#cinema [data-cut]');
              if (cuts.length !== 8 || el('cinTime').value !== '60' ||
                  el('cinTitle').value !== ai.film.title || count('.cinStoryRow') !== 8) return false;
              for (const [i, shot] of ai.film.shots.entries()) {
                cuts[i].click();
                if (cuts[i].getAttribute('aria-pressed') !== 'true' ||
                    el('cinSpeech'+i).value !== shot.voice || el('cinText'+i).value !== shot.caption) return false;
              }
              const voice = el('cinVoice');
              const ready = !!(echoCanNarrate() && window.AudioContext && window.OfflineAudioContext);
              if (!ready || !engine.neural || !el('cinSpeaker') || el('cinSpeaker').value !== '81' || voice.disabled === ready || voice.checked !== ready) return false;
              el('cinQuotes').click();
              if (!el('cinScript').hidden || !voice.disabled) return false;
              el('cinQuotes').click();
              if (el('cinScript').hidden || voice.disabled === ready) return false;
              window.voiceCheck = ready ? 'pending' : 'unavailable';
              if (ready) echoNarrate('纸桥实验').then(bytes => {
                window.voiceCheck = bytes.byteLength > 2048 ? 'audible' : 'failed';
              }).catch(() => { window.voiceCheck = 'failed'; });
              return true;
            })()");
            if (journey != "true") { Fail("GPT journey failed."); return; }
            Log("PASS GPT journey, 28 excerpts, 4 profiles, 7 milestones, 3 year comparisons, 8 editable movie scenes");
            string voiceCheck = "0";
            for (int i = 0; i < 450 && voiceCheck == "0"; i++)
            {
                await Task.Delay(100);
                voiceCheck = await core.ExecuteScriptAsync(
                    "({pending:0,unavailable:1,audible:2})[window.voiceCheck]");
            }
            if (voiceCheck != "1" && voiceCheck != "2") { Fail("Narration check failed."); return; }
            Log(voiceCheck == "2" ? "PASS local narration, Chinese WAV" :
                                    "PASS local narration, unavailable voice disabled");
            string started = await core.ExecuteScriptAsync(@"(() => {
              el('dismiss').click();
              el('exit').click();
              const json = JSON.stringify([{id:'sample', title:'虚构的摄影练习', messages:[
                {role:'user',create_time:'2026-04-01T12:00:00Z',content:'怎样记录花朵的变化？'},
                {role:'assistant',create_time:'2026-04-01T12:00:01Z',content:'每天下午拍一张照片。'}
              ]}]);
              const data = new DataTransfer();
              data.items.add(new File([json], 'conversations.json', {type:'application/json'}));
              document.dispatchEvent(new DragEvent('drop', {dataTransfer:data, cancelable:true}));
              return true;
            })()");
            if (started != "true") { Fail("Drop failed."); return; }
            for (int i = 0; i < 120 && !closing; i++)
            {
                await Task.Delay(100);
                if (await core.ExecuteScriptAsync(
                    "!!(reading && !isDemo && current().total === 1 && el('deskDeep') && !el('desktopLibrary').hidden)") == "true")
                {
                    Log("PASS synthetic JSON drop and annual statistics");
                    result = 0;
                    BeginInvoke(new Action(Close));
                    return;
                }
            }
            Fail("Synthetic import failed.");
        }
        catch (Exception ex) { Fail("Smoke test interrupted.", ex); }
    }
}

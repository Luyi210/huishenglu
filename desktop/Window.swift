import Cocoa
import UniformTypeIdentifiers
import WebKit

// Single-window Mac client. Only the bundled helper owns the ChatGPT session.
// No access token, imported message, or browser profile crosses the native bridge.
@MainActor
final class Reader: NSObject, NSApplicationDelegate, NSWindowDelegate,
                    WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    private var window: NSWindow!
    private var web: WKWebView?
    private var service: Process?
    private var input: Pipe?
    private var output: Pipe?
    private var ready = Data()
    private var home: URL?
    private var recovering = false
    private var stopping = false
    private var loaded = false
    private let smoke = ProcessInfo.processInfo.environment["ECHO_SMOKE"] == "1"
    private var smokeExport = false
    private var smokeCallback = false
    private var attempt = 0

    private struct PendingFile {
        let staging: URL
        let target: URL
        let replace: Bool
    }
    private var saves: [ObjectIdentifier: PendingFile] = [:]

    func applicationDidFinishLaunching(_ notification: Notification) {
        installMenus()
        let visible = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1320, height: 880)
        let frame = NSRect(x: 0, y: 0, width: min(1240, visible.width * 0.91),
                           height: min(850, visible.height * 0.90))
        window = NSWindow(contentRect: frame, styleMask: [.titled, .closable, .resizable, .miniaturizable],
                          backing: .buffered, defer: false)
        window.title = "回声录"
        window.delegate = self
        window.isReleasedWhenClosed = false
        window.isRestorable = false
        window.contentMinSize = NSSize(width: 660, height: 540)
        window.center()
        if !smoke { window.setFrameAutosaveName("EchoMain") }
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        start()
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows: Bool) -> Bool {
        if window.isMiniaturized { window.deminiaturize(nil) }
        window.makeKeyAndOrderFront(nil)
        return true
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func applicationWillTerminate(_ notification: Notification) {
        stopping = true
        stop()
    }

    private func installMenus() {
        let bar = NSMenu()
        func menu(_ title: String) -> NSMenu {
            let item = bar.addItem(withTitle: title, action: nil, keyEquivalent: "")
            let sub = NSMenu(title: title)
            item.submenu = sub
            return sub
        }
        func item(_ parent: NSMenu, _ title: String, _ key: String, _ action: Selector,
                  _ target: AnyObject? = nil, _ mask: NSEvent.ModifierFlags = [.command]) {
            let m = parent.addItem(withTitle: title, action: action, keyEquivalent: key)
            m.target = target
            m.keyEquivalentModifierMask = mask
        }
        let application = menu("回声录")
        item(application, "关于回声录", "", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        application.addItem(.separator())
        item(application, "隐藏回声录", "h", #selector(NSApplication.hide(_:)))
        item(application, "隐藏其他", "h", #selector(NSApplication.hideOtherApplications(_:)), nil, [.option,.command])
        item(application, "全部显示", "", #selector(NSApplication.unhideAllApplications(_:)))
        application.addItem(.separator())
        item(application, "退出回声录", "q", #selector(NSApplication.terminate(_:)))
        let file = menu("文件")
        item(file, "导入 ChatGPT 记录…", "o", #selector(openRecords), self)
        item(file, "导出指南", "e", #selector(openGuide), self, [.shift,.command])
        file.addItem(.separator())
        item(file, "关闭窗口", "w", #selector(NSWindow.performClose(_:)))
        let edit = menu("编辑")
        item(edit, "撤销", "z", Selector(("undo:")))
        item(edit, "重做", "z", Selector(("redo:")), nil, [.shift,.command])
        edit.addItem(.separator())
        item(edit, "剪切", "x", #selector(NSText.cut(_:)))
        item(edit, "复制", "c", #selector(NSText.copy(_:)))
        item(edit, "粘贴", "v", #selector(NSText.paste(_:)))
        item(edit, "全选", "a", #selector(NSText.selectAll(_:)))
        let view = menu("显示")
        item(view, "放大", "+", #selector(zoomIn), self)
        item(view, "缩小", "-", #selector(zoomOut), self)
        item(view, "实际大小", "0", #selector(zoomDefault), self)
        view.addItem(.separator())
        item(view, "切换全屏", "f", #selector(NSWindow.toggleFullScreen(_:)), nil, [.control,.command])
        let windows = menu("窗口")
        item(windows, "最小化", "m", #selector(NSWindow.performMiniaturize(_:)))
        item(windows, "缩放", "", #selector(NSWindow.performZoom(_:)))
        NSApp.windowsMenu = windows
        NSApp.mainMenu = bar
    }

    @objc private func zoomIn() { if let web { web.pageZoom = min(2, web.pageZoom + 0.1) } }
    @objc private func zoomOut() { if let web { web.pageZoom = max(0.7, web.pageZoom - 0.1) } }
    @objc private func zoomDefault() { web?.pageZoom = 1 }
    @objc private func openRecords() { activateHomeButton("choose") }
    @objc private func openGuide() { activateHomeButton("guideBtn") }

    private func activateHomeButton(_ id: String) {
        guard let web, loaded, web.url == home, window.attachedSheet == nil else { return }
        // Both targets are hardcoded native menu items. WebKit treats evaluateJavaScript
        // as a user interaction, so the normal picker still owns the selected Files.
        web.evaluateJavaScript("""
          (() => {
            if ((typeof reading !== 'undefined' && reading) || document.body.classList.contains('reading')) return 'reading';
            if (document.querySelector('dialog[open]')) return 'modal';
            const button = document.getElementById('\(id)');
            if (!button) return 'missing';
            button.click();
            return 'done';
          })()
          """) { [weak self] value, _ in
            switch value as? String {
            case "reading": self?.notice("请先返回首页", "请先保存当前报告，再清空并返回首页。")
            case "modal": self?.notice("请先关闭当前面板", "当前操作完成后，可以从首页导入或查看导出指南。")
            case "done": break
            default: self?.notice("请稍候", "首页准备好后再试。")
            }
        }
    }

    private func start() {
        stop()
        recovering = false
        loaded = false
        attempt += 1
        let current = attempt
        let view = NSView()
        let label = NSTextField(labelWithString: "正在打开回声录…")
        label.translatesAutoresizingMaskIntoConstraints = false
        label.font = NSFont.systemFont(ofSize: 18, weight: .medium)
        view.addSubview(label)
        NSLayoutConstraint.activate([label.centerXAnchor.constraint(equalTo: view.centerXAnchor),
                                     label.centerYAnchor.constraint(equalTo: view.centerYAnchor)])
        window.contentView = view

        guard let resources = Bundle.main.resourceURL else { failed("找不到应用资源。"); return }
        let process = Process()
        process.executableURL = resources.deletingLastPathComponent().appendingPathComponent("Helpers/node")
        process.currentDirectoryURL = resources
        process.arguments = [resources.appendingPathComponent("ai/share-server.mjs").path]
        var env = ["ECHO_NATIVE": "1", "ECHO_PORT": "0"]
        let inherited = ProcessInfo.processInfo.environment
        // Do not inherit shell preloads or credentials into the bundled runtime.
        for key in ["HOME","TMPDIR","LANG","LC_ALL","HTTPS_PROXY","NO_PROXY",
                    "NODE_USE_ENV_PROXY","NODE_USE_SYSTEM_CA","NODE_EXTRA_CA_CERTS"] {
            env[key] = inherited[key]
        }
        process.environment = env
        let writer = Pipe(), reader = Pipe()
        process.standardInput = writer
        process.standardOutput = reader
        process.standardError = FileHandle.nullDevice
        service = process
        input = writer
        output = reader
        reader.fileHandleForReading.readabilityHandler = { [weak self] handle in
            let chunk = handle.availableData
            if chunk.isEmpty { handle.readabilityHandler = nil; return }
            DispatchQueue.main.async {
                guard let self, self.attempt == current, self.service != nil else { return }
                self.received(chunk)
            }
        }
        process.terminationHandler = { [weak self] child in
            DispatchQueue.main.async {
                guard let self, self.service === child else { return }
                self.failed("本机年报服务已断开。")
            }
        }
        do { try process.run() }
        catch { failed("无法启动内置服务。请检查应用包是否完整。"); return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 25) { [weak self] in
            guard let self, self.attempt == current, !self.loaded else { return }
            self.failed("本机年报服务启动超时。")
        }
    }

    private func stop() {
        loaded = false
        home = nil
        ready.removeAll()
        web?.uiDelegate = nil
        web?.navigationDelegate = nil
        web?.configuration.userContentController.removeScriptMessageHandler(forName: "openOfficial")
        web?.stopLoading()
        web = nil
        output?.fileHandleForReading.readabilityHandler = nil
        let child = service
        service = nil
        try? input?.fileHandleForWriting.close()
        if let child, child.isRunning { child.terminate() }
        input = nil
        output = nil
        for save in saves.values { discard(save) }
        saves.removeAll()
    }

    private func received(_ chunk: Data) {
        guard home == nil, !stopping, !recovering else { return }
        ready.append(chunk)
        guard ready.count <= 512 else { failed("内置服务返回了无效的启动信息。"); return }
        guard let newline = ready.firstIndex(of: 10) else { return }
        let line = String(decoding: ready[..<newline], as: UTF8.self)
        let prefix = "ECHO_READY http://127.0.0.1:", suffix = "/chatgpt"
        guard line.hasPrefix(prefix), line.hasSuffix(suffix),
              let port = UInt16(line.dropFirst(prefix.count).dropLast(suffix.count)),
              port > 1023, line == prefix + String(port) + suffix,
              let url = URL(string: "http://127.0.0.1:\(port)/chatgpt") else {
            failed("内置服务未提供有效的本机地址。")
            return
        }
        home = url
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        let bridge = """
          if (location.href === '\(url.absoluteString)') {
            Object.defineProperty(window, 'echoDesktopOpen', {value: function(raw) {
              if (typeof raw !== 'string' || !raw.startsWith('https://auth.openai.com/')) return false;
              window.webkit.messageHandlers.openOfficial.postMessage(raw);
              return true;
            }});
          }
          """
        config.userContentController.add(self, name: "openOfficial")
        config.userContentController.addUserScript(WKUserScript(source: bridge, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        let browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.allowsBackForwardNavigationGestures = false
        browser.allowsLinkPreview = false
        web = browser
        window.contentView = browser
        window.makeFirstResponder(browser)
        browser.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 20))
    }

    private func notice(_ title: String, _ body: String) {
        guard !stopping, !smoke, window.attachedSheet == nil else { return }
        let alert = NSAlert()
        alert.messageText = title
        alert.informativeText = body
        alert.addButton(withTitle: "好")
        alert.beginSheetModal(for: window)
    }

    private func failed(_ message: String) {
        guard !stopping, !recovering else { return }
        if smoke { finishSmoke(nil); return }
        recovering = true
        let alert = NSAlert()
        alert.messageText = "回声录需要重新连接"
        alert.informativeText = message + (loaded ? " 重新启动会清空当前报告，并需要重新登录。可先留在当前窗口保存报告。" : " 你可以重试，或退出后重新打开应用。")
        alert.addButton(withTitle: "重新启动")
        alert.addButton(withTitle: loaded ? "留在当前窗口" : "退出")
        alert.beginSheetModal(for: window) { [weak self] result in
            guard let self else { return }
            if result == .alertFirstButtonReturn { self.start() }
            else if !self.loaded { NSApp.terminate(nil) }
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard webView === web, webView.url == home else { return }
        loaded = true
        if smoke { runSmoke(webView) }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        if webView === web && !loaded { failed("未能加载本机页面。") }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if webView === web && !loaded { failed("本机页面未能完成加载。") }
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        guard webView === web else { return }
        loaded = false
        failed("显示进程意外结束，请重新导入记录。")
    }

    private func allowedOfficial(_ url: URL) -> Bool {
        guard let home, url.scheme == "https", url.user == nil, url.password == nil,
              url.port == nil, url.fragment == nil, url.absoluteString.count < 16384 else { return false }
        switch url.host {
        case "auth.openai.com":
            let callback = home.deletingLastPathComponent().appendingPathComponent("auth/callback")
            let params = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
            let targets = params.filter { $0.name == "redirect_uri" }
            return url.path == "/api/accounts/authorize" && targets.count == 1 && targets.first?.value == callback.absoluteString
        case "chatgpt.com":
            return url.query == nil && ["/settings/usage","/settings/data-controls"].contains(url.path)
        case "help.openai.com":
            return url.query == nil && url.path == "/en/articles/7260999-exporting-your-chatgpt-history-and-data"
        default: return false
        }
    }

    private func openOfficial(_ url: URL) {
        guard allowedOfficial(url) else { return }
        if smoke {
            if url.host == "auth.openai.com" { smokeCallback = true }
            return
        }
        if !NSWorkspace.shared.open(url) {
            notice("无法打开浏览器", "请检查默认浏览器设置后再试。")
        }
    }
    // WKWebView may route a target="_blank" anchor straight to its UI delegate.
    // Never create a second view with the privileged script bridge.
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if webView === web, webView.url == home, action.sourceFrame.isMainFrame,
           action.targetFrame == nil, let url = action.request.url { openOfficial(url) }
        return nil
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.webView === web, message.frameInfo.isMainFrame, web?.url == home,
              message.frameInfo.request.url == home, message.name == "openOfficial",
              let text = message.body as? String, let url = URL(string: text), url.host == "auth.openai.com" else { return }
        openOfficial(url)
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard webView === web, let home, let url = action.request.url else { decisionHandler(.cancel); return }
        if url == home, action.request.httpMethod == "GET", action.targetFrame?.isMainFrame == true {
            decisionHandler(.allow)
            return
        }
        if webView.url == home, action.sourceFrame.isMainFrame {
            if action.shouldPerformDownload, url.scheme == "blob", let port = home.port,
               url.absoluteString.hasPrefix("blob:http://127.0.0.1:\(port)/") {
                decisionHandler(.download)
                return
            }
            if action.navigationType == .linkActivated || action.targetFrame == nil {
                openOfficial(url)
            }
        }
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        guard !smoke, webView === web, webView.url == home, frame.isMainFrame, window.attachedSheet == nil
        else { completionHandler(nil); return }
        let panel = NSOpenPanel()
        panel.title = parameters.allowsMultipleSelection ? "选择 ChatGPT 导出包或对话分卷" : "选择电影配乐或年度手帐"
        panel.prompt = "导入"
        panel.allowedContentTypes = parameters.allowsMultipleSelection ? [.zip, .json] : [.audio, .html]
        panel.canChooseDirectories = false
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.beginSheetModal(for: window) { result in completionHandler(result == .OK ? panel.urls : nil) }
    }

    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                  suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let safeName = (suggestedFilename as NSString).lastPathComponent
        let ext = (safeName as NSString).pathExtension.lowercased()
        if smoke {
            smokeExport = ext == "html"
            completionHandler(nil)
            return
        }
        guard !smoke, ["png","jpg","jpeg","txt","md","json","pdf","mp4","webm","zip","html"].contains(ext),
              window.attachedSheet == nil else { completionHandler(nil); return }
        let panel = NSSavePanel()
        panel.title = "保存报告"
        panel.canCreateDirectories = true
        panel.nameFieldStringValue = safeName
        if let type = UTType(filenameExtension: ext) { panel.allowedContentTypes = [type] }
        panel.beginSheetModal(for: window) { [weak self] result in
            guard let self, result == .OK, let target = panel.url, !self.stopping else {
                completionHandler(nil)
                return
            }
            // WebKit needs a new path. Stage alongside the chosen volume and only
            // replace an existing document after the user approves in NSSavePanel.
            do {
                let files = FileManager.default
                let dir = try files.url(for: .itemReplacementDirectory, in: .userDomainMask,
                                       appropriateFor: target, create: true)
                let staging = dir.appendingPathComponent(UUID().uuidString + "." + ext)
                self.saves[ObjectIdentifier(download)] = PendingFile(staging: staging, target: target,
                                                             replace: files.fileExists(atPath: target.path))
                completionHandler(staging)
            } catch {
                completionHandler(nil)
                self.notice("未能创建文件", "请重试并选择有写入权限的位置。")
            }
        }
    }
    private func discard(_ file: PendingFile) {
        try? FileManager.default.removeItem(at: file.staging.deletingLastPathComponent())
    }
    func downloadDidFinish(_ download: WKDownload) {
        guard let file = saves.removeValue(forKey: ObjectIdentifier(download)) else { return }
        defer { discard(file) }
        do {
            if file.replace {
                _ = try FileManager.default.replaceItemAt(file.target, withItemAt: file.staging)
            } else {
                try FileManager.default.moveItem(at: file.staging, to: file.target)
            }
        } catch { notice("未能保存文件", "请确认保存位置有可用空间及写入权限，然后重试。") }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        guard let file = saves.removeValue(forKey: ObjectIdentifier(download)) else { return }
        discard(file)
        notice("保存中断", "请重新保存这份报告。")
    }

    // Packaging check. Only synthetic in-memory data. The download is cancelled
    // before showing a file panel and the test never authorizes a model request.
    private func runSmoke(_ browser: WKWebView) {
        browser.evaluateJavaScript("""
          (() => {
            el('demo').click()
            const info=window.echoSmokeStats={
              reports:document.querySelectorAll('#desktopLibrary [data-report]').length,
              scenes:document.querySelectorAll('#steps button').length,
              bridge:typeof window.echoDesktopOpen === 'function'
            }
            window.echoDesktopOpen("https://auth.openai.com/api/accounts/authorize?redirect_uri="+encodeURIComponent(location.origin+"/auth/callback"))
            document.querySelector('[data-lens="tree"]').click()
            info.skills=document.querySelectorAll('#partBody [data-skill]').length
            el('bookCinema').click()
            info.filmCuts=document.querySelectorAll('#cinema [data-cut]').length
            info.film=el('cinFrame').width===1280 && el('cinTitle').value.length>0
            info.filmRecorder=cinemaTypes(true).length>0 && !el('cinMake').disabled
            el('cinRatio').value='tall'
            el('cinRatio').dispatchEvent(new Event('change'))
            info.portrait=el('cinFrame').height===1280 && el('cinFrame').width===720
            el('dismiss').click()
            document.querySelector('[data-lens="tree"]').click()
            el('saveCollection').click()
            el('saveFile').click()
            el('dismiss').click()
            el('exit').click()
            el('journeyDemo').click()
            info.journeyItems=deepJob.result.journey.sampled
            info.traits=document.querySelectorAll('.jDeepTraits article').length
            document.querySelector('[data-journey="project"]').click()
            info.milestones=document.querySelectorAll('.jThread li').length
            document.querySelector('[data-journey="changes"]').click()
            info.changes=document.querySelectorAll('.jChanges article').length
            document.querySelector('[data-journey="film"]').click()
            info.script=document.querySelectorAll('[data-jump-shot]').length
            el('jEdit').click()
            info.gptFilm=el('cinTitle').value===deepJob.result.journey.film.title &&
              document.querySelectorAll('.cinStoryRow').length===8 && !!el('cinSpeech7').value
            info.localVoice=!el('cinVoice').disabled
            el('dismiss').click()
            el('exit').click()
            const zip=Uint8Array.from(atob('UEsDBBQAAAAIAGWVk130ma+0lwAAANgAAAAbAAAAZGF0YS9jb252ZXJzYXRpb25zLTAwMS5qc29ui65WykxRslJQSq1IzC3ISVXSUVAqySwBMoBiz5fserKvGySUm1pcnJieWgwUja5WKsqHyJcWpxaBZJOLUhNLUuNLMnNBwobmZhYGYACSys8rSc0rAal+1jHxWfPmZ929T3Y0PN2z4Hnr8ued7Y8bmpRqdRQQZiYWF2cWlyQCteA02BLN4BfrpwLR81XTX+zbCTYvtjYWAFBLAQIUAxQAAAAIAGWVk130ma+0lwAAANgAAAAbAAAAAAAAAAAAAACAAQAAAABkYXRhL2NvbnZlcnNhdGlvbnMtMDAxLmpzb25QSwUGAAAAAAEAAQBJAAAA0AAAAAAA'),s=>s.charCodeAt(0))
            importFiles([new File([zip],'sample.zip',{type:'application/zip'})])
            return true
          })()
          """) { [weak self] _, error in
            guard let self else { return }
            guard error == nil else { self.finishSmoke(nil); return }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                browser.evaluateJavaScript("""
                  if(reading&&!isDemo){
                    window.echoSmokeStats.zipMessages=current().total
                    prepare(2026,'combined')
                  }
                  true
                  """) { _, _ in
                    DispatchQueue.main.asyncAfter(deadline:.now()+1.2) {
                        browser.evaluateJavaScript("""
                          JSON.stringify({...window.echoSmokeStats,saveDialog:\(self.smokeExport),authBridge:\(self.smokeCallback),
                            person:deepJob?.reader?.counts?.user,assistant:deepJob?.reader?.counts?.assistant,
                            modes:el('journeyMode')?.options.length,consent:!!el('runDeep'),fail:el('runDeep')?'':el('heading').textContent})
                          """) { value, _ in self.finishSmoke(value as? String) }
                    }
                }
            }
        }
    }
    private func finishSmoke(_ value: String?) {
        guard !stopping else { return }
        print("ECHO_SMOKE " + (value ?? "{\"failed\":true}"))
        fflush(stdout)
        NSApp.terminate(nil)
    }
}

MainActor.assumeIsolated {
    let application = NSApplication.shared
    let reader = Reader()
    application.setActivationPolicy(.regular)
    application.delegate = reader
    withExtendedLifetime(reader) { application.run() }
}

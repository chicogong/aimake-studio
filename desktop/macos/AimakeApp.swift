import AppKit
import Darwin
import Foundation
import UniformTypeIdentifiers
import WebKit
#if !AIMAKE_DEV
import Sparkle
#endif

struct LaunchOptions {
    var url: String?
    var cliPath: String?
    var deckPath: String?
    var workspaceDir: String?
    var selfTestJsonPath: String?

    static func parse(_ args: [String]) -> LaunchOptions {
        var opts = LaunchOptions()
        var index = 1
        while index < args.count {
            let arg = args[index]
            switch arg {
            case "--url":
                if index + 1 < args.count {
                    opts.url = args[index + 1]
                    index += 1
                }
            case "--cli":
                if index + 1 < args.count {
                    opts.cliPath = args[index + 1]
                    index += 1
                }
            case "--deck":
                if index + 1 < args.count {
                    opts.deckPath = args[index + 1]
                    index += 1
                }
            case "--workspace":
                if index + 1 < args.count {
                    opts.workspaceDir = args[index + 1]
                    index += 1
                }
            case "--self-test-json":
                if index + 1 < args.count {
                    opts.selfTestJsonPath = args[index + 1]
                    index += 1
                }
            default:
                if arg.hasPrefix("aimake://") {
                    // Direct URL argument fallback
                }
            }
            index += 1
        }
        return opts
    }
}

private func canBindLoopbackPort(_ port: UInt16) -> Bool {
    let sock = Darwin.socket(AF_INET, SOCK_STREAM, IPPROTO_TCP)
    guard sock >= 0 else { return false }
    defer { Darwin.close(sock) }
    var reuse: Int32 = 1
    setsockopt(sock, SOL_SOCKET, SO_REUSEADDR, &reuse, socklen_t(MemoryLayout<Int32>.size))
    var addr = sockaddr_in()
    addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
    addr.sin_family = sa_family_t(AF_INET)
    addr.sin_port = port.bigEndian
    addr.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))
    let res = withUnsafePointer(to: &addr) { ptr in
        ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
            Darwin.bind(sock, sockPtr, socklen_t(MemoryLayout<sockaddr_in>.size))
        }
    }
    return res == 0
}

private func findPreferredOrEphemeralLoopbackPort(preferred: UInt16) -> Int {
    if let envStr = ProcessInfo.processInfo.environment["AIMAKE_DESKTOP_PORT"],
       let envPort = UInt16(envStr), envPort > 1024, canBindLoopbackPort(envPort) {
        return Int(envPort)
    }
    if canBindLoopbackPort(preferred) {
        return Int(preferred)
    }
    return findEphemeralLoopbackPort()
}

private func findEphemeralLoopbackPort() -> Int {
    let sock = Darwin.socket(AF_INET, SOCK_STREAM, IPPROTO_TCP)
    guard sock >= 0 else { return 4319 }
    defer { Darwin.close(sock) }

    var reuse: Int32 = 1
    setsockopt(sock, SOL_SOCKET, SO_REUSEADDR, &reuse, socklen_t(MemoryLayout<Int32>.size))

    var addr = sockaddr_in()
    addr.sin_len = UInt8(MemoryLayout<sockaddr_in>.size)
    addr.sin_family = sa_family_t(AF_INET)
    addr.sin_port = in_port_t(0).bigEndian
    addr.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))

    let bindResult = withUnsafePointer(to: &addr) { ptr in
        ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
            Darwin.bind(sock, sockPtr, socklen_t(MemoryLayout<sockaddr_in>.size))
        }
    }
    guard bindResult == 0 else { return 4319 }

    var boundAddr = sockaddr_in()
    var len = socklen_t(MemoryLayout<sockaddr_in>.size)
    let nameResult = withUnsafeMutablePointer(to: &boundAddr) { ptr in
        ptr.withMemoryRebound(to: sockaddr.self, capacity: 1) { sockPtr in
            Darwin.getsockname(sock, sockPtr, &len)
        }
    }
    guard nameResult == 0 else { return 4319 }
    return Int(UInt16(bigEndian: boundAddr.sin_port))
}

private func resolveNodeBinary() -> String? {
    let fm = FileManager.default
    let env = ProcessInfo.processInfo.environment
    if let explicit = env["NODE_BINARY"], !explicit.isEmpty {
        return fm.isExecutableFile(atPath: explicit) ? explicit : nil
    }
    if let node = Bundle.main.url(forAuxiliaryExecutable: "node"), fm.isExecutableFile(atPath: node.path) {
        return node.path
    }
    let home = NSHomeDirectory()
    var candidates = [
        "/opt/homebrew/bin/node",
        "/usr/local/bin/node",
        "\(home)/.fnm/current/bin/node",
        "\(home)/.volta/bin/node",
        "\(home)/.proto/bin/node",
        "\(home)/.asdf/shims/node",
        "/usr/bin/node",
    ]
    let nvmDir = "\(home)/.nvm/versions/node"
    if let versions = try? fm.contentsOfDirectory(atPath: nvmDir) {
        for v in versions.sorted().reversed() {
            let nvmBin = "\(nvmDir)/\(v)/bin/node"
            if fm.isExecutableFile(atPath: nvmBin) {
                candidates.insert(nvmBin, at: 0)
                break
            }
        }
    }
    let pathDirs = (env["PATH"] ?? "").split(separator: ":").map(String.init)
    candidates.append(contentsOf: pathDirs.map { "\($0)/node" })

    for candidate in candidates where fm.isExecutableFile(atPath: candidate) {
        return candidate
    }
    return nil
}

private func slugifyClipTitle(_ raw: String) -> String {
    let lowered = raw.lowercased()
    var out = ""
    var lastHyphen = false
    for scalar in lowered.unicodeScalars {
        if CharacterSet.alphanumerics.contains(scalar) {
            out.unicodeScalars.append(scalar)
            lastHyphen = false
        } else if !lastHyphen && !out.isEmpty {
            out.append("-")
            lastHyphen = true
        }
    }
    let trimmed = out.trimmingCharacters(in: CharacterSet(charactersIn: "-"))
    return trimmed.isEmpty ? "clip" : String(trimmed.prefix(48))
}

private func jsonLiteralString(_ value: String) -> String {
    if let data = try? JSONEncoder().encode(value),
       let encoded = String(data: data, encoding: .utf8) {
        return encoded
    }
    return "\"\""
}

private func jsonObjectLiteral(_ dict: [String: Any]) -> String {
    if JSONSerialization.isValidJSONObject(dict),
       let data = try? JSONSerialization.data(withJSONObject: dict, options: []),
       let encoded = String(data: data, encoding: .utf8) {
        return encoded
    }
    return "{\"ok\":false}"
}

@MainActor
final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, NSWindowDelegate {
    private var options: LaunchOptions
    private var window: NSWindow!
    private var webView: WKWebView!
    private var statusItem: NSStatusItem?
    private var checkingTermination = false
    private var isTerminating = false
    #if AIMAKE_DEV
    var devLaunchURL: String? { options.url }
    #else
    private lazy var updaterController = SPUStandardUpdaterController(startingUpdater: false, updaterDelegate: nil, userDriverDelegate: nil)
    #endif

    private var childProcess: Process?
    private var readinessTask: Task<Void, Never>?
    private var studioNavigation: WKNavigation?
    private var startupErrorVisible = false
    private var studioOrigin: String?
    private var hasNavigatedToStudio = false
    private var hasFinishedInitialLoad = false
    private var selfTestStarted = false
    private var pendingDeepLinks: [String] = []
    private var selfTestWatchdog: DispatchWorkItem?
    private var selfTestPhase = ""
    private var appearanceMode = "system"
    private static let appearanceKey = "studioAppearance"
    private static let studioPreferencesKey = "studioPreferences"

    private var isDevelopmentBuild: Bool {
        Bundle.main.bundleIdentifier == "cc.aimake.desktop.dev"
    }

    private static let defaultWindowTitle = "Aimake Studio · 爱创工坊"
    private static let desktopShellId = "appkit-wkwebview"
    private static let desktopVersion = Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "development"

    init(options: LaunchOptions) {
        self.options = options
        super.init()
    }

    var isSelfTestMode: Bool {
        options.selfTestJsonPath != nil
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        let stored = UserDefaults.standard.string(forKey: Self.appearanceKey) ?? "system"
        if ["system", "light", "paper", "dark"].contains(stored) {
            appearanceMode = stored
        }
        setupMainMenu()
        setupStatusBarItem()
        setupMainWindowAndWebView()
        #if !AIMAKE_DEV
        if !isSelfTestMode { updaterController.startUpdater() }
        #endif

        scheduleSelfTestWatchdog(for: "local server startup", after: 20)

        startTargetSession()
    }

    func application(_ application: NSApplication, open urls: [URL]) {
        if !isSelfTestMode {
            showMainWindow(nil)
        }
        for url in urls {
            dispatchDeepLink(url.absoluteString)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool {
        return isSelfTestMode
    }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag {
            showMainWindow(nil)
        }
        return true
    }

    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard hasFinishedInitialLoad, !isSelfTestMode, !isTerminating, let wv = webView else { return .terminateNow }
        guard !checkingTermination else { return .terminateLater }
        checkingTermination = true
        Task { @MainActor [weak self] in
            guard let self, !self.isTerminating else {
                sender.reply(toApplicationShouldTerminate: true)
                return
            }
            let snapshot = try? await wv.callAsyncJavaScript("""
                return await Promise.race([
                    (typeof window.__aimakePrepareToQuit === 'function' ? window.__aimakePrepareToQuit() : Promise.resolve({ready: true})),
                    new Promise(resolve => setTimeout(() => resolve({ready: true}), 1500))
                ]);
                """, arguments: [:], in: nil, contentWorld: .page) as? [String: Any]
            var ready = snapshot?["ready"] as? Bool == true
            if ready {
                #if AIMAKE_DEV
                DevUpdateMenu.preserveSession(workspace: snapshot?["workspace"] as? String, deck: snapshot?["deck"] as? String)
                #endif
                if options.url == nil, let workspace = snapshot?["workspace"] as? String,
                   let deck = snapshot?["deck"] as? String {
                    UserDefaults.standard.set(["workspace": workspace, "deck": deck], forKey: "lastStudioDocument")
                }
            } else {
                #if AIMAKE_DEV
                DevUpdateMenu.cancelRequestedRelaunch()
                #endif
                let alert = NSAlert()
                alert.messageText = "退出前检查工作区"
                alert.informativeText = (snapshot?["reason"] as? String ?? "暂时无法确认草稿是否已保存。") + " 仍然退出可能丢失未保存的修改。"
                alert.addButton(withTitle: "返回工作台")
                alert.addButton(withTitle: "仍然退出")
                ready = alert.runModal() == .alertSecondButtonReturn
            }
            checkingTermination = false
            sender.reply(toApplicationShouldTerminate: ready)
        }
        return .terminateLater
    }

    func applicationWillTerminate(_ notification: Notification) {
        isTerminating = true
        selfTestWatchdog?.cancel()
        selfTestWatchdog = nil
        #if AIMAKE_DEV
        DevUpdateMenu.commitRequestedRelaunch()
        #endif
        if let wv = webView {
            wv.stopLoading()
            wv.navigationDelegate = nil
            wv.uiDelegate = nil
            wv.configuration.userContentController.removeScriptMessageHandler(forName: "aimakeNative")
            wv.configuration.userContentController.removeScriptMessageHandler(forName: "aimake")
        }
        window?.delegate = nil
        if let item = statusItem {
            NSStatusBar.system.removeStatusItem(item)
            statusItem = nil
        }
        terminateStudioChildProcess()
    }

    // MARK: - Menus & Status Bar

    private func setupMainMenu() {
        let mainMenu = NSMenu()

        // 1. Aimake menu
        let appName = isDevelopmentBuild ? "Aimake Dev" : "Aimake"
        let appMenuItem = NSMenuItem(title: appName, action: nil, keyEquivalent: "")
        let appMenu = NSMenu(title: appName)
        appMenu.addItem(withTitle: "About \(appName)", action: #selector(orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        let settingsItem = NSMenuItem(title: "设置…", action: #selector(openStudioSettings(_:)), keyEquivalent: ",")
        settingsItem.target = self
        appMenu.addItem(settingsItem)
        #if AIMAKE_DEV
        let updates = NSMenuItem(title: "检查开发版更新…", action: #selector(confirmDevUpdate(_:)), keyEquivalent: "")
        updates.target = self
        if !isSelfTestMode { DevUpdateMenu.observe(updates) }
        #else
        let updates = NSMenuItem(title: "检查更新…", action: #selector(SPUStandardUpdaterController.checkForUpdates(_:)), keyEquivalent: "")
        updates.target = updaterController
        #endif
        appMenu.addItem(updates)
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide \(appName)", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        let hideOthers = appMenu.addItem(
            withTitle: "Hide Others",
            action: #selector(NSApplication.hideOtherApplications(_:)),
            keyEquivalent: "h"
        )
        hideOthers.keyEquivalentModifierMask = [.command, .option]
        appMenu.addItem(withTitle: "Show All", action: #selector(NSApplication.unhideAllApplications(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Quit \(appName)", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appMenuItem.submenu = appMenu
        mainMenu.addItem(appMenuItem)

        // 2. File menu
        let fileMenuItem = NSMenuItem(title: "File", action: nil, keyEquivalent: "")
        let fileMenu = NSMenu(title: "File")
        let quickClipItem = NSMenuItem(title: "Quick Clip to Wiki", action: #selector(triggerQuickClipMenu(_:)), keyEquivalent: "k")
        quickClipItem.keyEquivalentModifierMask = [.command, .shift]
        quickClipItem.target = self
        fileMenu.addItem(quickClipItem)
        let reloadItem = NSMenuItem(title: "Reload Studio", action: #selector(reloadStudioWebView(_:)), keyEquivalent: "r")
        reloadItem.target = self
        fileMenu.addItem(reloadItem)
        fileMenu.addItem(.separator())
        fileMenu.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        fileMenuItem.submenu = fileMenu
        mainMenu.addItem(fileMenuItem)

        // 2b. Edit menu (required for Cmd+X/C/V/A/Z in WKWebView inputs & textareas)
        let editMenuItem = NSMenuItem(title: "Edit", action: nil, keyEquivalent: "")
        let editMenu = NSMenu(title: "Edit")
        editMenu.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        let redoItem = NSMenuItem(title: "Redo", action: Selector(("redo:")), keyEquivalent: "z")
        redoItem.keyEquivalentModifierMask = [.command, .shift]
        editMenu.addItem(redoItem)
        editMenu.addItem(.separator())
        editMenu.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        editMenu.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        editMenu.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        editMenu.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editMenuItem.submenu = editMenu
        mainMenu.addItem(editMenuItem)

        // 3. View menu (2.0 Calm Studio 4-Step Loop: Intake ⌘1, Author ⌘2, Stage ⌘3, Deliver ⌘4)
        let viewMenuItem = NSMenuItem(title: "View", action: nil, keyEquivalent: "")
        let viewMenu = NSMenu(title: "View")

        let intakeItem = NSMenuItem(title: "Intake (素材摄入)", action: #selector(switchStepIntake(_:)), keyEquivalent: "1")
        intakeItem.keyEquivalentModifierMask = [.command]
        intakeItem.target = self
        viewMenu.addItem(intakeItem)

        let authorItem = NSMenuItem(title: "Author (灵感创作)", action: #selector(switchStepAuthor(_:)), keyEquivalent: "2")
        authorItem.keyEquivalentModifierMask = [.command]
        authorItem.target = self
        viewMenu.addItem(authorItem)

        let stageItem = NSMenuItem(title: "Stage (编排舞台)", action: #selector(switchStepStage(_:)), keyEquivalent: "3")
        stageItem.keyEquivalentModifierMask = [.command]
        stageItem.target = self
        viewMenu.addItem(stageItem)

        let deliverItem = NSMenuItem(title: "Deliver (导出交付)", action: #selector(switchStepDeliver(_:)), keyEquivalent: "4")
        deliverItem.keyEquivalentModifierMask = [.command]
        deliverItem.target = self
        viewMenu.addItem(deliverItem)

        viewMenu.addItem(.separator())
        let immersiveItem = NSMenuItem(title: "沉浸模式 (收起/恢复侧栏)", action: #selector(toggleImmersiveModeMenu(_:)), keyEquivalent: "\\")
        immersiveItem.keyEquivalentModifierMask = [.command]
        immersiveItem.target = self
        viewMenu.addItem(immersiveItem)

        let prevItem = NSMenuItem(title: "上一个作品 / 视频", action: #selector(prevStudioItemMenu(_:)), keyEquivalent: "[")
        prevItem.keyEquivalentModifierMask = [.command]
        prevItem.target = self
        viewMenu.addItem(prevItem)

        let nextItem = NSMenuItem(title: "下一个作品 / 视频", action: #selector(nextStudioItemMenu(_:)), keyEquivalent: "]")
        nextItem.keyEquivalentModifierMask = [.command]
        nextItem.target = self
        viewMenu.addItem(nextItem)

        let resetLayoutItem = NSMenuItem(title: "恢复默认侧栏宽度", action: #selector(resetLayoutWidthsMenu(_:)), keyEquivalent: "0")
        resetLayoutItem.keyEquivalentModifierMask = [.command, .option]
        resetLayoutItem.target = self
        viewMenu.addItem(resetLayoutItem)

        viewMenu.addItem(.separator())
        let zoomInItem = NSMenuItem(title: "放大界面 (Zoom In)", action: #selector(zoomInMenu(_:)), keyEquivalent: "=")
        zoomInItem.keyEquivalentModifierMask = [.command]
        zoomInItem.target = self
        viewMenu.addItem(zoomInItem)

        let zoomOutItem = NSMenuItem(title: "缩小界面 (Zoom Out)", action: #selector(zoomOutMenu(_:)), keyEquivalent: "-")
        zoomOutItem.keyEquivalentModifierMask = [.command]
        zoomOutItem.target = self
        viewMenu.addItem(zoomOutItem)

        let zoomResetItem = NSMenuItem(title: "实际大小 (Actual Size)", action: #selector(zoomResetMenu(_:)), keyEquivalent: "0")
        zoomResetItem.keyEquivalentModifierMask = [.command]
        zoomResetItem.target = self
        viewMenu.addItem(zoomResetItem)

        viewMenu.addItem(.separator())
        let fullScreenItem = NSMenuItem(
            title: "Toggle Full Screen",
            action: #selector(NSWindow.toggleFullScreen(_:)),
            keyEquivalent: "f"
        )
        fullScreenItem.keyEquivalentModifierMask = [.command, .control]
        viewMenu.addItem(fullScreenItem)

        viewMenuItem.submenu = viewMenu
        mainMenu.addItem(viewMenuItem)

        // 4. Export menu
        let exportMenuItem = NSMenuItem(title: "Export", action: nil, keyEquivalent: "")
        let exportMenu = NSMenu(title: "Export")
        let exportFormats: [(String, String, Selector)] = [
            ("Export Retina PNG", "P", #selector(exportPNG(_:))),
            ("Export Vector PDF", "D", #selector(exportPDF(_:))),
            ("Export Editable PPTX", "X", #selector(exportPPTX(_:))),
            ("Export 60fps MP4", "M", #selector(exportMP4(_:))),
            ("Export CapCut Draft", "J", #selector(exportCapCut(_:))),
            ("Copy WeChat Inline HTML", "C", #selector(exportWeChat(_:))),
        ]
        for (title, key, sel) in exportFormats {
            let item = NSMenuItem(title: title, action: sel, keyEquivalent: key.lowercased())
            item.keyEquivalentModifierMask = [.command, .shift]
            item.target = self
            exportMenu.addItem(item)
        }
        exportMenuItem.submenu = exportMenu
        mainMenu.addItem(exportMenuItem)

        NSApp.mainMenu = mainMenu
    }

    private func setupStatusBarItem() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        if let button = item.button {
            let iconSize = NSSize(width: 18, height: 18)
            let icon = NSImage(size: iconSize)
            // Register both densities at the same point size so AppKit can select one for the display.
            for resource in ["TrayIcon", "TrayIcon@2x"] {
                if let url = Bundle.main.url(forResource: resource, withExtension: "png"),
                   let data = try? Data(contentsOf: url),
                   let bitmap = NSBitmapImageRep(data: data) {
                    bitmap.size = iconSize
                    icon.addRepresentation(bitmap)
                }
            }

            if !icon.representations.isEmpty {
                icon.isTemplate = true
                button.image = icon
                button.imagePosition = .imageOnly
                button.title = ""
            } else {
                button.title = "✦ Aimake"
                button.font = NSFont.systemFont(ofSize: 13, weight: .semibold)
            }
            #if AIMAKE_DEV
            button.toolTip = DevUpdateMenu.isInstalledCopy ? "Aimake Dev" : "Aimake Dev · 临时构建"
            #else
            button.toolTip = "Aimake Studio · 爱创工坊"
            #endif
        }

        let trayMenu = NSMenu(title: "Aimake Studio")
        let headerItem = NSMenuItem(title: "Aimake Studio · 爱创工坊", action: nil, keyEquivalent: "")
        headerItem.isEnabled = false
        trayMenu.addItem(headerItem)
        trayMenu.addItem(.separator())

        let showWindow = NSMenuItem(title: "打开工作台 (Show Studio)", action: #selector(showMainWindow(_:)), keyEquivalent: "o")
        showWindow.target = self
        trayMenu.addItem(showWindow)

        let trendRadar = NSMenuItem(title: "灵感雷达 (Trend Radar)", action: #selector(triggerTrendRadarMenu(_:)), keyEquivalent: "r")
        trendRadar.target = self
        trayMenu.addItem(trendRadar)

        let quickClip = NSMenuItem(title: "快速剪辑 (Quick Clip)", action: #selector(triggerQuickClipMenu(_:)), keyEquivalent: "")
        quickClip.target = self
        trayMenu.addItem(quickClip)

        trayMenu.addItem(.separator())

        let quitItem = NSMenuItem(title: "退出 Aimake Studio", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        trayMenu.addItem(quitItem)

        item.menu = trayMenu
        self.statusItem = item
    }

    // MARK: - Window & WKWebView

    private func setupMainWindowAndWebView() {
        let contentController = WKUserContentController()
        let bootstrapJS = """
        (function() {
          window.__AIMAKE_DESKTOP__ = {
            platform: "macos",
            shell: "\(Self.desktopShellId)",
            version: "\(Self.desktopVersion)",
            appearance: "\(appearanceMode)"
          };
          window.__aimakePendingReplies = window.__aimakePendingReplies || new Map();
          window.__aimakeLastReply = null;
          if (typeof window.__aimakeNativeReply !== "function") {
            window.__aimakeNativeReply = function(id, payload) {
              window.__aimakeLastReply = { id: id, payload: payload };
              if (window.__aimakePendingReplies && window.__aimakePendingReplies.has(id)) {
                var resolve = window.__aimakePendingReplies.get(id);
                window.__aimakePendingReplies.delete(id);
                resolve(payload);
              }
              window.dispatchEvent(new CustomEvent("aimake:native-reply", {
                detail: { id: id, payload: payload }
              }));
            };
          }
          window.__aimakeInvokeNative = function(action, payload) {
            var reqId = "native_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
            return new Promise(function(resolve) {
              window.__aimakePendingReplies.set(reqId, resolve);
              window.webkit.messageHandlers.aimakeNative.postMessage({
                id: reqId,
                action: action,
                payload: payload || {}
              });
            });
          };
        })();
        """
        let userScript = WKUserScript(
            source: bootstrapJS,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        contentController.addUserScript(userScript)
        contentController.add(self, name: "aimakeNative")
        contentController.add(self, name: "aimake")

        let config = WKWebViewConfiguration()
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController = contentController
        config.preferences.setValue(true, forKey: "developerExtrasEnabled")
        if #available(macOS 12.3, *) {
            config.preferences.isElementFullscreenEnabled = true
        }

        let initialRect = NSRect(x: 0, y: 0, width: 1440, height: 920)
        let webView = WKWebView(frame: initialRect, configuration: config)
        webView.autoresizingMask = [.width, .height]
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.setValue(false, forKey: "drawsBackground")

        let styleMask: NSWindow.StyleMask = [.titled, .closable, .miniaturizable, .resizable]
        let win = NSWindow(
            contentRect: initialRect,
            styleMask: styleMask,
            backing: .buffered,
            defer: false
        )
        win.isRestorable = false
        win.isReleasedWhenClosed = false
        win.title = isDevelopmentBuild ? "Aimake Dev" : Self.defaultWindowTitle
        win.backgroundColor = NSColor.windowBackgroundColor
        win.titlebarAppearsTransparent = true
        win.contentMinSize = NSSize(width: 1080, height: 720)
        win.minSize = NSSize(width: 1080, height: 720)
        win.setContentSize(NSSize(width: 1440, height: 920))
        win.contentView = webView
        win.delegate = self
        win.collectionBehavior.insert(.fullScreenPrimary)
        let savedZoom = UserDefaults.standard.double(forKey: "aimake.desktop.pageZoom")
        if savedZoom >= 0.65 && savedZoom <= 1.8 {
            webView.pageZoom = savedZoom
        }
        win.center()

        self.webView = webView
        self.window = win
        applyNativeAppearance(appearanceMode)

        if isSelfTestMode {
            win.orderFrontRegardless()
        } else {
            let splashHtml = """
            <!DOCTYPE html>
            <html lang="zh-CN">
            <head>
              <meta charset="utf-8">
              <style>
                :root { color-scheme: light dark; }
                body {
                  margin: 0; height: 100vh; display: flex; flex-direction: column;
                  align-items: center; justify-content: center;
                  background: #eceae4; color: #141413; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif;
                  user-select: none; -webkit-user-select: none;
                }
                @media (prefers-color-scheme: dark) {
                  body { background: #0c0d0e; color: #f4f4f5; }
                }
                .splash-box {
                  display: flex; flex-direction: column; align-items: center; gap: 14px;
                }
                .spinner {
                  width: 28px; height: 28px; border: 2.5px solid rgba(24,24,27,0.12);
                  border-top-color: #18181b; border-radius: 50%;
                  animation: spin 0.8s linear infinite;
                }
                @media (prefers-color-scheme: dark) {
                  .spinner { border-color: rgba(255,255,255,0.15); border-top-color: #f4f4f5; }
                }
                @keyframes spin { to { transform: rotate(360deg); } }
                .title { font-size: 14px; font-weight: 600; letter-spacing: -0.01em; }
                .sub { font-size: 11.5px; opacity: 0.55; }
              </style>
            </head>
            <body>
              <div class="splash-box">
                <div class="spinner"></div>
                <div class="title">Aimake Studio · 爱创工坊</div>
                <div class="sub">正在启动本地创作内核与知识库…</div>
              </div>
            </body>
            </html>
            """
            webView.loadHTMLString(splashHtml, baseURL: nil)
            win.deminiaturize(nil)
            win.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        }
    }

    // MARK: - Studio Target Connection / Child Process Lifecycle

    private func prepareDevelopmentWorkspace() throws -> String {
        let files = FileManager.default
        let support = try files.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
        let workspace = support.appendingPathComponent("Aimake Dev/Workspace", isDirectory: true)
        try files.createDirectory(at: workspace, withIntermediateDirectories: true)
        return workspace.path
    }

    private func startTargetSession() {
        startupErrorVisible = false
        studioOrigin = nil
        hasNavigatedToStudio = false
        hasFinishedInitialLoad = false

        if let rawUrl = options.url, let parsed = URL(string: rawUrl) {
            openStudio(parsed)
            return
        }

        if options.workspaceDir == nil, options.deckPath == nil, !isSelfTestMode,
           let last = UserDefaults.standard.dictionary(forKey: "lastStudioDocument") as? [String: String],
           let workspace = last["workspace"], workspace.hasPrefix("/") {
            let root = URL(fileURLWithPath: workspace).resolvingSymlinksInPath().standardizedFileURL
            var isDir: ObjCBool = false
            if FileManager.default.fileExists(atPath: root.path, isDirectory: &isDir), isDir.boolValue {
                // Restore the last workspace directory, but keep deckPath nil on normal launch
                // so Aimake Studio always opens the unified /v3 hub instead of trapping users in legacy /.
                options.workspaceDir = root.path
            }
        }
        if isDevelopmentBuild && options.workspaceDir == nil {
            do {
                options.workspaceDir = try prepareDevelopmentWorkspace()
            } catch {
                showStartupFailure(
                    code: "workspace-unavailable",
                    title: "无法准备测试工作区",
                    message: "检查 Aimake Dev 工作区的写入权限，或用 --workspace 指定测试目录。"
                )
                return
            }
        }

        guard let resolvedCli = resolveCliAndDeck() else {
            showStartupFailure(
                code: "bundle-incomplete",
                title: "安装包缺少启动文件",
                message: "请从 Aimake 的 GitHub Releases 重新下载安装包。"
            )
            return
        }

        spawnStudioProcess(
            cliPath: resolvedCli.cliPath,
            deckPath: resolvedCli.deckPath,
            workspaceDir: resolvedCli.workspaceDir,
            includeWorkspaceFlag: resolvedCli.workspaceDir != nil,
            includeNoOpenFlag: true
        )
    }

    private func resolveCliAndDeck() -> (cliPath: String, deckPath: String?, workspaceDir: String?)? {
        let fm = FileManager.default
        let cwd = fm.currentDirectoryPath

        var candidateCli = options.cliPath
        if candidateCli == nil {
            let resourceCli = Bundle.main.resourceURL?.appendingPathComponent("dist/cli.js").path
            let candidates = isDevelopmentBuild
                ? [ProcessInfo.processInfo.environment["AIMAKE_DEV_CLI"], resourceCli]
                : [resourceCli]
            candidateCli = candidates.compactMap { $0 }.first { fm.fileExists(atPath: $0) }
        }
        guard let cli = candidateCli else { return nil }
        let absCli = cli.hasPrefix("/") ? cli : URL(fileURLWithPath: cwd).appendingPathComponent(cli).standardized.path
        guard fm.fileExists(atPath: absCli) else { return nil }

        let workspace = options.workspaceDir.map { raw in
            raw.hasPrefix("/") ? raw : URL(fileURLWithPath: cwd).appendingPathComponent(raw).standardized.path
        }

        var effectiveWorkspace = workspace
        if effectiveWorkspace == nil {
            let userDocs = URL(fileURLWithPath: NSHomeDirectory())
                .appendingPathComponent("Documents")
                .appendingPathComponent("Aimake")
            try? FileManager.default.createDirectory(at: userDocs, withIntermediateDirectories: true)
            effectiveWorkspace = userDocs.path
        }

        let absDeck = options.deckPath.map { raw in
            raw.hasPrefix("/") ? raw : URL(fileURLWithPath: cwd).appendingPathComponent(raw).standardized.path
        }
        return (absCli, absDeck, effectiveWorkspace)
    }

    private func spawnStudioProcess(
        cliPath: String,
        deckPath: String?,
        workspaceDir: String?,
        includeWorkspaceFlag: Bool,
        includeNoOpenFlag: Bool
    ) {
        terminateStudioChildProcess()
        guard let nodeBin = resolveNodeBinary() else {
            showStartupFailure(
                code: "node-unavailable",
                title: "找不到 Node.js",
                message: "安装 Node.js 22 或更高版本，然后重试。使用版本管理器时，可用 NODE_BINARY 指定 Node.js 的可执行文件。"
            )
            return
        }

        let preferredPort: UInt16 = isDevelopmentBuild ? 4395 : 4396
        let port = findPreferredOrEphemeralLoopbackPort(preferred: preferredPort)
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: nodeBin)
        var args = [cliPath, "studio"]
        if let deckPath { args.append(deckPath) }
        args.append(contentsOf: ["--port", String(port)])
        if includeWorkspaceFlag, let ws = workspaceDir {
            args.append(contentsOf: ["--workspace", ws])
        }
        if includeNoOpenFlag {
            args.append("--no-open")
        }
        proc.arguments = args

        var env = ProcessInfo.processInfo.environment
        if let ws = workspaceDir {
            env["AIMAKE_WORKSPACE"] = ws
            if isDevelopmentBuild {
                env["AIMAKE_REGISTRY_PATH"] = URL(fileURLWithPath: ws).appendingPathComponent(".aimake/dev-recent-workspaces.json").path
            }
        }
        proc.environment = env

        let stderrPipe = Pipe()
        proc.standardOutput = FileHandle.nullDevice
        proc.standardError = stderrPipe

        final class StartupDiagnostics: @unchecked Sendable {
            private let lock = NSLock()
            private var buffer = Data()

            func append(_ bytes: Data) {
                lock.lock()
                defer { lock.unlock() }
                buffer.append(bytes)
                if buffer.count > 16_384 {
                    buffer = Data(buffer.suffix(16_384))
                }
            }

            var text: String {
                lock.lock()
                defer { lock.unlock() }
                return String(decoding: buffer, as: UTF8.self)
            }
        }
        let diagnostics = StartupDiagnostics()

        stderrPipe.fileHandleForReading.readabilityHandler = { handle in
            let bytes = handle.availableData
            if bytes.isEmpty {
                handle.readabilityHandler = nil
            } else {
                diagnostics.append(bytes)
            }
        }

        proc.terminationHandler = { [weak self] finished in
            stderrPipe.fileHandleForReading.readabilityHandler = nil
            let diagnostic = diagnostics.text
            DispatchQueue.main.async {
                guard let self, self.childProcess === finished else { return }
                if !self.hasNavigatedToStudio, self.options.cliPath != nil || self.isDevelopmentBuild,
                   diagnostic.contains("unknown option"), includeWorkspaceFlag || includeNoOpenFlag {
                    self.spawnStudioProcess(
                        cliPath: cliPath,
                        deckPath: deckPath,
                        workspaceDir: workspaceDir,
                        includeWorkspaceFlag: false,
                        includeNoOpenFlag: includeWorkspaceFlag && includeNoOpenFlag
                    )
                } else if diagnostic.contains("ERR_MODULE_NOT_FOUND") || diagnostic.contains("MODULE_NOT_FOUND") {
                    self.showStartupFailure(
                        code: "runtime-incomplete",
                        title: "安装包缺少运行组件",
                        message: "请从 Aimake 的 GitHub Releases 重新下载安装包。"
                    )
                } else {
                    self.showStartupFailure(
                        code: "runtime-exited",
                        title: "本地创作内核已停止",
                        message: "确认已安装 Node.js 22 或更高版本，并检查工作区的读写权限。退出码：\(finished.terminationStatus)"
                    )
                }
            }
        }

        do {
            try proc.run()
            childProcess = proc
            // Always launch directly into the unified Aimake Studio v3 workspace.
            let studioPath = "/v3"
            let url = URL(string: "http://127.0.0.1:\(port)\(studioPath)")!
            readinessTask = Task { [weak self] in
                let deadline = ContinuousClock.now.advanced(by: .seconds(12))
                var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 1)
                request.setValue("text/html", forHTTPHeaderField: "Accept")
                while ContinuousClock.now < deadline {
                    try? await Task.sleep(for: .milliseconds(150))
                    guard let self, !Task.isCancelled, self.childProcess === proc, proc.isRunning else { return }
                    if let (data, response) = try? await URLSession.shared.data(for: request),
                       (response as? HTTPURLResponse)?.statusCode == 200,
                       !data.isEmpty {
                        guard !Task.isCancelled, self.childProcess === proc, proc.isRunning else { return }
                        self.openStudio(url)
                        return
                    }
                }
                guard let self, !Task.isCancelled, self.childProcess === proc else { return }
                self.showStartupFailure(
                    code: "runtime-timeout",
                    title: "本地创作内核启动超时",
                    message: "请检查工作区的读写权限，再重试。"
                )
            }
        } catch {
            stderrPipe.fileHandleForReading.readabilityHandler = nil
            showStartupFailure(
                code: "node-launch-failed",
                title: "无法运行 Node.js",
                message: "确认 Node.js 22 或更高版本可以运行，然后重试。"
            )
        }
    }

    private func showStartupFailure(code: String, title: String, message: String) {
        studioNavigation = nil
        studioOrigin = nil
        hasNavigatedToStudio = false
        hasFinishedInitialLoad = false
        terminateStudioChildProcess()
        if isSelfTestMode {
            failSelfTest(reason: "\(code): \(title)")
            return
        }

        startupErrorVisible = true
        let errorHtml = """
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
          <meta charset="utf-8">
          <style>
            :root { color-scheme: light dark; }
            body {
              margin: 0; height: 100vh; display: flex; flex-direction: column;
              align-items: center; justify-content: center;
              background: #eceae4; color: #141413; font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif;
              padding: 24px; box-sizing: border-box; text-align: center;
            }
            @media (prefers-color-scheme: dark) {
              body { background: #0c0d0e; color: #f4f4f5; }
            }
            .card {
              max-width: 480px; padding: 28px 32px; border-radius: 14px;
              background: rgba(255,255,255,0.85); box-shadow: 0 12px 32px rgba(0,0,0,0.1);
              border: 1px solid rgba(0,0,0,0.08);
            }
            @media (prefers-color-scheme: dark) {
              .card { background: rgba(24,24,27,0.85); border-color: rgba(255,255,255,0.08); box-shadow: 0 12px 32px rgba(0,0,0,0.4); }
            }
            h2 { font-size: 16px; margin: 0 0 10px; font-weight: 600; }
            p { font-size: 12.5px; opacity: 0.7; line-height: 1.6; margin: 0 0 20px; white-space: pre-wrap; word-break: break-all; }
            button {
              padding: 8px 18px; border-radius: 8px; border: none;
              background: #18181b; color: #fff; font-size: 12.5px; font-weight: 550; cursor: pointer;
            }
            @media (prefers-color-scheme: dark) {
              button { background: #f4f4f5; color: #0c0c0e; }
            }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>\(title)</h2>
            <p>\(message)</p>
            <button onclick="window.__aimakeInvokeNative('retryStudio')">重试启动</button>
          </div>
        </body>
        </html>
        """
        webView.loadHTMLString(errorHtml, baseURL: nil)
    }

    private func openStudio(_ url: URL) {
        setStudioOrigin(from: url)
        hasNavigatedToStudio = true
        window.deminiaturize(nil)
        window.makeKeyAndOrderFront(nil)
        scheduleSelfTestWatchdog(for: "WKWebView navigation", after: 45)
        studioNavigation = webView.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 30))
    }

    private func setStudioOrigin(from url: URL) {
        if let scheme = url.scheme, let host = url.host {
            if let port = url.port {
                studioOrigin = "\(scheme)://\(host):\(port)"
            } else {
                studioOrigin = "\(scheme)://\(host)"
            }
        }
    }

    private func terminateStudioChildProcess() {
        readinessTask?.cancel()
        readinessTask = nil
        guard let proc = childProcess else { return }
        childProcess = nil
        proc.terminationHandler = nil
        if proc.isRunning {
            proc.terminate()
            let deadline = Date().addingTimeInterval(0.6)
            while proc.isRunning && Date() < deadline {
                Thread.sleep(forTimeInterval: 0.02)
            }
            if proc.isRunning {
                Darwin.kill(proc.processIdentifier, SIGKILL)
            }
        }
    }

    // MARK: - Menu & Status Item Actions

    @objc private func orderFrontStandardAboutPanel(_ sender: Any?) {
        NSApp.orderFrontStandardAboutPanel(sender)
    }

    @objc private func showMainWindow(_ sender: Any?) {
        window.makeKeyAndOrderFront(sender)
        NSApp.activate(ignoringOtherApps: true)
    }

    @objc private func reloadStudioWebView(_ sender: Any?) {
        if startupErrorVisible {
            startTargetSession()
        } else if hasNavigatedToStudio {
            studioNavigation = webView.reloadFromOrigin()
        }
    }

    @objc private func triggerQuickClipMenu(_ sender: Any?) {
        if !isSelfTestMode {
            showMainWindow(sender)
        }
        dispatchDeepLink("aimake://action/quick-clip")
    }

    @objc private func triggerTrendRadarMenu(_ sender: Any?) {
        if !isSelfTestMode {
            showMainWindow(sender)
        }
        dispatchDeepLink("aimake://pane/radar")
    }

    @objc private func openStudioSettings(_ sender: Any?) {
        showMainWindow(sender)
        dispatchDeepLink("aimake://pane/settings")
    }

    @objc private func switchStepIntake(_ sender: Any?) {
        dispatchDeepLink("aimake://step/intake")
    }

    @objc private func switchStepAuthor(_ sender: Any?) {
        dispatchDeepLink("aimake://step/author")
    }

    @objc private func switchStepStage(_ sender: Any?) {
        dispatchDeepLink("aimake://step/stage")
    }

        @objc private func toggleImmersiveModeMenu(_ sender: Any?) {
        dispatchDeepLink("aimake://action/toggle-immersive")
    }

    @objc private func prevStudioItemMenu(_ sender: Any?) {
        dispatchDeepLink("aimake://action/prev-item")
    }

    @objc private func nextStudioItemMenu(_ sender: Any?) {
        dispatchDeepLink("aimake://action/next-item")
    }

    @objc private func zoomInMenu(_ sender: Any?) {
        guard let wv = webView else { return }
        let next = min(1.8, (wv.pageZoom * 10.0).rounded() / 10.0 + 0.1)
        wv.pageZoom = next
        UserDefaults.standard.set(next, forKey: "aimake.desktop.pageZoom")
    }

    @objc private func zoomOutMenu(_ sender: Any?) {
        guard let wv = webView else { return }
        let next = max(0.65, (wv.pageZoom * 10.0).rounded() / 10.0 - 0.1)
        wv.pageZoom = next
        UserDefaults.standard.set(next, forKey: "aimake.desktop.pageZoom")
    }

    @objc private func zoomResetMenu(_ sender: Any?) {
        guard let wv = webView else { return }
        wv.pageZoom = 1.0
        UserDefaults.standard.set(1.0, forKey: "aimake.desktop.pageZoom")
    }

    @objc private func resetLayoutWidthsMenu(_ sender: Any?) {
        dispatchDeepLink("aimake://action/reset-layout")
    }

@objc private func switchStepDeliver(_ sender: Any?) {
        dispatchDeepLink("aimake://step/deliver")
    }

    @objc private func switchPaneWiki(_ sender: Any?) {
        dispatchDeepLink("aimake://pane/wiki")
    }

    @objc private func switchPaneCanvas(_ sender: Any?) {
        dispatchDeepLink("aimake://pane/canvas")
    }

    @objc private func switchPaneMedia(_ sender: Any?) {
        dispatchDeepLink("aimake://pane/media")
    }

    @objc private func switchPaneAI(_ sender: Any?) {
        dispatchDeepLink("aimake://pane/ai")
    }

    @objc private func exportPNG(_ sender: Any?) {
        dispatchDeepLink("aimake://export/png")
    }

    @objc private func exportPDF(_ sender: Any?) {
        dispatchDeepLink("aimake://export/pdf")
    }

    @objc private func exportPPTX(_ sender: Any?) {
        dispatchDeepLink("aimake://export/pptx")
    }

    @objc private func exportMP4(_ sender: Any?) {
        dispatchDeepLink("aimake://export/mp4")
    }

    @objc private func exportCapCut(_ sender: Any?) {
        dispatchDeepLink("aimake://export/capcut")
    }

    @objc private func exportWeChat(_ sender: Any?) {
        dispatchDeepLink("aimake://export/wechat")
    }

    // MARK: - Deep Link Forwarding

    private func dispatchDeepLink(_ urlString: String) {
        guard hasFinishedInitialLoad else {
            pendingDeepLinks.append(urlString)
            return
        }
        let encodedUrl = jsonLiteralString(urlString)
        let js = """
        (function(u) {
          window.__aimakeLastDeepLink = u;
          window.dispatchEvent(new CustomEvent("aimake:deeplink", { detail: { url: u } }));
        })(\(encodedUrl));
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    // MARK: - WKScriptMessageHandler ("aimakeNative" & "aimake")

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == "aimakeNative" || message.name == "aimake" else { return }

        let parsedDict: [String: Any]
        if let dict = message.body as? [String: Any] {
            parsedDict = dict
        } else if let str = message.body as? String,
                  let data = str.data(using: .utf8),
                  let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            parsedDict = obj
        } else {
            return
        }

        let requestId = String(describing: parsedDict["id"] ?? "")
        let action = (parsedDict["action"] as? String) ?? ""
        let payload = (parsedDict["payload"] as? [String: Any]) ?? [:]

        switch action {
        case "retryStudio":
            guard startupErrorVisible, message.frameInfo.isMainFrame,
                  message.frameInfo.request.url?.scheme == "about" || message.frameInfo.request.url == nil else { return }
            startTargetSession()

        case "ping":
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "pong": true,
                "platform": "macos",
                "shell": Self.desktopShellId,
                "version": Self.desktopVersion,
            ])

        case "getNativeState":
            let menuCount = NSApp.mainMenu?.items.count ?? 0
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "platform": "macos",
                "shell": Self.desktopShellId,
                "version": Self.desktopVersion,
                "hasStatusItem": statusItem != nil,
                "menuCount": menuCount,
                "windowTitle": window.title,
                "appearance": appearanceMode,
                "studioPreferences": UserDefaults.standard.dictionary(forKey: Self.studioPreferencesKey) ?? [:],
            ])

        case "setStudioPreference":
            let key = payload["key"] as? String ?? ""
            let value = payload["value"] as? String ?? ""
            let valid: Bool
            switch key {
            case "terminal":
                valid = value.utf8.count <= 64 && value.range(of: #"^[a-zA-Z0-9_-]*$"#, options: .regularExpression) != nil
            case "radarLanguage":
                valid = ["zh-CN", "all"].contains(value)
            case "videoFps":
                valid = ["24", "30", "60"].contains(value)
            case "videoSeconds":
                valid = Int(value).map { (1...15).contains($0) } ?? false
            default:
                valid = false
            }
            if valid {
                var preferences = UserDefaults.standard.dictionary(forKey: Self.studioPreferencesKey) ?? [:]
                preferences[key] = value
                if !isSelfTestMode {
                    UserDefaults.standard.set(preferences, forKey: Self.studioPreferencesKey)
                }
            }
            replyToWeb(id: requestId, payload: ["ok": valid])

        case "setWindowTitle":
            let nextTitle = (payload["title"] as? String)
                ?? (parsedDict["payload"] as? String)
                ?? ""
            if !nextTitle.isEmpty {
                window.title = isDevelopmentBuild ? "Aimake Dev · \(nextTitle)" : nextTitle
            }
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "title": window.title,
            ])

        case "setAppearance":
            let mode = ((payload["mode"] as? String)
                ?? (parsedDict["payload"] as? String)
                ?? "system")
                .trimmingCharacters(in: .whitespacesAndNewlines)
                .lowercased()
            handleSetAppearance(requestId: requestId, mode: mode)

        case "pickFolder":
            let title = payload["title"] as? String
            let prompt = payload["prompt"] as? String
            let defaultPath = payload["defaultPath"] as? String
            handlePickFolder(requestId: requestId, title: title, prompt: prompt, defaultPath: defaultPath)

        case "pickFile":
            let title = payload["title"] as? String
            let prompt = payload["prompt"] as? String
            let defaultPath = payload["defaultPath"] as? String
            handlePickFile(requestId: requestId, title: title, prompt: prompt, defaultPath: defaultPath)

        case "launchAgent":
            let workspaceDir = (payload["workspaceDir"] as? String) ?? ""
            let host = (payload["host"] as? String) ?? ""
            let command = payload["command"] as? String
            let terminal = payload["terminal"] as? String
            let prompt = payload["prompt"] as? String
            handleLaunchAgent(
                requestId: requestId,
                workspaceDir: workspaceDir,
                host: host,
                command: command,
                terminal: terminal,
                prompt: prompt
            )

        case "openPath":
            let targetPath = (payload["path"] as? String)
                ?? (parsedDict["payload"] as? String)
                ?? ""
            var opened = false
            if !isSelfTestMode && !targetPath.isEmpty {
                let absPath = URL(fileURLWithPath: targetPath).standardized.path
                if FileManager.default.fileExists(atPath: absPath) {
                    opened = NSWorkspace.shared.open(URL(fileURLWithPath: absPath))
                }
            }
            replyToWeb(id: requestId, payload: [
                "ok": isSelfTestMode || opened,
                "path": targetPath,
                "skippedInSelfTest": isSelfTestMode,
            ])

        case "revealInFinder":
            let targetPath = (payload["path"] as? String)
                ?? (parsedDict["payload"] as? String)
                ?? ""
            if !isSelfTestMode && !targetPath.isEmpty {
                NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath: targetPath)])
            }
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "path": targetPath,
                "skippedInSelfTest": isSelfTestMode,
            ])

        case "notify":
            let title = (payload["title"] as? String) ?? "Aimake"
            let body = (payload["body"] as? String) ?? (payload["message"] as? String) ?? ""
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "title": title,
                "body": body,
                "skippedInSelfTest": isSelfTestMode,
            ])

        case "exportComplete":
            let format = (payload["format"] as? String) ?? ""
            let outputPath = (payload["path"] as? String) ?? ""
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "format": format,
                "path": outputPath,
            ])

        case "quickClipText":
            let clipTitle = (payload["title"] as? String) ?? "Quick Clip"
            let clipContent = (payload["content"] as? String)
                ?? (payload["text"] as? String)
                ?? ""
            handleQuickClipText(requestId: requestId, title: clipTitle, content: clipContent)

        default:
            replyToWeb(id: requestId, payload: [
                "ok": false,
                "error": "Unknown aimakeNative action: \(action)",
            ])
        }
    }

    private func applyNativeAppearance(_ mode: String) {
        let appearance: NSAppearance?
        switch mode {
        case "light", "paper":
            appearance = NSAppearance(named: .aqua)
        case "dark":
            appearance = NSAppearance(named: .darkAqua)
        default:
            appearance = nil
        }
        NSApp.appearance = appearance
        window.appearance = appearance
        appearanceMode = mode
    }

    private func handleSetAppearance(requestId: String, mode: String) {
        guard ["system", "light", "paper", "dark"].contains(mode) else {
            replyToWeb(id: requestId, payload: [
                "ok": false,
                "error": "Unsupported appearance mode: \(mode). Expected system, light, paper, or dark.",
            ])
            return
        }
        applyNativeAppearance(mode)
        if !isSelfTestMode {
            UserDefaults.standard.set(mode, forKey: Self.appearanceKey)
        }
        replyToWeb(id: requestId, payload: ["ok": true, "mode": mode])
    }

    private func handlePickFolder(requestId: String, title: String?, prompt: String?, defaultPath: String?) {
        if isSelfTestMode {
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "cancelled": true,
                "skippedInSelfTest": true,
            ])
            return
        }

        let panel = NSOpenPanel()
        panel.canChooseDirectories = true
        panel.canChooseFiles = false
        panel.canCreateDirectories = true
        panel.allowsMultipleSelection = false
        panel.title = title ?? "选择工作区文件夹"
        panel.prompt = prompt ?? "选择"
        if let defaultPath, !defaultPath.isEmpty {
            var isDir: ObjCBool = false
            if FileManager.default.fileExists(atPath: defaultPath, isDirectory: &isDir), isDir.boolValue {
                panel.directoryURL = URL(fileURLWithPath: defaultPath, isDirectory: true)
            }
        }

        panel.beginSheetModal(for: window) { [weak self] response in
            guard let self else { return }
            if response == .OK, let url = panel.url {
                self.replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "cancelled": false,
                    "path": url.path,
                ])
                let pathLiteral = jsonLiteralString(url.path)
                let pickedFolderJs = """
                if (typeof window.__aimakePickedFolder === "function") {
                  window.__aimakePickedFolder(\(pathLiteral));
                }
                """
                self.webView.evaluateJavaScript(pickedFolderJs, completionHandler: nil)
            } else {
                self.replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "cancelled": true,
                ])
            }
        }
    }

    private func handlePickFile(requestId: String, title: String?, prompt: String?, defaultPath: String?) {
        if isSelfTestMode {
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "cancelled": true,
                "skippedInSelfTest": true,
            ])
            return
        }

        let panel = NSOpenPanel()
        panel.canChooseDirectories = false
        panel.canChooseFiles = true
        panel.canCreateDirectories = false
        panel.allowsMultipleSelection = false
        panel.title = title ?? "选择文件"
        panel.prompt = prompt ?? "打开"
        if let defaultPath, !defaultPath.isEmpty {
            var isDir: ObjCBool = false
            if FileManager.default.fileExists(atPath: defaultPath, isDirectory: &isDir), isDir.boolValue {
                panel.directoryURL = URL(fileURLWithPath: defaultPath, isDirectory: true)
            }
        }

        panel.beginSheetModal(for: window) { [weak self] response in
            guard let self else { return }
            if response == .OK, let url = panel.url {
                self.replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "cancelled": false,
                    "path": url.path,
                ])
            } else {
                self.replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "cancelled": true,
                ])
            }
        }
    }

    private static func shellSingleQuote(_ value: String) -> String {
        "'" + value.replacingOccurrences(of: "'", with: "'\\''") + "'"
    }

    private static func appleScriptEscape(_ value: String) -> String {
        value
            .replacingOccurrences(of: "\\", with: "\\\\")
            .replacingOccurrences(of: "\"", with: "\\\"")
    }

    private func runProcess(executable: String, arguments: [String], wait: Bool = true) -> Bool {
        let proc = Process()
        proc.executableURL = URL(fileURLWithPath: executable)
        proc.arguments = arguments
        do {
            try proc.run()
            if wait {
                proc.waitUntilExit()
                return proc.terminationStatus == 0
            }
            return true
        } catch {
            return false
        }
    }

    private func runOpenApplication(appName: String, targetDir: String) -> Bool {
        runProcess(executable: "/usr/bin/open", arguments: ["-a", appName, targetDir], wait: true)
    }

    private func copyTextToPasteboard(_ text: String) -> Bool {
        let pasteboard = NSPasteboard.general
        pasteboard.clearContents()
        return pasteboard.setString(text, forType: .string)
    }

    private func runAppleScript(_ scriptSource: String) -> Bool {
        var errInfo: NSDictionary?
        guard let script = NSAppleScript(source: scriptSource) else {
            return false
        }
        _ = script.executeAndReturnError(&errInfo)
        return errInfo == nil
    }

    private func launchInTerminal(
        terminalId: String,
        workspaceDir: String,
        cliCommand: String?
    ) -> (launched: Bool, appName: String, terminalUsed: String) {
        let fm = FileManager.default
        let shellLine = cliCommand.map { "cd \(Self.shellSingleQuote(workspaceDir)) && \($0)" }
        let interactiveShell = shellLine.map { "\($0); exec /bin/zsh -l" }

        switch terminalId {
        case "ghostty":
            let appPath = "/Applications/Ghostty.app"
            if fm.fileExists(atPath: appPath) {
                if let interactive = interactiveShell {
                    let ok = runProcess(
                        executable: "/usr/bin/open",
                        arguments: [
                            "-na", appPath,
                            "--args",
                            "--working-directory=\(workspaceDir)",
                            "-e", "/bin/zsh", "-lc", interactive,
                        ],
                        wait: true
                    )
                    if ok {
                        return (true, "Ghostty", "ghostty")
                    }
                }
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "Ghostty", "ghostty")
                }
            }

        case "warp":
            let appPath = "/Applications/Warp.app"
            if fm.fileExists(atPath: appPath) {
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "Warp", "warp")
                }
            }

        case "iterm":
            let appPath = "/Applications/iTerm.app"
            if fm.fileExists(atPath: appPath) {
                if let line = shellLine {
                    let script = """
                    tell application "iTerm"
                        activate
                        create window with default profile command "\(Self.appleScriptEscape(line))"
                    end tell
                    """
                    if runAppleScript(script) {
                        return (true, "iTerm2", "iterm")
                    }
                }
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "iTerm2", "iterm")
                }
            }

        case "cmux":
            let appPath = "/Applications/cmux.app"
            if fm.fileExists(atPath: appPath) {
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "cmux", "cmux")
                }
            }

        case "wezterm":
            let appPath = "/Applications/WezTerm.app"
            if fm.fileExists(atPath: appPath) {
                let cliBin = "\(appPath)/Contents/MacOS/wezterm"
                if let interactive = interactiveShell, fm.isExecutableFile(atPath: cliBin) {
                    if runProcess(
                        executable: cliBin,
                        arguments: ["start", "--cwd", workspaceDir, "--", "/bin/zsh", "-lc", interactive],
                        wait: false
                    ) {
                        return (true, "WezTerm", "wezterm")
                    }
                }
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "WezTerm", "wezterm")
                }
            }

        case "kitty":
            let appPath = "/Applications/kitty.app"
            if fm.fileExists(atPath: appPath) {
                if let interactive = interactiveShell {
                    let ok = runProcess(
                        executable: "/usr/bin/open",
                        arguments: [
                            "-na", appPath,
                            "--args",
                            "--directory", workspaceDir,
                            "/bin/zsh", "-lc", interactive,
                        ],
                        wait: true
                    )
                    if ok {
                        return (true, "kitty", "kitty")
                    }
                }
                if runOpenApplication(appName: appPath, targetDir: workspaceDir) {
                    return (true, "kitty", "kitty")
                }
            }

        default:
            break
        }

        // Default or fallback: macOS Terminal.app
        if let line = shellLine {
            let scriptSource = """
            tell application "Terminal"
                activate
                do script "\(Self.appleScriptEscape(line))"
            end tell
            """
            if runAppleScript(scriptSource) {
                return (true, "Terminal", "terminal")
            }
        }
        let fallbackOpened = runOpenApplication(appName: "Terminal", targetDir: workspaceDir)
        return (fallbackOpened, "Terminal", "terminal")
    }

    private func handleLaunchAgent(
        requestId: String,
        workspaceDir: String,
        host: String,
        command: String?,
        terminal: String?,
        prompt: String?
    ) {
        let trimmedDir = workspaceDir.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedDir.isEmpty, !trimmedDir.contains("\0") else {
            replyToWeb(id: requestId, payload: [
                "ok": false,
                "error": "workspaceDir must be a non-empty local directory path",
            ])
            return
        }

        let absDir = URL(fileURLWithPath: trimmedDir).standardized.path
        var isDir: ObjCBool = false
        guard FileManager.default.fileExists(atPath: absDir, isDirectory: &isDir), isDir.boolValue else {
            replyToWeb(id: requestId, payload: [
                "ok": false,
                "error": "workspaceDir does not exist or is not a directory: \(absDir)",
            ])
            return
        }

        let normalizedHost = host.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        let allowedCliCommands: Set<String> = ["opencode", "claude", "codex"]
        let allowedTerminals: Set<String> = ["ghostty", "warp", "iterm", "cmux", "wezterm", "kitty", "terminal"]

        var normalizedCommand: String?
        if let rawCmd = command?.trimmingCharacters(in: .whitespacesAndNewlines), !rawCmd.isEmpty {
            let loweredCmd = rawCmd.lowercased()
            guard allowedCliCommands.contains(loweredCmd) else {
                replyToWeb(id: requestId, payload: [
                    "ok": false,
                    "error": "Unsupported agent command: \(rawCmd)",
                ])
                return
            }
            normalizedCommand = loweredCmd
        }

        var normalizedTerminal = "terminal"
        if let rawTerminal = terminal?.trimmingCharacters(in: .whitespacesAndNewlines), !rawTerminal.isEmpty {
            let loweredTerminal = rawTerminal.lowercased()
            guard allowedTerminals.contains(loweredTerminal) else {
                replyToWeb(id: requestId, payload: [
                    "ok": false,
                    "error": "Unsupported terminal app: \(rawTerminal)",
                ])
                return
            }
            normalizedTerminal = loweredTerminal
        }

        let trimmedPrompt = prompt?.trimmingCharacters(in: .whitespacesAndNewlines)

        enum LaunchTarget {
            case guiApp(String)
            case terminal(cliCommand: String?)
        }

        let target: LaunchTarget
        switch normalizedHost {
        case "antigravity", "agy":
            target = .guiApp("Antigravity")
        case "workbuddy":
            target = .guiApp("WorkBuddy")
        case "cursor":
            target = .guiApp("Cursor")
        case "claude-desktop":
            target = .guiApp("Claude")
        case "opencode":
            target = .terminal(cliCommand: normalizedCommand ?? "opencode")
        case "claude", "claude-code":
            target = .terminal(cliCommand: normalizedCommand ?? "claude")
        case "codex":
            target = .terminal(cliCommand: normalizedCommand ?? "codex")
        case "terminal":
            target = .terminal(cliCommand: normalizedCommand)
        default:
            replyToWeb(id: requestId, payload: [
                "ok": false,
                "error": "Unsupported agent host: \(host)",
            ])
            return
        }

        if isSelfTestMode {
            replyToWeb(id: requestId, payload: [
                "ok": true,
                "host": normalizedHost,
                "terminal": normalizedTerminal,
                "workspaceDir": absDir,
                "copiedPrompt": false,
                "skippedInSelfTest": true,
            ])
            return
        }

        var copiedPrompt = false
        if let promptText = trimmedPrompt, !promptText.isEmpty {
            copiedPrompt = copyTextToPasteboard(promptText)
        }

        switch target {
        case .guiApp(let appName):
            let launched = runOpenApplication(appName: appName, targetDir: absDir)
            if launched {
                replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "host": normalizedHost,
                    "app": appName,
                    "workspaceDir": absDir,
                    "copiedPrompt": copiedPrompt,
                ])
            } else {
                replyToWeb(id: requestId, payload: [
                    "ok": false,
                    "host": normalizedHost,
                    "app": appName,
                    "copiedPrompt": copiedPrompt,
                    "error": "Failed to launch \(appName). Ensure the application is installed.",
                ])
            }

        case .terminal(let cliCommand):
            let result = launchInTerminal(
                terminalId: normalizedTerminal,
                workspaceDir: absDir,
                cliCommand: cliCommand
            )
            var response: [String: Any] = [
                "ok": result.launched,
                "host": normalizedHost,
                "app": result.appName,
                "terminal": result.terminalUsed,
                "workspaceDir": absDir,
                "copiedPrompt": copiedPrompt,
            ]
            if let cli = cliCommand {
                response["command"] = cli
            }
            replyToWeb(id: requestId, payload: response)
        }
    }

    private func replyToWeb(id: String, payload: [String: Any]) {
        guard !id.isEmpty else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            let idLiteral = jsonLiteralString(id)
            let payloadLiteral = jsonObjectLiteral(payload)
            let js = """
            if (typeof window.__aimakeNativeReply === "function") {
              window.__aimakeNativeReply(\(idLiteral), \(payloadLiteral));
            }
            """
            self.webView.evaluateJavaScript(js, completionHandler: nil)
        }
    }

    private func handleQuickClipText(requestId: String, title: String, content: String) {
        let origin = studioOrigin
        let fallbackBase = resolveWorkspaceVaultRawDir()

        Task { @MainActor in
            if let origin, let endpoint = URL(string: "\(origin)/api/wiki/quick-clip") {
                var req = URLRequest(url: endpoint)
                req.httpMethod = "POST"
                req.timeoutInterval = 3.0
                req.setValue("application/json", forHTTPHeaderField: "Content-Type")
                req.httpBody = try? JSONSerialization.data(withJSONObject: [
                    "title": title,
                    "content": content,
                ])

                if let (_, response) = try? await URLSession.shared.data(for: req),
                   let httpRes = response as? HTTPURLResponse,
                   (200...299).contains(httpRes.statusCode) {
                    self.replyToWeb(id: requestId, payload: [
                        "ok": true,
                        "method": "studio-api",
                        "status": httpRes.statusCode,
                    ])
                    return
                }
            }

            do {
                try FileManager.default.createDirectory(atPath: fallbackBase, withIntermediateDirectories: true)
                let timestamp = ISO8601DateFormatter().string(from: Date()).replacingOccurrences(of: ":", with: "-")
                let fileName = "\(timestamp)-\(slugifyClipTitle(title)).md"
                let filePath = URL(fileURLWithPath: fallbackBase).appendingPathComponent(fileName).path
                let md = """
                ---
                title: \(jsonLiteralString(title))
                source: macos-quick-clip
                clippedAt: "\(ISO8601DateFormatter().string(from: Date()))"
                ---

                # \(title)

                \(content)
                """
                try md.write(toFile: filePath, atomically: true, encoding: .utf8)
                self.replyToWeb(id: requestId, payload: [
                    "ok": true,
                    "method": "vault-raw",
                    "path": filePath,
                ])
            } catch {
                self.replyToWeb(id: requestId, payload: [
                    "ok": false,
                    "error": error.localizedDescription,
                ])
            }
        }
    }

    private func resolveWorkspaceVaultRawDir() -> String {
        let cwd = FileManager.default.currentDirectoryPath
        if let ws = options.workspaceDir {
            let absWs = ws.hasPrefix("/") ? ws : URL(fileURLWithPath: cwd).appendingPathComponent(ws).standardized.path
            return URL(fileURLWithPath: absWs).appendingPathComponent("vault/raw").path
        }
        if let deck = options.deckPath {
            let absDeck = deck.hasPrefix("/") ? deck : URL(fileURLWithPath: cwd).appendingPathComponent(deck).standardized.path
            return URL(fileURLWithPath: absDeck).deletingLastPathComponent().appendingPathComponent("vault/raw").path
        }
        return URL(fileURLWithPath: cwd).appendingPathComponent("vault/raw").path
    }

    // MARK: - WKNavigationDelegate & Automated Self-Test

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if navigationAction.navigationType == .linkActivated,
           let url = navigationAction.request.url,
           let scheme = url.scheme?.lowercased(),
           ["http", "https"].contains(scheme),
           let host = url.host?.lowercased(),
           host != "127.0.0.1" && host != "localhost" {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(
        _ webView: WKWebView,
        createWebViewWith configuration: WKWebViewConfiguration,
        for navigationAction: WKNavigationAction,
        windowFeatures: WKWindowFeatures
    ) -> WKWebView? {
        if navigationAction.targetFrame == nil,
           navigationAction.navigationType == .linkActivated,
           let url = navigationAction.request.url,
           ["http", "https"].contains(url.scheme?.lowercased() ?? ""),
           url.host != nil {
            NSWorkspace.shared.open(url)
        }
        return nil
    }

    func webView(
        _ webView: WKWebView,
        runOpenPanelWith parameters: WKOpenPanelParameters,
        initiatedByFrame frame: WKFrameInfo,
        completionHandler: @escaping ([URL]?) -> Void
    ) {
        guard frame.isMainFrame, let url = frame.request.url,
              url.host == "127.0.0.1" || url.host == "localhost",
              let window = webView.window else {
            completionHandler(nil)
            return
        }

        let picker = NSOpenPanel()
        picker.allowedContentTypes = [.jpeg, .png]
        picker.canChooseDirectories = false
        picker.allowsMultipleSelection = false
        picker.beginSheetModal(for: window) { response in
            completionHandler(response == .OK ? picker.urls : nil)
        }
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let navigation, navigation === studioNavigation else { return }
        hasFinishedInitialLoad = true
        if !pendingDeepLinks.isEmpty {
            let queued = pendingDeepLinks
            pendingDeepLinks.removeAll()
            for link in queued {
                dispatchDeepLink(link)
            }
        }

        if isSelfTestMode && !selfTestStarted {
            selfTestStarted = true
            scheduleSelfTestWatchdog(for: "bridge, canvas and snapshot checks", after: 20)
            Task { @MainActor in
                await runAutomatedSelfTest()
            }
        }
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        handleStudioNavigationFailure(navigation)
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        handleStudioNavigationFailure(navigation)
    }

    private func handleStudioNavigationFailure(_ navigation: WKNavigation?) {
        guard let navigation, navigation === studioNavigation else { return }
        showStartupFailure(
            code: "studio-connection-failed",
            title: "无法连接工作台",
            message: "确认本地工作台仍在运行，然后重试。"
        )
    }

    private func scheduleSelfTestWatchdog(for phase: String, after seconds: TimeInterval) {
        guard isSelfTestMode else { return }
        selfTestWatchdog?.cancel()
        selfTestPhase = phase
        let item = DispatchWorkItem { [weak self] in
            Task { @MainActor in
                guard let self, self.selfTestPhase == phase else { return }
                self.failSelfTest(reason: "Timed out waiting for \(phase)")
            }
        }
        selfTestWatchdog = item
        DispatchQueue.main.asyncAfter(deadline: .now() + seconds, execute: item)
    }

    private func evalJS(_ script: String) async throws -> Any? {
        try await withCheckedThrowingContinuation { continuation in
            self.webView.evaluateJavaScript(script) { value, error in
                if let error {
                    continuation.resume(throwing: error)
                } else {
                    continuation.resume(returning: value)
                }
            }
        }
    }

    private func takeWebViewPNGSnapshot() async throws -> Data {
        let contentSize = self.window.contentView?.bounds.size ?? NSSize(width: 1440, height: 920)
        let bounds = NSRect(origin: .zero, size: contentSize)
        if let rep = self.window.contentView?.bitmapImageRepForCachingDisplay(in: bounds) {
            self.window.contentView?.cacheDisplay(in: bounds, to: rep)
            if let png = rep.representation(using: .png, properties: [:]), png.count > 100 {
                return png
            }
        }
        let fallbackImage = NSImage(size: contentSize)
        fallbackImage.lockFocus()
        NSColor.windowBackgroundColor.drawSwatch(in: bounds)
        fallbackImage.unlockFocus()
        if let tiff = fallbackImage.tiffRepresentation,
           let rep = NSBitmapImageRep(data: tiff),
           let png = rep.representation(using: .png, properties: [:]) {
            return png
        }
        return Data()
    }

    private func runAutomatedSelfTest() async {
        guard let outPath = options.selfTestJsonPath else { return }

        do {
            // 1. Verify injected __AIMAKE_DESKTOP__ and initiate getNativeState roundtrip + deeplink listener
            let setupScript = """
            (function() {
              window.__selfTestDeepLinkUrl = null;
              window.addEventListener("aimake:deeplink", function(ev) {
                window.__selfTestDeepLinkUrl = ev && ev.detail ? ev.detail.url : null;
              }, { once: true });

              window.__selfTestNativeState = null;
              var existingReply = window.__aimakeNativeReply;
              window.__aimakeNativeReply = function(id, payload) {
                if (id === "selftest_state_1") {
                  window.__selfTestNativeState = payload;
                }
                if (typeof existingReply === "function") {
                  existingReply(id, payload);
                }
              };
              window.webkit.messageHandlers.aimakeNative.postMessage({
                id: "selftest_state_1",
                action: "getNativeState",
                payload: {}
              });
              return {
                shell: window.__AIMAKE_DESKTOP__ ? String(window.__AIMAKE_DESKTOP__.shell || "") : "",
                platform: window.__AIMAKE_DESKTOP__ ? String(window.__AIMAKE_DESKTOP__.platform || "") : "",
                title: String(document.title || "")
              };
            })()
            """
            let initialInfo = ((try? await evalJS(setupScript)) as? [String: Any]) ?? [:]
            let detectedShell = (initialInfo["shell"] as? String) ?? ""

            // 2. Dispatch simulated aimake://pane/wiki deep link
            dispatchDeepLink("aimake://pane/wiki")

            // Wait for the native bridge, deep link and rendered deck before testing Settings.
            var nativeReplyOk = false
            var deepLinkTested = false
            var canvasReady = false
            var pageTitle = (initialInfo["title"] as? String) ?? ""

            for _ in 0..<40 {
                let probe = ((try? await evalJS("""
                ({
                  nativeOk: Boolean(window.__selfTestNativeState && window.__selfTestNativeState.ok === true && window.__selfTestNativeState.hasStatusItem === true),
                  deepLinkUrl: String(window.__selfTestDeepLinkUrl || ""),
                  canvasReady: Boolean(
                    document.getElementById("content") &&
                    document.querySelector(".v3-nav-btn[data-view]")
                  ),
                  title: String(document.title || "")
                })
                """)) as? [String: Any]) ?? [:]

                nativeReplyOk = (probe["nativeOk"] as? Bool) ?? false
                deepLinkTested = ((probe["deepLinkUrl"] as? String) == "aimake://pane/wiki")
                canvasReady = (probe["canvasReady"] as? Bool) ?? false
                if let latestTitle = probe["title"] as? String, !latestTitle.isEmpty {
                    pageTitle = latestTitle
                }
                if nativeReplyOk && deepLinkTested && canvasReady {
                    break
                }
                try? await Task.sleep(nanoseconds: 50_000_000)
            }

            openStudioSettings(nil)
            var settingsVisible = false
            for _ in 0..<40 {
                settingsVisible = (try? await evalJS("""
                Boolean(document.getElementById('brand-modal')?.classList.contains('open'))
                """)) as? Bool ?? false
                if settingsVisible { break }
                try? await Task.sleep(nanoseconds: 50_000_000)
            }

            // Allow WebKit compositor to settle before PNG snapshot
            try? await Task.sleep(nanoseconds: 100_000_000)
            let pngData = try await takeWebViewPNGSnapshot()
            let pngPath = "\(outPath).png"
            try? pngData.write(to: URL(fileURLWithPath: pngPath), options: .atomic)

            let contentSize = window.contentView?.bounds.size ?? window.frame.size
            let windowWidth = Int( contentSize.width.rounded() )
            let windowHeight = Int( contentSize.height.rounded() )
            let menuCount = NSApp.mainMenu?.items.count ?? 0
            #if AIMAKE_DEV
            let hasUpdateMenu = NSApp.mainMenu?.items.first?.submenu?.items.contains(where: { $0.action == #selector(confirmDevUpdate(_:)) && $0.target === self }) == true
            #else
            let hasUpdateMenu = NSApp.mainMenu?.items.first?.submenu?.items.contains(where: { $0.action == #selector(SPUStandardUpdaterController.checkForUpdates(_:)) && $0.target === updaterController }) == true
            #endif
            let hasStatus = (statusItem != nil)
            let statusIcon = statusItem?.button?.image
            let retinaStatusIcon = statusIcon?.representations.contains {
                $0.pixelsWide == 36 && $0.pixelsHigh == 36 && $0.size == NSSize(width: 18, height: 18)
            } ?? false

            let allChecksPassed = (
                detectedShell == Self.desktopShellId &&
                nativeReplyOk &&
                deepLinkTested &&
                canvasReady &&
                settingsVisible &&
                hasStatus && hasUpdateMenu &&
                menuCount >= 4 &&
                pngData.count > 1000
            )

            let report: [String: Any] = [
                "ok": allChecksPassed,
                "windowWidth": windowWidth,
                "windowHeight": windowHeight,
                "menuCount": menuCount,
                "hasStatusItem": hasStatus,
                "hasRetinaStatusIcon": retinaStatusIcon,
                "hasUpdateMenu": hasUpdateMenu,
                "pageTitle": pageTitle,
                "desktopShell": detectedShell,
                "nativeBridgeVerified": nativeReplyOk,
                "deepLinkTested": deepLinkTested,
                "canvasReady": canvasReady,
                "settingsVisible": settingsVisible,
                "snapshotBytes": pngData.count,
                "snapshotPath": pngPath,
            ]

            selfTestWatchdog?.cancel()
            try writeSelfTestReport(report, to: outPath)

            if allChecksPassed {
                NSApp.terminate(nil)
            } else {
                terminateStudioChildProcess()
                Darwin.exit(1)
            }
        } catch {
            failSelfTest(reason: error.localizedDescription)
        }
    }

    private func failSelfTest(reason: String) {
        selfTestWatchdog?.cancel()
        if let outPath = options.selfTestJsonPath {
            let report: [String: Any] = [
                "ok": false,
                "error": reason,
                "hasStatusItem": statusItem != nil,
                "menuCount": NSApp.mainMenu?.items.count ?? 0,
            ]
            try? writeSelfTestReport(report, to: outPath)
        }
        terminateStudioChildProcess()
        Darwin.exit(1)
    }

    private func writeSelfTestReport(_ report: [String: Any], to outPath: String) throws {
        let outURL = URL(fileURLWithPath: outPath)
        try FileManager.default.createDirectory(
            at: outURL.deletingLastPathComponent(),
            withIntermediateDirectories: true
        )
        let data = try JSONSerialization.data(withJSONObject: report, options: [.prettyPrinted, .sortedKeys])
        try data.write(to: outURL, options: .atomic)
    }
}

@main
private struct AimakeLauncher {
    @MainActor static func main() {
        let options = LaunchOptions.parse(CommandLine.arguments)
        let app = NSApplication.shared
        app.setActivationPolicy(.regular)
        let delegate = AppDelegate(options: options)
        app.delegate = delegate
        withExtendedLifetime(delegate) { app.run() }
    }
}


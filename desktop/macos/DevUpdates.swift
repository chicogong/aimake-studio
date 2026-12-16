#if AIMAKE_DEV
import AppKit
import Foundation

@MainActor
enum DevUpdateMenu {
    struct Status: Decodable {
        let state: String
        let installedRevision: String?
        let stagedRevision: String?
        let message: String?
    }

    private static let directory = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Library/Application Support/Aimake Dev/Updates", isDirectory: true)
    private static var reopen: [String: String]?
    private static var timer: Timer?
    static let installedApp = FileManager.default.homeDirectoryForCurrentUser
        .appendingPathComponent("Applications/Aimake Dev.app", isDirectory: true)
    static var isInstalledCopy: Bool {
        Bundle.main.bundleURL.resolvingSymlinksInPath().standardizedFileURL.path ==
            installedApp.resolvingSymlinksInPath().standardizedFileURL.path
    }

    static var status: Status? {
        guard let data = try? Data(contentsOf: directory.appendingPathComponent("status.json")) else { return nil }
        return try? JSONDecoder().decode(Status.self, from: data)
    }

    static func observe(_ item: NSMenuItem) {
        guard isInstalledCopy else {
            item.title = "临时构建 · 打开已安装的开发版…"
            return
        }
        func refresh() {
            let ready = status?.state == "waitingForQuit"
            item.title = ready ? "开发版更新已就绪…" : "检查开发版更新…"
            NSApp.dockTile.badgeLabel = ready ? "↑" : nil
        }
        refresh()
        timer?.invalidate()
        timer = Timer.scheduledTimer(withTimeInterval: 60, repeats: true) { _ in
            MainActor.assumeIsolated { refresh() }
        }
    }

    static func check() throws {
        let task = Process()
        task.executableURL = URL(fileURLWithPath: "/bin/launchctl")
        task.arguments = ["kickstart", "gui/\(getuid())/cc.aimake.desktop.dev.update"]
        try task.run()
        task.waitUntilExit()
        if task.terminationStatus != 0 {
            throw NSError(domain: "AimakeDevUpdates", code: Int(task.terminationStatus),
                          userInfo: [NSLocalizedDescriptionKey: "开发版自动更新服务尚未启动。请在源码仓库运行 python3 scripts/macos-dev-update.py install。"])
        }
    }

    static func requestRelaunch(_ context: [String: String]) { reopen = context }
    static func preserveSession(workspace: String?, deck: String?) {
        guard reopen != nil, reopen?["url"] == nil else { return }
        reopen?["workspace"] = workspace
        reopen?["deck"] = deck
    }

    static func cancelRequestedRelaunch() { reopen = nil }
    static func commitRequestedRelaunch() {
        if let context = reopen {
            do {
                let data = try JSONSerialization.data(withJSONObject: context)
                try data.write(to: directory.appendingPathComponent("reopen.json"), options: .atomic)
            } catch {
                NSLog("Unable to save the developer app relaunch request: %@", error.localizedDescription)
            }
        }
        if isInstalledCopy && (reopen != nil || status?.state == "waitingForQuit") {
            // launchctl is asynchronous with respect to the agent's installation job.
            try? check()
        }
        reopen = nil
    }
}

extension AppDelegate {
    @objc func confirmDevUpdate(_ sender: Any?) {
        let alert = NSAlert()
        alert.messageText = "开发版自动更新"
        guard DevUpdateMenu.isInstalledCopy else {
            alert.informativeText = "此窗口运行的是临时构建。本机自动更新的版本位于用户「应用程序」中的 Aimake Dev。"
            if FileManager.default.fileExists(atPath: DevUpdateMenu.installedApp.path) {
                alert.addButton(withTitle: "打开已安装的开发版")
                alert.addButton(withTitle: "取消")
                if alert.runModal() == .alertFirstButtonReturn {
                    let canonicalPath = DevUpdateMenu.installedApp.resolvingSymlinksInPath().standardizedFileURL.path
                    if let running = NSRunningApplication.runningApplications(withBundleIdentifier: "cc.aimake.desktop.dev")
                        .first(where: { $0.bundleURL?.resolvingSymlinksInPath().standardizedFileURL.path == canonicalPath }) {
                        running.activate(options: [.activateAllWindows])
                        return
                    }
                    let config = NSWorkspace.OpenConfiguration()
                    config.createsNewApplicationInstance = true
                    NSWorkspace.shared.openApplication(at: DevUpdateMenu.installedApp, configuration: config) { _, error in
                        if let error { DispatchQueue.main.async { NSAlert(error: error).runModal() } }
                    }
                }
            } else { alert.runModal() }
            return
        }
        guard let status = DevUpdateMenu.status, status.state != "disabled" else {
            alert.informativeText = "在 Aimake 源码仓库运行 python3 scripts/macos-dev-update.py install，可让本机开发版跟随主分支更新。"
            alert.runModal()
            return
        }
        if status.state == "waitingForQuit", let revision = status.stagedRevision {
            alert.informativeText = "主分支的新版本（\(revision.prefix(8))）已准备好。可以继续编辑，也可以现在更新并重新打开当前工作区。"
            alert.addButton(withTitle: "更新并重新打开")
            alert.addButton(withTitle: "稍后")
            guard alert.runModal() == .alertFirstButtonReturn else { return }
            var context = ["revision": revision]
            if let rawURL = devLaunchURL, let url = URL(string: rawURL),
               url.scheme == "http", ["127.0.0.1", "localhost", "[::1]", "::1"].contains(url.host ?? "") {
                context["url"] = rawURL
            }
            DevUpdateMenu.requestRelaunch(context)
            NSApp.terminate(nil)
        } else {
            let revision = status.installedRevision.map { "已安装提交：\($0.prefix(8))。" } ?? ""
            alert.informativeText = revision + (status.message ?? "系统正在定期检查主分支。")
            alert.addButton(withTitle: "立即检查")
            alert.addButton(withTitle: "关闭")
            if alert.runModal() == .alertFirstButtonReturn {
                do { try DevUpdateMenu.check() } catch { NSAlert(error: error).runModal() }
            }
        }
    }
}
#endif

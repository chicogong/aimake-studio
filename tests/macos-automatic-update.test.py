"""Exercise Sparkle in a running copy of Aimake without clicking Check for Updates."""
import base64
import functools
import http.server
import os
from pathlib import Path
import plistlib
import shutil
import subprocess
import tempfile
import threading
import time
import uuid


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def quit_app(process):
    if process.poll() is None:
        script = 'import AppKit; if let app = NSRunningApplication(processIdentifier: %d) { _ = app.terminate() }' % process.pid
        run('/usr/bin/swift', '-e', script)
    process.wait(timeout=30)


def exercise(root, server, downloaded, distribution):
    origin = 'http://127.0.0.1:%d/' % server.server_port
    identifier = 'cc.aimake.test.update.' + uuid.uuid4().hex
    # Public Ed25519 interoperability test vector, RFC 8032 section 7.1.
    public_key = base64.b64encode(bytes.fromhex('d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a')).decode()
    seed = base64.b64encode(bytes.fromhex('9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60'))
    current = root / 'installed/Aimake.app'
    update = root / 'candidate/Aimake.app'
    feed = root / 'feed'
    for bundle, version in [(current, '1.0.0'), (update, '1.0.1')]:
        bundle.parent.mkdir()
        run('/usr/bin/ditto', distribution, bundle)
        plist = bundle / 'Contents/Info.plist'
        info = plistlib.loads(plist.read_bytes())
        # Retain the automatic checking, download and signature settings of the actual packaged app.
        info.update(CFBundleIdentifier=identifier, CFBundleVersion=version, CFBundleShortVersionString=version,
                    SUFeedURL=origin + 'appcast.xml', SUPublicEDKey=public_key)
        plist.write_bytes(plistlib.dumps(info))
        run('/usr/bin/codesign', '--force', '--sign', '-', bundle)
    run('/usr/bin/ditto', '-c', '-k', '--keepParent', update, feed / 'Aimake.zip')
    sdk = Path(subprocess.check_output(['node', 'scripts/sparkle-tools.mjs'], text=True).strip())
    run(sdk / 'bin/generate_appcast', '--maximum-deltas', '0', '--download-url-prefix', origin,
        '--ed-key-file', '-', feed, input=seed)
    workspace = root / 'workspace'
    env = dict(os.environ, NODE_BINARY=shutil.which('node'), AIMAKE_REGISTRY_PATH=str(root / 'recent.json'))
    cli = current / 'Contents/Resources/dist/cli.js'
    run('node', cli, 'workspace', 'init', workspace, '--starter', 'tech-journal', env=env)
    deck = workspace / 'decks/cygnus/xiaohongshu.deck.md'
    original = deck.read_bytes()
    args = [current / 'Contents/MacOS/Aimake', '--workspace', workspace, '--deck', deck]
    process = subprocess.Popen(args, env=env)
    try:
        if not downloaded.wait(35):
            # Sparkle may schedule its first check on the second launch of a fresh installation.
            quit_app(process)
            process = subprocess.Popen(args, env=env)
        assert downloaded.wait(45), 'The running app did not automatically download the update'
        # Let Sparkle complete ZIP extraction and stage its install-on-quit helper.
        time.sleep(15)
        quit_app(process)
        plist = current / 'Contents/Info.plist'
        deadline = time.monotonic() + 45
        while time.monotonic() < deadline and plist.read_bytes() != (update / 'Contents/Info.plist').read_bytes():
            time.sleep(0.5)
        assert plist.read_bytes() == (update / 'Contents/Info.plist').read_bytes(), 'Normal quit did not install the candidate'
        run('/usr/bin/codesign', '--verify', '--deep', '--strict', current)
        assert deck.read_bytes() == original, 'Updating the app changed the workspace manuscript'
        print('Native Aimake automatically downloaded the signed update and installed it on normal quit.')
    finally:
        quit_app(process)
        subprocess.run(['/usr/bin/defaults', 'delete', identifier], capture_output=True)


def main():
    distribution = Path('dist-desktop/Aimake.app').resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix='aimake-auto-update-') as directory:
        root = Path(directory)
        feed = root / 'feed'
        feed.mkdir()
        downloaded = threading.Event()

        class Handler(http.server.SimpleHTTPRequestHandler):
            def do_GET(self):
                super().do_GET()
                if self.path.split('?')[0] == '/Aimake.zip':
                    downloaded.set()

        handler = functools.partial(Handler, directory=str(feed))
        with http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            try:
                exercise(root, server, downloaded, distribution)
            finally:
                server.shutdown()


if __name__ == '__main__':
    main()

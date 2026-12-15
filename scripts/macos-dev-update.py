#!/usr/bin/env python3
"""Keep the user's Aimake Dev.app in sync with the official main branch."""
import argparse
import ctypes
import datetime
import errno
import fcntl
import json
import os
from pathlib import Path
import plistlib
import re
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit

LABEL = 'cc.aimake.desktop.dev.update'
REPOSITORY = 'https://github.com/chicogong/aimake-studio.git'
APP_NAME = 'Aimake Dev.app'
BUNDLE_ID = 'cc.aimake.desktop.dev'
REVISION_ATTRIBUTE = b'cc.aimake.dev-build-revision'
LIBC = ctypes.CDLL(None, use_errno=True)
FULL_REVISION = re.compile(r'[a-f0-9]{40}')


def run(args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def read_json(path):
    try:
        return json.loads(path.read_text())
    except FileNotFoundError:
        return {}


def atomic_write(path, content):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
        try:
            tmp.write(content)
            tmp.close()
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)


def read_revision(bundle):
    data = ctypes.create_string_buffer(40)
    count = LIBC.getxattr(os.fsencode(bundle), REVISION_ATTRIBUTE, data, len(data), 0, 0)
    if count < 0:
        error = ctypes.get_errno()
        if error in (errno.ENOENT, errno.ENOATTR):
            return None
        raise OSError(error, os.strerror(error))
    value = data.raw[:count].decode('ascii')
    return value if FULL_REVISION.fullmatch(value) else None


def stamp_revision(bundle, revision):
    data = revision.encode('ascii')
    if LIBC.setxattr(os.fsencode(bundle), REVISION_ATTRIBUTE, data, len(data), 0, 0) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


def exchange_paths(first, second):
    # Darwin's RENAME_SWAP makes replacement and retention of the old bundle one operation.
    if LIBC.renamex_np(os.fsencode(first), os.fsencode(second), 2) != 0:
        error = ctypes.get_errno()
        raise OSError(error, os.strerror(error))


def check_bundle(path):
    if path.is_symlink() or not path.is_dir():
        raise ValueError('Expected an Aimake Dev application bundle at ' + str(path))
    with (path / 'Contents/Info.plist').open('rb') as file:
        info = plistlib.load(file)
    if (info.get('CFBundleIdentifier'), info.get('CFBundleExecutable')) != (BUNDLE_ID, 'Aimake'):
        raise ValueError('The bundle at ' + str(path) + ' has a different application identity.')


def validate_candidate(app):
    check_bundle(app)
    run(['/usr/bin/codesign', '--verify', '--deep', '--strict', str(app)])
    version = run([app / 'Contents/MacOS/node', app / 'Contents/Resources/dist/cli.js',
                   '--version'], capture_output=True, text=True).stdout.strip()
    with (app / 'Contents/Info.plist').open('rb') as file:
        if version != plistlib.load(file)['CFBundleShortVersionString']:
            raise ValueError('The native app and bundled CLI report different versions.')


class DevUpdater:
    def __init__(self, home):
        self.state_dir = home / 'Library/Application Support/Aimake Dev/Updates'
        self.status = self.state_dir / 'status.json'
        self.request = self.state_dir / 'reopen.json'
        self.ready = self.state_dir / 'pending.json'
        self.checkout = self.state_dir / 'source'
        self.script = self.state_dir / 'macos-dev-update.py'
        self.agent = home / 'Library/LaunchAgents' / (LABEL + '.plist')
        self.target = home / 'Applications' / APP_NAME
        self.staging = self.target.parent / '.aimake-dev-update'
        self.candidate = self.staging / 'pending.app'
        self.log = home / 'Library/Logs/Aimake Dev/update.log'
        self.domain = 'gui/' + str(os.getuid())

    def pending(self):
        expected = read_json(self.ready).get('revision')
        return expected if expected and expected == read_revision(self.candidate) else None

    def record(self, state, message):
        data = {'state': state, 'enabled': self.agent.is_file(), 'installedRevision': read_revision(self.target),
                'stagedRevision': None if state == 'disabled' else self.pending(), 'message': message,
                'lastChecked': datetime.datetime.now(datetime.timezone.utc).isoformat()}
        atomic_write(self.status, json.dumps(data, ensure_ascii=False, indent=2).encode())

    def latest(self):
        # Fetch a single ref from the published repository. The caller's checkout is never used.
        if not (self.checkout / '.git').is_dir():
            self.checkout.mkdir(exist_ok=True)
            run(['git', 'init', '--quiet', self.checkout])
        git = ['git', '-C', self.checkout, '-c', 'core.hooksPath=/dev/null']
        run([*git, 'fetch', '--quiet', '--depth=1', '--no-tags', REPOSITORY, 'refs/heads/main'], timeout=90)
        revision = run([*git, 'rev-parse', '--verify', 'FETCH_HEAD^{commit}'],
                       capture_output=True, text=True).stdout.strip()
        if not FULL_REVISION.fullmatch(revision):
            raise ValueError('Invalid revision for the main branch.')
        return revision

    def build(self, revision):
        self.record('building', '正在构建新的 Dev 版本')
        git = ['git', '-C', self.checkout, '-c', 'core.hooksPath=/dev/null']
        run([*git, 'checkout', '--quiet', '--force', '--detach', revision])
        run(['pnpm', 'install', '--frozen-lockfile'], cwd=self.checkout)
        run(['pnpm', 'build'], cwd=self.checkout)
        with tempfile.TemporaryDirectory(dir=self.staging) as out:
            run(['node', 'scripts/build-macos-app.mjs', '--dev', '--bundle-node', '--out', out],
                cwd=self.checkout)
            fresh = Path(out) / APP_NAME
            validate_candidate(fresh)
            stamp_revision(fresh, revision)
            previous_stage = read_json(self.ready)
            if self.candidate.exists():
                exchange_paths(fresh, self.candidate)
            else:
                fresh.rename(self.candidate)
            self.mark_staged(revision, previous_stage)
        # Future fixes to the sync worker follow the same checked main revision as the app.
        worker = self.checkout / 'scripts/macos-dev-update.py'
        if self.script.exists() and worker.is_file():
            atomic_write(self.script, worker.read_bytes())

    def mark_staged(self, revision, previous_stage):
        # Carry consent for a revision the native menu was showing while a newer commit built.
        superseded = list(previous_stage.get('superseded', []))
        previous = previous_stage.get('revision')
        if previous and previous != revision and previous not in superseded:
            superseded.append(previous)
        since = previous_stage.get('sinceNs')
        if since is None:
            since = self.ready.stat().st_mtime_ns if previous else time.time_ns()
        stage = {'revision': revision, 'superseded': superseded, 'sinceNs': since}
        atomic_write(self.ready, json.dumps(stage).encode())

    def restart_request(self, revision):
        stage = read_json(self.ready)
        if not revision or stage.get('revision') != revision:
            return {}
        try:
            with self.request.open() as file:
                since = stage.get('sinceNs') or self.ready.stat().st_mtime_ns
                if os.fstat(file.fileno()).st_mtime_ns < since:
                    return {}
                request = json.load(file)
        except FileNotFoundError:
            return {}
        requested = request.get('revision')
        if requested == revision or requested in stage.get('superseded', []):
            return request
        return {}

    def running(self):
        commands = run(['/bin/ps', '-axww', '-o', 'comm='], capture_output=True, text=True).stdout
        executable = self.target.resolve() / 'Contents/MacOS/Aimake'
        return any(Path(line.strip()).resolve() == executable
                   for line in commands.splitlines() if line.rstrip().endswith('/Contents/MacOS/Aimake'))

    def reopen_if_requested(self, revision):
        request = self.restart_request(revision)
        if not request:
            return
        args = []
        source_url = request.get('url')
        if isinstance(source_url, str):
            url = urlsplit(source_url)
            if url.scheme == 'http' and url.hostname in ('localhost', '127.0.0.1', '::1') and not url.username and not url.password:
                args = ['--url', source_url]
        workspace = request.get('workspace')
        if not args and isinstance(workspace, str) and Path(workspace).is_absolute() and Path(workspace).is_dir():
            args += ['--workspace', workspace]
            deck = request.get('deck')
            if isinstance(deck, str) and deck:
                manuscript = (Path(workspace) / deck).resolve()
                if Path(workspace).resolve() in manuscript.parents and manuscript.is_file():
                    args += ['--deck', str(manuscript)]
        if not self.running():
            run(['/usr/bin/open', '-n', '-a', self.target, '--args', *args])
        self.request.unlink(missing_ok=True)

    def apply(self, revision, wait_for_quit=False):
        if self.target.exists() or self.target.is_symlink():
            check_bundle(self.target)
        if wait_for_quit:
            # The menu first requests a restart and then takes the ordinary AppKit quit path.
            for _ in range(8):
                if not self.running():
                    break
                time.sleep(0.5)
        if self.running():
            self.record('waitingForQuit', '新版已就绪，退出当前 Dev 后安装')
            return False
        try:
            validate_candidate(self.candidate)
        except (OSError, ValueError, subprocess.SubprocessError):
            # A damaged staged copy must be rebuilt from main on the next check.
            self.ready.unlink(missing_ok=True)
            raise
        # Verification can take long enough for the author to open the app in Finder.
        if self.running():
            self.record('waitingForQuit', '新版已就绪，退出当前 Dev 后安装')
            return False
        if self.target.exists():
            exchange_paths(self.target, self.candidate)
            self.retain_previous()
        else:
            self.candidate.rename(self.target)
        self.finish(revision)
        return True

    def finish(self, revision):
        # Keep the journal until the requested relaunch succeeds, including after a crash.
        self.reopen_if_requested(revision)
        self.request.unlink(missing_ok=True)
        self.ready.unlink(missing_ok=True)
        self.record('current', '已安装主分支的 Dev 构建')

    def retain_previous(self):
        previous = self.staging / 'previous.app'
        if previous.exists():
            shutil.rmtree(previous)
        self.candidate.rename(previous)

    def sync(self):
        self.state_dir.mkdir(parents=True, exist_ok=True)
        self.staging.mkdir(parents=True, exist_ok=True)
        with (self.state_dir / 'update.lock').open('a') as lock:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except BlockingIOError:
                return
            try:
                self.sync_locked()
            except Exception as error:
                # Keep a previously verified pending build usable even when the network is offline.
                pending = self.pending()
                state = 'waitingForQuit' if pending and self.running() else 'error'
                self.record(state, str(error))
                raise

    def sync_locked(self):
        installed = read_revision(self.target)
        pending = self.pending()
        # Recover if the worker exited after the exchange but before recording the backup.
        if installed and installed == read_json(self.ready).get('revision') and not pending:
            if self.candidate.exists():
                self.retain_previous()
            self.finish(installed)
            return
        if pending:
            if self.apply(pending, wait_for_quit=True) or self.restart_request(pending):
                return
        latest = self.latest()
        if not pending and latest == installed:
            self.record('current', '当前 Dev 已跟随主分支')
            return
        if latest != pending:
            self.build(latest)
            self.apply(latest)

    def install(self):
        tools = [shutil.which(name) for name in ('node', 'pnpm', 'git')]
        if not all(tools):
            raise RuntimeError('The Dev updater requires node, pnpm and git on PATH.')
        self.state_dir.mkdir(parents=True, exist_ok=True)
        self.agent.parent.mkdir(parents=True, exist_ok=True)
        self.log.parent.mkdir(parents=True, exist_ok=True)
        job = self.domain + '/' + LABEL
        if subprocess.run(['/bin/launchctl', 'print', job], capture_output=True).returncode == 0:
            run(['/bin/launchctl', 'bootout', job])
        atomic_write(self.script, Path(__file__).read_bytes())
        path = ':'.join(dict.fromkeys([str(Path(tool).parent) for tool in tools] +
                                      ['/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin', '/usr/sbin', '/sbin']))
        agent = {'Label': LABEL, 'ProgramArguments': ['/usr/bin/python3', str(self.script), 'sync'],
                 'EnvironmentVariables': {'PATH': path, 'GIT_TERMINAL_PROMPT': '0', 'CI': '1'},
                 'RunAtLoad': True, 'StartInterval': 300, 'ProcessType': 'Background',
                 'StandardOutPath': str(self.log), 'StandardErrorPath': str(self.log)}
        atomic_write(self.agent, plistlib.dumps(agent))
        run(['/bin/launchctl', 'bootstrap', self.domain, self.agent])
        print('Dev auto-update is enabled. Log:', self.log)

    def uninstall(self):
        job = self.domain + '/' + LABEL
        if subprocess.run(['/bin/launchctl', 'print', job], capture_output=True).returncode == 0:
            run(['/bin/launchctl', 'bootout', job])
        self.agent.unlink(missing_ok=True)
        self.request.unlink(missing_ok=True)
        if self.state_dir.exists():
            self.record('disabled', '已停用 Dev 自动更新')
        print('Dev auto-update is disabled.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['install', 'sync', 'status', 'uninstall'])
    command = parser.parse_args().command
    updater = DevUpdater(Path.home())
    if command == 'status':
        print(json.dumps(read_json(updater.status) or {'state': 'disabled'}, ensure_ascii=False, indent=2))
        return
    if sys.platform != 'darwin':
        parser.error('Aimake Dev synchronization requires macOS.')
    getattr(updater, command)()


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        sys.exit(str(error))

"""macOS tests for the local Dev build handover. Run with /usr/bin/python3 -B."""
import fcntl
import importlib.util
import json
import os
from pathlib import Path
import plistlib
import sys
import subprocess
import tempfile
import unittest
from unittest.mock import patch

source = Path(__file__).resolve().parents[1] / 'scripts/macos-dev-update.py'
spec = importlib.util.spec_from_file_location('dev_update', source)
worker = importlib.util.module_from_spec(spec)
spec.loader.exec_module(worker)

OLD = 'a' * 40
NEW = 'b' * 40


@unittest.skipUnless(sys.platform == 'darwin', 'uses the macOS filesystem and launch agent')
class UpdateTests(unittest.TestCase):
    def setUp(self):
        home = tempfile.TemporaryDirectory()
        self.addCleanup(home.cleanup)
        self.updater = worker.DevUpdater(Path(home.name))
        self.updater.state_dir.mkdir(parents=True)
        self.updater.staging.mkdir(parents=True)
        self.bundle(self.updater.target, OLD)

    def bundle(self, directory, revision, identifier=worker.BUNDLE_ID):
        contents = directory / 'Contents'
        contents.mkdir(parents=True)
        (contents / 'Info.plist').write_bytes(plistlib.dumps(
            {'CFBundleIdentifier': identifier, 'CFBundleExecutable': 'Aimake'}))
        worker.stamp_revision(directory, revision)

    def stage(self):
        self.bundle(self.updater.candidate, NEW)
        self.updater.mark_staged(NEW, {})

    def test_keeps_running_copy_and_installs_offline_after_quit(self):
        u = self.updater
        self.stage()
        with patch.object(u, 'running', return_value=True), patch.object(worker.time, 'sleep'), \
                patch.object(u, 'latest', side_effect=OSError('offline')), self.assertRaises(OSError):
            u.sync()
        self.assertEqual(worker.read_revision(u.target), OLD)
        self.assertEqual(worker.read_json(u.status)['state'], 'waitingForQuit')
        with patch.object(u, 'running', return_value=False), patch.object(worker, 'validate_candidate'), \
                patch.object(u, 'latest', side_effect=AssertionError('a staged build works offline')):
            u.sync()
        self.assertEqual(worker.read_revision(u.target), NEW)
        self.assertEqual(worker.read_revision(u.staging / 'previous.app'), OLD)
        self.assertEqual(worker.read_json(u.status)['state'], 'current')

    def test_recovers_after_interruption_between_swap_and_backup(self):
        u = self.updater
        self.stage()
        worker.exchange_paths(u.target, u.candidate)
        with patch.object(u, 'latest', return_value=NEW), \
                patch.object(u, 'build', side_effect=AssertionError('same commit must not be rebuilt')):
            u.sync()
        self.assertEqual(worker.read_revision(u.staging / 'previous.app'), OLD)
        self.assertEqual(worker.read_revision(u.target), NEW)
        self.assertIsNone(u.pending())

    def test_bad_signature_and_wrong_target_preserve_installed_bundle(self):
        u = self.updater
        self.stage()
        with patch.object(u, 'running', return_value=False), \
                patch.object(worker, 'validate_candidate', side_effect=ValueError('invalid signature')), \
                self.assertRaisesRegex(ValueError, 'invalid signature'):
            u.sync()
        self.assertEqual(worker.read_revision(u.target), OLD)
        self.assertIsNone(u.pending())
        u.mark_staged(NEW, {})
        info = u.target / 'Contents/Info.plist'
        info.write_bytes(plistlib.dumps({'CFBundleIdentifier': 'cc.aimake.desktop', 'CFBundleExecutable': 'Aimake'}))
        with self.assertRaisesRegex(ValueError, 'different application identity'):
            u.sync()
        self.assertEqual(worker.read_revision(u.target), OLD)

    def test_background_build_failure_and_overlapping_check_preserve_the_original(self):
        u = self.updater
        with patch.object(u, 'latest', return_value=NEW), \
                patch.object(u, 'build', side_effect=OSError('build failed')), self.assertRaises(OSError):
            u.sync()
        self.assertEqual(worker.read_revision(u.target), OLD)
        self.assertEqual(worker.read_json(u.status)['state'], 'error')
        with (u.state_dir / 'update.lock').open('a') as lock, \
                patch.object(u, 'latest', side_effect=AssertionError('concurrent build')):
            fcntl.flock(lock, fcntl.LOCK_EX)
            u.sync()

    def test_restart_follows_the_newer_staged_revision_and_survives_a_swap_interruption(self):
        u = self.updater
        self.stage()
        first = worker.read_json(u.ready)
        newer = 'c' * 40
        u.request.write_text(json.dumps({'revision': NEW, 'url': 'http://localhost:4319/'}))
        worker.stamp_revision(u.candidate, newer)
        u.mark_staged(newer, first)
        worker.exchange_paths(u.target, u.candidate)
        with patch.object(u, 'running', return_value=False), patch.object(worker, 'run') as call:
            u.sync()
            self.assertEqual(call.call_args.args[0][-2:], ['--url', 'http://localhost:4319/'])
        self.assertEqual(worker.read_revision(u.target), newer)
        self.assertFalse(u.request.exists())
        self.assertFalse(u.ready.exists())

    def test_an_old_restart_request_is_ignored_even_if_its_commit_is_staged_again(self):
        u = self.updater
        self.stage()
        u.request.write_text(json.dumps({'revision': NEW}))
        os.utime(u.request, (100, 100))
        with patch.object(u, 'running', return_value=False), patch.object(worker, 'validate_candidate'), \
                patch.object(worker, 'run') as call:
            u.sync()
            call.assert_not_called()
        self.assertEqual(worker.read_revision(u.target), NEW)
        self.assertFalse(u.request.exists())

    def test_install_and_disable_manage_only_the_current_users_agent(self):
        u = self.updater
        with patch.object(worker.shutil, 'which', side_effect=lambda name: '/opt/homebrew/bin/' + name), \
                patch.object(subprocess, 'run') as command, patch('builtins.print'):
            command.return_value.returncode = 1
            u.install()
            config = plistlib.loads(u.agent.read_bytes())
            self.assertEqual(config['Label'], worker.LABEL)
            self.assertTrue(config['RunAtLoad'])
            self.assertEqual(config['StartInterval'], 300)
            self.assertEqual(config['ProgramArguments'], ['/usr/bin/python3', str(u.script), 'sync'])
            self.assertIn('/opt/homebrew/bin', config['EnvironmentVariables']['PATH'].split(':'))
            self.assertEqual(config['StandardErrorPath'], str(u.log))
            self.assertEqual(command.call_args.args[0], ['/bin/launchctl', 'bootstrap', u.domain, u.agent])
            command.return_value.returncode = 0
            u.uninstall()
            self.assertEqual(command.call_args.args[0], ['/bin/launchctl', 'bootout', u.domain + '/' + worker.LABEL])
            self.assertFalse(u.agent.exists())
            self.assertEqual(worker.read_json(u.status)['state'], 'disabled')
            self.assertEqual(worker.read_revision(u.target), OLD)

    def test_reopen_is_explicit_revision_scoped_and_restores_the_source(self):
        u = self.updater
        ws = u.state_dir / 'demo'
        ws.mkdir()
        deck = ws / 'draft.md'
        deck.write_text('unsaved test manuscript stub')
        with patch.object(u, 'running', return_value=False), patch.object(worker, 'run') as call:
            u.reopen_if_requested(NEW)
            call.assert_not_called()
            self.stage()
            u.request.write_text(json.dumps({'revision': OLD, 'workspace': str(ws), 'deck': 'draft.md'}))
            u.reopen_if_requested(NEW)
            call.assert_not_called()
            u.request.write_text(json.dumps({'revision': NEW, 'workspace': str(ws), 'deck': 'draft.md'}))
            u.reopen_if_requested(NEW)
            self.assertEqual(call.call_args.args[0][-4:], ['--workspace', str(ws), '--deck', str(deck.resolve())])
            self.assertFalse(u.request.exists())
            for url in ['http://127.0.0.1:4319/?dev=1', 'http://[::1]:4319/']:
                u.request.write_text(json.dumps({'revision': NEW, 'url': url}))
                u.reopen_if_requested(NEW)
                self.assertEqual(call.call_args.args[0][-2:], ['--url', url])
            u.request.write_text(json.dumps({'revision': NEW, 'url': 'http://example.org/'}))
            u.reopen_if_requested(NEW)
            self.assertNotIn('--url', call.call_args.args[0])


if __name__ == '__main__':
    unittest.main()

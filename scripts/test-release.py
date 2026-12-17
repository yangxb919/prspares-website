"""Offline regression tests. All process control, proxy reload and network I/O are mocked."""
import importlib.util
import io
import json
from pathlib import Path
import tarfile
import tempfile
import unittest
from unittest.mock import patch, call, Mock

spec = importlib.util.spec_from_file_location('host', Path(__file__).with_name('release-host.py'))
host = importlib.util.module_from_spec(spec)
spec.loader.exec_module(host)

OLD = dict(name='old', port=3000, build='a' * 64, path='/old')
NEW = dict(name='new', port=3101, build='b' * 64, path='/new')
SPARE = dict(name='spare', port=3102, build='c' * 64, path='/spare')
REV = '1' * 40


class Releases(unittest.TestCase):
    def replace(self, name, *args, **kw):
        p = patch.object(host, name, *args, **kw)
        self.addCleanup(p.stop)
        return p.start()

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for name, value in [('ROOT', self.root), ('SHARED', self.root / 'shared'),
                            ('STATE', self.root / 'state'), ('INCLUDE', self.root / 'route')]:
            self.replace(name, value)
        self.cmd = self.replace('run')
        self.probe = self.replace('ready')
        self.replace('check_master')
        self.replace('pm_status', return_value='absent')
        self.replace('process', return_value=1)
        self.replace('http', side_effect=AssertionError('network not expected'))
        self.original = {'active': OLD, 'previous': SPARE}
        host.persist(self.original)
        host.INCLUDE.write_bytes(host.upstream(OLD))

    def state(self):
        return json.loads(host.STATE.read_text())

    def test_operator_initialization_rejects_replacement(self):
        with self.assertRaisesRegex(host.Abort, 'refuse'):
            host.initialize(OLD['build'])
        self.cmd.assert_not_called()

    def test_failed_start_restores_standby(self):
        self.replace('check_capacity')
        self.replace('stage', return_value=NEW)
        self.replace('start', side_effect=OSError('start failed'))
        host.pm_status.side_effect = ['absent', 'online', 'absent', 'stopped']
        with self.assertRaises(OSError):
            host.deploy(self.original, REV, NEW['build'], None)
        self.assertEqual(self.state(), self.original)
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(OLD))
        self.cmd.assert_has_calls([call(host.PM2, 'stop', 'spare'),
                                   call(host.PM2, 'restart', 'spare'),
                                   call(host.PM2, 'save')])

    def test_rejects_unverified_git_head(self):
        host.check_master.side_effect = host.Abort('not current')
        with self.assertRaisesRegex(host.Abort, 'not current'):
            host.deploy(self.original, REV, NEW['build'], None)
        self.cmd.assert_not_called()

    def test_strict_commands(self):
        command = f"deploy {REV} {NEW['build']} {OLD['build']}"
        self.assertEqual(host.parse(command), command.split())
        for invalid in ('rollback auto', 'deploy', 'recover', command + '\n',
                        command + ' extra', command.upper(), 'rollback ' + '0' * 63):
            with self.subTest(command=invalid), self.assertRaises(host.Abort):
                host.parse(invalid)

    def test_stale_command(self):
        with self.assertRaises(host.Abort):
            host.operate('rollback ' + NEW['build'], None)
        self.cmd.assert_not_called()
        self.probe.assert_not_called()

    def test_auto_is_opt_in(self):
        with self.assertRaises(host.Abort):
            host.operate(f"deploy {REV} {NEW['build']} auto", None)

    def test_rollback_works_with_dead_current_and_blocks_queued_push(self):
        def healthy(item, edge=False):
            if item == OLD:
                raise host.Abort('unhealthy current')
        self.probe.side_effect = healthy
        (self.root / 'automation-enabled').touch()
        host.operate('rollback ' + OLD['build'], None)
        self.assertEqual(self.state(), {'active': SPARE, 'previous': OLD})
        with self.assertRaises(host.Abort):
            host.operate(f"deploy {REV} {NEW['build']} auto", None)

    def test_rollback_requires_standby(self):
        host.persist({'active': OLD})
        with self.assertRaises(host.Abort):
            host.operate('rollback ' + OLD['build'], None)
        self.cmd.assert_not_called()

    def test_proxy_drift(self):
        host.INCLUDE.write_bytes(host.upstream(NEW))
        with self.assertRaises(host.Abort):
            host.activate(self.original, NEW)
        self.cmd.assert_not_called()

    def test_success_saves_process_before_switch(self):
        host.activate(self.original, NEW)
        self.assertEqual(self.cmd.call_args_list, [call(host.PM2, 'save'),
                         call(host.NGINX, '-t'), call(host.NGINX, '-s', 'reload')])
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(NEW))
        self.assertEqual(self.state(), {'active': NEW, 'previous': OLD})

    def test_candidate_not_ready(self):
        self.probe.side_effect = host.Abort('not ready')
        with self.assertRaises(host.Abort):
            host.activate(self.original, NEW)
        self.assertEqual(self.state(), self.original)
        self.cmd.assert_not_called()

    def test_pm2_save_failure_before_switch(self):
        self.cmd.side_effect = OSError('save failed')
        with self.assertRaises(OSError):
            host.activate(self.original, NEW)
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(OLD))

    def test_failed_proxy_test_restores_live_route(self):
        self.cmd.side_effect = [b'', OSError('invalid config'), b'', b'', b'']
        with self.assertRaises(OSError):
            host.activate({'active': OLD}, NEW)
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(OLD))
        self.assertEqual(self.state(), {'active': OLD})

    def test_rollback_to_unhealthy_target_restores_original(self):
        self.probe.side_effect = [None, host.Abort('edge failed'), None, None]
        with self.assertRaises(host.Abort):
            host.activate(self.original, SPARE)
        self.assertEqual(self.state(), self.original)
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(OLD))
        self.assertNotIn(call(host.PM2, 'stop', SPARE['name']), self.cmd.call_args_list)

    def test_recovery_failure_leaves_journal_and_blocks_requests(self):
        self.probe.side_effect = [None, host.Abort('edge failed'), host.Abort('old down')]
        with self.assertRaises(host.Abort):
            host.activate(self.original, SPARE)
        self.assertEqual(self.state()['phase'], 'switching')
        with self.assertRaisesRegex(host.Abort, 'unfinished'):
            host.operate('rollback ' + OLD['build'], None)

    def test_crash_after_cutover_recovers_before_cleaning_candidate(self):
        host.journal(self.original, NEW, 'switching')
        host.INCLUDE.write_bytes(host.upstream(NEW))
        host.pm_status.side_effect = ['online', 'stopped']
        host.recover()
        self.assertEqual(host.INCLUDE.read_bytes(), host.upstream(OLD))
        self.assertEqual(self.state(), self.original)
        self.cmd.assert_has_calls([call(host.NGINX, '-t'), call(host.NGINX, '-s', 'reload'),
                                   call(host.PM2, 'stop', 'new'), call(host.PM2, 'restart', 'spare'),
                                   call(host.PM2, 'save')])

    def test_interruption_before_switch_restarts_standby(self):
        host.journal(self.original, NEW, 'preparing')
        host.pm_status.side_effect = ['absent', 'stopped']
        host.recover()
        self.assertEqual(self.state(), self.original)
        self.assertEqual(self.cmd.call_args_list, [call(host.PM2, 'restart', 'spare'),
                                                    call(host.PM2, 'save')])

    def test_cannot_retire_active(self):
        with self.assertRaises(host.Abort):
            host.stop_inactive(OLD, OLD)
        self.cmd.assert_not_called()

    def test_low_memory_blocks_launch(self):
        with patch.object(Path, 'read_text', return_value='MemAvailable: 1000 kB\n'):
            with self.assertRaisesRegex(host.Abort, 'memory'):
                host.deploy(self.original, REV, NEW['build'], None)
        self.cmd.assert_not_called()

    def test_low_disk_blocks_launch(self):
        with patch.object(Path, 'read_text', return_value='MemAvailable: 620000 kB\n'), \
             patch.object(host.shutil, 'disk_usage', return_value=Mock(free=1)):
            with self.assertRaisesRegex(host.Abort, 'space'):
                host.check_capacity()

    def test_archive_hash(self):
        with self.assertRaisesRegex(host.Abort, 'checksum'):
            host.receive(io.BytesIO(b'corrupt'), self.root / 'incoming', NEW['build'])

    def test_archive_rejects_unsafe_members(self):
        for i, name in enumerate(('../outside', 'public/../../outside', '/outside',
                                  '.env.production', 'public/.env.local', 'node_modules/p',
                                  'public/nested/.git/config', 'public/link')):
            archive = self.root / (str(i) + '.gz')
            with tarfile.open(archive, 'w:gz') as tf:
                member = tarfile.TarInfo(name)
                if name.endswith('/link'):
                    member.type = tarfile.SYMTYPE
                    member.linkname = '../outside'
                tf.addfile(member)
            with self.subTest(path=name), self.assertRaisesRegex(host.Abort, 'invalid archive'):
                host.extract(archive, self.root / str(i))

    def test_old_static_assets_are_never_replaced(self):
        bundle = self.root / '.next/static/main.js'
        bundle.parent.mkdir(parents=True)
        bundle.write_text('one')
        host.preserve_assets(self.root)
        host.preserve_assets(self.root)
        bundle.write_text('two')
        with self.assertRaisesRegex(host.Abort, 'collision'):
            host.preserve_assets(self.root)
        self.assertEqual((self.root / 'static/main.js').read_text(), 'one')


if __name__ == '__main__':
    unittest.main()

#!/usr/bin/env python3
"""Preinstalled host-side release gate. Never execute this script from an upload."""
import fcntl
import hashlib
import http.client as client
import json
import os
from pathlib import Path
import pwd
import re
import shutil
import signal
import socket
import subprocess
import sys
import tarfile
import tempfile
import time
from html.parser import HTMLParser
from urllib.parse import parse_qs, urlsplit

ROOT = Path('/var/lib/prspares-releases')
SHARED = ROOT / 'shared'
STATE = ROOT / 'state.json'
INCLUDE = Path('/etc/nginx/prspares-active.inc')
DOMAIN = 'www.phonerepairspares.com'
LIMIT = 768 * 1024**2
SHA = r'[a-f0-9]{64}'
REV = r'[a-f0-9]{40}'
PORTS = (3101, 3102)
# Fixed by the operator, never inherited from the SSH client or supplied by the archive.
NODE = '/opt/prspares/bin/node'
PM2 = '/opt/prspares/bin/pm2'
NGINX = '/usr/sbin/nginx'
USER = 'prspares-app'


class Abort(Exception):
    pass


def require(ok, reason):
    if not ok:
        raise Abort(reason)


def digest(file):
    sha = hashlib.sha256()
    with file.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            sha.update(chunk)
    return sha.hexdigest()


def atomic(path, data, mode=0o600):
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        f.write(data)
        os.fchmod(f.fileno(), mode)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)
    directory = os.open(path.parent, os.O_RDONLY)
    try:
        os.fsync(directory)
    finally:
        os.close(directory)


def receive(stream, file, expected):
    total = 0
    with file.open('xb') as output:
        while True:
            chunk = stream.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            require(total <= LIMIT, 'compressed size limit')
            output.write(chunk)
    require(total and digest(file) == expected, 'archive checksum mismatch')


def extract(file, directory):
    """Only ordinary files in the same allowlist as the packer, into a fresh directory."""
    directory.mkdir(mode=0o755)
    total = 0
    with tarfile.open(file, 'r|gz') as bundle:
        for i, item in enumerate(bundle):
            path = Path(item.name)
            total += item.size
            require(i < 50000 and 0 <= item.size and total < 2 * 1024**3, 'expanded size limit')
            require(item.isfile() and not item.issparse() and not path.is_absolute()
                    and not item.name.startswith(('.next/cache/', '.next/trace'))
                    and '..' not in path.parts and str(path) == item.name and '\\' not in item.name
                    and not any(n.startswith('.env') or n in {'.git', 'node_modules'}
                                for n in path.parts), 'invalid archive entry')
            require(item.name in {'package.json', 'package-lock.json', 'next.config.js'}
                    or item.name.startswith(('.next/', 'public/')), 'unexpected archive path')
            dest = directory / path
            dest.parent.mkdir(parents=True, exist_ok=True, mode=0o755)
            with bundle.extractfile(item) as src, dest.open('xb') as dst:
                shutil.copyfileobj(src, dst)
            dest.chmod(0o644)
    for name in ('.next/BUILD_ID', '.next/server/pages/auth/signin.html',
                 'public/PRSPARES1.png', 'public/sitemap-0.xml', 'package.json',
                 'public/lp/google-ads-factory-direct.html', 'next.config.js',
                 'public/images/wholesale/google-ads-factory-direct.html', 'package-lock.json'):
        require((directory / name).is_file(), 'incomplete release')
    require(not (directory / 'public/PRSPARES1 .png').exists(), 'unexpected compatibility file')
    (directory / 'public/PRSPARES1 .png').symlink_to('PRSPARES1.png')


def preserve_assets(app):
    # The edge serves these immutable files independently of the active upstream.
    base = app / '.next/static'
    require(base.is_dir(), 'missing static assets')
    for asset in base.rglob('*'):
        require(not asset.is_symlink(), 'static link prohibited')
        if not asset.is_file():
            continue
        dest = ROOT / 'static' / asset.relative_to(base)
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists():
            require(digest(dest) == digest(asset), 'static URL collision')
        else:
            atomic(dest, asset.read_bytes(), 0o644)


def run(*args, timeout=20):
    return subprocess.check_output(args, stderr=subprocess.DEVNULL, timeout=timeout,
                                   env={'PATH': '/opt/prspares/bin:/usr/sbin:/usr/bin:/bin',
                                        'HOME': '/root', 'PM2_HOME': '/root/.pm2'})


def check_master(commit):
    conn = client.HTTPSConnection('api.github.com', timeout=10)
    try:
        conn.request('GET', '/repos/yangxb919/prspares-website/git/ref/heads/master',
                     headers={'User-Agent': 'PRSPARES-Release'})
        response = conn.getresponse()
        require(response.status == 200 and json.loads(response.read(16384))['object']['sha'] == commit,
                'cannot verify current master')
    finally:
        conn.close()


def http(port, path):
    require(path.startswith('/') and not path.startswith('//'), 'invalid health path')
    conn = (client.HTTPConnection('127.0.0.1', port, timeout=6)
            if port else client.HTTPSConnection(DOMAIN, timeout=9))
    try:
        conn.request('GET', path, headers={'Host': DOMAIN, 'User-Agent': 'PRSPARES-Release-Check',
                                           'Cache-Control': 'no-cache', 'Accept': '*/*'})
        response = conn.getresponse()
        return response.status, response.read(3 * 1024**2), response.getheader('Content-Type', '')
    finally:
        conn.close()


class Login(HTMLParser):
    logo = ''

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == 'img' and attrs.get('alt') == 'PRSPARES Logo':
            self.logo = attrs.get('src', '')


def probe(release, edge=False):
    port = None if edge else release['port']
    app = Path(release['path'])
    build = app / '.next/BUILD_ID'
    require(digest(build) == release['build'], 'release identity drift')
    bid = build.read_text().strip()
    require(re.fullmatch(r'[\w-]+', bid), 'invalid build')
    status, body, _ = http(port, '/auth/signin')
    require(status == 200 and bid.encode() in body, 'login or version mismatch')
    page = Login()
    page.feed(body.decode())
    src = urlsplit(page.logo)
    require(src.path == '/_next/image' and not src.netloc
            and parse_qs(src.query).get('url') in (['/PRSPARES1.png'], ['/PRSPARES1 .png']),
            'unexpected sign-in logo')
    status, image, kind = http(port, page.logo)
    require(status == 200 and kind.startswith('image/') and len(image) > 500, 'logo failed')
    for path, marker in (('/', b'Wholesale'), ('/products', b'Wholesale'),
                         ('/wholesale-inquiry', b'<form'),
                         ('/lp/google-ads-factory-direct.html', b'requestId'),
                         ('/images/wholesale/google-ads-factory-direct.html', b'requestId')):
        status, html, _ = http(port, path)
        require(status == 200 and marker.lower() in html.lower(), 'failed route ' + path)
    for path, local in (('/_next/static/' + bid + '/_buildManifest.js',
                         app / '.next/static' / bid / '_buildManifest.js'),
                        ('/sitemap-0.xml', app / 'public/sitemap-0.xml')):
        status, data, _ = http(port, path)
        require(status == 200 and data and data == local.read_bytes(), 'asset mismatch')
    require(http(port, '/api/newsletter')[0] == 405, 'subscription method guard')


def upstream(release):
    port = release['port']
    require(port in (3000, *PORTS), 'unexpected upstream port')
    return f'proxy_pass http://127.0.0.1:{port};\n'.encode()


def persist(state):
    atomic(STATE, (json.dumps(state, sort_keys=True) + '\n').encode())


def route(release):
    atomic(INCLUDE, upstream(release), 0o644)
    run(NGINX, '-t')
    run(NGINX, '-s', 'reload')


def process(release):
    matches = [r for r in json.loads(run(PM2, 'jlist')) if r['name'] == release['name']]
    require(len(matches) == 1, 'missing or ambiguous PM2 process')
    row = matches[0]
    require(row['pm2_env']['pm_cwd'] == release['path'], 'PM2 directory mismatch')
    require(row['pm2_env']['status'] == 'online' and row['pid'] > 0, 'process not online')
    proc = Path('/proc') / str(row['pid'])
    require(proc.joinpath('cwd').resolve() == Path(release['path']), 'live cwd mismatch')
    if release['port'] in PORTS:
        require(proc.stat().st_uid == pwd.getpwnam(USER).pw_uid, 'unexpected application UID')
    return row['pid']


def ready(release, edge=False):
    for attempt in range(5):
        try:
            pid = process(release)
            probe(release, edge)
            require(process(release) == pid, 'process restarted during probe')
            return
        except (Abort, OSError, client.HTTPException):
            if attempt == 4:
                raise
            time.sleep(1)


def journal(state, target, phase):
    persist(dict(state, pending=target, phase=phase))


def activate(state, target):
    old = state['active']
    require(old['port'] != target['port'] and old['build'] != target['build'],
            'cannot distinguish releases')
    require(INCLUDE.read_bytes() == upstream(old), 'upstream changed')
    ready(target)
    # Persist PM2 before routing, so a reboot cannot select an unsaved process.
    run(PM2, 'save')
    journal(state, target, 'switching')
    try:
        route(target)
        ready(target, edge=True)
        persist({'active': target, 'previous': old})
    except BaseException:
        recover()
        raise


def check_capacity():
    stats = Path('/proc/meminfo').read_text()
    available = int(re.search(r'^MemAvailable:\s+(\d+)', stats, re.M)[1])
    require(available >= 512 * 1024, 'insufficient memory for parallel validation')
    require(shutil.disk_usage(ROOT).free >= 5 * 1024**3, 'insufficient free release space')


def start(target):
    app = Path(target['path'])
    user = pwd.getpwnam(USER)
    check_capacity()
    require(user.pw_uid != 0 and user.pw_gid != 0, 'invalid application identity')
    require(run(NODE, '--version').strip() == b'v22.23.4', 'unreviewed Node runtime')
    with socket.socket() as s:
        s.bind(('127.0.0.1', target['port']))
    cache = app / '.next/cache'
    cache.mkdir(mode=0o700)
    os.chown(cache, user.pw_uid, user.pw_gid)
    run(PM2, 'start', str(app / 'node_modules/next/dist/bin/next'),
        '--name', target['name'], '--cwd', str(app), '--interpreter', NODE,
        '--uid', str(user.pw_uid), '--gid', str(user.pw_gid),
        '--', 'start', '-H', '127.0.0.1', '-p', str(target['port']))


def stop_inactive(target, active):
    # Do not touch any process on the active port, including after an interrupted switch.
    require(target['port'] != active['port'] and target['name'] != active['name']
            and INCLUDE.read_bytes() == upstream(active), 'unsafe retirement')
    ready(active, edge=True)
    process(target)
    run(PM2, 'stop', target['name'])


def stage(commit, stream, sha, state):
    require(shutil.disk_usage(ROOT).free >= 8 * 1024**3, 'insufficient staging space')
    with tempfile.TemporaryDirectory(dir=ROOT) as tmp:
        archive = Path(tmp) / 'release.tar.gz'
        receive(stream, archive, sha)
        app = Path(tmp) / 'app'
        extract(archive, app)
        require(digest(app / 'package-lock.json') == digest(SHARED / 'package-lock.json'),
                'different dependencies need separate provisioning')
        for name in ('node_modules', '.env.production'):
            require((SHARED / name).exists(), 'missing shared runtime')
            (app / name).symlink_to(SHARED / name)
        build = digest(app / '.next/BUILD_ID')
        require(build != state['active']['build'], 'release is already live')
        version = commit[:12] + '-' + build[:12]
        dest = ROOT / 'versions' / version
        require(not dest.exists(), 'release already staged; review before retrying')
        preserve_assets(app)
        app.rename(dest)
    port = next(n for n in PORTS if n != state['active']['port'])
    return {'name': 'prspares-' + version, 'path': str(dest), 'build': build,
            'commit': commit, 'port': port}


def pm_status(target):
    rows = [r for r in json.loads(run(PM2, 'jlist')) if r['name'] == target['name']]
    if not rows:
        return 'absent'
    require(len(rows) == 1 and rows[0]['pm2_env']['pm_cwd'] == target['path'],
            'PM2 identity changed')
    return rows[0]['pm2_env']['status']


def deploy(state, commit, sha, stream):
    check_master(commit)
    check_capacity()
    active = state['active']
    require(active.get('commit') != commit, 'already deployed')
    target = stage(commit, stream, sha, state)
    check_master(commit)
    require(pm_status(target) == 'absent', 'candidate already managed')
    # The superseded standby can share the target port. Journal before freeing it.
    previous = state.get('previous')
    if previous and pm_status(previous) != 'online':
        state = {'active': active}
        previous = None
    journal(state, target, 'preparing')
    try:
        if previous:
            stop_inactive(previous, active)
        start(target)
        ready(target)
        check_master(commit)
        activate(state, target)
    except BaseException:
        if json.loads(STATE.read_text()).get('phase') == 'preparing':
            recover()
        raise


def parse(command):
    require(re.fullmatch(rf'deploy {REV} {SHA} (?:{SHA}|auto)|rollback {SHA}',
                         command), 'invalid release request')
    return command.split(' ')


def operate(command, stream):
    words = parse(command)
    state = json.loads(STATE.read_text())
    require('pending' not in state, 'unfinished release; operator recovery required')
    active = state['active']
    expected = words[-1]
    if expected == 'auto':
        require((ROOT / 'automation-enabled').is_file()
                and not (ROOT / 'automation-paused').exists(), 'host automation disabled')
    else:
        require(expected == active['build'], 'stale request')
    require(INCLUDE.read_bytes() == upstream(active), 'upstream drift')
    if words[0] == 'rollback':
        require(state.get('previous'), 'no verified previous release')
        # Refuse queued auto releases until an operator explicitly rearms the host.
        atomic(ROOT / 'automation-paused', b'rollback\n')
        activate(state, state['previous'])
    else:
        ready(active, edge=True)
        deploy(state, words[1], words[2], stream)


def recover():
    # Operator-only re-entry after a crash. Leave the journal intact on any failure.
    state = json.loads(STATE.read_text())
    require('pending' in state, 'nothing to recover')
    active, target = state['active'], state['pending']
    previous = state.get('previous')
    require(INCLUDE.read_bytes() in (upstream(active), upstream(target)),
            'unrecognized upstream')
    ready(active)
    if state['phase'] == 'switching':
        route(active)
    ready(active, edge=True)
    if target != previous:  # A rollback reuses the standby: it is not a failed candidate.
        require(target['name'] != active['name'] and target['port'] != active['port'],
                'ambiguous candidate')
        if pm_status(target) not in ('absent', 'stopped'):
            run(PM2, 'stop', target['name'])
        if previous:
            if pm_status(previous) != 'online':
                run(PM2, 'restart', previous['name'])
            ready(previous)
        run(PM2, 'save')
    del state['pending'], state['phase']
    persist(state)


def initialize(expected):
    """Local-only, after the administrator has routed the include to the existing V6."""
    require(re.fullmatch(SHA, expected) and not STATE.exists(), 'refuse to replace state')
    rows = [r for r in json.loads(run(PM2, 'jlist')) if r['name'] == 'prspares-website']
    require(len(rows) == 1, 'ambiguous baseline')
    app = Path(rows[0]['pm2_env']['pm_cwd'])
    require(app.is_absolute() and app != Path('/var/www/prspares-website'),
            'refuse the retired checkout')
    initial = dict(name='prspares-website', path=str(app), port=3000, build=expected)
    require(INCLUDE.read_bytes() == upstream(initial), 'unexpected initial route')
    require((ROOT / 'versions').is_dir() and (SHARED / 'node_modules').is_dir()
            and digest(app / 'package-lock.json') == digest(SHARED / 'package-lock.json'),
            'shared runtime not ready')
    require((SHARED / '.env.production').is_file(), 'runtime environment not ready')
    ready(initial)
    preserve_assets(app)
    ready(initial, edge=True)
    persist({'active': initial})


def main():
    os.umask(0o022)
    require(os.geteuid() == 0 and ROOT.is_dir(), 'release host is not provisioned')
    signal.signal(signal.SIGHUP, signal.SIG_IGN)
    # The forced SSH command must not hold the host lock indefinitely on a stalled upload.
    def timed_out(*_):
        raise Abort('release time limit exceeded')
    signal.signal(signal.SIGALRM, timed_out)
    with (ROOT / 'release.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        signal.alarm(900)
        local = 'SSH_ORIGINAL_COMMAND' not in os.environ
        if local and len(sys.argv) == 3 and sys.argv[1] == 'initialize':
            initialize(sys.argv[2])
        elif local and sys.argv[1:] == ['recover']:
            recover()
        else:
            require(len(sys.argv) == 1, 'unexpected argument')
            operate(os.environ.get('SSH_ORIGINAL_COMMAND', ''), sys.stdin.buffer)
        print('Verified active build', json.loads(STATE.read_text())['active']['build'])


if __name__ == '__main__':
    try:
        main()
    except Abort as failure:
        sys.exit(str(failure))
    except Exception as failure:
        sys.exit('Release not confirmed: ' + type(failure).__name__)

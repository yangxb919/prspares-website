#!/usr/bin/env python3
"""Export an approved Git tree for CI, then package the built Next.js runtime."""
import argparse
import base64
import gzip
import hashlib
import io
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import tarfile
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = {"next.config.js", "package.json", "package-lock.json"}
STAGE = RUNTIME | {
    ".eslintrc.json", ".nvmrc", "ecosystem.config.cjs", "eslint.config.mjs",
    "next-sitemap.config.js", "postcss.config.js", "tailwind.config.js", "tsconfig.json",
    "scripts/optimize-images.js", "scripts/audit-tracking.mjs",
    "scripts/tracking-contract.mjs", "scripts/rfq-form-contract.mjs",
}
SKIP = {
    "public/images/README.md", "public/lp/_template.html", "public/PRSPARES1 .png",
    "src/app/image-optimization-demo/layout.tsx", "src/app/image-optimization-demo/page.tsx",
    "src/app/industry-insights/page-backup.tsx", "src/app/test-input/layout.tsx",
    "src/app/test-input/page.tsx", "src/app/test-markdown/page.tsx",
    "src/pages/demo-seo-scoring.tsx", "src/pages/test-seo.tsx",
    "public/hero/repair-categories.webp", "public/images/batteries-hero-900.webp",
    "public/images/screens-hero-900.webp", "public/images/small-parts-hero-900.webp",
}
EXCLUDE = SKIP | {".next/cache", ".next/trace"}
MEDIA = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".mp4", ".woff", ".woff2", ".ico", ".gif"}
DENIED = re.compile(
    r"(^|[._-])(node_modules|backups?|credentials?|secrets?|private[-_]?key|id_rsa|"
    r"passwd|tokens?|(?:api|auth)[-_]?keys?|dotenv|env)([._-]|$)|^passwords?([._-]|$)"
    r"|\.(pem|key|p12|pfx|bak|backup|sqlite3?|db|sql|dump|log|zip|tar|gz)$", re.I)
SECRET = re.compile(
    rb"-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:ghp_|github_pat_|sb_secret_|sk-)[a-zA-Z0-9_-]{24,}"
    rb"|(?:AKIA|ASIA)[A-Z0-9]{16}\b|(?:postgres(?:ql)?|https?)://[\w.%+-]+:[^\s@/\\<>\"']+@")
JWT = re.compile(rb"eyJ[\w-]{8,}\.([\w-]{8,})\.[\w-]{8,}")
GIT = ["git", "--no-optional-locks", "--no-replace-objects", "-C", str(ROOT)]


def require(ok, message):
    if not ok:
        raise SystemExit(message)


def git(*args):
    return subprocess.check_output(GIT + list(args))


def validate(name):
    parts = name.split("/")
    require(parts[0] in ("src", "public", ".next", "scripts") or name in STAGE,
            "Path outside approved roots")
    require(not re.search(r"[\x00-\x1f\x7f\\:]", name), "Invalid path")
    for part in parts[1:]:
        require(part and not part.startswith(".") and not DENIED.search(part),
                "Unexpected private or unsafe path: " + name)


def inspect_data(name, data):
    if Path(name).suffix.lower() in MEDIA:
        return
    require(not SECRET.search(data), "Possible credential in " + name)
    # Public Supabase anon JWTs are compiled into the browser bundle.
    for match in JWT.finditer(data):
        try:
            claims = json.loads(base64.urlsafe_b64decode(match[1] + b"==="))
        except (ValueError, UnicodeError):
            claims = None
        require(isinstance(claims, dict) and claims.get("role") == "anon",
                "Non-public token in " + name)


def tree(commit):
    entries = {}
    for record in git("ls-tree", "-r", "-z", commit).split(b"\0"):
        if not record:
            continue
        metadata, raw_name = record.split(b"\t", 1)
        name = raw_name.decode("utf-8")
        if name in SKIP or not (name in STAGE or name.startswith(("src/", "public/"))
                                or re.fullmatch(r"scripts/[\w-]+\.test\.mjs", name)):
            continue
        validate(name)
        mode, kind, oid = metadata.split()
        require(mode in (b"100644", b"100755") and kind == b"blob",
                "Only ordinary Git files can be exported: " + name)
        entries[name] = oid
    require(STAGE <= entries.keys(), "Missing required configuration or test helpers")
    return entries


def stage(dest, commit):
    require(not dest.is_symlink(), "Invalid staging directory")
    dest = dest.resolve()
    require(not dest.is_relative_to(ROOT), "Stage outside the repository")
    entries = tree(commit)
    dest.mkdir(parents=True, exist_ok=True)
    require(not any(dest.iterdir()), "Staging directory must be empty")
    with subprocess.Popen(GIT + ["cat-file", "--batch"], stdin=subprocess.PIPE,
                          stdout=subprocess.PIPE) as proc:
        for name, oid in entries.items():
            proc.stdin.write(oid + b"\n")
            proc.stdin.flush()
            header = proc.stdout.readline().split()
            require(len(header) == 3 and header[:2] == [oid, b"blob"], "Unexpected Git object")
            data = proc.stdout.read(int(header[2]))
            require(len(data) == int(header[2]) and proc.stdout.read(1) == b"\n", "Incomplete Git object")
            inspect_data(name, data)
            target = dest / name
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open("xb") as out:
                out.write(data)
        proc.stdin.close()
        require(proc.wait() == 0, "Git export failed")
    print("Staged", len(entries), "files from", commit)


def files(root, name):
    if name in EXCLUDE:
        return
    validate(name)
    path = root / name
    mode = path.lstat().st_mode
    if stat.S_ISDIR(mode):
        require(name not in RUNTIME, "Expected a runtime file")
        for child in sorted(path.iterdir()):
            yield from files(root, name + "/" + child.name)
    else:
        require(stat.S_ISREG(mode) and path.stat().st_nlink == 1, "Unexpected link or special file: " + name)
        yield name


def pack(root, output, commit):
    require(not root.is_symlink() and root.is_dir(), "Invalid build directory")
    root = root.resolve()
    target = output.parent.resolve() / output.name
    require(not target.is_relative_to(root) and not target.is_relative_to(ROOT)
            and not target.exists() and not target.is_symlink(), "Use a new archive outside the build and repository")
    names = [f for name in sorted(RUNTIME | {".next", "public"}) for f in files(root, name)]
    required = RUNTIME | {".next/BUILD_ID", ".next/routes-manifest.json",
                          ".next/server/app-paths-manifest.json", ".next/server/pages-manifest.json",
                          "public/sitemap.xml", "public/sitemap-0.xml", "public/PRSPARES1.png",
                          "public/lp/google-ads-factory-direct.html",
                          "public/images/wholesale/google-ads-factory-direct.html"}
    require(required <= set(names) and any(n.startswith(".next/static/") for n in names),
            "Incomplete release tree")
    with tempfile.NamedTemporaryFile(dir=target.parent) as temp:
        with gzip.GzipFile(filename="", mode="wb", fileobj=temp, mtime=0) as compressed:
            with tarfile.open(fileobj=compressed, mode="w|") as archive:
                for name in names:
                    data = (root / name).read_bytes()
                    if name in RUNTIME:
                        require(data == git("cat-file", "blob", commit + ":" + name),
                                "Runtime configuration differs from Git: " + name)
                    inspect_data(name, data)
                    entry = tarfile.TarInfo(name)
                    entry.size = len(data)
                    archive.addfile(entry, io.BytesIO(data))
        temp.seek(0)
        digest = hashlib.sha256()
        for chunk in iter(lambda: temp.read(1024 * 1024), b""):
            digest.update(chunk)
        os.link(temp.name, target)
    print("Packed", len(names), "files for", commit, "SHA-256", digest.hexdigest())


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    commands = cli.add_subparsers(dest="command", required=True)
    commands.add_parser("stage").add_argument("directory", type=Path)
    build = commands.add_parser("pack")
    build.add_argument("directory", type=Path)
    build.add_argument("output", type=Path)
    build.add_argument("commit")
    args = cli.parse_args()
    require(Path(git("rev-parse", "--show-toplevel").decode().strip()).resolve() == ROOT,
            "Unexpected Git working tree")
    head = git("rev-parse", "--verify", "HEAD^{commit}").strip().decode()
    require(re.fullmatch("[0-9a-f]{40}", head), "Expected a full lowercase Git commit")
    if args.command == "stage":
        stage(args.directory, head)
    else:
        require(args.commit == head, "Commit must be the exact checked-out HEAD")
        pack(args.directory, args.output, head)


if __name__ == "__main__":
    main()

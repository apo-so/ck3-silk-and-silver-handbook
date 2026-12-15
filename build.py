"""Build clean release artifacts from the checkout. Python 3.10+, standard library only."""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parent
SPEC = json.loads((ROOT / 'release.json').read_text(encoding='utf-8'))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def sources(folder):
    entries = {}
    for path in sorted(folder.rglob('*')):
        if path.is_symlink():
            raise ValueError(f'Unexpected symlink in package: {path}')
        if path.is_file() and path.name not in {'.DS_Store', 'Thumbs.db'}:
            entries[path.relative_to(folder).as_posix()] = path
    return entries


def archive(paths, fmt, dest):
    # Preserve the release order, permissions, timestamps and compression.
    with zipfile.ZipFile(dest, 'w') as z:
        for key in dict.fromkeys([*fmt['order'], *sorted(paths)]):
            if key not in paths:
                continue
            item = zipfile.ZipInfo(key, tuple(fmt['dates'].get(key, fmt['date'])))
            item.create_system = 0
            item.external_attr = fmt['attr']
            z.writestr(item, paths[key].read_bytes(),
                       compress_type=zipfile.ZIP_DEFLATED, compresslevel=fmt['level'])
    with zipfile.ZipFile(dest) as z:
        if z.testzip() or set(z.namelist()) != set(paths):
            raise ValueError(f'Invalid ZIP: {dest.name}')
        for key, f in paths.items():
            if z.read(key) != f.read_bytes():
                raise ValueError(f'Cannot reproduce {key}')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--out', type=Path, default=ROOT / 'dist')
    parser.add_argument('--verify', action='store_true', help='Check against the unmodified release')
    args = parser.parse_args()
    out = args.out.resolve()
    if out.exists() and (not out.is_dir() or any(out.iterdir())):
        parser.error('Use an empty output folder, e.g. --out dist-2')
    out.mkdir(exist_ok=True, parents=True)
    mod = sources(ROOT / 'mod')
    with tempfile.TemporaryDirectory() as temp:
        if 'html' in SPEC:
            temp_build = Path(temp) / 'product'
            subprocess.run([sys.executable, '-X', 'utf8', '-B',
                            str(ROOT / '制作工具/生成双端.py'), str(temp_build)], check=True)
            single = temp_build / SPEC['html']
            mod['ssyx_handbook/' + single.name] = single
            (out / SPEC['reader']).write_bytes(single.read_bytes())
            web = sources(temp_build / '在线部署')
            if 'index.html' not in web:
                raise ValueError('Missing website entry')
            archive(web, SPEC['web'], out / SPEC['web']['file'])
        archive(mod, SPEC['mod'], out / SPEC['mod']['file'])
    for file, expected in SPEC['sha256'].items():
        sha = digest(out / file)
        print(sha, file)
        if args.verify and sha != expected:
            raise SystemExit('SHA-256 differs. Check the source revision and Python/zlib build.')


if __name__ == '__main__':
    main()


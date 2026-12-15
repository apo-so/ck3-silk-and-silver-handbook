"""Export original media and import edited assets into a new source folder."""
import argparse
import json
from pathlib import Path
import gzip
import shutil

source = Path(__file__).resolve().parents[1] / "源码/手册"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path, help="New directory (must not exist)")
parser.add_argument("--import-from", type=Path, help="Use a previously exported media directory")
args = parser.parse_args()
idx = json.loads((source / "媒体索引.json").read_text(encoding="utf-8"))
data = (source / "媒体.bin").read_bytes()
types = {"application/gzip": ".json", "image/webp": ".webp", "font/woff2": ".woff2"}
out = args.output.resolve()
if out.is_relative_to(source):
    parser.error("Choose a new directory outside the handbook source.")
if args.import_from:
    shutil.copytree(source, out)
else:
    out.mkdir(parents=True)
catalog = {}
slots = {}
blob = bytearray()
for key, (offset, length, kind) in sorted(idx["files"].items(), key=lambda item: item[1][0]):
    filename = str(offset) + types[kind]
    catalog[key] = filename
    if offset not in slots:
        packed = data[offset:offset + length]
        original = gzip.decompress(packed) if kind == "application/gzip" else packed
        if not args.import_from:
            (out / filename).write_bytes(original)
        else:
            edited = (args.import_from / filename).read_bytes()
            if edited != original:
                if kind == "application/gzip":
                    json.loads(edited)
                    packed = gzip.compress(edited, mtime=0)
                else:
                    packed = edited
        slots[offset] = [len(blob), len(packed), kind]
        blob.extend(packed)
    idx["files"][key] = slots[offset]
if args.import_from:
    (out / "媒体.bin").write_bytes(blob)
    (out / "媒体索引.json").write_text(json.dumps(idx, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
else:
    (out / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


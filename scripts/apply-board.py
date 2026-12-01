"""Install reviewed studio selections for the next public deployment."""
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZipFile

root = Path(__file__).resolve().parents[1] / "public" / "board"
if len(sys.argv) != 2:
    raise SystemExit("Usage: python3 scripts/apply-board.py ai-hunter-board.zip")
rows = []
with ZipFile(sys.argv[1]) as package:
    if package.getinfo("selections.json").file_size > 256_000:
        raise SystemExit("Invalid board manifest")
    selections = json.loads(package.read("selections.json"))
    if not isinstance(selections, list) or len(selections) > 100:
        raise SystemExit("Invalid selection count")
    for selection in selections:
        name = selection["file"]
        kind = selection["kind"]
        provider = selection["provider"]
        if not re.fullmatch(r"[0-9a-f]{64}\.(jpg|png|webp|mp4|img)", name) or kind not in ("image", "video") or provider not in ("Seedream", "Seedance"):
            raise SystemExit("Invalid board selection")
        if package.getinfo(name).file_size > 99_000_000:
            raise SystemExit("Use a clip below 99 MB")
        content = package.read(name)
        digest = hashlib.sha256(content).hexdigest()
        if not name.startswith(digest + "."):
            raise SystemExit("Board file checksum differs from its manifest")
        if content.startswith(b"\x89PNG\r\n\x1a\n"): ext = "png"
        elif content.startswith(b"\xff\xd8\xff"): ext = "jpg"
        elif content[:4] == b"RIFF" and content[8:12] == b"WEBP": ext = "webp"
        elif content[4:8] == b"ftyp": ext = "mp4"
        else: raise SystemExit("Expected a PNG, JPEG, WebP or MP4")
        if (ext == "mp4") != (kind == "video"): raise SystemExit("Media kind mismatch")
        dest = root / "media" / (digest + "." + ext)
        dest.parent.mkdir(exist_ok=True)
        if not dest.is_file():
            with NamedTemporaryFile(dir=dest.parent, delete=False) as tmp:
                tmp.write(content)
            os.replace(tmp.name, dest)
        rows.append(dict(title=str(selection["title"])[:160], shot=str(selection["shot"])[:30], provider=provider, kind=kind, file="/board/media/" + dest.name))
with NamedTemporaryFile(dir=root, mode="w", delete=False) as tmp:
    json.dump(rows, tmp, indent=2)
    tmp.write("\n")
os.replace(tmp.name, root / "selections.json")
print(f"Staged {len(rows)} reviewed board selections. Review the diff before deploying.")

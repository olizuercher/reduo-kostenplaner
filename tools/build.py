"""Baut aus src/ wieder eine einzige Seite: dist/index.html (plus lib/ und fonts/)."""
import sys, pathlib, shutil, hashlib
root = pathlib.Path(sys.argv[1]); src = root/"src"; dist = root/"dist"
dist.mkdir(exist_ok=True)
out = b"".join((src/n).read_bytes() for n in (src/"manifest.txt").read_text().split())
(dist/"index.html").write_bytes(out)
for d in ("lib","fonts"):
    shutil.copytree(root/"original"/d, dist/d, dirs_exist_ok=True)
print("dist/index.html", len(out), "Bytes", hashlib.sha256(out).hexdigest()[:16])

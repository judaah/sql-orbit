"""Regenerate the offline asset manifest before publishing SQL Orbit."""
from pathlib import Path
from hashlib import sha256
import json
import subprocess

root = Path(__file__).resolve().parent
worker = root / 'sw.js'
logic = worker.read_text().split("self.addEventListener(", 1)[1]
logic = "self.addEventListener(" + logic
paths = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode().split('\0')
files = sorted(p for p in paths if p and p not in ('sw.js', 'build-cache.py')
               and not p.startswith('.') and not p.endswith(('.txt', '.md')))
assets = json.dumps(files, indent=2)
digest = sha256((assets + logic).encode())
for path in files:
    digest.update(sha256((root / path).read_bytes()).digest())
worker.write_text(f"const version='sql-orbit-{digest.hexdigest()[:14]}'\nconst assets={assets}\n{logic}")

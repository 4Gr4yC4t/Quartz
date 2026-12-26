#!/usr/bin/env python3
"""Guard test: build.py must reproduce the original monolith byte-for-byte,
and every src module must be syntactically valid JavaScript."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
ORIG = ROOT / "skeleton.html"
MODULES = ["core.js", "wiring.js", "simulation.js", "verilog.js",
           "editor.js", "components.js", "codeeditor.js", "app.js"]


def test_modules_parse() -> None:
    for m in MODULES:
        r = subprocess.run(["node", "--check", str(SRC / m)],
                           capture_output=True, text=True)
        assert r.returncode == 0, f"{m} does not parse:\n{r.stderr}"


def test_build_reproduces_original() -> None:
    r = subprocess.run([sys.executable, str(ROOT / "build.py")],
                       capture_output=True, text=True)
    assert r.returncode == 0, f"build.py failed:\n{r.stdout}\n{r.stderr}"
    built = (ROOT / "dist" / "editor.html").read_bytes()
    assert built == ORIG.read_bytes(), "dist/editor.html differs from original"


def test_index_loads_all_modules_in_order() -> None:
    idx = (SRC / "index.html").read_text(encoding="utf-8")
    pos = -1
    for m in MODULES:
        tag = f'<script src="{m}"></script>'
        p = idx.find(tag)
        assert p != -1, f"index.html missing {tag}"
        assert p > pos, f"{m} loaded out of order in index.html"
        pos = p
    assert idx.count('<script src="codeeditor.js"></script>') == 1


if __name__ == "__main__":
    test_modules_parse()
    print("modules parse: OK")
    test_build_reproduces_original()
    print("build reproduces original: OK")
    test_index_loads_all_modules_in_order()
    print("index.html load order: OK")
    print("all tests passed")

#!/usr/bin/env python3
"""Pack the multi-file src/ tree into the single-file dist/editor.html.

Development: open src/index.html directly — it loads these modules as plain
scripts in the same order (no bundler, no install).

Distribution: python3 build.py -> dist/editor.html (self-contained: CSS and
JS inlined into the original document skeleton, verified byte-identical to
the monolith this project was split from).
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
# The original monolith doubles as the HTML skeleton (markup between the
# <style> and <script> blocks is not split into files).
ORIG = ROOT / "skeleton.html"

# Load order — must match the <script> order in src/index.html.
MODULES = ["core.js", "wiring.js", "simulation.js", "verilog.js",
          "editor.js", "components.js", "codeeditor.js", "app.js"]


def assemble() -> str:
    L = ORIG.read_text(encoding="utf-8").split("\n")
    assert len(L) == 3506, f"unexpected skeleton line count {len(L)}"

    head = "\n".join(L[:7]) + "\n"                       # doctype .. blank line before <style>
    css = (SRC / "styles.css").read_text(encoding="utf-8").rstrip("\n")
    mid = "\n".join(L[329:473]) + "\n"                   # </head> .. blank line before <script>
    js = "".join((SRC / m).read_text(encoding="utf-8") for m in MODULES)
    tail = "\n".join(L[3503:])                           # </script> </body> </html> (no trailing NL!)

    return head + "<style>\n" + css + "\n</style>\n" + mid + "<script>\n" + js + tail


def main() -> None:
    assembled = assemble()
    orig = ORIG.read_text(encoding="utf-8")
    if assembled != orig:
        for i, (a, b) in enumerate(zip(assembled.split("\n"), orig.split("\n")), 1):
            if a != b:
                raise SystemExit(f"build failed: line {i} differs\n  new : {a!r}\n  orig: {b!r}")
        raise SystemExit("build failed: length differs "
                         f"({len(assembled)} vs {len(orig)} bytes)")

    DIST.mkdir(parents=True, exist_ok=True)
    out = DIST / "editor.html"
    out.write_text(assembled, encoding="utf-8")
    print(f"wrote {out} ({len(assembled)} bytes) — byte-identical to original monolith")


if __name__ == "__main__":
    main()

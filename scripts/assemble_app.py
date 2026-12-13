#!/usr/bin/env python3
"""Build the RadioFoundry site from an upstream checkout and copy the parts the desktop app needs into ./app.

usage: python3 scripts/assemble_app.py UPSTREAM_DIR [--skip-build]

UPSTREAM_DIR is a checkout of https://github.com/RadioFoundry/RadioFoundry. Needs markdown-it-py and resvg_py
(pip install -r UPSTREAM_DIR/site/requirements.txt). The upstream files are copied, never edited; the desktop look comes
from shell/ (see server.js).
"""
import shutil
import subprocess
import sys
from pathlib import Path

KEEP = ["index.html", "codeplug", "flash", "radios", "data", "static"]  # the pages the app uses, and what they load

def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    if len(args) != 1:
        print(__doc__)
        return 2
    up = Path(args[0]).resolve()
    here = Path(__file__).resolve().parent.parent
    if not (up / "site" / "build.py").is_file():
        print(f"error: {up} does not look like a RadioFoundry checkout (no site/build.py)")
        return 1
    if "--skip-build" not in sys.argv:
        subprocess.run([sys.executable, "site/build.py"], cwd=up, check=True)
    built = up / "build" / "site"
    if not built.is_dir():
        print(f"error: {built} missing; the site build did not produce it")
        return 1
    app = here / "app"
    if app.exists():
        shutil.rmtree(app)
    app.mkdir()
    for name in KEEP:
        src = built / name
        if not src.exists():
            print(f"error: upstream build has no '{name}'; upstream changed its layout, update KEEP in this script")
            return 1
        if src.is_dir():
            shutil.copytree(src, app / name)
        else:
            shutil.copy2(src, app / name)
    # upstream's license text travels with its files (MIT, plus the vendored libraries' licenses)
    lic = app / "licenses"
    lic.mkdir()
    shutil.copy2(up / "LICENSE", lic / "RadioFoundry-LICENSE.txt")
    if (up / "LICENSES").is_dir():
        shutil.copytree(up / "LICENSES", lic / "third-party")
    (lic / "SOURCE.txt").write_text(
        "RadioFoundry site files in this app were built from https://github.com/RadioFoundry/RadioFoundry\n"
        f"at commit {git_head(up)}.\n")
    size = sum(f.stat().st_size for f in app.rglob("*") if f.is_file())
    print(f"app/ ready: {size / 1e6:.1f} MB from {up}")
    return 0

def git_head(path: Path) -> str:
    try:
        return subprocess.run(["git", "rev-parse", "HEAD"], cwd=path, capture_output=True, text=True, check=True).stdout.strip()
    except Exception:
        return "unknown"

if __name__ == "__main__":
    sys.exit(main())

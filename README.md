# RadioFoundry Desktop (unofficial)

A small Electron wrapper that turns the [RadioFoundry](https://github.com/RadioFoundry/RadioFoundry) web **Installer**
and **Codeplug Editor** into a desktop app for Windows, Linux and macOS: no website header or footer, just two buttons.

This repo holds none of RadioFoundry's files. A GitHub Action checks out upstream, builds its site, copies the pages
the app needs, and packages the exe. Not affiliated with the RadioFoundry project.

## What is in here

| Path | What |
|---|---|
| `.github/workflows/build.yml` | the build: `site` job (Linux) builds upstream's site, `package` job (Windows) makes the exe |
| `UPSTREAM_REF` | the upstream branch, tag or commit to build (default `main`; pin a tag or commit for reproducible builds) |
| `scripts/decide_release.sh` | compares upstream's short hash with this repo's releases to decide whether to build and release |
| `scripts/package_mac.sh` | ad-hoc signs and zips the macOS `.app` bundles |
| `scripts/assemble_app.py` | builds the upstream site and copies the needed folders into `app/` (never edits them) |
| `scripts/check.js` | sanity check of `app/`: pages load, assets exist, the shell was injected |
| `shell/` | the stripped-down look: CSS that hides the site chrome, and the two-button bar |
| `server.js` | serves `app/` on `127.0.0.1` (the editor needs `http://localhost` for ES modules and Web Serial) and injects `shell/` into each page |
| `main.js` | the window, the serial/USB device picker, and opening outside links in your browser |

## Building with GitHub Actions

Push this repo to GitHub and it runs by itself:

- **Every 6 hours** it looks at upstream's latest commit. The release **version is that commit's 7-character hash**
  (for example `a1b2c3d`). If this repo already has a release with that tag, nothing is built. If not, upstream has
  changed, so it builds the app for every platform and publishes a new release with the files attached.
- **Releases are only made for upstream changes.** A push or pull request here builds the exe as a downloadable
  artifact (so you can check your changes) but does not publish a release.
- **Run workflow by hand** (Actions, Build desktop app, Run workflow) to build now. Give an upstream branch, tag or
  commit if you want something other than `UPSTREAM_REF`. Tick **force** to publish a release even though that upstream
  commit already has one, for example after you changed the wrapper; that release is tagged `a1b2c3d-rN`.

**Each platform builds in its own job, and one failing does not stop the others.** The release is published with
whatever built, and its notes list the platforms that failed (with a link to the run). Only if every platform fails is
nothing released, and the run goes red.

| Platform | File in the release |
|---|---|
| Windows (x64) | `RadioFoundry-Desktop-<hash>-portable.exe` |
| Linux (x64) | `RadioFoundry-Desktop-<hash>-linux-x64.AppImage` |
| macOS (Apple Silicon, Intel) | `RadioFoundry-Desktop-<hash>-mac-arm64.zip`, `...-mac-x64.zip` |

`UPSTREAM_REF` (default `main`) is what the scheduled runs follow. Set it to a tag or commit to freeze the upstream
version; the schedule then finds nothing new.

GitHub switches off scheduled workflows on a repo with no activity for 60 days. If the schedule stops, re-enable it on
the Actions tab.

## Building locally

```
git clone https://github.com/RadioFoundry/RadioFoundry ../RadioFoundry
pip install -r ../RadioFoundry/site/requirements.txt
npm ci
npm run assemble -- ../RadioFoundry     # builds upstream's site into app/
npm run check
npm start                               # run the app
npm run dist                            # Windows exe. Other platforms: npx electron-builder --linux AppImage, or --mac dir
```

## If upstream changes

- **A folder is missing:** `assemble_app.py` stops and names it; update `KEEP` in the script.
- **The header or footer comes back:** `check.js` warns when `site-header`, `site-footer` or `page-head` disappear from
  the pages; update the selectors in `shell/app-shell.css`.
- **A page fails to load:** `check.js` fails the build and names the missing file.

## Notes

- Nothing is code-signed, so each OS warns on first run:
  - **Windows:** SmartScreen shows a warning. Choose More info, then Run anyway. The portable exe also unpacks itself
    on every start, so it takes a few seconds to open.
  - **macOS:** the app is ad-hoc signed (needed for Apple Silicon) but not notarized. After unzipping, run
    `xattr -dr com.apple.quarantine "RadioFoundry Desktop.app"`, or open it once from System Settings, Privacy &
    Security, Open Anyway.
  - **Linux:** `chmod +x` the AppImage and run it. It needs FUSE 2 (`libfuse2`), or run it with
    `--appimage-extract-and-run`. On Ubuntu 23.10 and newer, if it stops with a sandbox error, add `--no-sandbox`.
    To reach a radio's serial port your user usually has to be in the `dialout` group (`uucp` on Arch); USB flashing
    may need a udev rule for the radio.
- The Linux and macOS builds are only checked by CI on GitHub's runners; I have not run them on real machines.
- Licenses: this wrapper is MIT (see `LICENSE`; put your name in it). The bundled RadioFoundry files are MIT too, and
  their license texts, with those of the libraries they vendor, are copied into `app/licenses/` in every build.
- Flashing firmware can brick a radio if it goes wrong, and the installer page says so. Use it at your own risk.

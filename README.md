# RadioFoundry Desktop (unofficial)

A small Electron wrapper that turns the [RadioFoundry](https://github.com/RadioFoundry/RadioFoundry) web **Installer**
and **Codeplug Editor** into a single portable Windows `.exe`: no website header or footer, just two buttons.

This repo holds none of RadioFoundry's files. A GitHub Action checks out upstream, builds its site, copies the pages
the app needs, and packages the exe. Not affiliated with the RadioFoundry project.

## What is in here

| Path | What |
|---|---|
| `.github/workflows/build.yml` | the build: `site` job (Linux) builds upstream's site, `package` job (Windows) makes the exe |
| `UPSTREAM_REF` | the upstream branch, tag or commit to build (default `main`; pin a tag or commit for reproducible builds) |
| `scripts/assemble_app.py` | builds the upstream site and copies the needed folders into `app/` (never edits them) |
| `scripts/check.js` | sanity check of `app/`: pages load, assets exist, the shell was injected |
| `shell/` | the stripped-down look: CSS that hides the site chrome, and the two-button bar |
| `server.js` | serves `app/` on `127.0.0.1` (the editor needs `http://localhost` for ES modules and Web Serial) and injects `shell/` into each page |
| `main.js` | the window, the serial/USB device picker, and opening outside links in your browser |

## Building with GitHub Actions

1. Push this repo to GitHub.
2. **Actions, Build desktop app, Run workflow.** Optionally give an upstream branch, tag or commit.
3. Download the `RadioFoundry-Desktop-portable` artifact from the run.

Push a tag such as `v1.0.0` to also attach the exe to a GitHub Release (the tag sets the app version). A pull request or
push to `main` builds too. A weekly run rebuilds against upstream, so the check fails when upstream changes
something this wrapper depends on; delete the `schedule` block to turn that off.

To change which RadioFoundry version is built, edit `UPSTREAM_REF`, or give a ref when you run the workflow by hand.

## Building locally

```
git clone https://github.com/RadioFoundry/RadioFoundry ../RadioFoundry
pip install -r ../RadioFoundry/site/requirements.txt
npm ci
npm run assemble -- ../RadioFoundry     # builds upstream's site into app/
npm run check
npm start                               # run the app
npm run dist                            # on Windows: dist/RadioFoundry-Desktop-<version>-portable.exe
```

## If upstream changes

- **A folder is missing:** `assemble_app.py` stops and names it; update `KEEP` in the script.
- **The header or footer comes back:** `check.js` warns when `site-header`, `site-footer` or `page-head` disappear from
  the pages; update the selectors in `shell/app-shell.css`.
- **A page fails to load:** `check.js` fails the build and names the missing file.

## Notes

- The exe is unsigned, so Windows SmartScreen warns on first run (More info, then Run anyway).
- The portable exe unpacks itself on every start, so it takes a few seconds to open.
- Licenses: this wrapper is MIT (see `LICENSE`; put your name in it). The bundled RadioFoundry files are MIT too, and
  their license texts, with those of the libraries they vendor, are copied into `app/licenses/` in every build.
- Flashing firmware can brick a radio if it goes wrong, and the installer page says so. Use it at your own risk.

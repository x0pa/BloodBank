<div align="center">
  <img src="bloodbank.png" width="88" height="88" alt="Blood Room icon" />
  <h1>Blood Room</h1>
  <p>A native digital asset manager built in <a href="https://github.com/anomalyco/blood">Blood</a>, with a WebAssembly browser preview.</p>

  <p>
    <a href="https://github.com/x0pa/BloodRoom/actions"><img src="https://img.shields.io/github/actions/workflow/status/x0pa/BloodRoom/preview.yml?branch=main&label=build&style=flat-square" alt="Build Status" /></a>
    <a href="https://github.com/x0pa/BloodRoom/releases"><img src="https://img.shields.io/github/v/release/x0pa/BloodRoom?style=flat-square" alt="Release" /></a>
    <a href="https://github.com/anomalyco/blood/releases/tag/v0.0.25"><img src="https://img.shields.io/badge/Blood-v0.0.25-d52840?style=flat-square" alt="Blood v0.0.25" /></a>
    <img src="https://img.shields.io/badge/platform-Linux%20%7C%20macOS%20%7C%20Windows%20(exp.)%20%7C%20WASM-252528?style=flat-square" alt="Platforms" />
    <img src="https://img.shields.io/badge/storage-SQLite%20%2B%20XMP-3c3c40?style=flat-square" alt="Storage" />
  </p>

  <p>
    <a href="https://x0pa.github.io/BloodRoom/">Website</a> ·
    <a href="https://x0pa.github.io/BloodRoom/webapp/index.html">Try in browser</a> ·
    <a href="https://github.com/x0pa/BloodRoom/releases">Releases</a> ·
    <a href="https://github.com/x0pa/BloodRoom/actions">Builds</a> ·
    <a href="#build-from-source">Build from source</a> ·
    <a href="#project-layout">Project layout</a>
  </p>
</div>

---

Browse folders, compare images side by side, rate and color-label assets, organize smart collections, edit XMP metadata, generate printable A4 PDF contact sheets, and export resized copies. The desktop catalog lives locally in SQLite on your computer. The browser web app uses 16 bundled sample photos and stores ratings, labels, and favorites in local browser storage.

## Features

- **Native desktop app (`native/app/`)** — GPU-accelerated UI built with Blood's `pkg/ui`, `pkg/image`, `pkg/xml`, and `pkg/bsqlite`.
- **Smart collections & stacks** — Combine rules across name, tags, rating, kind, color, date, dimensions, size, and metadata fields.
- **Side-by-side review & full-screen preview** — Filmstrip navigation, zoom, slideshow mode, keyboard shortcuts (`F1` / `Cmd+/`), and Shift-arrow selection.
- **XMP metadata & safe batch operations** — Import/write XMP sidecars, rename/copy/move/export with `.CreateNew` overwrite protection, and generate 3×4 A4 PDF contact sheets.
- **Browser web app (`webapp/`)** — Blood logic compiled to `wasm32-unknown-unknown` (`browser/`) powering interactive filtering, rating, labeling, and favorites in the browser.
- **Marketing website (`web/`)** — Static landing page plus a Blood HTTP server (`web/server/`) that serves both `web/` and `webapp/` locally.

## Project layout

| Path | Description |
|---|---|
| `native/app/` | Native Blood Room desktop application and unit/UI tests |
| `build/` | Blood build driver (`blood run`) that stages and compiles the native app |
| `browser/` | Blood core compiled to WebAssembly (`bank.wasm`) for the web app |
| `webapp/` | Interactive browser web app (`index.html`, `host.js`, `demo.css`, `bank.wasm`, samples) |
| `web/` | Blood Room website (`index.html`, `style.css`, `app.js`, `assets/`, `server/`) |
| `samples/` | Bundled Studio Samples photography set |
| `packaging/` | macOS app bundle metadata (`Info.plist`) |

## Run a preview

- **Linux x86-64** — download `BloodRoom-linux-x86_64.tar.gz` from [Releases](https://github.com/x0pa/BloodRoom/releases), extract, and run `BloodBank/native/bloodbank-native`. Keep `lib`, `samples`, and `native` together. Requires a Vulkan driver, Wayland or X11, XKB, XCB/RandR, FreeType, HarfBuzz, Fontconfig, Zenity, and GIO.
- **macOS 15+ on Apple Silicon** — download `BloodRoom-macos-arm64.zip` from [Releases](https://github.com/x0pa/BloodRoom/releases), unzip, and open **Blood Room**. The preview uses an ad hoc signature; public distribution requires Developer ID signing and notarization.
- **Windows x86-64 (experimental)** — wired up in CI via Blood v0.0.25's Windows toolchain; not yet published in Releases until the `pkg/ui` Windows build passes.
- **Web app (`webapp/`)** — try it live at [x0pa.github.io/BloodRoom/webapp/](https://x0pa.github.io/BloodRoom/webapp/index.html) or download `BloodRoom-web.zip` and serve it over HTTP. No desktop library is uploaded.

## Build from source

Use [Blood v0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25). Clone the same tag of the Blood source as a sibling directory named `blood` or set `BLOOD_SOURCE`.

- **Linux:** Clang 19+, UI development libraries, Vulkan, and `wgpu-native` v29.0.1.1 under `~/.local/wgpu-native` (or set `WGPU_NATIVE`).
- **macOS:** Xcode command line tools 16.3 or newer.

### Native desktop app

```sh
blood run                  # build and launch the native app
blood run -- --build-only  # compile without opening a window
```

The driver stages the native workspace in `${XDG_CACHE_HOME:-~/.cache}/bloodbank/v0.0.25`. Run `blood check app` and `blood test app` from that directory.

### Browser web app & website

Install `wasm-ld` and run from the repository root:

```sh
cd browser
blood test
blood build bankdemo --cdylib --target wasm32-unknown-unknown -o ../webapp/bank.wasm
cd ..
cp -R samples webapp/
cd web/server
blood run
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/) for the website or [http://127.0.0.1:8080/webapp/index.html](http://127.0.0.1:8080/webapp/index.html) for the web app. The server binds to loopback by default.

## Releases

The [preview workflow](.github/workflows/preview.yml) builds and tests both desktop targets and the web/WASM bundle on pushes to `main` or manual dispatch. Download the artifacts from the successful run, verify them, and attach the three archives to a draft GitHub release. Build products in `releases/` and generated browser assets stay out of Git.

# Blood Bank

A native digital asset manager written in Blood. Browse folders, compare images,
rate and label assets, organize collections and export copies. The desktop catalog
lives on your computer. The browser preview uses 16 bundled photos and stores
ratings, labels and favorites in local browser storage.

[Preview releases](https://github.com/x0pa/BloodBank/releases) · [Builds](https://github.com/x0pa/BloodBank/actions)

## Run a preview

- **Linux x86-64** — extract the archive and run `BloodBank/native/bloodbank-native`.
  Keep the `lib`, `samples` and `native` folders together. The archive includes
  wgpu-native. The system needs a Vulkan driver, Wayland or X11, XKB, XCB/RandR,
  FreeType, HarfBuzz, Fontconfig, Zenity and GIO.
- **macOS 15+ on Apple Silicon** — unzip the app and open Blood Bank. The test
  build uses an ad hoc signature. Public distribution requires Developer ID signing
  and notarization.
- **Browser** — extract the web archive and serve its `web/` directory over HTTP.
  Select **Try in browser**. The browser host loads the Blood WebAssembly module
  and displays the sample photos. No desktop library is uploaded.

## Build from source

Use [Blood v0.0.25](https://github.com/anomalyco/blood/releases/tag/v0.0.25).
Clone the same tag of the Blood source as a sibling directory named `blood` or
set `BLOOD_SOURCE`. On Linux install Clang 19+, the UI development libraries,
Vulkan and wgpu-native v29.0.1.1 under `~/.local/wgpu-native` or set `WGPU_NATIVE`.
On macOS use Xcode command line tools 16.3 or newer.

Run `blood run` in this directory to build and launch the native app, or
`blood run -- --build-only` to compile without opening a window. The driver stages
the native package in `${XDG_CACHE_HOME:-~/.cache}/bloodbank/v0.0.25`.
Run `blood check app` and `blood test app` from that directory.

To build the browser preview, install `wasm-ld` and run these commands from the repository root.

```sh
cd browser
blood test
blood build bankdemo --cdylib --target wasm32-unknown-unknown -o ../web/demo/bank.wasm
cd ..
cp -R samples web/demo/
cd web/server
blood run
```

Open [the local site](http://127.0.0.1:8080/). The server binds to loopback by default.

## Releases

The [preview workflow](.github/workflows/preview.yml) builds and tests both desktop
targets and the browser demo on pushes to main or manual dispatch. Download the
artifacts from the successful run, verify them and attach the three archives to
a draft GitHub release. Use the corresponding commit as the release target.
Build products in `releases/` and generated browser assets stay out of Git.

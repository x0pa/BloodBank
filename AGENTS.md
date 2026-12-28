# Blood Room

The desktop application and build driver are written in Blood. Use Blood 0.0.25.

Run `blood run` in this directory to build and launch. The driver stages the native workspace from `native/app` and the official Blood packages in `~/.cache/bloodbank/v0.0.25`. It reads the adjacent `blood` checkout for first-time setup. Set `BLOOD_SOURCE` to use a different checkout. Linux needs the Blood UI dependencies and wgpu-native v29 under `~/.local/wgpu-native` or `WGPU_NATIVE`. macOS uses the system developer tools.

Run `blood check app` and `blood test app` in the staged workspace after syncing changes. The native executable lives in `native/bloodbank-native`. The desktop launcher runs that binary directly.

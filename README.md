# Head Frame 1.0.3 — recovered build files

This repository contains files recovered from the packaged Electron installer `Head-Frame-Setup-1.0.3.exe` by extracting its NSIS and ASAR archives. This is a recovery of the distributed build, not the original editable project: the renderer is bundled production JavaScript, and original component sources, build configuration, and source maps were not included in the installer.

## Recovered files

- `main.cjs` and `preload.cjs`: Electron process code
- `dist/index.html` and `dist/assets/`: packaged renderer and styles
- `dist/wasm/*.js`: packaged vision helper scripts
- `package.json` and `THIRD_PARTY_NOTICES.txt`: packaged metadata and notices

The installer also contains Electron/Chromium runtime files, a face detection model, WebAssembly binaries, and native virtual camera executables and DLLs. Those binary runtime assets are not included here. This repository alone does not reproduce a runnable installer.

No credentials or machine-specific user paths were found in the recovered text files during review.

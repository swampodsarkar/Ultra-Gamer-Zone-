# DOSBox Web (Emscripten / WebAssembly port)

This folder turns the DOSBox 0.74-2 source tree (one level up, in `../src`)
into a **browser-runnable DOS emulator** using Emscripten. The original
`src/dosbox.cpp` is already wired for the web: it contains `JSDOS` /
`EMSCRIPTEN` code paths and includes `jsdos-support.h` / `protocol.h` (minimal
stubs are provided here so it compiles standalone).

## What you get
- `dosbox.html` + `dosbox.js` + `dosbox.wasm` — a full DOSBox running in the browser.
- A simple UI (`webroot/index.html`) with a canvas, file-drop to mount at `C:`,
  and buttons to boot / run a game.

## Prerequisites
- [Emscripten SDK](https://emscripten.org/docs/get_started/downloads.html)
  (tested with recent `emcc`). Activate it before building.

## Build (Windows)
```
web\build.bat
```
## Build (Linux / macOS)
```
bash web/build.sh
```

## Run
Emscripten output must be served over HTTP (not opened via file://):
```
cd web/build
python3 -m http.server 8080
# open http://localhost:8080/dosbox.html
```
Open the page, drop a game folder onto the window (it lands at `C:`),
then click **Run** and type e.g. `C:\GAME.EXE`, or click **Boot C:**.

## How it works
- `CMakeLists.txt` compiles every `../src/**.cpp` (platform-specific files
  excluded) and links against Emscripten's built-in SDL 1.2 port.
- `config.h.in` supplies the `HAVE_*` macros normally produced by `configure`.
- `jsdos-support.h` / `protocol.h` are no-op stubs for the JsDOS API the
  codebase references; replace them if you integrate the real JsDOS runtime.

## Files
- `CMakeLists.txt`      – build definition
- `sources.cmake.inc`   – generated list of source files
- `config.h.in`         – config header template
- `jsdos-support.h`     – JsDOS support stub
- `protocol.h`          – JsDOS protocol stub
- `dosbox.conf`         – emulator config (preloaded into the FS)
- `webroot/index.html`  – browser UI
- `build.bat` / `build.sh` – build helpers

#!/usr/bin/env bash
# Build DOSBox for the web (Emscripten / WebAssembly).
# 1) Install Emscripten SDK: https://emscripten.org/docs/get_started/downloads.html
# 2) Activate it:  source emsdk_env.sh
# 3) Run:  bash web/build.sh
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
cd "$ROOT"
command -v emcmake >/dev/null 2>&1 || { echo "ERROR: emcmake not found. Activate Emscripten first."; exit 1; }
mkdir -p build
emcmake cmake -B build -S "$ROOT"
cmake --build build -j"$(nproc 2>/dev/null || echo 4)"
echo
echo "BUILD OK. Output: web/build/dosbox.html"
echo "Serve it, e.g.:  python3 -m http.server 8080  ->  http://localhost:8080/build/dosbox.html"

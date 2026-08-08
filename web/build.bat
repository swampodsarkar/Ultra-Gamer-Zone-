@echo off
rem Build DOSBox for the web (Emscripten / WebAssembly).
rem Assumes Emscripten is installed at D:\emsdk (adjust EMSDK_PATH if different).
setlocal
set EMSDK_PATH=D:\emsdk

if not exist "%EMSDK_PATH%\emsdk_env.bat" (
  echo ERROR: Emscripten not found at %EMSDK_PATH%. Edit EMSDK_PATH in this file.
  exit /b 1
)

set ROOT=%~dp0
cd /d %ROOT%

rem Activate the Emscripten environment for this session.
call "%EMSDK_PATH%\emsdk_env.bat"

if not exist build mkdir build
emcmake cmake -B build -S %ROOT%
if errorlevel 1 exit /b 1
cmake --build build -- -j
if errorlevel 1 exit /b 1
echo.
echo BUILD OK. Output: web\build\dosbox.html
echo Serve it, e.g.:  python -m http.server 8080  then open http://localhost:8080/build/dosbox.html
endlocal

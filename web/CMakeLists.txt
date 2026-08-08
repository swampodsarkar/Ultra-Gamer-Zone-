cmake_minimum_required(VERSION 3.10)
project(dosbox-web CXX C)

# This build targets Emscripten (emcc). Run cmake with:
#   emcmake cmake -B build -S web
# then:
#   cmake --build build

set(CMAKE_CXX_STANDARD 11)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

include(${CMAKE_CURRENT_SOURCE_DIR}/sources.cmake.inc)

# The real source tree lives one level up, under ../src
set(SRC_ROOT ${CMAKE_CURRENT_SOURCE_DIR}/../src)
set(DOSBOX_SRCS_ABS "")
foreach(f ${DOSBOX_SOURCES})
  # f looks like "src/foo.cpp"
  string(REGEX REPLACE "^src/" "" rel "${f}")
  list(APPEND DOSBOX_SRCS_ABS ${SRC_ROOT}/${rel})
endforeach()

add_executable(dosbox ${DOSBOX_SRCS_ABS}
  ${CMAKE_CURRENT_SOURCE_DIR}/sdl_missing.c
  ${CMAKE_CURRENT_SOURCE_DIR}/cpu_metrics.cpp
)

target_include_directories(dosbox PRIVATE
  ${SRC_ROOT}
  ${CMAKE_CURRENT_SOURCE_DIR}      # for jsdos-support.h / protocol.h
  ${SRC_ROOT}/../include
)

target_compile_definitions(dosbox PRIVATE
  JSDOS
  EMSCRIPTEN
  HAVE_CONFIG_H
  C_SDLGFX
)

# Provide a generated config.h (mirrors a minimal autotools config for WASM)
configure_file(${CMAKE_CURRENT_SOURCE_DIR}/config.h.in ${CMAKE_CURRENT_BINARY_DIR}/config.h @ONLY)
target_include_directories(dosbox PRIVATE ${CMAKE_CURRENT_BINARY_DIR})

target_compile_options(dosbox PRIVATE
  -fno-strict-aliasing
  -fvisibility=default
  -Wno-deprecated-declarations
  -Wno-address-of-packed-member
  -Wno-unknown-pragmas
)

# Emscripten link options: SDL1.2 port, growing memory, file system, canvas.
target_link_options(dosbox PRIVATE
  "SHELL:-s WASM=1"
  "SHELL:-s ALLOW_MEMORY_GROWTH=1"
  "SHELL:-s INITIAL_MEMORY=256MB"
  "SHELL:-s MAXIMUM_MEMORY=512MB"
  "SHELL:-s USE_SDL=1"
  "SHELL:-s USE_PTHREADS=0"
  "SHELL:-s PROXY_TO_PTHREAD=0"
  "SHELL:-s NO_EXIT_RUNTIME=1"
  "SHELL:-s EXPORTED_RUNTIME_METHODS=['FS','callMain','ccall','cwrap']"
  "SHELL:-s MODULARIZE=1"
  "SHELL:-s EXPORT_NAME=DosboxModule"
  "SHELL:-s ENVIRONMENT=web,worker"
  "--preload-file ${CMAKE_CURRENT_SOURCE_DIR}/dosbox.conf@/dosbox.conf"
)

# Copy the browser UI next to the generated dosbox.js / dosbox.wasm so it
# can be served directly.
add_custom_command(TARGET dosbox POST_BUILD
  COMMAND ${CMAKE_COMMAND} -E copy
    ${CMAKE_CURRENT_SOURCE_DIR}/os/index.html
    ${CMAKE_CURRENT_BINARY_DIR}/dosbox.html
  COMMAND ${CMAKE_COMMAND} -E copy
    ${CMAKE_CURRENT_SOURCE_DIR}/os/index.html
    ${CMAKE_CURRENT_BINARY_DIR}/index.html
  COMMAND ${CMAKE_COMMAND} -E copy_directory
    ${CMAKE_CURRENT_SOURCE_DIR}/os
    ${CMAKE_CURRENT_BINARY_DIR}/os
)

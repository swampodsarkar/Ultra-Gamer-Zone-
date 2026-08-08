#ifndef JSDOS_SUPPORT_H
#define JSDOS_SUPPORT_H

/*
 * Minimal stub of the JsDOS support API referenced by the DOSBox source tree
 * when compiled with the JSDOS macro. The real JsDOS runtime provides these
 * symbols; here we give no-op / trivial implementations so the emulator
 * builds and runs standalone under Emscripten.
 */

#include <string>
#include <cstddef>

namespace jsdos {

// Asyncify lock/unlock live in jsdos-asyncify.h (used unconditionally).
inline void increaseticks() {}

// Exit-request helpers.
inline bool isExitRequested() { return false; }
inline void requestExit() {}

// Text output (used by dos_files.cpp).
inline void cout(const char *, std::size_t) {}
inline void cerr(const char *, std::size_t) {}

// Capture / screenshot hooks (no-ops in standalone build).
inline void screenshot(const std::string &) {}
inline void captureAudio(const std::string &, const void *, int) {}

} // namespace jsdos

#endif // JSDOS_SUPPORT_H

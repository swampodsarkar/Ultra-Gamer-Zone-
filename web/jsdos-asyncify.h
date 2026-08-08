#ifndef JSDOS_ASYNCIFY_H
#define JSDOS_ASYNCIFY_H

/*
 * Minimal stub of the JsDOS asyncify header. In the real JsDOS build this
 * drives the Asyncify cooperative scheduling. In a standalone Emscripten
 * build we provide trivial no-op implementations plus the timer helpers the
 * JSDOS code paths reference.
 */

#include <cstddef>
#include <cstdint>

namespace jsdos {

inline void asyncifyLock() {}
inline void asyncifyUnlock() {}

// Asyncify cooperative sleep helpers (no-ops in standalone build).
inline void asyncify_sleep(double /*ms*/, bool /*toMainThread*/ = false) {}
inline void client_tick() {}

// Timer helpers used under #ifdef JSDOS in timer.h / dosbox.cpp.
inline double GetMsPassedFromStart() { return 0.0; }
inline unsigned int GetTicks() { return 0; }

} // namespace jsdos

// timer.h (JSDOS branch) expects these as free functions.
inline double GetMsPassedFromStart() { return jsdos::GetMsPassedFromStart(); }
typedef unsigned int mstime;
inline mstime GetTicks() { return jsdos::GetTicks(); }

// dosbox.cpp calls these without the jsdos:: prefix.
inline void asyncify_sleep(double ms, bool toMainThread = false) { jsdos::asyncify_sleep(ms, toMainThread); }
inline void client_tick() { jsdos::client_tick(); }
inline void asyncifyLock() { jsdos::asyncifyLock(); }
inline void asyncifyUnlock() { jsdos::asyncifyUnlock(); }

#endif // JSDOS_ASYNCIFY_H

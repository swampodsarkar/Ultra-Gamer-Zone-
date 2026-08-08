#ifndef JSDOS_PROTOCOL_H
#define JSDOS_PROTOCOL_H

/*
 * Minimal stub of the JsDOS protocol header. Provided so the JSDOS code
 * paths in dosbox.cpp compile in a standalone Emscripten build.
 */

#include <cstdint>

namespace jsdos {
namespace protocol {

constexpr int PROTOCOL_VERSION = 1;

} // namespace protocol
} // namespace jsdos

#endif // JSDOS_PROTOCOL_H

#ifndef JSDOS_SDL_STUB_H
#define JSDOS_SDL_STUB_H

/*
 * Minimal stub standing in for JsDOS's sdl_stub.h. We simply forward to
 * Emscripten's SDL 1.2 port and provide the few SDL symbols the CDROM code
 * references when built with JSDOS (those live inside #if !JSDOS blocks, but
 * cdrom.h still parses the declarations, so we define them unconditionally).
 */

#include "SDL/SDL.h"

#if !defined(SDL_CD)
/* SDL 1.2 CD-ROM structure placeholder (unused in the web build). */
typedef struct SDL_CD {
  int id;
  int numtracks;
  int cur_track;
  /* ... other fields omitted; only referenced inside disabled blocks */
} SDL_CD;
#endif

#endif // JSDOS_SDL_STUB_H

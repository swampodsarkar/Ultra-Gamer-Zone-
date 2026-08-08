/*
 * Stub implementations for a few SDL 1.2 symbols that the Emscripten SDL
 * port does not provide but DOSBox references (YUV overlay support and
 * SDL_WaitEvent). These are no-ops / thin wrappers so the emulator links and
 * the overlay video path simply does nothing on the web target.
 */

#include "SDL/SDL.h"
#include "emscripten.h"

#ifndef SDL_YV12_OVERLAY
typedef struct SDL_Overlay {
    Uint32 format;
    int w, h;
    int planes;
    Uint16 *pitches;
    Uint8 **pixels;
    struct private_yuv *hwfuncs;
    struct private_yuv *hw_data;
    Uint32 hw_overlay : 1;
    Uint32 UnusedBits : 31;
} SDL_Overlay;
#endif

#ifdef __cplusplus
extern "C" {
#endif

SDL_Overlay* SDL_CreateYUVOverlay(int w, int h, Uint32 format, SDL_Surface* display) {
    (void)w; (void)h; (void)format; (void)display;
    return NULL;
}
void SDL_FreeYUVOverlay(SDL_Overlay* overlay) { (void)overlay; }
int SDL_LockYUVOverlay(SDL_Overlay* overlay) { (void)overlay; return -1; }
void SDL_UnlockYUVOverlay(SDL_Overlay* overlay) { (void)overlay; }
int SDL_DisplayYUVOverlay(SDL_Overlay* overlay, SDL_Rect* dst) { (void)overlay; (void)dst; return 0; }

/* Emscripten SDL has SDL_PollEvent but not SDL_WaitEvent; poll instead. */
int SDL_WaitEvent(SDL_Event* event) {
    if (SDL_PollEvent(event)) return 1;
    /* Yield to the browser briefly so we don't busy-spin forever. */
    emscripten_sleep(10);
    return SDL_PollEvent(event);
}

#ifdef __cplusplus
}
#endif

#ifndef JSDOS_LOG_H
#define JSDOS_LOG_H

/*
 * Minimal stub of the JsDOS logging header (include/logging.h includes this).
 * The real JsDOS runtime routes LOG/TODO/... macros to its logger. Here we
 * mimic the call shape used by the source:  LOG(sev, type)("fmt", ...)
 */

#include <stdio.h>
#include <cstdarg>

enum LOG_TYPES {
  LOG_ALL,
  LOG_VGA, LOG_VGAGFX, LOG_VGAMISC, LOG_INT10,
  LOG_SB, LOG_DMACONTROL, LOG_FPU, LOG_CPU, LOG_PAGING,
  LOG_FCB, LOG_FILES, LOG_IOCTL, LOG_EXEC, LOG_DOSMISC,
  LOG_PIT, LOG_KEYBOARD, LOG_PIC, LOG_MOUSE, LOG_BIOS,
  LOG_GUI, LOG_MISC, LOG_IO, LOG_DMA, LOG_NET, LOG_SLIRP,
  LOG_IPX, LOG_ETHERNET, LOG_MODEM, LOG_HARDWARE, LOG_PCI,
  LOG_SERIAL, LOG_CDROM, LOG_SOUND, LOG_MAX
};

enum LOG_SEVERITIES { LOG_NORMAL, LOG_WARN, LOG_ERROR };

// Functor that swallows the ("fmt", ...) call after LOG(sev, type).
struct JsDosLogger {
  void operator()(const char *format, ...) const {
    va_list ap;
    va_start(ap, format);
    vfprintf(stderr, format, ap);
    va_end(ap);
    fputc('\n', stderr);
  }
};

#define LOG(X, Y) JsDosLogger()
#define LOG_MSG(...) \
  do { fprintf(stderr, __VA_ARGS__); fprintf(stderr, "\n"); } while (0)
#define LOG_TODO(...) \
  do { fprintf(stderr, "[TODO] "); fprintf(stderr, __VA_ARGS__); fprintf(stderr, "\n"); } while (0)
#define LOG_ERR(...) \
  do { fprintf(stderr, "[ERR] "); fprintf(stderr, __VA_ARGS__); fprintf(stderr, "\n"); } while (0)

#endif // JSDOS_LOG_H

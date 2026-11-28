// A small platform boundary shared by the Windows, macOS and Web targets.
// Keep this translation unit portable: the Web target compiles it with Emscripten.
#include "../include/yournamespace/example/example.h"

#include <string>

#if defined(__APPLE__)
#include <sys/utsname.h>
#endif

namespace yournamespace::example {

std::string osName() {
#if defined(__EMSCRIPTEN__)
  return "Web";
#elif defined(_WIN32)
  return "Windows";
#elif defined(__APPLE__)
  struct utsname info {};
  if (uname(&info) == 0) return std::string("macOS ") + info.release;
  return "macOS";
#else
  return "Unknown";
#endif
}

}  // namespace yournamespace::example

// A small platform boundary shared by the Windows, macOS and Web targets.
// Keep this translation unit portable: the Web target compiles it with Emscripten.
#include "../include/yournamespace/example/example.h"

#include <string>

namespace yournamespace::example {

std::string osName() {
#if defined(__EMSCRIPTEN__)
  return "Web";
#elif defined(_WIN32)
  return "Windows";
#elif defined(__APPLE__)
  return "macOS";
#else
  return "Unknown";
#endif
}

}  // namespace yournamespace::example

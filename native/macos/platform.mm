// macOS: the platform-specific part. Objective-C++, so it can use Foundation.
// The app lists this file in its package.json "gea.nativeSources".
#import <Foundation/Foundation.h>

#include "../include/yournamespace/example/example.h"

#include <string>

namespace yournamespace::example {

std::string osName() {
  NSOperatingSystemVersion version = [NSProcessInfo processInfo].operatingSystemVersion;
  return "macOS " + std::to_string(version.majorVersion) + "." + std::to_string(version.minorVersion);
}

}  // namespace yournamespace::example

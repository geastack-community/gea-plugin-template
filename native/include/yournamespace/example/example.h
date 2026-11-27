#pragma once
// The C++ contract between generated programs and the implementations in
// native/. Plain C++: generated modules include this header, so it must not
// contain Objective-C or platform headers.

#include <string>

// The compiler runtime's boxed value. Forward declaration only, so this header
// does not depend on any generated bridge.
struct gea_cpp_value;

namespace yournamespace::example {

// A non-owning value handle to a native Counter. Copies refer to the same
// native object; disposing any copy invalidates all copies.
struct Counter {
  double handle = 0;
  Counter() = default;
  explicit Counter(double rawHandle) : handle(rawHandle) {}
  template <typename __GeaValue = gea_cpp_value>
  __GeaValue __gea_to_value() const {
    return __GeaValue(static_cast<double>(handle));
  }
  explicit operator bool() const { return handle != 0; }
};

double Counter_create(double start);
void Counter_increment(Counter self, double by);
double Counter_get_value(Counter self);
// Explicit, idempotent release. No destructor is used because Counter is a
// copyable compiler carrier and cannot uniquely own the shared handle.
void Counter_dispose(Counter self);

std::string osName();

}  // namespace yournamespace::example

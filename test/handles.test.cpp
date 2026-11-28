#include "../native/include/yournamespace/example/example.h"
#include "../native/include/yournamespace/example/handles.hpp"

#include <cassert>
#include <cmath>
#include <limits>
#include <memory>

namespace {
struct TestState {
  int value = 42;
};
}  // namespace

int main() {
  using yournamespace::example::Counter;
  using yournamespace::example::Counter_create;
  using yournamespace::example::Counter_dispose;
  using yournamespace::example::Counter_get_value;
  using yournamespace::example::Counter_increment;
  using yournamespace::example::handles::get;
  using yournamespace::example::handles::release;
  using yournamespace::example::handles::retain;

  auto object = std::make_shared<TestState>();
  std::weak_ptr<TestState> weakObject = object;
  const double handle = retain(object);
  assert(handle > 0);
  assert(get<TestState>(handle) == object);
  assert(get<TestState>(handle)->value == 42);
  object.reset();
  assert(!weakObject.expired());

  release(handle);
  assert(!get<TestState>(handle));
  assert(weakObject.expired());  // The handle table was the final owner.
  release(handle);  // Releasing twice is harmless.

  assert(!get<TestState>(0));
  assert(!get<TestState>(-1));
  assert(!get<TestState>(1.5));
  assert(!get<TestState>(std::numeric_limits<double>::quiet_NaN()));
  assert(!get<TestState>(std::numeric_limits<double>::infinity()));
  release(std::numeric_limits<double>::quiet_NaN());
  release(std::numeric_limits<double>::infinity());
  assert(retain(std::shared_ptr<TestState>{}) == 0);

  // A released handle is never recycled, so stale copies cannot alias a new object.
  const double nextHandle = retain(std::make_shared<TestState>());
  assert(nextHandle > handle);
  assert(!get<TestState>(handle));
  release(nextHandle);

  // Exercise the public Counter API, including copies and disposal.
  const double counterHandle = Counter_create(10);
  Counter first(counterHandle);
  Counter copy = first;
  Counter_increment(first, 5);
  assert(Counter_get_value(copy) == 15);
  Counter_dispose(first);
  assert(Counter_get_value(copy) == 0);
  Counter_increment(copy, 100);
  assert(Counter_get_value(first) == 0);
  Counter_dispose(copy);  // Idempotent across copies.

  return 0;
}

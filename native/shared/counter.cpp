// Shared by every platform: the Counter implementation is plain C++.
#include "../include/yournamespace/example/example.h"
#include "../include/yournamespace/example/handles.hpp"

#include <memory>

namespace yournamespace::example {
namespace {
struct CounterState {
  double value = 0;
};
}  // namespace

double Counter_create(double start) {
  auto state = std::make_shared<CounterState>();
  state->value = start;
  return handles::retain(state);
}

void Counter_increment(Counter self, double by) {
  if (auto state = handles::get<CounterState>(self.handle)) state->value += by;
}

double Counter_get_value(Counter self) {
  auto state = handles::get<CounterState>(self.handle);
  return state ? state->value : 0;
}

void Counter_dispose(Counter self) {
  handles::release(self.handle);
}

}  // namespace yournamespace::example

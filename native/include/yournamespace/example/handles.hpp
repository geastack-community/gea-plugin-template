#pragma once
// A process-wide table from handle numbers to native objects. A generated
// program carries only the number (as a double); the object lives here.
//
// The table is thread-safe. The objects are not: call every thunk on the UI
// thread, as the platform requires.

#include <cstdint>
#include <memory>
#include <mutex>
#include <unordered_map>

namespace yournamespace::example::handles {

namespace detail {
inline std::mutex &mutex() {
  static std::mutex m;
  return m;
}
inline std::unordered_map<std::uint64_t, std::shared_ptr<void>> &table() {
  static std::unordered_map<std::uint64_t, std::shared_ptr<void>> t;
  return t;
}
inline std::uint64_t &next() {
  static std::uint64_t n = 1;
  return n;
}
}  // namespace detail

template <typename T>
double retain(std::shared_ptr<T> object) {
  std::lock_guard<std::mutex> lock(detail::mutex());
  const std::uint64_t handle = detail::next()++;
  detail::table()[handle] = std::static_pointer_cast<void>(object);
  return static_cast<double>(handle);
}

template <typename T>
std::shared_ptr<T> get(double handle) {
  if (!(handle > 0)) return nullptr;
  std::lock_guard<std::mutex> lock(detail::mutex());
  auto found = detail::table().find(static_cast<std::uint64_t>(handle));
  return found == detail::table().end() ? nullptr : std::static_pointer_cast<T>(found->second);
}

inline void release(double handle) {
  if (!(handle > 0)) return;
  std::lock_guard<std::mutex> lock(detail::mutex());
  detail::table().erase(static_cast<std::uint64_t>(handle));
}

}  // namespace yournamespace::example::handles

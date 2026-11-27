#pragma once
// A process-wide table from handle numbers to native objects. Generated
// programs carry only an exactly representable integer (as a double).
//
// The table is thread-safe. The objects are not: call every thunk on the UI
// thread, as the platform requires. Handles are monotonic and never reused;
// releasing a handle invalidates every copied Counter carrying that number.

#include <cmath>
#include <cstdint>
#include <limits>
#include <memory>
#include <mutex>
#include <stdexcept>
#include <unordered_map>
#include <utility>

namespace yournamespace::example::handles {

namespace detail {
inline constexpr std::uint64_t max_handle = (1ULL << 53) - 1;

inline bool decode(double value, std::uint64_t &handle) {
  if (!std::isfinite(value) || value < 1 || std::floor(value) != value ||
      value > static_cast<double>(max_handle)) {
    return false;
  }
  handle = static_cast<std::uint64_t>(value);
  return true;
}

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
  if (!object) return 0;
  std::lock_guard<std::mutex> lock(detail::mutex());
  if (detail::next() > detail::max_handle) {
    throw std::overflow_error("native handle space exhausted");
  }
  const std::uint64_t handle = detail::next()++;
  detail::table().emplace(handle, std::static_pointer_cast<void>(std::move(object)));
  return static_cast<double>(handle);
}

template <typename T>
std::shared_ptr<T> get(double value) {
  std::uint64_t handle = 0;
  if (!detail::decode(value, handle)) return nullptr;
  std::lock_guard<std::mutex> lock(detail::mutex());
  auto found = detail::table().find(handle);
  return found == detail::table().end() ? nullptr : std::static_pointer_cast<T>(found->second);
}

// Idempotent: invalid, stale, and already-released handles are ignored.
inline void release(double value) {
  std::uint64_t handle = 0;
  if (!detail::decode(value, handle)) return;
  std::lock_guard<std::mutex> lock(detail::mutex());
  detail::table().erase(handle);
}

}  // namespace yournamespace::example::handles

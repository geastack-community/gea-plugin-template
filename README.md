# gea-plugin-template

A starting point for a GeaStack native library that works on Windows and macOS,
lowered by a geatsc compiler plugin. It exposes one class (`Counter`) and one
function (`osName`). Rename `@your-scope/example` and the `example` namespace
everywhere to start your own library.

## Layout

    types/index.d.ts              what the checker types a program against
    plugin-tables.mjs             host tables as data (no compiler import)
    geatsc-plugin.mjs             the CompilerPlugin wrapper
    native/include/.../*.h|hpp    the C++ contract, shared by both platforms
    native/shared/counter.cpp     platform-independent implementation
    native/win32/platform.cpp     Windows-only parts
    native/macos/platform.mm      macOS-only parts (Objective-C++)
    gea-native.json               Windows build: sources, include dirs, libraries
    runtime/index.js              native-only stubs (never run as JavaScript)
    test/tables.test.mjs          checks declarations, tables and native sources
    test/handles.test.cpp         exercises handle lifetime and invalid handles
    scripts/compile-check.mjs     compiles and runs native checks without an app
    e2e/app/                      a minimal app that builds for both targets

## Steps

1. Rename the package, the namespace and the plugin name.
2. Write the public API in `types/index.d.ts`.
3. Map each name to C++ in `plugin-tables.mjs`:
   - a declared class -> a carrier type (`nativeTypes`, `nativeIncludes`)
   - its constructor -> `hostConstructors`, its members -> `hostMembers`
   - free functions -> `hostFunctions`, and their headers -> `hostPreambles`
4. Declare the C++ in `native/include`, and implement it in `native/shared` and
   the platform folders.
5. Run `npm test` and `npm run check:native`. Fix until both pass.
6. Build an app: `cd e2e/app && npm ci && npx gea build --target windows`
   (and `--target macos`).

## Using it in an app

Depend on the package, then point the build at the plugin. The Windows and
macOS builds both read the same variable; `; ` separates entries on Windows and
`:` on macOS.

    GEA_EXTRA_GEATSC_PLUGINS=<path>/node_modules/@your-scope/example/geatsc-plugin.mjs

- Windows can discover `gea-native.json` from dependencies represented in the
  compiled module graph. A declaration-only `geatsc` plugin module is lowered
  directly to C++ and may not appear in that graph, so the E2E app explicitly
  lists its Windows-only implementation in `gea.targets.windows.nativeSources`.
  Shared code remains in `gea.nativeSources`.
- macOS has no such hook. The app lists the native files itself in its
  `package.json` under `gea.nativeSources`, as `e2e/app/package.json` shows.
  Frameworks are linked from a fixed list, so a framework outside it has to be
  loaded at run time (see the WebKit approach in the webview package).

## Native handle ownership

The generated `Counter` carrier is a copyable value containing a numeric handle.
Copies refer to the same native object; they do not own independent references.
Call `dispose()` when the native object is no longer needed.

- Disposing any copy invalidates every copy carrying that handle.
- Disposal is idempotent. Repeated disposal and stale/invalid handles are safe.
- After disposal, `value` returns `0` and `increment()` is a no-op.
- Handles are monotonically allocated and never reused, preventing stale copies
  from accidentally referring to a later object.
- The handle table is mutex-protected, but `CounterState` itself is not.
  Invoke operations on the UI thread, as required by the platform APIs.
- The wrapper deliberately has no C++ destructor: compiler-generated carrier
  values are copied, so destructor-based release could invalidate another copy.
  This example therefore uses explicit disposal rather than ambiguous RAII.

## Rules that bite

- `Cannot find package '@geastack/compiler' imported from …/geatsc-plugin.mjs`
  means the plugin is being resolved from the repository root, not from the app.
  Keep `install-links=true` in `e2e/app/.npmrc`, and keep `@geastack/compiler` a
  direct dependency of the app.

- The declarations, the tables, the header and the implementation must agree.
  If they do not, the compile fails, or the compiler refuses the program. The
  tests catch most of this before a build.
- Declare native types and functions through `declarationModules`. A module
  that is not declared native is compiled as ordinary source.
- Carry handles as `double`, and keep the objects in a table (`handles.hpp`).
  Generated code only ever holds the number.
- Call every thunk on the UI thread. Neither platform's windowing API is
  thread-safe.
- macOS: `plugin-tables.mjs` writes an absolute header path into the generated
  C++, because the macOS build has no `-I` for package headers. Generated output
  is therefore machine-specific; do not share it between machines.
- Commit lockfiles. `@geastack/*` packages can resolve to mismatched versions
  (for example `host` 0.1.14 next to 0.1.15). Add the packages you use as direct
  dependencies if the hoisted layout picks the wrong one.
- Do not depend on the Windows native bridge (`yournamespace/windows/native_bridge.h`).
  This template forward-declares `gea_cpp_value` instead, so it builds whether or
  not the app uses `@geastack/windows`.

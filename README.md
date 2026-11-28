# gea-plugin-template

A starting point for a GeaStack native library that works on Windows, macOS and
Web, lowered by a geatsc compiler plugin. It exposes one class (`Counter`) and
one function (`osName`). Rename `@your-scope/example` and the `example`
namespace everywhere to start your own library.

## Layout

    types/index.d.ts              what the checker types a program against
    plugin-tables.mjs             host tables as data (no compiler import)
    geatsc-plugin.mjs             the CompilerPlugin wrapper
    native/include/.../*.h|hpp    the C++ contract, shared by all platforms
    native/shared/counter.cpp     platform-independent implementation
    native/shared/platform.cpp    portable Windows/macOS/Web platform boundary
    gea-native.json               Windows build: sources, include dirs, libraries
    runtime/index.js              native-only stubs (never run as JavaScript)
    test/tables.test.mjs          checks declarations, tables and native sources
    test/handles.test.cpp         exercises handle lifetime and invalid handles
    scripts/compile-check.mjs     compiles and runs native checks without an app
    scripts/pack-check.mjs        verifies the npm package contents
    e2e/app/                      a minimal app configured for all three targets

## Steps

1. Rename the package, the namespace and the plugin name.
2. Write the public API in `types/index.d.ts`.
3. Map each name to C++ in `plugin-tables.mjs`:
   - a declared class -> a carrier type (`nativeTypes`, `nativeIncludes`)
   - its constructor -> `hostConstructors`, its members -> `hostMembers`
   - free functions -> `hostFunctions`, and their headers -> `hostPreambles`
4. Declare the C++ in `native/include`, and implement it in `native/shared`.
5. Run `npm test`, `npm run check:native` and `npm run check:package`.
6. Build the E2E app: `cd e2e/app && npm ci`, then run
   `npx gea build --target windows`, `--target macos` and `--target web`.

## Using it in an app

Depend on the package. The package advertises its compiler plugin through the
`geatsc.plugin` package metadata, so GeaStack can discover it from dependencies.
The E2E app deliberately relies on this automatic discovery; its builds verify
that consumers do not need to duplicate the plugin path in their app manifest.

For an explicit app-level declaration (for example, when you need to control
plugin loading yourself), set `gea.compilerPlugins` in `package.json`:

    {
      "gea": {
        "compilerPlugins": [
          "node_modules/@your-scope/example/geatsc-plugin.mjs"
        ]
      }
    }

The plugin package declares `@geastack/compiler` as an optional peer dependency:
applications that compile GeaStack source install the compiler, while consumers
that only use the package's type/runtime surface are not forced to install it.

## Platform implementations

The sample deliberately keeps `osName()` in one portable C++ translation unit.
The Web build compiles it with Emscripten, where it returns `"Web"`; Windows and
macOS builds use compile-time platform macros. Unknown targets return
`"Unknown"`. This avoids accidentally feeding Objective-C++ or Win32-only
sources to the WebAssembly toolchain.

- Windows discovers dependency native sources through `gea-native.json`. The
  E2E app explicitly lists the platform source in
  `gea.targets.windows.nativeSources` because the declaration-only plugin may
  not appear in the compiled module graph.
- macOS and Web use the app's `gea.nativeSources` list, which is why the E2E
  manifest lists the shared C++ sources there.
- Keep platform-specific SDK calls behind separate, target-selected source
  files when a library needs them. Do not add an Objective-C++ `.mm` file or a
  Win32-only source to the shared Web source list.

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
  means the plugin is being resolved from a package tree without the compiler.
  Install `@geastack/compiler` in the app that runs the GeaStack build.
- The declarations, the tables, the header and the implementation must agree.
  If they do not, the compile fails, or the compiler refuses the program. The
  tests catch most of this before a build.
- Declare native types and functions through `declarationModules`. A module
  that is not declared native is compiled as ordinary source.
- Carry handles as `double`, and keep the objects in a table (`handles.hpp`).
  Generated code only ever holds the number.
- Call every thunk on the UI thread. Neither platform's windowing API is
  thread-safe.
- Commit lockfiles. Add framework packages used by the E2E app as direct
  dependencies if the hoisted layout picks mismatched versions.
- Keep generated native sources portable for every target that consumes them;
  isolate platform-specific implementations and declare them only for their
  intended target.

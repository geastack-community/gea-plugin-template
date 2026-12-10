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
4. Declare the C++ contract in `native/include` and put portable implementation files in
   `native/shared/` as an organizational convention. **The directory is not
   auto-discovered or registered for any target.** Register every source in the
   consuming app's manifest or the package's target-specific native manifest:
   - app-owned sources shared by targets go in `gea.nativeSources`;
   - app-owned Windows-only sources go in
     `gea.targets.windows.nativeSources`;
   - package sources for the Windows dependency build go in
     `gea-native.json` under `windows.sources`.
   For portable package sources needed by macOS or Web, list the package file
   in the consuming app's `gea.nativeSources`; do not also list that same file
   in `windows.sources`.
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

- The package's `gea-native.json` registers dependency sources for the
  Windows build under `windows.sources`. The E2E app additionally lists
  `platform.cpp` in `gea.targets.windows.nativeSources` so the Windows
  target includes it even when the declaration-only plugin may not appear in
  the compiled module graph. This file is still portable shared code; it is
  also listed in `gea.nativeSources` for macOS and Web.
- macOS and Web use the app's `gea.nativeSources` list. The E2E manifest
  registers the package's shared C++ files there so those targets compile them.
- A source file's location under `native/shared/` does not register it with
  any target. It is only a directory convention; each consuming target still
  needs the appropriate source-list entry.
- Keep platform-specific SDK calls behind separate, target-selected source
  files when a library needs them. Do not add an Objective-C++ `.mm` file or a
  Win32-only source to the shared Web source list.

## Adding platform-specific native sources

Keep source selection explicit. A file's directory does not determine
which targets compile it: **`native/shared/` is a naming/layout convention,
not an automatic source-discovery mechanism.** Every source must be registered
in the source list consumed by each intended target. A file listed in
`gea.nativeSources` is shared with every target that consumes that list, so it
must be portable.

1. Put portable implementation files in `native/shared/` if that layout is
   useful, but explicitly register them in the consuming app's
   `gea.nativeSources` list. In this template, the E2E app registers the
   package's shared C++ files there for macOS and Web (and the shared list is
   also consumed by Windows). Do not put Win32-only headers, Windows SDK calls,
   Objective-C / Objective-C++ declarations, or `.mm` files in this list.
2. Put Windows-only app sources in
   `gea.targets.windows.nativeSources` in the app's `package.json`. The
   Windows target combines these target-specific app sources with the app's
   shared `gea.nativeSources` sources.
3. For a package that contributes sources to the Windows dependency build,
   list those sources and include directories in the package's
   `gea-native.json` under `windows.sources` and `windows.includeDirs`.
   Use package-relative paths, and declare any required libraries and runtime
   files there as well. This manifest section is Windows-specific; it does not
   register those package sources for macOS or Web. The Windows build loads a
   package's `gea-native.json` sources only when that package owns a module in
   the compiled module graph. If no module graph was written, the app's declared
   dependencies are used instead. A declaration-only plugin package may not
   appear in the module graph, so its native sources may need explicit
   registration in the consuming app's native source list. The Windows build
   combines package-manifest sources with the app's `gea.nativeSources` and
   Windows-specific app sources; it does not deduplicate the same file across
   those lists. Therefore, put portable package sources needed by macOS or Web
   in the app's `gea.nativeSources`, and do not repeat those same files in
   `windows.sources`. Reserve `windows.sources` for additional package-owned
   Windows sources that are not already listed by the app.
4. For a portable package source needed by macOS or Web, list its package
   path in the consuming app's `gea.nativeSources` list. Do not also list that
   same file in `windows.sources`, because the Windows build combines both
   lists without cross-list deduplication. The E2E app demonstrates the
   app-level registration by referencing the installed package's files under
   `node_modules/@your-scope/example/native/shared/`. Use `windows.sources`
   only for additional package-owned Windows sources that are not already
   listed by the app. Do not assume that placing a file in the package or
   naming its directory `shared` makes it available to every target.
5. Keep platform SDK calls behind a small portable C++ boundary. Where a target
   needs a different implementation, keep the same declarations in the shared
   header and provide the matching implementation only in that target's source
   set. Use target macros only for small differences in a source file that is
   genuinely portable to every target that compiles it.
6. Treat Objective-C++ (`.mm`) and other SDK-specific source formats as
   target-owned inputs. Do not add them to `gea.nativeSources` merely because
   one native target can compile them: Web and other targets may consume that
   shared list. Check the target's native build manifest before adding a
   target-only source or linker dependency.

For this template, the routing is:

| Input | Where it is declared | Targets |
| --- | --- | --- |
| App-owned shared C++ implementation | App `gea.nativeSources` | Windows, macOS and Web |
| Windows-only app implementation | App `gea.targets.windows.nativeSources` | Windows |
| Package sources for the Windows dependency build | Package `gea-native.json` → `windows.sources` | Windows |
| Package source also needed by macOS or Web | Consuming app's `gea.nativeSources` (package-relative path) | macOS and Web; Windows too if included in the shared list |

The package's `gea-native.json` in this template describes the Windows
dependency build only. It does not register package sources for macOS or Web.
Those targets use the consuming app's `gea.nativeSources` list for this
example's package implementation.

## Exposing native APIs

A native API is a contract across the TypeScript declaration, compiler mapping,
C++ header and target implementation. Update all of them together.

1. **Declare the public TypeScript surface** in `types/index.d.ts`. Add the
   class, constructor, properties, methods or free functions that application
   code is allowed to import. These declarations describe compile-time types;
   they are not JavaScript implementations.
2. **Mark the package module as native** in `plugin-tables.mjs` by adding its
   module specifier to `declarationModules`. Map each declared class in
   `nativeTypes`, and map its C++ header in `nativeIncludes`.
3. **Map every operation to its native symbol**:
   - constructors go in `hostConstructors`;
   - instance methods and properties go in `hostMembers`;
   - free functions go in `hostFunctions`;
   - include directives required by free-function symbols go in
     `hostPreambles`.
   Keep the emitted C++ expressions, arities, carrier type and declarations in
   agreement with the TypeScript API.
4. **Declare the C++ contract** in a plain, portable header under
   `native/include/`. It is included by generated C++, so do not put
   Objective-C, platform SDK headers or target-only types in a header consumed
   by every target. Prefer a small common carrier / façade and keep
   implementation-specific details behind it.
5. **Implement every mapped symbol** in the source set for each target that
   advertises the API. A public symbol must link on every target where the
   declaration is available. Use separate target implementations with the same
   C++ signature when behavior differs; provide a portable fallback when the
   capability can reasonably exist everywhere.
6. **Expose the mapping through `geatsc-plugin.mjs`**. Add the tables to the
   plugin's `capabilities`. If generated C++ needs package headers, copy them
   into the generated output in `writeArtifacts` and list the generated
   relative header in `generatedSupportIncludes`, following the existing
   example.
7. **Keep the package consumable**: include `types`, `native`,
   `plugin-tables.mjs`, `geatsc-plugin.mjs` and `gea-native.json` in the
   npm package's `files` list. Keep the `geatsc.plugin` package metadata
   pointing to the plugin entry point so GeaStack can discover it. An explicit
   app-level `gea.compilerPlugins` entry is only needed when opting out of
   automatic discovery or controlling plugin loading yourself.

The template's `types/index.d.ts`, `plugin-tables.mjs`,
`native/include/yournamespace/example/example.h` and
`native/shared/` are the end-to-end reference for a class, its handle-backed
members and a free function. Extend `test/tables.test.mjs` whenever you add an
API so declarations, emitted symbols, headers, implementations and source
manifests stay synchronized.

A declaration in a package's public TypeScript entry point is visible to
consumers on every target that can resolve that package. Do not declare an
API as universally available if it has no implementation on some targets.
For a genuinely target-exclusive API, make its availability explicit (for
example, through a separately documented target-specific package entry point
or companion package) and ensure unsupported targets cannot compile or link
calls to it. Do not try to select target implementations with
`process.platform` in the plugin: the plugin runs in the build environment,
which may differ from the target being produced.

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

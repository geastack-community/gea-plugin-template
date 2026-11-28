// Host tables for the example library, as plain data.
//
// This file must not import the compiler, so the tests can read it without
// installing @geastack/compiler. Every name here has to match types/index.d.ts,
// native/include/yournamespace/example/example.h and the implementations. Tests
// check that they agree.

import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const carrier = 'yournamespace::example::Counter'
export const headerName = 'yournamespace/example/example.h'

// Windows gets native/include on the include path from gea-native.json. The
// macOS build exposes the app root instead, so express the package header
// relative to that root. This avoids embedding the build machine's absolute
// node_modules path in generated C++ and also works with linked packages.
export const includedHeader =
  process.platform === 'darwin'
    ? path.relative(
        process.cwd(),
        fileURLToPath(new URL('./native/include/yournamespace/example/example.h', import.meta.url)),
      ).split(path.sep).join('/')
    : headerName

// Module specifiers the compiler must treat as native. Declarations are the
// truth; no JavaScript from this package is compiled.
export const declarationModules = new Set(['@your-scope/example'])

// The type name the program writes -> the C++ type that carries its values.
export const nativeTypes = new Map([['Counter', carrier]])

export const nativeIncludes = new Map([[carrier, includedHeader]])

// new Counter(start) -> the handle returned by Counter_create, as a double.
export const hostConstructors = new Map([
  [carrier, { emit: `${carrier}(static_cast<double>(yournamespace::example::Counter_create({arg0})))`, arity: 1 }],
])

// Members. {receiver} is the object, {argN} the arguments.
export const hostMembers = new Map([
  [`${carrier}.increment`, { kind: 'method', emit: 'yournamespace::example::Counter_increment({receiver}, {arg0})', arity: 1 }],
  [`${carrier}.value`, { kind: 'property', emit: 'yournamespace::example::Counter_get_value({receiver})', store: null }],
  [`${carrier}.dispose`, { kind: 'method', emit: 'yournamespace::example::Counter_dispose({receiver})', arity: 0 }],
])

// Free functions: the name the program writes -> the C++ function.
export const hostFunctions = new Map([['osName', 'yournamespace::example::osName']])

// A C++ spelling needs its header in every unit that uses it.
export const hostPreambles = new Map([['yournamespace::example::osName', [`#include "${includedHeader}"`]]])

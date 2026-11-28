// These tests keep the public declaration, host tables, native contract and
// published package aligned.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'
import {
  carrier,
  declarationModules,
  hostConstructors,
  hostFunctions,
  hostPreambles,
  hostMembers,
  nativeIncludes,
  nativeTypes,
} from '../plugin-tables.mjs'

const rootUrl = new URL('..', import.meta.url)
const root = fileURLToPath(rootUrl)
const read = (file) => readFileSync(new URL(file, rootUrl), 'utf8')

const declaration = read('types/index.d.ts')
const header = read('native/include/yournamespace/example/example.h')
const definitions = ['native/shared/counter.cpp', 'native/shared/platform.cpp']
  .map(read)
  .join('\n')
const cls = declaration.match(/export declare class Counter \{([\s\S]*?)\n\}/)[1]
const countParams = (params) => (params.trim() === '' ? 0 : params.split(',').length)

test('declared class members match the member table', () => {
  const declared = [
    ...[...cls.matchAll(/readonly (\w+):/g)].map(([, name]) => `${carrier}.${name}`),
    ...[...cls.matchAll(/^\s+(\w+)\(([^)]*)\): void/gm)].map(([, name]) => `${carrier}.${name}`),
  ].sort()
  assert.deepEqual(declared, [...hostMembers.keys()].sort())
})

test('method arities match the declared parameters', () => {
  for (const [, name, params] of cls.matchAll(/^\s+(\w+)\(([^)]*)\): void/gm)) {
    assert.equal(hostMembers.get(`${carrier}.${name}`).arity, countParams(params), name)
  }
})

test('the constructor arity matches the declared parameters', () => {
  const params = cls.match(/constructor\(([^)]*)\)/)[1]
  assert.equal(hostConstructors.get(carrier).arity, countParams(params))
})

test('declared free functions match the function table', () => {
  const declared = [...declaration.matchAll(/export declare function (\w+)/g)].map(([, name]) => name)
  assert.deepEqual(declared.sort(), [...hostFunctions.keys()].sort())
})

test('every rendered C++ name is declared in the header and defined in an implementation', () => {
  const rendered = [
    hostConstructors.get(carrier).emit,
    ...[...hostMembers.values()].map((member) => member.emit),
    ...hostFunctions.values(),
  ]
  const shortCarrier = carrier.split('::').pop()
  const names = new Set(rendered.flatMap((text) => [...text.matchAll(/yournamespace::example::(\w+)/g)].map(([, name]) => name)))
  names.delete(shortCarrier)
  assert.ok(names.size > 0)
  for (const name of names) {
    assert.match(header, new RegExp(`\\b${name}\\s*\\(`), `${name} is not declared in example.h`)
    assert.match(definitions, new RegExp(`\\b${name}\\s*\\(`), `${name} is not defined in native/shared/`)
  }
})

test('the type, include and module claims agree', () => {
  assert.equal(nativeTypes.get('Counter'), carrier)
  assert.ok(nativeIncludes.get(carrier).endsWith('yournamespace/example/example.h'))
  assert.ok(declarationModules.has('@your-scope/example'))
})

test('the Windows native manifest points only at existing shared sources and headers', () => {
  const manifest = JSON.parse(read('gea-native.json'))
  for (const file of [...manifest.windows.sources, ...manifest.windows.includeDirs]) {
    assert.ok(existsSync(new URL(file, rootUrl)), `${file} is missing`)
  }
  assert.deepEqual(manifest.windows.sources, [
    'native/shared/counter.cpp',
    'native/shared/platform.cpp',
  ])
})

test('the E2E app enables Web and relies on package plugin auto-discovery', () => {
  const app = JSON.parse(read('e2e/app/package.json'))
  assert.equal(app.gea.targets.web, true)
  assert.equal(app.gea.compilerPlugins, undefined)
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.geatsc.plugin, './geatsc-plugin.mjs')
  assert.deepEqual(app.gea.nativeSources, [
    'node_modules/@your-scope/example/native/shared/counter.cpp',
    'node_modules/@your-scope/example/native/shared/platform.cpp',
  ])
  assert.ok(existsSync(new URL('native/shared/platform.cpp', rootUrl)))
})

test('the Windows E2E app explicitly includes the shared platform source', () => {
  const app = JSON.parse(read('e2e/app/package.json'))
  assert.deepEqual(app.gea.targets.windows.nativeSources, [
    'node_modules/@your-scope/example/native/shared/platform.cpp',
  ])
})

test('every include in the tables points at a real header', () => {
  const quoted = (text) => text.match(/#include "([^"]+)"/)[1]
  const includes = [...nativeIncludes.values(), ...[...hostPreambles.values()].flat().map(quoted)]
  for (const include of includes) {
    const file = isAbsolute(include)
      ? include
      : include.startsWith('yournamespace/')
        ? join(root, 'native', 'include', include)
        : join(root, include)
    assert.ok(existsSync(file), `${include} does not exist (looked for ${file})`)
  }
  assert.ok(!isAbsolute(nativeIncludes.get(carrier)), 'generated includes must not contain machine-specific absolute paths')
})

test('Counter disposal is declared, lowered, used by E2E and implemented consistently', () => {
  assert.match(cls, /dispose\(\): void/)
  assert.ok(hostMembers.has(`${carrier}.dispose`))
  assert.match(hostMembers.get(`${carrier}.dispose`).emit, /Counter_dispose/)
  assert.match(header, /void Counter_dispose\(Counter self\)/)
  assert.match(definitions, /void Counter_dispose\(Counter self\)/)
  assert.match(read('runtime/index.js'), /nativeOnly\('Counter\.dispose'\)/)
  assert.match(read('e2e/app/src/index.tsx'), /counter\.dispose\(\)/)
})

test('package metadata supports automatic plugin discovery and peer resolution', () => {
  const pkg = JSON.parse(read('package.json'))
  assert.equal(pkg.license, 'Apache-2.0')
  assert.equal(pkg.geatsc.plugin, './geatsc-plugin.mjs')
  assert.equal(pkg.peerDependencies['@geastack/compiler'], '^1.0.36')
  assert.equal(pkg.peerDependenciesMeta['@geastack/compiler'].optional, true)
  assert.ok(pkg.exports['./plugin'])
  assert.match(read('LICENSE'), /Apache License[\s\S]*Version 2\.0/)
})

test('the runtime stubs have the declared shapes', () => {
  const runtime = read('runtime/index.js')
  const ctor = runtime.match(/constructor\(([^)]*)\)/)[1]
  assert.equal(countParams(ctor), 1)
  assert.match(runtime, /get value\(\)/)
  const inc = runtime.match(/increment\(([^)]*)\)/)[1]
  assert.equal(countParams(inc), 1)
})

test('npm pack includes the complete public package', () => {
  const result = spawnSync('node', ['scripts/pack-check.mjs'], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr || result.stdout)
})

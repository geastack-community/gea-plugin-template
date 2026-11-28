#!/usr/bin/env node
// Verify the published package contains the complete compiler/native contract.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// npm exposes the exact CLI entry point to scripts through npm_execpath.
// Running it with the current Node executable avoids trying to spawn npm.cmd
// directly, which is not executable by child_process.spawnSync on Windows.
const npmCli = process.env.npm_execpath
if (!npmCli) {
  throw new Error('Run this check through npm (for example: npm run check:package)')
}
const result = spawnSync(process.execPath, [npmCli, 'pack', '--dry-run', '--json'], {
  cwd: root,
  encoding: 'utf8',
  windowsHide: true,
})
if (result.error) throw result.error
assert.equal(result.status, 0, result.stderr || 'npm pack --dry-run failed')

let pack
try {
  pack = JSON.parse(result.stdout)[0]
} catch {
  throw new Error(`npm pack did not return JSON:\n${result.stdout}\n${result.stderr}`)
}
const files = new Set(pack.files.map((file) => file.path))
for (const file of [
  'LICENSE',
  'package.json',
  'geatsc-plugin.mjs',
  'plugin-tables.mjs',
  'gea-native.json',
  'types/index.d.ts',
  'runtime/index.js',
  'native/include/yournamespace/example/example.h',
  'native/include/yournamespace/example/handles.hpp',
  'native/shared/counter.cpp',
  'native/shared/platform.cpp',
]) {
  assert.ok(files.has(file), `npm package is missing ${file}`)
}
console.log(`check:package: ok (${files.size} files, ${pack.size} bytes)`)

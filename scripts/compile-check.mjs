#!/usr/bin/env node
// Compiles native sources with the target toolchain and runs the portable
// handle-table tests without building an app.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const include = path.join(root, 'native', 'include')
const shared = path.join(root, 'native', 'shared', 'counter.cpp')
const platform = path.join(root, 'native', 'shared', 'platform.cpp')
const handleTest = path.join(root, 'test', 'handles.test.cpp')
const temp = mkdtempSync(path.join(os.tmpdir(), 'gea-native-check-'))
const executable = path.join(temp, process.platform === 'win32' ? 'handles-test.exe' : 'handles-test')

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.error) throw result.error
  if (result.status !== 0) {
    console.error(`check:native: ${command} failed`)
    process.exit(1)
  }
}

try {
  if (process.platform === 'win32') {
    const clang = process.env.GEA_WINDOWS_CLANG_CL || 'clang-cl'
    for (const file of [shared, platform]) {
      run(clang, ['/nologo', '/Zs', '/std:c++20', '/EHsc', '/W4', `/I${include}`, '/TP', file])
    }
    run(clang, ['/nologo', '/std:c++20', '/EHsc', '/W4', `/I${include}`, '/TP', shared, platform, handleTest, `/Fe:${executable}`])
  } else {
    const compiler = process.platform === 'darwin' ? 'clang++' : 'g++'
    run(compiler, ['-std=c++20', '-fsyntax-only', `-I${include}`, shared, platform])
    run(compiler, ['-std=c++20', `-I${include}`, shared, platform, handleTest, '-o', executable])
  }
  run(executable, [])

  if (process.env.CHECK_EMSCRIPTEN === '1') {
    const result = spawnSync('em++', [
      '-std=c++20',
      '-fsyntax-only',
      `-I${include}`,
      shared,
      platform,
      handleTest,
    ], { stdio: 'inherit' })
    if (result.error) throw result.error
    if (result.status !== 0) process.exit(result.status ?? 1)
    console.log('check:emscripten: ok')
  }
  console.log('check:native: ok')
} finally {
  rmSync(temp, { recursive: true, force: true })
}

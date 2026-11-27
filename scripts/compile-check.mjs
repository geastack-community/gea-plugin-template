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
const win32 = path.join(root, 'native', 'win32', 'platform.cpp')
const macos = path.join(root, 'native', 'macos', 'platform.mm')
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
    for (const file of [shared, win32]) {
      run(clang, ['/nologo', '/Zs', '/std:c++20', '/EHsc', '/W4', `/I${include}`, '/TP', file])
    }
    run(clang, ['/nologo', '/std:c++20', '/EHsc', '/W4', `/I${include}`, '/TP', shared, handleTest, `/Fe:${executable}`])
  } else if (process.platform === 'darwin') {
    run('clang++', ['-std=c++20', '-fsyntax-only', `-I${include}`, shared])
    run('clang++', ['-std=c++20', '-ObjC++', '-fobjc-arc', '-fsyntax-only', macos])
    run('clang++', ['-std=c++20', `-I${include}`, shared, handleTest, '-o', executable])
  } else {
    run('g++', ['-std=c++20', '-fsyntax-only', `-I${include}`, shared])
    run('g++', ['-std=c++20', '-fsyntax-only', `-I${include}`, win32])
    run('g++', ['-std=c++20', `-I${include}`, shared, handleTest, '-o', executable])
    console.log('check:native: the Objective-C++ file is only checked on macOS.')
  }
  run(executable, [])
  console.log('check:native: ok')
} finally {
  rmSync(temp, { recursive: true, force: true })
}

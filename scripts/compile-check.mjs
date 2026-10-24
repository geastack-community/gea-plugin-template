#!/usr/bin/env node
// Compiles the native sources with the toolchain the target uses, without
// building an app:
//   Windows: clang-cl (set GEA_WINDOWS_CLANG_CL to override)
//   macOS:   clang++, with Objective-C++ for .mm
//   other:   g++ on the portable sources only
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const include = path.join(root, 'native', 'include')
const shared = path.join(root, 'native', 'shared', 'counter.cpp')
const win32 = path.join(root, 'native', 'win32', 'platform.cpp')
const macos = path.join(root, 'native', 'macos', 'platform.mm')

function run(command, args) {
  const result = spawnSync(command, args, { stdio: 'inherit' })
  if (result.status !== 0) {
    console.error(`check:native: ${command} failed`)
    process.exit(1)
  }
}

if (process.platform === 'win32') {
  const clang = process.env.GEA_WINDOWS_CLANG_CL || 'clang-cl'
  for (const file of [shared, win32]) {
    run(clang, ['/nologo', '/Zs', '/std:c++20', '/EHsc', '/W4', `/I${include}`, '/TP', file])
  }
} else if (process.platform === 'darwin') {
  run('clang++', ['-std=c++20', '-fsyntax-only', `-I${include}`, shared])
  run('clang++', ['-std=c++20', '-ObjC++', '-fobjc-arc', '-fsyntax-only', macos])
} else {
  run('g++', ['-std=c++20', '-fsyntax-only', `-I${include}`, shared])
  run('g++', ['-std=c++20', '-fsyntax-only', `-I${include}`, win32])
  console.log('check:native: the Objective-C++ file is only checked on macOS.')
}
console.log('check:native: ok')

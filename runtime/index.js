// Native-only: reaching these at run time means the program was not compiled
// by the geatsc plugin.
function nativeOnly(name) {
  throw new Error(`@your-scope/example ${name} is native-only and must be lowered by its geatsc plugin.`)
}

export class Counter {
  constructor() {
    nativeOnly('new Counter')
  }
  increment() {
    return nativeOnly('Counter.increment')
  }
}

export function osName() {
  return nativeOnly('osName')
}

// Native-only: reaching these at run time means the program was not compiled
// by the geatsc plugin. The annotations match types/index.d.ts.
/** @param {string} name @returns {never} */
function nativeOnly(name) {
  throw new Error(`@your-scope/example ${name} is native-only and must be lowered by its geatsc plugin.`)
}

export class Counter {
  /** @param {number} start */
  constructor(start) {
    nativeOnly('new Counter')
  }
  /** @returns {number} */
  get value() {
    return nativeOnly('Counter.value')
  }
  /** @param {number} by */
  increment(by) {
    nativeOnly('Counter.increment')
  }
  dispose() {
    nativeOnly('Counter.dispose')
  }
}

/** @returns {string} */
export function osName() {
  return nativeOnly('osName')
}

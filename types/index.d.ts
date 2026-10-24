/**
 * Example native library: a Counter object and an osName() function.
 *
 * Declarations only. The compiler lowers every use of these names through the
 * plugin in geatsc-plugin.mjs; nothing here runs as JavaScript.
 */
export declare class Counter {
  constructor(start: number)
  readonly value: number
  increment(by: number): void
}

/** The operating system the app runs on, e.g. "Windows" or "macOS 15.2". */
export declare function osName(): string

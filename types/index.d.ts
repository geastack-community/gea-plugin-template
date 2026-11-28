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
  /**
   * Releases the native state. Idempotent; all copies of this Counter become
   * invalid. Accessing value after disposal returns 0 and increment is a no-op.
   */
  dispose(): void
}

/** Returns the current GeaStack target: "Windows", "macOS", "Web", or "Unknown". */
export declare function osName(): string

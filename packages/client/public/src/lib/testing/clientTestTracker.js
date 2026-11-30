// @ts-check
/**
 * Hermetic lifecycle manager for client-side Vitest suites.
 */
export class ClientTestTracker {
  constructor() {
    /** @private @type {Set<ReturnType<typeof setTimeout>>} */
    this.timers = new Set();
    /** @private @type {Array<() => void | Promise<void>>} */
    this.cleanups = [];
  }

  /**
   * @param {ReturnType<typeof setTimeout>} timer
   * @returns {ReturnType<typeof setTimeout>}
   */
  trackTimer(timer) {
    this.timers.add(timer);
    return timer;
  }

  /** @param {() => void | Promise<void>} fn */
  onCleanup(fn) {
    this.cleanups.push(fn);
  }

  async cleanup() {
    for (const timer of this.timers) {
      clearTimeout(timer);
    }
    this.timers.clear();

    for (const fn of this.cleanups.splice(0).reverse()) {
      try {
        await fn();
      } catch {
        // Continue cleanup
      }
    }
  }
}

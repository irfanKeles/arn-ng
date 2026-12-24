import type { ScrollStrategy } from '@angular/cdk/overlay';

/**
 * One page scroll lock for all modals: taken by the first, released by the last. With a CDK
 * `block()` strategy per modal only the first one holds the lock, and the page scrolls again when
 * that one closes, whatever is still open above it.
 */
export class SharedScrollLock {
  private readonly holders = new Set<object>();
  private lock: ScrollStrategy | undefined;

  constructor(private readonly create: () => ScrollStrategy) {}

  /** The strategy of one modal. */
  strategy(): ScrollStrategy {
    const holder = {};

    return {
      attach: () => undefined,
      enable: () => {
        this.holders.add(holder);

        if (this.holders.size === 1) {
          this.lock ??= this.create();
          this.lock.enable();
        }
      },
      disable: () => {
        if (this.holders.delete(holder) && this.holders.size === 0) {
          this.lock?.disable();
        }
      },
    };
  }
}

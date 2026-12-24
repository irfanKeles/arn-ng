import type { Directionality } from '@angular/cdk/bidi';
import {
  computed,
  DestroyRef,
  EventEmitter,
  inject,
  linkedSignal,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import type { ArnDirection, ArnResolvedConfig } from './config.types';
import { devWarn } from './dev-mode';

/** A direction with `auto` resolved. */
export type ResolvedDirection = ArnResolvedConfig['direction'];

/** `ltr` / `rtl` when given explicitly; `undefined` for `auto` and for "not given". */
export function explicitDirection(
  direction: ArnDirection | undefined,
): ResolvedDirection | undefined {
  return direction === 'ltr' || direction === 'rtl' ? direction : undefined;
}

/**
 * The value of a `Directionality` as a signal. CDK 20+ (and our own nodes) expose `valueSignal`;
 * CDK 19 only has `value` and `change`, so the value is re-read whenever `change` emits.
 * Must be called in an injection context.
 */
export function ambientDirection(directionality: Directionality): Signal<ResolvedDirection> {
  const { valueSignal } = directionality as { valueSignal?: Signal<ResolvedDirection> };

  if (typeof valueSignal === 'function') {
    return valueSignal;
  }

  const version = signal(0);
  const subscription = directionality.change.subscribe(() => {
    version.update((current) => current + 1);
  });
  inject(DestroyRef).onDestroy(() => {
    subscription.unsubscribe();
  });

  return computed(() => {
    version();
    return directionality.value;
  });
}

/**
 * A `Directionality` driven by a signal; `implements` keeps it assignable to CDK's type. `sync()`
 * emits `change` when the value differs from the last one seen; the first call only records the
 * value.
 */
export class SignalDirectionality implements Directionality {
  readonly change = new EventEmitter<ResolvedDirection>();
  readonly valueSignal: WritableSignal<ResolvedDirection>;
  private seen: ResolvedDirection | undefined;

  constructor(direction: Signal<ResolvedDirection>) {
    this.valueSignal = followOnly(direction);
  }

  get value(): ResolvedDirection {
    return this.valueSignal();
  }

  sync(): void {
    const next = this.valueSignal();
    const previous = this.seen;

    this.seen = next;

    if (previous !== undefined && previous !== next) {
      this.change.emit(next);
    }
  }

  // A field: Angular rejects a lifecycle method on a class without a decorator (NG2007)
  readonly ngOnDestroy = (): void => {
    this.change.complete();
  };
}

/**
 * `source` with the writable signal API that CDK declares for `valueSignal` (CDK-based code calls
 * `asReadonly()` on it). Writes are ignored, with a warning in development: the direction comes
 * from the config only, and a written value would disagree with `injectArnConfig().direction` and
 * the `dir` attribute, then vanish at the next config change.
 */
function followOnly(source: Signal<ResolvedDirection>): WritableSignal<ResolvedDirection> {
  const ignoreWrite = (): void => {
    devWarn(
      'Directionality.valueSignal is read-only here, the write is ignored. Set the direction ' +
        'with [arnConfig], provideArn() or ArnConfigService.setDirection().',
    );
  };

  return Object.assign(linkedSignal(source), { set: ignoreWrite, update: ignoreWrite });
}

/**
 * The `Directionality` of an `[arnConfig]` section: follows the section's resolved direction and
 * re-emits when the parent's direction changes. Must be called in an injection context.
 */
export function createSectionDirectionality(
  direction: Signal<ResolvedDirection>,
  parent: Directionality,
): SignalDirectionality {
  const section = new SignalDirectionality(direction);
  const subscription = parent.change.subscribe(() => {
    section.sync();
  });

  inject(DestroyRef).onDestroy(() => {
    subscription.unsubscribe();
    section.ngOnDestroy();
  });

  return section;
}

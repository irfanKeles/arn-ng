import { assertInInjectionContext, computed, inject, type Signal } from '@angular/core';
import { ARN_CONFIG_SCOPE, type ArnConfigRef } from './config.scope';
import type { ArnResolvedComponentDefaults, ArnResolvedConfig } from './config.types';

/**
 * Returns the config in effect here (nearest `[arnConfig]` section > `provideArn` > default).
 * `direction` is always `ltr` or `rtl`: `auto` is resolved from the nearest `Directionality`.
 * Must be called in an injection context.
 */
export function injectArnConfig(): ArnConfigRef;
/**
 * Combines the component's own input with the hierarchy: the value of `own()` when it gives one,
 * and the config in effect here when it is `undefined`.
 *
 * @example
 * readonly size = input<ArnSize>();
 * protected readonly resolvedSize = injectArnConfig('size', this.size);
 */
export function injectArnConfig<
  K extends 'size' | 'density' | 'colorScheme' | 'direction' | 'ripple' | 'locale',
>(key: K, own: () => ArnResolvedConfig[K] | undefined): Signal<ArnResolvedConfig[K]>;
export function injectArnConfig<K extends keyof ArnResolvedConfig>(
  key?: K,
  own?: () => ArnResolvedConfig[K] | undefined,
): ArnConfigRef | Signal<ArnResolvedConfig[K]> {
  assertInInjectionContext(injectArnConfig);

  const scope: ArnConfigRef = inject(ARN_CONFIG_SCOPE);

  if (key === undefined || own === undefined) {
    return scope;
  }

  const inherited = scope[key];

  return computed(() => own() ?? inherited());
}

/**
 * Internal (exported as `ɵinjectArnDefault`): the look of a library component. The value of
 * `own()` when it gives one, else the component default in effect here, which is already filled
 * from the global `size` and the library default. Must be called in an injection context.
 *
 * @example
 * readonly size = input<ArnSize>();
 * protected readonly resolvedSize = ɵinjectArnDefault('button', 'size', this.size);
 */
export function injectArnDefault<
  C extends keyof ArnResolvedComponentDefaults,
  K extends keyof ArnResolvedComponentDefaults[C],
>(
  component: C,
  key: K,
  own: () => ArnResolvedComponentDefaults[C][K] | undefined,
): Signal<ArnResolvedComponentDefaults[C][K]> {
  assertInInjectionContext(injectArnDefault);

  const defaults = inject(ARN_CONFIG_SCOPE).defaults;

  return computed(() => own() ?? defaults()[component][key]);
}

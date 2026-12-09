import type {
  ArnBadgeVariant,
  ArnButtonVariant,
  ArnComponentDefaults,
  ArnResolvedComponentDefaults,
  ArnResolvedConfig,
  ArnSize,
} from './config.types';

/**
 * The single place for library defaults. `locale` comes from Angular `LOCALE_ID`, `direction`
 * from the nearest `Directionality`, `messages` from `DEFAULT_MESSAGES` and `Intl` (see
 * `config.scope.ts`, `messages.ts`), `defaults` from `resolveDefaults` below.
 */
export const DEFAULT_CONFIG: Omit<
  ArnResolvedConfig,
  'direction' | 'locale' | 'messages' | 'defaults'
> = {
  size: 'md',
  density: 'comfortable',
  colorScheme: 'system',
  ripple: false,
  forms: { showErrorsOn: 'touched' },
};

/** The library's variants; the component sizes have no default of their own (the global `size`). */
export const DEFAULT_VARIANTS: { button: ArnButtonVariant; badge: ArnBadgeVariant } = {
  button: 'default',
  badge: 'default',
};

/**
 * Fills the merged component defaults of a level: a value not given comes from that level's own
 * `size` (sizes) or from `DEFAULT_VARIANTS` (variants).
 */
export function resolveDefaults(
  overrides: ArnComponentDefaults,
  size: ArnSize,
): ArnResolvedComponentDefaults {
  return {
    button: {
      size: overrides.button?.size ?? size,
      variant: overrides.button?.variant ?? DEFAULT_VARIANTS.button,
    },
    badge: { variant: overrides.badge?.variant ?? DEFAULT_VARIANTS.badge },
    input: { size: overrides.input?.size ?? size },
  };
}

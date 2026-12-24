import type {
  ArnBadgeVariant,
  ArnButtonVariant,
  ArnInputVariant,
  ArnSeverity,
} from '../look.types';
import type {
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

/** The library's look; the component sizes have no default of their own (the global `size`). */
export const DEFAULT_LOOK: {
  button: { severity: ArnSeverity; variant: ArnButtonVariant };
  badge: { severity: ArnSeverity; variant: ArnBadgeVariant };
  input: { variant: ArnInputVariant };
} = {
  button: { severity: 'primary', variant: 'solid' },
  badge: { severity: 'primary', variant: 'solid' },
  input: { variant: 'outline' },
};

/**
 * Fills the merged component defaults of a level: a value not given comes from that level's own
 * `size` (sizes) or from `DEFAULT_LOOK` (severities and variants).
 */
export function resolveDefaults(
  overrides: ArnComponentDefaults,
  size: ArnSize,
): ArnResolvedComponentDefaults {
  return {
    button: {
      size: overrides.button?.size ?? size,
      severity: overrides.button?.severity ?? DEFAULT_LOOK.button.severity,
      variant: overrides.button?.variant ?? DEFAULT_LOOK.button.variant,
    },
    badge: {
      severity: overrides.badge?.severity ?? DEFAULT_LOOK.badge.severity,
      variant: overrides.badge?.variant ?? DEFAULT_LOOK.badge.variant,
    },
    input: {
      size: overrides.input?.size ?? size,
      variant: overrides.input?.variant ?? DEFAULT_LOOK.input.variant,
    },
  };
}

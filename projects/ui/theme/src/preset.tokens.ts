import type { ArnBadgeVariant, ArnButtonVariant, ArnSize } from '@arn-ng/ui/core';

/*
 * The one source of truth of the preset: every key the preset accepts and the kind of value it
 * takes. The types (preset.types.ts) are derived from these maps and the CSS name is derived from
 * the key (camelCase → kebab-case), so a key cannot point at a name the maps do not list.
 * preset.coverage.spec.ts checks every name against theme.css and the component stylesheets.
 */

/** color: a string or { light, dark }; value: a string; weight: a string or a number. */
export type PresetKind = 'color' | 'value' | 'weight';

/** The semantic colors of theme.css (each one is light-dark() there), named without --arn-. */
export const SEMANTIC_COLORS = {
  background: 'color',
  foreground: 'color',
  card: 'color',
  cardForeground: 'color',
  popover: 'color',
  popoverForeground: 'color',
  primary: 'color',
  primaryForeground: 'color',
  secondary: 'color',
  secondaryForeground: 'color',
  muted: 'color',
  mutedForeground: 'color',
  accent: 'color',
  accentForeground: 'color',
  destructive: 'color',
  destructiveForeground: 'color',
  success: 'color',
  successForeground: 'color',
  warning: 'color',
  warningForeground: 'color',
  info: 'color',
  infoForeground: 'color',
  border: 'color',
  input: 'color',
  ring: 'color',
} as const satisfies Record<string, 'color'>;

/** The semantic scale tokens a preset may set. */
export const SEMANTIC_SCALE = {
  radius: 'value',
  spacing: 'value',
  fontSans: 'value',
  fontMono: 'value',
} as const satisfies Record<string, 'value'>;

/** Sizes; the record makes the compiler check that every ArnSize is listed, and nothing else. */
const SIZE_SET = { xs: true, sm: true, md: true, lg: true, xl: true } as const satisfies Record<
  ArnSize,
  true
>;

export const SIZES = Object.keys(SIZE_SET) as readonly ArnSize[];

/** --arn-control-<property>-<size> */
export const CONTROL_PROPS = {
  height: 'value',
  paddingInline: 'value',
  fontSize: 'value',
  iconSize: 'value',
  gap: 'value',
} as const satisfies Record<string, 'value'>;

const BUTTON_VARIANT_SET = {
  default: true,
  secondary: true,
  destructive: true,
  outline: true,
  ghost: true,
  link: true,
} as const satisfies Record<ArnButtonVariant, true>;

const BADGE_VARIANT_SET = {
  default: true,
  secondary: true,
  destructive: true,
  success: true,
  warning: true,
  info: true,
  outline: true,
} as const satisfies Record<ArnBadgeVariant, true>;

export const BUTTON_VARIANTS = Object.keys(BUTTON_VARIANT_SET) as readonly ArnButtonVariant[];
export const BADGE_VARIANTS = Object.keys(BADGE_VARIANT_SET) as readonly ArnBadgeVariant[];

/** --arn-button-<variant>-<property>: colors only, under a variant (decisions 2026-12). */
export const BUTTON_VARIANT_PROPS = {
  bg: 'color',
  fg: 'color',
  borderColor: 'color',
  bgHover: 'color',
  bgActive: 'color',
} as const satisfies Record<string, 'color'>;

/** --arn-badge-<variant>-<property> */
export const BADGE_VARIANT_PROPS = {
  bg: 'color',
  fg: 'color',
  borderColor: 'color',
  bgHover: 'color',
} as const satisfies Record<string, 'color'>;

/** The tokens of the components without variants: the ones that do not depend on the size. */
export const INPUT = {
  bg: 'color',
  fg: 'color',
  borderColor: 'color',
  borderColorInvalid: 'color',
  placeholderColor: 'color',
  ringColor: 'color',
  radius: 'value',
} as const satisfies Record<string, PresetKind>;

export const INPUT_GROUP = {
  bg: 'color',
  borderColor: 'color',
  addonColor: 'color',
  ringColor: 'color',
  radius: 'value',
  spinnerDuration: 'value',
} as const satisfies Record<string, PresetKind>;

export const CHECKBOX = {
  borderColor: 'color',
  borderColorInvalid: 'color',
  checkedBg: 'color',
  checkedFg: 'color',
  ringColor: 'color',
  radius: 'value',
} as const satisfies Record<string, PresetKind>;

export const FIELD = {
  gap: 'value',
  labelColor: 'color',
  labelFontSize: 'value',
  labelFontWeight: 'weight',
  hintColor: 'color',
  hintFontSize: 'value',
  errorColor: 'color',
  requiredColor: 'color',
} as const satisfies Record<string, PresetKind>;

/** The components without variants, by preset key, with their CSS name (--arn-<name>-…). */
export const FLAT_COMPONENTS = {
  input: { name: 'input', props: INPUT },
  inputGroup: { name: 'input-group', props: INPUT_GROUP },
  checkbox: { name: 'checkbox', props: CHECKBOX },
  field: { name: 'field', props: FIELD },
} as const;

/** The components with variants. radius is the one key outside a variant. */
export const VARIANT_COMPONENTS = {
  button: { name: 'button', variants: BUTTON_VARIANTS, props: BUTTON_VARIANT_PROPS },
  badge: { name: 'badge', variants: BADGE_VARIANTS, props: BADGE_VARIANT_PROPS },
} as const;

/** --arn-z-<key>: integers. */
export const Z_INDEX = {
  overlay: true,
  dropdown: true,
  popover: true,
  modal: true,
  toast: true,
  tooltip: true,
} as const;

/** camelCase → kebab-case: borderColorInvalid → border-color-invalid. */
export function kebab(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

/**
 * The tokens of theme.css that derive from a semantic token, with the tokens each one reads. The
 * reference graph follows them, so `semantic.radius: 'var(--arn-radius-lg)'` is seen as a loop.
 */
export const LIBRARY_DERIVED: Readonly<Record<string, readonly string[]>> = {
  '--arn-radius-sm': ['--arn-radius'],
  '--arn-radius-md': ['--arn-radius'],
  '--arn-radius-lg': ['--arn-radius'],
  '--arn-radius-xl': ['--arn-radius'],
  '--arn-radius-2xl': ['--arn-radius'],
  '--arn-radius-3xl': ['--arn-radius'],
  '--arn-radius-4xl': ['--arn-radius'],
};

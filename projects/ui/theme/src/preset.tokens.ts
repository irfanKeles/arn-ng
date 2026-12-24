import type {
  ArnBadgeVariant,
  ArnButtonVariant,
  ArnInputVariant,
  ArnSeverity,
  ArnSize,
} from '@arn-ng/ui/core';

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

const SEVERITY_SET = {
  primary: true,
  secondary: true,
  success: true,
  info: true,
  warning: true,
  destructive: true,
} as const satisfies Record<ArnSeverity, true>;

export const SEVERITIES = Object.keys(SEVERITY_SET) as readonly ArnSeverity[];

/** The same properties under every severity. */
const perSeverity = <T extends Readonly<Record<string, 'color'>>>(
  props: T,
): Readonly<Record<ArnSeverity, T>> =>
  Object.fromEntries(SEVERITIES.map((severity) => [severity, props])) as Record<ArnSeverity, T>;

/**
 * --arn-button-<severity>-<property>: color is what outline, ghost and link are painted with (and
 * solid, without a bg); the rest is solid only (decisions 2026-12, "Renk token'ları iki eksende").
 */
export const BUTTON_SEVERITY_PROPS = {
  color: 'color',
  bg: 'color',
  fg: 'color',
  bgHover: 'color',
  bgActive: 'color',
} as const satisfies Record<string, 'color'>;

/** --arn-button-<variant>-<property>: in every severity. */
export const BUTTON_VARIANT_PROPS = {
  outline: { bg: 'color', borderColor: 'color', bgHover: 'color', bgActive: 'color' },
  ghost: { bg: 'color', bgHover: 'color', bgActive: 'color' },
} as const satisfies Partial<Record<ArnButtonVariant, Record<string, 'color'>>>;

/** --arn-badge-<severity>-<property> */
export const BADGE_SEVERITY_PROPS = {
  color: 'color',
  bg: 'color',
  fg: 'color',
  bgHover: 'color',
} as const satisfies Record<string, 'color'>;

/** --arn-badge-<variant>-<property> */
export const BADGE_VARIANT_PROPS = {
  outline: { bg: 'color', borderColor: 'color', bgHover: 'color' },
  soft: { borderColor: 'color' },
} as const satisfies Partial<Record<ArnBadgeVariant, Record<string, 'color'>>>;

/** The tokens of the components without a severity: the ones that do not depend on the size. */
export const INPUT = {
  bg: 'color',
  fg: 'color',
  borderColor: 'color',
  borderColorInvalid: 'color',
  placeholderColor: 'color',
  ringColor: 'color',
  radius: 'value',
} as const satisfies Record<string, PresetKind>;

/** --arn-input-<variant>-<property>; an input group reads it too. */
export const INPUT_VARIANT_PROPS = {
  filled: { bg: 'color' },
} as const satisfies Partial<Record<ArnInputVariant, Record<string, 'color'>>>;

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

export const SELECT = {
  bg: 'color',
  fg: 'color',
  borderColor: 'color',
  borderColorInvalid: 'color',
  placeholderColor: 'color',
  ringColor: 'color',
  radius: 'value',
  iconColor: 'color',
  spinnerDuration: 'value',
  panelBg: 'color',
  panelFg: 'color',
  panelBorderColor: 'color',
  panelRadius: 'value',
  panelShadow: 'value',
  panelMaxInlineSize: 'value',
  panelMaxBlockSize: 'value',
  optionActiveBg: 'color',
  optionActiveFg: 'color',
  optionRadius: 'value',
  groupColor: 'color',
} as const satisfies Record<string, PresetKind>;

/** --arn-select-<variant>-<property>; without it the select reads the input's. */
export const SELECT_VARIANT_PROPS = {
  filled: { bg: 'color' },
} as const satisfies Partial<Record<ArnInputVariant, Record<string, 'color'>>>;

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

/** The one key of button and badge outside a severity or a variant. */
const LOOK = { radius: 'value' } as const satisfies Record<string, PresetKind>;

export interface ComponentSpec {
  readonly name: string;
  /** The keys directly under the component. */
  readonly props: Readonly<Record<string, PresetKind>>;
  /** The keys under a severity or a variant: colors, each group with its own properties. */
  readonly groups: Readonly<Record<string, Readonly<Record<string, 'color'>>>>;
}

/** The components by preset key, with their CSS name: --arn-<name>-[<group>-]<property>. */
export const COMPONENTS = {
  button: {
    name: 'button',
    props: LOOK,
    groups: { ...perSeverity(BUTTON_SEVERITY_PROPS), ...BUTTON_VARIANT_PROPS },
  },
  badge: {
    name: 'badge',
    props: LOOK,
    groups: { ...perSeverity(BADGE_SEVERITY_PROPS), ...BADGE_VARIANT_PROPS },
  },
  input: { name: 'input', props: INPUT, groups: INPUT_VARIANT_PROPS },
  inputGroup: { name: 'input-group', props: INPUT_GROUP, groups: {} },
  checkbox: { name: 'checkbox', props: CHECKBOX, groups: {} },
  select: { name: 'select', props: SELECT, groups: SELECT_VARIANT_PROPS },
  field: { name: 'field', props: FIELD, groups: {} },
} as const satisfies Record<string, ComponentSpec>;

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

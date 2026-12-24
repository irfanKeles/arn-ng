import type { ArnSeverity, ArnSize } from '@arn-ng/ui/core';
import type {
  BADGE_SEVERITY_PROPS,
  BADGE_VARIANT_PROPS,
  BUTTON_SEVERITY_PROPS,
  BUTTON_VARIANT_PROPS,
  CHECKBOX,
  CONTROL_PROPS,
  FIELD,
  INPUT,
  INPUT_GROUP,
  INPUT_VARIANT_PROPS,
  PresetKind,
  SELECT,
  SELECT_VARIANT_PROPS,
  SEMANTIC_COLORS,
  SEMANTIC_SCALE,
  Z_INDEX,
} from './preset.tokens';

/**
 * A color: one value for both schemes, or one per scheme (written as `light-dark(light, dark)`).
 * A value may refer to a semantic token (`'{primary}'` → `var(--arn-primary)`) or to a leaf of
 * `extend` (`'{brand.accent}'` → `var(--app-brand-accent)`).
 */
export type ArnPresetColor = string | { readonly light: string; readonly dark: string };

interface KindValue {
  readonly color: ArnPresetColor;
  readonly value: string;
  readonly weight: string | number;
}

type Props<T extends Readonly<Record<string, PresetKind>>> = {
  readonly [K in keyof T]?: KindValue[T[K]];
};

/** The semantic colors and scale of theme.css (`--arn-primary`, `--arn-radius` …). */
export type ArnPresetSemantic = Props<typeof SEMANTIC_COLORS> & Props<typeof SEMANTIC_SCALE>;

/** `--arn-control-<property>-<size>`: the shared dimensions of a control per size. */
export type ArnPresetControl = {
  readonly [K in keyof typeof CONTROL_PROPS]?: Readonly<Partial<Record<ArnSize, string>>>;
};

/**
 * One button severity: `--arn-button-<severity>-<property>`. `color` paints outline, ghost and link
 * (and solid, without a `bg`); `bg`, `fg`, `bgHover` and `bgActive` are the solid button.
 */
export type ArnPresetButtonSeverity = Props<typeof BUTTON_SEVERITY_PROPS>;

/** The outline button, in every severity: `--arn-button-outline-<property>`. */
export type ArnPresetButtonOutline = Props<(typeof BUTTON_VARIANT_PROPS)['outline']>;

/** The ghost button, in every severity: `--arn-button-ghost-<property>`. */
export type ArnPresetButtonGhost = Props<(typeof BUTTON_VARIANT_PROPS)['ghost']>;

/** Colors only under a severity or a variant; `radius` is the one token outside them. */
export type ArnPresetButton = Readonly<Partial<Record<ArnSeverity, ArnPresetButtonSeverity>>> & {
  readonly outline?: ArnPresetButtonOutline;
  readonly ghost?: ArnPresetButtonGhost;
  readonly radius?: string;
};

/**
 * One badge severity: `--arn-badge-<severity>-<property>`. `color` paints soft and outline (and
 * solid, without a `bg`); `bg`, `fg` and `bgHover` are the solid badge.
 */
export type ArnPresetBadgeSeverity = Props<typeof BADGE_SEVERITY_PROPS>;

/** The outline badge, in every severity: `--arn-badge-outline-<property>`. */
export type ArnPresetBadgeOutline = Props<(typeof BADGE_VARIANT_PROPS)['outline']>;

/** The soft badge, in every severity: `--arn-badge-soft-border-color`. */
export type ArnPresetBadgeSoft = Props<(typeof BADGE_VARIANT_PROPS)['soft']>;

export type ArnPresetBadge = Readonly<Partial<Record<ArnSeverity, ArnPresetBadgeSeverity>>> & {
  readonly outline?: ArnPresetBadgeOutline;
  readonly soft?: ArnPresetBadgeSoft;
  readonly radius?: string;
};

/** The filled input and input group: `--arn-input-filled-bg`. */
export type ArnPresetInputFilled = Props<(typeof INPUT_VARIANT_PROPS)['filled']>;

export type ArnPresetInput = Props<typeof INPUT> & { readonly filled?: ArnPresetInputFilled };
export type ArnPresetInputGroup = Props<typeof INPUT_GROUP>;
export type ArnPresetCheckbox = Props<typeof CHECKBOX>;

/** The filled select: `--arn-select-filled-bg`. */
export type ArnPresetSelectFilled = Props<(typeof SELECT_VARIANT_PROPS)['filled']>;

/** The trigger and the panel of a select; a trigger token not given falls back to the input's. */
export type ArnPresetSelect = Props<typeof SELECT> & { readonly filled?: ArnPresetSelectFilled };
export type ArnPresetField = Props<typeof FIELD>;

export interface ArnPresetComponents {
  readonly button?: ArnPresetButton;
  readonly badge?: ArnPresetBadge;
  readonly input?: ArnPresetInput;
  readonly inputGroup?: ArnPresetInputGroup;
  readonly checkbox?: ArnPresetCheckbox;
  readonly select?: ArnPresetSelect;
  readonly field?: ArnPresetField;
}

/** `--arn-z-<layer>`, integers. `overlay` is the CDK overlay container against the page. */
export type ArnPresetZIndex = { readonly [K in keyof typeof Z_INDEX]?: number };

/**
 * A free tree written as `--app-<path>` (camelCase → kebab-case): `{ brand: { accent } }` →
 * `--app-brand-accent`. An object with exactly `light` and `dark`, both strings, is a color;
 * any other object is a subtree.
 */
export interface ArnPresetExtend {
  readonly [name: string]: ArnPresetColor | number | ArnPresetExtend;
}

/** A theme written in TypeScript. Every field is optional; see `defineArnPreset`. */
export interface ArnPreset {
  readonly semantic?: ArnPresetSemantic;
  readonly control?: ArnPresetControl;
  readonly components?: ArnPresetComponents;
  readonly zIndex?: ArnPresetZIndex;
  readonly extend?: ArnPresetExtend;
}

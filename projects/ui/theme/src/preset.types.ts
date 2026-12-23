import type { ArnBadgeVariant, ArnButtonVariant, ArnSize } from '@arn-ng/ui/core';
import type {
  BADGE_VARIANT_PROPS,
  BUTTON_VARIANT_PROPS,
  CHECKBOX,
  CONTROL_PROPS,
  FIELD,
  INPUT,
  INPUT_GROUP,
  PresetKind,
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

/** The colors of one button variant: `--arn-button-<variant>-<property>`. */
export type ArnPresetButtonVariant = Props<typeof BUTTON_VARIANT_PROPS>;

/** Colors only under a variant; `radius` is the one token outside a variant. */
export type ArnPresetButton = Readonly<
  Partial<Record<ArnButtonVariant, ArnPresetButtonVariant>>
> & {
  readonly radius?: string;
};

/** The colors of one badge variant: `--arn-badge-<variant>-<property>`. */
export type ArnPresetBadgeVariant = Props<typeof BADGE_VARIANT_PROPS>;

export type ArnPresetBadge = Readonly<Partial<Record<ArnBadgeVariant, ArnPresetBadgeVariant>>> & {
  readonly radius?: string;
};

export type ArnPresetInput = Props<typeof INPUT>;
export type ArnPresetInputGroup = Props<typeof INPUT_GROUP>;
export type ArnPresetCheckbox = Props<typeof CHECKBOX>;
export type ArnPresetField = Props<typeof FIELD>;

export interface ArnPresetComponents {
  readonly button?: ArnPresetButton;
  readonly badge?: ArnPresetBadge;
  readonly input?: ArnPresetInput;
  readonly inputGroup?: ArnPresetInputGroup;
  readonly checkbox?: ArnPresetCheckbox;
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

import type { ArnButtonVariant } from '@arn-ng/ui/button';
import type { DocsApiInput, DocsApiSlot, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Button page. The page spec checks them against ArnButton
// (apiMismatches) and against the button's stylesheet (componentTokenMismatches).

export const BUTTON_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'variant',
    type: "'default' | 'secondary' | 'destructive' | 'outline' | 'ghost' | 'link'",
    default: 'undefined',
    description:
      "The look of the button. Not given, it comes from defaults.button.variant of the configuration, else 'default'. link has no fill and is underlined only on hover and press: not a fit for a link inside running text.",
  },
  {
    name: 'size',
    type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
    default: 'undefined',
    description:
      'Height, padding, font and icon size. Not given, it comes from defaults.button.size of the configuration, else the size configuration, md by default.',
  },
  {
    name: 'iconOnly',
    type: 'boolean',
    default: 'false',
    description: 'A square button for a single icon. Give it a name with aria-label.',
  },
  {
    name: 'round',
    type: 'boolean',
    default: 'false',
    description: 'Fully round corners: a circle with iconOnly, a pill with a label.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    default: 'false',
    description:
      'The native disabled attribute on <button>. On <a>: aria-disabled="true", out of the tab order, and clicks are cancelled.',
  },
  {
    name: 'ripple',
    type: 'boolean',
    default: 'undefined',
    description:
      'The arnRipple wave. An empty attribute or true turns it on, false off; not given, it follows the ripple configuration.',
  },
  {
    name: 'rippleColor',
    type: 'string',
    description: 'The color of the wave, used as given. Without it, --arn-ripple-color applies.',
  },
  {
    name: 'rippleCentered',
    type: 'boolean',
    default: 'false',
    description: 'Starts the wave from the center of the button instead of the pointer.',
  },
];

export const BUTTON_SLOTS: readonly DocsApiSlot[] = [
  {
    name: 'Default content',
    description: 'The label and icons, in order. An <svg> takes the icon size of the button.',
  },
  {
    name: '[arnButtonBadge]',
    description:
      'An element placed on the top inline-end corner, ringed with the background and hidden while empty; usually <arn-badge arnButtonBadge>, which hides itself from assistive technology.',
  },
];

const height = (size: string): string =>
  `max(var(--arn-control-min-size), calc(var(--arn-control-height-${size}) * var(--arn-density)))`;

export const BUTTON_SIZE_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-button-height',
    default: height('<size>'),
    description: 'The height. Density applies; never below 24px.',
  },
  {
    name: '--arn-button-padding-inline',
    default: 'calc(var(--arn-control-padding-inline-<size>) * var(--arn-density))',
    description: 'The inline padding. Density applies; 0 with iconOnly.',
  },
  {
    name: '--arn-button-font-size',
    default: 'var(--arn-control-font-size-<size>)',
    description: 'The font size. Density does not apply.',
  },
  {
    name: '--arn-button-icon-size',
    default: 'var(--arn-control-icon-size-<size>)',
    description: 'The width and height of an <svg> inside the button.',
  },
  {
    name: '--arn-button-gap',
    default: 'var(--arn-control-gap-<size>)',
    description: 'The space between icon and label.',
  },
  {
    name: '--arn-button-radius',
    default: 'calc(var(--arn-radius) * 0.8)',
    description: 'The corner radius. round uses --arn-radius-full instead.',
  },
];

/**
 * The general color tokens: each wins over the variant tokens below. `<variant>` is the button's
 * variant; its own token holds the library value as the fallback.
 */
export const BUTTON_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-button-bg',
    default: 'var(--arn-button-<variant>-bg, …)',
    description:
      'The fill of every variant. In default, secondary and destructive the hover and active fills derive from it.',
  },
  {
    name: '--arn-button-fg',
    default: 'var(--arn-button-<variant>-fg, …)',
    description: 'The text of every variant.',
  },
  {
    name: '--arn-button-border-color',
    default: 'var(--arn-button-<variant>-border-color, …)',
    description: 'The 1px border every variant has.',
  },
  {
    name: '--arn-button-bg-hover',
    default: 'var(--arn-button-<variant>-bg-hover, …)',
    description:
      'The fill under a hovering pointer, only where the device can hover, in every variant.',
  },
  {
    name: '--arn-button-bg-active',
    default: 'var(--arn-button-<variant>-bg-active, …)',
    description: 'The fill while pressed, with a pointer or by touch, in every variant.',
  },
  {
    name: '--arn-button-ring-color',
    default: 'var(--arn-ring)',
    description: 'The 3px focus ring. destructive: --arn-destructive.',
  },
];

/** One variant's colors: the library values, read when neither the general token nor this is set. */
interface VariantColors {
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
  readonly hover: string;
  readonly active: string;
  /** Hover and active derive from the fill in effect (<bg>). */
  readonly derived: boolean;
  /** How the text changes under a hovering pointer and while pressed, if it does. */
  readonly fgNote?: string;
}

function variantTokens(variant: ArnButtonVariant, colors: VariantColors): readonly DocsApiToken[] {
  const token = (property: string): string => `--arn-button-${variant}-${property}`;
  const state = colors.derived
    ? 'Without it, derived from <bg>, the fill in effect.'
    : 'Not derived from the fill: give it too when you change the fill.';

  return [
    { name: token('bg'), default: colors.bg, description: 'The fill.' },
    {
      name: token('fg'),
      default: colors.fg,
      description: colors.fgNote ? `The text. ${colors.fgNote}` : 'The text.',
    },
    { name: token('border-color'), default: colors.border, description: 'The 1px border.' },
    {
      name: token('bg-hover'),
      default: colors.hover,
      description: `The fill under a hovering pointer. ${state}`,
    },
    {
      name: token('bg-active'),
      default: colors.active,
      description: `The fill while pressed. ${state}`,
    },
  ];
}

const ACCENT_ACTIVE = 'color-mix(in oklab, var(--arn-accent), var(--arn-accent-foreground) 10%)';
const ACCENT_TEXT =
  'Without it, the text is --arn-accent-foreground under a hovering pointer and while pressed.';

/** One Styling table per variant, in the order of the variant input's type. */
export const BUTTON_VARIANT_TOKENS: readonly {
  readonly variant: ArnButtonVariant;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    variant: 'default',
    rows: variantTokens('default', {
      bg: 'var(--arn-primary)',
      fg: 'var(--arn-primary-foreground)',
      border: 'transparent',
      hover: 'color-mix(in oklab, <bg> 90%, transparent)',
      active: 'color-mix(in oklab, <bg> 80%, transparent)',
      derived: true,
    }),
  },
  {
    variant: 'secondary',
    rows: variantTokens('secondary', {
      bg: 'var(--arn-secondary)',
      fg: 'var(--arn-secondary-foreground)',
      border: 'transparent',
      hover: 'color-mix(in oklab, <bg> 80%, transparent)',
      active: 'color-mix(in oklab, <bg>, var(--arn-secondary-foreground) 10%)',
      derived: true,
    }),
  },
  {
    variant: 'destructive',
    rows: variantTokens('destructive', {
      bg: 'light-dark(var(--arn-destructive), color-mix(in oklab, var(--arn-destructive) 60%, var(--arn-background)))',
      fg: 'var(--arn-destructive-foreground)',
      border: 'transparent',
      hover:
        'light-dark(color-mix(in oklab, <bg> 92%, var(--arn-black)), color-mix(in oklab, <bg> 83.3333%, var(--arn-background)))',
      active:
        'light-dark(color-mix(in oklab, <bg> 84%, var(--arn-black)), color-mix(in oklab, <bg> 66.6667%, var(--arn-background)))',
      derived: true,
    }),
  },
  {
    variant: 'outline',
    rows: variantTokens('outline', {
      bg: 'var(--arn-background)',
      fg: 'var(--arn-foreground)',
      border: 'var(--arn-border)',
      hover: 'var(--arn-accent)',
      active: ACCENT_ACTIVE,
      derived: false,
      fgNote: ACCENT_TEXT,
    }),
  },
  {
    variant: 'ghost',
    rows: variantTokens('ghost', {
      bg: 'transparent',
      fg: 'var(--arn-foreground)',
      border: 'transparent',
      hover: 'var(--arn-accent)',
      active: ACCENT_ACTIVE,
      derived: false,
      fgNote: ACCENT_TEXT,
    }),
  },
  {
    variant: 'link',
    rows: variantTokens('link', {
      bg: 'transparent',
      fg: 'var(--arn-primary)',
      border: 'transparent',
      hover: 'transparent',
      active: 'transparent',
      derived: false,
    }),
  },
];

export const BUTTON_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Enter',
      cells: [{ text: 'Activates the button or follows the link.', code: false }],
    },
    {
      name: 'Space',
      cells: [{ text: 'Activates a <button>. A link does not react to Space.', code: false }],
    },
    {
      name: 'Tab',
      cells: [
        { text: 'Moves focus to the button. A disabled button or link is skipped.', code: false },
      ],
    },
  ],
};

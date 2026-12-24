import type { ArnButtonVariant, ArnSeverity } from '@arn-ng/ui/button';
import type { DocsApiInput, DocsApiSlot, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Button page. The page spec checks them against ArnButton
// (apiMismatches) and against the button's stylesheet (componentTokenMismatches).

export const BUTTON_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'severity',
    type: "'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'destructive'",
    default: 'undefined',
    description:
      "What the button means: its color, in every variant. Not given, it comes from defaults.button.severity of the configuration, else 'primary'.",
  },
  {
    name: 'variant',
    type: "'solid' | 'outline' | 'ghost' | 'link'",
    default: 'undefined',
    description:
      "How the color is drawn. Not given, it comes from defaults.button.variant of the configuration, else 'solid'. link has no fill and is underlined only on hover and press: not a fit for a link inside running text.",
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
 * The general color tokens: each wins over the severity and variant tokens below. `<severity>` is
 * the button's severity; its own token holds the library value as the fallback.
 */
export const BUTTON_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-button-color',
    default: 'var(--arn-button-<severity>-color, …)',
    description:
      'One color for the whole button: the fill of solid, the text, border and hover of the others. Used as it is in both color schemes: give light-dark(light, dark). It does not set the text of solid: give --arn-button-fg too.',
  },
  {
    name: '--arn-button-bg',
    default: 'var(--arn-button-color, …)',
    description:
      'The fill of every variant. In solid the hover and active fills derive from it. outline and ghost: else their own bg token.',
  },
  {
    name: '--arn-button-fg',
    default: 'var(--arn-button-<severity>-fg, …)',
    description: 'The text of every variant. Without it, outline, ghost and link use <color>.',
  },
  {
    name: '--arn-button-border-color',
    default: 'transparent',
    description:
      'The 1px border every variant has. outline: else --arn-button-outline-border-color.',
  },
  {
    name: '--arn-button-bg-hover',
    default: 'var(--arn-button-<severity>-bg-hover, …)',
    description:
      'The fill under a hovering pointer, only where the device can hover, in every variant. outline and ghost: else their own bg-hover token.',
  },
  {
    name: '--arn-button-bg-active',
    default: 'var(--arn-button-<severity>-bg-active, …)',
    description:
      'The fill while pressed, with a pointer or by touch, in every variant. outline and ghost: else their own bg-active token.',
  },
  {
    name: '--arn-button-ring-color',
    default: 'var(--arn-ring)',
    description:
      'The 3px focus ring. success, info, warning, destructive: --arn-<severity>. It does not follow --arn-button-color.',
  },
];

/** One severity's colors: the library values, read when no token of a stronger step is set. */
interface SeverityColors {
  readonly color: string;
  readonly bg: string;
  readonly hover: string;
  readonly active: string;
  readonly colorNote?: string;
}

function severityTokens(
  severity: ArnSeverity,
  { color, bg, hover, active, colorNote }: SeverityColors,
): readonly DocsApiToken[] {
  const token = (property: string): string => `--arn-button-${severity}-${property}`;

  return [
    {
      name: token('color'),
      default: color,
      description:
        colorNote ??
        'The color of the severity: the text, border and hover of outline, ghost and link, and the fill of solid.',
    },
    { name: token('bg'), default: bg, description: 'The fill of solid.' },
    {
      name: token('fg'),
      default: `var(--arn-${severity}-foreground)`,
      description: 'The text of solid.',
    },
    {
      name: token('bg-hover'),
      default: hover,
      description:
        'The fill of solid under a hovering pointer. Without it, derived from <bg>, the fill in effect.',
    },
    {
      name: token('bg-active'),
      default: active,
      description: 'The fill of solid while pressed. Without it, derived from <bg>.',
    },
  ];
}

/** The four tones: the same pattern (decisions 2026-12, "Durum renkleri"). */
const TONED = ['success', 'info', 'warning', 'destructive'] as const;

const toned = (severity: (typeof TONED)[number]): SeverityColors => ({
  color: `var(--arn-${severity})`,
  bg: 'light-dark(<color>, color-mix(in oklab, <color> 60%, var(--arn-background)))',
  hover:
    'light-dark(color-mix(in oklab, <bg> 92%, var(--arn-black)), color-mix(in oklab, <bg> 83.3333%, var(--arn-background)))',
  active:
    'light-dark(color-mix(in oklab, <bg> 84%, var(--arn-black)), color-mix(in oklab, <bg> 66.6667%, var(--arn-background)))',
});

/** One Styling table per severity, in the order of the severity input's type. */
export const BUTTON_SEVERITY_TOKENS: readonly {
  readonly severity: ArnSeverity;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    severity: 'primary',
    rows: severityTokens('primary', {
      color: 'var(--arn-primary)',
      bg: '<color>',
      hover: 'color-mix(in oklab, <bg> 90%, transparent)',
      active: 'color-mix(in oklab, <bg> 80%, transparent)',
    }),
  },
  {
    severity: 'secondary',
    rows: severityTokens('secondary', {
      color: 'none',
      colorNote:
        'None: outline, ghost and link are neutral (--arn-foreground, --arn-border, --arn-accent). Set, it colors them as any other severity. The fill of solid does not follow it.',
      bg: 'var(--arn-secondary)',
      hover: 'color-mix(in oklab, <bg> 80%, transparent)',
      active: 'color-mix(in oklab, <bg>, var(--arn-secondary-foreground) 10%)',
    }),
  },
  ...TONED.map((severity) => ({ severity, rows: severityTokens(severity, toned(severity)) })),
];

const NEUTRAL_ACTIVE = 'color-mix(in oklab, var(--arn-accent), var(--arn-accent-foreground) 10%)';

/** The variants with tokens of their own: in every severity. solid is the severity tables. */
export const BUTTON_VARIANT_TOKENS: readonly {
  readonly variant: ArnButtonVariant;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    variant: 'outline',
    rows: [
      {
        name: '--arn-button-outline-bg',
        default: 'var(--arn-background)',
        description: 'The fill. The hover does not derive from it: give it too.',
      },
      {
        name: '--arn-button-outline-border-color',
        default: 'color-mix(in oklab, <color> 40%, transparent)',
        description: 'The 1px border. secondary: var(--arn-border).',
      },
      {
        name: '--arn-button-outline-bg-hover',
        default: 'color-mix(in oklab, <color> 10%, var(--arn-background))',
        description: 'The fill under a hovering pointer. secondary: var(--arn-accent).',
      },
      {
        name: '--arn-button-outline-bg-active',
        default: 'color-mix(in oklab, <color> 18%, var(--arn-background))',
        description: `The fill while pressed. secondary: ${NEUTRAL_ACTIVE}.`,
      },
    ],
  },
  {
    variant: 'ghost',
    rows: [
      {
        name: '--arn-button-ghost-bg',
        default: 'transparent',
        description: 'The fill. The hover does not derive from it: give it too.',
      },
      {
        name: '--arn-button-ghost-bg-hover',
        default: 'color-mix(in oklab, <color> 10%, transparent)',
        description: 'The fill under a hovering pointer. secondary: var(--arn-accent).',
      },
      {
        name: '--arn-button-ghost-bg-active',
        default: 'color-mix(in oklab, <color> 18%, transparent)',
        description: `The fill while pressed. secondary: ${NEUTRAL_ACTIVE}.`,
      },
    ],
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

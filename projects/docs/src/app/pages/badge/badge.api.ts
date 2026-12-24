import type { ArnBadgeVariant, ArnSeverity } from '@arn-ng/ui/badge';
import type { DocsApiInput, DocsApiSlot, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Badge page. The page spec checks them against ArnBadge
// (apiMismatches) and against the badge's stylesheet: the names (componentTokenMismatches) and
// the defaults, which must be the fallbacks the stylesheet writes.

export const BADGE_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'severity',
    type: "'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'destructive'",
    default: 'undefined',
    description:
      "What the badge means: its color, in every variant. Not given, it comes from defaults.badge.severity of the configuration, else 'primary'.",
  },
  {
    name: 'variant',
    type: "'solid' | 'soft' | 'outline'",
    default: 'undefined',
    description:
      "How the color is drawn. Not given, it comes from defaults.badge.variant of the configuration, else 'solid'. A link is not a variant: put arnBadge on an <a>.",
  },
  {
    name: 'count',
    type: 'number | undefined',
    default: 'undefined',
    description:
      'A count shown instead of the content. Hidden while 0 (see showZero); above max it shows as max followed by "+". A negative or fractional count hides the badge.',
  },
  {
    name: 'max',
    type: 'number',
    default: '99',
    description: 'The largest count shown as is. A whole number of 1 or more; otherwise 99.',
  },
  {
    name: 'showZero',
    type: 'boolean',
    default: 'false',
    description: 'Shows a count of 0 instead of hiding the badge.',
  },
  {
    name: 'dot',
    type: 'boolean',
    default: 'false',
    description: 'A small dot without text; neither the content nor the count shows.',
  },
  {
    name: 'label',
    type: 'string',
    description:
      'The name of a dot for assistive technology, as visually hidden text. Used in dot mode only.',
  },
  {
    name: 'indicator',
    type: 'boolean',
    default: 'false',
    description:
      'A small dot before the text, in the text color; decoration only. Not with dot or count; while loading the spinner takes its place.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description:
      'A spinner at the start, in place of the start icon; the text stays and aria-busy is set. Not on a dot.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    default: 'false',
    description:
      'On a[arnBadge]: aria-disabled="true", out of the tab order, clicks cancelled. No effect on <arn-badge>.',
  },
];

export const BADGE_SLOTS: readonly DocsApiSlot[] = [
  {
    name: 'Default content',
    description: 'The text and icons, in order. An <svg> is 12px. Not shown with count or dot.',
  },
];

export const BADGE_SIZE_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-badge-height',
    default: 'calc(var(--arn-spacing) * 5 + var(--arn-border-width) * 2)',
    description:
      'The height, 22px; also the minimum width, so a single digit is a circle. One size: density does not apply.',
  },
  {
    name: '--arn-badge-padding-inline',
    default: 'calc(var(--arn-spacing) * 2)',
    description: 'The inline padding, 8px. With a count: calc(var(--arn-spacing) * 1.5), 6px.',
  },
  {
    name: '--arn-badge-font-size',
    default: 'var(--arn-text-xs)',
    description: 'The font size, 12px, in medium weight.',
  },
  {
    name: '--arn-badge-icon-size',
    default: 'calc(var(--arn-spacing) * 3)',
    description: 'The width and height of an <svg> and of the spinner, 12px.',
  },
  {
    name: '--arn-badge-gap',
    default: 'var(--arn-spacing)',
    description: 'The space between icon and text, 4px.',
  },
  {
    name: '--arn-badge-radius',
    default: 'var(--arn-radius-full)',
    description: 'The corner radius.',
  },
  {
    name: '--arn-badge-dot-size',
    default: 'calc(var(--arn-spacing) * 2)',
    description: 'The width and height of a dot, 8px.',
  },
  {
    name: '--arn-badge-indicator-size',
    default: 'calc(var(--arn-spacing) * 1.5)',
    description: 'The width and height of the indicator, 6px, without its 2px halo.',
  },
];

/**
 * The general color tokens: each wins over the severity and variant tokens below. `<severity>` is
 * the badge's severity; its own token holds the library value as the fallback.
 */
export const BADGE_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-badge-color',
    default: 'var(--arn-badge-<severity>-color, …)',
    description:
      'One color for the whole badge: the fill of solid and of a dot, the text, border and tint of the others. Used as it is in both color schemes: give light-dark(light, dark). It does not set the text of solid: give --arn-badge-fg too.',
  },
  {
    name: '--arn-badge-bg',
    default: 'var(--arn-badge-color, …)',
    description:
      'The fill of every variant, dots included. In solid the hover of a link derives from it. outline: else --arn-badge-outline-bg.',
  },
  {
    name: '--arn-badge-fg',
    default: 'var(--arn-badge-<severity>-fg, …)',
    description: 'The text of every variant. Without it, soft and outline use <color>.',
  },
  {
    name: '--arn-badge-border-color',
    default: 'transparent',
    description:
      'The 1px border every variant has, and the ring of an outline dot. soft and outline: else their own border-color token.',
  },
  {
    name: '--arn-badge-bg-hover',
    default: 'var(--arn-badge-<severity>-bg-hover, …)',
    description:
      'The fill of a link under a hovering pointer, only where the device can hover, in every variant. soft: else 20% of <color>; outline: else --arn-badge-outline-bg-hover.',
  },
  {
    name: '--arn-badge-ring-color',
    default: 'var(--arn-ring)',
    description:
      'The 3px focus ring of a link and its border while focused. success, info, warning, destructive: --arn-<severity>. It does not follow --arn-badge-color.',
  },
];

/** One severity's colors: the library values, read when no token of a stronger step is set. */
interface SeverityColors {
  readonly color: string;
  readonly bg: string;
  readonly hover: string;
  readonly colorNote?: string;
  /** What a dot does with the bg token. */
  readonly dot: string;
}

function severityTokens(
  severity: ArnSeverity,
  { color, bg, hover, colorNote, dot }: SeverityColors,
): readonly DocsApiToken[] {
  const token = (property: string): string => `--arn-badge-${severity}-${property}`;

  return [
    {
      name: token('color'),
      default: color,
      description:
        colorNote ??
        'The color of the severity: the text, border and tint of soft and outline, the fill of solid, and the dot.',
    },
    { name: token('bg'), default: bg, description: `The fill of solid. ${dot}` },
    {
      name: token('fg'),
      default: `var(--arn-${severity}-foreground)`,
      description: 'The text of solid.',
    },
    {
      name: token('bg-hover'),
      default: hover,
      description:
        'The fill of a solid link under a hovering pointer. Without it, derived from <bg>, the fill in effect.',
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
  dot: 'Also the fill of a solid dot, whose library value is the plain <color>.',
});

/** One Styling table per severity, in the order of the severity input's type. */
export const BADGE_SEVERITY_TOKENS: readonly {
  readonly severity: ArnSeverity;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    severity: 'primary',
    rows: severityTokens('primary', {
      color: 'var(--arn-primary)',
      bg: '<color>',
      hover: 'color-mix(in oklab, <bg> 85%, var(--arn-background))',
      dot: 'Also the fill of a solid dot.',
    }),
  },
  {
    severity: 'secondary',
    rows: severityTokens('secondary', {
      color: 'none',
      colorNote:
        'None: soft and outline are neutral (--arn-secondary, --arn-foreground, --arn-border). Set, it colors them and the dot as any other severity. The fill of solid does not follow it.',
      bg: 'var(--arn-secondary)',
      hover: 'color-mix(in oklab, <bg> 85%, var(--arn-foreground))',
      dot: 'A dot does not read it: it stays --arn-muted-foreground (3:1).',
    }),
  },
  ...TONED.map((severity) => ({ severity, rows: severityTokens(severity, toned(severity)) })),
];

/** The variants with tokens of their own: in every severity. solid is the severity tables. */
export const BADGE_VARIANT_TOKENS: readonly {
  readonly variant: ArnBadgeVariant;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    variant: 'soft',
    rows: [
      {
        name: '--arn-badge-soft-border-color',
        default: 'color-mix(in oklab, <color> 40%, transparent)',
        description:
          'The 1px border; transparent gives a soft badge without one. secondary: var(--arn-border). A dot does not read it.',
      },
    ],
  },
  {
    variant: 'outline',
    rows: [
      {
        name: '--arn-badge-outline-bg',
        default: 'transparent',
        description:
          'The fill. The hover does not derive from it: give it too. A dot does not read it.',
      },
      {
        name: '--arn-badge-outline-border-color',
        default: 'color-mix(in oklab, <color> 40%, transparent)',
        description:
          'The 1px border. secondary: var(--arn-border). A dot does not read it: its ring is the plain <color>.',
      },
      {
        name: '--arn-badge-outline-bg-hover',
        default: 'color-mix(in oklab, <color> 12%, transparent)',
        description: 'The fill of a link under a hovering pointer. secondary: var(--arn-muted).',
      },
    ],
  },
];

export const BADGE_MOTION_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-badge-spinner-duration',
    default: '1s',
    description:
      'One turn of the spinner. Under reduced motion it keeps turning, three times slower.',
  },
];

export const BADGE_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Tab',
      cells: [
        {
          text: 'Moves focus to a link badge. <arn-badge> is not focusable; a disabled link is skipped.',
          code: false,
        },
      ],
    },
    {
      name: 'Enter',
      cells: [{ text: 'Follows a link badge.', code: false }],
    },
  ],
};

/** "Your own class": the three places a color can be written, side by side. */
export const BADGE_WAYS: DocsTableView = {
  caption: 'Three ways to change a color',
  columns: ['Way', 'Token', 'Changes'],
  rows: [
    {
      name: ':root in your styles',
      cells: [
        { text: '--arn-badge-primary-color', code: true },
        { text: 'Every badge of that severity, in the whole app.', code: false },
      ],
    },
    {
      name: 'A class',
      cells: [
        { text: '--arn-badge-color', code: true },
        {
          text: 'Only the badges with the class, in any severity. It wins over the other two.',
          code: false,
        },
      ],
    },
    {
      name: 'A TypeScript preset',
      cells: [
        { text: 'components.badge.primary.color', code: true },
        { text: 'The same as :root; a rule of yours outside a layer wins over it.', code: false },
      ],
    },
  ],
};

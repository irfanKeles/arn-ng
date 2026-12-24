import type { ArnBadgeVariant } from '@arn-ng/ui/badge';
import type { DocsApiInput, DocsApiSlot, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Badge page. The page spec checks them against ArnBadge
// (apiMismatches) and against the badge's stylesheet: the names (componentTokenMismatches) and
// the defaults, which must be the fallbacks the stylesheet writes.

export const BADGE_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'variant',
    type: "'default' | 'secondary' | 'destructive' | 'success' | 'warning' | 'info' | 'outline'",
    default: 'undefined',
    description:
      "The look of the badge. Not given, it comes from defaults.badge.variant of the configuration, else 'default'. A link is not a variant: put arnBadge on an <a>.",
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
];

/**
 * The general color tokens: each wins over the variant tokens below. `<variant>` is the badge's
 * variant; its own token holds the library value as the fallback.
 */
export const BADGE_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-badge-bg',
    default: 'var(--arn-badge-<variant>-bg, …)',
    description:
      'The fill of every variant, dots included. In every variant but outline the hover of a link derives from it.',
  },
  {
    name: '--arn-badge-fg',
    default: 'var(--arn-badge-<variant>-fg, …)',
    description: 'The text of every variant.',
  },
  {
    name: '--arn-badge-border-color',
    default: 'var(--arn-badge-<variant>-border-color, …)',
    description: 'The 1px border every variant has, and the ring of an outline dot.',
  },
  {
    name: '--arn-badge-bg-hover',
    default: 'var(--arn-badge-<variant>-bg-hover, …)',
    description:
      'The fill of a link under a hovering pointer, only where the device can hover, in every variant.',
  },
  {
    name: '--arn-badge-ring-color',
    default: 'var(--arn-ring)',
    description:
      'The 3px focus ring of a link and its border while focused. destructive, success, warning, info: --arn-<variant>.',
  },
];

/** One variant's colors: the library values, read when neither the general token nor this is set. */
interface VariantColors {
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
  readonly hover: string;
  /** The link hover derives from the fill in effect (<bg>). */
  readonly derived: boolean;
  /** What a dot of this variant does with the bg and border-color tokens. */
  readonly dotBg: string;
  readonly dotBorder?: string;
}

function variantTokens(variant: ArnBadgeVariant, colors: VariantColors): readonly DocsApiToken[] {
  const token = (property: string): string => `--arn-badge-${variant}-${property}`;

  return [
    { name: token('bg'), default: colors.bg, description: `The fill. ${colors.dotBg}` },
    { name: token('fg'), default: colors.fg, description: 'The text.' },
    {
      name: token('border-color'),
      default: colors.border,
      description: colors.dotBorder ? `The 1px border. ${colors.dotBorder}` : 'The 1px border.',
    },
    {
      name: token('bg-hover'),
      default: colors.hover,
      description: colors.derived
        ? 'The fill of a link under a hovering pointer. Without it, derived from <bg>, the fill in effect.'
        : 'The fill of a link under a hovering pointer. Not derived from the fill: give it too when you change the fill.',
    },
  ];
}

const NOT_ON_A_DOT = 'A dot does not read it: it stays --arn-muted-foreground (3:1).';

/** destructive and the status colors: the same pattern (decisions 2026-12, "Durum renkleri"). */
const TONED = ['destructive', 'success', 'warning', 'info'] as const;

function toned(color: (typeof TONED)[number]): VariantColors {
  return {
    bg: `light-dark(var(--arn-${color}), color-mix(in oklab, var(--arn-${color}) 60%, var(--arn-background)))`,
    fg: `var(--arn-${color}-foreground)`,
    border: 'transparent',
    hover:
      'light-dark(color-mix(in oklab, <bg> 92%, var(--arn-black)), color-mix(in oklab, <bg> 83.3333%, var(--arn-background)))',
    derived: true,
    dotBg: `Also the fill of a dot, whose library value is the plain --arn-${color}.`,
  };
}

/** One Styling table per variant, in the order of the variant input's type. */
export const BADGE_VARIANT_TOKENS: readonly {
  readonly variant: ArnBadgeVariant;
  readonly rows: readonly DocsApiToken[];
}[] = [
  {
    variant: 'default',
    rows: variantTokens('default', {
      bg: 'var(--arn-primary)',
      fg: 'var(--arn-primary-foreground)',
      border: 'transparent',
      hover: 'color-mix(in oklab, <bg> 85%, var(--arn-background))',
      derived: true,
      dotBg: 'Also the fill of a dot.',
    }),
  },
  {
    variant: 'secondary',
    rows: variantTokens('secondary', {
      bg: 'var(--arn-secondary)',
      fg: 'var(--arn-secondary-foreground)',
      border: 'transparent',
      hover: 'color-mix(in oklab, <bg> 85%, var(--arn-foreground))',
      derived: true,
      dotBg: NOT_ON_A_DOT,
    }),
  },
  ...TONED.map((variant) => ({ variant, rows: variantTokens(variant, toned(variant)) })),
  {
    variant: 'outline',
    rows: variantTokens('outline', {
      bg: 'transparent',
      fg: 'var(--arn-foreground)',
      border: 'var(--arn-border)',
      hover: 'var(--arn-muted)',
      derived: false,
      dotBg: 'A dot does not read it.',
      dotBorder: NOT_ON_A_DOT,
    }),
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

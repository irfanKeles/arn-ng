import type { DocsApiInput, DocsApiSlot, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Input group page. The page spec checks them against
// ArnInputGroup (apiMismatches) and against the group's stylesheet (componentTokenMismatches).

export const INPUT_GROUP_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'size',
    type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
    default: 'undefined',
    description:
      'Height, inline padding, gap, icon and font size of the group and the input in it. Not given, it comes from defaults.input.size of the configuration (the group has no key of its own), else the size configuration, md by default. The inputSize of the input inside has no effect.',
  },
  {
    name: 'variant',
    type: "'outline' | 'filled'",
    default: 'undefined',
    description:
      "A border only, or a neutral fill too. Not given, it comes from defaults.input.variant of the configuration (the group has no key of its own), else 'outline'. The variant of the input inside has no effect.",
  },
];

/** What goes inside the group: content projection, no templates. */
export const INPUT_GROUP_CONTENT: readonly DocsApiSlot[] = [
  {
    name: 'input[arnInput]',
    description:
      'Exactly one, directly in the group. What comes before it sits at the start, what comes after it at the end.',
  },
  {
    name: '<svg>',
    description:
      'A decorative icon, directly in the group: aria-hidden="true". Sized by the group.',
  },
  {
    name: 'Text addon',
    description:
      'Any element with text (a <span>), in --arn-muted-foreground (darker on a fill). Link it to the input with aria-describedby when it says something the label does not.',
  },
  {
    name: 'button[arnButton]',
    description:
      'An action: severity="secondary" variant="ghost" size="xs" iconOnly, type="button" and an aria-label. It keeps its own focus ring.',
  },
  {
    name: '.arn-input-group-spinner',
    description:
      'A class for an <svg> that turns while aria-busy="true" is on the input; 1s a turn, 3s under reduced motion.',
  },
];

export const INPUT_GROUP_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Tab',
      cells: [
        {
          text: 'Moves focus to the input, then to each button in the group. The group itself is not a tab stop.',
          code: false,
        },
      ],
    },
    {
      name: 'Shift + Tab',
      cells: [{ text: 'Moves focus back the same way.', code: false }],
    },
    {
      name: 'Enter or Space',
      cells: [{ text: 'On a button in the group: its action (a native button).', code: false }],
    },
  ],
};

const height = (size: string): string =>
  `max(var(--arn-control-min-size), calc(var(--arn-control-height-${size}) * var(--arn-density)))`;

export const INPUT_GROUP_SIZE_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-group-height',
    default: `var(--arn-input-height, ${height('<size>')})`,
    description: 'The height of the group. Density applies; never below 24px.',
  },
  {
    name: '--arn-input-group-padding-inline',
    default: 'calc(var(--arn-spacing) * <n> * var(--arn-density))',
    description:
      "The inline padding. <n> is 2 at xs and sm, 3 at md and lg, 4 at xl. Density applies. At the group's edge the input's box covers it; its text does not.",
  },
  {
    name: '--arn-input-group-gap',
    default: 'var(--arn-control-gap-<size>)',
    description:
      "The space between the input, the icons, the text and the buttons. The input's box covers the gap next to it, except next to a button at the group's edge; its text does not. A button at the edge has the gap on both sides.",
  },
  {
    name: '--arn-input-group-font-size',
    default: 'var(--arn-input-font-size, var(--arn-control-font-size-<size>))',
    description:
      'The font size of the input and the text addon. Density does not apply. On a touch screen ((pointer: coarse)) the input gets var(--arn-input-font-size, 1rem), so iOS Safari does not zoom in on focus.',
  },
  {
    name: '--arn-input-group-icon-size',
    default: 'var(--arn-control-icon-size-<size>)',
    description: 'The width and height of an <svg> directly in the group.',
  },
  {
    name: '--arn-input-group-radius',
    default: 'var(--arn-input-radius, calc(var(--arn-radius) * 0.8))',
    description:
      "The corner radius. The input's corners at the group's edge take it less the border width.",
  },
];

export const INPUT_GROUP_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-group-bg',
    default: 'var(--arn-input-bg, transparent)',
    description:
      'The fill, in every variant and state. Without it, read-only: var(--arn-input-bg, var(--arn-muted)); filled: var(--arn-input-bg, var(--arn-input-filled-bg, var(--arn-muted))).',
  },
  {
    name: '--arn-input-group-border-color',
    default: 'var(--arn-input-border-color, var(--arn-input))',
    description: 'The 1px border (at least 3:1 against the page in both themes).',
  },
  {
    name: '--arn-input-group-border-color-hover',
    default:
      'var(--arn-input-border-color-hover, color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground)))',
    description:
      'The border under a hovering pointer, only where the device can hover; not while the input is disabled or read-only.',
  },
  {
    name: '--arn-input-group-ring-color',
    default: 'var(--arn-input-ring-color, var(--arn-ring))',
    description:
      'The border while the input has keyboard focus and, at 50%, the 3px halo around it. A button in the group draws its own ring.',
  },
  {
    name: '--arn-input-group-border-color-invalid',
    default: 'var(--arn-input-border-color-invalid, var(--arn-destructive))',
    description:
      'The border while the input is invalid (aria-invalid="true" or :user-invalid) and, at 30%, its focus halo.',
  },
  {
    name: '--arn-input-group-addon-color',
    default: 'var(--arn-muted-foreground)',
    description:
      'The text addon and the icons. Filled: color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground)). Read-only: var(--arn-foreground) (--arn-muted-foreground on --arn-muted is below 4.5:1 in the light theme).',
  },
];

export const INPUT_GROUP_MOTION_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-group-spinner-duration',
    default: '1s',
    description: 'One turn of .arn-input-group-spinner. Three times as long under reduced motion.',
  },
];

/** The input's tokens the group reads before its own fallback: set for inputs, they reach groups. */
export const INPUT_GROUP_INPUT_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-height',
    default: height('<size>'),
    description: 'The height, read when --arn-input-group-height is not set.',
  },
  {
    name: '--arn-input-font-size',
    default: 'var(--arn-control-font-size-<size>)',
    description: 'The font size, read when --arn-input-group-font-size is not set.',
  },
  {
    name: '--arn-input-radius',
    default: 'calc(var(--arn-radius) * 0.8)',
    description: 'The corner radius.',
  },
  {
    name: '--arn-input-bg',
    default: 'transparent',
    description: 'The fill, in every variant and state.',
  },
  {
    name: '--arn-input-filled-bg',
    default: 'var(--arn-muted)',
    description: 'The fill of a filled group, read when no general fill is set.',
  },
  {
    name: '--arn-input-placeholder-color',
    default: 'var(--arn-muted-foreground)',
    description:
      'The placeholder of the input inside. On a filled or read-only group: color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground)).',
  },
  {
    name: '--arn-input-border-color',
    default: 'var(--arn-input)',
    description: 'The border.',
  },
  {
    name: '--arn-input-border-color-hover',
    default: 'color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))',
    description: 'The border on hover.',
  },
  {
    name: '--arn-input-ring-color',
    default: 'var(--arn-ring)',
    description: 'The focus border and halo.',
  },
  {
    name: '--arn-input-border-color-invalid',
    default: 'var(--arn-destructive)',
    description: 'The error border and its focus halo.',
  },
];

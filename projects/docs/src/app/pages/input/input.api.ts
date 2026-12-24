import type { DocsApiInput, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Input page. The page spec checks them against ArnInput
// (apiMismatches) and against the input's stylesheet (componentTokenMismatches).

export const INPUT_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'inputSize',
    type: "'xs' | 'sm' | 'md' | 'lg' | 'xl'",
    default: 'undefined',
    description:
      'Height, padding and font size. Not given, it comes from defaults.input.size of the configuration, else the size configuration, md by default. Not size: that is the native attribute of <input> (its width in characters), and it keeps working.',
  },
  {
    name: 'variant',
    type: "'outline' | 'filled'",
    default: 'undefined',
    description:
      "A border only, or a neutral fill too. Not given, it comes from defaults.input.variant of the configuration, else 'outline'. Inside an input group the group's variant decides the look.",
  },
];

/** The native attributes the page points out: the element handles them, the component does not. */
export const INPUT_NATIVE_ATTRIBUTES: DocsTableView = {
  caption: 'Native attributes',
  columns: ['Attribute', 'What it does here'],
  rows: [
    {
      name: 'type',
      cells: [
        {
          text: 'text, email, password or search. number, date and file have no type-specific styles yet; the base field look applies.',
          code: false,
        },
      ],
    },
    {
      name: 'required',
      cells: [
        {
          text: 'Tells assistive technology the field is required and gives the form its validation. The component has no required input of its own.',
          code: false,
        },
      ],
    },
    {
      name: 'disabled',
      cells: [{ text: 'Half opaque, not focusable, not-allowed cursor.', code: false }],
    },
    {
      name: 'readonly',
      cells: [
        {
          text: 'The --arn-muted fill (filled: a dashed border too); the value can be selected and copied.',
          code: false,
        },
      ],
    },
    {
      name: 'aria-invalid',
      cells: [
        {
          text: '"true" shows the error look. Set by your application; the component never writes it.',
          code: false,
        },
      ],
    },
    {
      name: 'aria-describedby',
      cells: [{ text: 'Links the hint or the error text to the field.', code: false }],
    },
    {
      name: 'placeholder',
      cells: [
        {
          text: 'An example of the value, in --arn-muted-foreground (darker on a filled or read-only field). Not a replacement for the label.',
          code: false,
        },
      ],
    },
  ],
};

const height = (size: string): string =>
  `max(var(--arn-control-min-size), calc(var(--arn-control-height-${size}) * var(--arn-density)))`;

export const INPUT_SIZE_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-height',
    default: height('<size>'),
    description: 'The height of an <input>. Density applies; never below 24px.',
  },
  {
    name: '--arn-input-padding-inline',
    default: 'calc(var(--arn-control-padding-inline-<size>) * var(--arn-density))',
    description: 'The inline padding. Density applies.',
  },
  {
    name: '--arn-input-font-size',
    default: 'var(--arn-control-font-size-<size>)',
    description:
      'The font size. Density does not apply. On a touch screen ((pointer: coarse)) every size is 1rem, so iOS Safari does not zoom in on focus.',
  },
  {
    name: '--arn-input-radius',
    default: 'calc(var(--arn-radius) * 0.8)',
    description: 'The corner radius.',
  },
  {
    name: '--arn-input-min-block-size',
    default: '4rem',
    description: 'The height of an empty <textarea>; it grows with its content from there.',
  },
];

export const INPUT_COLOR_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-input-bg',
    default: 'transparent',
    description:
      'The fill, in every variant and state. Without it, read-only: --arn-muted; filled: --arn-input-filled-bg.',
  },
  {
    name: '--arn-input-filled-bg',
    default: 'var(--arn-muted)',
    description: 'The fill of the filled variant, read-only included. An input group reads it too.',
  },
  {
    name: '--arn-input-fg',
    default: 'var(--arn-foreground)',
    description: 'The text.',
  },
  {
    name: '--arn-input-border-color',
    default: 'var(--arn-input)',
    description: 'The 1px border (at least 3:1 against the page in both themes).',
  },
  {
    name: '--arn-input-border-color-hover',
    default: 'color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))',
    description:
      'The border under a hovering pointer, only where the device can hover; not on a disabled or read-only field.',
  },
  {
    name: '--arn-input-placeholder-color',
    default: 'var(--arn-muted-foreground)',
    description:
      'The placeholder text. On a filled or read-only field: color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground)), at least 4.5:1 on the fill.',
  },
  {
    name: '--arn-input-ring-color',
    default: 'var(--arn-ring)',
    description:
      'The border on keyboard focus and, at 50%, the 3px halo around it. An invalid field uses its own color.',
  },
  {
    name: '--arn-input-border-color-invalid',
    default: 'var(--arn-destructive)',
    description:
      'The border of an invalid field (aria-invalid="true" or :user-invalid) and, at 30%, its focus halo.',
  },
];

export const INPUT_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Tab',
      cells: [{ text: 'Moves focus to the field. A disabled field is skipped.', code: false }],
    },
    {
      name: 'Shift + Tab',
      cells: [{ text: 'Moves focus back to the previous field.', code: false }],
    },
  ],
};

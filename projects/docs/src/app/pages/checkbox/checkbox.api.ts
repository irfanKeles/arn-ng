import type { DocsApiInput, DocsApiMethod, DocsApiOutput, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Checkbox page. The page spec checks them against ArnCheckbox
// (apiMismatches) and against its stylesheet (componentTokenMismatches).

export const CHECKBOX_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'checked',
    type: 'boolean',
    default: 'false',
    description:
      'Whether the box is checked; [(checked)] binds both ways. A form sets it. Anything but true shows an empty box (a classic reset gives null).',
  },
  {
    name: 'indeterminate',
    type: 'boolean',
    default: 'false',
    description:
      'The mixed state, shown instead of the check. Set to false when the user changes the box. Not part of the form value.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    default: 'false',
    description: 'Disables the native input. A form directive sets it too.',
  },
  {
    name: 'required',
    type: 'boolean',
    default: 'false',
    description:
      'The native required attribute: in the browser the box must be checked. A form directive sets it from Validators.required or a template required.',
  },
  {
    name: 'readonly',
    type: 'boolean',
    default: 'false',
    description:
      'Focusable and not dimmed, but the user cannot change it. aria-readonly="true" on the native input.',
  },
  {
    name: 'aria-label',
    type: 'string | null',
    default: 'null',
    description: 'The accessible name, on the native input (not on the host).',
  },
  {
    name: 'aria-labelledby',
    type: 'string | null',
    default: 'null',
    description: 'The ids of the naming elements, on the native input (not on the host).',
  },
];

export const CHECKBOX_OUTPUTS: readonly DocsApiOutput[] = [
  { name: 'checkedChange', type: 'boolean', description: 'The user changed the box.' },
  {
    name: 'indeterminateChange',
    type: 'boolean',
    description: 'The mixed state was cleared by a change of the user (false).',
  },
  {
    name: 'touch',
    type: 'void',
    description:
      'The user has finished with the box: on blur, and on a change while the box is not focused. Forms mark the control touched.',
  },
];

export const CHECKBOX_METHODS: readonly DocsApiMethod[] = [
  {
    name: 'focus',
    signature: 'focus(options?: FocusOptions): void',
    description: 'Moves focus to the native input. Signal forms call it for focusBoundControl().',
  },
];

/** The styling contract: the part classes and the state attributes of the host. */
export const CHECKBOX_HOOKS: DocsTableView = {
  caption: 'Part classes and state attributes',
  columns: ['Name', 'On', 'Meaning'],
  rows: [
    {
      name: '.arn-checkbox',
      cells: [
        { text: 'arn-checkbox', code: true },
        { text: 'The host.', code: false },
      ],
    },
    {
      name: '.arn-checkbox-input',
      cells: [
        { text: 'input[type=checkbox]', code: true },
        { text: 'The native input: the box itself.', code: false },
      ],
    },
    {
      name: '.arn-checkbox-indicator',
      cells: [
        { text: 'svg', code: true },
        {
          text: 'The check or the minus, hidden from assistive technology; it takes no pointer events.',
          code: false,
        },
      ],
    },
    {
      name: '[data-checked]',
      cells: [
        { text: 'arn-checkbox', code: true },
        { text: 'checked is true.', code: false },
      ],
    },
    {
      name: '[data-indeterminate]',
      cells: [
        { text: 'arn-checkbox', code: true },
        { text: 'The mixed state.', code: false },
      ],
    },
    {
      name: '[data-disabled]',
      cells: [
        { text: 'arn-checkbox', code: true },
        { text: 'The disabled input (a disabled fieldset does not set it).', code: false },
      ],
    },
    {
      name: '[data-readonly]',
      cells: [
        { text: 'arn-checkbox', code: true },
        { text: 'The readonly input.', code: false },
      ],
    },
    {
      name: "[data-field-control='inline']",
      cells: [
        { text: 'arn-checkbox', code: true },
        {
          text: 'In an arn-field only: the mark of its horizontal layout (styled by the field).',
          code: false,
        },
      ],
    },
  ],
};

export const CHECKBOX_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-checkbox-border-color',
    default: 'var(--arn-input)',
    description: 'The border of an unchecked box.',
  },
  {
    name: '--arn-checkbox-radius',
    default: 'calc(var(--arn-radius) * 0.4)',
    description: 'The corner radius of the box.',
  },
  {
    name: '--arn-checkbox-checked-bg',
    default: 'var(--arn-primary)',
    description: 'The fill and the border of a checked or mixed box.',
  },
  {
    name: '--arn-checkbox-checked-fg',
    default: 'var(--arn-primary-foreground)',
    description: 'The check and the minus.',
  },
  {
    name: '--arn-checkbox-ring-color',
    default: 'var(--arn-ring)',
    description: 'The border and the halo on keyboard focus.',
  },
  {
    name: '--arn-checkbox-border-color-invalid',
    default: 'var(--arn-destructive)',
    description: 'The border on an error, and its halo on focus.',
  },
];

export const CHECKBOX_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Tab',
      cells: [{ text: 'Moves focus to the box (a read-only box too).', code: false }],
    },
    {
      name: 'Shift + Tab',
      cells: [{ text: 'Moves focus back.', code: false }],
    },
    {
      name: 'Space',
      cells: [
        {
          text: 'Toggles the box and clears the mixed state; nothing on a read-only box.',
          code: false,
        },
      ],
    },
  ],
};

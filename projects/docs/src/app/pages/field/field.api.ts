import type { DocsApiInput, DocsApiToken } from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Field page. The page spec checks them against ArnField and its
// parts (apiMismatches) and against the field's stylesheet (componentTokenMismatches).

export const FIELD_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'invalid',
    type: 'boolean | undefined',
    default: 'undefined',
    description:
      "Whether the value is invalid now. true or false is written to aria-invalid on the control, which also sets the error look; false keeps it off after a reset by code. Not given: taken from the control's form directive (invalid and touched, or dirty with forms.showErrorsOn); with no form directive no aria-invalid is written and the browser's :user-invalid alone shows the error.",
  },
];

/** The four selectors of the entry point; the parts have no inputs. */
export const FIELD_PARTS: DocsTableView = {
  caption: 'Parts',
  columns: ['Selector', 'Exported as', 'What it does'],
  rows: [
    {
      name: 'arn-field',
      cells: [
        { text: 'ArnField', code: true },
        {
          text: 'Holds one control (arnInput, also inside an arn-input-group) with its label, hints and errors.',
          code: false,
        },
      ],
    },
    {
      name: 'label[arnFieldLabel]',
      cells: [
        { text: 'ArnFieldLabel', code: true },
        {
          text: 'The label. Its for points at the control; a decorative * follows it while the control is required.',
          code: false,
        },
      ],
    },
    {
      name: '[arnFieldHint]',
      cells: [
        { text: 'ArnFieldHint', code: true },
        {
          text: 'A hint. The control is described by the hints while the field has no error element.',
          code: false,
        },
      ],
    },
    {
      name: '[arnFieldError]',
      cells: [
        { text: 'ArnFieldError', code: true },
        {
          text: 'An error. While one is in the DOM, the control is described by the errors instead of the hints. Show it with @if.',
          code: false,
        },
      ],
    },
  ],
};

/** Who writes each linking attribute: one owner each. */
export const FIELD_WRITES: DocsTableView = {
  caption: 'What the field writes',
  columns: ['Attribute', 'On', 'Written by'],
  rows: [
    {
      name: 'id',
      cells: [
        { text: 'the control', code: false },
        {
          text: 'Your static id if the control has one; else the field, once (arn-field-control-<n>).',
          code: false,
        },
      ],
    },
    {
      name: 'for',
      cells: [
        { text: 'the label', code: false },
        { text: 'The field. Do not write it.', code: false },
      ],
    },
    {
      name: 'aria-describedby',
      cells: [
        { text: 'the control', code: false },
        {
          text: 'The field: the ids of the errors while one is there, else the ids of the hints. Do not write it.',
          code: false,
        },
      ],
    },
    {
      name: 'aria-invalid',
      cells: [
        { text: 'the control', code: false },
        {
          text: "The field, from [invalid], else from the control's form directive. Do not write it.",
          code: false,
        },
      ],
    },
    {
      name: 'id of a hint or an error',
      cells: [
        { text: 'the part', code: false },
        { text: 'Your static id if it has one; else the field.', code: false },
      ],
    },
  ],
};

/** The styling contract: the part classes and the state attributes of the host. */
export const FIELD_HOOKS: DocsTableView = {
  caption: 'Part classes and state attributes',
  columns: ['Name', 'On', 'Meaning'],
  rows: [
    {
      name: '.arn-field',
      cells: [
        { text: 'arn-field', code: true },
        { text: 'The field.', code: false },
      ],
    },
    {
      name: '.arn-field-label',
      cells: [
        { text: 'label[arnFieldLabel]', code: true },
        { text: 'The label.', code: false },
      ],
    },
    {
      name: '.arn-field-required',
      cells: [
        { text: 'a span in the label', code: false },
        { text: 'The decorative *, hidden from assistive technology.', code: false },
      ],
    },
    {
      name: '.arn-field-hint',
      cells: [
        { text: '[arnFieldHint]', code: true },
        { text: 'A hint.', code: false },
      ],
    },
    {
      name: '.arn-field-error',
      cells: [
        { text: '[arnFieldError]', code: true },
        { text: 'An error.', code: false },
      ],
    },
    {
      name: '[data-invalid]',
      cells: [
        { text: 'arn-field', code: true },
        { text: 'The field writes aria-invalid="true" on the control.', code: false },
      ],
    },
    {
      name: '[data-disabled]',
      cells: [
        { text: 'arn-field', code: true },
        { text: 'The control is disabled; the label is dimmed.', code: false },
      ],
    },
    {
      name: '[data-required]',
      cells: [
        { text: 'arn-field', code: true },
        { text: 'The control has the required attribute.', code: false },
      ],
    },
    {
      name: "[data-orientation='horizontal']",
      cells: [
        { text: 'arn-field', code: true },
        {
          text: 'A control that sits before its label (arn-checkbox) is in the field: two columns, the control and the text.',
          code: false,
        },
      ],
    },
    {
      name: "[data-field-control='inline']",
      cells: [
        { text: 'the control element (arn-checkbox)', code: false },
        {
          text: 'Written by the control in a field. Every other direct child of a horizontal field gets grid-column (and nothing else) for the text column.',
          code: false,
        },
      ],
    },
  ],
};

export const FIELD_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-field-gap',
    default: 'calc(var(--arn-spacing) * 2)',
    description: 'The space between the label, the control and the hint. Density does not apply.',
  },
  {
    name: '--arn-field-label-color',
    default: 'var(--arn-foreground)',
    description: 'The label. It keeps this color on an error.',
  },
  {
    name: '--arn-field-label-font-size',
    default: 'var(--arn-text-sm)',
    description: 'The label.',
  },
  {
    name: '--arn-field-label-font-weight',
    default: 'var(--arn-font-weight-medium)',
    description: 'The label.',
  },
  {
    name: '--arn-field-required-color',
    default: 'var(--arn-destructive)',
    description: 'The decorative * after the label.',
  },
  {
    name: '--arn-field-hint-color',
    default: 'var(--arn-muted-foreground)',
    description: 'The hint text.',
  },
  {
    name: '--arn-field-hint-font-size',
    default: 'var(--arn-text-sm)',
    description: 'The hint and the error text.',
  },
  {
    name: '--arn-field-error-color',
    default: 'var(--arn-destructive)',
    description: 'The error text.',
  },
];

export const FIELD_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    {
      name: 'Tab',
      cells: [
        {
          text: 'Moves focus to the control, then to the buttons of its group. The field adds no tab stop.',
          code: false,
        },
      ],
    },
    {
      name: 'Shift + Tab',
      cells: [{ text: 'Moves focus back.', code: false }],
    },
  ],
};

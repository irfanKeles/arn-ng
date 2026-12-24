import type {
  DocsApiInput,
  DocsApiMethod,
  DocsApiOutput,
  DocsApiSlot,
  DocsApiToken,
} from '../../api/docs-api';
import type { DocsTableView } from '../../api/docs-table';

// The API and Styling tables of the Select page. The page spec checks them against ArnSelect
// (apiMismatches) and against its stylesheet (componentTokenMismatches).

export const SELECT_INPUTS: readonly DocsApiInput[] = [
  {
    name: 'options',
    type: 'readonly T[] | null | undefined',
    description: 'Required. The options, of any shape. null or undefined: none yet.',
  },
  {
    name: 'optionLabel',
    type: 'field name | (option: T) => string | number | null | undefined',
    description:
      'What is shown for an option. It does not change the value. Not needed for a list of strings or numbers.',
  },
  {
    name: 'optionValue',
    type: 'field name | (option: T) => R',
    description: 'What value holds. Not given: the option itself.',
  },
  {
    name: 'optionDisabled',
    type: 'field name | (option: T) => boolean | null | undefined',
    description: 'The options that cannot be picked: shown dimmed, skipped by the keyboard.',
  },
  {
    name: 'optionGroup',
    type: 'field name | (option: T) => string | number | null | undefined',
    description:
      'The group of an option. A group is where its first option is; an empty group has no heading.',
  },
  {
    name: 'compareWith',
    type: 'field name | (a: V, b: V) => boolean',
    description:
      'When two values are the same, for values that are objects loaded again. Not given: Object.is.',
  },
  {
    name: 'value',
    type: 'V | null',
    default: 'null',
    description:
      'The selected value; [(value)] binds both ways. null is empty. A form sets it. A value that is not in the options is kept.',
  },
  {
    name: 'placeholder',
    type: 'string',
    default: 'messages.select.placeholder',
    description: 'Shown while nothing is selected.',
  },
  {
    name: 'clearable',
    type: 'boolean',
    default: 'false',
    description:
      'A button, and Delete or Backspace on the closed select, that sets null. Not for a field whose type has no null.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description:
      'The options are being loaded: a spinner takes the place of the arrow, and the panel shows one with a text, below the options that are there. The select can be used as before.',
  },
  {
    name: 'size',
    type: 'ArnSize',
    default: 'defaults.input.size, else the size config',
    description: 'xs, sm, md, lg or xl: the same boxes as arnInput.',
  },
  {
    name: 'variant',
    type: "'outline' | 'filled'",
    default: 'defaults.input.variant',
    description: 'A border only, or a neutral fill too.',
  },
  {
    name: 'disabled',
    type: 'boolean',
    default: 'false',
    description: 'Disables the trigger. A form directive sets it too.',
  },
  {
    name: 'readonly',
    type: 'boolean',
    default: 'false',
    description: 'Focusable and not dimmed, but the panel does not open.',
  },
  {
    name: 'required',
    type: 'boolean',
    default: 'false',
    description: 'aria-required on the trigger. A form directive sets it from its validators.',
  },
  {
    name: 'invalid',
    type: 'boolean',
    default: 'false',
    description:
      'The error look and aria-invalid, outside an arn-field (a field decides for its control). A form directive sets it.',
  },
  {
    name: 'touched',
    type: 'boolean',
    default: 'true',
    description:
      'Set by a form directive, for when invalid is shown (forms.showErrorsOn). Without a form invalid shows at once.',
  },
  {
    name: 'dirty',
    type: 'boolean',
    default: 'true',
    description: 'Set by a form directive, like touched.',
  },
  {
    name: 'panelClass',
    type: 'string | string[]',
    description: 'Class(es) for the element around the panel, which opens at the end of <body>.',
  },
  {
    name: 'aria-label',
    type: 'string | null',
    default: 'null',
    description: 'The accessible name, on the trigger (not on the host).',
  },
  {
    name: 'aria-labelledby',
    type: 'string | null',
    default: 'null',
    description: 'The ids of the naming elements, on the trigger (not on the host).',
  },
];

export const SELECT_OUTPUTS: readonly DocsApiOutput[] = [
  { name: 'valueChange', type: 'V | null', description: 'The user picked or cleared.' },
  {
    name: 'optionSelect',
    type: 'T | null',
    description:
      'The user picked another option: the whole option, whatever optionValue is. null: cleared. Not sent for a change by code.',
  },
  { name: 'opened', type: 'void', description: 'The panel has opened.' },
  {
    name: 'closed',
    type: 'ArnOverlayCloseReason',
    description: 'The panel has closed, and why (close, escape, outside, origin-hidden …).',
  },
  {
    name: 'touch',
    type: 'void',
    description: 'Focus left the select. Forms mark the control touched.',
  },
];

export const SELECT_METHODS: readonly DocsApiMethod[] = [
  {
    name: 'focus',
    signature: 'focus(options?: FocusOptions): void',
    description: 'Moves focus to the trigger. Signal forms call it for focusBoundControl().',
  },
];

export const SELECT_SLOTS: readonly DocsApiSlot[] = [
  {
    name: 'ng-template[arnSelectOption]',
    description:
      'An option in the panel. Variables: the option (let-x), selected and disabled. Bind the options to it for their type. No links or buttons inside.',
  },
  {
    name: 'ng-template[arnSelectValue]',
    description: 'The selected option in the closed select. Variable: the option (let-x).',
  },
];

const row = (name: string, on: string, meaning: string): DocsTableView['rows'][number] => ({
  name,
  cells: [
    { text: on, code: true },
    { text: meaning, code: false },
  ],
});

/** The styling contract: the part classes and the state attributes. */
export const SELECT_HOOKS: DocsTableView = {
  caption: 'Part classes and state attributes',
  columns: ['Name', 'On', 'Meaning'],
  rows: [
    row('.arn-select', 'arn-select', 'The host.'),
    row('.arn-select-trigger', 'button', 'The box: the element with the focus and the ARIA.'),
    row('.arn-select-value', 'span', 'The label, your value template or the placeholder.'),
    row('.arn-select-icon', 'svg', 'The arrow, and the cross of the clear button.'),
    row('.arn-select-spinner', 'svg', 'While loading: in place of the arrow, and in the panel.'),
    row('.arn-select-loading', 'span', 'The loading text of the trigger, for screen readers only.'),
    row('.arn-select-clear', 'button', 'The clear button.'),
    row('.arn-select-panel', 'arn-select-panel', 'The open panel, at the end of <body>.'),
    row('.arn-select-list', 'div', 'The listbox, the part that scrolls.'),
    row('.arn-select-group', 'div', 'A group with its label.'),
    row('.arn-select-group-label', 'div', 'The name of a group.'),
    row('.arn-select-option', 'div', 'An option.'),
    row('.arn-select-option-label', 'span', 'The label or your option template.'),
    row('.arn-select-check', 'svg', 'The mark of the selected option.'),
    row('.arn-select-status', 'div', 'The loading and the empty text.'),
    row('[data-size]', 'arn-select, arn-select-panel', 'xs, sm, md, lg or xl.'),
    row('[data-variant]', 'arn-select', 'outline or filled.'),
    row('[data-placeholder]', 'arn-select', 'The placeholder is shown.'),
    row('[data-clearable]', 'arn-select', 'The clear button is there.'),
    row('[data-readonly]', 'arn-select', 'The readonly input.'),
    row('[data-disabled]', 'arn-select', 'The disabled input (not a disabled fieldset).'),
    row('[data-active]', '.arn-select-option', 'The option that Enter would pick.'),
    row('[data-focus-visible]', '.arn-select-option', 'The same, reached with the keyboard.'),
  ],
};

export const SELECT_TRIGGER_TOKENS: readonly DocsApiToken[] = [
  {
    name: '--arn-select-height',
    default:
      'var(--arn-input-height, max(var(--arn-control-min-size), calc(var(--arn-control-height-<size>) * var(--arn-density))))',
    description: 'The height. Density applies; never below 24px.',
  },
  {
    name: '--arn-select-padding-inline',
    default:
      'var(--arn-input-padding-inline, calc(var(--arn-control-padding-inline-<size>) * var(--arn-density)))',
    description: 'The inline padding. Density applies.',
  },
  {
    name: '--arn-select-font-size',
    default: 'var(--arn-input-font-size, var(--arn-control-font-size-<size>))',
    description: 'The font size, of the panel too. On a touch screen every size is 1rem.',
  },
  {
    name: '--arn-select-icon-size',
    default: 'var(--arn-control-icon-size-<size>)',
    description: 'The arrow, the cross, the spinners and the check mark.',
  },
  {
    name: '--arn-select-radius',
    default: 'var(--arn-input-radius, calc(var(--arn-radius) * 0.8))',
    description: 'The corner radius of the box.',
  },
  {
    name: '--arn-select-bg',
    default: 'var(--arn-input-bg, transparent)',
    description: 'The background, in both variants and when read-only.',
  },
  {
    name: '--arn-select-filled-bg',
    default: 'var(--arn-input-filled-bg, var(--arn-muted))',
    description: 'The fill of the filled variant.',
  },
  {
    name: '--arn-select-fg',
    default: 'var(--arn-input-fg, var(--arn-foreground))',
    description: 'The text.',
  },
  {
    name: '--arn-select-placeholder-color',
    default: 'var(--arn-input-placeholder-color, var(--arn-muted-foreground))',
    description: 'The placeholder; a little darker on a fill.',
  },
  {
    name: '--arn-select-icon-color',
    default: 'var(--arn-muted-foreground)',
    description: 'The arrow, the cross and the spinner in place of the arrow.',
  },
  {
    name: '--arn-select-spinner-duration',
    default: '1s',
    description:
      'One turn of both spinners. Three times as long under reduced motion. For the panel too, set it where the panel tokens go.',
  },
  {
    name: '--arn-select-border-color',
    default: 'var(--arn-input-border-color, var(--arn-input))',
    description: 'The border.',
  },
  {
    name: '--arn-select-border-color-hover',
    default:
      'var(--arn-input-border-color-hover, color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground)))',
    description: 'The border under the pointer.',
  },
  {
    name: '--arn-select-border-color-invalid',
    default: 'var(--arn-input-border-color-invalid, var(--arn-destructive))',
    description: 'The border on an error, and its halo on focus.',
  },
  {
    name: '--arn-select-ring-color',
    default: 'var(--arn-input-ring-color, var(--arn-ring))',
    description: 'The border and the halo on focus; the frame of the active option.',
  },
];

export const SELECT_PANEL_TOKENS: readonly DocsApiToken[] = [
  { name: '--arn-select-panel-bg', default: 'var(--arn-popover)', description: 'The background.' },
  {
    name: '--arn-select-panel-fg',
    default: 'var(--arn-popover-foreground)',
    description: 'The text.',
  },
  {
    name: '--arn-select-panel-border-color',
    default: 'var(--arn-border)',
    description: 'The border.',
  },
  {
    name: '--arn-select-panel-radius',
    default: 'calc(var(--arn-radius) * 0.8)',
    description: 'The corner radius.',
  },
  {
    name: '--arn-select-panel-shadow',
    default: 'var(--arn-shadow-md)',
    description: 'The shadow.',
  },
  {
    name: '--arn-select-panel-max-inline-size',
    default: '24rem',
    description:
      'How wide the panel grows with its content; a longer label wraps. Never narrower than the trigger.',
  },
  {
    name: '--arn-select-panel-max-block-size',
    default: '20rem',
    description: 'How high it grows before the list scrolls; less when there is less room.',
  },
  {
    name: '--arn-select-option-active-bg',
    default: 'var(--arn-accent)',
    description: 'The background of the active option.',
  },
  {
    name: '--arn-select-option-active-fg',
    default: 'var(--arn-accent-foreground)',
    description: 'The text of the active option.',
  },
  {
    name: '--arn-select-option-radius',
    default: 'calc(var(--arn-radius) * 0.6)',
    description: 'The corner radius of an option.',
  },
  {
    name: '--arn-select-group-color',
    default: 'var(--arn-muted-foreground)',
    description: 'The name of a group.',
  },
];

const key = (name: string, action: string): DocsTableView['rows'][number] => ({
  name,
  cells: [{ text: action, code: false }],
});

export const SELECT_KEYS: DocsTableView = {
  caption: 'Keyboard',
  columns: ['Key', 'Action'],
  rows: [
    key(
      'Tab',
      'Moves focus to the select and away from it; an open panel closes, nothing is picked.',
    ),
    key('Enter, Space', 'Closed: opens the panel. Open: picks the active option and closes.'),
    key(
      'Arrow Down, Arrow Up',
      'Closed: opens on the selected option, else on the first one. Open: the next or the previous option.',
    ),
    key('Home, End', 'Open: the first or the last option.'),
    key('Page Down, Page Up', 'Open: ten options further.'),
    key(
      'Letters',
      'The option whose label starts with them, in the language of the locale config; closed, the panel opens on it.',
    ),
    key('Escape', 'Closes the panel, the value stays.'),
    key('Delete, Backspace', 'Closed and clearable: clears the value.'),
  ],
};

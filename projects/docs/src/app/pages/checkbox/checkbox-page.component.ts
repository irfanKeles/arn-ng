import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import {
  CHECKBOX_HOOKS,
  CHECKBOX_INPUTS,
  CHECKBOX_KEYS,
  CHECKBOX_METHODS,
  CHECKBOX_OUTPUTS,
  CHECKBOX_TOKENS,
} from './checkbox.api';
import { CheckboxBasicExampleComponent } from './examples/basic.example';
import basicCss from './examples/basic.example.css?source' with { loader: 'text' };
import basicHtml from './examples/basic.example.html?source' with { loader: 'text' };
import basicTs from './examples/basic.example.ts?source' with { loader: 'text' };
import { CheckboxFieldExampleComponent } from './examples/field.example';
import fieldCss from './examples/field.example.css?source' with { loader: 'text' };
import fieldHtml from './examples/field.example.html?source' with { loader: 'text' };
import fieldTs from './examples/field.example.ts?source' with { loader: 'text' };
import { CheckboxFormsExampleComponent } from './examples/forms.example';
import formsCss from './examples/forms.example.css?source' with { loader: 'text' };
import formsHtml from './examples/forms.example.html?source' with { loader: 'text' };
import formsTs from './examples/forms.example.ts?source' with { loader: 'text' };
import { CheckboxSelectAllExampleComponent } from './examples/select-all.example';
import selectAllCss from './examples/select-all.example.css?source' with { loader: 'text' };
import selectAllHtml from './examples/select-all.example.html?source' with { loader: 'text' };
import selectAllTs from './examples/select-all.example.ts?source' with { loader: 'text' };
import { CheckboxStatesExampleComponent } from './examples/states.example';
import statesCss from './examples/states.example.css?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };
import statesTs from './examples/states.example.ts?source' with { loader: 'text' };

const IMPORT_CODE = `import { ArnCheckbox } from '@arn-ng/ui/checkbox';`;

/** A box that must be checked: the two recipes (reactive forms). */
export const REQUIRED_CODE = `// 1. Both validators: the * and the native required come from Validators.required
new FormControl(false, { validators: [Validators.required, Validators.requiredTrue] });

// 2. requiredTrue, and required in the template
new FormControl(false, { validators: Validators.requiredTrue });
// <arn-checkbox required [formControl]="terms" />`;

/** angular-eslint: a label that wraps arn-checkbox is linked (measured with the rule's defaults). */
export const LINT_CODE = `// eslint.config.js, the template block
'@angular-eslint/template/label-has-associated-control': [
  'error',
  { controlComponents: ['arn-checkbox'] },
],`;

const OVERRIDE_CODE = `/* Every checkbox in a section: rounder, with the destructive color when checked */
.danger-zone {
  --arn-checkbox-radius: var(--arn-radius-full);
  --arn-checkbox-checked-bg: var(--arn-destructive);
}`;

@Component({
  selector: 'docs-checkbox-page',
  imports: [
    ApiTableComponent,
    CheckboxBasicExampleComponent,
    CheckboxFieldExampleComponent,
    CheckboxFormsExampleComponent,
    CheckboxSelectAllExampleComponent,
    CheckboxStatesExampleComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    RouterLink,
    TokenTableComponent,
  ],
  templateUrl: './checkbox-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class CheckboxPageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly requiredCode = REQUIRED_CODE;
  protected readonly lintCode = LINT_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;

  protected readonly basic = { html: basicHtml, ts: basicTs, css: basicCss };
  protected readonly states = { html: statesHtml, ts: statesTs, css: statesCss };
  protected readonly selectAll = { html: selectAllHtml, ts: selectAllTs, css: selectAllCss };
  protected readonly field = { html: fieldHtml, ts: fieldTs, css: fieldCss };
  protected readonly forms = { html: formsHtml, ts: formsTs, css: formsCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: CHECKBOX_INPUTS };
  protected readonly outputs: DocsApiTable = { kind: 'outputs', rows: CHECKBOX_OUTPUTS };
  protected readonly methods: DocsApiTable = { kind: 'methods', rows: CHECKBOX_METHODS };
  protected readonly hooks = CHECKBOX_HOOKS;
  protected readonly keys = CHECKBOX_KEYS;
  protected readonly tokens = CHECKBOX_TOKENS;
}

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { FieldBasicExampleComponent } from './examples/basic.example';
import basicCss from './examples/basic.example.css?source' with { loader: 'text' };
import basicHtml from './examples/basic.example.html?source' with { loader: 'text' };
import basicTs from './examples/basic.example.ts?source' with { loader: 'text' };
import { FieldErrorsExampleComponent } from './examples/errors.example';
import errorsCss from './examples/errors.example.css?source' with { loader: 'text' };
import errorsHtml from './examples/errors.example.html?source' with { loader: 'text' };
import errorsTs from './examples/errors.example.ts?source' with { loader: 'text' };
import { FieldFormsExampleComponent } from './examples/forms.example';
import formsCss from './examples/forms.example.css?source' with { loader: 'text' };
import formsHtml from './examples/forms.example.html?source' with { loader: 'text' };
import formsTs from './examples/forms.example.ts?source' with { loader: 'text' };
import { FieldGroupExampleComponent } from './examples/group.example';
import groupCss from './examples/group.example.css?source' with { loader: 'text' };
import groupHtml from './examples/group.example.html?source' with { loader: 'text' };
import groupTs from './examples/group.example.ts?source' with { loader: 'text' };
import { FieldStatesExampleComponent } from './examples/states.example';
import statesCss from './examples/states.example.css?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };
import statesTs from './examples/states.example.ts?source' with { loader: 'text' };
import {
  FIELD_HOOKS,
  FIELD_INPUTS,
  FIELD_KEYS,
  FIELD_PARTS,
  FIELD_TOKENS,
  FIELD_WRITES,
} from './field.api';

const IMPORT_CODE = `import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';`;

/** Rendered as it is by forms-code.spec.ts. */
export const FORMS_CODE = `<!-- Signal forms -->
<arn-field [invalid]="profile.email().invalid() && profile.email().touched()">
  <label arnFieldLabel>Email</label>
  <input arnInput [formField]="profile.email" />
</arn-field>

<!-- Reactive forms (formControlName works the same) -->
<arn-field [invalid]="email.invalid && email.touched">
  <label arnFieldLabel>Email</label>
  <input arnInput required [formControl]="email" />
</arn-field>

<!-- ngModel: #m="ngModel" gives the NgModel directive and its state -->
<arn-field [invalid]="!!m.invalid && !!m.touched">
  <label arnFieldLabel>Email</label>
  <input arnInput required name="email" [(ngModel)]="contactEmail" #m="ngModel" />
</arn-field>`;

const OVERRIDE_CODE = `/* Every field in a dense form */
.form-dense {
  --arn-field-gap: var(--arn-spacing);
}

/* Through the part classes: an error that stands out */
.checkout .arn-field-error {
  font-weight: var(--arn-font-weight-medium);
}`;

@Component({
  selector: 'docs-field-page',
  imports: [
    ApiTableComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    FieldBasicExampleComponent,
    FieldErrorsExampleComponent,
    FieldFormsExampleComponent,
    FieldGroupExampleComponent,
    FieldStatesExampleComponent,
    RouterLink,
    TokenTableComponent,
  ],
  templateUrl: './field-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class FieldPageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly formsCode = FORMS_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;

  protected readonly basic = { html: basicHtml, ts: basicTs, css: basicCss };
  protected readonly errors = { html: errorsHtml, ts: errorsTs, css: errorsCss };
  protected readonly forms = { html: formsHtml, ts: formsTs, css: formsCss };
  protected readonly states = { html: statesHtml, ts: statesTs, css: statesCss };
  protected readonly group = { html: groupHtml, ts: groupTs, css: groupCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: FIELD_INPUTS };
  protected readonly parts = FIELD_PARTS;
  protected readonly writes = FIELD_WRITES;
  protected readonly hooks = FIELD_HOOKS;
  protected readonly keys = FIELD_KEYS;
  protected readonly tokens = FIELD_TOKENS;
}

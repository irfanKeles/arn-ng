import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { InputFieldExampleComponent } from './examples/field.example';
import fieldCss from './examples/field.example.css?source' with { loader: 'text' };
import fieldHtml from './examples/field.example.html?source' with { loader: 'text' };
import fieldTs from './examples/field.example.ts?source' with { loader: 'text' };
import { InputFormsExampleComponent } from './examples/forms.example';
import formsCss from './examples/forms.example.css?source' with { loader: 'text' };
import formsHtml from './examples/forms.example.html?source' with { loader: 'text' };
import formsTs from './examples/forms.example.ts?source' with { loader: 'text' };
import { InputSizesExampleComponent } from './examples/sizes.example';
import sizesCss from './examples/sizes.example.css?source' with { loader: 'text' };
import sizesHtml from './examples/sizes.example.html?source' with { loader: 'text' };
import sizesTs from './examples/sizes.example.ts?source' with { loader: 'text' };
import { InputStatesExampleComponent } from './examples/states.example';
import statesCss from './examples/states.example.css?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };
import statesTs from './examples/states.example.ts?source' with { loader: 'text' };
import { InputTypesExampleComponent } from './examples/types.example';
import typesCss from './examples/types.example.css?source' with { loader: 'text' };
import typesHtml from './examples/types.example.html?source' with { loader: 'text' };
import typesTs from './examples/types.example.ts?source' with { loader: 'text' };
import { InputVariantsExampleComponent } from './examples/variants.example';
import variantsCss from './examples/variants.example.css?source' with { loader: 'text' };
import variantsHtml from './examples/variants.example.html?source' with { loader: 'text' };
import variantsTs from './examples/variants.example.ts?source' with { loader: 'text' };
import {
  INPUT_COLOR_TOKENS,
  INPUT_INPUTS,
  INPUT_KEYS,
  INPUT_NATIVE_ATTRIBUTES,
  INPUT_SIZE_TOKENS,
} from './input.api';

const IMPORT_CODE = `import { ArnInput } from '@arn-ng/ui/input';`;

const THEME_CODE = `/* styles.css: the input's tokens come from the theme */
@import '@arn-ng/ui/theme.css';`;

const FORMS_CODE = `<!-- Signal forms: required() in the schema writes the native required -->
<input arnInput [formField]="profile.email" />

<!-- Reactive forms and ngModel: the required attribute gives the validation -->
<input arnInput [formControl]="email" required />
<input arnInput formControlName="email" required />
<input arnInput name="email" [(ngModel)]="email" required />`;

const OVERRIDE_CODE = `/* Every input in a dense form */
.form-dense {
  --arn-input-height: 2rem;
  --arn-input-radius: var(--arn-radius-sm);
}

/* One input: a single class wins over the library rules (here the full width) */
.postcode-input {
  inline-size: 8rem;
}`;

@Component({
  selector: 'docs-input-page',
  imports: [
    ApiTableComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    InputFieldExampleComponent,
    InputFormsExampleComponent,
    InputSizesExampleComponent,
    InputStatesExampleComponent,
    InputTypesExampleComponent,
    InputVariantsExampleComponent,
    RouterLink,
    TokenTableComponent,
  ],
  templateUrl: './input-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class InputPageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly themeCode = THEME_CODE;
  protected readonly formsCode = FORMS_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;

  protected readonly variants = { html: variantsHtml, ts: variantsTs, css: variantsCss };
  protected readonly sizes = { html: sizesHtml, ts: sizesTs, css: sizesCss };
  protected readonly states = { html: statesHtml, ts: statesTs, css: statesCss };
  protected readonly types = { html: typesHtml, ts: typesTs, css: typesCss };
  protected readonly field = { html: fieldHtml, ts: fieldTs, css: fieldCss };
  protected readonly forms = { html: formsHtml, ts: formsTs, css: formsCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: INPUT_INPUTS };
  protected readonly nativeAttributes = INPUT_NATIVE_ATTRIBUTES;
  protected readonly keys = INPUT_KEYS;
  protected readonly sizeTokens = INPUT_SIZE_TOKENS;
  protected readonly colorTokens = INPUT_COLOR_TOKENS;
}

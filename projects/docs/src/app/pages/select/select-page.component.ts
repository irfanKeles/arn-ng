import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { SelectBasicExampleComponent } from './examples/basic.example';
import basicCss from './examples/basic.example.css?source' with { loader: 'text' };
import basicHtml from './examples/basic.example.html?source' with { loader: 'text' };
import basicTs from './examples/basic.example.ts?source' with { loader: 'text' };
import { SelectFormsExampleComponent } from './examples/forms.example';
import formsCss from './examples/forms.example.css?source' with { loader: 'text' };
import formsHtml from './examples/forms.example.html?source' with { loader: 'text' };
import formsTs from './examples/forms.example.ts?source' with { loader: 'text' };
import { SelectGroupsExampleComponent } from './examples/groups.example';
import groupsCss from './examples/groups.example.css?source' with { loader: 'text' };
import groupsHtml from './examples/groups.example.html?source' with { loader: 'text' };
import groupsTs from './examples/groups.example.ts?source' with { loader: 'text' };
import { SelectLoadingExampleComponent } from './examples/loading.example';
import loadingCss from './examples/loading.example.css?source' with { loader: 'text' };
import loadingHtml from './examples/loading.example.html?source' with { loader: 'text' };
import loadingTs from './examples/loading.example.ts?source' with { loader: 'text' };
import { SelectStatesExampleComponent } from './examples/states.example';
import statesCss from './examples/states.example.css?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };
import statesTs from './examples/states.example.ts?source' with { loader: 'text' };
import { SelectTemplatesExampleComponent } from './examples/templates.example';
import templatesCss from './examples/templates.example.css?source' with { loader: 'text' };
import templatesHtml from './examples/templates.example.html?source' with { loader: 'text' };
import templatesTs from './examples/templates.example.ts?source' with { loader: 'text' };
import {
  SELECT_HOOKS,
  SELECT_INPUTS,
  SELECT_KEYS,
  SELECT_METHODS,
  SELECT_OUTPUTS,
  SELECT_PANEL_TOKENS,
  SELECT_SLOTS,
  SELECT_TRIGGER_TOKENS,
} from './select.api';

const IMPORT_CODE = `import { ArnSelect } from '@arn-ng/ui/select';

// Only for your own templates
import { ArnSelectOptionTemplate, ArnSelectValueTemplate } from '@arn-ng/ui/select';`;

const VALUE_CODE = `<!-- value: number | null -->
<arn-select [options]="cities" optionLabel="name" optionValue="id" [(value)]="cityId" />

<!-- value: City | null; the same city by its id -->
<arn-select [options]="cities" optionLabel="name" compareWith="id" [(value)]="city" />

<!-- a function of the class -->
<arn-select [options]="cities" [optionLabel]="fullName" optionValue="id" [(value)]="cityId" />`;

const OVERRIDE_CODE = `/* The box: any container works */
.filters {
  --arn-select-border-color: var(--arn-primary);
}

/* The panel: :root, or the class given as panelClass="wide-panel" */
.wide-panel {
  --arn-select-panel-max-inline-size: 32rem;
  --arn-select-option-active-bg: var(--arn-primary);
  --arn-select-option-active-fg: var(--arn-primary-foreground);
}`;

@Component({
  selector: 'docs-select-page',
  imports: [
    ApiTableComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    RouterLink,
    SelectBasicExampleComponent,
    SelectFormsExampleComponent,
    SelectGroupsExampleComponent,
    SelectLoadingExampleComponent,
    SelectStatesExampleComponent,
    SelectTemplatesExampleComponent,
    TokenTableComponent,
  ],
  templateUrl: './select-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class SelectPageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly valueCode = VALUE_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;

  protected readonly basic = { html: basicHtml, ts: basicTs, css: basicCss };
  protected readonly forms = { html: formsHtml, ts: formsTs, css: formsCss };
  protected readonly groups = { html: groupsHtml, ts: groupsTs, css: groupsCss };
  protected readonly loading = { html: loadingHtml, ts: loadingTs, css: loadingCss };
  protected readonly states = { html: statesHtml, ts: statesTs, css: statesCss };
  protected readonly templates = { html: templatesHtml, ts: templatesTs, css: templatesCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: SELECT_INPUTS };
  protected readonly outputs: DocsApiTable = { kind: 'outputs', rows: SELECT_OUTPUTS };
  protected readonly slots: DocsApiTable = { kind: 'slots', rows: SELECT_SLOTS };
  protected readonly methods: DocsApiTable = { kind: 'methods', rows: SELECT_METHODS };
  protected readonly hooks = SELECT_HOOKS;
  protected readonly keys = SELECT_KEYS;
  protected readonly triggerTokens = SELECT_TRIGGER_TOKENS;
  protected readonly panelTokens = SELECT_PANEL_TOKENS;
}

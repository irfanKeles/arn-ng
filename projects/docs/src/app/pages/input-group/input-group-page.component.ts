import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { DocsTableComponent } from '../../api/docs-table.component';
import { TokenTableComponent } from '../../api/token-table.component';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { InputGroupAddonExampleComponent } from './examples/addon.example';
import addonCss from './examples/addon.example.css?source' with { loader: 'text' };
import addonHtml from './examples/addon.example.html?source' with { loader: 'text' };
import addonTs from './examples/addon.example.ts?source' with { loader: 'text' };
import { InputGroupBasicExampleComponent } from './examples/basic.example';
import basicCss from './examples/basic.example.css?source' with { loader: 'text' };
import basicHtml from './examples/basic.example.html?source' with { loader: 'text' };
import basicTs from './examples/basic.example.ts?source' with { loader: 'text' };
import { InputGroupClearExampleComponent } from './examples/clear.example';
import clearCss from './examples/clear.example.css?source' with { loader: 'text' };
import clearHtml from './examples/clear.example.html?source' with { loader: 'text' };
import clearTs from './examples/clear.example.ts?source' with { loader: 'text' };
import { InputGroupIconsExampleComponent } from './examples/icons.example';
import iconsCss from './examples/icons.example.css?source' with { loader: 'text' };
import iconsHtml from './examples/icons.example.html?source' with { loader: 'text' };
import iconsTs from './examples/icons.example.ts?source' with { loader: 'text' };
import { InputGroupInvalidExampleComponent } from './examples/invalid.example';
import invalidCss from './examples/invalid.example.css?source' with { loader: 'text' };
import invalidHtml from './examples/invalid.example.html?source' with { loader: 'text' };
import invalidTs from './examples/invalid.example.ts?source' with { loader: 'text' };
import { InputGroupLoadingExampleComponent } from './examples/loading.example';
import loadingCss from './examples/loading.example.css?source' with { loader: 'text' };
import loadingHtml from './examples/loading.example.html?source' with { loader: 'text' };
import loadingTs from './examples/loading.example.ts?source' with { loader: 'text' };
import { InputGroupPasswordExampleComponent } from './examples/password.example';
import passwordCss from './examples/password.example.css?source' with { loader: 'text' };
import passwordHtml from './examples/password.example.html?source' with { loader: 'text' };
import passwordTs from './examples/password.example.ts?source' with { loader: 'text' };
import { InputGroupRtlExampleComponent } from './examples/rtl.example';
import rtlCss from './examples/rtl.example.css?source' with { loader: 'text' };
import rtlHtml from './examples/rtl.example.html?source' with { loader: 'text' };
import rtlTs from './examples/rtl.example.ts?source' with { loader: 'text' };
import { InputGroupSizesExampleComponent } from './examples/sizes.example';
import sizesCss from './examples/sizes.example.css?source' with { loader: 'text' };
import sizesHtml from './examples/sizes.example.html?source' with { loader: 'text' };
import sizesTs from './examples/sizes.example.ts?source' with { loader: 'text' };
import { InputGroupStatesExampleComponent } from './examples/states.example';
import statesCss from './examples/states.example.css?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };
import statesTs from './examples/states.example.ts?source' with { loader: 'text' };
import { InputGroupVariantsExampleComponent } from './examples/variants.example';
import variantsCss from './examples/variants.example.css?source' with { loader: 'text' };
import variantsHtml from './examples/variants.example.html?source' with { loader: 'text' };
import variantsTs from './examples/variants.example.ts?source' with { loader: 'text' };
import {
  INPUT_GROUP_COLOR_TOKENS,
  INPUT_GROUP_CONTENT,
  INPUT_GROUP_INPUT_TOKENS,
  INPUT_GROUP_INPUTS,
  INPUT_GROUP_KEYS,
  INPUT_GROUP_MOTION_TOKENS,
  INPUT_GROUP_SIZE_TOKENS,
} from './input-group.api';

const IMPORT_CODE = `import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
// For action buttons in the group
import { ArnButton } from '@arn-ng/ui/button';`;

const REVEAL_CODE = `/* Edge's own reveal button, in a password field that has a show button of yours */
.arn-input-group > .arn-input::-ms-reveal {
  display: none;
}`;

const OVERRIDE_CODE = `/* Inputs and input groups in a dense form: the group follows the input tokens */
.form-dense {
  --arn-input-height: 2rem;
  --arn-input-radius: var(--arn-radius-sm);
}

/* Only the groups, not the bare inputs */
.toolbar {
  --arn-input-group-bg: var(--arn-muted);
}

/* One group: a single class wins over the group rules */
.postcode-group {
  inline-size: 10rem;
}

/* The input inside a group: a class on the group plus the input class */
.amount-group > .arn-input {
  text-align: end;
}`;

@Component({
  selector: 'docs-input-group-page',
  imports: [
    ApiTableComponent,
    CodeBlockComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    InputGroupAddonExampleComponent,
    InputGroupBasicExampleComponent,
    InputGroupClearExampleComponent,
    InputGroupIconsExampleComponent,
    InputGroupInvalidExampleComponent,
    InputGroupLoadingExampleComponent,
    InputGroupPasswordExampleComponent,
    InputGroupRtlExampleComponent,
    InputGroupSizesExampleComponent,
    InputGroupStatesExampleComponent,
    InputGroupVariantsExampleComponent,
    RouterLink,
    TokenTableComponent,
  ],
  templateUrl: './input-group-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class InputGroupPageComponent {
  protected readonly importCode = IMPORT_CODE;
  protected readonly overrideCode = OVERRIDE_CODE;
  protected readonly revealCode = REVEAL_CODE;

  protected readonly basic = { html: basicHtml, ts: basicTs, css: basicCss };
  protected readonly variants = { html: variantsHtml, ts: variantsTs, css: variantsCss };
  protected readonly icons = { html: iconsHtml, ts: iconsTs, css: iconsCss };
  protected readonly addon = { html: addonHtml, ts: addonTs, css: addonCss };
  protected readonly password = { html: passwordHtml, ts: passwordTs, css: passwordCss };
  protected readonly clear = { html: clearHtml, ts: clearTs, css: clearCss };
  protected readonly loading = { html: loadingHtml, ts: loadingTs, css: loadingCss };
  protected readonly invalid = { html: invalidHtml, ts: invalidTs, css: invalidCss };
  protected readonly states = { html: statesHtml, ts: statesTs, css: statesCss };
  protected readonly sizes = { html: sizesHtml, ts: sizesTs, css: sizesCss };
  protected readonly rtl = { html: rtlHtml, ts: rtlTs, css: rtlCss };

  protected readonly inputs: DocsApiTable = { kind: 'inputs', rows: INPUT_GROUP_INPUTS };
  protected readonly content: DocsApiTable = { kind: 'slots', rows: INPUT_GROUP_CONTENT };
  protected readonly keys = INPUT_GROUP_KEYS;
  protected readonly sizeTokens = INPUT_GROUP_SIZE_TOKENS;
  protected readonly colorTokens = INPUT_GROUP_COLOR_TOKENS;
  protected readonly motionTokens = INPUT_GROUP_MOTION_TOKENS;
  protected readonly inputTokens = INPUT_GROUP_INPUT_TOKENS;
}

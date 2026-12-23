import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArnPreset } from '@arn-ng/ui/theme';
import { ApiTableComponent } from '../../api/api-table.component';
import type { DocsApiTable } from '../../api/docs-api';
import { CodeBlockComponent } from '../../code/code-block.component';
import { ExampleComponent } from '../../example/example.component';
import { DocsSectionComponent } from '../../toc/docs-section.component';
import { DocsTableComponent } from '../../api/docs-table.component';
import {
  CONFIG_PROPERTIES,
  CONFIG_SERVICE_METHODS,
  DEFAULTS_PRECEDENCE,
} from './configuration.api';
import {
  ConfigurationDefaultsExampleComponent,
  EXAMPLE_DEFAULTS,
} from './examples/defaults.example';
import defaultsCss from './examples/defaults.example.css?source' with { loader: 'text' };
import defaultsHtml from './examples/defaults.example.html?source' with { loader: 'text' };
import defaultsTs from './examples/defaults.example.ts?source' with { loader: 'text' };
import { ConfigurationPillExampleComponent } from './examples/pill.example';
import pillCss from './examples/pill.example.css?source' with { loader: 'text' };
import pillHtml from './examples/pill.example.html?source' with { loader: 'text' };
import pillTs from './examples/pill.example.ts?source' with { loader: 'text' };
import { ConfigurationLocaleExampleComponent } from './examples/locale.example';
import localeCss from './examples/locale.example.css?source' with { loader: 'text' };
import localeHtml from './examples/locale.example.html?source' with { loader: 'text' };
import localeTs from './examples/locale.example.ts?source' with { loader: 'text' };
import { ConfigurationSectionsExampleComponent } from './examples/sections.example';
import sectionsCss from './examples/sections.example.css?source' with { loader: 'text' };
import sectionsHtml from './examples/sections.example.html?source' with { loader: 'text' };
import sectionsTs from './examples/sections.example.ts?source' with { loader: 'text' };

const GLOBAL_CODE = `// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideArn } from '@arn-ng/ui/core';

export const appConfig: ApplicationConfig = {
  providers: [provideArn({ size: 'sm', ripple: true, applyToDocument: true })],
};`;

const SECTION_CODE = `<!-- Everything inside follows these values; sections can be nested -->
<div arnConfig size="sm" density="compact" colorScheme="dark">
  …
</div>`;

const RUNTIME_CODE = `import { inject } from '@angular/core';
import { ArnConfigService } from '@arn-ng/ui/core';

const config = inject(ArnConfigService);

config.setDensity('compact');
config.update({ colorScheme: 'dark', direction: 'rtl' });
config.density(); // 'compact': every field is also a signal`;

/** `{ a: 'x', b: { c: 'y' } }`, as TypeScript source on one line. */
function literal(value: unknown): string {
  if (typeof value === 'string') {
    return `'${value}'`;
  }

  const entries = Object.entries(value as Record<string, unknown>).map(
    ([key, item]) => `${key}: ${literal(item)}`,
  );

  return `{ ${entries.join(', ')} }`;
}

/** Built from the object the section example uses, so the two cannot drift apart. */
const DEFAULTS_CODE = `import { provideArn } from '@arn-ng/ui/core';

provideArn({
  size: 'lg',
  defaults: {
${Object.entries(EXAMPLE_DEFAULTS)
  .map(([component, fields]) => `    ${component}: ${literal(fields)},`)
  .join('\n')}
  },
});
// Every component with a size has a default here, so none of them is lg.
// size: 'lg' reaches only components without a default and your own code that reads
// injectArnConfig('size').`;

/** Shown only: written on the site it would change the site's own buttons. */
const PILL_ROOT_CODE = `/* Your global stylesheet: every button is a pill */
:root {
  --arn-button-radius: var(--arn-radius-full);
}`;

/** The preset of the pill code: shown on the page, applied by the spec. */
export const PILL_PRESET = {
  components: { button: { radius: 'var(--arn-radius-full)' } },
} as const satisfies ArnPreset;

const PILL_PRESET_CODE = `// app.config.ts: every button is a pill
provideArnTheme(defineArnPreset({
  components: { button: { radius: '${PILL_PRESET.components.button.radius}' } },
}))`;

export const THEME_CODE = `// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideArn } from '@arn-ng/ui/core';
import { defineArnPreset, provideArnTheme } from '@arn-ng/ui/theme';

export const appConfig: ApplicationConfig = {
  providers: [
    provideArn({ size: 'sm' }), // how the components behave
    provideArnTheme(defineArnPreset({ semantic: { radius: '0.5rem' } })), // how they look
  ],
};`;

const OWN_CODE = `import { Component, input } from '@angular/core';
import { injectArnConfig, type ArnSize } from '@arn-ng/ui/core';

@Component({ selector: 'app-tag', template: '…' })
export class TagComponent {
  /** Not given (undefined): the configuration decides. */
  readonly size = input<ArnSize>();
  protected readonly resolvedSize = injectArnConfig('size', this.size);
  protected readonly messages = injectArnConfig().messages;
}`;

const MESSAGES_CODE = `import { provideArn } from '@arn-ng/ui/core';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';

provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR });

// Or change single texts; the rest stays as it is
provideArn({ messages: { common: { cancel: 'Dismiss' } } });`;

const DIRECTION_CODE = `<!-- The whole application: set it on <html>, also right for server rendering -->
<html dir="rtl">

<!-- One part of the page -->
<div arnConfig direction="rtl">…</div>

<!-- An icon that points somewhere is mirrored in RTL -->
<svg class="arn-rtl-mirror" …>…</svg>`;

@Component({
  selector: 'docs-configuration-page',
  imports: [
    ApiTableComponent,
    CodeBlockComponent,
    ConfigurationDefaultsExampleComponent,
    ConfigurationLocaleExampleComponent,
    ConfigurationPillExampleComponent,
    ConfigurationSectionsExampleComponent,
    DocsSectionComponent,
    DocsTableComponent,
    ExampleComponent,
    RouterLink,
  ],
  templateUrl: './configuration-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'docs-page' },
})
export class ConfigurationPageComponent {
  protected readonly globalCode = GLOBAL_CODE;
  protected readonly sectionCode = SECTION_CODE;
  protected readonly runtimeCode = RUNTIME_CODE;
  protected readonly ownCode = OWN_CODE;
  protected readonly messagesCode = MESSAGES_CODE;
  protected readonly directionCode = DIRECTION_CODE;
  protected readonly defaultsCode = DEFAULTS_CODE;
  protected readonly pillRootCode = PILL_ROOT_CODE;
  protected readonly pillPresetCode = PILL_PRESET_CODE;
  protected readonly themeCode = THEME_CODE;
  protected readonly defaultsPrecedence = DEFAULTS_PRECEDENCE;

  protected readonly defaultsExample = { html: defaultsHtml, ts: defaultsTs, css: defaultsCss };
  protected readonly pill = { html: pillHtml, ts: pillTs, css: pillCss };

  protected readonly locale = { html: localeHtml, ts: localeTs, css: localeCss };
  protected readonly sections = { html: sectionsHtml, ts: sectionsTs, css: sectionsCss };

  protected readonly properties: DocsApiTable = { kind: 'properties', rows: CONFIG_PROPERTIES };
  protected readonly methods: DocsApiTable = { kind: 'methods', rows: CONFIG_SERVICE_METHODS };
}

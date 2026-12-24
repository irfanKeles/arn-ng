import libraryPackage from '../../../../../ui/package.json?source' with { loader: 'text' };
import greetingHtml from './first-component/greeting.html?source' with { loader: 'text' };
import greetingTs from './first-component/greeting.ts?source' with { loader: 'text' };

/** A peer dependency of the library, as its package.json states it. */
export interface DocsPeerDependency {
  readonly name: string;
  readonly range: string;
}

/**
 * The `peerDependencies` of a package.json text. The requirements on the page come from the
 * library's own manifest, so they cannot drift from what npm enforces.
 */
export function peerDependencies(manifest: string): readonly DocsPeerDependency[] {
  const parsed: unknown = JSON.parse(manifest);
  const peers: unknown =
    typeof parsed === 'object' && parsed !== null
      ? Reflect.get(parsed, 'peerDependencies')
      : undefined;

  if (typeof peers !== 'object' || peers === null) {
    return [];
  }

  return Object.entries(peers)
    .filter((entry): entry is [string, string] => typeof entry[1] === 'string')
    .map(([name, range]) => ({ name, range }));
}

/** The text of `projects/ui/package.json`. */
export const LIBRARY_PACKAGE_JSON = libraryPackage;

export const LIBRARY_PEERS = peerDependencies(LIBRARY_PACKAGE_JSON);

/** A browser and the first version the library supports. */
export interface DocsBrowserSupport {
  readonly name: string;
  readonly version: string;
}

/**
 * The browser baseline (decisions 2026-11, "Tarayıcı tabanı"; 2026-12 for Firefox). The CSS
 * `light-dark()` function sets Chrome, Edge and Safari; the `:has()` selector of the input group
 * sets Firefox (121). Below it there is no fallback.
 */
export const BROWSER_SUPPORT: readonly DocsBrowserSupport[] = [
  { name: 'Chrome', version: '123' },
  { name: 'Edge', version: '123' },
  { name: 'Firefox', version: '121' },
  { name: 'Safari (macOS and iOS)', version: '17.5' },
];

// The steps below are the ones the local registry runs went through (Verdaccio, Angular 22;
// local-package-test.md).

export const INSTALL_COMMAND = 'npm install @arn-ng/ui';

/**
 * The first component, as its files are on disk: `greeting.spec.ts` renders the same files, so
 * the code on the page is the code that was compiled and tested.
 */
export const GREETING_TS = greetingTs.trimEnd();
export const GREETING_HTML = greetingHtml.trimEnd();

/**
 * The two changes to `src/app/app.ts` as `ng new` (Angular CLI 22) writes it: a line for the
 * imports at the top, and the `imports` line of its `@Component` decorator. Two parts, not the
 * whole file: pasted over the file, a whole-file snippet would drop `title`, which app.html reads.
 */
export const APP_TS_IMPORT = `import { Greeting } from './greeting';`;
export const APP_TS_IMPORTS = `imports: [RouterOutlet, Greeting],`;

export const APP_HTML_CHANGE = `<!-- src/app/app.html: under <h1>Hello, {{ title() }}</h1> and its paragraph -->
<app-greeting />`;

export const CONFIG_CODE = `// src/app/app.config.ts
import { ApplicationConfig } from '@angular/core';
import { provideArn } from '@arn-ng/ui/core';

export const appConfig: ApplicationConfig = {
  providers: [provideArn({ applyToDocument: true })],
};`;

export const LOCALE_CODE = `import { provideArn } from '@arn-ng/ui/core';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';

provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR });`;

export const IMPORT_CODE = `import { ArnConfigDirective, ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';
import { ArnSelect } from '@arn-ng/ui/select';
import { ArnRippleDirective } from '@arn-ng/ui/ripple';
import { defineArnPreset, provideArnTheme } from '@arn-ng/ui/theme';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';`;

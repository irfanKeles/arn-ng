// The global stylesheets the library was tried with, in its cascade layers (decisions 2026-12,
// "Cascade katmanları"). Each one was built for production with Angular 22 outside the repo and
// measured in Chromium, Firefox and WebKit: no component property changed, the framework's
// utilities won on the components and a backdrop color in a consumer layer won over CDK's. The
// Installation and Theming pages show these texts; css-layers.data.spec.ts checks their order.

/** A global stylesheet for one kind of setup. */
export interface DocsCssRecipe {
  readonly id: 'plain' | 'tailwind-3' | 'tailwind-4' | 'bootstrap-5' | 'reset';
  readonly label: string;
  readonly code: string;
}

export const PLAIN_RECIPE: DocsCssRecipe = {
  id: 'plain',
  label: 'Theme',
  code: `/* src/styles.css */
@layer cdk-overlay, arn;
@import '@arn-ng/ui/theme.css';`,
};

export const TAILWIND_3_RECIPE: DocsCssRecipe = {
  id: 'tailwind-3',
  label: 'Tailwind CSS v3',
  code: `/* src/styles.css: Tailwind CSS v3 */
@layer tailwind-base, cdk-overlay, arn, tailwind-utilities;
@import '@arn-ng/ui/theme.css';

@layer tailwind-base {
  @tailwind base;
}

@layer tailwind-utilities {
  @tailwind components;
  @tailwind utilities;
}`,
};

export const TAILWIND_4_RECIPE: DocsCssRecipe = {
  id: 'tailwind-4',
  label: 'Tailwind CSS v4',
  code: `/* src/styles.css: Tailwind CSS v4 */
@layer theme, base, cdk-overlay, arn, components, utilities;
@import 'tailwindcss';
@import '@arn-ng/ui/theme.css';`,
};

export const BOOTSTRAP_5_RECIPE: DocsCssRecipe = {
  id: 'bootstrap-5',
  label: 'Bootstrap 5',
  code: `/* src/styles.css: Bootstrap 5 */
@layer bootstrap, cdk-overlay, arn;
@import 'bootstrap/dist/css/bootstrap.css' layer(bootstrap);
@import '@arn-ng/ui/theme.css';`,
};

export const RESET_RECIPE: DocsCssRecipe = {
  id: 'reset',
  label: 'Your own reset',
  code: `/* src/styles.css: your own reset */
@layer reset, cdk-overlay, arn;
@import '@arn-ng/ui/theme.css';

@layer reset {
  *,
  ::before,
  ::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }
}`,
};

/** Every recipe, the plain one first. */
export const CSS_RECIPES: readonly DocsCssRecipe[] = [
  PLAIN_RECIPE,
  TAILWIND_3_RECIPE,
  TAILWIND_4_RECIPE,
  BOOTSTRAP_5_RECIPE,
  RESET_RECIPE,
];

/** The names in the first `@layer a, b;` statement of a stylesheet. */
export function layerOrder(css: string): readonly string[] {
  const statement = /@layer\s+([\w.-]+(?:\s*,\s*[\w.-]+)*)\s*;/.exec(
    css.replace(/\/\*[\s\S]*?\*\//g, ''),
  );

  return statement?.[1] ? statement[1].split(',').map((name) => name.trim()) : [];
}

/** A global stylesheet listed in angular.json, moved into a layer of styles.css. */
export const ANGULAR_JSON_BEFORE = `// angular.json: Bootstrap outside any layer, so it wins over the library
"styles": ["node_modules/bootstrap/dist/css/bootstrap.css", "src/styles.css"]`;

export const ANGULAR_JSON_AFTER = `// angular.json: only styles.css, which imports Bootstrap into a layer
"styles": ["src/styles.css"]`;

/** The library's own order statement and what stays outside it (Theming). */
export const LAYERS_CODE = `/* theme.css */
@layer arn.theme, arn.preset, arn.components;

@layer arn.theme { :root { color-scheme: light dark; --arn-…: …; } }
/* arn.preset: empty here; provideArnTheme() writes a TypeScript preset into it */
@layer arn.components { /* every rule that styles an element */ }

/* Outside the layers */
.dark { color-scheme: dark; }
.light { color-scheme: light; }
[data-density='compact'] { --arn-density: 0.875; }
.arn-overlay-host.arn-overlay-host-modal { z-index: var(--arn-z-modal); }
:where(.cdk-overlay-container) { z-index: var(--arn-z-overlay); }`;

/** Panel classes on the CDK pane: what a layered utility cannot change. */
export const PANE_CODE = `// The pane's display, position, box-sizing, pointer-events, max-width and
// max-height come from CDK, outside any layer: use the !important form
overlay.open(content, { preset: 'modal', injector, panelClass: ['!block'] }); // Tailwind v3
overlay.open(content, { preset: 'modal', injector, panelClass: ['block!'] }); // Tailwind v4`;

/** The same change as a rule of the consumer's, outside any layer. */
export const PANE_CSS_CODE = `/* Or a rule of yours outside any layer, with more than one class:
   CDK adds its styles later, so a single class would lose */
.arn-overlay-pane.my-pane {
  display: block;
}`;

export const HOOKS_CODE = `/* The severity, variant and size of the component, as attributes on its element */
.arn-button[data-variant='outline'] {
  --arn-button-border-color: var(--arn-primary);
}

/* One combination of the two */
.arn-badge[data-severity='destructive'][data-variant='soft'] {
  --arn-badge-border-color: transparent;
}

.arn-input[data-size='lg'],
.arn-button[data-size='lg'] {
  --arn-radius: 0.75rem;
}

/* A group's size is on the group only: the input inside keeps its own */
.arn-input-group[data-size='lg'] > .arn-input {
  font-weight: var(--arn-font-weight-medium);
}`;

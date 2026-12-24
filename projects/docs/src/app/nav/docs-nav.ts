import type { Type } from '@angular/core';
import type { Route, Routes } from '@angular/router';

/** Site name shown in the header and appended to every page title. */
export const DOCS_SITE_NAME = 'arn-ng';

/** A section of a page, as its `docs-section` declares it. */
export interface DocsNavSection {
  /** The id of the section heading; also the URL fragment. */
  readonly id: string;
  readonly heading: string;
}

/** A documentation page: one sidebar link and one lazy route. */
export interface DocsNavPage {
  /** URL path of the page (`/<slug>`), unique across the site. The empty slug is the home page. */
  readonly slug: string;
  readonly title: string;
  /**
   * The page's sections in page order, for the search. The pages are lazy, so this cannot be read
   * from them at run time; a spec renders every page and compares (`docs-nav-sections.spec.ts`).
   */
  readonly sections: readonly DocsNavSection[];
  /**
   * One sentence on what the page documents. Required for the pages of a category with a landing
   * page, whose cards show it (a spec checks).
   */
  readonly description?: string;
  readonly loadComponent: () => Promise<Type<unknown>>;
}

/** The icon before a category heading in the sidebar; the sidebar draws each one. */
export type DocsNavIcon = 'start' | 'guides' | 'components' | 'directives';

/** A sidebar group. A category without pages is not shown. */
export interface DocsNavCategory {
  readonly id: string;
  readonly title: string;
  readonly icon: DocsNavIcon;
  /**
   * An overview page of the category; its heading in the sidebar links to it. Not a search result:
   * the search looks at `pages` only.
   */
  readonly landing?: DocsNavPage;
  readonly pages: readonly DocsNavPage[];
}

/** The single source of the sidebar and the routes. Only pages that really exist are listed. */
export const DOCS_NAV: readonly DocsNavCategory[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    icon: 'start',
    pages: [
      {
        slug: '',
        title: 'Overview',
        sections: [
          { id: 'status', heading: 'Status' },
          { id: 'what-exists-today', heading: 'What exists today' },
          { id: 'try-the-settings', heading: 'Try the settings' },
        ],
        loadComponent: () =>
          import('../pages/overview/overview-page.component').then((m) => m.OverviewPageComponent),
      },
      {
        slug: 'installation',
        title: 'Installation',
        sections: [
          { id: 'requirements', heading: 'Requirements' },
          { id: 'browsers', heading: 'Browser support' },
          { id: 'install', heading: 'Install' },
          { id: 'theme', heading: 'Add the theme' },
          { id: 'first-component', heading: 'Your first component' },
          { id: 'frameworks', heading: 'CSS frameworks and resets' },
          { id: 'global-styles', heading: 'Stylesheets in angular.json' },
          { id: 'configuration', heading: 'Provide the configuration' },
          { id: 'imports', heading: 'Import what you use' },
        ],
        loadComponent: () =>
          import('../pages/installation/installation-page.component').then(
            (m) => m.InstallationPageComponent,
          ),
      },
    ],
  },
  {
    id: 'guides',
    title: 'Guides',
    icon: 'guides',
    pages: [
      {
        slug: 'configuration',
        title: 'Configuration',
        sections: [
          { id: 'precedence', heading: 'Precedence' },
          { id: 'global', heading: 'The application: provideArn' },
          { id: 'sections', heading: 'A part of the page: arnConfig' },
          { id: 'runtime', heading: 'At runtime: ArnConfigService' },
          { id: 'component-defaults', heading: 'Component defaults' },
          { id: 'own-code', heading: 'In your own components: injectArnConfig' },
          { id: 'locale-and-messages', heading: 'Locale and messages' },
          { id: 'direction', heading: 'Direction (RTL)' },
        ],
        loadComponent: () =>
          import('../pages/configuration/configuration-page.component').then(
            (m) => m.ConfigurationPageComponent,
          ),
      },
      {
        slug: 'theming',
        title: 'Theming',
        sections: [
          { id: 'theme-file', heading: 'The theme file' },
          { id: 'color-tokens', heading: 'Color tokens' },
          { id: 'dark-mode', heading: 'Dark mode' },
          { id: 'sizes', heading: 'Sizes' },
          { id: 'density', heading: 'Density' },
          { id: 'overriding', heading: 'Overriding tokens' },
          { id: 'preset', heading: 'TypeScript preset' },
          { id: 'layers', heading: 'Cascade layers' },
          { id: 'hooks', heading: 'Styling hooks' },
        ],
        loadComponent: () =>
          import('../pages/theming/theming-page.component').then((m) => m.ThemingPageComponent),
      },
      {
        slug: 'accessibility',
        title: 'Accessibility',
        sections: [
          { id: 'must-meet', heading: 'What every component must meet' },
          { id: 'target-size', heading: 'Target size' },
          { id: 'focus-ring', heading: 'Focus ring' },
          { id: 'reduced-motion', heading: 'Reduced motion' },
          { id: 'rtl', heading: 'RTL' },
          { id: 'testing', heading: 'How it is tested' },
          { id: 'known-limits', heading: 'Known limits' },
        ],
        loadComponent: () =>
          import('../pages/accessibility/accessibility-page.component').then(
            (m) => m.AccessibilityPageComponent,
          ),
      },
    ],
  },
  {
    id: 'components',
    title: 'Components',
    icon: 'components',
    landing: {
      slug: 'components',
      title: 'Components',
      sections: [{ id: 'directives', heading: 'Directives' }],
      loadComponent: () =>
        import('../pages/components/components-page.component').then(
          (m) => m.ComponentsPageComponent,
        ),
    },
    pages: [
      {
        slug: 'button',
        title: 'Button',
        description:
          'Triggers an action, or styles a link as a button, in several severities, variants and sizes.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'severity', heading: 'Severity' },
          { id: 'variants', heading: 'Variants' },
          { id: 'disabled', heading: 'Disabled' },
          { id: 'sizes', heading: 'Sizes' },
          { id: 'icons', heading: 'Icons' },
          { id: 'icon-only-and-round', heading: 'Icon only and round' },
          { id: 'as-a-link', heading: 'As a link' },
          { id: 'badge', heading: 'Badge' },
          { id: 'ripple', heading: 'Ripple' },
          { id: 'custom-colors', heading: 'Custom colors' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/button/button-page.component').then((m) => m.ButtonPageComponent),
      },
      {
        slug: 'badge',
        title: 'Badge',
        description: 'A short label, count or status, on its own or on a button.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'severity', heading: 'Severity' },
          { id: 'variants', heading: 'Variants' },
          { id: 'count', heading: 'Count' },
          { id: 'dot', heading: 'Dot' },
          { id: 'indicator', heading: 'Indicator' },
          { id: 'icons', heading: 'Icons' },
          { id: 'loading', heading: 'Loading' },
          { id: 'as-a-link', heading: 'As a link' },
          { id: 'disabled-link', heading: 'Disabled link' },
          { id: 'on-a-button', heading: 'On a button' },
          { id: 'your-own-class', heading: 'Your own class' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/badge/badge-page.component').then((m) => m.BadgePageComponent),
      },
      {
        slug: 'input',
        title: 'Input',
        description: "A text field with the library's sizes, states and form bindings.",
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'variants', heading: 'Variants' },
          { id: 'sizes', heading: 'Sizes' },
          { id: 'disabled-read-only-and-invalid', heading: 'Disabled, read-only and invalid' },
          { id: 'types', heading: 'Types' },
          { id: 'label-hint-and-error', heading: 'Label, hint and error' },
          { id: 'forms', heading: 'Forms' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/input/input-page.component').then((m) => m.InputPageComponent),
      },
      {
        slug: 'input-group',
        title: 'Input group',
        description: 'An input with icons, text or buttons inside its border.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'basic', heading: 'Basic' },
          { id: 'variants', heading: 'Variants' },
          { id: 'icons', heading: 'Icons' },
          { id: 'text-addon', heading: 'Text addon' },
          { id: 'show-password', heading: 'Show password' },
          { id: 'clear-button', heading: 'Clear button' },
          { id: 'loading', heading: 'Loading' },
          { id: 'invalid', heading: 'Invalid' },
          { id: 'disabled-and-read-only', heading: 'Disabled and read-only' },
          { id: 'sizes', heading: 'Sizes' },
          { id: 'rtl', heading: 'RTL' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/input-group/input-group-page.component').then(
            (m) => m.InputGroupPageComponent,
          ),
      },
      {
        slug: 'field',
        title: 'Field',
        description: 'A label, hints and errors linked to one control.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'basic', heading: 'Basic' },
          { id: 'errors', heading: 'Errors' },
          { id: 'forms', heading: 'Forms' },
          { id: 'disabled-and-read-only', heading: 'Disabled and read-only' },
          { id: 'with-an-input-group', heading: 'With an input group' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/field/field-page.component').then((m) => m.FieldPageComponent),
      },
      {
        slug: 'checkbox',
        title: 'Checkbox',
        description: 'A native checkbox with a mixed state, with or without a form.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'basic', heading: 'Basic' },
          { id: 'states', heading: 'Checked, mixed, disabled and read-only' },
          { id: 'select-all', heading: 'Select all' },
          { id: 'in-a-field', heading: 'In a field' },
          { id: 'forms', heading: 'Forms' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/checkbox/checkbox-page.component').then((m) => m.CheckboxPageComponent),
      },
      {
        slug: 'select',
        title: 'Select',
        description: 'One value from a list of any shape, with groups and your own templates.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'basic', heading: 'Basic' },
          { id: 'label-and-value', heading: 'Label and value' },
          { id: 'groups', heading: 'Groups and disabled options' },
          { id: 'templates', heading: 'Templates' },
          { id: 'loading', heading: 'Loading, empty and clearable' },
          { id: 'states', heading: 'Sizes, variants and states' },
          { id: 'forms', heading: 'Forms' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/select/select-page.component').then((m) => m.SelectPageComponent),
      },
    ],
  },
  {
    id: 'directives',
    title: 'Directives',
    icon: 'directives',
    pages: [
      {
        slug: 'ripple',
        title: 'Ripple',
        description: 'A wave from the pointer when an element is pressed.',
        sections: [
          { id: 'import', heading: 'Import' },
          { id: 'basic', heading: 'Basic' },
          { id: 'turning-it-on', heading: 'Turning it on' },
          { id: 'color', heading: 'Color' },
          { id: 'centered', heading: 'Centered' },
          { id: 'accessibility', heading: 'Accessibility' },
          { id: 'api', heading: 'API' },
          { id: 'styling', heading: 'Styling' },
        ],
        loadComponent: () =>
          import('../pages/ripple/ripple-page.component').then((m) => m.RipplePageComponent),
      },
    ],
  },
];

/** The categories that have at least one page. */
export function visibleCategories(nav: readonly DocsNavCategory[]): readonly DocsNavCategory[] {
  return nav.filter((category) => category.pages.length > 0);
}

/** Document title of a page. */
export function pageTitle(title: string): string {
  return `${title} · ${DOCS_SITE_NAME}`;
}

/** Every page that has a route: each category's landing page, then its pages. */
export function routedPages(nav: readonly DocsNavCategory[]): readonly DocsNavPage[] {
  return nav.flatMap((category) =>
    category.landing ? [category.landing, ...category.pages] : category.pages,
  );
}

/** One lazy route per page, landing pages included. */
export function buildRoutes(nav: readonly DocsNavCategory[]): Routes {
  return routedPages(nav).map((page): Route => ({
    path: page.slug,
    pathMatch: 'full',
    title: pageTitle(page.title),
    loadComponent: page.loadComponent,
  }));
}

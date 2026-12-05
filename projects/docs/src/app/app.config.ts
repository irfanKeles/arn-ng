import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from '@angular/core';
import {
  provideRouter,
  withInMemoryScrolling,
  type InMemoryScrollingOptions,
} from '@angular/router';
import { provideArn } from '@arn-ng/ui/core';

import { routes } from './app.routes';
import { DocsSettingsService } from './settings/docs-settings.service';

/**
 * How the router scrolls: back and forward restore the position, a fragment scrolls to its anchor
 * (with the offset the shell gives the viewport scroller). Exported for the shell spec.
 */
export const DOCS_ROUTER_SCROLLING: InMemoryScrollingOptions = {
  scrollPositionRestoration: 'enabled',
  anchorScrolling: 'enabled',
};

export const appConfig: ApplicationConfig = {
  providers: [
    // Stable since Angular 20.2; the docs app runs zoneless to exercise the library that way.
    provideZonelessChangeDetection(),
    provideRouter(routes, withInMemoryScrolling(DOCS_ROUTER_SCROLLING)),
    provideArn({ applyToDocument: true }),
    // Runs after provideArn's initializer and before the first render: no flash of the defaults.
    provideAppInitializer(() => {
      inject(DocsSettingsService).restore();
    }),
  ],
};

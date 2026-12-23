import {
  CSP_NONCE,
  DestroyRef,
  DOCUMENT,
  type EnvironmentProviders,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
} from '@angular/core';
import { presetToCss } from './preset.css';
import type { ArnPreset } from './preset.types';

/** The attribute that marks the element, so a second run (hydration after SSR) finds it. */
export const THEME_ATTRIBUTE = 'data-arn-theme';

/**
 * Writes a preset as CSS custom properties: one `<style>` element at the end of `<head>`, its
 * rules in `@layer arn.preset` (above the library's tokens, below any unlayered CSS of the
 * application). Root only, one per document. The element takes the `CSP_NONCE`; it is written on
 * the server too, and the browser reuses it. It is removed when the application is destroyed.
 *
 * ```ts
 * export const appConfig: ApplicationConfig = {
 *   providers: [provideArnTheme(defineArnPreset({ semantic: { primary: 'oklch(55% 0.2 260deg)' } }))],
 * };
 * ```
 */
export function provideArnTheme(preset: ArnPreset): EnvironmentProviders {
  const css = presetToCss(preset);

  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      const doc = inject(DOCUMENT);
      const nonce = inject(CSP_NONCE, { optional: true });
      let element = doc.head.querySelector<HTMLStyleElement>(`style[${THEME_ATTRIBUTE}]`);

      if (!element) {
        element = doc.createElement('style');
        element.setAttribute(THEME_ATTRIBUTE, '');

        if (nonce) {
          element.setAttribute('nonce', nonce);
        }

        // At the end: at the start, `@layer arn.preset` would be the first mention of `arn` and put
        // it before the layers the application declares (`@layer cdk-overlay, arn;`, Tailwind)
        doc.head.appendChild(element);
      }

      if (element.textContent !== css) {
        element.textContent = css;
      }

      const owned = element;

      inject(DestroyRef).onDestroy(() => {
        owned.remove();
      });
    }),
  ]);
}

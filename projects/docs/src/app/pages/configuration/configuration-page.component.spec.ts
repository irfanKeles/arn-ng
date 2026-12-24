import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { ArnConfigDirective, ArnConfigService, provideArn, type ArnConfig } from '@arn-ng/ui/core';
import { defineArnPreset, provideArnTheme } from '@arn-ng/ui/theme';
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { apiMismatches } from '../../api/testing/expect-api';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import { AppComponent } from '../../app.component';
import { routes } from '../../app.routes';
import { DOCS_STORAGE } from '../../settings/docs-storage';
import { DOCS_NARROW_VIEWPORT, DOCS_TOC_VIEWPORT } from '../../shell/viewport';
import {
  ConfigurationPageComponent,
  PILL_PRESET,
  THEME_CODE,
} from './configuration-page.component';
import { CONFIG_PROPERTIES, CONFIG_SERVICE_METHODS } from './configuration.api';
import { EXAMPLE_DEFAULTS } from './examples/defaults.example';

describe('ConfigurationPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<ConfigurationPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(ConfigurationPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function section(element: HTMLElement, id: string): HTMLElement {
    return query(element, `docs-section:has(#${id})`);
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const { element } = await render();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Configuration');
      expect(element.classList.contains('docs-page')).toBe(true);
    });

    it('lists its sections under "On this page", in order', async () => {
      await render();

      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((entry) => entry.id()),
      ).toEqual([
        'precedence',
        'global',
        'sections',
        'runtime',
        'component-defaults',
        'own-code',
        'locale-and-messages',
        'direction',
      ]);
    });

    it('links only to pages that exist, among them Installation and Ripple', async () => {
      const { element } = await render();
      const hrefs = Array.from(element.querySelectorAll('a[href]')).map((link) =>
        link.getAttribute('href'),
      );

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(hrefs).toContain('/installation');
      expect(hrefs).toContain('/ripple');
      expect(hrefs).toContain('/theming');
    });

    it('states the four levels of precedence, strongest first', async () => {
      const levels = Array.from(
        section((await render()).element, 'precedence').querySelectorAll('ol > li'),
      ).map((item) => text(item));

      expect(levels.length).toBe(4);
      expect(levels[0]).toContain("component's own input");
      expect(levels[1]).toContain('arnConfig');
      expect(levels[2]).toContain('provideArn()');
      expect(levels[3]).toContain('library default');
    });

    it('warns that density, color scheme and direction need applyToDocument or a section', async () => {
      const { element } = await render();

      expect(text(section(element, 'global'))).toContain(
        'Density, color scheme and direction work through CSS.',
      );
      expect(text(section(element, 'direction'))).toContain('alone changes only the setting');
    });
  });

  describe('the theme: provideArnTheme', () => {
    it('precedence: tokens are written in CSS or with provideArnTheme(), linked to the preset section', async () => {
      const element = section((await render()).element, 'precedence');

      expect(text(element)).toContain(
        'written in CSS or in TypeScript with provideArnTheme() (TypeScript preset)',
      );
      expect(element.querySelector('a[href="/theming#preset"]')).not.toBeNull();
    });

    it('the application section puts provideArn and provideArnTheme side by side in app.config.ts', async () => {
      const element = section((await render()).element, 'global');
      const blocks = Array.from(element.querySelectorAll('pre')).map((pre) => text(pre));

      expect(text(query(element, '.docs-config-theme'))).toContain(
        'provideArn() decides how the components behave; provideArnTheme() from @arn-ng/ui/theme decides how they look.',
      );
      expect(query(element, '.docs-config-theme a[href="/theming#preset"]')).toBeTruthy();
      expect(THEME_CODE).toContain("from '@arn-ng/ui/theme'");
      expect(
        blocks.some((code) => code.includes('provideArn({') && code.includes('provideArnTheme(')),
      ).toBe(true);
    });

    it('round buttons as a preset: the code shows button.radius, and the preset makes every button a pill', async () => {
      const element = section((await render()).element, 'component-defaults');
      const blocks = Array.from(element.querySelectorAll('pre')).map((pre) => text(pre));

      expect(blocks.some((code) => code.includes("radius: 'var(--arn-radius-full)'"))).toBe(true);

      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [provideArnTheme(defineArnPreset(PILL_PRESET))],
      });
      TestBed.inject(Router);

      const root = getComputedStyle(document.documentElement);

      expect(root.getPropertyValue('--arn-button-radius').trim()).toBe(
        root.getPropertyValue('--arn-radius-full').trim(),
      );

      TestBed.resetTestingModule();

      expect(
        getComputedStyle(document.documentElement).getPropertyValue('--arn-button-radius'),
      ).toBe('');
    });
  });

  describe('tables', () => {
    it('lists exactly the fields of ArnConfig, which are the inputs of arnConfig', () => {
      expect(apiMismatches(ArnConfigDirective, { inputs: CONFIG_PROPERTIES })).toEqual([]);
    });

    it('gives the defaults of the library', () => {
      const defaults = Object.fromEntries(CONFIG_PROPERTIES.map((row) => [row.name, row.default]));
      const expected: Partial<Record<keyof ArnConfig, string>> = {
        size: "'md'",
        density: "'comfortable'",
        colorScheme: "'system'",
        direction: "'auto'",
        ripple: 'false',
        forms: "{ showErrorsOn: 'touched' }",
        defaults: '{}',
      };

      for (const [name, value] of Object.entries(expected)) {
        expect(`${name}: ${String(defaults[name])}`).toBe(`${name}: ${value}`);
      }

      // What a fresh service reads back, for the fields with a fixed default
      TestBed.configureTestingModule({ providers: [provideArn()] });

      const config = TestBed.inject(ArnConfigService);

      expect([config.size(), config.density(), config.colorScheme(), config.ripple()]).toEqual([
        'md',
        'comfortable',
        'system',
        false,
      ]);
      expect(config.forms()).toEqual({ showErrorsOn: 'touched' });
      // {} given: the sizes follow size, the severities and variants are the library ones
      expect(config.defaults()).toEqual({
        button: { size: 'md', severity: 'primary', variant: 'solid' },
        badge: { severity: 'primary', variant: 'solid' },
        input: { size: 'md', variant: 'outline' },
      });
    });

    it('lists exactly the public methods of ArnConfigService', () => {
      // TypeScript's private is not visible at runtime: the known private methods are named here,
      // so a new public method still fails this spec until it is documented.
      const privateMethods = ['writeToDocument'];
      const documented = CONFIG_SERVICE_METHODS.map((row) => row.name);
      const methods = Object.getOwnPropertyNames(ArnConfigService.prototype).filter(
        (name) => name !== 'constructor' && !name.startsWith('ɵ'),
      );

      expect(methods.filter((name) => !documented.includes(name))).toEqual(privateMethods);
      expect(documented.filter((name) => !methods.includes(name))).toEqual([]);
    });

    it('renders the Properties and Methods tables', async () => {
      const captions = Array.from((await render()).element.querySelectorAll('caption')).map(
        (caption) => text(caption),
      );

      expect(captions).toEqual(['Properties', 'Methods', "Precedence of a component's look"]);
    });
  });

  describe('examples', () => {
    it('shows the two locale examples in the Locale and messages section', async () => {
      const examples = section((await render()).element, 'locale-and-messages').querySelectorAll(
        'docs-example',
      );

      expect(
        Array.from(examples).map((example) => example.querySelector('*:first-child > *')?.tagName),
      ).toEqual(['DOCS-CONFIGURATION-LOCALE-EXAMPLE', 'DOCS-CONFIGURATION-SECTIONS-EXAMPLE']);
    });
  });

  describe('component defaults', () => {
    /** [data-size, data-severity, data-variant] of an element. */
    function look(element: Element): (string | null)[] {
      return ['data-size', 'data-severity', 'data-variant'].map((name) =>
        element.getAttribute(name),
      );
    }

    /** The four corner radii, as one string. */
    function radius(element: Element): string {
      const style = getComputedStyle(element);

      return [
        style.borderStartStartRadius,
        style.borderStartEndRadius,
        style.borderEndStartRadius,
        style.borderEndEndRadius,
      ].join(' ');
    }

    it('gives the precedence of a look in four levels, strongest first', async () => {
      const rows = Array.from(
        section((await render()).element, 'component-defaults').querySelectorAll('tbody tr'),
      ).map((row) => text(query(row, 'th')));

      expect(rows).toEqual([
        "1. The component's input",
        '2. The component default',
        '3. The size setting',
        '4. The library default',
      ]);
    });

    it('the provideArn code shows the very object of the section example', async () => {
      const code = text(query(section((await render()).element, 'component-defaults'), 'pre'));

      expect(code).toContain("button: { size: 'sm', severity: 'secondary', variant: 'outline' },");
      expect(code).toContain("badge: { severity: 'secondary' },");
      expect(code).toContain("input: { size: 'sm', variant: 'filled' },");
      expect(Object.keys(EXAMPLE_DEFAULTS)).toEqual(['button', 'badge', 'input']);
    });

    it('the live example: the application, a section with defaults, and size="lg" inside it', async () => {
      const parts = Array.from(
        section((await render()).element, 'component-defaults').querySelectorAll(
          'docs-configuration-defaults-example section',
        ),
      );
      const buttons = (part: Element): [Element, Element] => {
        const found = Array.from(part.querySelectorAll('.arn-button'));

        return [found[0] ?? part, found[1] ?? part];
      };

      expect(parts.length).toBe(3);
      const [app, withDefaults, nested] = parts as [Element, Element, Element];
      // control: the application has no defaults
      expect(look(buttons(app)[0])).toEqual(['md', 'primary', 'solid']);
      expect(look(query(app, '.arn-badge'))).toEqual([null, 'primary', 'solid']);
      expect(query(app, '.arn-input').getAttribute('data-size')).toBe('md');
      // the section defaults, and an own input that wins
      expect(look(buttons(withDefaults)[0])).toEqual(['sm', 'secondary', 'outline']);
      expect(look(buttons(withDefaults)[1])).toEqual(['sm', 'primary', 'solid']);
      expect(look(query(withDefaults, '.arn-badge'))).toEqual([null, 'secondary', 'solid']);
      expect(query(withDefaults, '.arn-input-group').getAttribute('data-size')).toBe('sm');
      expect(query(withDefaults, '.arn-input-group > .arn-input').getAttribute('data-size')).toBe(
        'sm',
      );
      // size="lg" inside the section does not beat the component default
      expect(look(buttons(nested)[0])).toEqual(['sm', 'secondary', 'outline']);
      expect(query(nested, '.arn-input').getAttribute('data-size')).toBe('sm');
    });

    it('warns about nested scopes and covers the input group, the missing reset and what has no default', async () => {
      const element = section((await render()).element, 'component-defaults');

      expect(text(query(element, '.docs-defaults-nested'))).toContain(
        'A component default given higher up wins over a nearer size.',
      );
      expect(text(query(element, '.docs-defaults-group'))).toContain('defaults.input.size');
      expect(text(query(element, '.docs-defaults-group'))).toContain('defaults.input.variant');
      expect(text(query(element, '.docs-defaults-reset'))).toContain(
        'There is no way back to "not given".',
      );
      // A space between the sentence and the code (&ngsp;): the template drops whitespace-only text
      expect(query(element, '.docs-defaults-reset').textContent).toContain(
        '"not given". ArnConfigService.setDefaults()',
      );
      const excluded = text(query(element, '.docs-defaults-excluded'));

      for (const name of [
        'disabled',
        'loading',
        'required',
        'aria-*',
        'round',
        '--arn-button-radius',
      ]) {
        expect(excluded).toContain(name);
      }
    });

    it('round buttons: the :root code is only shown; the live example sets the token on its container', async () => {
      const element = section((await render()).element, 'component-defaults');
      const blocks = Array.from(element.querySelectorAll('pre')).map((pre) => text(pre));
      const pills = Array.from(
        element.querySelectorAll('docs-configuration-pill-example .arn-button'),
      );
      const plain = query(element, 'docs-configuration-defaults-example .arn-button');

      expect(
        blocks.some((code) => code.includes(':root') && code.includes('--arn-button-radius')),
      ).toBe(true);
      expect(
        getComputedStyle(document.documentElement).getPropertyValue('--arn-button-radius'),
      ).toBe('');
      expect(pills.length).toBe(3);
      const [pill] = pills as [Element];
      // control: a button outside the container keeps the library radius
      expect(radius(pill)).not.toBe(radius(plain));
      // the token resolves to the value of --arn-radius-full (custom properties compute their var())
      expect(getComputedStyle(pill).getPropertyValue('--arn-button-radius').trim()).toBe(
        getComputedStyle(document.documentElement).getPropertyValue('--arn-radius-full').trim(),
      );
    });

    it('leaves the radius of the header and sidebar controls as it is on another page', async () => {
      async function shellRadii(url: string): Promise<{ radii: string[]; token: string }> {
        TestBed.resetTestingModule();
        TestBed.configureTestingModule({
          providers: [
            provideRouter(routes),
            provideArn({ applyToDocument: true }),
            { provide: DOCS_NARROW_VIEWPORT, useValue: signal(false) },
            { provide: DOCS_TOC_VIEWPORT, useValue: signal(false) },
            { provide: DOCS_STORAGE, useValue: null },
          ],
        });

        const fixture = TestBed.createComponent(AppComponent);

        await TestBed.inject(Router).navigateByUrl(url);
        await fixture.whenStable();

        const element = fixture.nativeElement as HTMLElement;
        const controls = Array.from(
          element.querySelectorAll(
            '.docs-header button, .docs-header select, docs-sidebar button, docs-sidebar input',
          ),
        );
        const result = {
          radii: controls.map((control) => `${control.tagName}: ${radius(control)}`),
          token: getComputedStyle(document.documentElement).getPropertyValue('--arn-button-radius'),
        };

        // the page really is the one with the examples
        if (url === '/configuration') {
          expect(element.querySelectorAll('docs-configuration-pill-example').length).toBe(1);
        }
        fixture.destroy();
        // applyToDocument wrote to <html>: clean it before the next call, not only after the test
        resetDocument(document);

        return result;
      }

      const other = await shellRadii('/installation');
      const here = await shellRadii('/configuration');

      expect(here.radii.length).toBeGreaterThan(0);
      expect(here.radii).toEqual(other.radii);
      expect([here.token, other.token]).toEqual(['', '']);
    });
  });

  describe('layout', () => {
    it('does not make a 320px page scroll sideways', async () => {
      const { fixture, element } = await render();

      await expectNoPageOverflow(element, () => fixture.whenStable());
    });
  });

  describe('accessibility', () => {
    for (const mode of A11Y_MODES) {
      it(`has no violations in ${mode.name} mode`, async () => {
        const { fixture, element } = await render();

        TestBed.inject(ArnConfigService).update(mode.config);
        await fixture.whenStable();

        await expectNoA11yViolations(element);
      });
    }
  });
});

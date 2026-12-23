import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';
import { ArnRippleDirective } from '@arn-ng/ui/ripple';
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { CodeBlockComponent } from '../../code/code-block.component';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { defineArnPreset, provideArnTheme } from '@arn-ng/ui/theme';
import { DocsTocService } from '../../toc/docs-toc.service';
import { A11Y_MODES } from '../../testing/render-example';
import { InstallationPageComponent } from './installation-page.component';
import { CSS_RECIPES, PANE_CODE, PANE_CSS_CODE } from './css-layers.data';
import {
  APP_HTML_CHANGE,
  APP_TS_IMPORT,
  APP_TS_IMPORTS,
  BROWSER_SUPPORT,
  GREETING_HTML,
  GREETING_TS,
  LIBRARY_PACKAGE_JSON,
  LIBRARY_PEERS,
  peerDependencies,
} from './installation.data';

describe('InstallationPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<InstallationPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(InstallationPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function codeBlocks(fixture: ComponentFixture<unknown>): CodeBlockComponent[] {
    return fixture.debugElement
      .queryAll(By.directive(CodeBlockComponent))
      .map((debug) => debug.componentInstance as CodeBlockComponent);
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const { element } = await render();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Installation');
      expect(element.classList.contains('docs-page')).toBe(true);
    });

    it('starts with a note that the package is not on npm yet and the steps are for 0.1.0', async () => {
      const { element } = await render();
      const note = query(element, '[role="note"]');

      expect(element.querySelector('h1')?.nextElementSibling).toBe(note);
      expect(text(note)).toContain('Not on npm yet.');
      expect(text(note)).toContain('0.1.0');
    });

    it('lists its sections under "On this page", in order', async () => {
      await render();

      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((section) => section.id()),
      ).toEqual([
        'requirements',
        'browsers',
        'install',
        'theme',
        'first-component',
        'frameworks',
        'global-styles',
        'configuration',
        'imports',
      ]);
    });

    it('links only to pages that exist', async () => {
      expect(unknownInternalLinks((await render()).element)).toEqual([]);
    });

    it('links to the Configuration and Theming pages for the details', async () => {
      const { element } = await render();
      const hrefs = Array.from(element.querySelectorAll('a[href]')).map((link) =>
        link.getAttribute('href'),
      );

      expect(hrefs).toContain('/configuration');
      expect(hrefs).toContain('/theming');
    });

    it('has no example blocks, only code blocks', async () => {
      const { fixture, element } = await render();

      expect(element.querySelector('docs-example')).toBeNull();
      expect(codeBlocks(fixture).length).toBe(19);
    });
  });

  describe('requirements', () => {
    it('reads the peer dependencies from the library package.json', () => {
      const manifest = JSON.parse(LIBRARY_PACKAGE_JSON) as {
        name: string;
        peerDependencies: Record<string, string>;
      };

      expect(manifest.name).toBe('@arn-ng/ui');
      expect(LIBRARY_PEERS).toEqual(
        Object.entries(manifest.peerDependencies).map(([name, range]) => ({ name, range })),
      );
      expect(LIBRARY_PEERS.map((peer) => peer.name)).toContain('@angular/cdk');
    });

    it('shows every peer with its range', async () => {
      const { element } = await render();
      const items = Array.from(element.querySelectorAll('.docs-peers li')).map((item) =>
        Array.from(item.querySelectorAll('code')).map((code) => text(code)),
      );

      expect(items).toEqual(LIBRARY_PEERS.map((peer) => [peer.name, peer.range]));
    });

    it('ignores a manifest without peers or with a non-string range', () => {
      expect(peerDependencies('{}')).toEqual([]);
      expect(peerDependencies('{"peerDependencies":{"a":"^1.0.0","b":1}}')).toEqual([
        { name: 'a', range: '^1.0.0' },
      ]);
    });
  });

  describe('browser support', () => {
    it('names the minimum versions light-dark() and :has() set', () => {
      expect(BROWSER_SUPPORT).toEqual([
        { name: 'Chrome', version: '123' },
        { name: 'Edge', version: '123' },
        { name: 'Firefox', version: '121' },
        { name: 'Safari (macOS and iOS)', version: '17.5' },
      ]);
    });

    it('shows every browser with its version, and says light-dark() and :has() set them', async () => {
      const { element } = await render();
      const section = query(element, 'docs-section:has(#browsers)');
      const items = Array.from(section.querySelectorAll('.docs-browsers li')).map((item) =>
        text(item),
      );

      expect(items).toEqual(
        BROWSER_SUPPORT.map((browser) => `${browser.name} ${browser.version} and later`),
      );
      expect(text(section)).toContain('light-dark()');
      expect(text(section)).toContain(':has()');
    });

    it('says older browsers get no fallback', async () => {
      const section = query((await render()).element, 'docs-section:has(#browsers)');

      expect(text(section)).toContain('Older browsers get no fallback');
    });
  });

  describe('code', () => {
    it('writes shell commands as shellscript and the rest as typescript, html or css', async () => {
      const { fixture } = await render();

      expect(codeBlocks(fixture).map((block) => block.language())).toEqual([
        'shellscript',
        'css',
        'typescript',
        'html',
        'typescript',
        'typescript',
        'html',
        'css',
        'css',
        'css',
        'css',
        'typescript',
        'css',
        'typescript',
        'typescript',
        'css',
        'typescript',
        'typescript',
        'typescript',
      ]);
    });

    it('uses the steps the local registry runs went through', async () => {
      const { fixture } = await render();
      const blocks = codeBlocks(fixture).map((block) => block.code());
      const [install, theme] = blocks;
      const [config, locale] = blocks.slice(-3);

      expect(install).toBe('npm install @arn-ng/ui');
      expect(theme).toContain("@import '@arn-ng/ui/theme.css';");
      expect(config).toContain("import { provideArn } from '@arn-ng/ui/core';");
      expect(locale).toContain("provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR });");
    });

    it('imports only entry points that resolve', () => {
      // These imports compile in this spec: the entry points named on the page exist.
      expect(typeof provideArn).toBe('function');
      expect(ArnConfigService).toBeDefined();
      expect(ArnRippleDirective).toBeDefined();
      expect(ArnButton).toBeDefined();
      expect(ArnBadge).toBeDefined();
      expect(ArnInput).toBeDefined();
      expect(ArnInputGroup).toBeDefined();
      expect([ArnField, ArnFieldLabel, ArnFieldHint, ArnFieldError].every(Boolean)).toBe(true);
      expect(ArnCheckbox).toBeTruthy();
      expect([defineArnPreset, provideArnTheme].every((fn) => typeof fn === 'function')).toBe(true);
      expect(ARN_MESSAGES_TR.common?.cancel).toBe('Vazgeç');
    });
  });

  describe('your first component', () => {
    it('shows greeting.ts and greeting.html as they are on disk, then the App changes in three parts', async () => {
      const blocks = codeBlocks((await render()).fixture);

      expect(
        blocks.slice(2, 7).map((block) => [block.label(), block.language(), block.code()]),
      ).toEqual([
        ['greeting.ts', 'typescript', GREETING_TS],
        ['greeting.html', 'html', GREETING_HTML],
        ['app.ts', 'typescript', APP_TS_IMPORT],
        ['app.ts', 'typescript', APP_TS_IMPORTS],
        ['app.html', 'html', APP_HTML_CHANGE],
      ]);
    });

    it('keeps the App snippets consistent with the greeting files', () => {
      const selector = /selector: '([a-z-]+)'/.exec(GREETING_TS)?.[1];
      const className = /export class (\w+) \{/.exec(GREETING_TS)?.[1];

      expect(selector).toBe('app-greeting');
      expect(className).toBe('Greeting');
      expect(GREETING_TS).toContain('imports: [ArnButton, ArnInput]');
      expect(GREETING_TS).not.toContain('provideArn');
      expect(APP_TS_IMPORT).toBe(`import { ${String(className)} } from './greeting';`);
      expect(APP_TS_IMPORTS).toBe(`imports: [RouterOutlet, ${String(className)}],`);
      expect(APP_HTML_CHANGE).toContain(`<${String(selector)} />`);
    });

    it('sends readers with a framework or a reset to the next section first', async () => {
      const { element } = await render();
      const section = query(element, 'docs-section:has(#first-component)');

      expect(text(section)).toContain(
        'Using Tailwind, Bootstrap or a CSS reset? Do the next section first',
      );
      expect(section.querySelector('a[href="/installation#frameworks"]')).not.toBeNull();
      expect(section.nextElementSibling?.querySelector('h2')?.id).toBe('frameworks');
    });

    it('says what to do about the light start page of ng new with a dark system theme', async () => {
      const section = query((await render()).element, 'docs-section:has(#first-component)');

      expect(text(section)).toContain(
        'The ng new start page has its own light colors: with a dark system theme, put class="light" on <html> or replace the start page.',
      );
    });

    it('says the preset element takes the CSP nonce, with a link to the preset section', async () => {
      const section = query((await render()).element, 'docs-section:has(#configuration)');

      expect(text(section)).toContain('the CSP_NONCE provider or the ngCspNonce attribute');
      expect(section.querySelector('a[href="/theming#preset"]')).not.toBeNull();
    });

    it('says provideArn() is not needed and links to the component defaults', async () => {
      const section = query((await render()).element, 'docs-section:has(#first-component)');

      expect(text(section)).toContain(
        'provideArn() is not needed for this; without it every component uses its defaults.',
      );
      expect(section.querySelector('a[href="/configuration#component-defaults"]')).not.toBeNull();
    });
  });

  describe('cascade layers', () => {
    it('shows every recipe from the shared source, the plain one in the theme step', async () => {
      const { fixture } = await render();
      const blocks = codeBlocks(fixture);

      // The theme step is block 1; the first component's five blocks come before the recipes.
      expect([blocks[1], ...blocks.slice(7, 11)].map((block) => block?.code())).toEqual(
        CSS_RECIPES.map((recipe) => recipe.code),
      );
      expect(blocks.slice(7, 11).map((block) => block.label())).toEqual(
        CSS_RECIPES.slice(1).map((recipe) => recipe.label),
      );
    });

    it('says why cdk-overlay is in the order line and that the layers cannot be turned off', async () => {
      const section = text(query((await render()).element, 'docs-section:has(#theme)'));

      expect(section).toContain(
        'cdk-overlay is in the line because Angular CDK adds its overlay styles in that layer when the first overlay opens',
      );
      expect(section).toContain('There is no option to turn the layers off');
    });

    it('names the library rules that are outside the layers too, with a link to Theming', async () => {
      const section = query((await render()).element, 'docs-section:has(#theme)');

      expect(text(section)).toContain(
        'except over the few library rules that are outside the layers too: .dark / .light, [data-density] and the overlay z-index rules',
      );
      expect(section.querySelector('a[href="/theming#layers"]')).not.toBeNull();
    });

    it('shows the overlay pane fix as TypeScript and as CSS, in two blocks', async () => {
      const blocks = codeBlocks((await render()).fixture);
      const pane = blocks.findIndex((block) => block.code() === PANE_CODE);

      expect(pane).toBeGreaterThan(0);
      expect(blocks[pane]?.language()).toBe('typescript');
      expect(blocks[pane + 1]?.code()).toBe(PANE_CSS_CODE);
      expect(blocks[pane + 1]?.language()).toBe('css');
    });

    it('names what CDK keeps outside the layers on the pane, and what was not tried', async () => {
      const section = text(query((await render()).element, 'docs-section:has(#frameworks)'));

      expect(section).toContain(
        'display, position, box-sizing, pointer-events, max-width and max-height are outside any layer in CDK',
      );
      expect(section).toContain('it was the same before them');
      expect(section).toContain('@layer properties;');
      expect(section).toContain(
        "Bootstrap's Sass sources and Angular Material have not been tried",
      );
    });

    it('says what a stylesheet left in angular.json breaks', async () => {
      const section = text(query((await render()).element, 'docs-section:has(#global-styles)'));

      expect(section).toContain('Bootstrap 5 changes 9 properties of the components');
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

import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { THEME_CSS, themeStyleSheet } from '../../api/testing/theme-source';
import { scanTokens, tokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import { HOOKS_CODE, PLAIN_RECIPE } from '../installation/css-layers.data';
import { ThemingPageComponent } from './theming-page.component';
import { THEMING_TOKEN_GROUPS } from './theming.tokens';

describe('ThemingPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<ThemingPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(ThemingPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const { element } = await render();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Theming');
      expect(element.classList.contains('docs-page')).toBe(true);
    });

    it('lists its sections under "On this page", in order', async () => {
      await render();

      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((section) => section.id()),
      ).toEqual([
        'theme-file',
        'color-tokens',
        'dark-mode',
        'sizes',
        'density',
        'overriding',
        'preset',
        'layers',
        'hooks',
      ]);
    });

    it('links only to pages that exist, among them Configuration', async () => {
      const { element } = await render();

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(
        Array.from(element.querySelectorAll('a[href]')).map((link) => link.getAttribute('href')),
      ).toContain('/configuration');
    });

    it('links to Accessibility from the Sizes section', async () => {
      const { element } = await render();

      expect(
        element.querySelector('docs-section:has(#sizes) a[href="/accessibility"]'),
      ).not.toBeNull();
    });

    it('shows the five examples in their sections', async () => {
      const { element } = await render();
      const host = (id: string): string | undefined =>
        query(element, `docs-section:has(#${id})`).querySelector('docs-example > :first-child > *')
          ?.tagName;

      expect(['dark-mode', 'sizes', 'density', 'overriding', 'preset'].map(host)).toEqual([
        'DOCS-THEMING-DARK-MODE-EXAMPLE',
        'DOCS-THEMING-SIZES-EXAMPLE',
        'DOCS-THEMING-DENSITY-EXAMPLE',
        'DOCS-THEMING-OVERRIDE-EXAMPLE',
        'DOCS-THEMING-PRESET-EXAMPLE',
      ]);
    });

    it('the preset section names its layer, its entry point and links to the CSP note', async () => {
      const section = query((await render()).element, 'docs-section:has(#preset)');

      expect(text(section)).toContain('in the arn.preset cascade layer');
      expect(text(section)).toContain('@arn-ng/ui/theme');
      expect(text(section)).toContain('input.filled.bg');
      expect(section.querySelector('a[href="/installation#configuration"]')).not.toBeNull();
    });

    it('warns that derived tokens do not follow a base changed in a part of the page', async () => {
      expect(text(query((await render()).element, 'docs-section:has(#overriding)'))).toContain(
        'Derived tokens do not follow a base changed in a part of the page.',
      );
    });
  });

  describe('cascade layers', () => {
    it('starts the theme import with the plain recipe of Installation', async () => {
      const { element } = await render();

      expect(text(query(element, 'docs-section:has(#theme-file) docs-code-block'))).toContain(
        PLAIN_RECIPE.code,
      );
    });

    it('names the layers, what stays outside them and why', async () => {
      const section = text(query((await render()).element, 'docs-section:has(#layers)'));

      expect(section).toContain(
        'arn.theme for the tokens, arn.preset for a TypeScript preset and arn.components',
      );
      expect(section).toContain('a .cdk-overlay-container rule of yours wins over it');
      expect(section).toContain('There is no option to turn the layers off');
      expect(section).toContain('.dark and .light');
      expect(section).toContain('[data-density]');
      expect(section).toContain('@layer cdk-overlay');
    });

    it('says an unlayered html color-scheme turns off the system preference but not .dark', async () => {
      const section = text(query((await render()).element, 'docs-section:has(#dark-mode)'));

      expect(section).toContain("turns off the system's dark preference, but not .dark");
    });
  });

  describe('styling hooks', () => {
    @Component({
      imports: [ArnButton, ArnInput],
      template: `
        <button arnButton variant="outline" size="lg">Save</button>
        <button arnButton variant="outline">Cancel</button>
        <input arnInput inputSize="lg" aria-label="Name" />
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class HooksHost {}

    @Component({
      imports: [ArnButton, ArnInput, ArnInputGroup],
      template: `
        <arn-input-group size="lg" class="large">
          <input arnInput aria-label="Search" />
          <button arnButton variant="ghost" aria-label="Clear">x</button>
        </arn-input-group>
        <arn-input-group class="medium">
          <input arnInput aria-label="Filter" />
        </arn-input-group>
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class GroupHooksHost {}

    it("a group's size stays on the group: the input and the button inside keep their own", async () => {
      const fixture = TestBed.createComponent(GroupHooksHost);

      await fixture.whenStable();

      const element = fixture.nativeElement as HTMLElement;

      expect(
        ['.large', '.large > input', '.large > button', '.medium > input'].map((selector) =>
          query(element, selector).getAttribute('data-size'),
        ),
      ).toEqual(['lg', 'md', 'md', 'md']);
    });

    it("the example's group rule reaches the input inside a large group only", async () => {
      const style = document.createElement('style');

      style.textContent = HOOKS_CODE;
      document.head.append(style);

      try {
        const fixture = TestBed.createComponent(GroupHooksHost);

        await fixture.whenStable();

        const element = fixture.nativeElement as HTMLElement;
        const weight = (selector: string): string =>
          getComputedStyle(query(element, selector)).fontWeight;

        // Control: the input of the group without a size is not matched
        expect(weight('.medium > input')).toBe('400');
        expect(weight('.large > input')).toBe('500');
      } finally {
        style.remove();
      }
    });

    it('the example selects on the attributes the components write', async () => {
      const style = document.createElement('style');

      style.textContent = HOOKS_CODE;
      document.head.append(style);

      try {
        const fixture = TestBed.createComponent(HooksHost);

        await fixture.whenStable();

        const element = fixture.nativeElement as HTMLElement;
        const [large, medium] = Array.from(element.querySelectorAll('button'));
        const input = query(element, 'input');
        const primary = getComputedStyle(large ?? element).getPropertyValue('--arn-primary');

        expect(large?.getAttribute('data-variant')).toBe('outline');
        expect(large?.getAttribute('data-size')).toBe('lg');
        expect(medium?.getAttribute('data-size')).toBe('md');
        expect(input.getAttribute('data-size')).toBe('lg');
        expect(primary).not.toBe('');
        expect(
          getComputedStyle(large ?? element).getPropertyValue('--arn-button-border-color'),
        ).toBe(primary);
        expect(
          [large, medium, input].map(
            (item) => getComputedStyle(item ?? element).borderTopLeftRadius,
          ),
        ).toEqual(['9.6px', getComputedStyle(medium ?? element).borderTopLeftRadius, '9.6px']);
        expect(getComputedStyle(medium ?? element).borderTopLeftRadius).not.toBe('9.6px');
      } finally {
        style.remove();
      }
    });
  });

  describe('tables', () => {
    const scan = scanTokens(themeStyleSheet());
    // The theme file wraps long values over several lines; compare without the line breaks
    const theme = THEME_CSS.replace(/\s+/g, ' ');

    for (const group of THEMING_TOKEN_GROUPS) {
      it(`documents exactly the ${group.id} tokens of the theme`, () => {
        expect(tokenMismatches(group.rows, scan, group.inScope)).toEqual([]);
      });

      it(`gives each ${group.id} token the default the theme defines`, () => {
        const missing = group.rows
          .map((row) => `${row.name}: ${row.default};`)
          .filter((declaration) => !theme.includes(declaration));

        expect(missing).toEqual([]);
      });
    }

    it('gives every table its own caption', async () => {
      const captions = Array.from((await render()).element.querySelectorAll('caption')).map(
        (caption) => text(caption),
      );

      expect(captions).toEqual([
        'Palette',
        'Radius',
        'Typography',
        'Spacing and lines',
        'Semantic colors',
        'Control sizes',
        'Density',
      ]);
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

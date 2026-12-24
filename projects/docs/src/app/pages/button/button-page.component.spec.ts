import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnRippleDirective } from '@arn-ng/ui/ripple';
import buttonCss from '../../../../../ui/button/src/button.css?source' with { loader: 'text' };
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks, normalizeCss } from '../../api/testing/css-fallbacks';
import { directiveTemplateNames, expectApiMatchesComponent } from '../../api/testing/expect-api';
import { componentTokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import {
  BUTTON_COLOR_TOKENS,
  BUTTON_INPUTS,
  BUTTON_KEYS,
  BUTTON_SIZE_TOKENS,
  BUTTON_SLOTS,
  BUTTON_SEVERITY_TOKENS,
  BUTTON_VARIANT_TOKENS,
} from './button.api';
import { ButtonPageComponent } from './button-page.component';
import { exampleOptions } from '../../testing/example-card';

/** Every Styling row, in the order of the page: Size, Color, the severities, the variants. */
const ALL_TOKENS = [
  ...BUTTON_SIZE_TOKENS,
  ...BUTTON_COLOR_TOKENS,
  ...BUTTON_SEVERITY_TOKENS.flatMap((table) => table.rows),
  ...BUTTON_VARIANT_TOKENS.flatMap((table) => table.rows),
];
const SEVERITIES = ['primary', 'secondary', 'success', 'info', 'warning', 'destructive'];
const VARIANTS = ['outline', 'ghost'];

/** The ripple inputs the button opens through its host directive, under the button's names. */
const RIPPLE_ALIASES = ['ripple', 'rippleColor', 'rippleCentered'];

// The test build is AOT: binding a name the button does not open would fail to compile
@Component({
  imports: [ArnButton],
  template: `<button
    arnButton
    type="button"
    [ripple]="true"
    [rippleColor]="'red'"
    [rippleCentered]="true"
  >
    Save
  </button>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class RippleAliasesProbe {}

describe('ButtonPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<ButtonPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(ButtonPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  async function create(): Promise<HTMLElement> {
    return (await render()).element;
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const element = await create();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Button');
      expect(element.classList.contains('docs-page')).toBe(true);
    });

    it('lists its sections in the order of the component page template', async () => {
      await create();

      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((section) => section.id()),
      ).toEqual([
        'import',
        'severity',
        'variants',
        'disabled',
        'sizes',
        'icons',
        'icon-only-and-round',
        'as-a-link',
        'badge',
        'ripple',
        'custom-colors',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist, among them Accessibility from its Accessibility section', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(
        element.querySelector('docs-section:has(#accessibility) a[href="/accessibility"]'),
      ).not.toBeNull();
      expect(element.querySelector('docs-section:has(#ripple) a[href="/ripple"]')).not.toBeNull();
    });

    it('says the link variant underlines only on hover and press and does not suit running text', async () => {
      const section = text(query(await create(), 'docs-section:has(#variants)'));

      expect(section).toContain('underlined only on hover and while pressed');
      expect(section).toContain('not a fit for a link inside running text');
    });

    it('gives the two notes on --arn-button-color: light-dark() and the text of solid', async () => {
      const section = text(query(await create(), 'docs-section:has(#custom-colors)'));

      expect(section).toContain('light-dark(light, dark)');
      expect(section).toContain('is not computed from the color');
    });

    it('documents the ripple limit of a disabled button', async () => {
      const section = text(query(await create(), 'docs-section:has(#accessibility)'));

      expect(section).toContain('Known limit: the ripple on a disabled button.');
    });
  });

  describe('examples', () => {
    it('shows eleven examples, each with HTML, TS and CSS options', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-BUTTON-SEVERITY-EXAMPLE',
        'DOCS-BUTTON-VARIANTS-EXAMPLE',
        'DOCS-BUTTON-LOOKS-EXAMPLE',
        'DOCS-BUTTON-DISABLED-EXAMPLE',
        'DOCS-BUTTON-SIZES-EXAMPLE',
        'DOCS-BUTTON-ICONS-EXAMPLE',
        'DOCS-BUTTON-ICON-ONLY-EXAMPLE',
        'DOCS-BUTTON-LINK-EXAMPLE',
        'DOCS-BUTTON-BADGE-EXAMPLE',
        'DOCS-BUTTON-RIPPLE-EXAMPLE',
        'DOCS-BUTTON-CUSTOM-COLORS-EXAMPLE',
      ]);

      for (const example of examples) {
        expect(await exampleOptions(example, () => fixture.whenStable())).toEqual([
          'HTML',
          'TS',
          'CSS',
        ]);
      }
    });
  });

  describe('Accessibility', () => {
    it('has the keyboard table with Enter and Space', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');
      const keys = Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(keys).toEqual(BUTTON_KEYS.rows.map((row) => row.name));
      expect(keys).toEqual(expect.arrayContaining(['Enter', 'Space']));
    });
  });

  describe('API and Styling', () => {
    it('says where a default comes from: the component default, then the configuration', () => {
      const find = (name: string) => BUTTON_INPUTS.find((entry) => entry.name === name);
      const row = (name: string) => ({
        default: find(name)?.default,
        source: [
          find(name)?.description.includes('Not given') ?? false,
          find(name)?.description.includes('of the configuration') ?? false,
        ],
      });
      const cell = (name: string, key: string, fallback: string): boolean =>
        (find(name)?.description.includes(key) ?? false) &&
        (find(name)?.description.includes(fallback) ?? false);

      expect(row('variant')).toEqual({
        default: 'undefined',
        source: [true, true],
      });
      expect(cell('variant', 'defaults.button.variant', "'solid'")).toBe(true);
      expect(row('severity')).toEqual({ default: 'undefined', source: [true, true] });
      expect(cell('severity', 'defaults.button.severity', "'primary'")).toBe(true);
      expect(row('size')).toEqual({
        default: 'undefined',
        source: [true, true],
      });
      expect(cell('size', 'defaults.button.size', 'md by default')).toBe(true);
    });

    // reflectComponentType lists the component's own inputs, not those of its host directives
    it('documents exactly the own inputs of ArnButton', () => {
      expectApiMatchesComponent(ArnButton, {
        inputs: BUTTON_INPUTS.filter((row) => !RIPPLE_ALIASES.includes(row.name)),
      });
    });

    it('documents the three ripple inputs the button opens, and they bind', async () => {
      expect(
        BUTTON_INPUTS.map((row) => row.name).filter((name) => RIPPLE_ALIASES.includes(name)),
      ).toEqual(RIPPLE_ALIASES);
      expect(directiveTemplateNames(ArnRippleDirective)?.inputs.length).toBe(RIPPLE_ALIASES.length);

      const fixture = TestBed.createComponent(RippleAliasesProbe);

      await fixture.whenStable();

      expect((fixture.nativeElement as HTMLElement).querySelector('.arn-button')).not.toBeNull();
    });

    it('documents exactly the --arn-button-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(buttonCss);

      expect(
        componentTokenMismatches(ALL_TOKENS, sheet, (name) => name.startsWith('--arn-button-')),
      ).toEqual([]);
    });

    it('has one table per severity and one per variant with tokens, in the order of the inputs', () => {
      expect(
        BUTTON_SEVERITY_TOKENS.map((table) => [table.severity, table.rows.map((row) => row.name)]),
      ).toEqual(
        SEVERITIES.map((severity) => [
          severity,
          ['color', 'bg', 'fg', 'bg-hover', 'bg-active'].map(
            (property) => `--arn-button-${severity}-${property}`,
          ),
        ]),
      );
      expect(
        BUTTON_VARIANT_TOKENS.map((table) => [table.variant, table.rows.map((row) => row.name)]),
      ).toEqual(
        (
          [
            ['outline', ['bg', 'border-color', 'bg-hover', 'bg-active']],
            ['ghost', ['bg', 'bg-hover', 'bg-active']],
          ] as const
        ).map(([variant, properties]) => [
          variant,
          properties.map((property) => `--arn-button-${variant}-${property}`),
        ]),
      );
    });

    // The stylesheet writes the severity steps through private names (--_arn-button-*)
    it('a general color token falls back to the step the table names', () => {
      const css = normalizeCss(buttonCss);

      expect(
        BUTTON_COLOR_TOKENS.flatMap((row) => {
          const written = cssFallbacks(buttonCss, row.name);
          const property = /<severity>-([a-z-]+)/.exec(row.default)?.[1];

          if (property) {
            const name = `--_arn-button-severity${property === 'color' ? '' : `-${property}`}`;

            return [
              ...(written.some((value) => value.includes(`var(${name}`)) ? [] : [row.name]),
              ...SEVERITIES.filter(
                (severity) => !css.includes(`${name}: var(--arn-button-${severity}-${property}`),
              ).map((severity) => `${row.name}: ${severity} is not bound`),
            ];
          }

          const start = row.default.replace(', …)', ',');

          return written.some((value) => value.startsWith(start)) ||
            css.includes(`--_arn-button-ring: ${row.default};`)
            ? []
            : [`${row.name}: ${row.default} is not in [${written.join(' | ')}]`];
        }),
      ).toEqual([]);
    });

    it('each formula is one the stylesheet writes; <bg> is the fill, <color> the color in effect', () => {
      const css = normalizeCss(buttonCss);

      expect(
        [
          ...BUTTON_SEVERITY_TOKENS.flatMap(({ rows }) =>
            rows.map((row) => [row, '--_arn-button-severity'] as const),
          ),
          ...BUTTON_VARIANT_TOKENS.flatMap(({ rows }) =>
            rows.map((row) => [row, '--_arn-button-tone'] as const),
          ),
        ]
          .filter(([row]) => row.default.includes('<'))
          .map(
            ([row, color]) =>
              [
                row.name,
                row.default
                  .replaceAll('<bg>', 'var(--_arn-button-fill)')
                  .replaceAll('<color>', `var(${color})`)
                  // outline and ghost share one tint, over the fill below it (--_arn-button-under)
                  .replace(
                    /^(color-mix\(in oklab, var\(--_arn-button-tone\) 1[08]%, )(var\(--arn-background\)|transparent)\)$/,
                    '$1var(--_arn-button-under))',
                  ),
              ] as const,
          )
          .filter(([, value]) => !css.includes(value))
          .map(([name, value]) => `${name}: ${value} is not in the stylesheet`),
      ).toEqual([]);
    });

    // What the words of the table mean on the element: a token set to its documented value, with
    // <color> and <bg> written out, paints what the library paints
    it('a token set to its documented default changes nothing', async () => {
      const host = document.createElement('div');

      document.body.append(host);

      try {
        const changed: string[] = [];

        await create();

        for (const { severity, rows } of BUTTON_SEVERITY_TOKENS) {
          for (const row of rows.filter((entry) => !/hover|active/.test(entry.name))) {
            for (const scheme of ['light', 'dark']) {
              host.className = scheme;
              host.innerHTML = ['solid', 'outline']
                .map(
                  (variant) =>
                    `<span class="arn-button" data-severity="${severity}" data-variant="${variant}">x</span>`,
                )
                .join('');

              const paint = (): string =>
                Array.from(host.children, (element) => {
                  const style = getComputedStyle(element);

                  return [style.backgroundColor, style.color, style.borderTopColor].join(' ');
                }).join(' | ');
              const before = paint();

              if (row.default !== 'none') {
                host.style.setProperty(
                  row.name,
                  row.default.replaceAll('<color>', `var(--arn-${severity})`),
                );
              }
              if (paint() !== before) {
                changed.push(`${scheme} ${row.name}`);
              }
              host.removeAttribute('style');
            }
          }
        }

        expect(changed).toEqual([]);
      } finally {
        host.remove();
      }
    });

    it('gives each token, as its default, a fallback the stylesheet really writes (every size for <size>)', () => {
      const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'];

      expect(
        BUTTON_SIZE_TOKENS.flatMap((row) => {
          const written = cssFallbacks(buttonCss, row.name);
          const expected = row.default.includes('<size>')
            ? SIZES.map((size) => row.default.replaceAll('<size>', size))
            : [row.default];

          return expected
            .filter((value) => !written.includes(value))
            .map((value) => `${row.name}: ${value} is not in [${written.join(' | ')}]`);
        }),
      ).toEqual([]);
    });

    it('says there are no outputs and no public methods', async () => {
      const section = text(query(await create(), 'docs-section:has(#api)'));

      expect(section).toContain('no outputs and no public methods');
    });

    it('renders Inputs, Templates, Size and Color tables', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );
      const api = query(element, 'docs-section:has(#api)');
      const styling = query(element, 'docs-section:has(#styling)');
      const names = (root: HTMLElement): string[] =>
        Array.from(root.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(captions).toEqual([
        'Keyboard',
        'Inputs',
        'Templates',
        'Size',
        'Color',
        ...SEVERITIES.map((severity) => `${severity} severity`),
        ...VARIANTS.map((variant) => `${variant} variant`),
      ]);
      expect(names(api)).toEqual([
        ...BUTTON_INPUTS.map((row) => row.name),
        ...BUTTON_SLOTS.map((row) => row.name),
      ]);
      expect(names(styling)).toEqual(ALL_TOKENS.map((row) => row.name));
    });
  });

  // The library rules are in @layer arn.components and an unlayered rule beats them:
  // the site's own link and focus rules must skip buttons
  describe('site styles', () => {
    it('leaves a link styled as a button without the text-link color and underline', async () => {
      const element = await create();
      const link = query(element, 'docs-button-link-example a[data-variant="solid"]');
      const button = query(element, 'docs-button-variants-example button[data-variant="solid"]');

      expect(getComputedStyle(link).textDecorationLine).toBe('none');
      expect(getComputedStyle(link).color).toBe(getComputedStyle(button).color);
    });

    it('does not add the site focus outline to a button', async () => {
      const element = await create();
      const button = query(element, 'docs-button-variants-example button');

      button.focus({ focusVisible: true });

      expect(getComputedStyle(button).outlineColor).toBe('rgba(0, 0, 0, 0)');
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

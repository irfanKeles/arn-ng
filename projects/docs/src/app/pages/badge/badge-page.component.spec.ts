import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import badgeCss from '../../../../../ui/badge/src/badge.css?source' with { loader: 'text' };
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks, normalizeCss } from '../../api/testing/css-fallbacks';
import { expectApiMatchesComponent } from '../../api/testing/expect-api';
import { componentTokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import {
  BADGE_COLOR_TOKENS,
  BADGE_INPUTS,
  BADGE_KEYS,
  BADGE_MOTION_TOKENS,
  BADGE_SIZE_TOKENS,
  BADGE_SLOTS,
  BADGE_SEVERITY_TOKENS,
  BADGE_VARIANT_TOKENS,
  BADGE_WAYS,
} from './badge.api';
import { BadgePageComponent } from './badge-page.component';
import { exampleOptions } from '../../testing/example-card';

const LOOK_ROWS = [...BADGE_SEVERITY_TOKENS, ...BADGE_VARIANT_TOKENS].flatMap(
  (table) => table.rows,
);
/** Every Styling row, in the order of the page: Size, Color, the severities, the variants, Motion. */
const ALL_TOKENS = [
  ...BADGE_SIZE_TOKENS,
  ...BADGE_COLOR_TOKENS,
  ...LOOK_ROWS,
  ...BADGE_MOTION_TOKENS,
];
const SEVERITIES = ['primary', 'secondary', 'success', 'info', 'warning', 'destructive'];
const VARIANTS = ['soft', 'outline'];

describe('BadgePageComponent', () => {
  interface Page {
    fixture: ComponentFixture<BadgePageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(BadgePageComponent);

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
      expect(text(query(element, 'h1'))).toBe('Badge');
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
        'count',
        'dot',
        'indicator',
        'icons',
        'loading',
        'as-a-link',
        'disabled-link',
        'on-a-button',
        'your-own-class',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist, among them Button and Accessibility', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(
        element.querySelector('docs-section:has(#on-a-button) a[href="/button"]'),
      ).not.toBeNull();
      expect(
        element.querySelector('docs-section:has(#accessibility) a[href="/accessibility"]'),
      ).not.toBeNull();
    });

    it('says why a secondary dot uses --arn-muted-foreground (WCAG 1.4.11)', async () => {
      const section = text(query(await create(), 'docs-section:has(#dot)'));

      expect(section).toContain('WCAG 1.4.11');
      expect(section).toContain('--arn-muted-foreground');
    });

    it('names the status severities and says the color is not the only sign (WCAG 1.4.1)', async () => {
      const element = await create();
      const severities = text(query(element, 'docs-section:has(#severity)'));

      for (const severity of ['success', 'warning', 'info']) {
        expect(severities).toContain(severity);
      }
      expect(text(query(element, 'docs-section:has(#severity) .docs-note'))).toContain(
        'WCAG 1.4.1',
      );
      expect(text(query(element, 'docs-section:has(#accessibility)'))).toContain('WCAG 1.4.1');
    });

    it('shows the three ways side by side and the two notes on --arn-badge-color', async () => {
      const section = query(await create(), 'docs-section:has(#your-own-class)');

      expect(Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell))).toEqual(
        BADGE_WAYS.rows.map((row) => row.name),
      );
      expect(text(section)).toContain('light-dark(light, dark)');
      expect(text(section)).toContain('is not computed from the color');

      for (const code of [':root {', '.profile {', 'provideArnTheme({']) {
        expect(
          Array.from(section.querySelectorAll('pre')).some((block) => text(block).includes(code)),
        ).toBe(true);
      }
    });

    it('documents the start-icon limit of loading and that there is no end position', async () => {
      const section = text(query(await create(), 'docs-section:has(#loading)'));

      expect(section).toContain('there is no end position');
      expect(section).toContain('loses that icon while loading');
    });

    it('says the badge does not mirror icons and points to arn-rtl-mirror', async () => {
      const section = text(query(await create(), 'docs-section:has(#icons)'));

      expect(section).toContain('arn-rtl-mirror');
    });
  });

  describe('examples', () => {
    it('shows twelve examples, each with HTML, TS and CSS options, one from the Button page', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-BADGE-SEVERITY-EXAMPLE',
        'DOCS-BADGE-VARIANTS-EXAMPLE',
        'DOCS-BADGE-LOOKS-EXAMPLE',
        'DOCS-BADGE-COUNT-EXAMPLE',
        'DOCS-BADGE-DOT-EXAMPLE',
        'DOCS-BADGE-INDICATOR-EXAMPLE',
        'DOCS-BADGE-ICONS-EXAMPLE',
        'DOCS-BADGE-LOADING-EXAMPLE',
        'DOCS-BADGE-LINK-EXAMPLE',
        'DOCS-BADGE-DISABLED-LINK-EXAMPLE',
        'DOCS-BUTTON-BADGE-EXAMPLE',
        'DOCS-BADGE-OWN-CLASS-EXAMPLE',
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
    it('has the keyboard table and the LiveAnnouncer pattern', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');

      expect(Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell))).toEqual(
        BADGE_KEYS.rows.map((row) => row.name),
      );
      expect(text(section)).toContain('LiveAnnouncer');
      expect(text(section)).toContain('aria-hidden="true"');
    });
  });

  describe('API and Styling', () => {
    it('says where a default comes from: the component default, then the configuration', () => {
      const find = (name: string) => BADGE_INPUTS.find((entry) => entry.name === name);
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
      expect(cell('variant', 'defaults.badge.variant', "'solid'")).toBe(true);
      expect(row('severity')).toEqual({ default: 'undefined', source: [true, true] });
      expect(cell('severity', 'defaults.badge.severity', "'primary'")).toBe(true);
    });

    it('documents exactly the inputs of ArnBadge', () => {
      expectApiMatchesComponent(ArnBadge, { inputs: BADGE_INPUTS });
    });

    it('documents exactly the --arn-badge-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(badgeCss);

      expect(
        componentTokenMismatches(ALL_TOKENS, sheet, (name) => name.startsWith('--arn-badge-')),
      ).toEqual([]);
    });

    it('has one table per severity and one per variant with tokens, in the order of the inputs', () => {
      expect(
        BADGE_SEVERITY_TOKENS.map((table) => [table.severity, table.rows.map((row) => row.name)]),
      ).toEqual(
        SEVERITIES.map((severity) => [
          severity,
          ['color', 'bg', 'fg', 'bg-hover'].map(
            (property) => `--arn-badge-${severity}-${property}`,
          ),
        ]),
      );
      expect(
        BADGE_VARIANT_TOKENS.map((table) => [table.variant, table.rows.map((row) => row.name)]),
      ).toEqual(
        (
          [
            ['soft', ['border-color']],
            ['outline', ['bg', 'border-color', 'bg-hover']],
          ] as const
        ).map(([variant, properties]) => [
          variant,
          properties.map((property) => `--arn-badge-${variant}-${property}`),
        ]),
      );
    });

    // The stylesheet writes the severity steps through private names (--_arn-badge-*)
    it('a general color token falls back to the step the table names', () => {
      const css = normalizeCss(badgeCss);

      expect(
        BADGE_COLOR_TOKENS.flatMap((row) => {
          const written = cssFallbacks(badgeCss, row.name);
          const property = /<severity>-([a-z-]+)/.exec(row.default)?.[1];

          if (property) {
            const name = `--_arn-badge-severity${property === 'color' ? '' : `-${property}`}`;

            return [
              ...(written.some((value) => value.includes(`var(${name}`)) ? [] : [row.name]),
              ...SEVERITIES.filter(
                (severity) => !css.includes(`${name}: var(--arn-badge-${severity}-${property}`),
              ).map((severity) => `${row.name}: ${severity} is not bound`),
            ];
          }

          const start = row.default.replace(', …)', ',');

          return written.some((value) => value.startsWith(start)) ||
            css.includes(`--_arn-badge-ring: ${row.default};`)
            ? []
            : [`${row.name}: ${row.default} is not in [${written.join(' | ')}]`];
        }),
      ).toEqual([]);
    });

    it('each formula is one the stylesheet writes; <bg> is the fill, <color> the color in effect', () => {
      const css = normalizeCss(badgeCss);

      expect(
        [
          ...BADGE_SEVERITY_TOKENS.flatMap(({ rows }) =>
            rows.map((row) => [row, '--_arn-badge-severity'] as const),
          ),
          ...BADGE_VARIANT_TOKENS.flatMap(({ rows }) =>
            rows.map((row) => [row, '--_arn-badge-tone'] as const),
          ),
        ]
          .filter(([row]) => row.default.includes('<'))
          .map(
            ([row, color]) =>
              [
                row.name,
                row.default
                  .replaceAll('<bg>', 'var(--_arn-badge-fill)')
                  .replaceAll('<color>', `var(${color})`),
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

        for (const { severity, rows } of BADGE_SEVERITY_TOKENS) {
          for (const row of rows.filter((entry) => !/hover|active/.test(entry.name))) {
            for (const scheme of ['light', 'dark']) {
              host.className = scheme;
              host.innerHTML = ['solid', 'outline']
                .map(
                  (variant) =>
                    `<span class="arn-badge" data-severity="${severity}" data-variant="${variant}">x</span>`,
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

    it('documents every size and motion fallback of the stylesheet, in the default or the description', () => {
      const missing = [...BADGE_SIZE_TOKENS, ...BADGE_MOTION_TOKENS].flatMap((row) =>
        cssFallbacks(badgeCss, row.name)
          .filter((value) => value !== row.default && !row.description.includes(value))
          .map((value) => `${row.name}: ${value}`),
      );

      expect(missing).toEqual([]);
    });

    it('the documented sizes are the painted ones: 22px high, 8px padding, 6px with a count', async () => {
      const element = await create();
      const label = query(element, 'docs-badge-variants-example .arn-badge');
      const count = query(element, 'docs-badge-count-example .arn-badge');

      expect(label.getBoundingClientRect().height).toBe(22);
      expect(getComputedStyle(label).paddingInlineStart).toBe('8px');
      expect(getComputedStyle(count).paddingInlineStart).toBe('6px');
      expect(getComputedStyle(label).fontSize).toBe('12px');
    });

    it('says there are no outputs and no public methods', async () => {
      const section = text(query(await create(), 'docs-section:has(#api)'));

      expect(section).toContain('no outputs and no public methods');
    });

    it('renders Keyboard, Inputs, Templates, Size, Color, one table per severity and variant, Motion', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );
      const names = (root: HTMLElement): string[] =>
        Array.from(root.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(captions).toEqual([
        'Three ways to change a color',
        'Keyboard',
        'Inputs',
        'Templates',
        'Size',
        'Color',
        ...SEVERITIES.map((severity) => `${severity} severity`),
        ...VARIANTS.map((variant) => `${variant} variant`),
        'Motion',
      ]);
      expect(names(query(element, 'docs-section:has(#api)'))).toEqual([
        ...BADGE_INPUTS.map((row) => row.name),
        ...BADGE_SLOTS.map((row) => row.name),
      ]);
      expect(names(query(element, 'docs-section:has(#styling)'))).toEqual(
        ALL_TOKENS.map((row) => row.name),
      );
    });
  });

  // The library rules are in @layer arn.components and an unlayered rule beats them:
  // the site's own link and focus rules must skip badges
  describe('site styles', () => {
    it('leaves a link badge without the text-link underline, in its own color', async () => {
      const element = await create();
      const link = query(element, 'docs-badge-link-example a.arn-badge');
      const badge = query(element, 'docs-badge-variants-example .arn-badge');

      expect(getComputedStyle(link).textDecorationLine).toBe('none');
      expect(getComputedStyle(link).color).toBe(getComputedStyle(badge).color);
    });

    it('does not add the site focus outline to a link badge', async () => {
      const element = await create();
      const link = query(element, 'docs-badge-link-example a.arn-badge');

      link.focus({ focusVisible: true });

      expect(getComputedStyle(link).outlineColor).toBe('rgba(0, 0, 0, 0)');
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

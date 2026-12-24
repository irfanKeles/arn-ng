import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import badgeCss from '../../../../../ui/badge/src/badge.css?source' with { loader: 'text' };
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks } from '../../api/testing/css-fallbacks';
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
  BADGE_VARIANT_TOKENS,
} from './badge.api';
import { BadgePageComponent } from './badge-page.component';
import { exampleOptions } from '../../testing/example-card';

const VARIANT_ROWS = BADGE_VARIANT_TOKENS.flatMap((table) => table.rows);
/** Every Styling row, in the order of the page: Size, Color, one table per variant, Motion. */
const ALL_TOKENS = [
  ...BADGE_SIZE_TOKENS,
  ...BADGE_COLOR_TOKENS,
  ...VARIANT_ROWS,
  ...BADGE_MOTION_TOKENS,
];
const VARIANTS = ['default', 'secondary', 'destructive', 'success', 'warning', 'info', 'outline'];

/** The two colors of `light-dark(a, b)`; any other value is the same in both color schemes. */
function schemeColors(value: string): readonly [light: string, dark: string] {
  if (!value.startsWith('light-dark(')) {
    return [value, value];
  }

  const inner = value.slice('light-dark('.length, -1);
  let depth = 0;

  for (let index = 0; index < inner.length; index++) {
    const char = inner[index];

    depth += char === '(' ? 1 : char === ')' ? -1 : 0;

    if (char === ',' && depth === 0) {
      return [inner.slice(0, index).trim(), inner.slice(index + 1).trim()];
    }
  }

  return [value, value];
}

/**
 * A documented default with `<bg>` written out as the stylesheet does: the fill in effect, in the
 * first <bg> with the light library value and in the second with the dark one (the destructive
 * fill is written once per color scheme).
 */
function withFill(value: string, fill: (bg: string) => string, bg: string): string {
  const [light, dark] = schemeColors(bg);
  let seen = 0;

  return value.replaceAll('<bg>', () => fill(seen++ === 0 ? light : dark));
}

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
        'variants',
        'count',
        'dot',
        'icons',
        'loading',
        'as-a-link',
        'disabled-link',
        'on-a-button',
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

    it('says why the secondary and outline dots use --arn-muted-foreground (WCAG 1.4.11)', async () => {
      const section = text(query(await create(), 'docs-section:has(#dot)'));

      expect(section).toContain('WCAG 1.4.11');
      expect(section).toContain('--arn-muted-foreground');
    });

    it('names the status variants and says the color is not the only sign (WCAG 1.4.1)', async () => {
      const element = await create();
      const variants = text(query(element, 'docs-section:has(#variants)'));

      for (const variant of ['success', 'warning', 'info']) {
        expect(variants).toContain(variant);
      }
      expect(text(query(element, 'docs-section:has(#variants) .docs-note'))).toContain(
        'WCAG 1.4.1',
      );
      expect(text(query(element, 'docs-section:has(#accessibility)'))).toContain('WCAG 1.4.1');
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
    it('shows eight examples, each with HTML, TS and CSS options, the last from the Button page', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-BADGE-VARIANTS-EXAMPLE',
        'DOCS-BADGE-COUNT-EXAMPLE',
        'DOCS-BADGE-DOT-EXAMPLE',
        'DOCS-BADGE-ICONS-EXAMPLE',
        'DOCS-BADGE-LOADING-EXAMPLE',
        'DOCS-BADGE-LINK-EXAMPLE',
        'DOCS-BADGE-DISABLED-LINK-EXAMPLE',
        'DOCS-BUTTON-BADGE-EXAMPLE',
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
      expect(cell('variant', 'defaults.badge.variant', "'default'")).toBe(true);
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

    it('gives each token, as its default, a fallback the stylesheet really writes', () => {
      const plain = ALL_TOKENS.filter((row) => !row.default.includes('<'));

      expect(
        plain
          .filter((row) => !cssFallbacks(badgeCss, row.name).includes(row.default))
          .map(
            (row) =>
              `${row.name}: ${row.default} is not in [${cssFallbacks(badgeCss, row.name).join(' | ')}]`,
          ),
      ).toEqual([]);
    });

    it('has one table of four tokens per variant, in the order of the variant input', () => {
      expect(BADGE_VARIANT_TOKENS.map((table) => table.variant)).toEqual(VARIANTS);
      expect(BADGE_VARIANT_TOKENS.map((table) => table.rows.map((row) => row.name))).toEqual(
        VARIANTS.map((variant) =>
          ['bg', 'fg', 'border-color', 'bg-hover'].map(
            (property) => `--arn-badge-${variant}-${property}`,
          ),
        ),
      );
    });

    it('a general color token falls back to the token of every variant (<variant>)', () => {
      expect(
        BADGE_COLOR_TOKENS.filter((row) => row.default.includes('<variant>')).flatMap((row) => {
          const written = cssFallbacks(badgeCss, row.name);

          return VARIANTS.map((variant) =>
            row.default.replace('<variant>', variant).replace(', …)', ','),
          )
            .filter((prefix) => !written.some((value) => value.startsWith(prefix)))
            .map((prefix) => `${row.name}: no fallback starts with ${prefix}`);
        }),
      ).toEqual([]);
    });

    it('a derived link hover is written with <bg>, the fill in effect', () => {
      expect(
        BADGE_VARIANT_TOKENS.flatMap(({ variant, rows }) => {
          const bg = rows.find((row) => row.name.endsWith(`-${variant}-bg`))?.default ?? '';
          const fill = (value: string): string =>
            `var(--arn-badge-bg, var(--arn-badge-${variant}-bg, ${value}))`;

          return rows
            .filter((row) => row.default.includes('<bg>'))
            .flatMap((row) => {
              const written = cssFallbacks(badgeCss, row.name);
              const value = withFill(row.default, fill, bg);

              return written.includes(value)
                ? []
                : [`${row.name}: ${value} is not in [${written.join(' | ')}]`];
            });
        }),
      ).toEqual([]);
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

    it('renders Keyboard, Inputs, Templates, Size, Color, one table per variant and Motion', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );
      const names = (root: HTMLElement): string[] =>
        Array.from(root.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(captions).toEqual([
        'Keyboard',
        'Inputs',
        'Templates',
        'Size',
        'Color',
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

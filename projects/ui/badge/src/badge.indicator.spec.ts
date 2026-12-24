import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { expectNoA11yViolations } from '../../testing/a11y';
import { decode, encode, linearRgb, luminance } from '../../testing/contrast';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnBadge } from './badge';
import type { ArnBadgeVariant, ArnSeverity } from './badge.types';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-badge-indicator-host',
  imports: [ArnBadge],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<arn-badge>A</arn-badge>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly loading = signal(false);
  readonly text = signal('');
}

const SEVERITIES: readonly ArnSeverity[] = [
  'primary',
  'secondary',
  'success',
  'info',
  'warning',
  'destructive',
];
const VARIANTS: readonly ArnBadgeVariant[] = ['solid', 'soft', 'outline'];
const ICON = '<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h12" /></svg>';

describe('ArnBadge indicator', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(template: string): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  function el(root: Element, selector = '.arn-badge'): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  const mark = (element: Element): CSSStyleDeclaration => getComputedStyle(element, '::before');
  const drawn = (element: Element): boolean => mark(element).content !== 'none';
  const warnings = (): unknown[] =>
    vi.mocked(console.warn).mock.calls.map((call) => call[0] as unknown);

  /** Where the text starts and ends, in the badge: [from the left edge, from the right edge]. */
  function textInset(element: Element): [number, number] {
    const range = document.createRange();

    range.selectNodeContents(element);

    const text = range.getBoundingClientRect();
    const box = element.getBoundingClientRect();

    return [text.left - box.left, box.right - text.right];
  }

  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  describe('look', () => {
    it('a 6px dot in the text color with a 2px, 25% halo before the text; not without indicator', async () => {
      const { root } = await render(
        '<arn-badge indicator>Active</arn-badge><arn-badge class="plain">Active</arn-badge>',
      );
      const style = mark(el(root));

      expect([style.width, style.height]).toEqual(['6px', '6px']);
      expect(style.backgroundColor).toBe(getComputedStyle(el(root)).color);
      expect(style.boxShadow).toContain('0px 0px 0px 2px');
      expect(el(root).getAttribute('data-indicator')).toBe('');

      expect(drawn(el(root, '.plain'))).toBe(false);
      expect(el(root, '.plain').hasAttribute('data-indicator')).toBe(false);
    });

    it('does not change the height, in every severity and variant, on both faces', async () => {
      const { root } = await render(
        SEVERITIES.flatMap((severity) =>
          VARIANTS.map(
            (variant) =>
              `<arn-badge indicator severity="${severity}" variant="${variant}">A</arn-badge>
               <a arnBadge href="#x" indicator severity="${severity}" variant="${variant}">A</a>`,
          ),
        ).join(''),
      );
      const badges = Array.from(root.querySelectorAll('.arn-badge'));

      expect(badges.length).toBe(36);

      for (const badge of badges) {
        expect(badge.getBoundingClientRect().height).toBe(22);
        expect(mark(badge).backgroundColor).toBe(getComputedStyle(badge).color);
      }
    });

    it('sits at the start: 12px before the text, on the right in RTL', async () => {
      const { root } = await render(
        `<arn-badge class="plain">Active</arn-badge><arn-badge class="ltr" indicator>Active</arn-badge>
         <div dir="rtl"><arn-badge class="rtl" indicator>Active</arn-badge></div>`,
      );
      const [start, end] = textInset(el(root, '.plain'));
      const near = (value: number, expected: number): void => {
        expect(Math.abs(value - expected)).toBeLessThan(0.1);
      };
      const ltr = textInset(el(root, '.ltr'));
      const rtl = textInset(el(root, '.rtl'));

      // 6px dot + 2px margin (its halo) + the 4px gap
      near(ltr[0], start + 12);
      near(ltr[1], end);
      near(rtl[1], start + 12);
      near(rtl[0], end);
    });

    it('--arn-badge-indicator-size from a container', async () => {
      const { root } = await render(
        '<div style="--arn-badge-indicator-size: 8px"><arn-badge indicator>Active</arn-badge></div>',
      );

      expect([mark(el(root)).width, mark(el(root)).height]).toEqual(['8px', '8px']);
      expect(el(root).getBoundingClientRect().height).toBe(22);
    });
  });

  describe('with the other inputs', () => {
    it('dot wins: no indicator, a warning', async () => {
      const { root } = await render('<arn-badge dot label="Online" indicator />');

      expect([drawn(el(root)), el(root).hasAttribute('data-indicator')]).toEqual([false, false]);
      expect(warnings()).toEqual(['[@arn-ng/ui] ArnBadge: indicator is ignored on a dot badge.']);
    });

    it('count wins: no indicator, a single digit stays a circle, a warning', async () => {
      const { root } = await render('<arn-badge [count]="3" indicator />');
      const { width, height } = el(root).getBoundingClientRect();

      expect(drawn(el(root))).toBe(false);
      expect([width, height]).toEqual([22, 22]);
      expect(warnings()).toEqual([
        '[@arn-ng/ui] ArnBadge: indicator is ignored on a badge with a count.',
      ]);
    });

    it('loading: the spinner takes its place and it comes back, without a warning', async () => {
      const { host, root } = await render(
        '<arn-badge indicator [loading]="loading()">Syncing</arn-badge>',
      );

      expect(drawn(el(root))).toBe(true);

      host.loading.set(true);
      await fixture?.whenStable();
      expect(drawn(el(root))).toBe(false);
      expect(root.querySelector('.arn-badge-spinner')).not.toBeNull();

      host.loading.set(false);
      await fixture?.whenStable();
      expect(drawn(el(root))).toBe(true);
      expect(warnings()).toEqual([]);
    });

    it('an icon, at the start or at the end, is drawn too', async () => {
      const { root } = await render(
        `<arn-badge class="s" indicator>${ICON}Active</arn-badge><arn-badge class="e" indicator>Active${ICON}</arn-badge>`,
      );

      for (const selector of ['.s', '.e']) {
        expect(drawn(el(root, selector))).toBe(true);
        expect(el(root, `${selector} .icon`).getBoundingClientRect().width).toBe(12);
      }
      expect(warnings()).toEqual([]);
    });

    it('empty content stays hidden: no dot without a text', async () => {
      const { root } = await render('<arn-badge indicator></arn-badge>');

      expect(getComputedStyle(el(root)).display).toBe('none');
    });
  });

  describe('a11y', () => {
    it('adds no node and no text: the name of a link is its text', async () => {
      const { root } = await render('<a arnBadge href="#x" indicator>Active</a>');

      expect(el(root).children.length).toBe(0);
      expect(el(root).textContent).toBe('Active');
      expect(mark(el(root)).content).toBe('""');
    });

    for (const attributes of ['class="light"', 'class="dark"', 'class="light" dir="rtl"']) {
      it(`no axe violations (${attributes})`, async () => {
        const { root } = await render(
          `<div ${attributes} style="background: var(--arn-background); padding: 1rem">
             <arn-badge indicator severity="success" variant="soft">Active</arn-badge>
             <a arnBadge href="#x" indicator severity="destructive" variant="outline">Failed</a></div>`,
        );

        await expectNoA11yViolations(root);
      });
    }
  });

  // WCAG 1.4.11 does not require it (the text says it), but the dot is kept readable: against the
  // fill (the text's own ratio) and against its halo, at rest and on a hovered link
  describe('contrast ≥ 3:1', () => {
    const ratio = (a: number, b: number): number =>
      (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    /** The luminance of the 25% halo of `color` over `fill`, composited as the browser paints it. */
    const halo = (color: string, fill: string, page: string): number => {
      const top = linearRgb(color, page);
      const under = linearRgb(fill, page);
      const mixed = top.map((channel, index) =>
        decode(encode(channel) * 0.25 + encode(under[index] ?? 0) * 0.75),
      );

      return 0.2126 * (mixed[0] ?? 0) + 0.7152 * (mixed[1] ?? 0) + 0.0722 * (mixed[2] ?? 0);
    };

    for (const scheme of ['light', 'dark'] as const) {
      for (const surface of ['background', 'card'] as const) {
        it(`${scheme} on --arn-${surface}`, async () => {
          const { root } = await render(
            `<div class="${scheme}" style="background: var(--arn-${surface}); padding: 1rem">${SEVERITIES.flatMap(
              (severity) =>
                VARIANTS.map(
                  (variant) =>
                    `<a arnBadge href="#x" indicator severity="${severity}" variant="${variant}">A</a> `,
                ),
            ).join('')}</div>`,
          );
          const page = getComputedStyle(el(root, `.${scheme}`)).backgroundColor;
          const low: string[] = [];

          for (const link of Array.from(root.querySelectorAll('.arn-badge'))) {
            for (const hover of [false, true]) {
              if (hover) {
                await moveOnto(link);
              }

              const color = mark(link).backgroundColor;
              const own = getComputedStyle(link).backgroundColor;
              const fill = own === 'rgba(0, 0, 0, 0)' ? page : own;
              const dot = luminance(color, page);
              const name = `${link.getAttribute('data-severity') ?? ''} ${link.getAttribute('data-variant') ?? ''}${hover ? ' hover' : ''}`;
              const values = [
                ratio(dot, luminance(fill, page)),
                ratio(dot, halo(color, fill, page)),
              ];

              if (Math.min(...values) < 3) {
                low.push(`${name}: ${values.map((value) => value.toFixed(2)).join(' / ')}`);
              }
            }
            await moveOff(link);
          }

          expect(low).toEqual([]);
        });
      }
    }
  });
});

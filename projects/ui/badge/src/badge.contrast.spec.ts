import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { contrastRatio, luminance } from '../../testing/contrast';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnBadge } from './badge';
import type { ArnBadgeVariant, ArnSeverity } from './badge.types';

/** A badge, a link, a dot and a disabled link, all of the same severity and variant, on the test surface. */
const TEMPLATE =
  '<div class="arn-test-surface" [class]="scheme()" [attr.data-surface]="surface()">' +
  '<arn-badge [severity]="severity()" [variant]="variant()">Label</arn-badge> ' +
  '<a arnBadge href="#x" [severity]="severity()" [variant]="variant()">Link</a> ' +
  '<arn-badge class="dot" dot label="Dot" [severity]="severity()" [variant]="variant()" /> ' +
  '<a arnBadge href="#x" class="off" disabled [severity]="severity()" [variant]="variant()">Off</a>' +
  '</div>';

@Component({
  imports: [ArnBadge],
  template: TEMPLATE,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly surface = signal<'background' | 'card'>('background');
  readonly severity = signal<ArnSeverity>('primary');
  readonly variant = signal<ArnBadgeVariant>('solid');
}

type Pair = readonly [light: number, dark: number];

type Surface = 'background' | 'card';

/**
 * Text against fill, per severity and variant, light / dark, on --arn-background and --arn-card;
 * then the link hover on the same two (decisions 2026-12, "Severity ve variant"). The values were
 * calculated from the formulas of the decision and theme.css, outside the browser; the browser has
 * to paint them. The tightest: destructive soft link hover on the dark card.
 *
 * Disabled links are exempt: WCAG 1.4.3 does not apply to inactive user interface components. The
 * last test only pins their 0.5 opacity; no ratio is required of them.
 */
const EXPECTED: Readonly<
  Record<ArnSeverity, Record<ArnBadgeVariant, Record<Surface | 'hover' | 'cardHover', Pair>>>
> = {
  primary: {
    solid: {
      background: [17.16, 14.22],
      card: [17.16, 14.22],
      hover: [11.96, 9.77],
      cardHover: [11.96, 9.77],
    },
    soft: {
      background: [15.06, 12.28],
      card: [15.06, 10.51],
      hover: [12.59, 9.62],
      cardHover: [12.59, 8.2],
    },
    outline: {
      background: [17.91, 15.72],
      card: [17.91, 14.22],
      hover: [15.06, 12.28],
      cardHover: [15.06, 10.51],
    },
  },
  secondary: {
    solid: {
      background: [16.42, 14.48],
      card: [16.42, 14.48],
      hover: [11.19, 9.73],
      cardHover: [11.19, 9.73],
    },
    soft: {
      background: [16.42, 14.48],
      card: [16.42, 14.48],
      hover: [11.19, 9.73],
      cardHover: [11.19, 9.73],
    },
    outline: {
      background: [19.79, 18.96],
      card: [19.79, 17.16],
      hover: [18.15, 14.48],
      cardHover: [18.15, 14.48],
    },
  },
  success: {
    solid: {
      background: [4.94, 4.91],
      card: [4.94, 4.91],
      hover: [5.95, 6.53],
      cardHover: [5.95, 6.53],
    },
    soft: {
      background: [6.68, 9.3],
      card: [6.68, 8.08],
      hover: [5.96, 7.71],
      cardHover: [5.96, 6.67],
    },
    outline: {
      background: [4.94, 11.15],
      card: [4.94, 10.09],
      hover: [6.68, 9.3],
      cardHover: [6.68, 8.08],
    },
  },
  info: {
    solid: {
      background: [5.26, 6.49],
      card: [5.26, 6.49],
      hover: [6.3, 8.25],
      cardHover: [6.3, 8.25],
    },
    soft: {
      background: [6.97, 6.5],
      card: [6.97, 5.68],
      hover: [6.17, 5.64],
      cardHover: [6.17, 4.89],
    },
    outline: {
      background: [5.26, 7.51],
      card: [5.26, 6.79],
      hover: [6.97, 6.5],
      cardHover: [6.97, 5.68],
    },
  },
  warning: {
    solid: {
      background: [5.05, 4.8],
      card: [5.05, 4.8],
      hover: [6.07, 6.41],
      cardHover: [6.07, 6.41],
    },
    soft: {
      background: [6.78, 9.49],
      card: [6.78, 8.21],
      hover: [6.04, 7.8],
      cardHover: [6.04, 6.71],
    },
    outline: {
      background: [5.05, 11.53],
      card: [5.05, 10.43],
      hover: [6.78, 9.49],
      cardHover: [6.78, 8.21],
    },
  },
  destructive: {
    solid: {
      background: [4.76, 6.92],
      card: [4.76, 6.92],
      hover: [5.75, 8.71],
      cardHover: [5.75, 8.71],
    },
    soft: {
      background: [6.17, 6.03],
      card: [6.17, 5.29],
      hover: [5.32, 5.3],
      cardHover: [5.32, 4.63],
    },
    outline: {
      background: [4.76, 6.84],
      card: [4.76, 6.19],
      hover: [6.17, 6.03],
      cardHover: [6.17, 5.29],
    },
  },
};

/**
 * A status color as text (a consumer's own message, an icon next to the badge) against the page,
 * light / dark: --arn-<color> on --arn-background and on --arn-card (decisions 2026-12, "Durum
 * renkleri").
 */
const AS_TEXT: Readonly<
  Record<'destructive' | 'success' | 'warning' | 'info', Record<'background' | 'card', Pair>>
> = {
  destructive: { background: [4.76, 6.84], card: [4.76, 6.19] },
  success: { background: [4.94, 11.15], card: [4.94, 10.09] },
  warning: { background: [5.05, 11.53], card: [5.05, 10.43] },
  info: { background: [5.26, 7.51], card: [5.26, 6.79] },
};

/**
 * The dot (a graphic, WCAG 1.4.11) against the surface, light / dark: the plain severity color in
 * every variant (outline: the ring), for secondary --arn-muted-foreground.
 */
const DOT: Readonly<Record<ArnSeverity, Record<Surface, Pair>>> = {
  primary: { background: [17.91, 15.72], card: [17.91, 14.22] },
  secondary: { background: [4.73, 7.63], card: [4.73, 6.91] },
  success: { background: [4.94, 11.15], card: [4.94, 10.09] },
  info: { background: [5.26, 7.51], card: [5.26, 6.79] },
  warning: { background: [5.05, 11.53], card: [5.05, 10.43] },
  destructive: { background: [4.76, 6.84], card: [4.76, 6.19] },
};

const SEVERITIES = Object.keys(EXPECTED) as ArnSeverity[];
const VARIANTS = Object.keys(EXPECTED.primary) as ArnBadgeVariant[];
const SURFACES: readonly Surface[] = ['background', 'card'];
const SCHEMES = ['light', 'dark'] as const;
const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** WCAG ratio of the text over the fill, the fill painted over the opaque surface. */
function ratio(badge: HTMLElement, page: string): number {
  const style = getComputedStyle(badge);
  const fill = style.backgroundColor === TRANSPARENT ? page : style.backgroundColor;
  const text = luminance(style.color, page);
  const under = fill === page ? luminance(page) : luminance(fill, page);
  const [light, dark] = [text, under].sort((a, b) => b - a) as [number, number];

  return (light + 0.05) / (dark + 0.05);
}

describe('ArnBadge contrast', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let style: HTMLStyleElement;

  async function render(
    scheme: 'light' | 'dark',
    severity: ArnSeverity,
    variant: ArnBadgeVariant,
    surface: Surface = 'background',
  ): Promise<{ root: HTMLElement; page: string; get: (selector: string) => HTMLElement }> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    created.componentInstance.severity.set(severity);
    created.componentInstance.variant.set(variant);
    created.componentInstance.surface.set(surface);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const get = (selector: string): HTMLElement => {
      const found = root.querySelector<HTMLElement>(selector);

      if (!found) {
        throw new Error(`Expected ${selector}`);
      }

      return found;
    };

    return { root, page: getComputedStyle(get('.arn-test-surface')).backgroundColor, get };
  }

  beforeEach(() => {
    style = document.createElement('style');
    style.textContent = `
      .arn-test-surface { background: var(--arn-background); padding: 2rem; }
      .arn-test-surface[data-surface='card'] { background: var(--arn-card); }
    `;
    document.head.appendChild(style);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    style.remove();
  });

  it('the test page reports a hovering pointer, so the hover rules apply', () => {
    expect(matchMedia('(hover: hover)').matches).toBe(true);
  });

  for (const scheme of SCHEMES) {
    const index = scheme === 'light' ? 0 : 1;

    describe(`${scheme} mode`, () => {
      for (const severity of SEVERITIES) {
        for (const variant of VARIANTS) {
          for (const surface of SURFACES) {
            const expected = EXPECTED[severity][variant];
            const normal = expected[surface][index];
            const hover = expected[surface === 'card' ? 'cardHover' : 'hover'][index];
            const dot = DOT[severity][surface][index];
            const name = `${severity} ${variant} on --arn-${surface}`;

            it(`${name}: ${String(normal)}:1`, async () => {
              const { page, get } = await render(scheme, severity, variant, surface);
              const value = ratio(get('arn-badge'), page);

              expect(value.toFixed(2)).toBe(normal.toFixed(2));
              expect(value).toBeGreaterThanOrEqual(4.5);
            });

            it(`${name}, link hover: ${String(hover)}:1`, async () => {
              const { page, get } = await render(scheme, severity, variant, surface);
              const link = get('a.arn-badge:not(.off)');
              const before = getComputedStyle(link).backgroundColor;

              await moveOnto(link);

              try {
                expect(link.matches(':hover')).toBe(true);
                expect(getComputedStyle(link).backgroundColor).not.toBe(before);
                expect(ratio(link, page).toFixed(2)).toBe(hover.toFixed(2));
                expect(ratio(link, page)).toBeGreaterThanOrEqual(4.5);
              } finally {
                await moveOff(link);
              }
            });

            it(`${name}, dot: ${String(dot)}:1`, async () => {
              const { page, get } = await render(scheme, severity, variant, surface);
              const style = getComputedStyle(get('.dot'));
              const color = variant === 'outline' ? style.borderTopColor : style.backgroundColor;
              const value = contrastRatio(color, page);

              expect(value.toFixed(2)).toBe(dot.toFixed(2));
              expect(value).toBeGreaterThanOrEqual(3);
            });
          }
        }
      }

      // WCAG 1.4.11: the ring is the focus indicator of a link badge, against the page background
      for (const severity of SEVERITIES) {
        it(`${severity} link: the focus ring color has at least 3:1 against the background`, async () => {
          const { page, get } = await render(scheme, severity, 'solid');
          const ring = getComputedStyle(get('a.arn-badge')).getPropertyValue(
            severity === 'primary' || severity === 'secondary' ? '--arn-ring' : `--arn-${severity}`,
          );
          const probe = document.createElement('span');

          probe.style.color = ring;
          get('.arn-test-surface').appendChild(probe);

          expect(contrastRatio(getComputedStyle(probe).color, page)).toBeGreaterThanOrEqual(3);
          probe.remove();
        });
      }

      for (const [color, expected] of Object.entries(AS_TEXT)) {
        for (const surface of ['background', 'card'] as const) {
          it(`--arn-${color} as text on --arn-${surface}: ${String(expected[surface][index])}:1`, async () => {
            const { page, get } = await render(scheme, 'primary', 'solid', surface);
            const probe = document.createElement('span');

            probe.style.color = `var(--arn-${color})`;
            get('.arn-test-surface').appendChild(probe);

            const value = contrastRatio(getComputedStyle(probe).color, page);

            probe.remove();
            expect(value.toFixed(2)).toBe(expected[surface][index].toFixed(2));
            expect(value).toBeGreaterThanOrEqual(4.5);
          });
        }
      }

      it('a disabled link is exempt from contrast (WCAG 1.4.3); it is only half opaque', async () => {
        const { get } = await render(scheme, 'primary', 'solid');

        expect(getComputedStyle(get('.off')).opacity).toBe('0.5');
      });
    });
  }
});

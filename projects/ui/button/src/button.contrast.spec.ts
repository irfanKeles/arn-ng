import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { contrastRatio, luminance } from '../../testing/contrast';
import { moveOff, moveOnto, pressAndHold } from '../../testing/pointer';
import { ArnButton } from './button';
import type { ArnButtonVariant, ArnSeverity } from './button.types';

@Component({
  imports: [ArnButton],
  template: `
    <div class="arn-test-surface" [class]="scheme()">
      <button arnButton type="button" [severity]="severity()" [variant]="variant()">Label</button>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly severity = signal<ArnSeverity>('primary');
  readonly variant = signal<ArnButtonVariant>('solid');
}

type Pair = readonly [light: number, dark: number];

type State = 'normal' | 'hover' | 'active';

/**
 * Text against fill, painted over --arn-background, per severity, variant and state (decisions
 * 2026-12, "Severity ve variant"). The values were calculated from the formulas of the decision
 * and theme.css, outside the browser; the browser has to paint them.
 */
const EXPECTED: Readonly<Record<ArnSeverity, Record<ArnButtonVariant, Record<State, Pair>>>> = {
  primary: {
    solid: { normal: [17.16, 14.22], hover: [12.96, 11.51], active: [9.12, 9.15] },
    outline: { normal: [17.91, 15.72], hover: [15.25, 13.66], active: [12.48, 11.4] },
    ghost: { normal: [17.91, 15.72], hover: [15.72, 12.95], active: [13.18, 10.26] },
    link: { normal: [17.91, 15.72], hover: [17.91, 15.72], active: [17.91, 15.72] },
  },
  secondary: {
    solid: { normal: [16.42, 14.48], hover: [16.72, 15.52], active: [13.02, 11.23] },
    outline: { normal: [19.79, 18.96], hover: [16.42, 14.48], active: [13.02, 11.23] },
    ghost: { normal: [19.79, 18.96], hover: [16.42, 14.48], active: [13.02, 11.23] },
    link: { normal: [19.79, 18.96], hover: [19.79, 18.96], active: [19.79, 18.96] },
  },
  success: {
    solid: { normal: [4.94, 4.91], hover: [5.95, 6.53], active: [7.18, 8.71] },
    outline: { normal: [4.94, 11.15], hover: [6.91, 9.93], active: [6.19, 8.6] },
    ghost: { normal: [4.94, 11.15], hover: [6.87, 9.68], active: [6.13, 8.11] },
    link: { normal: [4.94, 11.15], hover: [4.94, 11.15], active: [4.94, 11.15] },
  },
  info: {
    solid: { normal: [5.26, 6.49], hover: [6.3, 8.25], active: [7.57, 10.44] },
    outline: { normal: [5.26, 7.51], hover: [7.25, 6.84], active: [6.49, 6.13] },
    ghost: { normal: [5.26, 7.51], hover: [7.18, 6.7], active: [6.36, 5.86] },
    link: { normal: [5.26, 7.51], hover: [5.26, 7.51], active: [5.26, 7.51] },
  },
  warning: {
    solid: { normal: [5.05, 4.8], hover: [6.07, 6.41], active: [7.31, 8.58] },
    outline: { normal: [5.05, 11.53], hover: [7.02, 10.25], active: [6.29, 8.84] },
    ghost: { normal: [5.05, 11.53], hover: [6.98, 9.89], active: [6.22, 8.22] },
    link: { normal: [5.05, 11.53], hover: [5.05, 11.53], active: [5.05, 11.53] },
  },
  destructive: {
    solid: { normal: [4.76, 6.92], hover: [5.75, 8.71], active: [6.95, 10.88] },
    outline: { normal: [4.76, 6.84], hover: [6.68, 6.28], active: [5.98, 5.66] },
    ghost: { normal: [4.76, 6.84], hover: [6.4, 6.19], active: [5.52, 5.49] },
    link: { normal: [4.76, 6.84], hover: [4.76, 6.84], active: [4.76, 6.84] },
  },
};

const SEVERITIES = Object.keys(EXPECTED) as ArnSeverity[];
const VARIANTS = Object.keys(EXPECTED.primary) as ArnButtonVariant[];
const SCHEMES = ['light', 'dark'] as const;

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** WCAG ratio of the text over the fill, the fill painted over the opaque page background. */
function ratio(button: HTMLElement, page: string): number {
  const style = getComputedStyle(button);
  const fill = style.backgroundColor === TRANSPARENT ? page : style.backgroundColor;
  const text = luminance(style.color, page);
  const under = fill === page ? luminance(page) : luminance(fill, page);
  const [light, dark] = [text, under].sort((a, b) => b - a) as [number, number];

  return (light + 0.05) / (dark + 0.05);
}

describe('ArnButton contrast', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let style: HTMLStyleElement;

  async function render(
    scheme: 'light' | 'dark',
    severity: ArnSeverity,
    variant: ArnButtonVariant,
  ): Promise<{ button: HTMLElement; page: string }> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    created.componentInstance.severity.set(severity);
    created.componentInstance.variant.set(variant);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const surface = root.querySelector<HTMLElement>('.arn-test-surface');
    const button = root.querySelector<HTMLElement>('button');

    if (!surface || !button) {
      throw new Error('Expected the surface and the button');
    }

    return { button, page: getComputedStyle(surface).backgroundColor };
  }

  beforeEach(() => {
    style = document.createElement('style');
    style.textContent = `.arn-test-surface { background: var(--arn-background); padding: 2rem; }`;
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
          const expected = EXPECTED[severity][variant];
          const check = (button: HTMLElement, page: string, state: State): void => {
            const value = ratio(button, page);

            expect(value.toFixed(2)).toBe(expected[state][index].toFixed(2));
            expect(value).toBeGreaterThanOrEqual(4.5);
          };
          const name = `${severity} ${variant}`;

          it(`${name}: normal ${String(expected.normal[index])}:1`, async () => {
            const { button, page } = await render(scheme, severity, variant);

            check(button, page, 'normal');
          });

          it(`${name}: hover ${String(expected.hover[index])}:1`, async () => {
            const { button, page } = await render(scheme, severity, variant);
            const before = getComputedStyle(button).backgroundColor;

            await moveOnto(button);

            try {
              expect(button.matches(':hover')).toBe(true);
              check(button, page, 'hover');

              // A link has no background in any state, only the underline
              if (variant === 'link') {
                expect(getComputedStyle(button).backgroundColor).toBe(TRANSPARENT);
              } else {
                expect(getComputedStyle(button).backgroundColor).not.toBe(before);
              }
            } finally {
              await moveOff(button);
            }
          });

          it(`${name}: active ${String(expected.active[index])}:1`, async () => {
            const { button, page } = await render(scheme, severity, variant);
            const release = await pressAndHold(button);

            try {
              expect(button.matches(':active')).toBe(true);
              check(button, page, 'active');
            } finally {
              await release();
              await moveOff(button);
            }
          });
        }
      }

      // WCAG 1.4.11: the ring is the focus indicator, against the page background
      for (const severity of SEVERITIES) {
        it(`${severity}: the focus ring color has at least 3:1 against the background`, async () => {
          const { button, page } = await render(scheme, severity, 'solid');
          const ring = getComputedStyle(button).getPropertyValue(
            severity === 'primary' || severity === 'secondary' ? '--arn-ring' : `--arn-${severity}`,
          );
          const probe = document.createElement('span');

          probe.style.color = ring;
          button.parentElement?.appendChild(probe);

          expect(contrastRatio(getComputedStyle(probe).color, page)).toBeGreaterThanOrEqual(3);
          probe.remove();
        });
      }
    });
  }
});

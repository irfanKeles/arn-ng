import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { contrastRatio } from '../../testing/contrast';
import { ArnCheckbox } from './checkbox';

@Component({
  imports: [ArnCheckbox],
  template:
    '<div class="arn-test-surface" [class]="scheme()" [style.background]="surface()"><arn-checkbox class="off" aria-label="Off" /><arn-checkbox class="on" aria-label="On" [checked]="true" /></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly surface = signal('var(--arn-background)');
}

type Scheme = 'light' | 'dark';
type Surface = '--arn-background' | '--arn-card';

/** Every pair is a WCAG 1.4.11 (non-text, 3:1) boundary; disabled boxes are exempt. */
const PAIRS = [
  'border (--arn-input)',
  'checked fill (--arn-primary)',
  'indicator on the fill',
  'border (focus, --arn-ring)',
  'border (invalid, --arn-destructive)',
] as const;

type Pair = (typeof PAIRS)[number];

/** Measured ratios (decisions 2026-12, "ArnCheckbox uygulaması"). */
const EXPECTED: Record<Scheme, Record<Surface, Record<Pair, number>>> = {
  light: {
    '--arn-background': {
      'border (--arn-input)': 3.23,
      'checked fill (--arn-primary)': 17.91,
      'indicator on the fill': 17.16,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
    },
    '--arn-card': {
      'border (--arn-input)': 3.23,
      'checked fill (--arn-primary)': 17.91,
      'indicator on the fill': 17.16,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
    },
  },
  dark: {
    '--arn-background': {
      'border (--arn-input)': 3.77,
      'checked fill (--arn-primary)': 15.72,
      'indicator on the fill': 14.22,
      'border (focus, --arn-ring)': 4.18,
      'border (invalid, --arn-destructive)': 6.84,
    },
    '--arn-card': {
      'border (--arn-input)': 3.82,
      'checked fill (--arn-primary)': 14.22,
      'indicator on the fill': 14.22,
      'border (focus, --arn-ring)': 3.79,
      'border (invalid, --arn-destructive)': 6.19,
    },
  },
};
describe('ArnCheckbox contrast', () => {
  let fixture: ComponentFixture<Host> | undefined;

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  async function measureAll(scheme: Scheme, surface: string): Promise<Record<Pair, number>> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    created.componentInstance.surface.set(surface);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const page = root.querySelector<HTMLElement>('.arn-test-surface');
    const off = root.querySelector<HTMLInputElement>('.off input');
    const on = root.querySelector<HTMLInputElement>('.on input');
    const mark = root.querySelector<SVGElement>('.on svg');

    if (!page || !off || !on || !mark) {
      throw new Error('Expected the surface and the boxes');
    }

    const backdrop = getComputedStyle(page).backgroundColor;
    const fill = getComputedStyle(on).backgroundColor;
    const resolve = (expression: string): string => {
      const probe = document.createElement('span');

      probe.style.color = expression;
      page.appendChild(probe);

      const color = getComputedStyle(probe).color;

      probe.remove();

      return color;
    };

    return {
      'border (--arn-input)': contrastRatio(getComputedStyle(off).borderTopColor, backdrop),
      'checked fill (--arn-primary)': contrastRatio(fill, backdrop),
      'indicator on the fill': contrastRatio(getComputedStyle(mark).stroke, fill),
      'border (focus, --arn-ring)': contrastRatio(resolve('var(--arn-ring)'), backdrop),
      'border (invalid, --arn-destructive)': contrastRatio(
        resolve('var(--arn-destructive)'),
        backdrop,
      ),
    };
  }

  for (const scheme of ['light', 'dark'] as const) {
    for (const surface of ['--arn-background', '--arn-card'] as const) {
      describe(`${scheme} mode on ${surface}`, () => {
        for (const pair of PAIRS) {
          const expected = EXPECTED[scheme][surface][pair];

          it(`${pair}: ${String(expected)}:1 (≥3:1)`, async () => {
            const ratio = (await measureAll(scheme, `var(${surface})`))[pair];

            expect(ratio.toFixed(2)).toBe(expected.toFixed(2));
            expect(ratio).toBeGreaterThanOrEqual(3);
          });
        }
      });
    }
  }
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnInput } from '@arn-ng/ui/input';
import { contrastRatio, decode, parseOklch } from '../../testing/contrast';
import { ArnInputGroup } from './input-group';

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /></svg>';

const TEMPLATE = `
  <div class="arn-test-surface" [class]="scheme()" [style.background]="surface()">
    <arn-input-group class="plain">${ICON}<input arnInput aria-label="Amount" /><span class="addon">TRY</span></arn-input-group>
    <arn-input-group class="ro"><input arnInput readonly value="1250" aria-label="Fixed" /><span class="addon">TRY</span></arn-input-group>
  </div>
`;

@Component({
  imports: [ArnInputGroup, ArnInput],
  template: TEMPLATE,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly surface = signal('var(--arn-background)');
}

type Scheme = 'light' | 'dark';

/**
 * Whether the color is measured with the helper: oklch only. The helper reads oklab() too, but the
 * oklab colors here (color-mix in oklab) were fixed as 8-bit canvas pixels, so they stay on that
 * path (decisions 2026-12, "Renk karışımı oklab").
 */
function isOklch(color: string): boolean {
  if (!/^\s*oklch\(/i.test(color)) {
    return false;
  }

  try {
    parseOklch(color);

    return true;
  } catch {
    return false;
  }
}

/**
 * The WCAG luminance of `color` painted over the opaque `backdrop` on an sRGB canvas, read back as
 * 8-bit pixels. Used for the colors that are not oklch (color-mix in oklab gives an oklab()
 * value), as in input.contrast.spec.ts.
 */
function paintedLuminance(color: string, backdrop: string): number {
  const canvas = document.createElement('canvas');

  canvas.width = 1;
  canvas.height = 1;

  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Expected a 2d canvas context');
  }

  context.fillStyle = backdrop;
  context.fillRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  const [r = 0, g = 0, b = 0] = context.getImageData(0, 0, 1, 1).data;

  return 0.2126 * decode(r / 255) + 0.7152 * decode(g / 255) + 0.0722 * decode(b / 255);
}

/** WCAG ratio of `color` over the opaque `backdrop`, with the method that measured it. */
function measure(color: string, backdrop: string): { ratio: number; method: 'oklch' | 'canvas' } {
  if (isOklch(color) && isOklch(backdrop)) {
    return { ratio: contrastRatio(color, backdrop), method: 'oklch' };
  }

  const [a, b] = [paintedLuminance(color, backdrop), paintedLuminance(backdrop, backdrop)];
  const [light, dark] = a > b ? [a, b] : [b, a];

  return { ratio: (light + 0.05) / (dark + 0.05), method: 'canvas' };
}

/** What each pair is, its WCAG minimum (null: reported, no minimum) and the measured ratios. */
const PAIRS = [
  { name: 'border', min: 3 },
  { name: 'border (hover)', min: 3 },
  { name: 'border (focus, --arn-ring)', min: 3 },
  { name: 'border (invalid, --arn-destructive)', min: 3 },
  { name: 'addon text', min: 4.5 },
  { name: 'icon', min: 3 },
  { name: 'read-only addon text on --arn-muted', min: 4.5 },
  { name: '--arn-muted-foreground on --arn-muted (not used)', min: null },
] as const;

type PairName = (typeof PAIRS)[number]['name'];

/**
 * Measured ratios (decisions 2026-12, "ArnInputGroup uygulaması"). The border values are the
 * input's (the same tokens). Read-only addon text takes --arn-foreground: --arn-muted-foreground
 * on the --arn-muted fill is the last, reported pair. Disabled is exempt (WCAG 1.4.3, 1.4.11).
 */
const EXPECTED: Record<
  Scheme,
  Record<'--arn-background' | '--arn-card', Record<PairName, number>>
> = {
  light: {
    '--arn-background': {
      border: 3.23,
      'border (hover)': 6.01,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
      'addon text': 4.73,
      icon: 4.73,
      'read-only addon text on --arn-muted': 18.15,
      '--arn-muted-foreground on --arn-muted (not used)': 4.34,
    },
    '--arn-card': {
      border: 3.23,
      'border (hover)': 6.01,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
      'addon text': 4.73,
      icon: 4.73,
      'read-only addon text on --arn-muted': 18.15,
      '--arn-muted-foreground on --arn-muted (not used)': 4.34,
    },
  },
  dark: {
    '--arn-background': {
      border: 3.77,
      'border (hover)': 6.69,
      'border (focus, --arn-ring)': 4.18,
      'border (invalid, --arn-destructive)': 6.84,
      'addon text': 7.63,
      icon: 7.63,
      'read-only addon text on --arn-muted': 14.48,
      '--arn-muted-foreground on --arn-muted (not used)': 5.83,
    },
    '--arn-card': {
      border: 3.82,
      'border (hover)': 6.45,
      'border (focus, --arn-ring)': 3.79,
      'border (invalid, --arn-destructive)': 6.19,
      'addon text': 6.91,
      icon: 6.91,
      'read-only addon text on --arn-muted': 14.48,
      '--arn-muted-foreground on --arn-muted (not used)': 5.83,
    },
  },
};

describe('ArnInputGroup contrast', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let style: HTMLStyleElement;

  beforeEach(() => {
    style = document.createElement('style');
    style.textContent = '.arn-test-surface { padding: 2rem; }';
    document.head.appendChild(style);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    style.remove();
  });

  async function measureAll(
    scheme: Scheme,
    surface: string,
  ): Promise<Record<PairName, { ratio: number; method: string }>> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    created.componentInstance.surface.set(surface);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const page = root.querySelector<HTMLElement>('.arn-test-surface');
    const plain = root.querySelector<HTMLElement>('.plain');
    const addon = root.querySelector<HTMLElement>('.plain .addon');
    const icon = root.querySelector<SVGElement>('.plain svg');
    const readonly = root.querySelector<HTMLElement>('.ro');
    const roAddon = root.querySelector<HTMLElement>('.ro .addon');

    if (!page || !plain || !addon || !icon || !readonly || !roAddon) {
      throw new Error('Expected the surface and the groups');
    }

    const backdrop = getComputedStyle(page).backgroundColor;
    /** A CSS color expression resolved on the surface. */
    const resolve = (expression: string): string => {
      const probe = document.createElement('span');

      probe.style.color = expression;
      page.appendChild(probe);

      const color = getComputedStyle(probe).color;

      probe.remove();

      return color;
    };
    const muted = getComputedStyle(readonly).backgroundColor;

    return {
      border: measure(getComputedStyle(plain).borderTopColor, backdrop),
      'border (hover)': measure(
        resolve('color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))'),
        backdrop,
      ),
      'border (focus, --arn-ring)': measure(resolve('var(--arn-ring)'), backdrop),
      'border (invalid, --arn-destructive)': measure(resolve('var(--arn-destructive)'), backdrop),
      'addon text': measure(getComputedStyle(addon).color, backdrop),
      icon: measure(getComputedStyle(icon).color, backdrop),
      'read-only addon text on --arn-muted': measure(getComputedStyle(roAddon).color, muted),
      '--arn-muted-foreground on --arn-muted (not used)': measure(
        resolve('var(--arn-muted-foreground)'),
        muted,
      ),
    };
  }

  for (const scheme of ['light', 'dark'] as const) {
    for (const [surfaceName, surface] of [
      ['--arn-background', 'var(--arn-background)'],
      ['--arn-card', 'var(--arn-card)'],
    ] as const) {
      describe(`${scheme} mode on ${surfaceName}`, () => {
        for (const pair of PAIRS) {
          const expected = EXPECTED[scheme][surfaceName][pair.name];
          const limit = pair.min === null ? 'reported, no minimum' : `≥${String(pair.min)}:1`;

          it(`${pair.name}: ${String(expected)}:1 (${limit})`, async () => {
            const value = (await measureAll(scheme, surface))[pair.name];

            if (value.method === 'oklch') {
              expect(value.ratio.toFixed(2)).toBe(expected.toFixed(2));
            } else {
              // 8-bit canvas pixels (the input's spec allows the same 0.1)
              expect(Math.abs(value.ratio - expected)).toBeLessThanOrEqual(0.1);
            }

            if (pair.min !== null) {
              expect(value.ratio).toBeGreaterThanOrEqual(pair.min);
            }
          });
        }
      });
    }
  }
});

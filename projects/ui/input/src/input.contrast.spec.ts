import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { contrastRatio, decode, parseOklch } from '../../testing/contrast';
import { ArnInput } from './input';

const TEMPLATE = `
  <div class="arn-test-surface" [class]="scheme()" [style.background]="surface()">
    <input arnInput placeholder="Placeholder" value="Text" />
    <input arnInput readonly value="Read-only" class="ro" />
  </div>
`;

@Component({
  imports: [ArnInput],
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
 * value).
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
  { name: 'text', min: 4.5 },
  { name: 'placeholder', min: 4.5 },
  { name: 'border', min: 3 },
  { name: 'border (hover)', min: 3 },
  { name: 'border (focus, --arn-ring)', min: 3 },
  { name: 'border (invalid, --arn-destructive)', min: 3 },
  { name: 'read-only text on --arn-muted', min: 4.5 },
  { name: 'read-only border on the page', min: 3 },
  { name: 'read-only border on its --arn-muted fill', min: null },
  { name: 'focus halo (50% --arn-ring)', min: null },
] as const;

/**
 * Measured ratios (decisions 2026-11, "ArnInput uygulaması"). Disabled inputs are not here: WCAG
 * 1.4.3 and 1.4.11 exempt inactive components. The read-only border against its own --arn-muted
 * fill is below 3:1 in light mode (2.97); its boundary against the page is the --arn-input value.
 */
const EXPECTED: Record<
  Scheme,
  Record<'--arn-background' | '--arn-card', Record<(typeof PAIRS)[number]['name'], number>>
> = {
  light: {
    '--arn-background': {
      text: 19.79,
      placeholder: 4.73,
      border: 3.23,
      'border (hover)': 6.01,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
      'read-only text on --arn-muted': 18.15,
      'read-only border on the page': 3.23,
      'read-only border on its --arn-muted fill': 2.97,
      'focus halo (50% --arn-ring)': 1.96,
    },
    '--arn-card': {
      text: 19.79,
      placeholder: 4.73,
      border: 3.23,
      'border (hover)': 6.01,
      'border (focus, --arn-ring)': 4.73,
      'border (invalid, --arn-destructive)': 4.76,
      'read-only text on --arn-muted': 18.15,
      'read-only border on the page': 3.23,
      'read-only border on its --arn-muted fill': 2.97,
      'focus halo (50% --arn-ring)': 1.96,
    },
  },
  dark: {
    '--arn-background': {
      text: 18.96,
      placeholder: 7.63,
      border: 3.77,
      'border (hover)': 6.69,
      'border (focus, --arn-ring)': 4.18,
      'border (invalid, --arn-destructive)': 6.84,
      'read-only text on --arn-muted': 14.48,
      'read-only border on the page': 3.77,
      'read-only border on its --arn-muted fill': 3.66,
      'focus halo (50% --arn-ring)': 1.88,
    },
    '--arn-card': {
      text: 17.16,
      placeholder: 6.91,
      border: 3.82,
      'border (hover)': 6.45,
      'border (focus, --arn-ring)': 3.79,
      'border (invalid, --arn-destructive)': 6.19,
      'read-only text on --arn-muted': 14.48,
      'read-only border on the page': 3.82,
      'read-only border on its --arn-muted fill': 3.66,
      'focus halo (50% --arn-ring)': 1.87,
    },
  },
};

describe('ArnInput contrast', () => {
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
  ): Promise<Record<string, { ratio: number; method: string }>> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    created.componentInstance.surface.set(surface);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const page = root.querySelector<HTMLElement>('.arn-test-surface');
    const input = root.querySelector<HTMLInputElement>('input:not(.ro)');
    const readonly = root.querySelector<HTMLInputElement>('.ro');

    if (!page || !input || !readonly) {
      throw new Error('Expected the surface and the inputs');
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
    const roBorder = getComputedStyle(readonly).borderTopColor;

    return {
      text: measure(getComputedStyle(input).color, backdrop),
      placeholder: measure(getComputedStyle(input, '::placeholder').color, backdrop),
      border: measure(getComputedStyle(input).borderTopColor, backdrop),
      'border (hover)': measure(
        resolve('color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))'),
        backdrop,
      ),
      'border (focus, --arn-ring)': measure(resolve('var(--arn-ring)'), backdrop),
      'border (invalid, --arn-destructive)': measure(resolve('var(--arn-destructive)'), backdrop),
      'read-only text on --arn-muted': measure(getComputedStyle(readonly).color, muted),
      'read-only border on the page': measure(roBorder, backdrop),
      'read-only border on its --arn-muted fill': measure(roBorder, muted),
      'focus halo (50% --arn-ring)': measure(
        resolve('color-mix(in oklab, var(--arn-ring) 50%, transparent)'),
        backdrop,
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

            if (!value) {
              throw new Error(`Not measured: ${pair.name}`);
            }

            if (value.method === 'oklch') {
              expect(value.ratio.toFixed(2)).toBe(expected.toFixed(2));
            } else {
              // 8-bit canvas pixels: WebKit (Playwright) reads 6.53 for the dark hover on the card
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

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Pixel, paintedPixel, resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnBadge } from './badge';
import type { ArnBadgeVariant, ArnSeverity } from './badge.types';

// The color tokens of the badge on two axes (decisions 2026-12, "Renk token'ları iki eksende"):
// general property token > variant token > --arn-badge-color > severity token > the library value.
// Colors are compared as painted 8-bit pixels over the page background; the expected value is the
// expression written below, resolved on a probe in the same surface (not read from the stylesheet).

@Component({
  imports: [ArnBadge],
  template:
    '<div class="arn-test-surface" [class]="scheme()"><div class="box">' +
    '@for (severity of severities; track severity) {<p>' +
    '@for (variant of variants; track variant) {' +
    '<arn-badge class="static" [severity]="severity" [variant]="variant">Label</arn-badge> ' +
    '<a arnBadge class="link" href="#x" [severity]="severity" [variant]="variant">Link</a> ' +
    '<arn-badge class="dot" dot label="Dot" [severity]="severity" [variant]="variant" /> ' +
    '}</p>}</div></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly severities = SEVERITIES;
  readonly variants = VARIANTS;
}

type Part = 'bg' | 'fg' | 'border';
type Face = 'static' | 'link' | 'dot';
/** What is measured: the badge at rest, the link under the pointer, the dot. */
type Slot = Part | 'hover' | 'hoverFg' | 'dotBg' | 'dotBorder';
type Look = Record<Slot, string>;

const SEVERITIES: readonly ArnSeverity[] = [
  'primary',
  'secondary',
  'success',
  'info',
  'warning',
  'destructive',
];
const VARIANTS: readonly ArnBadgeVariant[] = ['solid', 'soft', 'outline'];
/** The severities with a color of their own: secondary is neutral until it is given one. */
const COLORED = SEVERITIES.filter((severity) => severity !== 'secondary');
const SCHEMES = ['light', 'dark'] as const;

const BLUE = 'oklch(55% 0.2 260deg)';
const GREEN = 'oklch(60% 0.15 150deg)';
const SENTINEL = 'rgb(11, 122, 33)';
const MUTED = 'var(--arn-muted-foreground)';

const mix = (color: string, percent: number, other: string): string =>
  `color-mix(in oklab, ${color} ${String(percent)}%, ${other})`;

/** The link hover fill of the four tones. */
const toned = (fill: string): string =>
  `light-dark(${mix(fill, 92, 'var(--arn-black)')}, ${mix(fill, 83.3333, 'var(--arn-background)')})`;

/** The link hover fill of --arn-badge-color, in every severity. */
const given = (fill: string): string =>
  `light-dark(${mix(fill, 92, 'var(--arn-black)')}, ${mix(fill, 85, 'var(--arn-background)')})`;

/** The link hover fill of a severity, from the solid fill in effect. */
function derived(severity: ArnSeverity, fill: string): string {
  if (severity === 'primary') {
    return mix(fill, 85, 'var(--arn-background)');
  }

  return severity === 'secondary' ? mix(fill, 85, 'var(--arn-foreground)') : toned(fill);
}

/** The solid fill made from a severity color: the four tones are darkened in dark. */
const severityFill = (severity: ArnSeverity, color: string): string =>
  severity === 'primary'
    ? color
    : `light-dark(${color}, ${mix(color, 60, 'var(--arn-background)')})`;

const ink = (color: string): string =>
  `light-dark(${mix(color, 80, 'var(--arn-black)')}, ${color})`;
const line = (color: string): string => mix(color, 40, 'transparent');
const tint = (color: string, percent: number): string => mix(color, percent, 'transparent');

function solid(severity: ArnSeverity, bg: string, hover: string, dotBg: string): Look {
  const fg = `var(--arn-${severity}-foreground)`;
  const border = 'transparent';

  return { bg, fg, border, hover, hoverFg: fg, dotBg, dotBorder: border };
}

/** Soft and outline in one color. */
function tinted(variant: ArnBadgeVariant, color: string): Look {
  const border = line(color);

  return variant === 'soft'
    ? {
        bg: tint(color, 12),
        fg: ink(color),
        border,
        hover: tint(color, 20),
        hoverFg: ink(color),
        dotBg: color,
        dotBorder: border,
      }
    : {
        bg: 'transparent',
        fg: color,
        border,
        hover: tint(color, 12),
        hoverFg: ink(color),
        dotBg: 'transparent',
        dotBorder: color,
      };
}

/** The look of a severity whose color is `color` (its semantic color or --arn-badge-X-color). */
function fromSeverity(severity: ArnSeverity, variant: ArnBadgeVariant, color: string): Look {
  if (variant !== 'solid') {
    return tinted(variant, color);
  }

  const fill = severityFill(severity, color);

  // The dot has no text on it: the plain color, not the darkened fill
  return solid(severity, fill, derived(severity, fill), color);
}

/** The library look, without any token. */
function library(severity: ArnSeverity, variant: ArnBadgeVariant): Look {
  if (severity !== 'secondary') {
    return fromSeverity(severity, variant, `var(--arn-${severity})`);
  }

  const fill = 'var(--arn-secondary)';
  const filled = solid(severity, fill, derived(severity, fill), MUTED);

  switch (variant) {
    case 'solid':
      return filled;
    case 'soft':
      return { ...filled, border: 'var(--arn-border)', dotBorder: 'var(--arn-border)' };
    case 'outline':
      return {
        bg: 'transparent',
        fg: 'var(--arn-foreground)',
        border: 'var(--arn-border)',
        hover: 'var(--arn-muted)',
        hoverFg: 'var(--arn-foreground)',
        dotBg: 'transparent',
        dotBorder: MUTED,
      };
  }
}

/** The look with --arn-badge-color: the color as it is, in both schemes. */
const fromColor = (severity: ArnSeverity, variant: ArnBadgeVariant, color: string): Look =>
  variant === 'solid' ? solid(severity, color, given(color), color) : tinted(variant, color);

const READ: Readonly<Record<Part, (style: CSSStyleDeclaration) => string>> = {
  bg: (style) => style.backgroundColor,
  fg: (style) => style.color,
  border: (style) => style.borderTopColor,
};

const SEVERITY_TOKENS = SEVERITIES.flatMap((severity) =>
  ['color', 'bg', 'fg', 'bg-hover'].map((name) => `${severity}-${name}`),
);
const VARIANT_TOKENS = [
  'outline-bg',
  'outline-border-color',
  'outline-bg-hover',
  'soft-border-color',
];

describe('ArnBadge color tokens', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let surfaceStyle: HTMLStyleElement;
  let surface: HTMLElement;
  let box: HTMLElement;
  let page: string;

  async function render(scheme: 'light' | 'dark' = 'light'): Promise<void> {
    const created = TestBed.createComponent(Host);

    fixture = created;
    created.componentInstance.scheme.set(scheme);
    await created.whenStable();

    const root = created.nativeElement as HTMLElement;
    const foundSurface = root.querySelector<HTMLElement>('.arn-test-surface');
    const foundBox = root.querySelector<HTMLElement>('.box');

    if (!foundSurface || !foundBox) {
      throw new Error('Expected the surface and the box');
    }

    surface = foundSurface;
    box = foundBox;
    page = getComputedStyle(surface).backgroundColor;
  }

  function badge(face: Face, severity: ArnSeverity, variant: ArnBadgeVariant): HTMLElement {
    const found = box.querySelector<HTMLElement>(
      `.${face}[data-severity="${severity}"][data-variant="${variant}"]`,
    );

    if (!found) {
      throw new Error(`Expected the ${severity} ${variant} ${face}`);
    }

    return found;
  }

  const set = (name: string, value: string, target: HTMLElement = box): void => {
    target.style.setProperty(`--arn-badge-${name}`, value);
  };

  function expected(expression: string): Pixel {
    return paintedPixel(resolveColor(expression, surface), page);
  }

  function painted(element: HTMLElement, part: Part): Pixel {
    return paintedPixel(READ[part](getComputedStyle(element)), page);
  }

  const atRest = (severity: ArnSeverity, variant: ArnBadgeVariant): Record<string, Pixel> => {
    const element = badge('static', severity, variant);
    const dot = badge('dot', severity, variant);

    return {
      bg: painted(element, 'bg'),
      fg: painted(element, 'fg'),
      border: painted(element, 'border'),
      dotBg: painted(dot, 'bg'),
      dotBorder: painted(dot, 'border'),
    };
  };

  async function hovered(
    severity: ArnSeverity,
    variant: ArnBadgeVariant,
  ): Promise<{ hover: Pixel; hoverFg: Pixel }> {
    const element = badge('link', severity, variant);

    await moveOnto(element);

    try {
      return { hover: painted(element, 'bg'), hoverFg: painted(element, 'fg') };
    } finally {
      await moveOff(element);
    }
  }

  async function expectLook(
    severity: ArnSeverity,
    variant: ArnBadgeVariant,
    look: Look,
  ): Promise<void> {
    const got = {
      ...atRest(severity, variant),
      ...(await hovered(severity, variant)),
    };
    const want = Object.fromEntries(
      Object.entries(look).map(([slot, expression]) => [slot, expected(expression)]),
    );

    expect({ severity, variant, ...got }).toEqual({ severity, variant, ...want });
    expect(painted(badge('link', severity, variant), 'bg')).toEqual(want['bg']);
  }

  beforeEach(() => {
    surfaceStyle = document.createElement('style');
    surfaceStyle.textContent = `.arn-test-surface { background: var(--arn-background); padding: 2rem; }`;
    document.head.appendChild(surfaceStyle);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    surfaceStyle.remove();
  });

  for (const scheme of SCHEMES) {
    for (const severity of SEVERITIES) {
      for (const variant of VARIANTS) {
        it(`${scheme} ${severity} ${variant}: the library look without tokens`, async () => {
          await render(scheme);
          await expectLook(severity, variant, library(severity, variant));
        });
      }
    }
  }

  describe('--arn-badge-color', () => {
    for (const scheme of SCHEMES) {
      for (const severity of ['primary', 'secondary', 'destructive'] as const) {
        for (const variant of VARIANTS) {
          it(`${scheme}: alone colors ${severity} ${variant}, as it is`, async () => {
            await render(scheme);
            set('color', BLUE);
            await expectLook(severity, variant, fromColor(severity, variant, BLUE));
          });
        }
      }

      it(`${scheme}: with --arn-badge-bg, the solid link hover derives from that fill`, async () => {
        await render(scheme);
        set('color', BLUE);
        set('bg', GREEN);
        await expectLook('primary', 'solid', fromColor('primary', 'solid', GREEN));
      });
    }

    it('colors only the badge it is set on', async () => {
      await render();
      set('color', BLUE, badge('static', 'success', 'outline'));

      expect(painted(badge('static', 'success', 'outline'), 'fg')).toEqual(expected(BLUE));
      expect(painted(badge('link', 'success', 'outline'), 'fg')).toEqual(
        expected('var(--arn-success)'),
      );
    });
  });

  describe('--arn-badge-<severity>-color stands in for the semantic color', () => {
    for (const scheme of SCHEMES) {
      for (const severity of COLORED) {
        for (const variant of VARIANTS) {
          // The four tones: the dark solid fill is 60% of the given color, not the color itself
          it(`${scheme} ${severity} ${variant}`, async () => {
            await render(scheme);
            set(`${severity}-color`, BLUE);
            await expectLook(severity, variant, fromSeverity(severity, variant, BLUE));
          });
        }

        it(`${scheme} ${severity}: the general --arn-badge-color wins and is not darkened`, async () => {
          await render(scheme);
          set(`${severity}-color`, BLUE);
          set('color', GREEN);

          for (const variant of VARIANTS) {
            await expectLook(severity, variant, fromColor(severity, variant, GREEN));
          }
        });
      }

      it(`${scheme} secondary: colors soft, outline and the dot; the solid fill stays --arn-secondary`, async () => {
        await render(scheme);
        set('secondary-color', BLUE);
        await expectLook('secondary', 'solid', { ...library('secondary', 'solid'), dotBg: BLUE });
        await expectLook('secondary', 'soft', tinted('soft', BLUE));
        await expectLook('secondary', 'outline', tinted('outline', BLUE));
      });
    }
  });

  // Each row: the tokens of one property, strongest first, with what the token alone paints. Every
  // step sets one token and all the weaker ones.
  describe('priority', () => {
    type Step = readonly [token: string, paints: (value: string) => string];

    interface Row {
      readonly variant: ArnBadgeVariant;
      readonly slot: Slot;
      readonly steps: (severity: ArnSeverity) => readonly Step[];
    }

    const same = (value: string): string => value;
    const plain = (variant: ArnBadgeVariant, slot: Slot, ...tokens: readonly string[]): Row => ({
      variant,
      slot,
      steps: () => tokens.map((token): Step => [token, same]),
    });
    const oneColor = (variant: ArnBadgeVariant, slot: Slot, ...tokens: readonly string[]): Row => ({
      variant,
      slot,
      steps: (severity) => [
        ...tokens.map((token): Step => [token, same]),
        ['color', (value) => tinted(variant, value)[slot]],
        [`${severity}-color`, (value) => tinted(variant, value)[slot]],
      ],
    });

    const ROWS: readonly Row[] = [
      {
        variant: 'solid',
        slot: 'bg',
        steps: (severity) => [
          ['bg', same],
          ['color', same],
          [`${severity}-bg`, same],
          [`${severity}-color`, (value) => severityFill(severity, value)],
        ],
      },
      {
        variant: 'solid',
        slot: 'fg',
        steps: (severity) => [
          ['fg', same],
          [`${severity}-fg`, same],
        ],
      },
      {
        variant: 'solid',
        slot: 'hover',
        steps: (severity) => [
          ['bg-hover', same],
          ['color', given],
          [`${severity}-bg-hover`, same],
          [`${severity}-bg`, (value) => derived(severity, value)],
          [`${severity}-color`, (value) => derived(severity, severityFill(severity, value))],
        ],
      },
      {
        variant: 'solid',
        slot: 'dotBg',
        steps: (severity) => [
          ['bg', same],
          ['color', same],
          // The fill of secondary is too faint for a dot
          ...(severity === 'secondary' ? [] : [[`${severity}-bg`, same] as const]),
          [`${severity}-color`, same],
        ],
      },
      plain('solid', 'border', 'border-color'),
      oneColor('soft', 'bg', 'bg'),
      oneColor('soft', 'fg', 'fg'),
      oneColor('soft', 'border', 'border-color', 'soft-border-color'),
      oneColor('soft', 'hover', 'bg-hover'),
      oneColor('soft', 'hoverFg', 'fg'),
      oneColor('soft', 'dotBg', 'bg'),
      plain('outline', 'bg', 'bg', 'outline-bg'),
      oneColor('outline', 'fg', 'fg'),
      oneColor('outline', 'border', 'border-color', 'outline-border-color'),
      oneColor('outline', 'hover', 'bg-hover', 'outline-bg-hover'),
      oneColor('outline', 'hoverFg', 'fg'),
      oneColor('outline', 'dotBorder', 'border-color'),
      plain('outline', 'dotBg', 'bg'),
    ];

    for (const severity of ['primary', 'secondary', 'success'] as const) {
      for (const row of ROWS) {
        // The solid fill of secondary is not made from its color; its dot is
        const steps = row
          .steps(severity)
          .filter(
            ([token]) =>
              !(
                token === 'secondary-color' &&
                row.variant === 'solid' &&
                (row.slot === 'bg' || row.slot === 'hover')
              ),
          );

        it(`${severity} ${row.variant} ${row.slot}: ${steps.map(([token]) => token).join(' > ')}`, async () => {
          await render('dark');

          for (const [index, [token, paints]] of steps.entries()) {
            box.removeAttribute('style');
            set(token, BLUE);

            for (const [weaker] of steps.slice(index + 1)) {
              set(weaker, GREEN);
            }

            const all: Record<string, Pixel> = row.slot.startsWith('hover')
              ? await hovered(severity, row.variant)
              : atRest(severity, row.variant);

            expect({ token, got: all[row.slot] }).toEqual({ token, got: expected(paints(BLUE)) });
          }
        });
      }
    }
  });

  it('outline: the general --arn-badge-bg leaves the link hover at the library value', async () => {
    await render();
    set('bg', BLUE);

    expect(painted(badge('link', 'success', 'outline'), 'bg')).toEqual(expected(BLUE));
    expect((await hovered('success', 'outline')).hover).toEqual(
      expected(library('success', 'outline').hover),
    );
  });

  it('a secondary badge stays neutral inside an element of another severity', async () => {
    await render();

    const outer = badge('static', 'destructive', 'soft');
    const inner = badge('static', 'secondary', 'outline');

    outer.appendChild(inner);

    expect(painted(inner, 'fg')).toEqual(expected('var(--arn-foreground)'));
    expect(painted(inner, 'border')).toEqual(
      paintedPixel(resolveColor('var(--arn-border)', surface), page),
    );
  });

  it('a dot reads neither the variant tokens nor --arn-badge-secondary-bg', async () => {
    await render();

    const dots = (): Pixel[] =>
      SEVERITIES.flatMap((severity) =>
        VARIANTS.flatMap((variant) => [
          painted(badge('dot', severity, variant), 'bg'),
          // A soft dot has no border
          ...(variant === 'outline' ? [painted(badge('dot', severity, variant), 'border')] : []),
        ]),
      );
    const before = dots();

    for (const token of [...VARIANT_TOKENS, 'secondary-bg', 'secondary-bg-hover']) {
      set(token, SENTINEL);
    }

    expect(dots()).toEqual(before);
    expect(getComputedStyle(badge('dot', 'success', 'soft')).borderTopWidth).toBe('0px');
  });

  // One axis each: a severity token reaches that severity only, a variant token that variant only
  describe('every token is read, on its own axis only', () => {
    it('lists 28 tokens', () => {
      expect(SEVERITY_TOKENS.length + VARIANT_TOKENS.length).toBe(28);
    });

    for (const token of [...SEVERITY_TOKENS, ...VARIANT_TOKENS]) {
      it(`--arn-badge-${token}`, async () => {
        const [axis = '', ...rest] = token.split('-');
        const property = rest.join('-');

        await render();

        const all = (): Record<string, unknown> =>
          Object.fromEntries(
            SEVERITIES.flatMap((severity) =>
              VARIANTS.map((variant) => {
                const element = badge('static', severity, variant);

                return [
                  `${severity} ${variant}`,
                  (['bg', 'fg', 'border'] as const).map((part) => painted(element, part)),
                ];
              }),
            ),
          );
        const before = all();

        set(token, SENTINEL);

        const after = all();
        const changed = Object.keys(after).filter(
          (key) => JSON.stringify(after[key]) !== JSON.stringify(before[key]),
        );

        if (property !== 'bg-hover') {
          expect(changed).toEqual(
            Object.keys(after).filter((key) => {
              const [severity = '', variant = ''] = key.split(' ');

              // -color: the whole severity (secondary's fill is not made from it); the rest: solid
              return (
                axis === variant ||
                (axis === severity &&
                  (property === 'color'
                    ? !(severity === 'secondary' && variant === 'solid')
                    : variant === 'solid'))
              );
            }),
          );
          return;
        }

        // The hover token: nothing at rest; under the pointer, on its own axis
        expect(changed).toEqual([]);

        const own: [ArnSeverity, ArnBadgeVariant] =
          axis === 'outline' ? ['success', 'outline'] : [axis as ArnSeverity, 'solid'];
        const other: [ArnSeverity, ArnBadgeVariant] =
          axis === 'outline' ? ['success', 'soft'] : [axis as ArnSeverity, 'soft'];

        expect((await hovered(...own)).hover).toEqual(expected(SENTINEL));
        expect((await hovered(...other)).hover).not.toEqual(expected(SENTINEL));
      });
    }
  });
});

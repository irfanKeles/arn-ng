import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Pixel, paintedPixel, resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto, pressAndHold } from '../../testing/pointer';
import { ArnButton } from './button';
import type { ArnButtonVariant, ArnSeverity } from './button.types';

// The color tokens of the button on two axes (decisions 2026-12, "Renk token'ları iki eksende"):
// general property token > variant token > --arn-button-color > severity token > the library value.
// Colors are compared as painted 8-bit pixels over the page background; the expected value is the
// expression written below, resolved on a probe in the same surface (not read from the stylesheet).

@Component({
  imports: [ArnButton],
  template:
    '<div class="arn-test-surface" [class]="scheme()"><div class="box">' +
    '@for (severity of severities; track severity) {<p>' +
    '@for (variant of variants; track variant) {' +
    '<button arnButton type="button" [severity]="severity" [variant]="variant">Label</button> ' +
    '}</p>}</div></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly severities = SEVERITIES;
  readonly variants = VARIANTS;
}

type State = 'normal' | 'hover' | 'active';
type Part = 'bg' | 'fg' | 'border';
type Look = Record<State, Record<Part, string>>;

const SEVERITIES: readonly ArnSeverity[] = [
  'primary',
  'secondary',
  'success',
  'info',
  'warning',
  'destructive',
];
const VARIANTS: readonly ArnButtonVariant[] = ['solid', 'outline', 'ghost', 'link'];
/** The severities with a color of their own: secondary is neutral until it is given one. */
const COLORED = SEVERITIES.filter((severity) => severity !== 'secondary');
const SCHEMES = ['light', 'dark'] as const;
const STATES: readonly State[] = ['normal', 'hover', 'active'];

const BLUE = 'oklch(55% 0.2 260deg)';
const GREEN = 'oklch(60% 0.15 150deg)';
const SENTINEL = 'rgb(11, 122, 33)';

const mix = (color: string, percent: number, other: string): string =>
  `color-mix(in oklab, ${color} ${String(percent)}%, ${other})`;

/** The hover and active fills of a severity, from the solid fill in effect. */
function derived(severity: ArnSeverity, fill: string): { hover: string; active: string } {
  if (severity === 'primary') {
    return { hover: mix(fill, 90, 'transparent'), active: mix(fill, 80, 'transparent') };
  }

  if (severity === 'secondary') {
    return {
      hover: mix(fill, 80, 'transparent'),
      active: mix(fill, 90, 'var(--arn-secondary-foreground)'),
    };
  }

  return {
    hover: `light-dark(${mix(fill, 92, 'var(--arn-black)')}, ${mix(fill, 83.3333, 'var(--arn-background)')})`,
    active: `light-dark(${mix(fill, 84, 'var(--arn-black)')}, ${mix(fill, 66.6667, 'var(--arn-background)')})`,
  };
}

/** The hover and active fills of --arn-button-color, in every severity. */
const given = (fill: string): { hover: string; active: string } => ({
  hover: `light-dark(${mix(fill, 92, 'var(--arn-black)')}, ${mix(fill, 90, 'var(--arn-background)')})`,
  active: `light-dark(${mix(fill, 84, 'var(--arn-black)')}, ${mix(fill, 80, 'var(--arn-background)')})`,
});

/** The solid fill made from a severity color: the four tones are darkened in dark. */
const severityFill = (severity: ArnSeverity, color: string): string =>
  severity === 'primary'
    ? color
    : `light-dark(${color}, ${mix(color, 60, 'var(--arn-background)')})`;

const ink = (color: string): string =>
  `light-dark(${mix(color, 80, 'var(--arn-black)')}, ${color})`;
const line = (color: string): string => mix(color, 40, 'transparent');

function solid(severity: ArnSeverity, bg: string, hover: string, active: string): Look {
  const rest = { fg: `var(--arn-${severity}-foreground)`, border: 'transparent' };

  return {
    normal: { bg, ...rest },
    hover: { bg: hover, ...rest },
    active: { bg: active, ...rest },
  };
}

/** Outline, ghost and link in one color. */
function tinted(variant: ArnButtonVariant, color: string): Look {
  if (variant === 'link') {
    const link = { bg: 'transparent', fg: color, border: 'transparent' };

    return { normal: link, hover: link, active: link };
  }

  const under = variant === 'outline' ? 'var(--arn-background)' : 'transparent';
  const border = variant === 'outline' ? line(color) : 'transparent';

  return {
    normal: { bg: under, fg: color, border },
    hover: { bg: mix(color, 10, under), fg: ink(color), border },
    active: { bg: mix(color, 18, under), fg: ink(color), border },
  };
}

/** Outline, ghost and link of a secondary button without a color. */
function neutral(variant: ArnButtonVariant): Look {
  if (variant === 'link') {
    return tinted('link', 'var(--arn-foreground)');
  }

  const border = variant === 'outline' ? 'var(--arn-border)' : 'transparent';
  const fg = 'var(--arn-accent-foreground)';

  return {
    normal: {
      bg: variant === 'outline' ? 'var(--arn-background)' : 'transparent',
      fg: 'var(--arn-foreground)',
      border,
    },
    hover: { bg: 'var(--arn-accent)', fg, border },
    active: { bg: mix('var(--arn-accent)', 90, 'var(--arn-accent-foreground)'), fg, border },
  };
}

/** The look of a severity whose color is `color` (its semantic color or --arn-button-X-color). */
function fromSeverity(severity: ArnSeverity, variant: ArnButtonVariant, color: string): Look {
  if (variant !== 'solid') {
    return tinted(variant, color);
  }

  const fill = severityFill(severity, color);
  const { hover, active } = derived(severity, fill);

  return solid(severity, fill, hover, active);
}

/** The library look, without any token. */
function library(severity: ArnSeverity, variant: ArnButtonVariant): Look {
  if (severity !== 'secondary') {
    return fromSeverity(severity, variant, `var(--arn-${severity})`);
  }

  if (variant !== 'solid') {
    return neutral(variant);
  }

  const { hover, active } = derived(severity, 'var(--arn-secondary)');

  return solid(severity, 'var(--arn-secondary)', hover, active);
}

/** The look with --arn-button-color: the color as it is, in both schemes. */
function fromColor(severity: ArnSeverity, variant: ArnButtonVariant, color: string): Look {
  const { hover, active } = given(color);

  return variant === 'solid' ? solid(severity, color, hover, active) : tinted(variant, color);
}

const READ: Readonly<Record<Part, (style: CSSStyleDeclaration) => string>> = {
  bg: (style) => style.backgroundColor,
  fg: (style) => style.color,
  border: (style) => style.borderTopColor,
};

const SEVERITY_TOKENS = SEVERITIES.flatMap((severity) =>
  ['color', 'bg', 'fg', 'bg-hover', 'bg-active'].map((name) => `${severity}-${name}`),
);
const VARIANT_TOKENS = [
  ...['bg', 'border-color', 'bg-hover', 'bg-active'].map((name) => `outline-${name}`),
  ...['bg', 'bg-hover', 'bg-active'].map((name) => `ghost-${name}`),
];

describe('ArnButton color tokens', () => {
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

  function button(severity: ArnSeverity, variant: ArnButtonVariant): HTMLElement {
    const found = box.querySelector<HTMLElement>(
      `[data-severity="${severity}"][data-variant="${variant}"]`,
    );

    if (!found) {
      throw new Error(`Expected the ${severity} ${variant} button`);
    }

    return found;
  }

  const set = (name: string, value: string, target: HTMLElement = box): void => {
    target.style.setProperty(`--arn-button-${name}`, value);
  };

  /** The painted pixel of a CSS color expression, resolved in the surface. */
  function expected(expression: string): Pixel {
    return paintedPixel(resolveColor(expression, surface), page);
  }

  function painted(element: HTMLElement, part: Part): Pixel {
    return paintedPixel(READ[part](getComputedStyle(element)), page);
  }

  const parts = (element: HTMLElement): Record<Part, Pixel> => ({
    bg: painted(element, 'bg'),
    fg: painted(element, 'fg'),
    border: painted(element, 'border'),
  });

  /** Reads the element in a state (a real pointer for hover and active), then leaves it. */
  async function inState<T>(element: HTMLElement, state: State, read: () => T): Promise<T> {
    if (state === 'normal') {
      return read();
    }

    if (state === 'hover') {
      await moveOnto(element);

      try {
        return read();
      } finally {
        await moveOff(element);
      }
    }

    const release = await pressAndHold(element);

    try {
      return read();
    } finally {
      await release();
      await moveOff(element);
    }
  }

  async function expectLook(
    severity: ArnSeverity,
    variant: ArnButtonVariant,
    look: Look,
  ): Promise<void> {
    const element = button(severity, variant);

    for (const state of STATES) {
      const got = await inState(element, state, () => parts(element));

      expect({ severity, variant, state, ...got }).toEqual({
        severity,
        variant,
        state,
        bg: expected(look[state].bg),
        fg: expected(look[state].fg),
        border: expected(look[state].border),
      });
    }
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

  describe('--arn-button-color', () => {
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

      it(`${scheme}: with --arn-button-bg, the solid hover and active derive from that fill`, async () => {
        await render(scheme);
        set('color', BLUE);
        set('bg', GREEN);
        await expectLook('primary', 'solid', fromColor('primary', 'solid', GREEN));
      });
    }

    it('colors only the button it is set on', async () => {
      await render();
      set('color', BLUE, button('success', 'outline'));

      expect(painted(button('success', 'outline'), 'fg')).toEqual(expected(BLUE));
      expect(painted(button('success', 'ghost'), 'fg')).toEqual(expected('var(--arn-success)'));
    });
  });

  describe('--arn-button-<severity>-color stands in for the semantic color', () => {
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

        it(`${scheme} ${severity}: the general --arn-button-color wins and is not darkened`, async () => {
          await render(scheme);
          set(`${severity}-color`, BLUE);
          set('color', GREEN);

          for (const variant of VARIANTS) {
            await expectLook(severity, variant, fromColor(severity, variant, GREEN));
          }
        });
      }

      it(`${scheme} secondary: colors outline, ghost and link; the solid fill stays --arn-secondary`, async () => {
        await render(scheme);
        set('secondary-color', BLUE);
        await expectLook('secondary', 'solid', library('secondary', 'solid'));

        for (const variant of ['outline', 'ghost', 'link'] as const) {
          await expectLook('secondary', variant, tinted(variant, BLUE));
        }
      });
    }
  });

  // Each row: the tokens of one property, strongest first, with what the token alone paints. Every
  // step sets one token and all the weaker ones.
  describe('priority', () => {
    type Step = readonly [token: string, paints: (value: string) => string];

    interface Row {
      readonly variant: ArnButtonVariant;
      readonly state: State;
      readonly part: Part;
      readonly steps: (severity: ArnSeverity) => readonly Step[];
    }

    const same = (value: string): string => value;
    const from =
      (look: (value: string) => Look, state: State, part: Part) =>
      (value: string): string =>
        look(value)[state][part];

    const solidState = (state: 'hover' | 'active'): Row => ({
      variant: 'solid',
      state,
      part: 'bg',
      steps: (severity) => [
        [`bg-${state}`, same],
        ['color', from((value) => fromColor(severity, 'solid', value), state, 'bg')],
        [`${severity}-bg-${state}`, same],
        [`${severity}-bg`, (value) => derived(severity, value)[state]],
        [`${severity}-color`, from((value) => fromSeverity(severity, 'solid', value), state, 'bg')],
      ],
    });
    const oneColor = (
      variant: ArnButtonVariant,
      state: State,
      part: Part,
      ...tokens: readonly string[]
    ): Row => ({
      variant,
      state,
      part,
      steps: (severity) => [
        ...tokens.map((token): Step => [token, same]),
        ['color', from((value) => tinted(variant, value), state, part)],
        [`${severity}-color`, from((value) => tinted(variant, value), state, part)],
      ],
    });
    const plain = (
      variant: ArnButtonVariant,
      state: State,
      part: Part,
      ...tokens: readonly string[]
    ): Row => ({ variant, state, part, steps: () => tokens.map((token): Step => [token, same]) });

    const ROWS: readonly Row[] = [
      {
        variant: 'solid',
        state: 'normal',
        part: 'bg',
        steps: (severity) => [
          ['bg', same],
          ['color', same],
          [`${severity}-bg`, same],
          [`${severity}-color`, (value) => severityFill(severity, value)],
        ],
      },
      {
        variant: 'solid',
        state: 'normal',
        part: 'fg',
        steps: (severity) => [
          ['fg', same],
          [`${severity}-fg`, same],
        ],
      },
      solidState('hover'),
      solidState('active'),
      plain('solid', 'normal', 'border', 'border-color'),
      plain('outline', 'normal', 'bg', 'bg', 'outline-bg'),
      oneColor('outline', 'normal', 'border', 'border-color', 'outline-border-color'),
      oneColor('outline', 'hover', 'bg', 'bg-hover', 'outline-bg-hover'),
      oneColor('outline', 'active', 'bg', 'bg-active', 'outline-bg-active'),
      oneColor('outline', 'normal', 'fg', 'fg'),
      oneColor('outline', 'hover', 'fg', 'fg'),
      oneColor('outline', 'active', 'fg', 'fg'),
      plain('ghost', 'normal', 'bg', 'bg', 'ghost-bg'),
      plain('ghost', 'normal', 'border', 'border-color'),
      oneColor('ghost', 'hover', 'bg', 'bg-hover', 'ghost-bg-hover'),
      oneColor('ghost', 'active', 'bg', 'bg-active', 'ghost-bg-active'),
      oneColor('ghost', 'normal', 'fg', 'fg'),
      oneColor('ghost', 'hover', 'fg', 'fg'),
      oneColor('ghost', 'active', 'fg', 'fg'),
      plain('link', 'normal', 'bg', 'bg'),
      plain('link', 'normal', 'border', 'border-color'),
      plain('link', 'hover', 'bg', 'bg-hover'),
      plain('link', 'active', 'bg', 'bg-active'),
      oneColor('link', 'normal', 'fg', 'fg'),
      oneColor('link', 'hover', 'fg', 'fg'),
    ];

    for (const severity of ['primary', 'secondary', 'success'] as const) {
      for (const row of ROWS) {
        // The solid fill of secondary is not made from its color
        const steps = row
          .steps(severity)
          .filter(
            ([token]) =>
              !(severity === 'secondary' && row.variant === 'solid' && token === 'secondary-color'),
          );

        it(`${severity} ${row.variant} ${row.state} ${row.part}: ${steps.map(([token]) => token).join(' > ')}`, async () => {
          await render('dark');

          const element = button(severity, row.variant);

          for (const [index, [token, paints]] of steps.entries()) {
            box.removeAttribute('style');
            set(token, BLUE);

            for (const [weaker] of steps.slice(index + 1)) {
              set(weaker, GREEN);
            }

            const got = await inState(element, row.state, () => painted(element, row.part));

            expect({ token, got }).toEqual({ token, got: expected(paints(BLUE)) });
          }
        });
      }
    }
  });

  describe('a fill token of a variant with a state token', () => {
    for (const variant of ['outline', 'ghost', 'link'] as const) {
      it(`${variant}: the general --arn-button-bg leaves hover and active at the library value`, async () => {
        await render();
        set('bg', BLUE);

        const element = button('success', variant);
        const want = library('success', variant);

        expect(painted(element, 'bg')).toEqual(expected(BLUE));

        for (const state of ['hover', 'active'] as const) {
          expect(await inState(element, state, () => painted(element, 'bg'))).toEqual(
            expected(want[state].bg),
          );
        }
      });
    }
  });

  // One axis each: a severity token reaches that severity only, a variant token that variant only
  describe('every token is read, on its own axis only', () => {
    it('lists 37 tokens', () => {
      expect(SEVERITY_TOKENS.length + VARIANT_TOKENS.length).toBe(37);
    });

    for (const token of [...SEVERITY_TOKENS, ...VARIANT_TOKENS]) {
      it(`--arn-button-${token}`, async () => {
        const [axis = '', ...rest] = token.split('-');
        const property = rest.join('-');
        const state: State = property.endsWith('hover')
          ? 'hover'
          : property.endsWith('active')
            ? 'active'
            : 'normal';

        await render();

        const all = (): Record<string, unknown> =>
          Object.fromEntries(
            SEVERITIES.flatMap((severity) =>
              VARIANTS.map((variant) => [
                `${severity} ${variant}`,
                parts(button(severity, variant)),
              ]),
            ),
          );
        const before = all();

        set(token, SENTINEL);

        const after = all();
        const changed = Object.keys(after).filter(
          (key) => JSON.stringify(after[key]) !== JSON.stringify(before[key]),
        );
        const reached = Object.keys(after).filter((key) => {
          const [severity = '', variant = ''] = key.split(' ');

          if (axis === variant) {
            return true;
          }

          // -color: the whole severity (secondary's fill is not made from it); the rest: solid only
          return (
            axis === severity &&
            (property === 'color'
              ? !(severity === 'secondary' && variant === 'solid')
              : variant === 'solid')
          );
        });

        if (state === 'normal') {
          expect(changed).toEqual(reached);
          return;
        }

        // A state token: nothing at rest; in the state, the token on its own axis
        expect(changed).toEqual([]);

        const isVariant = axis === 'outline' || axis === 'ghost';
        const own = isVariant ? button('success', axis) : button(axis as ArnSeverity, 'solid');
        const other = isVariant ? button('success', 'solid') : button(axis as ArnSeverity, 'ghost');

        expect(await inState(own, state, () => painted(own, 'bg'))).toEqual(expected(SENTINEL));
        expect(await inState(other, state, () => painted(other, 'bg'))).not.toEqual(
          expected(SENTINEL),
        );
      });
    }
  });
});

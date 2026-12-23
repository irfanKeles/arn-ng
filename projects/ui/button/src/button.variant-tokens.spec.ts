import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Pixel, paintedPixel, resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto, pressAndHold } from '../../testing/pointer';
import { ArnButton } from './button';
import type { ArnButtonVariant } from './button.types';

// The variant step of the button's color tokens (decisions 2026-12, "Varyant token'ları"):
// --arn-button-<property> > --arn-button-<variant>-<property> > the library value, and in a filled
// variant the hover and active fills derive from the fill in effect. Colors are compared as painted
// 8-bit pixels over the page background; the expected value is the expression written below,
// resolved on a probe in the same surface (not read from the stylesheet).

@Component({
  imports: [ArnButton],
  template:
    '<div class="arn-test-surface" [class]="scheme()"><div class="box">' +
    '@for (variant of variants; track variant) {' +
    '<button arnButton type="button" [variant]="variant">Label</button> ' +
    '}</div></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly variants = VARIANTS;
}

type State = 'normal' | 'hover' | 'active';
type Part = 'bg' | 'fg' | 'border';

const VARIANTS: readonly ArnButtonVariant[] = [
  'default',
  'secondary',
  'destructive',
  'outline',
  'ghost',
  'link',
];
const FILLED: readonly ArnButtonVariant[] = ['default', 'secondary', 'destructive'];
const SCHEMES = ['light', 'dark'] as const;
const STATES: readonly State[] = ['normal', 'hover', 'active'];
const PROPERTIES = ['bg', 'fg', 'border-color', 'bg-hover', 'bg-active'] as const;

/** The 30 variant tokens. */
const BUTTON_VARIANT_TOKEN_NAMES: readonly string[] = VARIANTS.flatMap((variant) =>
  PROPERTIES.map((property) => `--arn-button-${variant}-${property}`),
);

const ACCENT_ACTIVE = 'color-mix(in oklch, var(--arn-accent), var(--arn-accent-foreground) 10%)';

/** The library value of every variant, state and part, without any token (decisions 2026-11). */
const LIBRARY: Readonly<Record<ArnButtonVariant, Record<State, Record<Part, string>>>> = {
  default: {
    normal: {
      bg: 'var(--arn-primary)',
      fg: 'var(--arn-primary-foreground)',
      border: 'transparent',
    },
    hover: {
      bg: 'color-mix(in oklch, var(--arn-primary) 90%, transparent)',
      fg: 'var(--arn-primary-foreground)',
      border: 'transparent',
    },
    active: {
      bg: 'color-mix(in oklch, var(--arn-primary) 80%, transparent)',
      fg: 'var(--arn-primary-foreground)',
      border: 'transparent',
    },
  },
  secondary: {
    normal: {
      bg: 'var(--arn-secondary)',
      fg: 'var(--arn-secondary-foreground)',
      border: 'transparent',
    },
    hover: {
      bg: 'color-mix(in oklch, var(--arn-secondary) 80%, transparent)',
      fg: 'var(--arn-secondary-foreground)',
      border: 'transparent',
    },
    active: {
      bg: 'color-mix(in oklch, var(--arn-secondary), var(--arn-secondary-foreground) 10%)',
      fg: 'var(--arn-secondary-foreground)',
      border: 'transparent',
    },
  },
  destructive: {
    normal: {
      bg: 'light-dark(var(--arn-destructive), color-mix(in oklch, var(--arn-destructive) 60%, var(--arn-background)))',
      fg: 'var(--arn-destructive-foreground)',
      border: 'transparent',
    },
    hover: {
      bg: 'light-dark(color-mix(in oklch, var(--arn-destructive) 92%, var(--arn-black)), color-mix(in oklch, var(--arn-destructive) 50%, var(--arn-background)))',
      fg: 'var(--arn-destructive-foreground)',
      border: 'transparent',
    },
    active: {
      bg: 'light-dark(color-mix(in oklch, var(--arn-destructive) 84%, var(--arn-black)), color-mix(in oklch, var(--arn-destructive) 40%, var(--arn-background)))',
      fg: 'var(--arn-destructive-foreground)',
      border: 'transparent',
    },
  },
  outline: {
    normal: {
      bg: 'var(--arn-background)',
      fg: 'var(--arn-foreground)',
      border: 'var(--arn-border)',
    },
    hover: {
      bg: 'var(--arn-accent)',
      fg: 'var(--arn-accent-foreground)',
      border: 'var(--arn-border)',
    },
    active: { bg: ACCENT_ACTIVE, fg: 'var(--arn-accent-foreground)', border: 'var(--arn-border)' },
  },
  ghost: {
    normal: { bg: 'transparent', fg: 'var(--arn-foreground)', border: 'transparent' },
    hover: { bg: 'var(--arn-accent)', fg: 'var(--arn-accent-foreground)', border: 'transparent' },
    active: { bg: ACCENT_ACTIVE, fg: 'var(--arn-accent-foreground)', border: 'transparent' },
  },
  link: {
    normal: { bg: 'transparent', fg: 'var(--arn-primary)', border: 'transparent' },
    hover: { bg: 'transparent', fg: 'var(--arn-primary)', border: 'transparent' },
    active: { bg: 'transparent', fg: 'var(--arn-primary)', border: 'transparent' },
  },
};

/** The hover and active fills a filled variant derives from a given fill `fill`. */
const DERIVED: Readonly<Record<string, (fill: string) => { hover: string; active: string }>> = {
  default: (fill) => ({
    hover: `color-mix(in oklch, ${fill} 90%, transparent)`,
    active: `color-mix(in oklch, ${fill} 80%, transparent)`,
  }),
  secondary: (fill) => ({
    hover: `color-mix(in oklch, ${fill} 80%, transparent)`,
    active: `color-mix(in oklch, ${fill}, var(--arn-secondary-foreground) 10%)`,
  }),
  destructive: (fill) => ({
    hover: `light-dark(color-mix(in oklch, ${fill} 92%, var(--arn-black)), color-mix(in oklch, ${fill} 83.3333%, var(--arn-background)))`,
    active: `light-dark(color-mix(in oklch, ${fill} 84%, var(--arn-black)), color-mix(in oklch, ${fill} 66.6667%, var(--arn-background)))`,
  }),
};

const BLUE = 'oklch(55% 0.2 260deg)';
const GREEN = 'oklch(60% 0.15 150deg)';
const SENTINEL = 'rgb(11, 122, 33)';

const READ: Readonly<Record<Part, (style: CSSStyleDeclaration) => string>> = {
  bg: (style) => style.backgroundColor,
  fg: (style) => style.color,
  border: (style) => style.borderTopColor,
};

describe('ArnButton variant tokens', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let surfaceStyle: HTMLStyleElement;
  let rootStyle: HTMLStyleElement | undefined;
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

  function button(variant: ArnButtonVariant): HTMLElement {
    const found = box.querySelector<HTMLElement>(`[data-variant="${variant}"]`);

    if (!found) {
      throw new Error(`Expected the ${variant} button`);
    }

    return found;
  }

  /** The painted pixel of a CSS color expression, resolved in the surface. */
  function expected(expression: string): Pixel {
    return paintedPixel(resolveColor(expression, surface), page);
  }

  function painted(element: HTMLElement, part: Part): Pixel {
    return paintedPixel(READ[part](getComputedStyle(element)), page);
  }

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

  function setRoot(css: string): void {
    rootStyle = document.createElement('style');
    rootStyle.textContent = `:root { ${css} }`;
    document.head.appendChild(rootStyle);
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
    rootStyle?.remove();
    rootStyle = undefined;
  });

  describe('without tokens: the library values', () => {
    for (const scheme of SCHEMES) {
      for (const variant of VARIANTS) {
        it(`${scheme} ${variant}: normal, hover and active`, async () => {
          await render(scheme);

          const element = button(variant);

          for (const state of STATES) {
            const want = LIBRARY[variant][state];
            const got = await inState(element, state, () => ({
              bg: painted(element, 'bg'),
              fg: painted(element, 'fg'),
              border: painted(element, 'border'),
            }));

            expect({ state, ...got }).toEqual({
              state,
              bg: expected(want.bg),
              fg: expected(want.fg),
              border: expected(want.border),
            });
          }
        });
      }
    }
  });

  describe('a variant token on :root', () => {
    for (const variant of VARIANTS) {
      it(`--arn-button-${variant}-bg changes the ${variant} button only`, async () => {
        setRoot(`--arn-button-${variant}-bg: ${SENTINEL};`);
        await render();

        for (const other of VARIANTS) {
          const want = other === variant ? SENTINEL : LIBRARY[other].normal.bg;

          expect({ other, bg: painted(button(other), 'bg') }).toEqual({
            other,
            bg: expected(want),
          });
        }
      });
    }
  });

  describe('the general token wins over the variant token', () => {
    it('on a container', async () => {
      await render();
      box.style.setProperty('--arn-button-bg', BLUE);
      box.style.setProperty('--arn-button-secondary-bg', GREEN);

      expect(painted(button('secondary'), 'bg')).toEqual(expected(BLUE));
    });

    it('on the element', async () => {
      await render();
      box.style.setProperty('--arn-button-secondary-fg', GREEN);
      button('secondary').style.setProperty('--arn-button-fg', BLUE);

      expect(painted(button('secondary'), 'fg')).toEqual(expected(BLUE));
    });

    it('for a state token too', async () => {
      await render();
      box.style.setProperty('--arn-button-bg-hover', BLUE);
      box.style.setProperty('--arn-button-secondary-bg-hover', GREEN);

      const element = button('secondary');

      expect(await inState(element, 'hover', () => painted(element, 'bg'))).toEqual(expected(BLUE));
    });
  });

  describe('a filled variant derives hover and active from its fill', () => {
    for (const scheme of SCHEMES) {
      for (const variant of FILLED) {
        it(`${scheme} ${variant}: from --arn-button-${variant}-bg`, async () => {
          await render(scheme);
          box.style.setProperty(`--arn-button-${variant}-bg`, BLUE);

          const element = button(variant);
          const derived = DERIVED[variant]?.(BLUE);

          expect(await inState(element, 'hover', () => painted(element, 'bg'))).toEqual(
            expected(derived?.hover ?? ''),
          );
          expect(await inState(element, 'active', () => painted(element, 'bg'))).toEqual(
            expected(derived?.active ?? ''),
          );
        });

        it(`${scheme} ${variant}: from the general --arn-button-bg`, async () => {
          await render(scheme);
          box.style.setProperty('--arn-button-bg', BLUE);

          const element = button(variant);
          const derived = DERIVED[variant]?.(BLUE);

          expect(await inState(element, 'hover', () => painted(element, 'bg'))).toEqual(
            expected(derived?.hover ?? ''),
          );
          expect(await inState(element, 'active', () => painted(element, 'bg'))).toEqual(
            expected(derived?.active ?? ''),
          );
        });
      }
    }

    for (const variant of FILLED) {
      it(`${variant}: a state token wins over the derived fill`, async () => {
        await render();
        box.style.setProperty(`--arn-button-${variant}-bg`, BLUE);
        box.style.setProperty(`--arn-button-${variant}-bg-hover`, GREEN);
        box.style.setProperty(`--arn-button-${variant}-bg-active`, SENTINEL);

        const element = button(variant);

        expect(await inState(element, 'hover', () => painted(element, 'bg'))).toEqual(
          expected(GREEN),
        );
        expect(await inState(element, 'active', () => painted(element, 'bg'))).toEqual(
          expected(SENTINEL),
        );
      });
    }

    for (const variant of ['outline', 'ghost', 'link'] as const) {
      it(`${variant}: the general --arn-button-bg leaves hover and active at the library value`, async () => {
        await render();
        box.style.setProperty('--arn-button-bg', BLUE);

        const element = button(variant);

        expect(painted(element, 'bg')).toEqual(expected(BLUE));
        expect(await inState(element, 'hover', () => painted(element, 'bg'))).toEqual(
          expected(LIBRARY[variant].hover.bg),
        );
        expect(await inState(element, 'active', () => painted(element, 'bg'))).toEqual(
          expected(LIBRARY[variant].active.bg),
        );
      });
    }
  });

  describe('every variant token is read', () => {
    const where: Readonly<Record<(typeof PROPERTIES)[number], [State, Part]>> = {
      bg: ['normal', 'bg'],
      fg: ['normal', 'fg'],
      'border-color': ['normal', 'border'],
      'bg-hover': ['hover', 'bg'],
      'bg-active': ['active', 'bg'],
    };

    it('lists 30 tokens', () => {
      expect(BUTTON_VARIANT_TOKEN_NAMES.length).toBe(30);
    });

    for (const variant of VARIANTS) {
      for (const property of PROPERTIES) {
        const name = `--arn-button-${variant}-${property}`;

        it(name, async () => {
          await render();
          box.style.setProperty(name, SENTINEL);

          const element = button(variant);
          const [state, part] = where[property];

          expect(await inState(element, state, () => painted(element, part))).toEqual(
            expected(SENTINEL),
          );
        });
      }
    }
  });
});

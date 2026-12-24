import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { type Pixel, paintedPixel, resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnBadge } from './badge';
import type { ArnBadgeVariant } from './badge.types';

// The variant step of the badge's color tokens (decisions 2026-12, "Varyant token'ları"):
// --arn-badge-<property> > --arn-badge-<variant>-<property> > the library value; the link hover of
// a filled variant derives from the fill in effect. Colors are compared as painted 8-bit pixels
// over the page background; the expected value is the expression written below, resolved on a
// probe in the same surface (not read from the stylesheet).

@Component({
  imports: [ArnBadge],
  template:
    '<div class="arn-test-surface" [class]="scheme()"><div class="box">' +
    '@for (variant of variants; track variant) {' +
    '<arn-badge class="static" [variant]="variant">Label</arn-badge> ' +
    '<a arnBadge class="link" href="#x" [variant]="variant">Link</a> ' +
    '<arn-badge class="dot" dot label="Dot" [variant]="variant" /> ' +
    '}</div></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly scheme = signal<'light' | 'dark'>('light');
  readonly variants = VARIANTS;
}

type Part = 'bg' | 'fg' | 'border';
type Face = 'static' | 'link' | 'dot';

const VARIANTS: readonly ArnBadgeVariant[] = [
  'default',
  'secondary',
  'destructive',
  'success',
  'warning',
  'info',
  'outline',
];
const FILLED: readonly ArnBadgeVariant[] = [
  'default',
  'secondary',
  'destructive',
  'success',
  'warning',
  'info',
];
/** destructive and the status colors: the same pattern (decisions 2026-12, "Durum renkleri"). */
const TONED = ['destructive', 'success', 'warning', 'info'] as const;
const SCHEMES = ['light', 'dark'] as const;
const PROPERTIES = ['bg', 'fg', 'border-color', 'bg-hover'] as const;

/** The library value of a toned variant: plain in light, 60% toward the background in dark. */
const toned = (color: (typeof TONED)[number]) => ({
  bg: `light-dark(var(--arn-${color}), color-mix(in oklab, var(--arn-${color}) 60%, var(--arn-background)))`,
  fg: `var(--arn-${color}-foreground)`,
  border: 'transparent',
  hover: `light-dark(color-mix(in oklab, var(--arn-${color}) 92%, var(--arn-black)), color-mix(in oklab, var(--arn-${color}) 50%, var(--arn-background)))`,
  dotBg: `var(--arn-${color})`,
  dotBorder: 'transparent',
});

/** The library value of every variant without any token (decisions 2026-11, "ArnBadge uygulaması"). */
const LIBRARY: Readonly<
  Record<
    ArnBadgeVariant,
    Record<Part, string> & { hover: string; dotBg: string; dotBorder: string }
  >
> = {
  default: {
    bg: 'var(--arn-primary)',
    fg: 'var(--arn-primary-foreground)',
    border: 'transparent',
    hover: 'color-mix(in oklab, var(--arn-primary) 85%, var(--arn-background))',
    dotBg: 'var(--arn-primary)',
    dotBorder: 'transparent',
  },
  secondary: {
    bg: 'var(--arn-secondary)',
    fg: 'var(--arn-secondary-foreground)',
    border: 'transparent',
    hover: 'color-mix(in oklab, var(--arn-secondary) 85%, var(--arn-foreground))',
    dotBg: 'var(--arn-muted-foreground)',
    dotBorder: 'transparent',
  },
  destructive: toned('destructive'),
  success: toned('success'),
  warning: toned('warning'),
  info: toned('info'),
  outline: {
    bg: 'transparent',
    fg: 'var(--arn-foreground)',
    border: 'var(--arn-border)',
    hover: 'var(--arn-muted)',
    dotBg: 'transparent',
    dotBorder: 'var(--arn-muted-foreground)',
  },
};

/** The link hover fill a filled variant derives from a given fill. */
const tonedHover = (fill: string): string =>
  `light-dark(color-mix(in oklab, ${fill} 92%, var(--arn-black)), color-mix(in oklab, ${fill} 83.3333%, var(--arn-background)))`;

const DERIVED: Readonly<Record<string, (fill: string) => string>> = {
  default: (fill) => `color-mix(in oklab, ${fill} 85%, var(--arn-background))`,
  secondary: (fill) => `color-mix(in oklab, ${fill} 85%, var(--arn-foreground))`,
  ...Object.fromEntries(TONED.map((color) => [color, tonedHover])),
};

const BLUE = 'oklch(55% 0.2 260deg)';
const GREEN = 'oklch(60% 0.15 150deg)';
const SENTINEL = 'rgb(11, 122, 33)';

const READ: Readonly<Record<Part, (style: CSSStyleDeclaration) => string>> = {
  bg: (style) => style.backgroundColor,
  fg: (style) => style.color,
  border: (style) => style.borderTopColor,
};

describe('ArnBadge variant tokens', () => {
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

  function badge(face: Face, variant: ArnBadgeVariant): HTMLElement {
    const found = box.querySelector<HTMLElement>(`.${face}[data-variant="${variant}"]`);

    if (!found) {
      throw new Error(`Expected the ${variant} ${face}`);
    }

    return found;
  }

  function expected(expression: string): Pixel {
    return paintedPixel(resolveColor(expression, surface), page);
  }

  function painted(element: HTMLElement, part: Part): Pixel {
    return paintedPixel(READ[part](getComputedStyle(element)), page);
  }

  async function hovered(element: HTMLElement): Promise<Pixel> {
    await moveOnto(element);

    try {
      return painted(element, 'bg');
    } finally {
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
        it(`${scheme} ${variant}: badge, link, link hover and dot`, async () => {
          await render(scheme);

          const want = LIBRARY[variant];
          const parts = (element: HTMLElement): Record<Part, Pixel> => ({
            bg: painted(element, 'bg'),
            fg: painted(element, 'fg'),
            border: painted(element, 'border'),
          });
          const library = {
            bg: expected(want.bg),
            fg: expected(want.fg),
            border: expected(want.border),
          };

          expect(parts(badge('static', variant))).toEqual(library);
          expect(parts(badge('link', variant))).toEqual(library);
          expect(await hovered(badge('link', variant))).toEqual(expected(want.hover));
          expect({
            bg: painted(badge('dot', variant), 'bg'),
            border: painted(badge('dot', variant), 'border'),
          }).toEqual({ bg: expected(want.dotBg), border: expected(want.dotBorder) });
        });
      }
    }
  });

  describe('a variant token on :root', () => {
    for (const variant of VARIANTS) {
      it(`--arn-badge-${variant}-bg changes the ${variant} badge only`, async () => {
        setRoot(`--arn-badge-${variant}-bg: ${SENTINEL};`);
        await render();

        for (const other of VARIANTS) {
          const want = other === variant ? SENTINEL : LIBRARY[other].bg;

          expect({ other, bg: painted(badge('static', other), 'bg') }).toEqual({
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
      box.style.setProperty('--arn-badge-bg', BLUE);
      box.style.setProperty('--arn-badge-secondary-bg', GREEN);

      expect(painted(badge('static', 'secondary'), 'bg')).toEqual(expected(BLUE));
    });

    it('on the element', async () => {
      await render();
      box.style.setProperty('--arn-badge-secondary-fg', GREEN);
      badge('static', 'secondary').style.setProperty('--arn-badge-fg', BLUE);

      expect(painted(badge('static', 'secondary'), 'fg')).toEqual(expected(BLUE));
    });

    it('for the hover token too', async () => {
      await render();
      box.style.setProperty('--arn-badge-bg-hover', BLUE);
      box.style.setProperty('--arn-badge-secondary-bg-hover', GREEN);

      expect(await hovered(badge('link', 'secondary'))).toEqual(expected(BLUE));
    });
  });

  describe('a filled variant derives its link hover from its fill', () => {
    for (const scheme of SCHEMES) {
      for (const variant of FILLED) {
        it(`${scheme} ${variant}: from --arn-badge-${variant}-bg`, async () => {
          await render(scheme);
          box.style.setProperty(`--arn-badge-${variant}-bg`, BLUE);

          expect(await hovered(badge('link', variant))).toEqual(
            expected(DERIVED[variant]?.(BLUE) ?? ''),
          );
        });

        it(`${scheme} ${variant}: from the general --arn-badge-bg`, async () => {
          await render(scheme);
          box.style.setProperty('--arn-badge-bg', BLUE);

          expect(await hovered(badge('link', variant))).toEqual(
            expected(DERIVED[variant]?.(BLUE) ?? ''),
          );
        });
      }
    }

    for (const variant of FILLED) {
      it(`${variant}: the hover token wins over the derived fill`, async () => {
        await render();
        box.style.setProperty(`--arn-badge-${variant}-bg`, BLUE);
        box.style.setProperty(`--arn-badge-${variant}-bg-hover`, GREEN);

        expect(await hovered(badge('link', variant))).toEqual(expected(GREEN));
      });
    }

    it('outline: the general --arn-badge-bg leaves the hover at the library value', async () => {
      await render();
      box.style.setProperty('--arn-badge-bg', BLUE);

      expect(painted(badge('link', 'outline'), 'bg')).toEqual(expected(BLUE));
      expect(await hovered(badge('link', 'outline'))).toEqual(expected(LIBRARY.outline.hover));
    });
  });

  describe('the dot', () => {
    for (const variant of ['default', ...TONED] as const) {
      it(`${variant}: reads --arn-badge-${variant}-bg`, async () => {
        await render();
        box.style.setProperty(`--arn-badge-${variant}-bg`, SENTINEL);

        expect(painted(badge('dot', variant), 'bg')).toEqual(expected(SENTINEL));
      });
    }

    it('secondary and outline: keep --arn-muted-foreground under their variant tokens', async () => {
      await render();

      for (const variant of ['secondary', 'outline'] as const) {
        for (const property of PROPERTIES) {
          box.style.setProperty(`--arn-badge-${variant}-${property}`, SENTINEL);
        }
      }

      expect(painted(badge('dot', 'secondary'), 'bg')).toEqual(expected(LIBRARY.secondary.dotBg));
      expect(painted(badge('dot', 'outline'), 'bg')).toEqual(expected(LIBRARY.outline.dotBg));
      expect(painted(badge('dot', 'outline'), 'border')).toEqual(
        expected(LIBRARY.outline.dotBorder),
      );
    });

    it('secondary and outline: still follow the general tokens', async () => {
      await render();
      box.style.setProperty('--arn-badge-bg', SENTINEL);
      box.style.setProperty('--arn-badge-border-color', BLUE);

      expect(painted(badge('dot', 'secondary'), 'bg')).toEqual(expected(SENTINEL));
      expect(painted(badge('dot', 'outline'), 'border')).toEqual(expected(BLUE));
    });
  });

  describe('every variant token is read', () => {
    const where: Readonly<Record<(typeof PROPERTIES)[number], [Face, Part, boolean]>> = {
      bg: ['static', 'bg', false],
      fg: ['static', 'fg', false],
      'border-color': ['static', 'border', false],
      'bg-hover': ['link', 'bg', true],
    };

    it('lists 28 tokens', () => {
      expect(VARIANTS.length * PROPERTIES.length).toBe(28);
    });

    for (const variant of VARIANTS) {
      for (const property of PROPERTIES) {
        const name = `--arn-badge-${variant}-${property}`;

        it(name, async () => {
          await render();
          box.style.setProperty(name, SENTINEL);

          const [face, part, hover] = where[property];
          const element = badge(face, variant);

          expect(hover ? await hovered(element) : painted(element, part)).toEqual(
            expected(SENTINEL),
          );
        });
      }
    }
  });
});

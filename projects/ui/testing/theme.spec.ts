// theme.css is loaded through the `styles` option of the ui test target in angular.json.
import { contrastRatio, parseOklch } from './contrast';

const semanticColorTokens = [
  'background',
  'foreground',
  'card',
  'card-foreground',
  'popover',
  'popover-foreground',
  'primary',
  'primary-foreground',
  'secondary',
  'secondary-foreground',
  'muted',
  'muted-foreground',
  'accent',
  'accent-foreground',
  'destructive',
  'destructive-foreground',
  'success',
  'success-foreground',
  'warning',
  'warning-foreground',
  'info',
  'info-foreground',
  'border',
  'input',
  'ring',
];

const scaleTokens = [
  'radius',
  'radius-full',
  'shadow-xs',
  'font-sans',
  'font-mono',
  'text-xs',
  'text-sm',
  'text-base',
  'text-lg',
  'text-xl',
  'font-weight-normal',
  'font-weight-medium',
  'font-weight-semibold',
  'spacing',
  'border-width',
  'ring-width',
];

const sizes = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
type Size = (typeof sizes)[number];

/** Control dimensions per size, in rem (density not applied). */
const controlRem = {
  height: { xs: 1.5, sm: 2, md: 2.25, lg: 2.5, xl: 3 },
  'padding-inline': { xs: 0.5, sm: 0.75, md: 1, lg: 1.5, xl: 2 },
  'font-size': { xs: 0.75, sm: 0.875, md: 0.875, lg: 0.875, xl: 1 },
  'icon-size': { xs: 0.75, sm: 1, md: 1, lg: 1, xl: 1.25 },
  gap: { xs: 0.25, sm: 0.375, md: 0.5, lg: 0.5, xl: 0.5 },
} satisfies Record<string, Record<Size, number>>;
type ControlProperty = keyof typeof controlRem;

const controlProperties = Object.keys(controlRem) as ControlProperty[];

const controlTokens = [
  ...controlProperties.flatMap((property) => sizes.map((size) => `control-${property}-${size}`)),
  'control-min-size',
  'density',
];

const compact = 0.875;

describe('theme.css', () => {
  let host: HTMLElement;
  let rem: number;

  /** Appends a box with `className`; its background is the given value. */
  function box(parent: HTMLElement, className: string, background: string): HTMLElement {
    const element = document.createElement('div');
    element.className = className;
    element.style.background = background;
    parent.appendChild(element);
    return element;
  }

  function backgroundOf(element: HTMLElement): string {
    return getComputedStyle(element).backgroundColor;
  }

  /** The computed color of a raw token in the browser (comparison reference). */
  function resolved(token: string): string {
    return backgroundOf(box(host, '', `var(--arn-${token})`));
  }

  /** Appends a container with `data-density`. */
  function density(parent: HTMLElement, value: 'comfortable' | 'compact'): HTMLElement {
    const element = box(parent, '', 'none');
    element.setAttribute('data-density', value);
    return element;
  }

  /** Rounds to three decimals for fractional px comparison. */
  const round = (value: number): number => Math.round(value * 1000) / 1000;

  /** The computed px value of the given length on the element. */
  function lengthOf(element: HTMLElement, value: string): number {
    element.style.inlineSize = value;
    return round(parseFloat(getComputedStyle(element).inlineSize));
  }

  function bySize<T>(read: (size: Size) => T): Record<Size, T> {
    return Object.fromEntries(sizes.map((size) => [size, read(size)])) as Record<Size, T>;
  }

  /** The expected px value of a control token per size, with an optional factor. */
  function expected(property: ControlProperty, factor = 1): Record<Size, number> {
    return bySize((size) => round(controlRem[property][size] * rem * factor));
  }

  /**
   * Temporary probe element that mimics a component host: it computes its own tokens on itself
   * (SKILL §5). There is no component yet; the pattern is the same as in components/_TEMPLATE.md.
   */
  function probe(parent: HTMLElement, size: Size): HTMLElement {
    const element = box(parent, '', 'none');
    element.style.setProperty(
      '--arn-probe-height',
      `max(var(--arn-control-min-size), calc(var(--arn-control-height-${size}) * var(--arn-density)))`,
    );
    element.style.setProperty(
      '--arn-probe-padding-inline',
      `calc(var(--arn-control-padding-inline-${size}) * var(--arn-density))`,
    );
    element.style.setProperty('--arn-probe-font-size', `var(--arn-control-font-size-${size})`);
    element.style.setProperty('--arn-probe-radius', 'calc(var(--arn-radius) * 0.8)');
    return element;
  }

  const heightOf = (element: HTMLElement): number => lengthOf(element, 'var(--arn-probe-height)');
  const paddingOf = (element: HTMLElement): number =>
    lengthOf(element, 'var(--arn-probe-padding-inline)');

  beforeEach(() => {
    host = document.createElement('div');
    document.body.appendChild(host);
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  });

  afterEach(() => {
    host.remove();
  });

  it('semantic color and scale tokens are defined on :root', () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const missing = [...semanticColorTokens, ...scaleTokens, ...controlTokens].filter(
      (token) => rootStyle.getPropertyValue(`--arn-${token}`).trim() === '',
    );

    expect(missing).toEqual([]);
  });

  it('overlay layer tokens are plain integers in ascending order', () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const values = ['dropdown', 'popover', 'modal', 'toast', 'tooltip'].map((layer) =>
      rootStyle.getPropertyValue(`--arn-z-${layer}`).trim(),
    );

    expect(values).toEqual(['1000', '1100', '1200', '1300', '1400']);
  });

  it('--arn-z-overlay is 1000, the CDK value, so the page stacks as without the token', () => {
    expect(
      getComputedStyle(document.documentElement).getPropertyValue('--arn-z-overlay').trim(),
    ).toBe('1000');
  });

  it('without provideArnTheme there is no preset element and @layer arn.preset is empty', () => {
    expect(document.querySelectorAll('style[data-arn-theme]').length).toBe(0);
  });

  describe('ripple', () => {
    it('the ripple tokens are defined on :root', () => {
      const rootStyle = getComputedStyle(document.documentElement);
      const valueOf = (token: string): string => rootStyle.getPropertyValue(token).trim();

      expect(valueOf('--arn-ripple-color')).not.toBe('');
      expect(valueOf('--arn-ripple-duration')).toBe('450ms');
      expect(valueOf('--arn-ripple-easing')).toBe('cubic-bezier(0, 0, 0.2, 1)');
    });

    it('--arn-ripple-easing is a valid easing', () => {
      const element = box(host, '', 'none');

      element.style.transitionTimingFunction = 'var(--arn-ripple-easing)';

      expect(getComputedStyle(element).transitionTimingFunction).toBe('cubic-bezier(0, 0, 0.2, 1)');
    });

    it('--arn-ripple-color is 12% of the text color of the element that uses it', () => {
      const red = box(host, '', 'var(--arn-ripple-color)');
      const blue = box(host, '', 'var(--arn-ripple-color)');

      red.style.color = 'rgb(255, 0, 0)';
      blue.style.color = 'rgb(0, 0, 255)';

      expect(backgroundOf(red)).toMatch(/\/ 0\.12\)$/);
      expect(backgroundOf(blue)).toMatch(/\/ 0\.12\)$/);
      expect(backgroundOf(red)).not.toBe(backgroundOf(blue));
    });

    // No separate dark value: the color follows the foreground, which light-dark() already flips
    it('--arn-ripple-color follows the foreground in .dark and .light', () => {
      const dark = box(box(host, 'dark', 'none'), '', 'var(--arn-ripple-color)');
      const light = box(box(host, 'light', 'none'), '', 'var(--arn-ripple-color)');

      dark.style.color = 'var(--arn-foreground)';
      light.style.color = 'var(--arn-foreground)';

      expect(backgroundOf(dark)).toMatch(/\/ 0\.12\)$/);
      expect(backgroundOf(dark)).not.toBe(backgroundOf(light));
    });

    it('.arn-ripple-container covers its positioned parent and takes no pointer events', () => {
      const parent = box(host, '', 'none');

      parent.style.position = 'relative';
      parent.style.inlineSize = '120px';
      parent.style.blockSize = '40px';
      parent.style.borderRadius = '8px';

      const style = getComputedStyle(box(parent, 'arn-ripple-container', 'none'));

      expect(style.position).toBe('absolute');
      expect([style.inlineSize, style.blockSize]).toEqual(['120px', '40px']);
      expect(style.overflow).toBe('hidden');
      expect(style.borderTopLeftRadius).toBe('8px');
      expect(style.pointerEvents).toBe('none');
    });

    it('.arn-ripple-wave is a circle painted with --arn-ripple-color', () => {
      const element = document.createElement('span');

      element.className = 'arn-ripple-wave';
      element.style.setProperty('--arn-ripple-color', 'rgb(1, 2, 3)');
      host.appendChild(element);

      const style = getComputedStyle(element);

      expect(style.position).toBe('absolute');
      expect(style.borderTopLeftRadius).toBe('50%');
      expect(style.backgroundColor).toBe('rgb(1, 2, 3)');
      expect(style.pointerEvents).toBe('none');
    });
  });

  it('a layer class alone does nothing: both classes are needed (no clash with consumer CSS)', () => {
    const element = box(host, 'arn-overlay-host-modal', 'none');

    element.style.position = 'relative';

    expect(getComputedStyle(element).zIndex).toBe('auto');
    element.classList.add('arn-overlay-host');

    expect(getComputedStyle(element).zIndex).toBe('1200');
  });

  it('follows the system preference without a class', () => {
    const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
    const element = box(host, '', 'var(--arn-background)');

    expect(backgroundOf(element)).toBe(resolved(prefersDark ? 'neutral-950' : 'white'));
  });

  it('.dark forces the dark values', () => {
    const element = box(host, 'dark', 'var(--arn-background)');

    expect(backgroundOf(element)).toBe(resolved('neutral-950'));
    expect(backgroundOf(element)).not.toBe(resolved('white'));
  });

  it('.light forces the light values', () => {
    const element = box(host, 'light', 'var(--arn-background)');

    expect(backgroundOf(element)).toBe(resolved('white'));
  });

  it('with nested classes the nearest one applies', () => {
    const dark = box(host, 'dark', 'var(--arn-primary)');
    const lightInDark = box(dark, 'light', 'var(--arn-primary)');

    expect(backgroundOf(dark)).toBe(resolved('neutral-200'));
    expect(backgroundOf(lightInDark)).toBe(resolved('neutral-900'));
  });

  describe('focus ring', () => {
    for (const scheme of ['light', 'dark'] as const) {
      it(`is neutral-500 and has at least 3:1 against the background in ${scheme} mode`, () => {
        const ring = backgroundOf(box(host, scheme, 'var(--arn-ring)'));
        const background = backgroundOf(box(host, scheme, 'var(--arn-background)'));

        expect(ring).toBe(resolved('neutral-500'));
        expect(contrastRatio(ring, background)).toBeGreaterThanOrEqual(3);
      });
    }
  });

  // WCAG 1.4.11: the border is the only cue of a control's bounds (the fill is the background)
  describe('input border', () => {
    for (const scheme of ['light', 'dark'] as const) {
      for (const surface of ['background', 'card'] as const) {
        it(`has at least 3:1 against --arn-${surface} in ${scheme} mode`, () => {
          const input = backgroundOf(box(host, scheme, 'var(--arn-input)'));
          const backdrop = backgroundOf(box(host, scheme, `var(--arn-${surface})`));

          expect(contrastRatio(input, backdrop)).toBeGreaterThanOrEqual(3);
        });
      }
    }
  });

  it('--arn-black is the black end of the palette', () => {
    expect(resolved('black')).toBe(backgroundOf(box(host, '', 'oklch(0% 0 0deg)')));
  });

  describe('foreground of the destructive and status colors', () => {
    for (const color of ['destructive', 'success', 'warning', 'info'] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        it(`--arn-${color}-foreground is white in ${scheme} mode`, () => {
          expect(backgroundOf(box(host, scheme, `var(--arn-${color}-foreground)`))).toBe(
            resolved('white'),
          );
        });
      }
    }
  });

  describe('status colors', () => {
    const palette = {
      success: ['green-700', 'green-400'],
      warning: ['amber-700', 'amber-400'],
      info: ['blue-600', 'blue-400'],
    } as const;

    for (const [color, [light, dark]] of Object.entries(palette)) {
      it(`--arn-${color} is ${light} in light mode and ${dark} in dark mode`, () => {
        expect(backgroundOf(box(host, 'light', `var(--arn-${color})`))).toBe(resolved(light));
        expect(backgroundOf(box(host, 'dark', `var(--arn-${color})`))).toBe(resolved(dark));
      });
    }
  });

  /*
   * Why every color-mix() of the library is in oklab (decisions 2026-12, "Renk karışımı oklab"):
   * the neutrals are written with a 0deg hue, and in oklch that hue is mixed as a real one, so a
   * chromatic color mixed with a neutral turns toward 0deg (green toward brown, blue toward purple).
   * oklab has no hue: the mix keeps the hue of the chromatic color.
   */
  describe('color-mix with a neutral', () => {
    const hueOf = (color: string): number => parseOklch(color).h;
    /** Smallest distance between two hues, in degrees. */
    const hueDistance = (a: number, b: number): number => {
      const d = Math.abs(a - b) % 360;
      return Math.min(d, 360 - d);
    };

    const colors = ['destructive', 'success', 'warning', 'info', 'primary'] as const;

    for (const color of colors) {
      for (const amount of ['60%', '83.3333%', '92%'] as const) {
        it(`in oklab keeps the hue of --arn-${color} (${amount} with --arn-background, dark)`, () => {
          const dark = box(host, 'dark', 'none');
          // A chromatic primary, as a consumer gives it; the library one is a neutral
          dark.style.setProperty('--arn-primary', 'oklch(60% 0.2 150deg)');
          const own = backgroundOf(box(dark, '', `var(--arn-${color})`));
          const mixed = backgroundOf(
            box(
              dark,
              '',
              `color-mix(in oklab, var(--arn-${color}) ${amount}, var(--arn-background))`,
            ),
          );

          expect(hueDistance(hueOf(mixed), hueOf(own))).toBeLessThan(1);
        });
      }
    }

    it('in oklch the hue of a green turns toward 0deg (the reason for oklab)', () => {
      const dark = box(host, 'dark', 'none');
      const own = backgroundOf(box(dark, '', 'var(--arn-success)'));
      const mixed = backgroundOf(
        box(dark, '', 'color-mix(in oklch, var(--arn-success) 60%, var(--arn-background))'),
      );

      expect(hueDistance(hueOf(mixed), hueOf(own))).toBeGreaterThan(30);
    });
  });

  it('--arn-radius-full is fixed and does not follow --arn-radius', () => {
    const element = box(host, '', 'none');

    element.style.setProperty('--arn-radius', '100px');
    element.style.borderRadius = 'var(--arn-radius-full)';

    expect(getComputedStyle(element).borderTopLeftRadius).toBe('9999px');
  });

  it('--arn-shadow-xs is a 1px 2px shadow in black at 5%', () => {
    const element = box(host, '', 'none');

    element.style.boxShadow = 'var(--arn-shadow-xs)';

    const shadow = getComputedStyle(element).boxShadow;

    expect(shadow).toContain('0px 1px 2px 0px');
    expect(shadow).toMatch(/\/ 0\.05\)/);
  });

  it('the radius scale derives from --arn-radius', () => {
    const element = box(host, '', 'none');
    const radiusOf = (value: string): number => {
      element.style.borderRadius = value;
      return parseFloat(getComputedStyle(element).borderTopLeftRadius);
    };
    const base = radiusOf('var(--arn-radius)');

    expect(base).toBeGreaterThan(0);
    expect(radiusOf('var(--arn-radius-sm)')).toBeCloseTo(base * 0.6, 3);
    expect(radiusOf('var(--arn-radius-lg)')).toBeCloseTo(base, 3);
    expect(radiusOf('var(--arn-radius-4xl)')).toBeCloseTo(base * 2.6, 3);
  });

  // Derived steps are computed on :root: the scale re-derives only when the base changes on :root
  it('the scale follows --arn-radius changed on :root, not changed in a container', () => {
    const element = box(host, '', 'none');
    const smallRadius = (): number => {
      element.style.borderRadius = 'var(--arn-radius-sm)';
      return parseFloat(getComputedStyle(element).borderTopLeftRadius);
    };
    const initial = smallRadius();

    element.style.setProperty('--arn-radius', '100px');
    expect(smallRadius()).toBeCloseTo(initial, 3);
    element.style.removeProperty('--arn-radius');

    const root = document.documentElement;
    root.style.setProperty('--arn-radius', '100px');
    try {
      expect(smallRadius()).toBeCloseTo(60, 3);
    } finally {
      root.style.removeProperty('--arn-radius');
    }
  });

  it('control tokens resolve to the expected value at every size', () => {
    const element = box(host, '', 'none');

    for (const property of controlProperties) {
      const actual = bySize((size) => lengthOf(element, `var(--arn-control-${property}-${size})`));

      // The property name is added to the expectation so the failure says which token group is off
      expect([property, actual]).toEqual([property, expected(property)]);
    }
    expect(lengthOf(element, 'var(--arn-control-min-size)')).toBeCloseTo(1.5 * rem, 3);
  });

  it('control height increases from xs to xl', () => {
    const element = box(host, '', 'none');
    const heights = sizes.map((size) => lengthOf(element, `var(--arn-control-height-${size})`));

    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(new Set(heights).size).toBe(sizes.length);
  });

  it('without data-density, height and padding equal the control token', () => {
    const probes = bySize((size) => probe(host, size));

    expect(bySize((size) => heightOf(probes[size]))).toEqual(expected('height'));
    expect(bySize((size) => paddingOf(probes[size]))).toEqual(expected('padding-inline'));
  });

  it('compact scales height and padding by the factor, not font and icon', () => {
    const container = density(host, 'compact');
    const probes = bySize((size) => probe(container, size));

    // xs stays at the floor, not at the scaled value (see the test below)
    expect(bySize((size) => heightOf(probes[size]))).toEqual({
      ...expected('height', compact),
      xs: round(1.5 * rem),
    });
    expect(bySize((size) => paddingOf(probes[size]))).toEqual(expected('padding-inline', compact));
    expect(bySize((size) => lengthOf(probes[size], 'var(--arn-probe-font-size)'))).toEqual(
      expected('font-size'),
    );
    expect(
      bySize((size) => lengthOf(probes[size], `var(--arn-control-icon-size-${size})`)),
    ).toEqual(expected('icon-size'));
  });

  // WCAG 2.2 SC 2.5.8: xs would be 21px with the factor; the floor keeps it at 24px
  it('compact xs height does not drop below --arn-control-min-size', () => {
    const element = probe(density(host, 'compact'), 'xs');

    expect(heightOf(element)).toBeCloseTo(1.5 * rem, 3);
    expect(heightOf(element)).toBeGreaterThan(controlRem.height.xs * rem * compact);
  });

  it('--arn-control-min-size can be changed in a container', () => {
    const container = density(host, 'compact');
    container.style.setProperty('--arn-control-min-size', '2rem');

    expect(heightOf(probe(container, 'sm'))).toBeCloseTo(2 * rem, 3);
  });

  it('with nested density the nearest one applies', () => {
    const outer = density(host, 'compact');
    const comfortableInCompact = density(outer, 'comfortable');
    const compactAgain = density(comfortableInCompact, 'compact');
    const md = controlRem.height.md * rem;

    expect(heightOf(probe(outer, 'md'))).toBeCloseTo(md * compact, 3);
    expect(heightOf(probe(comfortableInCompact, 'md'))).toBeCloseTo(md, 3);
    expect(heightOf(probe(compactAgain, 'md'))).toBeCloseTo(md * compact, 3);
  });

  // The [data-density] rule comes after the :root block, so it also wins on the root element
  it('data-density also works on the root element', () => {
    const root = document.documentElement;
    const element = probe(host, 'md');

    root.setAttribute('data-density', 'compact');
    try {
      expect(heightOf(element)).toBeCloseTo(controlRem.height.md * rem * compact, 3);
    } finally {
      root.removeAttribute('data-density');
    }
  });

  // SKILL §5: a token computed on the host follows the container's base; a step derived on :root does not
  it('a token computed on the host updates when the base changes in a container', () => {
    const container = box(host, '', 'none');
    const element = probe(container, 'md');
    const rootStep = lengthOf(element, 'var(--arn-radius-md)');

    container.style.setProperty('--arn-radius', '100px');

    expect(lengthOf(element, 'var(--arn-probe-radius)')).toBeCloseTo(80, 3);
    expect(lengthOf(element, 'var(--arn-radius-md)')).toBeCloseTo(rootStep, 3);
  });

  describe('.arn-rtl-mirror', () => {
    /** Appends an element with the given `dir` (none when omitted). */
    function section(parent: HTMLElement, dir?: 'ltr' | 'rtl'): HTMLElement {
      const element = box(parent, '', 'none');
      if (dir) {
        element.setAttribute('dir', dir);
      }
      return element;
    }

    const scaleOf = (element: HTMLElement): string => getComputedStyle(element).scale;

    it('mirrors the element horizontally in rtl', () => {
      const icon = box(section(host, 'rtl'), 'arn-rtl-mirror', 'none');

      expect(scaleOf(icon)).toBe('-1 1');
    });

    it('leaves the element alone in ltr', () => {
      const withoutDir = box(host, 'arn-rtl-mirror', 'none');
      const inLtr = box(section(host, 'ltr'), 'arn-rtl-mirror', 'none');

      expect(scaleOf(withoutDir)).toBe('none');
      expect(scaleOf(inLtr)).toBe('none');
    });

    it('with nested directions the nearest dir applies', () => {
      const rtl = section(host, 'rtl');
      const ltrInRtl = section(rtl, 'ltr');
      const rtlAgain = section(ltrInRtl, 'rtl');

      expect(scaleOf(box(ltrInRtl, 'arn-rtl-mirror', 'none'))).toBe('none');
      expect(scaleOf(box(rtlAgain, 'arn-rtl-mirror', 'none'))).toBe('-1 1');
    });

    it('does not touch elements without the class', () => {
      expect(scaleOf(box(section(host, 'rtl'), '', 'none'))).toBe('none');
    });

    it('keeps the own transform of the element', () => {
      const icon = box(section(host, 'rtl'), 'arn-rtl-mirror', 'none');
      icon.style.transform = 'rotate(90deg)';

      expect(scaleOf(icon)).toBe('-1 1');
      expect(getComputedStyle(icon).transform).not.toBe('none');
    });
  });

  it('the host height follows a control token changed in a container', () => {
    const container = density(host, 'compact');
    container.style.setProperty('--arn-control-height-md', '3rem');

    expect(heightOf(probe(container, 'md'))).toBeCloseTo(3 * rem * compact, 3);
  });
});

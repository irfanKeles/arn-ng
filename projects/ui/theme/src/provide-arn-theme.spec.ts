import {
  ChangeDetectionStrategy,
  Component,
  CSP_NONCE,
  DOCUMENT,
  ElementRef,
  Injector,
  provideZonelessChangeDetection,
  type Provider,
  viewChild,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ArnButton } from '@arn-ng/ui/button';
import { resolveColor } from '../../testing/pixel';
import { THEME_CSS } from '../../testing/sources';
import { defineArnPreset } from './preset.merge';
import { presetToCss } from './preset.css';
import type { ArnPreset } from './preset.types';
import { provideArnTheme, THEME_ATTRIBUTE } from './provide-arn-theme';

const RED = 'rgb(255, 0, 0)';
const GREEN = 'rgb(0, 128, 0)';
const BLUE = 'rgb(0, 0, 255)';

@Component({
  imports: [ArnButton],
  template: '<button arnButton #button type="button">Save</button>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class ButtonHost {
  readonly button = viewChild.required<string, ElementRef<HTMLButtonElement>>('button', {
    read: ElementRef,
  });
}

/** Runs provideArnTheme in a fresh TestBed module: the environment initializer runs on inject. */
function provide(preset: ArnPreset, providers: Provider[] = []): void {
  TestBed.configureTestingModule({ providers: [provideArnTheme(preset), ...providers] });
  TestBed.inject(Injector);
}

const themeStyles = (doc: Document = document): HTMLStyleElement[] =>
  Array.from(doc.head.querySelectorAll<HTMLStyleElement>(`style[${THEME_ATTRIBUTE}]`));

const rootToken = (name: string, doc: Document = document): string =>
  (doc.defaultView ?? window).getComputedStyle(doc.documentElement).getPropertyValue(name).trim();

describe('provideArnTheme', () => {
  const added: Element[] = [];

  function addElement(html: string): HTMLElement {
    const element = document.createElement('div');

    element.innerHTML = html;
    document.body.append(element);
    added.push(element);

    return element;
  }

  afterEach(() => {
    added.splice(0).forEach((element) => {
      element.remove();
    });
  });

  it('adds one <style> as the last child of <head>, in @layer arn.preset', () => {
    provide({ semantic: { primary: RED } });

    const [style, ...rest] = themeStyles();

    expect(rest).toEqual([]);
    expect(style?.parentElement).toBe(document.head);
    expect(document.head.lastElementChild).toBe(style);
    expect(style?.sheet?.cssRules[0]).toBeInstanceOf(CSSLayerBlockRule);
    expect((style?.sheet?.cssRules[0] as CSSLayerBlockRule | undefined)?.name).toBe('arn.preset');
  });

  it('removes the element when the application is destroyed', () => {
    provide({ semantic: { primary: RED } });
    expect(themeStyles().length).toBe(1);

    TestBed.resetTestingModule();

    expect(themeStyles()).toEqual([]);
  });

  it('light and dark resolve where the color is used, nested .dark / .light / .dark too', () => {
    provide({ semantic: { primary: { light: RED, dark: BLUE } } });

    const host = addElement(`
      <div class="light" id="a">
        <div class="dark" id="b"><div class="light" id="c"><div class="dark" id="d"></div></div></div>
      </div>
    `);
    const color = (id: string): string =>
      resolveColor('var(--arn-primary)', host.querySelector(`#${id}`) ?? host);

    expect(rootToken('--arn-primary')).toBe(`light-dark(${RED}, ${BLUE})`);
    expect([color('a'), color('b'), color('c'), color('d')]).toEqual([RED, BLUE, RED, BLUE]);
  });

  it('merges the parts; the later part wins, references read the merged value', () => {
    provide(
      defineArnPreset(
        { semantic: { primary: RED, radius: '3px' } },
        { semantic: { ring: '{primary}' } },
        { semantic: { primary: BLUE } },
      ),
    );

    expect(resolveColor('var(--arn-ring)', document.body)).toBe(BLUE);
    expect(rootToken('--arn-radius')).toBe('3px');
  });

  it('writes extend as --app-* and resolves a reference to it', () => {
    provide({ semantic: { primary: '{brand.accent}' }, extend: { brand: { accent: GREEN } } });

    expect(rootToken('--app-brand-accent')).toBe(GREEN);
    expect(resolveColor('var(--arn-primary)', document.body)).toBe(GREEN);
  });

  it('a value with </style> reaches neither the element nor the document', () => {
    provide({
      semantic: { primary: RED },
      extend: { x: '</style><script>document.title = "pwned"</script>' },
    });

    const [style] = themeStyles();

    expect(style?.textContent).not.toContain('</style');
    expect(style?.textContent).not.toContain('script');
    expect(
      Array.from(document.querySelectorAll('script')).filter((script) =>
        script.textContent.includes('pwned'),
      ),
    ).toEqual([]);
    expect(document.title).not.toBe('pwned');
    expect(rootToken('--app-x')).toBe('');
    expect(resolveColor('var(--arn-primary)', document.body)).toBe(RED);
  });

  it('takes the CSP nonce when there is one', () => {
    provide({ semantic: { primary: RED } }, [{ provide: CSP_NONCE, useValue: 'r4nd0m' }]);

    expect(themeStyles()[0]?.getAttribute('nonce')).toBe('r4nd0m');
  });

  it('has no nonce attribute without a CSP nonce', () => {
    provide({ semantic: { primary: RED } });

    expect(themeStyles()[0]?.hasAttribute('nonce')).toBe(false);
  });

  describe('a dropped token leaves the library value, never an empty one', () => {
    /** The library's primary and the button's fill and radius before any preset. */
    function baseline(): { primary: string; fill: string; radius: string } {
      const fixture = TestBed.createComponent(ButtonHost);

      fixture.detectChanges();

      const button = fixture.componentInstance.button().nativeElement;
      const result = {
        primary: resolveColor('var(--arn-primary)', document.body),
        fill: getComputedStyle(button).backgroundColor,
        radius: getComputedStyle(button).borderTopLeftRadius,
      };

      fixture.destroy();
      TestBed.resetTestingModule();

      return result;
    }

    function withPreset(preset: ArnPreset): {
      primary: string;
      fill: string;
      radius: string;
      token: string;
    } {
      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection(), provideArnTheme(preset)],
      });

      const fixture = TestBed.createComponent(ButtonHost);

      fixture.detectChanges();

      const button = fixture.componentInstance.button().nativeElement;

      return {
        primary: resolveColor('var(--arn-primary)', document.body),
        fill: getComputedStyle(button).backgroundColor,
        radius: getComputedStyle(button).borderTopLeftRadius,
        token: rootToken('--arn-primary'),
      };
    }

    const cases: readonly (readonly [string, ArnPreset])[] = [
      [
        "'{primary}' in semantic.primary",
        { semantic: { primary: { light: '{primary}', dark: 'red' } } },
      ],
      [
        'var(--arn-primary) in semantic.primary',
        { semantic: { primary: 'color-mix(in oklch, var(--arn-primary) 90%, black)' } },
      ],
      [
        'primary ↔ ring, {…} one way and var() the other',
        { semantic: { primary: '{ring}', ring: 'var(--arn-primary)' } },
      ],
      [
        'a rejected semantic.primary read by button.default.bg',
        {
          semantic: { primary: 'red; x' },
          components: { button: { default: { bg: '{primary}' } } },
        },
      ],
    ];

    for (const [name, preset] of cases) {
      it(name, () => {
        const before = baseline();
        const after = withPreset(preset);

        expect(after.token).not.toBe('');
        expect(after.primary).toBe(before.primary);
        expect(after.fill).toBe(before.fill);
      });
    }

    it('var(--arn-radius) in semantic.radius', () => {
      const before = baseline();
      const after = withPreset({ semantic: { radius: 'calc(var(--arn-radius) * 2)' } });

      expect(rootToken('--arn-radius')).toBe('0.625rem');
      expect(after.radius).toBe(before.radius);
    });

    const radiusLoops: readonly (readonly [string, ArnPreset])[] = [
      ['var(--arn-radius-lg) in semantic.radius', { semantic: { radius: 'var(--arn-radius-lg)' } }],
      [
        "'{r}' in semantic.radius, var(--arn-radius-lg) in extend.r",
        { semantic: { radius: '{r}' }, extend: { r: 'var(--arn-radius-lg)' } },
      ],
    ];

    for (const [name, preset] of radiusLoops) {
      it(`${name}: the corners keep the library value`, () => {
        const before = baseline();
        const after = withPreset(preset);

        expect(before.radius).not.toBe('0px');
        expect(rootToken('--arn-radius')).toBe('0.625rem');
        expect(after.radius).toBe(before.radius);
      });
    }

    it('var(--arn-radius-lg) in button.radius is written and draws the corners', () => {
      const after = withPreset({
        semantic: { radius: '4px' },
        components: { button: { radius: 'var(--arn-radius-lg)' } },
      });

      expect(rootToken('--arn-button-radius')).toBe('4px');
      expect(after.radius).toBe('4px');
    });
  });
});

describe('provideArnTheme: cascade layers (a document of its own)', () => {
  const TAILWIND_4 = '@layer theme, base, cdk-overlay, arn, components, utilities;';
  let iframe: HTMLIFrameElement;
  let doc: Document;

  beforeEach(() => {
    iframe = document.createElement('iframe');
    document.body.append(iframe);

    const frameDoc = iframe.contentDocument;

    if (!frameDoc) {
      throw new Error('Expected an iframe document');
    }

    doc = frameDoc;
    doc.body.innerHTML = '<div id="probe" class="u"></div>';
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    iframe.remove();
  });

  function addCss(css: string, where: 'first' | 'last' = 'last'): void {
    const style = doc.createElement('style');

    style.textContent = css;

    if (where === 'first') {
      doc.head.prepend(style);
    } else {
      doc.head.append(style);
    }
  }

  const probe = (): Element => doc.getElementById('probe') ?? doc.body;
  const colorOn = (element: Element, name: string): string => {
    const span = doc.createElement('span');

    span.style.setProperty('color', `var(${name})`);
    element.append(span);

    const value = (doc.defaultView ?? window).getComputedStyle(span).color;

    span.remove();

    return value;
  };

  function provideHere(preset: ArnPreset): void {
    provide(preset, [{ provide: DOCUMENT, useValue: doc }]);
  }

  it('the preset wins over the library tokens (@layer arn.theme)', () => {
    addCss(THEME_CSS);
    provideHere({ semantic: { radius: '3px', primary: RED } });

    expect(rootToken('--arn-radius', doc)).toBe('3px');
    expect(colorOn(doc.body, '--arn-primary')).toBe(RED);
  });

  for (const where of ['first', 'last'] as const) {
    it(`an unlayered :root rule of the application wins, loaded ${where}`, () => {
      addCss(THEME_CSS);
      provideHere({ semantic: { primary: RED } });
      addCss(`:root { --arn-primary: ${GREEN}; }`, where);

      expect(colorOn(doc.body, '--arn-primary')).toBe(GREEN);
    });
  }

  it('a single class of the application wins on its element', () => {
    addCss(THEME_CSS);
    provideHere({ components: { button: { default: { bg: RED } } } });
    addCss(`.u { --arn-button-default-bg: ${GREEN}; }`);

    expect(colorOn(probe(), '--arn-button-default-bg')).toBe(GREEN);
    expect(colorOn(doc.body, '--arn-button-default-bg')).toBe(RED);
  });

  it('Tailwind v4 order: utilities > preset > library, base < preset', () => {
    addCss(TAILWIND_4);
    addCss(`@layer base { :root { --arn-ring: ${BLUE}; } }`);
    addCss(THEME_CSS);
    addCss(`@layer utilities { .u { --arn-primary: ${GREEN}; } }`);
    provideHere({ semantic: { primary: RED, ring: RED } });

    expect(colorOn(probe(), '--arn-primary')).toBe(GREEN);
    expect(colorOn(doc.body, '--arn-primary')).toBe(RED);
    expect(colorOn(doc.body, '--arn-ring')).toBe(RED);
  });

  it('why the element goes last: first in <head>, it names arn before the application order', () => {
    addCss(TAILWIND_4);
    addCss(`@layer base { :root { --arn-ring: ${BLUE}; } }`);
    addCss(THEME_CSS);
    // What a provider that prepends would do
    addCss(
      presetToCss({ semantic: { ring: RED } }, () => undefined),
      'first',
    );

    expect(colorOn(doc.body, '--arn-ring')).toBe(BLUE);
  });
});

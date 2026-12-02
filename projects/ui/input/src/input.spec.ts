import {
  ChangeDetectionStrategy,
  Component,
  type EnvironmentProviders,
  PLATFORM_ID,
  type Provider,
  reflectComponentType,
  signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnConfigDirective, ArnConfigService, type ArnSize, provideArn } from '@arn-ng/ui/core';
import { cdp, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { isChromium } from '../../testing/browser';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnInput } from './input';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-input-host',
  imports: [ArnInput, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<div arnConfig><input arnInput /></div>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly text = signal('first');
  readonly required = signal(true);
  readonly invalid = signal<string | null>('true');
}

const SIZES: readonly ArnSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

/** The control tokens per size, in rem (tokens-sizes.md §3). */
const REM = {
  height: { xs: 1.5, sm: 2, md: 2.25, lg: 2.5, xl: 3 },
  padding: { xs: 0.5, sm: 0.75, md: 1, lg: 1.5, xl: 2 },
  font: { xs: 0.75, sm: 0.875, md: 0.875, lg: 0.875, xl: 1 },
} satisfies Record<string, Record<ArnSize, number>>;

const TOKENS = [
  'height',
  'padding-inline',
  'font-size',
  'radius',
  'bg',
  'fg',
  'border-color',
  'border-color-hover',
  'placeholder-color',
  'ring-color',
  'border-color-invalid',
  'min-block-size',
].map((name) => `--arn-input-${name}`);

describe('ArnInput', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let rem: number;

  async function render(
    template: string,
    providers: (Provider | EnvironmentProviders)[] = [],
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers });
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  async function settle(): Promise<void> {
    await fixture?.whenStable();
  }

  function el(root: Element, selector = '.arn-input'): HTMLInputElement {
    const found = root.querySelector<HTMLInputElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  function area(root: Element, selector = 'textarea'): HTMLTextAreaElement {
    const found = root.querySelector<HTMLTextAreaElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  /** A CSS color expression resolved the way the browser computes it, inside `root`. */
  function resolve(root: Element, expression: string): string {
    const probe = document.createElement('span');

    probe.style.color = expression;
    root.appendChild(probe);

    const color = getComputedStyle(probe).color;

    probe.remove();

    return color;
  }

  const px = (value: string): number => Math.round(parseFloat(value) * 1000) / 1000;
  const heightOf = (element: Element): number => px(String(element.getBoundingClientRect().height));

  /** Types a character, deletes it and leaves the field: the user has changed the value. */
  async function typeDeleteBlur(input: HTMLInputElement): Promise<void> {
    await userEvent.click(input);
    await userEvent.keyboard('a');
    await userEvent.keyboard('{Backspace}');
    input.blur();
    await moveOff(input); // the click left the pointer on it: no hover color in the reading
    await settle();
  }

  beforeEach(() => {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  describe('selector', () => {
    it('styles a native input and a textarea and leaves the element and its attributes alone', async () => {
      const { root } = await render(
        `<input arnInput type="email" name="email" autocomplete="email" class="mine" size="20" />
         <textarea arnInput name="notes"></textarea>`,
      );
      const input = el(root, 'input');
      const textarea = area(root);

      expect(input.classList.contains('arn-input')).toBe(true);
      expect(input.classList.contains('mine')).toBe(true);
      expect(textarea.classList.contains('arn-input')).toBe(true);
      expect([input.type, input.name, input.getAttribute('autocomplete')]).toEqual([
        'email',
        'email',
        'email',
      ]);
      // The native size attribute (width in characters) is not shadowed by the size input
      expect(input.size).toBe(20);
      expect(input.getAttribute('data-size')).toBe('md');
    });

    it('does not match other elements', async () => {
      const { root } = await render('<div arnInput></div><select arnInput></select>');

      expect(root.querySelector('.arn-input')).toBeNull();
    });

    it('has inputSize as its only input: no required, no size', () => {
      expect(reflectComponentType(ArnInput)?.inputs.map((entry) => entry.templateName)).toEqual([
        'inputSize',
      ]);
    });
  });

  describe('content projection (<ng-content />)', () => {
    it('keeps the static content of a textarea, like a plain textarea', async () => {
      const { root } = await render(
        `<textarea arnInput>static text</textarea>
         <textarea arnInput class="multi">line one
line two</textarea>
         <textarea class="plain">static text</textarea>`,
      );
      const textarea = area(root);

      expect([textarea.value, textarea.defaultValue]).toEqual(['static text', 'static text']);
      expect(area(root, '.multi').value).toBe('line one\nline two');
      expect(area(root, '.plain').value).toBe(textarea.value);
    });

    it('a [value] binding on a textarea works', async () => {
      const { root } = await render('<textarea arnInput [value]="text()"></textarea>');

      expect(area(root).value).toBe('first');
    });

    it('drops the line break right after the opening tag, like a plain textarea', async () => {
      const { root } = await render(
        `<textarea arnInput>
after the break</textarea>
         <textarea class="plain">
after the break</textarea>`,
      );
      const arn = area(root);
      const plain = area(root, '.plain');

      expect(arn.value).toBe(plain.value);
      expect(arn.value).toBe('after the break');
    });

    it('interpolated content shows and follows the signal, like a plain textarea', async () => {
      const { host, root } = await render(
        `<textarea arnInput>{{ text() }}</textarea><textarea class="plain">{{ text() }}</textarea>`,
      );
      const arn = area(root);
      const plain = area(root, '.plain');

      expect([arn.value, arn.defaultValue]).toEqual([plain.value, plain.defaultValue]);
      expect(arn.value).toBe('first');

      host.text.set('second');
      await settle();

      expect([arn.value, arn.defaultValue]).toEqual([plain.value, plain.defaultValue]);
      expect(arn.value).toBe('second');
    });

    it('a void input gets no child nodes', async () => {
      const { root } = await render('<input arnInput value="start" />');
      const input = el(root);

      expect(input.childNodes.length).toBe(0);
      expect(input.value).toBe('start');
    });
  });

  describe('size', () => {
    it('follows the control tokens at every size, full width, border inside the height', async () => {
      const { host, root } = await render(
        '<div style="inline-size: 300px"><input arnInput [inputSize]="size()" /></div>',
      );

      for (const size of SIZES) {
        host.size.set(size);
        await settle();

        const input = el(root);
        const style = getComputedStyle(input);

        expect(style.boxSizing).toBe('border-box');
        expect(input.getBoundingClientRect().width).toBe(300);
        expect([size, heightOf(input)]).toEqual([size, REM.height[size] * rem]);
        expect([size, px(style.paddingInlineStart), px(style.paddingInlineEnd)]).toEqual([
          size,
          REM.padding[size] * rem,
          REM.padding[size] * rem,
        ]);
        expect([size, px(style.fontSize)]).toEqual([size, REM.font[size] * rem]);
        expect(style.borderTopWidth).toBe('1px');
      }
    });

    it('the radius is --arn-radius × 0.8 and follows the base set in a container', async () => {
      const { root } = await render(
        `<input arnInput />
         <div style="--arn-radius: 20px"><input arnInput class="inner" /></div>`,
      );

      expect(px(getComputedStyle(el(root)).borderTopLeftRadius)).toBe(0.625 * rem * 0.8);
      expect(px(getComputedStyle(el(root, '.inner')).borderTopLeftRadius)).toBe(16);
    });

    it('a search field looks like a text field (native search look off)', async () => {
      const { root } = await render(
        `<input arnInput type="text" class="text" />
         <input arnInput type="search" class="search" />`,
      );
      const text = getComputedStyle(el(root, '.text'));
      const search = getComputedStyle(el(root, '.search'));

      expect(search.appearance).toBe('none');
      expect(text.appearance).not.toBe('none');

      for (const property of [
        'borderTopLeftRadius',
        'borderTopWidth',
        'borderTopStyle',
        'borderTopColor',
        'blockSize',
        'paddingInlineStart',
        'backgroundColor',
      ] as const) {
        expect([property, search[property]]).toEqual([property, text[property]]);
      }
    });
  });

  describe('density', () => {
    it('compact scales height and inline padding, not font; xs keeps the 24px floor', async () => {
      const { host, root } = await render(
        '<div data-density="compact"><input arnInput [inputSize]="size()" /></div>',
      );

      for (const size of SIZES) {
        host.size.set(size);
        await settle();

        const style = getComputedStyle(el(root));
        const height = size === 'xs' ? 1.5 * rem : REM.height[size] * rem * 0.875;

        expect([size, heightOf(el(root))]).toEqual([size, px(String(height))]);
        expect([size, px(style.paddingInlineStart)]).toEqual([
          size,
          px(String(REM.padding[size] * rem * 0.875)),
        ]);
        expect([size, px(style.fontSize)]).toEqual([size, REM.font[size] * rem]);
      }
    });

    it('with nested density the nearest one applies', async () => {
      const { root } = await render(
        `<div data-density="compact">
           <input arnInput class="outer" />
           <div data-density="comfortable"><input arnInput class="inner" /></div>
         </div>`,
      );

      expect(heightOf(el(root, '.outer'))).toBe(2.25 * rem * 0.875);
      expect(heightOf(el(root, '.inner'))).toBe(2.25 * rem);
    });
  });

  describe('size from the config', () => {
    const template = `
      <div arnConfig [size]="sectionSize()">
        <input arnInput class="in-section" [inputSize]="size()" />
      </div>
      <input arnInput class="at-root" />`;

    it('is md without any config', async () => {
      const { root } = await render(template);

      expect(el(root, '.at-root').getAttribute('data-size')).toBe('md');
    });

    it('follows provideArn, the nearest section wins over it, the input wins over both', async () => {
      const { host, root } = await render(template, [provideArn({ size: 'lg' })]);

      expect(el(root, '.at-root').getAttribute('data-size')).toBe('lg');
      expect(heightOf(el(root, '.at-root'))).toBe(2.5 * rem);
      expect(el(root, '.in-section').getAttribute('data-size')).toBe('lg');

      host.sectionSize.set('sm');
      await settle();

      expect(el(root, '.in-section').getAttribute('data-size')).toBe('sm');

      host.size.set('xl');
      await settle();

      expect(el(root, '.in-section').getAttribute('data-size')).toBe('xl');

      host.size.set(undefined);
      await settle();

      expect(el(root, '.in-section').getAttribute('data-size')).toBe('sm');
    });

    it('follows ArnConfigService at runtime', async () => {
      const { root } = await render(template);

      TestBed.inject(ArnConfigService).update({ size: 'xs' });
      await settle();

      expect(el(root, '.at-root').getAttribute('data-size')).toBe('xs');
      expect(heightOf(el(root, '.at-root'))).toBe(1.5 * rem);
    });
  });

  describe('coarse pointer', () => {
    it('the stylesheet sets 1rem on every size under (pointer: coarse)', async () => {
      await render('<input arnInput />');

      const rules = Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .filter(
          (rule): rule is CSSMediaRule =>
            rule instanceof CSSMediaRule && rule.conditionText === '(pointer: coarse)',
        )
        .flatMap((rule) => Array.from(rule.cssRules))
        .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
        .filter((rule) => rule.selectorText.includes('.arn-input'));

      expect(rules.map((rule) => [rule.selectorText, rule.style.fontSize])).toEqual([
        [':where(.arn-input[data-size])', 'var(--arn-input-font-size, 1rem)'],
      ]);
    });

    it('is 16px at every size with an emulated touch screen (Chromium)', async ({ skip }) => {
      skip(!isChromium, 'pointer emulation at run time needs the Chrome DevTools Protocol');

      await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });

      try {
        const coarse = matchMedia('(pointer: coarse)').matches;

        skip(!coarse, 'touch emulation did not change (pointer: coarse) in this Chromium');

        const { host, root } = await render('<input arnInput [inputSize]="size()" />');

        for (const size of SIZES) {
          host.size.set(size);
          await settle();

          expect([size, getComputedStyle(el(root)).fontSize]).toEqual([size, '16px']);
        }
      } finally {
        await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
      }
    });
  });

  describe('textarea', () => {
    it('is 4rem tall when empty and grows with its content', async () => {
      const { root } = await render(
        '<div style="inline-size: 300px"><textarea arnInput [inputSize]="size()"></textarea></div>',
      );
      const textarea = area(root);
      const style = getComputedStyle(textarea);

      expect(heightOf(textarea)).toBe(4 * rem);
      expect([style.resize, style.paddingBlockStart]).toEqual(['vertical', `${String(rem / 2)}px`]);

      const empty = heightOf(textarea);

      textarea.value = Array.from({ length: 10 }, (_, index) => `line ${String(index)}`).join('\n');
      await settle();

      expect(heightOf(textarea)).toBeGreaterThan(empty);
    });

    it('the size gives the padding and the font, not the height', async () => {
      const { host, root } = await render('<textarea arnInput [inputSize]="size()"></textarea>');

      for (const size of SIZES) {
        host.size.set(size);
        await settle();

        const textarea = area(root);

        expect([size, heightOf(textarea)]).toEqual([size, 4 * rem]);
        expect([size, px(getComputedStyle(textarea).fontSize)]).toEqual([
          size,
          REM.font[size] * rem,
        ]);
      }
    });
  });

  describe('tokens', () => {
    it('defines no --arn-input-* token on the element: each is read with a fallback', async () => {
      const { root } = await render('<input arnInput /><textarea arnInput></textarea>');

      for (const element of Array.from(root.querySelectorAll('.arn-input'))) {
        const style = getComputedStyle(element);

        expect(TOKENS.filter((token) => style.getPropertyValue(token) !== '')).toEqual([]);
      }
    });

    it('a token set on a container reaches the input', async () => {
      const { root } = await render(
        `<div style="--arn-input-border-color: rgb(1, 2, 3); --arn-input-height: 50px; --arn-input-radius: 2px; --arn-input-bg: rgb(9, 9, 9)">
           <input arnInput />
         </div>`,
      );
      const style = getComputedStyle(el(root));

      expect(style.borderTopColor).toBe('rgb(1, 2, 3)');
      expect(style.backgroundColor).toBe('rgb(9, 9, 9)');
      expect(heightOf(el(root))).toBe(50);
      expect(style.borderTopLeftRadius).toBe('2px');
    });

    it('a token set on the element itself applies to that one', async () => {
      const { root } = await render(
        `<input arnInput style="--arn-input-fg: rgb(4, 5, 6)" />
         <input arnInput class="other" />`,
      );

      expect(getComputedStyle(el(root)).color).toBe('rgb(4, 5, 6)');
      expect(getComputedStyle(el(root, '.other')).color).not.toBe('rgb(4, 5, 6)');
    });

    it('follows the semantic --arn-input token set on a container', async () => {
      const { root } = await render(
        '<div style="--arn-input: rgb(7, 7, 7)"><input arnInput /></div>',
      );

      expect(getComputedStyle(el(root)).borderTopColor).toBe('rgb(7, 7, 7)');
    });

    it('a single-class rule of the consumer wins over the library rules (:where)', async () => {
      const style = document.createElement('style');

      style.textContent = '.mine { inline-size: 120px; padding-inline: 3px; }';
      document.head.appendChild(style);

      try {
        const { root } = await render('<input arnInput inputSize="xl" class="mine" />');
        const computed = getComputedStyle(el(root));

        expect(el(root).getBoundingClientRect().width).toBe(120);
        expect(computed.paddingInlineStart).toBe('3px');
      } finally {
        style.remove();
      }
    });
  });

  describe('look and states', () => {
    it('has a 1px --arn-input border, no fill, --arn-foreground text and a placeholder color', async () => {
      const { root } = await render('<input arnInput placeholder="Name" />');
      const input = el(root);
      const style = getComputedStyle(input);

      expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(style.color).toBe(resolve(root, 'var(--arn-foreground)'));

      const placeholder = getComputedStyle(input, '::placeholder');

      expect(placeholder.color).toBe(resolve(root, 'var(--arn-muted-foreground)'));
      expect(placeholder.opacity).toBe('1');
    });

    it('hover darkens the border, not on a disabled or read-only input', async () => {
      const { root } = await render(
        `<input arnInput class="on" />
         <input arnInput class="off" disabled />
         <input arnInput class="ro" readonly />`,
      );
      const resting = resolve(root, 'var(--arn-input)');
      const hover = resolve(
        root,
        'color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))',
      );

      expect(matchMedia('(hover: hover)').matches).toBe(true);

      for (const [selector, expected] of [
        ['.on', hover],
        ['.off', resting],
        ['.ro', resting],
      ] as const) {
        const input = el(root, selector);

        await moveOnto(input);
        expect([selector, input.matches(':hover')]).toEqual([selector, true]);
        expect([selector, getComputedStyle(input).borderTopColor]).toEqual([selector, expected]);
        await moveOff(input);
      }
    });

    it('focus-visible: ring-colored border, a 3px half-strength halo and a transparent outline', async () => {
      const { root } = await render('<input arnInput />');
      const input = el(root);

      input.focus();

      expect(input.matches(':focus-visible')).toBe(true);

      const style = getComputedStyle(input);
      const halo = resolve(root, 'color-mix(in oklab, var(--arn-ring) 50%, transparent)');

      expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-ring)'));
      expect(style.boxShadow).toContain(`${halo} 0px 0px 0px 3px`);
      // Shown in forced-colors mode, where box-shadow is not painted
      expect([style.outlineStyle, style.outlineColor, style.outlineWidth]).toEqual([
        'solid',
        'rgba(0, 0, 0, 0)',
        '3px',
      ]);
    });

    it('read-only ([readonly]) gets the --arn-muted fill; disabled does not', async () => {
      const { root } = await render(
        '<input arnInput readonly class="ro" /><input arnInput disabled class="off" />',
      );

      // A disabled input matches :read-only as well; the rule is on [readonly]
      expect(el(root, '.off').matches(':read-only')).toBe(true);
      expect(getComputedStyle(el(root, '.ro')).backgroundColor).toBe(
        resolve(root, 'var(--arn-muted)'),
      );
      expect(getComputedStyle(el(root, '.off')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('disabled is half opaque with a not-allowed cursor, also inside a disabled fieldset', async () => {
      const { root } = await render(
        `<input arnInput disabled class="off" />
         <fieldset disabled><input arnInput class="in-fieldset" /></fieldset>`,
      );

      for (const selector of ['.off', '.in-fieldset']) {
        const style = getComputedStyle(el(root, selector));

        expect([selector, style.opacity, style.cursor]).toEqual([selector, '0.5', 'not-allowed']);
      }
    });
  });

  describe('error look: [aria-invalid=true], :user-invalid:not([aria-invalid=false])', () => {
    it('aria-invalid="true" gives the destructive border', async () => {
      const { root } = await render('<input arnInput aria-invalid="true" />');

      expect(getComputedStyle(el(root)).borderTopColor).toBe(
        resolve(root, 'var(--arn-destructive)'),
      );
    });

    it('a required field the user has emptied (:user-invalid) gets the destructive border', async () => {
      const { root } = await render('<input arnInput required />');
      const input = el(root);

      await typeDeleteBlur(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(getComputedStyle(input).borderTopColor).toBe(resolve(root, 'var(--arn-destructive)'));
    });

    it('aria-invalid="false" keeps the normal border on a :user-invalid field', async () => {
      const { root } = await render('<input arnInput required aria-invalid="false" />');
      const input = el(root);

      await typeDeleteBlur(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(getComputedStyle(input).borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('focus and blur alone do not show the error (no :user-invalid yet)', async () => {
      const { root } = await render('<input arnInput required />');
      const input = el(root);

      input.focus();
      input.blur();
      await settle();

      expect(input.matches(':user-invalid')).toBe(false);
      expect(getComputedStyle(input).borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('a focused invalid field keeps the red border with a 30% destructive halo', async () => {
      const { root } = await render(
        '<input arnInput aria-invalid="true" class="aria" /><input arnInput required class="user" />',
      );
      const halo = resolve(root, 'color-mix(in oklab, var(--arn-destructive) 30%, transparent)');
      const red = resolve(root, 'var(--arn-destructive)');
      const user = el(root, '.user');

      await typeDeleteBlur(user);

      for (const selector of ['.aria', '.user']) {
        const input = el(root, selector);

        input.focus();

        const style = getComputedStyle(input);

        expect([selector, input.matches(':focus-visible')]).toEqual([selector, true]);
        expect([selector, style.borderTopColor]).toEqual([selector, red]);
        expect([selector, style.boxShadow.includes(`${halo} 0px 0px 0px 3px`)]).toEqual([
          selector,
          true,
        ]);
      }
    });

    it('hover keeps the red border of an invalid field', async () => {
      const { root } = await render('<input arnInput aria-invalid="true" />');
      const input = el(root);

      await moveOnto(input);

      expect(getComputedStyle(input).borderTopColor).toBe(resolve(root, 'var(--arn-destructive)'));
      await moveOff(input);
    });
  });

  describe('attributes it does not write', () => {
    it('writes no aria-invalid, and keeps the static and the bound one of the consumer', async () => {
      const { host, root } = await render(
        `<input arnInput class="none" required />
         <input arnInput class="static" aria-invalid="true" />
         <input arnInput class="bound" [attr.aria-invalid]="invalid()" />`,
      );

      await typeDeleteBlur(el(root, '.none'));

      expect(el(root, '.none').hasAttribute('aria-invalid')).toBe(false);
      expect(el(root, '.static').getAttribute('aria-invalid')).toBe('true');
      expect(el(root, '.bound').getAttribute('aria-invalid')).toBe('true');

      host.invalid.set(null);
      await settle();

      expect(el(root, '.bound').hasAttribute('aria-invalid')).toBe(false);
    });

    it('a [required] binding reaches the native attribute (no required input swallows it)', async () => {
      const { host, root } = await render('<input arnInput [required]="required()" />');
      const input = el(root);

      expect(input.required).toBe(true);

      host.required.set(false);
      await settle();

      expect(input.required).toBe(false);
    });
  });

  describe('rtl', () => {
    it('keeps logical padding', async () => {
      const { root } = await render('<div dir="rtl"><input arnInput inputSize="lg" /></div>');
      const style = getComputedStyle(el(root));

      expect(px(style.paddingRight)).toBe(1.5 * rem);
      expect(px(style.paddingLeft)).toBe(1.5 * rem);
    });
  });

  describe('a11y', () => {
    const modes = [
      { name: 'light', attributes: 'class="light"' },
      { name: 'dark', attributes: 'class="dark"' },
      { name: 'rtl', attributes: 'class="light" dir="rtl"' },
      { name: 'compact', attributes: 'class="light" data-density="compact"' },
    ];

    for (const mode of modes) {
      it(`has no axe violations in ${mode.name} mode`, async () => {
        const { root } = await render(
          `<div ${mode.attributes} style="background: var(--arn-background); color: var(--arn-foreground); padding: 1rem">
             <label for="a">Name</label><input arnInput id="a" placeholder="Ada Lovelace" />
             <label for="b">Email</label><input arnInput id="b" type="email" required aria-describedby="b-hint" />
             <p id="b-hint">We never share it.</p>
             <label for="c">Password</label><input arnInput id="c" type="password" />
             <input arnInput type="search" aria-label="Search" />
             <label for="d">Disabled</label><input arnInput id="d" disabled />
             <label for="e">Read-only</label><input arnInput id="e" readonly value="Fixed" />
             <label for="f">Invalid</label><input arnInput id="f" aria-invalid="true" aria-describedby="f-error" />
             <p id="f-error">Enter a value.</p>
             <label for="g">Notes</label><textarea arnInput id="g">Some notes</textarea>
           </div>`,
        );

        await expectNoA11yViolations(root);
      });
    }
  });
});

describe('ArnInput on the server', () => {
  it('renders without an error or a warning and keeps the textarea content', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      Host,
      '<input arnInput inputSize="sm" /><textarea arnInput>Kept</textarea>',
    );

    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('input')?.getAttribute('data-size')).toBe('sm');
    expect(root.querySelector('textarea')?.value).toBe('Kept');
    expect(warn).not.toHaveBeenCalled();
    fixture.destroy();
    warn.mockRestore();
  });
});

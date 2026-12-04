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
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnConfigDirective, ArnConfigService, type ArnSize, provideArn } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { server, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { emulateReducedMotion } from '../../testing/browser';
import { dragAcross, moveOff, moveOnto, pressAndHold } from '../../testing/pointer';
import { ArnInputGroup } from './input-group';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-input-group-host',
  imports: [
    ArnInputGroup,
    ArnInput,
    ArnButton,
    ArnConfigDirective,
    FormField,
    FormsModule,
    ReactiveFormsModule,
  ],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-input-group arnConfig><input arnInput [formField]="f.name" /></arn-input-group>' +
    '<button arnButton>B</button>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly size = signal<ArnSize | undefined>(undefined);
  readonly sectionSize = signal<ArnSize | undefined>(undefined);
  readonly invalid = signal<string | null>(null);
  readonly off = signal(false);
  readonly readOnly = signal(false);
  readonly control = new FormControl('', {
    nonNullable: true,
    validators: (control) => Validators.required(control),
  });
  readonly group = new FormGroup({ name: new FormControl('group') });
  readonly model = signal({ name: 'signal' });
  readonly f = form(this.model, (path) => {
    required(path.name);
  });
  readonly text = signal('ngModel');
}

const SIZES: readonly ArnSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];

/** Per size, in rem: the control tokens and the group's own inline padding (decisions 2026-12). */
const REM = {
  height: { xs: 1.5, sm: 2, md: 2.25, lg: 2.5, xl: 3 },
  padding: { xs: 0.5, sm: 0.5, md: 0.75, lg: 0.75, xl: 1 },
  gap: { xs: 0.25, sm: 0.375, md: 0.5, lg: 0.5, xl: 0.5 },
  icon: { xs: 0.75, sm: 1, md: 1, lg: 1, xl: 1.25 },
  font: { xs: 0.75, sm: 0.875, md: 0.875, lg: 0.875, xl: 1 },
} satisfies Record<string, Record<ArnSize, number>>;

const TOKENS = [
  'height',
  'padding-inline',
  'gap',
  'font-size',
  'icon-size',
  'radius',
  'bg',
  'border-color',
  'border-color-hover',
  'border-color-invalid',
  'ring-color',
  'addon-color',
  'spinner-duration',
].map((name) => `--arn-input-group-${name}`);

const ICON =
  '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /></svg>';

describe('ArnInputGroup', () => {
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

  /** The element `selector` finds, checked to be of `type`. */
  function elOf<T extends Element>(root: Element, selector: string, type: new () => T): T {
    const found = root.querySelector(selector);

    if (!(found instanceof type)) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  /** An HTML or SVG element (an icon is an <svg>). */
  function el(root: Element, selector: string): HTMLElement | SVGElement {
    const found = root.querySelector(selector);

    if (!(found instanceof HTMLElement || found instanceof SVGElement)) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  const group = (root: Element, selector = '.arn-input-group'): HTMLElement =>
    elOf(root, selector, HTMLElement);
  const field = (root: Element, selector = '.arn-input'): HTMLInputElement =>
    elOf(root, selector, HTMLInputElement);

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
  const border = (element: Element): string => getComputedStyle(element).borderTopColor;

  /** Where the text of an input starts and ends on the page (its content box, left to right). */
  function textEdges(input: HTMLInputElement): { start: number; end: number } {
    const box = input.getBoundingClientRect();
    const style = getComputedStyle(input);

    return {
      start: px(String(box.left + parseFloat(style.paddingLeft))),
      end: px(String(box.right - parseFloat(style.paddingRight))),
    };
  }

  /** Types a character, deletes it and leaves the field: the user has changed the value. */
  async function typeDeleteBlur(input: HTMLInputElement): Promise<void> {
    await userEvent.click(input);
    await userEvent.keyboard('a');
    await userEvent.keyboard('{Backspace}');
    input.blur();
    await moveOff(input); // the click left the pointer on it: no hover color in the reading
    await settle();
  }

  /** A real click on the group's start padding, away from every child. */
  async function clickPadding(element: HTMLElement): Promise<void> {
    await userEvent.click(element, { position: { x: 2, y: element.clientHeight / 2 } });
  }

  /** The library's <style> elements Angular added to the head, by a rule only each one has. */
  function libraryStyle(marker: string): HTMLStyleElement {
    const found = Array.from(document.head.querySelectorAll('style')).find((style) =>
      style.textContent.includes(marker),
    );

    if (!found) {
      throw new Error(`Expected a <style> with ${marker}`);
    }

    return found;
  }

  beforeEach(() => {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  });

  afterEach(async () => {
    fixture?.destroy();
    fixture = undefined;
    getSelection()?.removeAllRanges();
    vi.restoreAllMocks();
    // Second guard: the spinner test clears it in its own finally block
    await emulateReducedMotion(false);
  });

  describe('selector', () => {
    it('is the arn-input-group element; it writes no role and no aria-*', async () => {
      const { root } = await render(
        `<arn-input-group>${ICON}<input arnInput aria-label="Search" /></arn-input-group>`,
      );
      const element = group(root);

      expect(element.tagName).toBe('ARN-INPUT-GROUP');
      expect(element.getAttribute('data-size')).toBe('md');
      expect(element.hasAttribute('role')).toBe(false);
      expect(element.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);
      expect(Array.from(element.children).map((child) => child.tagName.toLowerCase())).toEqual([
        'svg',
        'input',
      ]);
    });

    it('has size as its only input', () => {
      expect(
        reflectComponentType(ArnInputGroup)?.inputs.map((entry) => entry.templateName),
      ).toEqual(['size']);
    });
  });

  describe('size', () => {
    it('follows the control tokens at every size; the input fills the rest at the group font', async () => {
      const { host, root } = await render(
        `<div style="inline-size: 300px">
           <arn-input-group [size]="size()">${ICON}<input arnInput inputSize="xl" aria-label="Name" /></arn-input-group>
         </div>`,
      );

      for (const size of SIZES) {
        host.size.set(size);
        await settle();

        const element = group(root);
        const style = getComputedStyle(element);
        const input = field(root);
        const icon = el(root, '.icon');

        expect(style.boxSizing).toBe('border-box');
        expect(element.getBoundingClientRect().width).toBe(300);
        expect([size, heightOf(element)]).toEqual([size, REM.height[size] * rem]);
        expect([size, px(style.paddingInlineStart), px(style.paddingInlineEnd)]).toEqual([
          size,
          REM.padding[size] * rem,
          REM.padding[size] * rem,
        ]);
        expect([size, px(style.columnGap)]).toEqual([size, REM.gap[size] * rem]);
        expect([size, px(style.fontSize)]).toEqual([size, REM.font[size] * rem]);
        expect([size, heightOf(icon), icon.getBoundingClientRect().width]).toEqual([
          size,
          REM.icon[size] * rem,
          REM.icon[size] * rem,
        ]);
        // The input's own inputSize="xl" does not size it: the group does
        expect([size, heightOf(input)]).toEqual([size, REM.height[size] * rem - 2]);
        expect([size, px(getComputedStyle(input).fontSize)]).toEqual([size, REM.font[size] * rem]);
        // The text area (the box minus the padding that covers the gap and the group's padding)
        expect(
          px(
            String(
              textEdges(input).end -
                textEdges(input).start +
                icon.getBoundingClientRect().width +
                REM.gap[size] * rem +
                REM.padding[size] * rem * 2 +
                2,
            ),
          ),
        ).toBe(300);
      }
    });

    it('compact scales height and inline padding, not gap, icon or font; xs keeps 24px', async () => {
      const { host, root } = await render(
        `<div data-density="compact">
           <arn-input-group [size]="size()">${ICON}<input arnInput aria-label="Name" /></arn-input-group>
         </div>`,
      );

      for (const size of SIZES) {
        host.size.set(size);
        await settle();

        const style = getComputedStyle(group(root));
        const height = size === 'xs' ? 1.5 * rem : REM.height[size] * rem * 0.875;

        expect([size, heightOf(group(root))]).toEqual([size, px(String(height))]);
        expect([size, px(style.paddingInlineStart)]).toEqual([
          size,
          px(String(REM.padding[size] * rem * 0.875)),
        ]);
        expect([size, px(style.columnGap), px(style.fontSize)]).toEqual([
          size,
          REM.gap[size] * rem,
          REM.font[size] * rem,
        ]);
        expect([size, heightOf(el(root, '.icon'))]).toEqual([size, REM.icon[size] * rem]);
      }
    });

    it('the radius is --arn-radius × 0.8 and follows the base set in a container', async () => {
      const { root } = await render(
        `<arn-input-group class="a"><input arnInput aria-label="A" /></arn-input-group>
         <div style="--arn-radius: 20px">
           <arn-input-group class="b"><input arnInput aria-label="B" /></arn-input-group>
         </div>`,
      );

      expect(px(getComputedStyle(group(root, '.a')).borderTopLeftRadius)).toBe(0.625 * rem * 0.8);
      expect(px(getComputedStyle(group(root, '.b')).borderTopLeftRadius)).toBe(16);
    });

    for (const density of ['comfortable', 'compact'] as const) {
      it(`a 24px icon-only button fits an xs group (${density}): it overflows the 22px inside by 1px each side, centered`, async () => {
        const { root } = await render(
          `<div data-density="${density}">
             <arn-input-group size="xs">
               <input arnInput aria-label="Search" />
               <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear">${ICON}</button>
             </arn-input-group>
           </div>`,
        );
        const box = group(root).getBoundingClientRect();
        const button = el(root, 'button').getBoundingClientRect();

        expect([heightOf(group(root)), group(root).clientHeight]).toEqual([24, 22]);
        expect([button.height, button.width]).toEqual([24, 24]);
        // Centered on the group: the button covers the border, it does not move or grow the group
        expect(px(String(button.top - box.top))).toBe(0);
        expect(px(String(box.bottom - button.bottom))).toBe(0);
      });
    }

    it('at xs a button fill stops inside its own border (rest, hover, press), so the group border shows across it; the ring does not change', async () => {
      const { root } = await render(
        `<arn-input-group size="xs" class="xs">
           <input arnInput aria-label="Search" />
           <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Ghost">${ICON}</button>
           <button arnButton variant="outline" size="xs" iconOnly type="button" aria-label="Outline">${ICON}</button>
           <button arnButton variant="secondary" size="xs" iconOnly type="button" aria-label="Secondary">${ICON}</button>
         </arn-input-group>
         <arn-input-group size="sm" class="sm">
           <input arnInput aria-label="Search" />
           <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Ghost">${ICON}</button>
         </arn-input-group>
         <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Alone" class="alone">${ICON}</button>`,
      );
      const clip = (button: Element): string => getComputedStyle(button).backgroundClip;

      for (const button of Array.from(root.querySelectorAll('.xs button'))) {
        const name = button.getAttribute('aria-label');

        expect([name, 'rest', clip(button)]).toEqual([name, 'rest', 'padding-box']);

        await moveOnto(button);
        expect([name, 'hover', clip(button)]).toEqual([name, 'hover', 'padding-box']);

        const release = await pressAndHold(button);

        try {
          expect(button.matches(':active')).toBe(true);
          expect([name, 'press', clip(button)]).toEqual([name, 'press', 'padding-box']);
        } finally {
          await release();
        }

        await moveOff(button);
      }

      // Only at xs: in a taller group and outside a group the button keeps its own fill
      expect(clip(el(root, '.sm button'))).toBe('border-box');
      expect(clip(el(root, '.alone'))).toBe('border-box');

      // The focus ring of the button is the one outside a group
      const ghost = el(root, '.xs button');
      const alone = el(root, '.alone');

      ghost.focus({ focusVisible: true });
      const ring = getComputedStyle(ghost).boxShadow;

      alone.focus({ focusVisible: true });
      expect(ring).toBe(getComputedStyle(alone).boxShadow);
      expect(ring).toContain('0px 0px 0px 3px');
    });
  });

  describe('size from the config', () => {
    const template = `
      <div arnConfig [size]="sectionSize()">
        <arn-input-group class="in-section" [size]="size()"><input arnInput aria-label="A" /></arn-input-group>
      </div>
      <arn-input-group class="at-root"><input arnInput aria-label="B" /></arn-input-group>`;

    it('follows provideArn, the nearest section wins over it, the input wins over both', async () => {
      const { host, root } = await render(template, [provideArn({ size: 'lg' })]);

      expect(group(root, '.at-root').getAttribute('data-size')).toBe('lg');
      expect(heightOf(group(root, '.at-root'))).toBe(2.5 * rem);

      host.sectionSize.set('sm');
      await settle();

      expect(group(root, '.in-section').getAttribute('data-size')).toBe('sm');

      host.size.set('xl');
      await settle();

      expect(group(root, '.in-section').getAttribute('data-size')).toBe('xl');

      host.size.set(undefined);
      await settle();

      expect(group(root, '.in-section').getAttribute('data-size')).toBe('sm');
    });

    it('follows ArnConfigService at runtime', async () => {
      const { root } = await render(template);

      expect(group(root, '.at-root').getAttribute('data-size')).toBe('md');

      TestBed.inject(ArnConfigService).update({ size: 'xs' });
      await settle();

      expect(group(root, '.at-root').getAttribute('data-size')).toBe('xs');
      expect(heightOf(group(root, '.at-root'))).toBe(1.5 * rem);
    });
  });

  describe('side from the DOM order', () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      it(`what comes before the input is at the start, after it at the end (${dir})`, async () => {
        const { root } = await render(
          `<div dir="${dir}" style="inline-size: 300px">
             <arn-input-group>
               <svg class="start" viewBox="0 0 24 24" aria-hidden="true"></svg>
               <input arnInput aria-label="Name" />
               <span class="end">TRY</span>
             </arn-input-group>
           </div>`,
        );
        const box = group(root).getBoundingClientRect();
        const start = el(root, '.start').getBoundingClientRect();
        const end = el(root, '.end').getBoundingClientRect();
        const text = textEdges(field(root));
        const padding = 0.75 * rem + 1;

        if (dir === 'ltr') {
          expect(px(String(start.left - box.left))).toBe(padding);
          expect(px(String(box.right - end.right))).toBe(padding);
          expect(start.right < text.start && text.end < end.left).toBe(true);
        } else {
          expect(px(String(box.right - start.right))).toBe(padding);
          expect(px(String(end.left - box.left))).toBe(padding);
          expect(start.left > text.end && text.start > end.right).toBe(true);
        }
      });
    }
  });

  describe('the bare input', () => {
    it('has no border, ring, outline, fill or fade of its own, in any state', async () => {
      const { root } = await render(
        `<arn-input-group class="plain"><input arnInput aria-label="A" /></arn-input-group>
         <arn-input-group class="invalid"><input arnInput aria-invalid="true" aria-label="B" /></arn-input-group>
         <arn-input-group class="ro"><input arnInput readonly aria-label="C" /></arn-input-group>
         <arn-input-group class="off"><input arnInput disabled aria-label="D" /></arn-input-group>
         <arn-input-group class="search"><input arnInput type="search" aria-label="E" /></arn-input-group>`,
      );

      field(root, '.plain input').focus();

      for (const selector of ['.plain', '.invalid', '.ro', '.off', '.search']) {
        if (selector === '.invalid') {
          field(root, '.invalid input').focus();
        }

        const style = getComputedStyle(field(root, `${selector} input`));

        expect([
          selector,
          style.borderTopWidth,
          style.borderInlineStartWidth,
          style.boxShadow,
          style.outlineStyle,
          style.backgroundColor,
          style.opacity,
        ]).toEqual([selector, '0px', '0px', 'none', 'none', 'rgba(0, 0, 0, 0)', '1']);
      }
    });

    it('password and search (with their native inner controls) keep the height and layout of text', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px">
           <arn-input-group class="text">${ICON}<input arnInput value="value" aria-label="A" /></arn-input-group>
           <arn-input-group class="password">${ICON}<input arnInput type="password" value="secret" aria-label="B" /></arn-input-group>
           <arn-input-group class="search">${ICON}<input arnInput type="search" value="angular" aria-label="C" /></arn-input-group>
         </div>`,
      );
      const layout = (selector: string): number[] => {
        const box = group(root, selector).getBoundingClientRect();
        const input = field(root, `${selector} input`).getBoundingClientRect();

        return [box.height, input.height, input.left - box.left, box.right - input.right];
      };

      for (const selector of ['.password', '.search']) {
        expect([selector, layout(selector)]).toEqual([selector, layout('.text')]);
      }
    });

    it('wins over input.css in both stylesheet orders', async () => {
      const { root } = await render(
        `<arn-input-group size="sm"><input arnInput inputSize="xl" aria-label="A" /></arn-input-group>`,
      );
      const groupStyle = libraryStyle('arn-input-group-spin');
      const inputStyle = libraryStyle('field-sizing');
      const read = (): string[] => {
        const style = getComputedStyle(field(root));

        return [style.borderTopWidth, style.paddingInlineStart, style.fontSize, style.blockSize];
      };
      // The padding is the group's (sm, 0.5rem), not the input's own for inputSize="xl"
      const expected = [
        '0px',
        `${String(0.5 * rem)}px`,
        `${String(0.875 * rem)}px`,
        `${String(2 * rem - 2)}px`,
      ];

      // The group's stylesheet first, then the input's
      inputStyle.after(groupStyle);
      groupStyle.after(inputStyle);
      expect(groupStyle.compareDocumentPosition(inputStyle)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(read()).toEqual(expected);

      // The input's stylesheet first, then the group's
      inputStyle.after(groupStyle);
      expect(inputStyle.compareDocumentPosition(groupStyle)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(read()).toEqual(expected);
    });

    it('a single class of the consumer on the inner input ties with the reset: the later stylesheet wins', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput class="mine" aria-label="A" /></arn-input-group>`,
      );
      const consumer = document.createElement('style');
      const groupStyle = libraryStyle('arn-input-group-spin');

      consumer.textContent = '.mine { padding-inline: 5px; }';

      try {
        // Before the library (a global stylesheet loads first in an application): it loses
        groupStyle.before(consumer);
        expect(getComputedStyle(field(root)).paddingInlineStart).toBe(`${String(0.75 * rem)}px`);

        // After the library: it wins
        groupStyle.after(consumer);
        expect(getComputedStyle(field(root)).paddingInlineStart).toBe('5px');
      } finally {
        consumer.remove();
      }
    });
  });

  // The box covers the gap next to an addon and the group's padding at its edge, so a fill the
  // browser paints on it (autofill) leaves no stripe; the text is where the flex slot puts it
  describe('the input box', () => {
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;

    function corners(input: HTMLInputElement): string[] {
      const style = getComputedStyle(input);

      return [
        style.borderStartStartRadius,
        style.borderStartEndRadius,
        style.borderEndStartRadius,
        style.borderEndEndRadius,
      ];
    }

    it('reaches the addons and the inner edge of the group; the text keeps its place (every size, density and direction)', async () => {
      const cells: string[] = [];

      for (const size of SIZES) {
        for (const density of ['comfortable', 'compact']) {
          for (const dir of ['ltr', 'rtl']) {
            cells.push(
              `<div class="cell" data-key="${size}/${density}/${dir}" dir="${dir}" data-density="${density}" style="inline-size: 300px">
                 <arn-input-group size="${size}" class="middle">${ICON}<input arnInput aria-label="A" value="text" /><span class="addon">TRY</span></arn-input-group>
                 <arn-input-group size="${size}" class="alone"><input arnInput aria-label="B" value="text" /></arn-input-group>
               </div>`,
            );
          }
        }
      }

      const { root } = await render(cells.join(''));
      const wrong: string[] = [];
      const check = (key: string, what: string, actual: number, expected: number): void => {
        if (!near(actual, expected)) {
          wrong.push(`${key} ${what}: ${String(actual)} ≠ ${String(expected)}`);
        }
      };

      for (const cell of Array.from(root.querySelectorAll<HTMLElement>('.cell'))) {
        const key = cell.dataset['key'] ?? '';
        const ltr = cell.dir === 'ltr';

        // Between an icon and an addon: the box touches both, the text is one gap away
        const middle = group(cell, '.middle');
        const gap = parseFloat(getComputedStyle(middle).columnGap);
        const input = field(cell, '.middle input');
        const box = input.getBoundingClientRect();
        const text = textEdges(input);
        const icon = el(cell, '.icon').getBoundingClientRect();
        const addon = el(cell, '.addon').getBoundingClientRect();
        const [left, right] = ltr ? [icon.right, addon.left] : [addon.right, icon.left];

        check(key, 'box left', box.left, left);
        check(key, 'box right', box.right, right);
        check(key, 'text start', text.start, left + gap);
        check(key, 'text end', text.end, right - gap);
        expect([key, corners(input)]).toEqual([key, ['0px', '0px', '0px', '0px']]);

        // Alone: the box fills the inside of the border, the text is the group's padding away
        const alone = group(cell, '.alone');
        const style = getComputedStyle(alone);
        const outer = alone.getBoundingClientRect();
        const edge = alone.clientLeft;
        const padding = parseFloat(style.paddingInlineStart);
        const only = field(cell, '.alone input');
        const inside = only.getBoundingClientRect();
        const inner = `${String(parseFloat(style.borderTopLeftRadius) - edge)}px`;

        check(key, 'alone left', inside.left, outer.left + edge);
        check(key, 'alone right', inside.right, outer.right - edge);
        check(key, 'alone top', inside.top, outer.top + alone.clientTop);
        check(key, 'alone bottom', inside.bottom, outer.bottom - alone.clientTop);
        check(key, 'alone text start', textEdges(only).start, outer.left + edge + padding);
        check(key, 'alone text end', textEdges(only).end, outer.right - edge - padding);
        expect([key, corners(only)]).toEqual([key, [inner, inner, inner, inner]]);
      }

      expect(wrong).toEqual([]);
    });

    for (const dir of ['ltr', 'rtl'] as const) {
      it(`rounds only the corners at the group's edge, with the inner radius (${dir})`, async () => {
        const { root } = await render(
          `<div dir="${dir}">
             <arn-input-group class="first"><input arnInput aria-label="A" /><span>TRY</span></arn-input-group>
             <arn-input-group class="last">${ICON}<input arnInput aria-label="B" /></arn-input-group>
           </div>`,
        );
        // --arn-radius × 0.8 (10px × 0.8 = 8px at the default) less the 1px border
        const inner = `${String(parseFloat(getComputedStyle(group(root, '.first')).borderTopLeftRadius) - 1)}px`;

        // [start-start, start-end, end-start, end-end]
        expect(corners(field(root, '.first input'))).toEqual([inner, '0px', inner, '0px']);
        expect(corners(field(root, '.last input'))).toEqual(['0px', inner, '0px', inner]);

        // In RTL the start corners are on the right
        const physical = getComputedStyle(field(root, '.first input'));

        expect([physical.borderTopLeftRadius, physical.borderTopRightRadius]).toEqual(
          dir === 'ltr' ? [inner, '0px'] : ['0px', inner],
        );
      });
    }

    it('a sibling hidden with display: none does not move the text', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px">
           <arn-input-group class="shown">${ICON}<input arnInput aria-label="A" value="text" /></arn-input-group>
           <arn-input-group class="hidden">${ICON}<input arnInput aria-label="B" value="text" /><button arnButton style="display: none" type="button">Clear</button></arn-input-group>
           <arn-input-group class="hidden-first"><span style="display: none">x</span><input arnInput aria-label="C" value="text" /></arn-input-group>
           <arn-input-group class="plain"><input arnInput aria-label="D" value="text" /></arn-input-group>
         </div>`,
      );
      const hidden = field(root, '.hidden input');

      expect(textEdges(hidden)).toEqual(textEdges(field(root, '.shown input')));
      expect(textEdges(field(root, '.hidden-first input'))).toEqual(
        textEdges(field(root, '.plain input')),
      );
      // The box reaches over one gap there, not the whole padding: it stays inside the group
      expect(hidden.getBoundingClientRect().right).toBeLessThan(
        group(root, '.hidden').getBoundingClientRect().right - 1,
      );
    });

    it('follows the gap, padding and radius tokens set on a container', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px; --arn-input-group-gap: 10px; --arn-input-group-padding-inline: 20px; --arn-input-group-radius: 6px">
           <arn-input-group class="middle">${ICON}<input arnInput aria-label="A" /><span class="addon">TRY</span></arn-input-group>
           <arn-input-group class="alone"><input arnInput aria-label="B" /></arn-input-group>
         </div>`,
      );
      const middle = field(root, '.middle input');
      const icon = el(root, '.icon').getBoundingClientRect();
      const alone = group(root, '.alone').getBoundingClientRect();
      const only = field(root, '.alone input');

      expect(px(String(middle.getBoundingClientRect().left))).toBe(px(String(icon.right)));
      expect(textEdges(middle).start).toBe(px(String(icon.right + 10)));
      expect(px(String(only.getBoundingClientRect().left))).toBe(px(String(alone.left + 1)));
      expect(textEdges(only).start).toBe(px(String(alone.left + 1 + 20)));
      expect(corners(only)).toEqual(['5px', '5px', '5px', '5px']);
    });
  });

  // An action button at the group's edge: the gap on both sides of it
  describe('an action button at the edge', () => {
    const button = (label: string, style = ''): string =>
      `<button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="${label}" ${style}>${ICON}</button>`;

    /** The space before and after `element` in the reading direction, from its neighbours (or the inner edge). */
    function spaces(
      groupElement: HTMLElement,
      element: Element,
      before: Element | null,
      after: Element | null,
    ): number[] {
      const ltr = getComputedStyle(groupElement).direction === 'ltr';
      const outer = groupElement.getBoundingClientRect();
      const edge = groupElement.clientLeft;
      const box = element.getBoundingClientRect();
      const left = (other: Element | null): number =>
        other ? other.getBoundingClientRect().right : outer.left + edge;
      const right = (other: Element | null): number =>
        other ? other.getBoundingClientRect().left : outer.right - edge;
      const [leftSpace, rightSpace] = ltr
        ? [box.left - left(before), right(after) - box.right]
        : [box.left - left(after), right(before) - box.right];

      return (ltr ? [leftSpace, rightSpace] : [rightSpace, leftSpace]).map((n) => px(String(n)));
    }

    it('has the gap on both sides at the end and at the start (every size, density and direction)', async () => {
      const cells: string[] = [];

      for (const size of SIZES) {
        for (const density of ['comfortable', 'compact']) {
          for (const dir of ['ltr', 'rtl']) {
            cells.push(
              `<div class="cell" data-key="${size}/${density}/${dir}" dir="${dir}" data-density="${density}" style="inline-size: 300px">
                 <arn-input-group size="${size}" class="end">${ICON}<input arnInput aria-label="A" value="text" />${button('Clear')}</arn-input-group>
                 <arn-input-group size="${size}" class="start">${button('Menu')}<input arnInput aria-label="B" value="text" /><span class="addon">TRY</span></arn-input-group>
               </div>`,
            );
          }
        }
      }

      const { root } = await render(cells.join(''));

      for (const cell of Array.from(root.querySelectorAll<HTMLElement>('.cell'))) {
        const key = cell.dataset['key'] ?? '';
        const end = group(cell, '.end');
        const start = group(cell, '.start');
        const gap = px(getComputedStyle(end).columnGap);

        expect([key, 'end', spaces(end, el(end, 'button'), field(end), null)]).toEqual([
          key,
          'end',
          [gap, gap],
        ]);
        expect([key, 'start', spaces(start, el(start, 'button'), null, field(start))]).toEqual([
          key,
          'start',
          [gap, gap],
        ]);
        // The input next to the button does not cover the space between them; its text ends there
        expect([key, getComputedStyle(field(end)).paddingInlineEnd]).toEqual([key, '0px']);
        expect([key, getComputedStyle(field(start)).paddingInlineStart]).toEqual([key, '0px']);
        // The button keeps its 24px
        expect([
          key,
          heightOf(el(end, 'button')),
          el(end, 'button').getBoundingClientRect().width,
        ]).toEqual([key, 24, 24]);
      }
    });

    it('follows the gap and padding tokens set on a container', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px; --arn-input-group-gap: 10px; --arn-input-group-padding-inline: 20px">
           <arn-input-group>${ICON}<input arnInput aria-label="A" />${button('Clear')}</arn-input-group>
         </div>`,
      );

      expect(spaces(group(root), el(root, 'button'), field(root), null)).toEqual([10, 10]);
    });

    it('a button not at the edge, and the first of two buttons, keep the input covering the gap; the last of two gets the gap on both sides', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px">
           <arn-input-group class="middle"><input arnInput aria-label="A" />${button('Clear')}<span class="addon">TRY</span></arn-input-group>
           <arn-input-group class="two"><input arnInput aria-label="B" />${button('Clear')}${button('Show')}</arn-input-group>
         </div>`,
      );
      const middle = group(root, '.middle');
      const gap = px(getComputedStyle(middle).columnGap);
      const padding = px(getComputedStyle(middle).paddingInlineEnd);
      const first = el(root, '.two button:first-of-type');
      const second = el(root, '.two button:last-of-type');

      // Not at the edge: no margin; the input's box reaches the button, the addon is a gap after it
      expect(spaces(middle, el(middle, 'button'), field(middle), el(middle, '.addon'))).toEqual([
        0,
        gap,
      ]);
      expect(getComputedStyle(el(middle, 'button')).marginInlineEnd).toBe('0px');
      expect(px(getComputedStyle(field(middle)).paddingInlineEnd)).toBe(gap);

      // Two buttons: the input reaches the first; the last has the gap on both sides
      expect(spaces(group(root, '.two'), first, field(root, '.two input'), second)).toEqual([
        0,
        gap,
      ]);
      expect(spaces(group(root, '.two'), second, first, null)).toEqual([gap, gap]);
      expect(padding).toBeGreaterThan(gap);
    });

    it('a button hidden with display: none at the end does not move the text or overflow', async () => {
      const { root } = await render(
        `<div style="inline-size: 300px">
           <arn-input-group class="plain">${ICON}<input arnInput aria-label="A" value="text" /></arn-input-group>
           <arn-input-group class="hidden">${ICON}<input arnInput aria-label="B" value="text" />${button('Clear', 'style="display: none"')}</arn-input-group>
           <arn-input-group class="shown">${ICON}<input arnInput aria-label="C" value="text" />${button('Show')}</arn-input-group>
           <arn-input-group class="shown-hidden">${ICON}<input arnInput aria-label="D" value="text" />${button('Show')}${button('Clear', 'style="display: none"')}</arn-input-group>
         </div>`,
      );

      // The hidden button is :last-child: the input stops at the padding, its text does not move
      expect(textEdges(field(root, '.hidden input'))).toEqual(
        textEdges(field(root, '.plain input')),
      );

      // A shown button before a hidden last one is not at the edge: the group's padding after it,
      // not the gap (the documented limit: remove a button with @if, do not hide it)
      const shownHidden = group(root, '.shown-hidden');
      const style = getComputedStyle(shownHidden);

      expect(spaces(shownHidden, el(shownHidden, 'button'), field(shownHidden), null)).toEqual([
        0,
        px(style.paddingInlineEnd),
      ]);

      for (const selector of ['.hidden', '.shown', '.shown-hidden']) {
        const element = group(root, selector);

        expect([selector, element.scrollWidth <= element.clientWidth]).toEqual([selector, true]);
      }
    });
  });

  describe('width', () => {
    it('fills a block container', async () => {
      const { root } = await render(
        `<div class="box" style="inline-size: 300px">
           <arn-input-group><input arnInput aria-label="Email" /></arn-input-group>
         </div>`,
      );

      expect(px(String(group(root).getBoundingClientRect().width))).toBe(
        px(String(el(root, '.box').getBoundingClientRect().width)),
      );
    });

    // 160px: narrower than the group's content (it shrinks); 480px: wider (it grows)
    for (const width of [160, 480]) {
      it(`fills a ${String(width)}px flex row up to the button next to it, without overflow`, async () => {
        const { root } = await render(
          `<div class="row" style="display: flex; gap: 4px; inline-size: ${String(width)}px">
             <arn-input-group>${ICON}<input arnInput aria-label="Email" value="a-long-value@example.com" /></arn-input-group>
             <button arnButton type="button">Subscribe</button>
           </div>`,
        );
        const row = el(root, '.row');
        const box = group(root).getBoundingClientRect();
        const button = el(root, 'button').getBoundingClientRect();

        expect(getComputedStyle(group(root)).minInlineSize).toBe('0px');
        expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
        expect(px(String(box.left))).toBe(px(String(row.getBoundingClientRect().left)));
        // The group's end plus the row gap is the button's start (true of any flex row)
        expect(box.right + 4).toBeCloseTo(button.left, 2);
        // The group takes the rest of the row (inline-size: 100%): the button ends at its end.
        // Without it the group keeps its content width (about 200px) and the 480px row has room left
        expect(button.right).toBeCloseTo(row.getBoundingClientRect().right, 2);
      });
    }
  });

  describe('focus', () => {
    const template = `
      <button type="button" class="before">Before</button>
      <arn-input-group>
        ${ICON}
        <input arnInput aria-label="Password" type="password" />
        <span class="addon">TRY</span>
        <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Show">${ICON}</button>
      </arn-input-group>`;

    function expectRing(root: HTMLElement, on: boolean): void {
      const style = getComputedStyle(group(root));
      const halo = resolve(root, 'color-mix(in oklab, var(--arn-ring) 50%, transparent)');

      if (on) {
        expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-ring)'));
        expect(style.boxShadow).toContain(`${halo} 0px 0px 0px 3px`);
        // Shown in forced-colors mode, where box-shadow is not painted
        expect([style.outlineStyle, style.outlineColor, style.outlineWidth]).toEqual([
          'solid',
          'rgba(0, 0, 0, 0)',
          '3px',
        ]);
      } else {
        expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
        expect(style.boxShadow).toBe('none');
      }
    }

    it('the group shows the ring when the input gets focus with Tab; a button in it draws its own', async () => {
      const { root } = await render(template);

      el(root, '.before').focus();
      await userEvent.tab();

      expect(document.activeElement).toBe(field(root));
      expectRing(root, true);

      await userEvent.tab();

      const button = el(root, 'button[arnButton]');

      expect(document.activeElement).toBe(button);
      expect(button.matches(':focus-visible')).toBe(true);
      expectRing(root, false);
      expect(getComputedStyle(button).boxShadow).toContain('0px 0px 0px 3px');
    });

    it('the group shows the ring on a mouse click on the input and on focus()', async () => {
      const { root } = await render(template);

      await userEvent.click(field(root));
      expect(field(root).matches(':focus-visible')).toBe(true);
      expectRing(root, true);

      field(root).blur();
      await moveOff(group(root)); // the click left the pointer on it: no hover color in the reading
      expectRing(root, false);

      field(root).focus();
      expectRing(root, true);
    });

    for (const target of ['padding', 'icon', 'addon'] as const) {
      it(`a click on the ${target} focuses the input and shows the ring`, async () => {
        const { root } = await render(template);

        if (target === 'padding') {
          await clickPadding(group(root));
        } else {
          await userEvent.click(el(root, target === 'icon' ? '.icon' : '.addon'));
        }

        expect(document.activeElement).toBe(field(root));
        expectRing(root, true);
      });
    }

    it('a click on a button, a link, a label or a [tabindex] element does not move focus to the input', async () => {
      const { root } = await render(
        `<arn-input-group>
           <input arnInput aria-label="Name" />
           <button type="button" class="b">B</button>
           <a href="#x" class="a">A</a>
           <label class="l">L</label>
           <span tabindex="-1" class="t">T</span>
         </arn-input-group>`,
      );
      const preventLink = (event: Event): void => {
        event.preventDefault();
      };

      el(root, '.a').addEventListener('click', preventLink);

      for (const selector of ['.b', '.a', '.l', '.t']) {
        await userEvent.click(el(root, selector));
        expect([selector, document.activeElement === field(root)]).toEqual([selector, false]);
      }
    });

    it('a click does nothing on a disabled input', async () => {
      const { root } = await render(
        `<arn-input-group>${ICON}<input arnInput disabled aria-label="Name" /></arn-input-group>`,
      );

      el(root, '.icon').dispatchEvent(new MouseEvent('click', { bubbles: true }));

      expect(document.activeElement === field(root)).toBe(false);
    });

    // Chromium and Firefox put the caret at 0 on focus(); WebKit selects the whole value
    it('a click on an end addon puts the caret at the end of the value; a start icon leaves it where the browser puts it', async () => {
      const { root } = await render(
        `<arn-input-group class="end"><input arnInput aria-label="Price" value="1250" /><span class="addon">TRY</span></arn-input-group>
         <arn-input-group class="start">${ICON}<input arnInput aria-label="Total" value="1250" /></arn-input-group>`,
      );
      const range = (input: HTMLInputElement): (number | null)[] => [
        input.selectionStart,
        input.selectionEnd,
      ];
      const webkit = server.browser === 'webkit';

      await userEvent.click(el(root, '.end .addon'));
      expect(document.activeElement).toBe(field(root, '.end input'));
      expect(range(field(root, '.end input'))).toEqual(webkit ? [0, 4] : [4, 4]);

      await userEvent.click(el(root, '.start .icon'));
      expect(document.activeElement).toBe(field(root, '.start input'));
      expect(range(field(root, '.start input'))).toEqual(webkit ? [0, 4] : [0, 0]);
    });

    for (const dir of ['ltr', 'rtl'] as const) {
      it(`a click on the group's own padding or gap after the input puts the caret at the end; before it, not (${dir})`, async () => {
        const end = `<button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear">${ICON}</button>`;
        // An input with dir="ltr" in an RTL page: the side still comes from the group
        const inputDir = dir === 'rtl' ? 'dir="ltr"' : '';
        const cases = [
          {
            name: 'gap before an end button',
            after: true,
            html: `${ICON}<input arnInput aria-label="A" value="1250" />${end}`,
          },
          {
            name: 'gap after an end button',
            after: true,
            html: `${ICON}<input arnInput aria-label="A" value="1250" />${end}`,
          },
          {
            name: 'padding after an end addon',
            after: true,
            html: `<input arnInput aria-label="A" value="1250" ${inputDir} /><span>TRY</span>`,
          },
          {
            name: 'padding before a start icon',
            after: false,
            html: `${ICON}<input arnInput aria-label="A" value="1250" ${inputDir} />${end}`,
          },
          {
            name: 'gap after a start button',
            after: false,
            html: `${end}<input arnInput aria-label="A" value="1250" /><span>TRY</span>`,
          },
        ];
        const { root } = await render(
          `<div dir="${dir}" style="inline-size: 300px">${cases
            .map(
              (entry, index) =>
                `<arn-input-group class="c${String(index)}">${entry.html}</arn-input-group>`,
            )
            .join('')}</div>`,
        );
        const webkit = server.browser === 'webkit';

        for (const [index, entry] of cases.entries()) {
          const element = group(root, `.c${String(index)}`);
          const input = field(element);
          const outer = element.getBoundingClientRect();
          const style = getComputedStyle(element);
          const gap = parseFloat(style.columnGap);
          const padding = parseFloat(style.paddingInlineStart);
          const ltr = dir === 'ltr';
          const buttonBox = element.querySelector('button')?.getBoundingClientRect();
          const inner = { left: outer.left + 1, right: outer.right - 1 };
          // Page x of the press, then the side mirrored for RTL
          const x = ((): number => {
            switch (entry.name) {
              case 'gap before an end button':
                return ltr ? (buttonBox?.left ?? 0) - gap / 2 : (buttonBox?.right ?? 0) + gap / 2;
              case 'gap after an end button':
                return ltr ? inner.right - gap / 2 : inner.left + gap / 2;
              case 'padding after an end addon':
                return ltr ? inner.right - padding / 2 : inner.left + padding / 2;
              case 'padding before a start icon':
                return ltr ? inner.left + padding / 2 : inner.right - padding / 2;
              default:
                return ltr ? (buttonBox?.right ?? 0) + gap / 2 : (buttonBox?.left ?? 0) - gap / 2;
            }
          })();
          const y = outer.top + outer.height / 2;

          // The press lands on the group itself, not on a child
          expect([entry.name, document.elementFromPoint(x, y) === element]).toEqual([
            entry.name,
            true,
          ]);

          await userEvent.click(element, { position: { x: x - outer.left, y: y - outer.top } });

          const expected = webkit ? [0, 4] : entry.after ? [4, 4] : [0, 0];

          expect([
            entry.name,
            document.activeElement === input,
            input.selectionStart,
            input.selectionEnd,
          ]).toEqual([entry.name, true, ...expected]);
        }
      });
    }

    it('a click on an end addon of an email input (no selection API) focuses it without an error', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput type="email" aria-label="Email" value="ada@example.com" /><span class="addon">work</span></arn-input-group>`,
      );
      const input = field(root);
      const errors: unknown[] = [];
      const onError = (event: ErrorEvent): void => {
        errors.push(event.error);
      };

      window.addEventListener('error', onError);

      try {
        await userEvent.click(el(root, '.addon'));
      } finally {
        window.removeEventListener('error', onError);
      }

      expect(errors).toEqual([]);
      expect(document.activeElement).toBe(input);
      expect(input.selectionStart).toBeNull();
    });

    it('with the input focused, a press on the padding, an icon or an addon does not blur it or touch the control', async () => {
      const { host, root } = await render(
        `<arn-input-group>
           ${ICON}
           <input arnInput aria-label="Name" required [formControl]="control" />
           <span class="addon">TRY</span>
         </arn-input-group>`,
      );
      const input = field(root);
      let blurs = 0;

      input.addEventListener('blur', () => {
        blurs++;
      });
      input.focus();

      await clickPadding(group(root));
      await userEvent.click(el(root, '.icon'));
      await userEvent.click(el(root, '.addon'));
      await settle();

      expect(blurs).toBe(0);
      expect(document.activeElement).toBe(input);
      expect(host.control.touched).toBe(false);
      expect(input.matches(':user-invalid')).toBe(false);
      expectRing(root, true);
    });

    it('without focus, a press on an addon is left alone: its text can be selected', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput aria-label="Name" /><span class="addon">TRY</span></arn-input-group>`,
      );
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });

      el(root, '.addon').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });

    it('with the input focused, a press on an addon is cancelled', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput aria-label="Name" /><span class="addon">TRY</span></arn-input-group>`,
      );
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0 });

      field(root).focus();
      el(root, '.addon').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('without focus, a real mouse drag selects the addon text and does not focus the input', async ({
      skip,
    }) => {
      // Measured with two workers: a mouse event in another worker's page between the press and the
      // move makes Firefox drop the drag selection, and the other workers' input (userEvent) cannot
      // be queued with ours
      skip(
        server.browser === 'firefox',
        "another worker page's mouse event drops the drag selection in Firefox; the other workers' input cannot be queued",
      );

      const { root } = await render(
        `<arn-input-group><input arnInput aria-label="Amount" /><span class="addon">per month</span></arn-input-group>`,
      );
      const addon = el(root, '.addon');

      // The press is left alone, the drag selects, the click after it keeps the selection
      await dragAcross(addon);
      expect([getSelection()?.toString(), document.activeElement === field(root)]).toEqual([
        'per month',
        false,
      ]);

      await moveOff(addon);
    });

    it('with focus, a real mouse drag over the addon keeps focus and selects nothing', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput aria-label="Amount" /><span class="addon">per month</span></arn-input-group>`,
      );
      const input = field(root);
      const addon = el(root, '.addon');

      // The press is cancelled to keep focus, so nothing is selected (the documented cost). Weak
      // evidence in Firefox: a drag selection dropped by another worker's input also selects nothing,
      // so this passes there even if the press was not cancelled; the synthetic test above covers it
      input.focus();
      await dragAcross(addon);
      expect([getSelection()?.toString(), document.activeElement === input]).toEqual(['', true]);

      await moveOff(addon);
    });

    it('a selection inside the group keeps the click from focusing the input; one outside does not', async () => {
      const { root } = await render(
        `<p class="outside">Outside text</p>
         <arn-input-group>${ICON}<input arnInput aria-label="Amount" /><span class="addon">TRY</span></arn-input-group>`,
      );
      const selection = getSelection();

      if (!selection) {
        throw new Error('Expected a selection');
      }

      // Selected text elsewhere on the page: the click on the icon still focuses the input
      selection.selectAllChildren(el(root, '.outside'));
      el(root, '.icon').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(document.activeElement).toBe(field(root));

      field(root).blur();

      // The addon's text selected: the click that ends the selection keeps it
      selection.selectAllChildren(el(root, '.addon'));
      el(root, '.addon').dispatchEvent(new MouseEvent('click', { bubbles: true }));
      expect(document.activeElement === field(root)).toBe(false);
      expect(selection.toString()).toBe('TRY');
    });
  });

  describe('look and states', () => {
    it('a 1px --arn-input border, no fill, the addon and the icon in --arn-muted-foreground', async () => {
      const { root } = await render(
        `<arn-input-group>${ICON}<input arnInput aria-label="Amount" /><span class="addon">TRY</span></arn-input-group>`,
      );
      await moveOff(group(root)); // an earlier test may have left the pointer here

      const style = getComputedStyle(group(root));
      const muted = resolve(root, 'var(--arn-muted-foreground)');

      expect([style.borderTopWidth, style.borderTopColor]).toEqual([
        '1px',
        resolve(root, 'var(--arn-input)'),
      ]);
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(getComputedStyle(el(root, '.addon')).color).toBe(muted);
      expect(getComputedStyle(el(root, '.icon')).color).toBe(muted);
      // The input text keeps its own color
      expect(getComputedStyle(field(root)).color).toBe(resolve(root, 'var(--arn-foreground)'));
    });

    it('hover darkens the border, not while the input is disabled or read-only', async () => {
      const { root } = await render(
        `<arn-input-group class="on"><input arnInput aria-label="A" /></arn-input-group>
         <arn-input-group class="off"><input arnInput disabled aria-label="B" /></arn-input-group>
         <arn-input-group class="ro"><input arnInput readonly aria-label="C" /></arn-input-group>`,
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
        const element = group(root, selector);

        await moveOnto(element);
        expect([selector, element.matches(':hover')]).toEqual([selector, true]);
        expect([selector, border(element)]).toEqual([selector, expected]);
        await moveOff(element);
      }
    });

    it('read-only: the --arn-muted fill and the addon in --arn-foreground; the input stays bare', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput readonly value="1250" aria-label="Amount" /><span class="addon">TRY</span></arn-input-group>`,
      );

      expect(getComputedStyle(group(root)).backgroundColor).toBe(resolve(root, 'var(--arn-muted)'));
      expect(getComputedStyle(el(root, '.addon')).color).toBe(
        resolve(root, 'var(--arn-foreground)'),
      );
      expect(getComputedStyle(field(root)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('disabled: the group is half opaque, the input and a disabled button in it are not faded again', async () => {
      const { root } = await render(
        `<arn-input-group class="off">
           <input arnInput disabled aria-label="A" />
           <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear" disabled>${ICON}</button>
         </arn-input-group>
         <fieldset disabled>
           <legend>Locked</legend>
           <arn-input-group class="in-fieldset">
             <input arnInput aria-label="B" />
             <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear">${ICON}</button>
           </arn-input-group>
         </fieldset>
         <arn-input-group class="on">
           <input arnInput aria-label="C" />
           <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear" disabled>${ICON}</button>
         </arn-input-group>`,
      );

      for (const selector of ['.off', '.in-fieldset']) {
        const style = getComputedStyle(group(root, selector));

        expect([selector, style.opacity, style.cursor]).toEqual([selector, '0.5', 'not-allowed']);
        expect([selector, getComputedStyle(field(root, `${selector} input`)).opacity]).toEqual([
          selector,
          '1',
        ]);
        expect([selector, getComputedStyle(el(root, `${selector} button`)).opacity]).toEqual([
          selector,
          '1',
        ]);
      }

      // Only the button is disabled: it fades as a button does, the group does not
      expect(getComputedStyle(group(root, '.on')).opacity).toBe('1');
      expect(getComputedStyle(el(root, '.on button')).opacity).toBe('0.5');
    });

    it('the text cursor on the group, not on an enabled button or a link in it', async () => {
      const { root } = await render(
        `<arn-input-group>
           <input arnInput aria-label="A" />
           <span class="addon">TRY</span>
           <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Clear" class="arn">${ICON}</button>
           <button type="button" class="plain">Go</button>
           <a href="#x" class="link">Help</a>
         </arn-input-group>`,
      );

      expect(getComputedStyle(group(root)).cursor).toBe('text');
      expect(getComputedStyle(el(root, '.addon')).cursor).toBe('text');
      // The UA stylesheet gives buttons and links their own cursor, so none inherits the text one:
      // buttons default in all three engines; a link pointer in Chromium and Firefox, auto in
      // WebKit (Playwright). Which cursor WebKit then shows over the link is not measured.
      expect(
        ['.arn', '.plain', '.link'].map((selector) => [
          selector,
          getComputedStyle(el(root, selector)).cursor,
        ]),
      ).toEqual([
        ['.arn', 'default'],
        ['.plain', 'default'],
        ['.link', server.browser === 'webkit' ? 'auto' : 'pointer'],
      ]);
    });

    it('follows aria-invalid, disabled and readonly when they change', async () => {
      const { host, root } = await render(
        `<arn-input-group>
           <input arnInput aria-label="A" [attr.aria-invalid]="invalid()" [disabled]="off()" [readOnly]="readOnly()" />
         </arn-input-group>`,
      );
      const element = group(root);
      const red = resolve(root, 'var(--arn-destructive)');
      const resting = resolve(root, 'var(--arn-input)');

      expect(border(element)).toBe(resting);

      host.invalid.set('true');
      await settle();
      expect(border(element)).toBe(red);

      host.invalid.set(null);
      host.off.set(true);
      await settle();
      expect([border(element), getComputedStyle(element).opacity]).toEqual([resting, '0.5']);

      host.off.set(false);
      host.readOnly.set(true);
      await settle();
      expect(getComputedStyle(element).backgroundColor).toBe(resolve(root, 'var(--arn-muted)'));

      host.readOnly.set(false);
      await settle();
      expect(getComputedStyle(element).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('follows a fieldset that becomes disabled', async () => {
      const { root } = await render(
        `<fieldset><legend>L</legend><arn-input-group><input arnInput aria-label="A" /></arn-input-group></fieldset>`,
      );
      const fieldset = elOf(root, 'fieldset', HTMLFieldSetElement);

      expect(getComputedStyle(group(root)).opacity).toBe('1');

      fieldset.disabled = true;
      expect(getComputedStyle(group(root)).opacity).toBe('0.5');

      fieldset.disabled = false;
      expect(getComputedStyle(group(root)).opacity).toBe('1');
    });
  });

  describe('error look: [aria-invalid=true], :user-invalid:not([aria-invalid=false])', () => {
    it('aria-invalid="true" on the input gives the group the destructive border', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput aria-invalid="true" aria-label="A" /></arn-input-group>`,
      );

      expect(border(group(root))).toBe(resolve(root, 'var(--arn-destructive)'));
    });

    it('a required input the user has emptied (:user-invalid) gives the destructive border; typing again clears it', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput required aria-label="A" /></arn-input-group>`,
      );
      const input = field(root);

      await typeDeleteBlur(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-destructive)'));

      await userEvent.click(input);
      await userEvent.keyboard('b');
      input.blur();
      await moveOff(input);

      expect(input.matches(':user-invalid')).toBe(false);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('a form reset clears :user-invalid and the error look', async () => {
      const { root } = await render(
        `<form><arn-input-group><input arnInput required aria-label="A" /></arn-input-group></form>`,
      );
      const input = field(root);

      await typeDeleteBlur(input);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-destructive)'));

      elOf(root, 'form', HTMLFormElement).reset();

      expect(input.matches(':user-invalid')).toBe(false);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('a value the code empties shows the error look only after the user has edited the field', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput required aria-label="A" /></arn-input-group>`,
      );
      const input = field(root);
      const red = resolve(root, 'var(--arn-destructive)');
      const resting = resolve(root, 'var(--arn-input)');

      // No user edit yet: invalid, but not :user-invalid
      input.value = 'x';
      input.value = '';
      expect([input.matches(':invalid'), input.matches(':user-invalid')]).toEqual([true, false]);
      expect(border(group(root))).toBe(resting);

      // The user types and leaves the field, then the code empties it (no input event)
      await userEvent.click(input);
      await userEvent.keyboard('a');
      input.blur();
      await moveOff(input);
      expect(border(group(root))).toBe(resting);

      input.value = '';
      expect(input.matches(':user-invalid')).toBe(true);
      expect(border(group(root))).toBe(red);
    });

    it('aria-invalid="false" keeps the normal border on a :user-invalid input', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput required aria-invalid="false" aria-label="A" /></arn-input-group>`,
      );
      const input = field(root);

      await typeDeleteBlur(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('focus and blur alone do not show the error (no :user-invalid yet)', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput required aria-label="A" /></arn-input-group>`,
      );
      const input = field(root);

      input.focus();
      input.blur();
      await settle();

      expect(input.matches(':user-invalid')).toBe(false);
      expect(border(group(root))).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('a focused invalid input: red border on the group with a 30% destructive halo', async () => {
      const { root } = await render(
        `<arn-input-group class="aria"><input arnInput aria-invalid="true" aria-label="A" /></arn-input-group>
         <arn-input-group class="user"><input arnInput required aria-label="B" /></arn-input-group>`,
      );
      const halo = resolve(root, 'color-mix(in oklab, var(--arn-destructive) 30%, transparent)');
      const red = resolve(root, 'var(--arn-destructive)');

      await typeDeleteBlur(field(root, '.user input'));

      for (const selector of ['.aria', '.user']) {
        field(root, `${selector} input`).focus();

        const style = getComputedStyle(group(root, selector));

        expect([selector, style.borderTopColor]).toEqual([selector, red]);
        expect([selector, style.boxShadow.includes(`${halo} 0px 0px 0px 3px`)]).toEqual([
          selector,
          true,
        ]);
      }
    });

    it('hover keeps the red border of an invalid group', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput aria-invalid="true" aria-label="A" /></arn-input-group>`,
      );

      await moveOnto(group(root));

      expect(border(group(root))).toBe(resolve(root, 'var(--arn-destructive)'));
      await moveOff(group(root));
    });
  });

  /*
   * A required field the user has edited, then emptied by code: the browser keeps :user-invalid
   * (only a <form> reset clears it), whatever the form library says (reset() leaves the control
   * pristine and untouched). Measured as it is; the library does not change it. aria-invalid="false"
   * bound on the input turns the look off. Grouped and bare, the input's own look is the same rule.
   */
  describe('emptied by code after a user edit', () => {
    const PATHS = [
      {
        name: 'FormControl.reset()',
        attributes: 'required [formControl]="control"',
        clear: (host: Host): void => {
          host.control.reset();
        },
      },
      {
        name: "[formField] model ''",
        attributes: '[formField]="f.name"',
        clear: (host: Host): void => {
          host.model.set({ name: '' });
        },
      },
      {
        name: "ngModel ''",
        attributes: 'required name="n" [(ngModel)]="text"',
        clear: (host: Host): void => {
          host.text.set('');
        },
      },
    ] as const;

    for (const path of PATHS) {
      for (const grouped of [true, false]) {
        for (const ariaInvalid of [null, 'false'] as const) {
          const where = grouped ? 'in a group' : 'bare';
          const look = ariaInvalid === null ? 'red' : 'normal (aria-invalid="false" bound)';

          it(`${path.name}, ${where}: ${look}`, async () => {
            const input = `<input arnInput aria-label="A" [attr.aria-invalid]="invalid()" ${path.attributes} />`;
            const { host, root } = await render(
              grouped ? `<arn-input-group>${input}</arn-input-group>` : input,
            );
            const element = field(root);
            const painted = grouped ? group(root) : element;
            const red = resolve(root, 'var(--arn-destructive)');
            const resting = resolve(root, 'var(--arn-input)');

            host.invalid.set(ariaInvalid);
            await settle();

            await userEvent.click(element);
            await userEvent.keyboard('a');
            element.blur();
            await moveOff(element);
            await settle();
            expect(border(painted)).toBe(resting);

            path.clear(host);
            await settle();

            expect(element.value).toBe('');
            expect(element.matches(':user-invalid')).toBe(true);
            expect(border(painted)).toBe(ariaInvalid === null ? red : resting);
          });
        }
      }
    }
  });

  describe('font size', () => {
    it('a container --arn-input-font-size reaches the input and the addon; --arn-input-group-font-size wins over it', async () => {
      const { root } = await render(
        `<div style="--arn-input-font-size: 20px">
           <arn-input-group class="a"><input arnInput aria-label="A" /><span class="addon">TRY</span></arn-input-group>
           <arn-input-group class="b" style="--arn-input-group-font-size: 11px"><input arnInput aria-label="B" /><span class="addon">TRY</span></arn-input-group>
         </div>`,
      );

      for (const [selector, expected] of [
        ['.a', '20px'],
        ['.b', '11px'],
      ] as const) {
        expect([
          selector,
          getComputedStyle(field(root, `${selector} input`)).fontSize,
          getComputedStyle(el(root, `${selector} .addon`)).fontSize,
        ]).toEqual([selector, expected, expected]);
      }
    });

    it('an em token is applied once: the input and the addon get the same computed size', async () => {
      const { root } = await render(
        `<div style="font-size: 16px; --arn-input-group-font-size: 1.25em">
           <arn-input-group><input arnInput aria-label="A" /><span class="addon">TRY</span></arn-input-group>
         </div>`,
      );

      expect(getComputedStyle(field(root)).fontSize).toBe('20px');
      expect(getComputedStyle(el(root, '.addon')).fontSize).toBe('20px');
    });

    it('a font token set on the inner input itself has no effect on a desktop pointer (it inherits)', async () => {
      const { root } = await render(
        `<arn-input-group><input arnInput style="--arn-input-font-size: 30px" aria-label="A" /></arn-input-group>`,
      );

      expect(getComputedStyle(field(root)).fontSize).toBe(`${String(0.875 * rem)}px`);
    });

    it('under (pointer: coarse) the inner input gets the font chain with 1rem last (rule text)', async () => {
      await render(`<arn-input-group><input arnInput aria-label="A" /></arn-input-group>`);

      const rules = Array.from(document.styleSheets)
        .flatMap((sheet) => Array.from(sheet.cssRules))
        .filter(
          (rule): rule is CSSMediaRule =>
            rule instanceof CSSMediaRule && rule.conditionText === '(pointer: coarse)',
        )
        .flatMap((rule) => Array.from(rule.cssRules))
        .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule)
        .filter((rule) => rule.selectorText.includes('.arn-input-group'));

      expect(rules.map((rule) => [rule.selectorText, rule.style.fontSize])).toEqual([
        [
          '.arn-input-group > :where(.arn-input)',
          'var(--arn-input-group-font-size, var(--arn-input-font-size, 1rem))',
        ],
      ]);
    });
  });

  describe('tokens', () => {
    it('defines no --arn-input-group-* token, on the group or on :root', async () => {
      const { root } = await render(
        `<arn-input-group>${ICON}<input arnInput aria-label="A" /></arn-input-group>`,
      );

      for (const element of [group(root), document.documentElement]) {
        const style = getComputedStyle(element);

        expect(TOKENS.filter((token) => style.getPropertyValue(token) !== '')).toEqual([]);
      }
    });

    it('input tokens set on a container reach the group', async () => {
      const { root } = await render(
        `<div style="--arn-input-border-color: rgb(1, 2, 3); --arn-input-height: 50px; --arn-input-radius: 2px; --arn-input-bg: rgb(9, 9, 9)">
           <arn-input-group><input arnInput aria-label="A" /></arn-input-group>
         </div>`,
      );
      const style = getComputedStyle(group(root));

      expect(style.borderTopColor).toBe('rgb(1, 2, 3)');
      expect(style.backgroundColor).toBe('rgb(9, 9, 9)');
      expect(heightOf(group(root))).toBe(50);
      expect(style.borderTopLeftRadius).toBe('2px');
      // The input itself stays bare
      expect(getComputedStyle(field(root)).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('group tokens win over the input tokens; on the element they apply to that group only', async () => {
      const { root } = await render(
        `<div style="--arn-input-border-color: rgb(1, 2, 3); --arn-input-group-border-color: rgb(4, 5, 6)">
           <arn-input-group class="a"><input arnInput aria-label="A" /></arn-input-group>
         </div>
         <arn-input-group class="b" style="--arn-input-group-radius: 3px"><input arnInput aria-label="B" /></arn-input-group>
         <arn-input-group class="c"><input arnInput aria-label="C" /></arn-input-group>`,
      );

      expect(border(group(root, '.a'))).toBe('rgb(4, 5, 6)');
      expect(getComputedStyle(group(root, '.b')).borderTopLeftRadius).toBe('3px');
      expect(getComputedStyle(group(root, '.c')).borderTopLeftRadius).not.toBe('3px');
    });

    it('the ring and the error colors follow the input tokens, then the group tokens', async () => {
      const { root } = await render(
        `<div style="--arn-input-ring-color: rgb(10, 20, 30); --arn-input-border-color-invalid: rgb(40, 50, 60)">
           <arn-input-group class="ring"><input arnInput aria-label="A" /></arn-input-group>
           <arn-input-group class="bad"><input arnInput aria-invalid="true" aria-label="B" /></arn-input-group>
           <arn-input-group class="own" style="--arn-input-group-border-color-invalid: rgb(70, 80, 90)">
             <input arnInput aria-invalid="true" aria-label="C" />
           </arn-input-group>
         </div>`,
      );

      field(root, '.ring input').focus();
      expect(border(group(root, '.ring'))).toBe('rgb(10, 20, 30)');
      expect(border(group(root, '.bad'))).toBe('rgb(40, 50, 60)');
      expect(border(group(root, '.own'))).toBe('rgb(70, 80, 90)');
    });

    it('a single-class rule of the consumer wins over the group rules (:where)', async () => {
      const style = document.createElement('style');

      style.textContent = '.mine { inline-size: 120px; padding-inline: 3px; border-radius: 1px; }';
      document.head.appendChild(style);

      try {
        const { root } = await render(
          `<arn-input-group size="xl" class="mine"><input arnInput aria-label="A" /></arn-input-group>`,
        );
        const computed = getComputedStyle(group(root));

        expect(group(root).getBoundingClientRect().width).toBe(120);
        expect([computed.paddingInlineStart, computed.borderTopLeftRadius]).toEqual(['3px', '1px']);
      } finally {
        style.remove();
      }
    });
  });

  describe('loading', () => {
    it('turns the spinner in 1s, three times slower under reduced motion; the input stays enabled', async () => {
      const { root } = await render(
        `<arn-input-group>
           <input arnInput aria-busy="true" aria-label="Username" />
           <svg class="arn-input-group-spinner" viewBox="0 0 24 24" aria-hidden="true"></svg>
         </arn-input-group>`,
      );
      const spinner = el(root, '.arn-input-group-spinner');

      expect(field(root).disabled).toBe(false);
      expect(getComputedStyle(spinner).animationName).toBe('arn-input-group-spin');
      expect(getComputedStyle(spinner).animationDuration).toBe('1s');

      await emulateReducedMotion(true);

      try {
        expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
        expect(getComputedStyle(spinner).animationDuration).toBe('3s');
        expect(getComputedStyle(spinner).animationName).toBe('arn-input-group-spin');
      } finally {
        await emulateReducedMotion(false);
      }
    });

    // Runs right after the test above (the run is not shuffled): the emulation did not leak
    it('reduced motion is off again after the spinner test', () => {
      expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(false);
    });
  });

  describe('forms', () => {
    it('the four form paths still move the value and the disabled state inside a group', async () => {
      const { host, root } = await render(
        `<arn-input-group class="sf"><input arnInput aria-label="A" [formField]="f.name" /></arn-input-group>
         <arn-input-group class="fc"><input arnInput aria-label="B" [formControl]="control" /></arn-input-group>
         <form [formGroup]="group">
           <arn-input-group class="fcn"><input arnInput aria-label="C" formControlName="name" /></arn-input-group>
         </form>
         <arn-input-group class="nm"><input arnInput aria-label="D" name="n" [(ngModel)]="text" /></arn-input-group>`,
      );

      await settle();

      expect(field(root, '.sf input').value).toBe('signal');
      expect(field(root, '.fcn input').value).toBe('group');
      expect(field(root, '.nm input').value).toBe('ngModel');

      await userEvent.fill(field(root, '.fc input'), 'typed');
      expect(host.control.value).toBe('typed');

      host.control.disable();
      await settle();
      expect(field(root, '.fc input').disabled).toBe(true);
      expect(getComputedStyle(group(root, '.fc')).opacity).toBe('0.5');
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
             <label for="s">Search</label>
             <arn-input-group>${ICON}<input arnInput id="s" type="search" /></arn-input-group>
             <label for="m">Amount</label>
             <arn-input-group><input arnInput id="m" inputmode="decimal" aria-describedby="m-cur" /><span id="m-cur">TRY</span></arn-input-group>
             <label for="p">Password</label>
             <arn-input-group>
               <input arnInput id="p" type="password" />
               <button arnButton variant="ghost" size="xs" iconOnly type="button" aria-label="Show password">${ICON}</button>
             </arn-input-group>
             <label for="r">Read-only</label>
             <arn-input-group><input arnInput id="r" readonly value="1250" aria-describedby="r-cur" /><span id="r-cur">TRY</span></arn-input-group>
             <label for="d">Disabled</label>
             <arn-input-group><input arnInput id="d" disabled /></arn-input-group>
             <label for="i">Invalid</label>
             <arn-input-group><input arnInput id="i" aria-invalid="true" aria-describedby="i-error" /></arn-input-group>
             <p id="i-error">Enter a value.</p>
             <label for="u">Username</label>
             <arn-input-group>
               <input arnInput id="u" aria-busy="true" />
               <svg class="arn-input-group-spinner" viewBox="0 0 24 24" aria-hidden="true"></svg>
             </arn-input-group>
             <p role="status">Checking…</p>
           </div>`,
        );

        await expectNoA11yViolations(root);
      });
    }
  });
});

describe('ArnInputGroup on the server', () => {
  it('renders without an error or a warning, and a click does not throw', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      Host,
      `<arn-input-group size="sm">${ICON}<input arnInput aria-label="A" /></arn-input-group>`,
    );

    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const element = root.querySelector('arn-input-group');

    expect(element?.getAttribute('data-size')).toBe('sm');
    expect(() => element?.dispatchEvent(new MouseEvent('click', { bubbles: true }))).not.toThrow();
    expect(warn).not.toHaveBeenCalled();
    fixture.destroy();
    warn.mockRestore();
  });
});

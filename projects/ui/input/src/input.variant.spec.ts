import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type ArnComponentDefaults,
  ArnConfigDirective,
  ArnConfigService,
  provideArn,
} from '@arn-ng/ui/core';
import { ArnField, ArnFieldError, ArnFieldLabel } from '@arn-ng/ui/field';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { contrastRatio, luminance } from '../../testing/contrast';
import { resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnInput } from './input';
import type { ArnInputVariant } from './input.types';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-input-variant-host',
  imports: [ArnInput, ArnConfigDirective, ArnField, ArnFieldLabel, ArnFieldError],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field arnConfig><label arnFieldLabel>A</label><input arnInput /><p arnFieldError>E</p></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly variant = signal<ArnInputVariant | undefined>(undefined);
  readonly sectionDefaults = signal<ArnComponentDefaults | undefined>(undefined);
}

const PLACEHOLDER = 'color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground))';
const HOVER = 'color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))';
const CLEAR = 'rgba(0, 0, 0, 0)';

describe('ArnInput variant', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(
    template: string,
    defaults?: ArnComponentDefaults,
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers: defaults ? [provideArn({ defaults })] : [] });
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  function el(root: Element, selector = '.arn-input'): HTMLInputElement {
    const found = root.querySelector<HTMLInputElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  /** Needs a placeholder on the element: without one Chromium answers with the element's color. */
  const placeholderOf = (element: Element): string =>
    getComputedStyle(element, '::placeholder').color;

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  describe('data-variant', () => {
    it('is outline when not given, and follows the input', async () => {
      const { host, root } = await render(
        '<input arnInput [variant]="variant()" /><textarea arnInput [variant]="variant()"></textarea>',
      );
      const both = (): (string | null)[] =>
        ['input', 'textarea'].map((name) => el(root, name).getAttribute('data-variant'));

      expect(both()).toEqual(['outline', 'outline']);

      host.variant.set('filled');
      await fixture?.whenStable();
      expect(both()).toEqual(['filled', 'filled']);

      host.variant.set(undefined);
      await fixture?.whenStable();
      expect(both()).toEqual(['outline', 'outline']);
    });

    it('input > section default > root default; setDefaults is followed (OnPush)', async () => {
      const { host, root } = await render(
        `<input arnInput class="at-root" />
         <div arnConfig [defaults]="sectionDefaults()">
           <input arnInput class="in-section" /><input arnInput class="own" variant="filled" />
         </div>`,
        { input: { variant: 'filled' } },
      );
      const of = (selector: string): string | null =>
        el(root, selector).getAttribute('data-variant');

      expect([of('.at-root'), of('.in-section'), of('.own')]).toEqual([
        'filled',
        'filled',
        'filled',
      ]);

      host.sectionDefaults.set({ input: { variant: 'outline' } });
      await fixture?.whenStable();
      expect([of('.at-root'), of('.in-section'), of('.own')]).toEqual([
        'filled',
        'outline',
        'filled',
      ]);

      TestBed.inject(ArnConfigService).setDefaults({ input: { variant: 'outline' } });
      await fixture?.whenStable();
      expect(of('.at-root')).toBe('outline');
    });

    it('the size default and the variant default are separate', async () => {
      const { root } = await render('<input arnInput />', { input: { variant: 'filled' } });

      expect(el(root).getAttribute('data-size')).toBe('md');
    });
  });

  describe('look', () => {
    it('filled: the --arn-muted fill, the --arn-input border and a darker placeholder', async () => {
      const { root } = await render(
        '<input arnInput variant="filled" placeholder="P" /><textarea arnInput variant="filled" placeholder="P"></textarea>',
      );

      for (const name of ['input', 'textarea']) {
        const element = el(root, name);
        const style = getComputedStyle(element);

        expect(style.backgroundColor).toBe(resolveColor('var(--arn-muted)', root));
        expect([style.borderTopWidth, style.borderTopStyle, style.borderTopColor]).toEqual([
          '1px',
          'solid',
          resolveColor('var(--arn-input)', root),
        ]);
        expect(placeholderOf(element)).toBe(resolveColor(PLACEHOLDER, root));
      }
    });

    it('filled has the size of outline', async () => {
      const { root } = await render(
        '<input arnInput class="a" /><input arnInput class="b" variant="filled" />',
      );
      const box = (selector: string): number[] => {
        const { width, height } = el(root, selector).getBoundingClientRect();

        return [width, height];
      };

      expect(box('.b')).toEqual(box('.a'));
    });

    it('read-only: outline solid as before, filled dashed; both with the readable placeholder', async () => {
      const { root } = await render(
        '<input arnInput class="outline" placeholder="P" readonly /><input arnInput class="filled" placeholder="P" variant="filled" readonly />',
      );

      for (const [selector, line] of [
        ['.outline', 'solid'],
        ['.filled', 'dashed'],
      ] as const) {
        const element = el(root, selector);
        const style = getComputedStyle(element);

        expect([selector, style.borderTopStyle, style.borderTopWidth]).toEqual([
          selector,
          line,
          '1px',
        ]);
        expect(style.backgroundColor).toBe(resolveColor('var(--arn-muted)', root));
        expect(style.borderTopColor).toBe(resolveColor('var(--arn-input)', root));
        expect(placeholderOf(element)).toBe(resolveColor(PLACEHOLDER, root));
      }
    });

    it('hover darkens the border of a filled input, not of a read-only or disabled one', async () => {
      const { root } = await render(
        `<input arnInput variant="filled" class="on" />
         <input arnInput variant="filled" class="ro" readonly />
         <input arnInput variant="filled" class="off" disabled />`,
      );

      for (const [selector, expected] of [
        ['.on', HOVER],
        ['.ro', 'var(--arn-input)'],
        ['.off', 'var(--arn-input)'],
      ] as const) {
        const element = el(root, selector);

        await moveOnto(element);
        expect([selector, getComputedStyle(element).borderTopColor]).toEqual([
          selector,
          resolveColor(expected, root),
        ]);
        expect(getComputedStyle(element).backgroundColor).toBe(
          resolveColor('var(--arn-muted)', root),
        );
        await moveOff(element);
      }
    });

    it('focus: the ring color and the halo; a filled read-only one stays dashed', async () => {
      const { root } = await render(
        '<input arnInput variant="filled" class="a" /><input arnInput variant="filled" class="b" readonly />',
      );
      const halo = resolveColor('color-mix(in oklab, var(--arn-ring) 50%, transparent)', root);

      for (const [selector, line] of [
        ['.a', 'solid'],
        ['.b', 'dashed'],
      ] as const) {
        const element = el(root, selector);

        element.focus();

        const style = getComputedStyle(element);

        expect([style.borderTopColor, style.borderTopStyle]).toEqual([
          resolveColor('var(--arn-ring)', root),
          line,
        ]);
        expect(style.boxShadow).toContain(`${halo} 0px 0px 0px 3px`);
      }
    });

    it('error: aria-invalid and :user-invalid take the destructive border, the fill stays', async () => {
      const { root } = await render(
        `<input arnInput variant="filled" class="aria" aria-invalid="true" />
         <input arnInput variant="filled" class="user" required />`,
      );
      const user = el(root, '.user');

      await userEvent.click(user);
      await userEvent.keyboard('a{Backspace}');
      user.blur();
      await moveOff(user);
      await fixture?.whenStable();
      expect(user.matches(':user-invalid')).toBe(true);

      for (const selector of ['.aria', '.user']) {
        const style = getComputedStyle(el(root, selector));

        expect([selector, style.borderTopColor]).toEqual([
          selector,
          resolveColor('var(--arn-destructive)', root),
        ]);
        expect(style.backgroundColor).toBe(resolveColor('var(--arn-muted)', root));
      }
    });

    it('disabled: half opaque, the fill stays', async () => {
      const { root } = await render('<input arnInput variant="filled" disabled />');
      const style = getComputedStyle(el(root));

      expect([style.opacity, style.cursor, style.backgroundColor]).toEqual([
        '0.5',
        'not-allowed',
        resolveColor('var(--arn-muted)', root),
      ]);
    });

    it('works in an arn-field: the field writes aria-invalid, the filled input shows it', async () => {
      const { root } = await render(
        `<arn-field [invalid]="true"><label arnFieldLabel>Name</label>
           <input arnInput variant="filled" /><p arnFieldError>Enter a name.</p></arn-field>`,
      );
      const element = el(root);

      expect(element.getAttribute('aria-invalid')).toBe('true');
      expect(getComputedStyle(element).borderTopColor).toBe(
        resolveColor('var(--arn-destructive)', root),
      );
      expect(getComputedStyle(element).backgroundColor).toBe(
        resolveColor('var(--arn-muted)', root),
      );
    });
  });

  describe('tokens', () => {
    const ALL = `<input arnInput class="outline" placeholder="P" />
      <input arnInput class="outline-ro" placeholder="P" readonly />
      <input arnInput class="filled" placeholder="P" variant="filled" />
      <input arnInput class="filled-ro" placeholder="P" variant="filled" readonly />`;
    const fills = (root: Element): string[] =>
      ['.outline', '.outline-ro', '.filled', '.filled-ro'].map(
        (selector) => getComputedStyle(el(root, selector)).backgroundColor,
      );

    it('--arn-input-filled-bg paints filled only (also read-only)', async () => {
      const { root } = await render(
        `<div style="--arn-input-filled-bg: rgb(1, 2, 3)">${ALL}</div>`,
      );

      expect(fills(root)).toEqual([
        CLEAR,
        resolveColor('var(--arn-muted)', root),
        'rgb(1, 2, 3)',
        'rgb(1, 2, 3)',
      ]);
    });

    it('--arn-input-bg wins over it, in every variant and state', async () => {
      const { root } = await render(
        `<div style="--arn-input-filled-bg: rgb(1, 2, 3); --arn-input-bg: rgb(4, 5, 6)">${ALL}</div>`,
      );

      expect(fills(root)).toEqual(Array(4).fill('rgb(4, 5, 6)'));
    });

    it('--arn-input-placeholder-color wins in every variant and state', async () => {
      const { root } = await render(
        `<div style="--arn-input-placeholder-color: rgb(7, 8, 9)">${ALL}</div>`,
      );

      expect(
        Array.from(root.querySelectorAll('.arn-input')).map((element) => placeholderOf(element)),
      ).toEqual(Array(4).fill('rgb(7, 8, 9)'));
    });
  });

  describe('contrast', () => {
    /** WCAG ratio of `color` over an opaque `fill`, both painted on `page`. */
    const ratio = (color: string, fill: string, page: string): number => {
      const [light, dark] = [luminance(color, fill), luminance(page)].sort((a, b) => b - a) as [
        number,
        number,
      ];

      return (light + 0.05) / (dark + 0.05);
    };

    // [placeholder on the fill, border on the page, focus border on the page / on the fill,
    //  error border on the page / on the fill]; the border is painted over the fill
    const EXPECTED = {
      light: {
        background: [5.16, 3.23, 4.73, 4.34, 4.76, 4.37],
        card: [5.16, 3.23, 4.73, 4.34, 4.76, 4.37],
      },
      dark: {
        background: [6.45, 4.8, 4.18, 3.19, 6.84, 5.23],
        card: [6.45, 4.34, 3.79, 3.19, 6.19, 5.23],
      },
    } as const;

    for (const scheme of ['light', 'dark'] as const) {
      for (const surface of ['background', 'card'] as const) {
        it(`${scheme} on --arn-${surface}: placeholder ≥4.5, borders ≥3`, async () => {
          const { root } = await render(
            `<div class="${scheme}" style="background: var(--arn-${surface})">
               <input arnInput variant="filled" placeholder="P" /><input arnInput class="ro" placeholder="P" readonly /></div>`,
          );
          const box = el(root, `.${scheme}`);
          const page = getComputedStyle(box).backgroundColor;
          const style = getComputedStyle(el(root));
          const fill = style.backgroundColor;
          const ring = resolveColor('var(--arn-ring)', box);
          const error = resolveColor('var(--arn-destructive)', box);
          const measured = [
            contrastRatio(placeholderOf(el(root)), fill),
            ratio(style.borderTopColor, fill, page),
            contrastRatio(ring, page),
            contrastRatio(ring, fill),
            contrastRatio(error, page),
            contrastRatio(error, fill),
          ];

          // The read-only outline input has the same fill and the same placeholder
          expect(contrastRatio(placeholderOf(el(root, '.ro')), fill)).toBe(measured[0]);
          expect(measured.map((value) => value.toFixed(2))).toEqual(
            EXPECTED[scheme][surface].map((value) => value.toFixed(2)),
          );
          expect(measured[0]).toBeGreaterThanOrEqual(4.5);
          expect(Math.min(...measured.slice(1))).toBeGreaterThanOrEqual(3);
        });
      }
    }
  });

  for (const attributes of ['class="light"', 'class="dark"', 'class="light" dir="rtl"']) {
    it(`filled has no axe violations (${attributes})`, async () => {
      const { root } = await render(
        `<div ${attributes} style="background: var(--arn-background); color: var(--arn-foreground); padding: 1rem">
           <label for="a">Name</label><input arnInput variant="filled" id="a" placeholder="Ada" />
           <label for="b">Order</label><input arnInput variant="filled" id="b" readonly placeholder="None" />
           <label for="c">Notes</label><textarea arnInput variant="filled" id="c" placeholder="Notes"></textarea>
         </div>`,
      );

      await expectNoA11yViolations(root);
    });
  }
});

import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type ArnComponentDefaults,
  ArnConfigDirective,
  ArnConfigService,
  provideArn,
} from '@arn-ng/ui/core';
import { ArnInput, type ArnInputVariant } from '@arn-ng/ui/input';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { contrastRatio, luminance } from '../../testing/contrast';
import { resolveColor } from '../../testing/pixel';
import { moveOff, moveOnto } from '../../testing/pointer';
import { ArnInputGroup } from './input-group';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-input-group-variant-host',
  imports: [ArnInputGroup, ArnInput, ArnConfigDirective],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template: '<arn-input-group arnConfig><input arnInput /></arn-input-group>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly variant = signal<ArnInputVariant | undefined>(undefined);
  readonly readOnly = signal(false);
}

const MUTED_FG = 'var(--arn-muted-foreground)';
const READABLE = 'color-mix(in oklab, var(--arn-muted-foreground) 90%, var(--arn-foreground))';
const CLEAR = 'rgba(0, 0, 0, 0)';
const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /></svg>';
const VARIANTS = ['outline', 'filled'] as const;

describe('ArnInputGroup variant', () => {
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

  function el(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  const variants = (root: Element): (string | null)[] =>
    ['.arn-input-group', '.arn-input'].map((selector) =>
      el(root, selector).getAttribute('data-variant'),
    );

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  describe('data-variant', () => {
    it('is outline when not given; its own input is not passed to the input inside', async () => {
      const { host, root } = await render(
        '<arn-input-group [variant]="variant()"><input arnInput aria-label="A" /></arn-input-group>',
      );

      expect(variants(root)).toEqual(['outline', 'outline']);

      host.variant.set('filled');
      await fixture?.whenStable();
      expect(variants(root)).toEqual(['filled', 'outline']);
    });

    it('reads defaults.input.variant, as the input inside does', async () => {
      const { root } = await render(
        '<arn-input-group><input arnInput aria-label="A" /></arn-input-group>',
        { input: { variant: 'filled' } },
      );

      expect(variants(root)).toEqual(['filled', 'filled']);

      TestBed.inject(ArnConfigService).setDefaults({ input: { variant: 'outline' } });
      await fixture?.whenStable();
      expect(variants(root)).toEqual(['outline', 'outline']);
    });
  });

  // The group draws the field: whatever the variant of the input inside, the group's one decides
  describe('the variant of the group decides the look', () => {
    for (const own of VARIANTS) {
      for (const inner of VARIANTS) {
        for (const readonly of [false, true]) {
          it(`group ${own}, input ${inner}${readonly ? ', read-only' : ''}`, async () => {
            const { root } = await render(
              `<arn-input-group variant="${own}">
                 <input arnInput variant="${inner}" aria-label="A" placeholder="0" ${readonly ? 'readonly' : ''} />
                 <span class="addon">TRY</span>
               </arn-input-group>`,
            );

            expect(variants(root)).toEqual([own, inner]);

            const group = getComputedStyle(el(root, '.arn-input-group'));
            const input = el(root, '.arn-input');
            const bare = getComputedStyle(input);
            const muted = own === 'filled' || readonly;

            expect(group.backgroundColor).toBe(
              muted ? resolveColor('var(--arn-muted)', root) : CLEAR,
            );
            // The dashed line is the group's, in a filled read-only group only
            expect([group.borderTopWidth, group.borderTopStyle]).toEqual([
              '1px',
              own === 'filled' && readonly ? 'dashed' : 'solid',
            ]);
            expect(group.borderTopColor).toBe(resolveColor('var(--arn-input)', root));
            expect(getComputedStyle(el(root, '.addon')).color).toBe(
              resolveColor(readonly ? 'var(--arn-foreground)' : muted ? READABLE : MUTED_FG, root),
            );

            // The input draws no box of its own, and its placeholder follows the group's fill
            expect([
              bare.backgroundColor,
              bare.borderTopWidth,
              bare.borderTopStyle,
              bare.boxShadow,
            ]).toEqual([CLEAR, '0px', 'none', 'none']);
            expect(getComputedStyle(input, '::placeholder').color).toBe(
              resolveColor(muted ? READABLE : MUTED_FG, root),
            );
          });
        }
      }
    }

    it('follows readonly when it changes', async () => {
      const { host, root } = await render(
        `<arn-input-group variant="filled"><input arnInput aria-label="A" [readOnly]="readOnly()" /></arn-input-group>`,
      );
      const line = (): string => getComputedStyle(el(root, '.arn-input-group')).borderTopStyle;

      expect(line()).toBe('solid');

      host.readOnly.set(true);
      await fixture?.whenStable();
      expect(line()).toBe('dashed');

      host.readOnly.set(false);
      await fixture?.whenStable();
      expect(line()).toBe('solid');
    });
  });

  describe('states of a filled group', () => {
    it('hover, focus and the error change the border, not the fill', async () => {
      const { root } = await render(
        `<arn-input-group variant="filled" class="a"><input arnInput aria-label="A" /></arn-input-group>
         <arn-input-group variant="filled" class="bad"><input arnInput aria-label="B" aria-invalid="true" /></arn-input-group>`,
      );
      const group = el(root, '.a');
      const look = (element: Element): string[] => {
        const style = getComputedStyle(element);

        return [style.borderTopColor, style.backgroundColor];
      };
      const fill = resolveColor('var(--arn-muted)', root);

      await moveOnto(group);
      expect(look(group)).toEqual([
        resolveColor('color-mix(in oklab, var(--arn-input) 70%, var(--arn-foreground))', root),
        fill,
      ]);
      await moveOff(group);

      el(root, '.a > input').focus();
      expect(look(group)).toEqual([resolveColor('var(--arn-ring)', root), fill]);
      expect(look(el(root, '.bad'))).toEqual([resolveColor('var(--arn-destructive)', root), fill]);
    });

    it(':user-invalid shows the error on the group', async () => {
      const { root } = await render(
        '<arn-input-group variant="filled"><input arnInput aria-label="A" required /></arn-input-group>',
      );
      const input = el(root, 'input');

      await userEvent.click(input);
      await userEvent.keyboard('a{Backspace}');
      input.blur();
      await moveOff(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(getComputedStyle(el(root, '.arn-input-group')).borderTopColor).toBe(
        resolveColor('var(--arn-destructive)', root),
      );
    });

    it('disabled: the group fades once and keeps the fill', async () => {
      const { root } = await render(
        '<arn-input-group variant="filled"><input arnInput variant="filled" aria-label="A" disabled /></arn-input-group>',
      );
      const group = getComputedStyle(el(root, '.arn-input-group'));

      expect([group.opacity, group.backgroundColor]).toEqual([
        '0.5',
        resolveColor('var(--arn-muted)', root),
      ]);
      expect(getComputedStyle(el(root, 'input')).opacity).toBe('1');
    });
  });

  describe('tokens', () => {
    const fill = async (style: string): Promise<string[]> => {
      const { root } = await render(
        `<div style="${style}">
           <arn-input-group class="o"><input arnInput aria-label="A" /></arn-input-group>
           <arn-input-group class="f" variant="filled"><input arnInput aria-label="B" /></arn-input-group>
           <arn-input-group class="r" variant="filled"><input arnInput readonly aria-label="C" /></arn-input-group>
         </div>`,
      );

      return ['.o', '.f', '.r'].map(
        (selector) => getComputedStyle(el(root, selector)).backgroundColor,
      );
    };

    it('--arn-input-group-bg > --arn-input-bg > --arn-input-filled-bg', async () => {
      const filled = '--arn-input-filled-bg: rgb(1, 1, 1)';
      const input = '--arn-input-bg: rgb(2, 2, 2)';
      const group = '--arn-input-group-bg: rgb(3, 3, 3)';

      expect(await fill(filled)).toEqual([CLEAR, 'rgb(1, 1, 1)', 'rgb(1, 1, 1)']);
      fixture?.destroy();
      TestBed.resetTestingModule();
      expect(await fill(`${filled}; ${input}`)).toEqual(Array(3).fill('rgb(2, 2, 2)'));
      fixture?.destroy();
      TestBed.resetTestingModule();
      expect(await fill(`${filled}; ${input}; ${group}`)).toEqual(Array(3).fill('rgb(3, 3, 3)'));
    });

    it('--arn-input-group-addon-color and --arn-input-placeholder-color still win', async () => {
      const { root } = await render(
        `<div style="--arn-input-group-addon-color: rgb(1, 1, 1); --arn-input-placeholder-color: rgb(2, 2, 2)">
           <arn-input-group variant="filled"><input arnInput aria-label="A" placeholder="0" /><span class="addon">TRY</span></arn-input-group>
         </div>`,
      );

      expect(getComputedStyle(el(root, '.addon')).color).toBe('rgb(1, 1, 1)');
      expect(getComputedStyle(el(root, 'input'), '::placeholder').color).toBe('rgb(2, 2, 2)');
    });
  });

  for (const [scheme, addon, border] of [
    ['light', 5.16, 3.23],
    ['dark', 6.45, 4.34],
  ] as const) {
    it(`contrast, ${scheme}, on --arn-card: addon and placeholder ${String(addon)}:1, border ${String(border)}:1; axe`, async () => {
      const { root } = await render(
        `<div class="${scheme}" style="background: var(--arn-card); color: var(--arn-foreground)">
           <arn-input-group variant="filled">${ICON}<input arnInput aria-label="A" placeholder="0" /><span class="addon">TRY</span></arn-input-group>
         </div>`,
      );
      const page = getComputedStyle(el(root, `.${scheme}`)).backgroundColor;
      const group = getComputedStyle(el(root, '.arn-input-group'));
      const fill = group.backgroundColor;
      const [light, dark] = [luminance(group.borderTopColor, fill), luminance(page)].sort(
        (a, b) => b - a,
      ) as [number, number];

      for (const color of [
        getComputedStyle(el(root, '.addon')).color,
        getComputedStyle(el(root, 'input'), '::placeholder').color,
      ]) {
        expect(contrastRatio(color, fill).toFixed(2)).toBe(addon.toFixed(2));
      }
      expect(((light + 0.05) / (dark + 0.05)).toFixed(2)).toBe(border.toFixed(2));
      await expectNoA11yViolations(root);
    });
  }
});

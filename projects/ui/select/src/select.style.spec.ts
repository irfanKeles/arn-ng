import { TestBed } from '@angular/core/testing';
import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr';
import { provideArn } from '@arn-ng/ui/core';
import { userEvent } from 'vitest/browser';
import { contrastRatio } from '../../testing/contrast';
import { mediaStyleRules } from '../../testing/css-rules';
import { paintedPixel, resolveColor } from '../../testing/pixel';
import { moveOnto } from '../../testing/pointer';
import { COMPONENT_CSS, THEME_CSS } from '../../testing/sources';
import { runPreset } from '../../theme/src/preset.testing';
import {
  cleanup,
  click,
  css,
  el,
  find,
  get,
  labels,
  make,
  openByKey,
  option,
  page,
  panel,
  press,
  settle,
  tabTo,
  text,
  trigger,
} from './select.testing';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;
const VARIANTS = ['outline', 'filled'] as const;
/** What the box of the trigger must share with the input. */
const BOX = [
  'height',
  'width',
  'paddingInlineStart',
  'paddingInlineEnd',
  'fontSize',
  'fontFamily',
  'borderTopWidth',
  'borderTopStyle',
  'borderTopColor',
  'borderTopLeftRadius',
  'backgroundColor',
  'color',
  'opacity',
  'boxShadow',
] as const;

const box = (element: Element): Record<string, string> => {
  const style = getComputedStyle(element);

  return Object.fromEntries(BOX.map((name) => [name, style[name]]));
};

describe('ArnSelect look', () => {
  beforeEach(() => {
    css(THEME_CSS);
  });

  afterEach(cleanup);

  for (const density of ['comfortable', 'compact']) {
    for (const variant of VARIANTS) {
      it(`the trigger has the box of an input: ${variant}, ${density}, every size and state`, async () => {
        const states = [
          ['', ''],
          ['disabled', 'disabled'],
          ['readonly', 'readonly'],
          ['invalid', 'aria-invalid="true"'],
        ];

        await make(
          `<div data-density="${density}" style="inline-size: 300px">${SIZES.map((size) =>
            states
              .map(
                ([select = '', input = '']) =>
                  `<arn-select class="s" [options]="['A']" [value]="'A'" size="${size}" variant="${variant}" aria-label="S" ${select} />` +
                  `<input class="i" arnInput inputSize="${size}" variant="${variant}" aria-label="I" ${input} />`,
              )
              .join(''),
          ).join('')}</div>`,
        );

        const selects = Array.from(page().querySelectorAll('.s .arn-select-trigger'));
        const inputs = Array.from(page().querySelectorAll('.i'));

        expect(selects).toHaveLength(SIZES.length * states.length);
        expect(selects.map(box)).toEqual(inputs.map(box));
      });
    }
  }

  it('hover, focus and focus with an error: the same as the input', async () => {
    await make(
      `<div style="inline-size: 300px">
        <arn-select [options]="['A']" [value]="'A'" [invalid]="invalid()" aria-label="S" />
        <input arnInput aria-label="I" [attr.aria-invalid]="invalid() || null" /></div>`,
    );

    const input = get('input');
    const both = async (act: (element: HTMLElement) => Promise<void>): Promise<void> => {
      await act(trigger());

      const select = box(trigger());

      await act(input);
      expect(select).toEqual(box(input));
    };

    await both(moveOnto);
    await both(async (element) => {
      // With the Tab key: after focus() alone :focus-visible depends on what was used before
      await userEvent.click(get('.before'));

      for (let tabs = 0; tabs < 2 && page().activeElement !== element; tabs += 1) {
        await userEvent.tab();
      }

      expect(page().activeElement).toBe(element);
    });
  });

  it('the placeholder is painted as the placeholder of an input', async () => {
    await make(
      VARIANTS.map(
        (variant) =>
          `${el(`[(value)]="value" variant="${variant}" aria-label="S"`)}<input arnInput variant="${variant}" placeholder="P" aria-label="I" />`,
      ).join(''),
    );

    const colors = Array.from(
      page().querySelectorAll('.arn-select-value'),
      (element) => getComputedStyle(element).color,
    );
    const expected = Array.from(
      page().querySelectorAll('input'),
      (element) => getComputedStyle(element, '::placeholder').color,
    );

    expect(colors).toHaveLength(2);
    expect(colors[0]).not.toBe(colors[1]);
    expect(colors).toEqual(expected);
  });

  it('a long value is cut on one line; the clear button and the arrow stay in the box', async () => {
    const fixture = await make(
      `<div style="inline-size: 160px">${el('[(value)]="value" clearable')}</div>`,
      (host) => {
        host.options.set([{ id: '1', name: 'A very long name that cannot fit in the box' }]);
        host.value.set('1');
      },
    );
    const value = get('.arn-select-value');
    const clear = get('.arn-select-clear').getBoundingClientRect();
    const arrow = get('.arn-select-trigger .arn-select-icon').getBoundingClientRect();
    const edge = trigger().getBoundingClientRect();

    expect(value.scrollWidth).toBeGreaterThan(value.clientWidth);
    expect(getComputedStyle(value).textOverflow).toBe('ellipsis');
    expect(Math.round(edge.height)).toBe(36);
    expect(value.getBoundingClientRect().right).toBeLessThanOrEqual(clear.left + 1);
    expect(clear.right).toBeLessThanOrEqual(arrow.left + 1);
    expect(arrow.right).toBeLessThan(edge.right);
    expect(Math.round(clear.width)).toBe(24);
    fixture.componentInstance.size.set('xs');
  });

  it('coarse pointer: options of 2.75rem, a font of 1rem', async () => {
    await make(el());

    const texts = mediaStyleRules(page(), '(pointer: coarse)')
      .map((rule) => rule.cssText)
      .filter((rule) => rule.includes('arn-select'));

    expect(texts.some((rule) => /arn-select-option.*2\.75rem/s.test(rule))).toBe(true);
    expect(texts.some((rule) => /--_arn-select-font-size.*1rem/s.test(rule))).toBe(true);
  });

  for (const scheme of ['light', 'dark']) {
    it(`contrast, ${scheme}: placeholder, icon, panel texts 4.5:1; the ring 3:1`, async () => {
      const fixture = await make(
        `<div class="${scheme}" style="background: var(--arn-background)">${el(
          '[(value)]="value"',
        )}${el('[(value)]="value" variant="filled"')}</div>`,
        (host) => {
          host.options.set([
            { id: 'a', name: 'A', kind: 'G' },
            { id: 'b', name: 'B', kind: 'G' },
          ]);
        },
      );
      const background = resolveColor('var(--arn-background)', get(`.${scheme}`));
      const color = (selector: string): string => getComputedStyle(get(selector)).color;
      const [plain = '', filled = ''] = Array.from(
        page().querySelectorAll('.arn-select-value'),
        (element) => getComputedStyle(element).color,
      );

      expect(contrastRatio(plain, background)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(color('.arn-select-icon'), background)).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(filled, resolveColor('var(--arn-muted)', get(`.${scheme}`))),
      ).toBeGreaterThanOrEqual(4.5);

      await openByKey(fixture);

      const surface = getComputedStyle(get('.arn-select-panel')).backgroundColor;
      const active = getComputedStyle(get('[data-active]'));
      const ring = resolveColor('var(--arn-ring)', get('.arn-select-panel'));

      expect(active.boxShadow).toContain('inset');
      expect(contrastRatio(color('.arn-select-group-label'), surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(active.color, active.backgroundColor)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(ring, active.backgroundColor)).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(ring, surface)).toBeGreaterThanOrEqual(3);
      // The panel is told from the page: by its shadow in light, by its border and fill in dark
      expect(getComputedStyle(get('.arn-select-panel')).boxShadow).not.toBe('none');
      expect(
        paintedPixel(getComputedStyle(get('.arn-select-panel')).borderTopColor, surface),
      ).not.toEqual(paintedPixel(background, background));
    });
  }

  it('tokens: the own one, then the input token, then the library value', async () => {
    const fixture = await make(
      `<div style="--arn-input-border-color: rgb(1, 2, 3); --arn-input-height: 50px">${el()}</div>`,
    );

    expect(getComputedStyle(trigger()).borderTopColor).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(trigger()).height).toBe('50px');
    get('arn-select').style.setProperty('--arn-select-border-color', 'rgb(4, 5, 6)');
    expect(getComputedStyle(trigger()).borderTopColor).toBe('rgb(4, 5, 6)');
    css(
      ':root { --arn-select-panel-bg: rgb(7, 8, 9); --arn-select-option-active-bg: rgb(9, 8, 7) }',
    );
    await click(fixture, trigger());
    expect(getComputedStyle(get('.arn-select-panel')).backgroundColor).toBe('rgb(7, 8, 9)');
    expect(getComputedStyle(get('[data-active]')).backgroundColor).toBe('rgb(9, 8, 7)');
  });

  it('every rule is in @layer arn.components: a page rule wins', async () => {
    css('button { background-color: rgb(1, 1, 1) } div { color: rgb(2, 2, 2) }');

    const fixture = await make(el());

    await click(fixture, trigger());
    expect(getComputedStyle(trigger()).backgroundColor).toBe('rgb(1, 1, 1)');
    expect(getComputedStyle(option('Apple')).color).toBe('rgb(2, 2, 2)');
    expect(COMPONENT_CSS['select']?.replace(/\/\*[\s\S]*?\*\//g, '').trim()).toMatch(
      /^@layer arn\.components \{[\s\S]*\}$/,
    );
  });

  it('density and color scheme of the section reach the panel', async () => {
    const fixture = await make(`<div class="dark" data-density="compact">${el()}</div>`);

    await click(fixture, trigger());

    const surface = get('.arn-select-panel');

    expect(getComputedStyle(surface).colorScheme).toBe('dark');
    expect(getComputedStyle(surface).getPropertyValue('--arn-density').trim()).toBe('0.875');
  });

  it('a preset writes the tokens of the select', () => {
    const { tokens, warnings } = runPreset({
      components: {
        select: { panelRadius: '1px', optionActiveBg: '{primary}', filled: { bg: 'red' } },
      },
    });

    expect(warnings).toEqual([]);
    expect(Object.fromEntries(tokens)).toEqual({
      '--arn-select-panel-radius': '1px',
      '--arn-select-option-active-bg': 'var(--arn-primary)',
      '--arn-select-filled-bg': 'red',
    });
  });

  it('Turkish texts', async () => {
    TestBed.configureTestingModule({
      providers: [provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR })],
    });

    const fixture = await make(el(), (host) => {
      host.options.set([]);
    });

    expect(text()).toBe('Seçin');
    await tabTo(fixture);
    await press(fixture, '{ArrowDown}');
    expect(get('.arn-select-status').textContent).toBe('Seçenek yok');
    fixture.componentInstance.loading.set(true);
    await settle(fixture);
    expect(get('.arn-select-status').textContent).toBe('Yükleniyor…');
    expect(labels()).toEqual([]);
    expect(panel()).not.toBeNull();
    expect(find('.arn-select-clear')).toBeNull();
  });
});

import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { contrastRatio } from '../../../../../../ui/testing/contrast';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, badges, renderExample } from './badge-example.testing';
import { BadgeOwnClassExampleComponent } from './own-class.example';

describe('BadgeOwnClassExampleComponent', () => {
  function parts(element: HTMLElement): Record<'color' | 'font' | 'both', HTMLElement> {
    const [color, font, both] = badges(element);

    if (!color || !font || !both) {
      throw new Error('Expected three badges');
    }

    return { color, font, both };
  }

  const ratio = (badge: HTMLElement): number => {
    const style = getComputedStyle(badge);

    return contrastRatio(style.color, style.backgroundColor);
  };

  afterEach(() => {
    resetDocument(document);
  });

  for (const scheme of ['light', 'dark'] as const) {
    it(`${scheme}: the text is at least 4.5:1 on every badge, and on the link under the pointer`, async () => {
      const { element } = await renderExample(BadgeOwnClassExampleComponent, {
        colorScheme: scheme,
      });
      const { color, font, both } = parts(element);

      for (const badge of [color, font, both]) {
        expect(ratio(badge)).toBeGreaterThanOrEqual(4.5);
      }

      const before = getComputedStyle(both).backgroundColor;

      await userEvent.hover(both);

      try {
        // Nobody wrote a hover: it derives from the color
        expect(getComputedStyle(both).backgroundColor).not.toBe(before);
        expect(ratio(both)).toBeGreaterThanOrEqual(4.5);
      } finally {
        await userEvent.unhover(both);
      }
    });
  }

  it('each class changes only what it names; the height and the corners stay', async () => {
    const { element } = await renderExample(BadgeOwnClassExampleComponent);
    const { color, font, both } = parts(element);
    const look = (badge: HTMLElement) => {
      const style = getComputedStyle(badge);

      return {
        fill: style.backgroundColor,
        size: style.fontSize,
        height: badge.getBoundingClientRect().height,
        radius: style.borderTopLeftRadius,
      };
    };
    const same = { height: 22, radius: '9999px' };

    expect(look(color)).toEqual({ ...same, fill: look(both).fill, size: '12px' });
    expect(look(font)).toEqual({ ...same, fill: look(font).fill, size: '15px' });
    expect(look(both)).toEqual({ ...same, fill: look(color).fill, size: '15px' });
    expect(look(font).fill).not.toBe(look(color).fill);
  });

  it('the larger text fits inside the badge: ascent and descent of the font, and the width', async () => {
    const { element } = await renderExample(BadgeOwnClassExampleComponent);
    const { font } = parts(element);
    const context = document.createElement('canvas').getContext('2d');
    const style = getComputedStyle(font);

    if (!context) {
      throw new Error('Expected a 2D canvas context');
    }

    context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

    const { fontBoundingBoxAscent, fontBoundingBoxDescent } = context.measureText('Pro member');

    expect(fontBoundingBoxAscent + fontBoundingBoxDescent).toBeLessThanOrEqual(font.clientHeight);
    expect(font.scrollWidth).toBeLessThanOrEqual(font.clientWidth);
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(BadgeOwnClassExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

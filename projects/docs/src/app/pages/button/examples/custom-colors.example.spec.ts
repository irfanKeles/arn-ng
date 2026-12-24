import { userEvent } from 'vitest/browser';
import { luminance } from '../../../../../../ui/testing/contrast';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, buttons, renderExample } from './button-example.testing';
import { ButtonCustomColorsExampleComponent } from './custom-colors.example';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

type Part = 'first' | 'secondary' | 'outline' | 'brand' | 'brandOutline' | 'brandGhost' | 'plain';

/** The example's buttons by place: three in the first row, four in the second. */
function parts(element: HTMLElement): Record<Part, HTMLElement> {
  const [first, secondary, outline, brand, brandOutline, brandGhost, plain] = buttons(element);

  if (!first || !secondary || !outline || !brand || !brandOutline || !brandGhost || !plain) {
    throw new Error('Expected seven buttons');
  }

  return { first, secondary, outline, brand, brandOutline, brandGhost, plain };
}

const fill = (button: HTMLElement): string => getComputedStyle(button).backgroundColor;

/** WCAG ratio of the text over the fill, both painted over the page background of the docs app. */
function ratio(button: HTMLElement): number {
  const page = getComputedStyle(document.body).backgroundColor;
  const style = getComputedStyle(button);
  const fill = style.backgroundColor === TRANSPARENT ? page : style.backgroundColor;
  const text = luminance(style.color, page);
  const under = fill === page ? luminance(page) : luminance(fill, page);
  const [light, dark] = [text, under].sort((a, b) => b - a) as [number, number];

  return (light + 0.05) / (dark + 0.05);
}

describe('ButtonCustomColorsExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('changes only the secondary button of the first row', async () => {
    const { element } = await renderExample(ButtonCustomColorsExampleComponent);
    const { first, secondary, outline, brand, plain } = parts(element);

    expect(buttons(element).map((button) => text(button))).toEqual([
      'Primary',
      'Secondary',
      'Outline',
      'Brand',
      'Brand outline',
      'Brand ghost',
      'Primary',
    ]);
    expect(fill(first)).toBe(fill(plain));
    expect(fill(outline)).not.toBe(fill(secondary));
    expect(fill(brand)).not.toBe(fill(plain));
  });

  it('the one color is the fill of the solid button and the text of the others', async () => {
    const { element } = await renderExample(ButtonCustomColorsExampleComponent);
    const { brand, brandOutline, brandGhost } = parts(element);

    expect(getComputedStyle(brandOutline).color).toBe(fill(brand));
    expect(getComputedStyle(brandGhost).color).toBe(fill(brand));
  });

  for (const scheme of ['light', 'dark'] as const) {
    it(`${scheme}: the text stays readable on the fill, under the pointer and pressed`, async () => {
      const { element } = await renderExample(ButtonCustomColorsExampleComponent, {
        colorScheme: scheme,
      });
      const { secondary, brand, brandOutline, brandGhost } = parts(element);

      // The pressed fill as the library derives it from the fill you give (decisions 2026-12,
      // "Renk token'ları iki eksende"), resolved on a probe in the button's place
      const pressed: readonly [HTMLElement, string][] = [
        [
          secondary,
          'color-mix(in oklab, var(--arn-button-secondary-bg), var(--arn-secondary-foreground) 10%)',
        ],
        [
          brand,
          'light-dark(color-mix(in oklab, var(--arn-button-color) 84%, var(--arn-black)), color-mix(in oklab, var(--arn-button-color) 80%, var(--arn-background)))',
        ],
        [brandOutline, 'color-mix(in oklab, var(--arn-button-color) 18%, var(--arn-background))'],
        [brandGhost, 'color-mix(in oklab, var(--arn-button-color) 18%, transparent)'],
      ];

      for (const [button, active] of pressed) {
        const normal = fill(button);

        expect(ratio(button)).toBeGreaterThanOrEqual(4.5);

        await userEvent.hover(button);

        expect(fill(button)).not.toBe(normal);
        expect(ratio(button)).toBeGreaterThanOrEqual(4.5);

        await userEvent.unhover(button);
        button.style.setProperty('background', active);

        expect(ratio(button)).toBeGreaterThanOrEqual(4.5);
        button.style.removeProperty('background');
      }
    });
  }

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ButtonCustomColorsExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

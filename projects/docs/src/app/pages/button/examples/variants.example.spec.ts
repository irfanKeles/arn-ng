import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, buttons, renderExample } from './button-example.testing';
import { ButtonVariantsExampleComponent } from './variants.example';

describe('ButtonVariantsExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('shows the variants in order, solid first, all primary', async () => {
    const { element } = await renderExample(ButtonVariantsExampleComponent);
    const all = buttons(element);
    const names = ['solid', 'outline', 'ghost', 'link'];

    expect(all.map((item) => item.getAttribute('data-variant'))).toEqual(names);
    expect(all.map((item) => text(item).toLowerCase())).toEqual(names);
    expect(new Set(all.map((item) => item.getAttribute('data-severity')))).toEqual(
      new Set(['primary']),
    );
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ButtonVariantsExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

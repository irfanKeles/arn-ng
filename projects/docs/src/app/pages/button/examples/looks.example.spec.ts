import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, buttons, renderExample } from './button-example.testing';
import { ButtonLooksExampleComponent } from './looks.example';

describe('ButtonLooksExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('shows every severity in every variant', async () => {
    const { element } = await renderExample(ButtonLooksExampleComponent);
    const looks = buttons(element).map(
      (item) =>
        `${String(item.getAttribute('data-severity'))} ${String(item.getAttribute('data-variant'))}`,
    );

    expect(looks.length).toBe(24);
    expect(new Set(looks).size).toBe(24);
    expect(looks).toContain('destructive outline');
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ButtonLooksExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, buttons, renderExample } from './button-example.testing';
import { ButtonSeverityExampleComponent } from './severity.example';

describe('ButtonSeverityExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('shows the six severities, primary first, all solid', async () => {
    const { element } = await renderExample(ButtonSeverityExampleComponent);
    const all = buttons(element);
    const names = ['primary', 'secondary', 'success', 'info', 'warning', 'destructive'];

    expect(all.map((item) => item.getAttribute('data-severity'))).toEqual(names);
    expect(all.map((item) => text(item).toLowerCase())).toEqual(names);
    expect(new Set(all.map((item) => item.getAttribute('data-variant')))).toEqual(
      new Set(['solid']),
    );
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ButtonSeverityExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

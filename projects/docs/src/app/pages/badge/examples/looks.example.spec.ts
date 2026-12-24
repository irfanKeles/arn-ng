import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, badges, renderExample } from './badge-example.testing';
import { BadgeLooksExampleComponent } from './looks.example';

describe('BadgeLooksExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('shows every severity in every variant', async () => {
    const { element } = await renderExample(BadgeLooksExampleComponent);
    const looks = badges(element).map(
      (item) =>
        `${String(item.getAttribute('data-severity'))} ${String(item.getAttribute('data-variant'))}`,
    );

    expect(looks.length).toBe(18);
    expect(new Set(looks).size).toBe(18);
    expect(looks).toContain('destructive outline');
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(BadgeLooksExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

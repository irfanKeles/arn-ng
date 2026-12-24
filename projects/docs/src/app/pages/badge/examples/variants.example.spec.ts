import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, badges, renderExample } from './badge-example.testing';
import { BadgeVariantsExampleComponent } from './variants.example';

describe('BadgeVariantsExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('shows the variants in order, solid first, all primary', async () => {
    const { element } = await renderExample(BadgeVariantsExampleComponent);
    const all = badges(element);
    const names = ['solid', 'soft', 'outline'];

    expect(all.map((item) => item.getAttribute('data-variant'))).toEqual(names);
    expect(all.map((item) => text(item).toLowerCase())).toEqual(names);
    expect(new Set(all.map((item) => item.getAttribute('data-severity')))).toEqual(
      new Set(['primary']),
    );
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(BadgeVariantsExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, badges, renderExample } from './badge-example.testing';
import { BadgeIndicatorExampleComponent } from './indicator.example';

describe('BadgeIndicatorExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('every badge says its state in text and has a 6px dot before it', async () => {
    const { element } = await renderExample(BadgeIndicatorExampleComponent);

    expect(badges(element).map((badge) => text(badge))).toEqual([
      'Active',
      'Degraded',
      'Down',
      'Archived',
      'Scheduled',
    ]);

    for (const badge of badges(element)) {
      expect(getComputedStyle(badge, '::before').width).toBe('6px');
      expect(badge.getBoundingClientRect().height).toBe(22);
    }
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(BadgeIndicatorExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

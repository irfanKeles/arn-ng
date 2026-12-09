import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { ConfigurationPillExampleComponent } from './pill.example';

describe('ConfigurationPillExampleComponent', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('every button inside is fully round; the token stays on the container, not on :root', async () => {
    const { element } = await renderExample(ConfigurationPillExampleComponent);
    const buttons = Array.from(element.querySelectorAll<HTMLElement>('.arn-button'));
    const probe = document.createElement('div');

    // The used value of --arn-radius-full, measured on an element of its own
    probe.style.borderRadius = 'var(--arn-radius-full)';
    document.body.append(probe);
    const full = getComputedStyle(probe).borderStartStartRadius;
    probe.remove();

    expect(buttons.length).toBe(3);
    expect(buttons.map((button) => getComputedStyle(button).borderStartStartRadius)).toEqual([
      full,
      full,
      full,
    ]);
    expect(buttons.some((button) => button.hasAttribute('data-round'))).toBe(false);
    expect(getComputedStyle(document.documentElement).getPropertyValue('--arn-button-radius')).toBe(
      '',
    );
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ConfigurationPillExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

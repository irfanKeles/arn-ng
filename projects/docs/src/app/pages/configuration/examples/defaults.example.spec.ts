import { TestBed } from '@angular/core/testing';
import { ArnConfigService } from '@arn-ng/ui/core';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { query, resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { ConfigurationDefaultsExampleComponent, EXAMPLE_DEFAULTS } from './defaults.example';

describe('ConfigurationDefaultsExampleComponent', () => {
  /** Per part: data-size, data-severity and data-variant of its first button. */
  function firstButtons(element: HTMLElement): string[] {
    return Array.from(element.querySelectorAll('section')).map((part) => {
      const button = query(part, '.arn-button');

      return `${String(button.getAttribute('data-size'))} ${String(button.getAttribute('data-severity'))} ${String(button.getAttribute('data-variant'))}`;
    });
  }

  afterEach(() => {
    resetDocument(document);
  });

  it('labels each part by its heading', async () => {
    const { element } = await renderExample(ConfigurationDefaultsExampleComponent);

    for (const part of Array.from(element.querySelectorAll('section'))) {
      expect(part.getAttribute('aria-labelledby')).toBe(query(part, 'h3').id);
    }
  });

  it('the values differ from the library default, so the example shows something', () => {
    expect(EXAMPLE_DEFAULTS).toEqual({
      button: { size: 'sm', severity: 'secondary', variant: 'outline' },
      badge: { severity: 'secondary' },
      input: { size: 'sm', variant: 'filled' },
    });
  });

  it('application, section with defaults, size="lg" inside it', async () => {
    const { element } = await renderExample(ConfigurationDefaultsExampleComponent);

    expect(firstButtons(element)).toEqual([
      'md primary solid',
      'sm secondary outline',
      'sm secondary outline',
    ]);
  });

  it('the application part follows the application size; the sections keep their defaults', async () => {
    const { fixture, element } = await renderExample(ConfigurationDefaultsExampleComponent);

    TestBed.inject(ArnConfigService).update({ size: 'xl' });
    await fixture.whenStable();

    expect(firstButtons(element)).toEqual([
      'xl primary solid',
      'sm secondary outline',
      'sm secondary outline',
    ]);
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(ConfigurationDefaultsExampleComponent, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

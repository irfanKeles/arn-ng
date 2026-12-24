import type { Type } from '@angular/core';
import type { ComponentFixture } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { SelectBasicExampleComponent } from './basic.example';
import { SelectFormsExampleComponent } from './forms.example';
import { SelectGroupsExampleComponent } from './groups.example';
import { SelectLoadingExampleComponent } from './loading.example';
import { SelectStatesExampleComponent } from './states.example';
import { SelectTemplatesExampleComponent } from './templates.example';

const EXAMPLES: readonly [name: string, type: Type<unknown>][] = [
  ['basic', SelectBasicExampleComponent],
  ['groups', SelectGroupsExampleComponent],
  ['templates', SelectTemplatesExampleComponent],
  ['loading', SelectLoadingExampleComponent],
  ['states', SelectStatesExampleComponent],
  ['forms', SelectFormsExampleComponent],
];

const triggers = (element: Element): HTMLElement[] =>
  Array.from(element.querySelectorAll<HTMLElement>('.arn-select-trigger'));
const textOf = (element: Element | null | undefined): string =>
  (element?.textContent ?? '').replace(/\s+/g, ' ').trim();

async function click(element: Element | null | undefined): Promise<void> {
  if (!element) {
    throw new Error('Nothing to click');
  }

  await userEvent.click(element);
}

/** Opens the select with the mouse and picks the option that starts with the text. */
async function pick(
  fixture: ComponentFixture<unknown>,
  trigger: HTMLElement | undefined,
  label: string,
): Promise<void> {
  await click(trigger);
  await fixture.whenStable();

  const option = Array.from(document.querySelectorAll('[role=option]')).find((element) =>
    textOf(element).startsWith(label),
  );

  await click(option);
  await fixture.whenStable();
}

describe('Select examples', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('basic: shows the name, gives the id', async () => {
    const { element, fixture } = await renderExample(SelectBasicExampleComponent);

    expect(textOf(element.querySelector('.state'))).toBe('cityId: null');
    await pick(fixture, triggers(element)[0], 'Izmir');
    expect(textOf(triggers(element)[0])).toBe('Izmir');
    expect(textOf(element.querySelector('.state'))).toBe('cityId: 35');
  });

  it('groups: two headings, the sold out product is disabled', async () => {
    const { element, fixture } = await renderExample(SelectGroupsExampleComponent);

    await click(triggers(element)[0]);
    await fixture.whenStable();
    expect(Array.from(document.querySelectorAll('.arn-select-group-label'), textOf)).toEqual([
      'Fruit',
      'Vegetable',
    ]);
    expect(textOf(document.querySelector('[role=option][aria-disabled=true]'))).toBe('Banana');
    await userEvent.keyboard('{Escape}');
  });

  it('templates: both are used', async () => {
    const { element, fixture } = await renderExample(SelectTemplatesExampleComponent);

    await pick(fixture, triggers(element)[0], 'Grace Hopper');
    expect(textOf(triggers(element)[0])).toBe('Grace Hopper (Editor)');
  });

  it('loading: the label of the value comes with the options; it can be cleared', async () => {
    const { element, fixture } = await renderExample(SelectLoadingExampleComponent);

    expect(textOf(triggers(element)[0])).toBe('Choose a country');
    await click(element.querySelector('.load'));
    await vi.waitFor(() => {
      expect(textOf(triggers(element)[0])).toBe('Turkey');
    }, 4000);
    await click(element.querySelector('.arn-select-clear'));
    await fixture.whenStable();
    expect(textOf(triggers(element)[0])).toBe('Choose a country');
  });

  it('loading: opening it loads, with a spinner in the button and one in the panel', async () => {
    const { element, fixture } = await renderExample(SelectLoadingExampleComponent);

    expect(element.querySelector('.arn-select-spinner')).toBeNull();
    await click(triggers(element)[0]);
    await fixture.whenStable();
    expect(element.querySelector('.arn-select-trigger .arn-select-spinner')).not.toBeNull();
    expect(document.querySelector('.arn-select-status .arn-select-spinner')).not.toBeNull();
    await vi.waitFor(() => {
      expect(document.querySelectorAll('[role=option]')).toHaveLength(3);
    }, 4000);
    expect(document.querySelector('.arn-select-spinner')).toBeNull();
    await userEvent.keyboard('{Escape}');
  });

  it('forms: each path writes its value; the error comes after leaving', async () => {
    const { element, fixture } = await renderExample(SelectFormsExampleComponent);
    const [size, color, wrap] = triggers(element);

    size?.focus();
    size?.blur();
    await fixture.whenStable();
    expect(size?.getAttribute('aria-invalid')).toBe('true');
    expect(textOf(element.querySelector('.arn-field-error'))).toBe('Choose a size.');
    await pick(fixture, size, 'M');
    await pick(fixture, color, 'White');
    await pick(fixture, wrap, 'Gift wrap');
    expect(element.querySelector('.arn-field-error')).toBeNull();
    expect(textOf(element.querySelector('.state'))).toBe(
      'size: M, color: White, wrapping: Gift wrap',
    );
  });

  for (const [name, type] of EXAMPLES) {
    for (const mode of A11Y_MODES) {
      it(`${name}: no axe violations in ${mode.name} mode, closed and open`, async () => {
        const { element, fixture } = await renderExample(type, mode.config);

        await expectNoA11yViolations(element);
        await click(triggers(element)[0]);
        await fixture.whenStable();
        await expectNoA11yViolations(document.body);
        await userEvent.keyboard('{Escape}');
      });
    }
  }
});

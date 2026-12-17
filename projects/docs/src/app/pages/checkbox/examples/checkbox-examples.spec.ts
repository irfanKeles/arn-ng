import type { Type } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { CheckboxBasicExampleComponent } from './basic.example';
import { CheckboxFieldExampleComponent } from './field.example';
import { CheckboxFormsExampleComponent } from './forms.example';
import { CheckboxSelectAllExampleComponent } from './select-all.example';
import { CheckboxStatesExampleComponent } from './states.example';

const EXAMPLES: readonly [name: string, type: Type<unknown>][] = [
  ['basic', CheckboxBasicExampleComponent],
  ['states', CheckboxStatesExampleComponent],
  ['select-all', CheckboxSelectAllExampleComponent],
  ['field', CheckboxFieldExampleComponent],
  ['forms', CheckboxFormsExampleComponent],
];

function boxes(element: Element): HTMLInputElement[] {
  return Array.from(element.querySelectorAll<HTMLInputElement>('.arn-checkbox-input'));
}

function one<T extends Element>(list: readonly T[], index: number): T {
  const found = list[index];

  if (!found) {
    throw new Error(`Expected item ${String(index)}`);
  }

  return found;
}

function state(element: Element): string {
  return element.querySelector('.state')?.textContent.trim() ?? '';
}

describe('Checkbox examples', () => {
  afterEach(() => {
    resetDocument(document);
  });

  it('basic: a click on the text toggles the box and the text follows (OnPush)', async () => {
    const { element, fixture } = await renderExample(CheckboxBasicExampleComponent);

    expect(state(element)).toBe('Not accepted yet');

    await userEvent.click(one(Array.from(element.querySelectorAll('label')), 0));
    await fixture.whenStable();

    expect([one(boxes(element), 0).checked, state(element)]).toEqual([true, 'Accepted']);
  });

  it('states: mixed is the native mixed state; read-only does not change on a click', async () => {
    const { element, fixture } = await renderExample(CheckboxStatesExampleComponent);
    const list = boxes(element);
    const readonly = one(list, 5);

    expect(list.map((box) => [box.checked, box.indeterminate, box.disabled])).toEqual([
      [false, false, false],
      [true, false, false],
      [false, true, false],
      [false, false, true],
      [true, false, true],
      [true, false, false],
    ]);

    await userEvent.click(readonly);
    await fixture.whenStable();

    expect([readonly.checked, readonly.getAttribute('aria-readonly')]).toEqual([true, 'true']);
  });

  it('select all: some, all, none; the native mixed state follows', async () => {
    const { element, fixture } = await renderExample(CheckboxSelectAllExampleComponent);
    const all = one(boxes(element), 0);
    const look = (): [boolean, boolean, boolean[]] => [
      all.checked,
      all.indeterminate,
      boxes(element)
        .slice(1)
        .map((box) => box.checked),
    ];

    expect(look()).toEqual([false, true, [true, false, false]]);

    await userEvent.click(all);
    await fixture.whenStable();
    expect(look()).toEqual([true, false, [true, true, true]]);

    await userEvent.click(all);
    await fixture.whenStable();
    expect(look()).toEqual([false, false, [false, false, false]]);
  });

  it('field: the box before the label and the hint under the label, from arn-field alone', async () => {
    const { element } = await renderExample(CheckboxFieldExampleComponent);
    const rect = (selector: string): DOMRect => {
      const found = element.querySelector(selector);

      if (!found) {
        throw new Error(`Expected ${selector}`);
      }

      return found.getBoundingClientRect();
    };
    const box = rect('arn-checkbox');
    const label = rect('.arn-field-label');
    const hint = rect('.arn-field-hint');

    expect({
      beside: box.right <= label.left && box.top < label.bottom,
      hintUnderLabel: hint.left === label.left && hint.top >= label.bottom,
    }).toEqual({ beside: true, hintUnderLabel: true });
  });

  it('field: checked, then unchecked shows the error and aria-invalid="true"', async () => {
    const { element, fixture } = await renderExample(CheckboxFieldExampleComponent);
    const box = one(boxes(element), 0);

    expect(element.querySelector('.arn-field-required')).not.toBeNull();
    expect(element.querySelector('label')?.htmlFor).toBe(box.id);

    await userEvent.click(box);
    await userEvent.click(box);
    box.blur();
    await fixture.whenStable();

    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(element.querySelector('.arn-field-error')?.textContent.trim()).toBe(
      'Accept the terms to continue.',
    );
    expect(box.getAttribute('aria-describedby')).toBe(
      element.querySelector('.arn-field-error')?.id,
    );

    await userEvent.click(box);
    box.blur();
    await fixture.whenStable();

    expect([box.getAttribute('aria-invalid'), element.querySelector('.arn-field-error')]).toEqual([
      'false',
      null,
    ]);
  });

  it('forms: each path writes its value, shown in the OnPush template', async () => {
    const { element, fixture } = await renderExample(CheckboxFormsExampleComponent);

    expect(state(element)).toBe('newsletter: true, updates: false, tips: false');

    for (const box of boxes(element)) {
      await userEvent.click(box);
    }

    await fixture.whenStable();

    expect(state(element)).toBe('newsletter: false, updates: true, tips: true');
  });

  for (const [name, type] of EXAMPLES) {
    for (const mode of A11Y_MODES) {
      it(`${name}: no axe violations in ${mode.name} mode`, async () => {
        const { element } = await renderExample(type, mode.config);

        await expectNoA11yViolations(element);
      });
    }
  }
});

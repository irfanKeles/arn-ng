import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { FormControl } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { provideArn } from '@arn-ng/ui/core';
import { page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { FieldPageComponent } from '../field-page.component';
import { FieldBasicExampleComponent } from './basic.example';
import { FieldErrorsExampleComponent } from './errors.example';
import { FieldFormsExampleComponent } from './forms.example';
import { FieldGroupExampleComponent } from './group.example';
import { FieldStatesExampleComponent } from './states.example';

const EXAMPLES: readonly [name: string, type: Type<unknown>][] = [
  ['basic', FieldBasicExampleComponent],
  ['errors', FieldErrorsExampleComponent],
  ['forms', FieldFormsExampleComponent],
  ['states', FieldStatesExampleComponent],
  ['group', FieldGroupExampleComponent],
];

function all(element: Element, selector: string): HTMLElement[] {
  return Array.from(element.querySelectorAll<HTMLElement>(selector));
}

function one(element: Element, selector: string): HTMLElement {
  const found = element.querySelector<HTMLElement>(selector);

  if (!found) {
    throw new Error(`Expected ${selector}`);
  }

  return found;
}

/** Each field's label points at its control and the control is described by the hint. */
function expectLinked(element: Element): void {
  for (const field of all(element, 'arn-field')) {
    const control = one(field, '.arn-input');
    const label = one(field, 'label') as HTMLLabelElement;

    expect(control.id).not.toBe('');
    expect(label.htmlFor).toBe(control.id);
    expect(control.getAttribute('aria-describedby')).toBe(one(field, '.arn-field-hint').id);
  }
}

describe('Field examples', () => {
  afterEach(() => {
    resetDocument(document);
  });

  describe('basic', () => {
    it('links the labels and the hints; the required one has a decorative *', async () => {
      const { element } = await renderExample(FieldBasicExampleComponent);
      const stars = all(element, '.arn-field-required');

      expectLinked(element);
      expect(stars).toHaveLength(1);
      expect(stars[0]?.getAttribute('aria-hidden')).toBe('true');
      expect(one(element, 'textarea').getAttribute('aria-describedby')).not.toBeNull();
    });
  });

  describe('errors', () => {
    it('shows the error once the empty field is left, then reset() brings back the hint and aria-invalid="false"', async () => {
      const { element, fixture } = await renderExample(FieldErrorsExampleComponent);
      const input = one(element, 'input') as HTMLInputElement;

      expect(input.getAttribute('aria-invalid')).toBe('false');

      await userEvent.click(input);
      await userEvent.keyboard('a{Backspace}');
      input.blur();
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe(one(element, '.arn-field-error').id);
      expect(one(element, '.arn-field-error').textContent).toContain('Enter your email address');

      await userEvent.click(one(element, 'button'));
      await fixture.whenStable();

      expect(input.matches(':user-invalid')).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(input.getAttribute('aria-describedby')).toBe(one(element, '.arn-field-hint').id);
      expect(getComputedStyle(input).borderTopColor).not.toBe(
        getComputedStyle(one(element, '.arn-field-required')).color,
      );
    });
  });

  describe('errors: a change by code, with no template event', () => {
    // OnPush, two mechanisms. aria-invalid: the field follows the control's public events itself
    // (projects/ui/field/src/field.form-state.spec.ts). The error element (@if in the example's
    // template): the view refreshes because the form directive's status classes read the control's
    // touched and status signals (AbstractControlStatus, @angular/forms 22.2.6, 22.3.3). Internal; this
    // test locks it, so a change in Angular shows here first.
    function later(change: () => void): Promise<void> {
      return new Promise((resolve) => {
        setTimeout(() => {
          change();
          resolve();
        });
      });
    }

    it('markAsTouched() in a timer shows the error; reset() in a timer brings back the hint', async () => {
      const { element, fixture } = await renderExample(FieldErrorsExampleComponent);
      const { email } = fixture.componentInstance as unknown as { email: FormControl<string> };
      const input = one(element, 'input') as HTMLInputElement;

      expect(input.getAttribute('aria-invalid')).toBe('false');

      await later(() => {
        email.markAsTouched();
      });
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(one(element, '.arn-field-error').textContent).toContain('Enter your email address');
      expect(element.querySelector('.arn-field-hint')).toBeNull();

      await later(() => {
        email.reset();
      });
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(element.querySelector('.arn-field-error')).toBeNull();
      expect(input.getAttribute('aria-describedby')).toBe(one(element, '.arn-field-hint').id);
    });
  });

  describe('forms', () => {
    it('signal forms: the schema writes required (the * shows) and the error follows touched', async () => {
      const { element, fixture } = await renderExample(FieldFormsExampleComponent);
      const input = one(element, 'input') as HTMLInputElement;

      expect(input.required).toBe(true);
      expect(element.querySelector('.arn-field-required')).not.toBeNull();

      input.focus();
      input.blur();
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe(one(element, '.arn-field-error').id);
    });
  });

  describe('states', () => {
    it('dims the label of the disabled field only', async () => {
      const { element } = await renderExample(FieldStatesExampleComponent);
      const [disabled, readonly] = all(element, 'arn-field');

      expectLinked(element);
      expect(disabled?.hasAttribute('data-disabled')).toBe(true);
      expect(readonly?.hasAttribute('data-disabled')).toBe(false);
      expect(getComputedStyle(one(disabled ?? element, 'label')).opacity).toBe('0.5');
      expect(getComputedStyle(one(readonly ?? element, 'label')).opacity).toBe('1');
    });
  });

  describe('group', () => {
    it('points the label at the input inside the group and says what the addon means in the hint', async () => {
      const { element } = await renderExample(FieldGroupExampleComponent);

      expectLinked(element);

      for (const group of all(element, 'arn-input-group')) {
        expect(group.hasAttribute('role')).toBe(false);
        expect(group.hasAttribute('aria-describedby')).toBe(false);
      }

      expect(all(element, '.arn-field-hint').map((hint) => hint.textContent)).toEqual([
        expect.stringContaining('TRY') as string,
        expect.stringContaining('https://') as string,
      ]);
    });
  });

  describe('preview width', () => {
    it('gives the five examples the same width on a desktop screen', async () => {
      await page.viewport(1280, 800);

      try {
        TestBed.configureTestingModule({
          providers: [provideRouter([]), provideArn({ applyToDocument: true })],
        });

        const fixture = TestBed.createComponent(FieldPageComponent);

        await fixture.whenStable();

        const widths = all(
          fixture.nativeElement as HTMLElement,
          '.docs-example-demo .field-stack',
        ).map((stack) => stack.getBoundingClientRect().width);

        expect(widths.length).toBe(EXAMPLES.length);
        expect(widths).toEqual(widths.map(() => 20 * 16));
      } finally {
        await page.viewport(800, 600);
      }
    });
  });

  for (const [name, type] of EXAMPLES) {
    describe(`${name}: accessibility`, () => {
      for (const mode of A11Y_MODES) {
        it(`has no violations in ${mode.name} mode`, async () => {
          const { element } = await renderExample(type, mode.config);

          await expectNoA11yViolations(element);
        });
      }
    });
  }
});

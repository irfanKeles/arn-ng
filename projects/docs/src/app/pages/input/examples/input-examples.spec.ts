import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideArn } from '@arn-ng/ui/core';
import { page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { InputPageComponent } from '../input-page.component';
import { InputFieldExampleComponent } from './field.example';
import { InputFormsExampleComponent } from './forms.example';
import { InputSizesExampleComponent } from './sizes.example';
import { InputStatesExampleComponent } from './states.example';
import { InputTypesExampleComponent } from './types.example';
import { InputVariantsExampleComponent } from './variants.example';

/** Every element the example styles as an input, in document order. */
function fields(element: Element): (HTMLInputElement | HTMLTextAreaElement)[] {
  return Array.from(element.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.arn-input'));
}

function byId(element: Element, id: string): HTMLInputElement {
  const found = element.querySelector<HTMLInputElement>(`#${id}`);

  if (!found) {
    throw new Error(`Expected #${id}`);
  }

  return found;
}

const EXAMPLES: readonly [name: string, type: Type<unknown>][] = [
  ['variants', InputVariantsExampleComponent],
  ['sizes', InputSizesExampleComponent],
  ['states', InputStatesExampleComponent],
  ['types', InputTypesExampleComponent],
  ['field', InputFieldExampleComponent],
  ['forms', InputFormsExampleComponent],
];

describe('Input examples', () => {
  afterEach(() => {
    resetDocument(document);
  });

  describe('variants', () => {
    it('shows an outline field, a filled one, a filled read-only one (dashed) and a textarea', async () => {
      const { element } = await renderExample(InputVariantsExampleComponent);

      expect(
        fields(element).map((field) => [
          field.getAttribute('data-variant'),
          field.readOnly,
          getComputedStyle(field).borderTopStyle,
        ]),
      ).toEqual([
        ['outline', false, 'solid'],
        ['filled', false, 'solid'],
        ['filled', true, 'dashed'],
        ['filled', false, 'solid'],
      ]);
    });
  });

  describe('sizes', () => {
    it('shows the five sizes, each taller than the one before, all named', async () => {
      const { element } = await renderExample(InputSizesExampleComponent);
      const all = fields(element);
      const heights = all.map((field) => field.getBoundingClientRect().height);

      expect(all.map((field) => field.getAttribute('data-size'))).toEqual([
        'xs',
        'sm',
        'md',
        'lg',
        'xl',
      ]);
      expect(new Set(heights).size).toBe(5);
      expect(heights).toEqual([...heights].sort((a, b) => a - b));
      expect(all.every((field) => field.getAttribute('aria-label'))).toBe(true);
    });

    it('keeps the smallest one at 24px in compact density', async () => {
      const { element } = await renderExample(InputSizesExampleComponent, { density: 'compact' });

      expect(fields(element)[0]?.getBoundingClientRect().height).toBe(24);
    });
  });

  describe('states', () => {
    it('shows a disabled, a read-only and an invalid field with its error linked', async () => {
      const { element } = await renderExample(InputStatesExampleComponent);
      const invalid = byId(element, 'states-invalid');

      expect(byId(element, 'states-disabled').disabled).toBe(true);
      expect(byId(element, 'states-readonly').readOnly).toBe(true);
      expect(invalid.getAttribute('aria-invalid')).toBe('true');
      expect(byId(element, invalid.getAttribute('aria-describedby') ?? '').textContent).toContain(
        'Enter an email address',
      );
    });
  });

  describe('types', () => {
    it('shows text, email, password, search and a textarea that keeps its content', async () => {
      const { element } = await renderExample(InputTypesExampleComponent);
      const all = fields(element);

      expect(
        all.map((field) => (field instanceof HTMLTextAreaElement ? 'textarea' : field.type)),
      ).toEqual(['text', 'email', 'password', 'search', 'textarea']);
      expect(byId(element, 'types-notes').value).toBe('The field grows with its text.');
    });
  });

  describe('field', () => {
    it('links the hint and the error, marks the asterisk decorative and the field required', async () => {
      const { element } = await renderExample(InputFieldExampleComponent);

      for (const field of fields(element)) {
        expect(field.required).toBe(true);
        expect(element.querySelector(`label[for="${field.id}"]`)).not.toBeNull();
        expect(
          element.querySelector(`#${field.getAttribute('aria-describedby') ?? ''}`),
        ).not.toBeNull();
      }

      const stars = Array.from(element.querySelectorAll('.required'));

      expect(stars.length).toBe(2);
      expect(stars.every((star) => star.getAttribute('aria-hidden') === 'true')).toBe(true);
      expect(byId(element, 'field-email').getAttribute('aria-invalid')).toBe('true');
      expect(byId(element, 'field-project').getAttribute('autocomplete')).toBe('off');
    });
  });

  describe('forms', () => {
    it('shows the error with aria-invalid once the empty required field is left, and drops it when filled', async () => {
      const { fixture, element } = await renderExample(InputFormsExampleComponent);
      const input = byId(element, 'forms-email');

      expect(input.required).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(input.getAttribute('aria-describedby')).toBe('forms-email-hint');

      input.focus();
      input.blur();
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toBe('forms-email-error');
      expect(byId(element, 'forms-email-error').textContent).toContain('Enter your email address.');

      await userEvent.fill(input, 'ada@example.com');
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(element.querySelector('#forms-email-error')).toBeNull();
    });
  });

  describe('preview width', () => {
    it('gives the six examples the same field width on a desktop screen', async () => {
      await page.viewport(1280, 800);

      try {
        TestBed.configureTestingModule({
          providers: [provideRouter([]), provideArn({ applyToDocument: true })],
        });

        const fixture = TestBed.createComponent(InputPageComponent);

        await fixture.whenStable();

        const element = fixture.nativeElement as HTMLElement;
        const widths = Array.from(
          element.querySelectorAll('.docs-example-demo .input-stack'),
          (stack) => stack.getBoundingClientRect().width,
        );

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

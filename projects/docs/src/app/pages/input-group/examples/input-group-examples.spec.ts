import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideArn } from '@arn-ng/ui/core';
import { page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { resetDocument } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { InputGroupPageComponent } from '../input-group-page.component';
import { InputGroupAddonExampleComponent } from './addon.example';
import { InputGroupBasicExampleComponent } from './basic.example';
import { InputGroupClearExampleComponent } from './clear.example';
import { InputGroupIconsExampleComponent } from './icons.example';
import { InputGroupInvalidExampleComponent } from './invalid.example';
import { CHECK_MS, InputGroupLoadingExampleComponent } from './loading.example';
import { InputGroupPasswordExampleComponent } from './password.example';
import passwordCss from './password.example.css?source' with { loader: 'text' };
import { InputGroupRtlExampleComponent } from './rtl.example';
import { InputGroupSizesExampleComponent } from './sizes.example';
import { InputGroupStatesExampleComponent } from './states.example';
import { InputGroupVariantsExampleComponent } from './variants.example';
import { openExampleCode } from '../../../testing/example-card';

function byId(element: Element, id: string): HTMLInputElement {
  const found = element.querySelector<HTMLInputElement>(`#${id}`);

  if (!found) {
    throw new Error(`Expected #${id}`);
  }

  return found;
}

function find<T extends Element>(element: Element, selector: string, type: new () => T): T {
  const found = element.querySelector(selector);

  if (!(found instanceof type)) {
    throw new Error(`Expected ${selector}`);
  }

  return found;
}

const groups = (element: Element): HTMLElement[] =>
  Array.from(element.querySelectorAll<HTMLElement>('arn-input-group'));

/** A CSS color expression as the browser computes it, inside `root`. */
function resolve(root: Element, expression: string): string {
  const probe = document.createElement('span');

  probe.style.color = expression;
  root.appendChild(probe);

  const color = getComputedStyle(probe).color;

  probe.remove();

  return color;
}

const EXAMPLES: readonly [name: string, type: Type<unknown>][] = [
  ['basic', InputGroupBasicExampleComponent],
  ['variants', InputGroupVariantsExampleComponent],
  ['icons', InputGroupIconsExampleComponent],
  ['addon', InputGroupAddonExampleComponent],
  ['password', InputGroupPasswordExampleComponent],
  ['clear', InputGroupClearExampleComponent],
  ['loading', InputGroupLoadingExampleComponent],
  ['invalid', InputGroupInvalidExampleComponent],
  ['states', InputGroupStatesExampleComponent],
  ['sizes', InputGroupSizesExampleComponent],
  ['rtl', InputGroupRtlExampleComponent],
];

describe('Input group examples', () => {
  afterEach(() => {
    resetDocument(document);
  });

  describe('basic', () => {
    it('puts the icon at the start of a labelled field', async () => {
      const { element } = await renderExample(InputGroupBasicExampleComponent);
      const input = byId(element, 'basic-search');
      const icon = find(element, 'arn-input-group > svg', SVGSVGElement);

      expect(element.querySelector('label[for="basic-search"]')).not.toBeNull();
      expect(icon.getAttribute('aria-hidden')).toBe('true');
      expect(icon.getBoundingClientRect().right).toBeLessThanOrEqual(
        input.getBoundingClientRect().left,
      );
    });
  });

  describe('variants', () => {
    it('shows an outline group, a filled one and a filled read-only one, which is dashed', async () => {
      const { element } = await renderExample(InputGroupVariantsExampleComponent);

      expect(
        groups(element).map((group) => [
          group.getAttribute('data-variant'),
          getComputedStyle(group).borderTopStyle,
        ]),
      ).toEqual([
        ['outline', 'solid'],
        ['filled', 'solid'],
        ['filled', 'dashed'],
      ]);
    });
  });

  describe('icons', () => {
    it('places each icon on the side its markup order gives', async () => {
      const { element } = await renderExample(InputGroupIconsExampleComponent);
      const [email, city, meeting] = groups(element);

      if (!email || !city || !meeting) {
        throw new Error('Expected three groups');
      }

      const side = (group: HTMLElement): string[] => {
        const input = group.querySelector('input')?.getBoundingClientRect();

        return Array.from(group.querySelectorAll('svg')).map((icon) =>
          icon.getBoundingClientRect().left < (input?.left ?? 0) ? 'start' : 'end',
        );
      };

      expect([side(email), side(city), side(meeting)]).toEqual([
        ['start'],
        ['end'],
        ['start', 'end'],
      ]);
      expect(
        Array.from(element.querySelectorAll('svg')).every(
          (icon) => icon.getAttribute('aria-hidden') === 'true',
        ),
      ).toBe(true);
    });
  });

  describe('addon', () => {
    it('links each text addon to its input', async () => {
      const { element } = await renderExample(InputGroupAddonExampleComponent);
      const described = (id: string): string =>
        byId(element, byId(element, id).getAttribute('aria-describedby') ?? '').textContent;

      expect([described('addon-site'), described('addon-price')]).toEqual(['https://', 'TRY']);
    });
  });

  describe('password', () => {
    it('shows the password with a toggle that keeps its name', async () => {
      const { fixture, element } = await renderExample(InputGroupPasswordExampleComponent);
      const input = byId(element, 'password-field');
      const button = find(element, 'button', HTMLButtonElement);

      expect([input.type, button.getAttribute('aria-pressed')]).toEqual(['password', 'false']);

      button.click();
      await fixture.whenStable();

      expect([input.type, button.getAttribute('aria-pressed')]).toEqual(['text', 'true']);
      expect(button.getAttribute('aria-label')).toBe('Show password');
      expect(button.getAttribute('aria-controls')).toBe('password-field');
    });

    it("hides Edge's own reveal button with a rule of its own, shown in the CSS option", async () => {
      // A separate rule, not in a selector list: an unknown pseudo-element drops the whole list
      expect(passwordCss).toMatch(/^\.arn-input::-ms-reveal \{\n {2}display: none;\n\}$/m);

      TestBed.configureTestingModule({
        providers: [provideRouter([]), provideArn({ applyToDocument: true })],
      });

      const fixture = TestBed.createComponent(InputGroupPageComponent);

      await fixture.whenStable();

      const card = find(
        fixture.nativeElement as HTMLElement,
        'docs-example:has(docs-input-group-password-example)',
        HTMLElement,
      );

      await openExampleCode(card, () => fixture.whenStable());

      const css = Array.from(card.querySelectorAll('button[aria-pressed]')).find(
        (option) => !option.closest('.docs-example-demo') && option.textContent.trim() === 'CSS',
      );

      if (!(css instanceof HTMLButtonElement)) {
        throw new Error('Expected the CSS option');
      }

      css.click();
      await fixture.whenStable();

      expect(find(card, 'pre', HTMLElement).textContent).toContain(
        '.arn-input::-ms-reveal {\n  display: none;\n}',
      );
    });
  });

  describe('clear', () => {
    it('shows the button with text; clearing empties the field and focuses it', async () => {
      const { fixture, element } = await renderExample(InputGroupClearExampleComponent);
      const input = byId(element, 'clear-filter');

      expect(input.required).toBe(false);
      expect(element.querySelector('button')).toBeNull();

      await userEvent.fill(input, 'badge');
      await fixture.whenStable();

      const button = find(element, 'button', HTMLButtonElement);

      expect(button.getAttribute('aria-label')).toBe('Clear filter');

      await userEvent.click(button);
      await fixture.whenStable();

      expect(input.value).toBe('');
      expect(document.activeElement).toBe(input);
      expect(element.querySelector('button')).toBeNull();
    });
  });

  describe('loading', () => {
    it('marks the input busy and shows the spinner while it checks, then says the result', async () => {
      const { fixture, element } = await renderExample(InputGroupLoadingExampleComponent);
      const input = byId(element, 'loading-username');
      const status = byId(element, 'loading-status');

      expect(status.getAttribute('role')).toBe('status');
      expect(input.getAttribute('aria-describedby')).toBe('loading-status');

      await userEvent.fill(input, 'ada');
      await fixture.whenStable();

      expect(input.getAttribute('aria-busy')).toBe('true');
      expect(element.querySelector('.arn-input-group-spinner')).not.toBeNull();
      expect(status.textContent).toContain('Checking the name');

      // No fixed wait: the check ends after CHECK_MS; a slow CI machine gets up to ten times that
      await expect
        .poll(() => input.hasAttribute('aria-busy'), { timeout: CHECK_MS * 10, interval: 50 })
        .toBe(false);
      await fixture.whenStable();

      expect(input.hasAttribute('aria-busy')).toBe(false);
      expect(element.querySelector('.arn-input-group-spinner')).toBeNull();
      expect(status.textContent).toContain('ada is available.');
    });
  });

  describe('invalid', () => {
    it('binds aria-invalid to "true" or "false" and shows the linked error', async () => {
      const { fixture, element } = await renderExample(InputGroupInvalidExampleComponent);
      const input = byId(element, 'invalid-email');

      expect(input.required).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('false');

      input.focus();
      input.blur();
      await fixture.whenStable();

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(byId(element, input.getAttribute('aria-describedby') ?? '').textContent).toContain(
        'Enter your email address.',
      );
    });

    it('after the user edits and Reset empties it, :user-invalid stays on and the look is normal', async () => {
      const { fixture, element } = await renderExample(InputGroupInvalidExampleComponent);
      const input = byId(element, 'invalid-email');
      const group = find(element, 'arn-input-group', HTMLElement);
      const reset = find(element, 'button', HTMLButtonElement);

      // The keyboard only: a click would leave the pointer on the group, and its hover color
      input.focus();
      await userEvent.keyboard('ada@example.com');
      input.blur();
      await userEvent.unhover(group);
      await fixture.whenStable();

      reset.click();
      await fixture.whenStable();

      expect(input.value).toBe('');
      expect(input.matches(':user-invalid')).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('false');
      expect(getComputedStyle(group).borderTopColor).toBe(resolve(element, 'var(--arn-input)'));
    });
  });

  describe('states', () => {
    it('shows a disabled group with its button disabled and a read-only one with its addon linked', async () => {
      const { element } = await renderExample(InputGroupStatesExampleComponent);
      const [disabled, readonly] = groups(element);

      expect(byId(element, 'states-disabled').disabled).toBe(true);
      expect(disabled?.querySelector('button')?.disabled).toBe(true);
      expect(getComputedStyle(disabled ?? element).opacity).toBe('0.5');
      expect(byId(element, 'states-readonly').readOnly).toBe(true);
      expect(getComputedStyle(readonly ?? element).backgroundColor).toBe(
        resolve(element, 'var(--arn-muted)'),
      );
      expect(
        byId(element, byId(element, 'states-readonly').getAttribute('aria-describedby') ?? '')
          .textContent,
      ).toBe('TRY');
    });
  });

  describe('sizes', () => {
    it('shows the five sizes, each taller than the one before, all named', async () => {
      const { element } = await renderExample(InputGroupSizesExampleComponent);
      const all = groups(element);
      const heights = all.map((group) => group.getBoundingClientRect().height);

      expect(all.map((group) => group.getAttribute('data-size'))).toEqual([
        'xs',
        'sm',
        'md',
        'lg',
        'xl',
      ]);
      expect(new Set(heights).size).toBe(5);
      expect(heights).toEqual([...heights].sort((a, b) => a - b));
      expect(
        Array.from(element.querySelectorAll('input, button')).every((control) =>
          control.getAttribute('aria-label'),
        ),
      ).toBe(true);
    });

    it('keeps the smallest one at 24px in compact density, its button too', async () => {
      const { element } = await renderExample(InputGroupSizesExampleComponent, {
        density: 'compact',
      });
      const [xs] = groups(element);

      expect(xs?.getBoundingClientRect().height).toBe(24);
      expect(xs?.querySelector('button')?.getBoundingClientRect().height).toBe(24);
    });
  });

  describe('rtl', () => {
    it('puts the start on the right and mirrors the arrow', async () => {
      const { element } = await renderExample(InputGroupRtlExampleComponent);
      const input = byId(element, 'rtl-search');
      const icon = find(element, 'arn-input-group > svg', SVGSVGElement);

      expect(icon.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        input.getBoundingClientRect().right,
      );
      expect(element.querySelector('button svg.arn-rtl-mirror')).not.toBeNull();
    });
  });

  describe('preview width', () => {
    it('gives the ten examples the same width on a desktop screen', async () => {
      await page.viewport(1280, 800);

      try {
        TestBed.configureTestingModule({
          providers: [provideRouter([]), provideArn({ applyToDocument: true })],
        });

        const fixture = TestBed.createComponent(InputGroupPageComponent);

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

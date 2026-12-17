import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import checkboxCss from '../../../../../ui/checkbox/src/checkbox.css?source' with {
  loader: 'text',
};
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks } from '../../api/testing/css-fallbacks';
import { expectApiMatchesComponent } from '../../api/testing/expect-api';
import { componentTokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { exampleOptions } from '../../testing/example-card';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import {
  CHECKBOX_HOOKS,
  CHECKBOX_INPUTS,
  CHECKBOX_KEYS,
  CHECKBOX_METHODS,
  CHECKBOX_OUTPUTS,
  CHECKBOX_TOKENS,
} from './checkbox.api';
import { CheckboxPageComponent, LINT_CODE } from './checkbox-page.component';

describe('CheckboxPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<CheckboxPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(CheckboxPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  async function create(): Promise<HTMLElement> {
    return (await render()).element;
  }

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const element = await create();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Checkbox');
      expect(element.classList.contains('docs-page')).toBe(true);
    });

    it('lists its sections in the order of the component page template', async () => {
      await create();

      expect(
        TestBed.inject(DocsTocService)
          .sections()
          .map((section) => section.id()),
      ).toEqual([
        'import',
        'basic',
        'states',
        'select-all',
        'in-a-field',
        'forms',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist, among them Field and Accessibility', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);

      for (const href of ['/field', '/accessibility']) {
        expect([href, element.querySelector(`a[href="${href}"]`) !== null]).toEqual([href, true]);
      }
    });

    it('states the decided facts and the measured limits', async () => {
      const element = await create();
      const facts: [section: string, fact: string][] = [
        ['import', 'A <label for> pointing at an id on <arn-checkbox> does not work'],
        ['states', 'it is not part of the form value'],
        ['states', 'the mouse, Space and its label do not change it'],
        [
          'in-a-field',
          'with Validators.requiredTrue and no required in the template, an unchecked box is invalid but not red outside a field',
        ],
        [
          'in-a-field',
          'with a template required alone, an unchecked box is valid in the form but red outside a field',
        ],
        [
          'in-a-field',
          'the box before the label, the hint or the error under the label, with no CSS of yours',
        ],
        [
          'in-a-field',
          'The box must be a direct child of <arn-field>: wrapped in another element, it falls under the label.',
        ],
        ['in-a-field', 'grid-template-columns: minmax(0, 1fr)'],
        ['forms', 'A classic reset gives null, which shows an empty box.'],
        ['forms', 'and on a change while it is not focused'],
        ['forms', 'an unchecked box (false) is valid'],
        ['forms', 'with ngModel there is no template requiredTrue'],
        ['forms', 'Pass Validators.required itself, not a function that calls it'],
        ['forms', 'also leaves a required attribute on the <arn-checkbox> element itself'],
        ['accessibility', 'with its default options it reports a <label> that wraps one'],
        ['accessibility', 'and a label with no control is still reported'],
        ['api', 'There is one size (1rem)'],
      ];

      for (const [id, fact] of facts) {
        const section = text(query(element, `docs-section:has(#${id})`));

        expect([id, fact, section.includes(fact)]).toEqual([id, fact, true]);
      }
    });
  });

  describe('examples', () => {
    it('shows five examples, each with HTML, TS and CSS options', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-CHECKBOX-BASIC-EXAMPLE',
        'DOCS-CHECKBOX-STATES-EXAMPLE',
        'DOCS-CHECKBOX-SELECT-ALL-EXAMPLE',
        'DOCS-CHECKBOX-FIELD-EXAMPLE',
        'DOCS-CHECKBOX-FORMS-EXAMPLE',
      ]);

      for (const example of examples) {
        expect(await exampleOptions(example, () => fixture.whenStable())).toEqual([
          'HTML',
          'TS',
          'CSS',
        ]);
      }
    });
  });

  describe('Accessibility', () => {
    it('has the keyboard table with Tab, Shift + Tab and Space', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');
      const keys = Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(keys).toEqual(CHECKBOX_KEYS.rows.map((row) => row.name));
      expect(keys).toEqual(['Tab', 'Shift + Tab', 'Space']);
    });

    it('shows the angular-eslint setting that links a label around arn-checkbox', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');
      const blocks = Array.from(section.querySelectorAll('docs-code-block'));

      expect(LINT_CODE).toContain("'@angular-eslint/template/label-has-associated-control'");
      expect(LINT_CODE).toContain("{ controlComponents: ['arn-checkbox'] }");
      expect(
        blocks.map((block) => text(block).includes("controlComponents: ['arn-checkbox']")),
      ).toEqual([true]);
    });
  });

  describe('API and Styling', () => {
    it('documents exactly the inputs and outputs of ArnCheckbox', () => {
      expectApiMatchesComponent(ArnCheckbox, {
        inputs: CHECKBOX_INPUTS,
        outputs: CHECKBOX_OUTPUTS,
      });
    });

    it('documents focus() as the only public method', () => {
      expect(CHECKBOX_METHODS.map((method) => method.name)).toEqual(['focus']);
      expect(typeof ArnCheckbox.prototype.focus).toBe('function');
    });

    it('documents exactly the --arn-checkbox-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(checkboxCss);

      expect(
        componentTokenMismatches(CHECKBOX_TOKENS, sheet, (name) =>
          name.startsWith('--arn-checkbox-'),
        ),
      ).toEqual([]);
    });

    it('gives each token, as its default, a fallback the stylesheet really writes', () => {
      expect(
        CHECKBOX_TOKENS.filter(
          (row) => !cssFallbacks(checkboxCss, row.name).includes(row.default),
        ).map(
          (row) =>
            `${row.name}: ${row.default} is not in [${cssFallbacks(checkboxCss, row.name).join(' | ')}]`,
        ),
      ).toEqual([]);
    });

    it('lists every part class and state attribute the stylesheet uses', () => {
      const used = new Set(
        Array.from(
          checkboxCss.matchAll(/\.arn-checkbox[a-z-]*|\[data-[a-z]+\]/g),
          (match) => match[0],
        ),
      );

      // data-disabled is not styled: the stylesheet reads :disabled (a disabled fieldset too).
      // data-field-control is styled by field.css (the field's horizontal layout), not here.
      expect([...used].sort()).toEqual(
        CHECKBOX_HOOKS.rows
          .map((row) => row.name)
          .filter((name) => name !== '[data-disabled]' && name !== "[data-field-control='inline']")
          .sort(),
      );
    });

    it('renders Keyboard, Inputs, Outputs, Methods, CSS tokens and the hooks tables', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );

      expect(captions).toEqual([
        'Keyboard',
        'Inputs',
        'Outputs',
        'Methods',
        'CSS tokens',
        'Part classes and state attributes',
      ]);
    });
  });

  // The library rules are in @layer arn.components and an unlayered rule beats them:
  // the site's own focus rule must skip the box (the component draws its own ring)
  describe('site styles', () => {
    it('does not add the site focus outline to a checkbox', async () => {
      const element = await create();
      const box = query(element, 'docs-checkbox-states-example .arn-checkbox-input');

      box.focus({ focusVisible: true });

      expect(box.matches(':focus-visible')).toBe(true);
      expect(getComputedStyle(box).outlineColor).toBe('rgba(0, 0, 0, 0)');
    });
  });

  describe('layout', () => {
    it('does not make a 320px page scroll sideways', async () => {
      const { fixture, element } = await render();

      await expectNoPageOverflow(element, () => fixture.whenStable());
    });
  });

  describe('accessibility', () => {
    for (const mode of A11Y_MODES) {
      it(`has no violations in ${mode.name} mode`, async () => {
        const { fixture, element } = await render();

        TestBed.inject(ArnConfigService).update(mode.config);
        await fixture.whenStable();

        await expectNoA11yViolations(element);
      });
    }
  });
});

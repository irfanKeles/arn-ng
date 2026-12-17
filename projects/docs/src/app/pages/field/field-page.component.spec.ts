import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import fieldCss from '../../../../../ui/field/src/field.css?source' with { loader: 'text' };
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
  FIELD_HOOKS,
  FIELD_INPUTS,
  FIELD_KEYS,
  FIELD_PARTS,
  FIELD_TOKENS,
  FIELD_WRITES,
} from './field.api';
import { FieldPageComponent } from './field-page.component';
import basicHtml from './examples/basic.example.html?source' with { loader: 'text' };
import errorsHtml from './examples/errors.example.html?source' with { loader: 'text' };
import formsHtml from './examples/forms.example.html?source' with { loader: 'text' };
import groupHtml from './examples/group.example.html?source' with { loader: 'text' };
import statesHtml from './examples/states.example.html?source' with { loader: 'text' };

describe('FieldPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<FieldPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(FieldPageComponent);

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
      expect(text(query(element, 'h1'))).toBe('Field');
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
        'errors',
        'forms',
        'disabled-and-read-only',
        'with-an-input-group',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist, among them Input, Input group and Accessibility', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);

      for (const href of ['/input', '/input-group', '/accessibility']) {
        expect([href, element.querySelector(`a[href="${href}"]`) !== null]).toEqual([href, true]);
      }
    });

    it('states the decided facts: one control by DI, [invalid] owns aria-invalid, the reset', async () => {
      const element = await create();
      const facts: [section: string, fact: string][] = [
        ['import', 'through dependency injection, not by searching the DOM'],
        ['import', 'Outside a field the input works as before.'],
        ['basic', 'it is decoration, hidden from assistive technology'],
        ['errors', 'A disabled control is never invalid.'],
        ['errors', 'An error already known shows while another async check is still running'],
        ['errors', 'a given true or false wins'],
        ['errors', 'With aria-invalid="true" and no error element, the hints still describe'],
        ['errors', 'only a native <form> reset clears it'],
        ['errors', 'With no form directive and no [invalid] the field writes no aria-invalid'],
        ['forms', 'The field reads the state of each, so [invalid] is optional'],
        [
          'forms',
          '#m="ngModel" names the export: it gives the NgModel directive, not the ArnInput',
        ],
        [
          'with-an-input-group',
          "is not read with the field's name: put what it means in the label or in a hint",
        ],
        ['accessibility', 'it is not announced as it appears (no role="alert")'],
        ['accessibility', 'In development mode it warns in the console'],
        [
          'styling',
          'it writes grid-column, and nothing else, on its direct children other than the box',
        ],
        ['styling', 'The box must be a direct child of the field'],
      ];

      for (const [id, fact] of facts) {
        const section = text(query(element, `docs-section:has(#${id})`));

        expect([id, fact, section.includes(fact)]).toEqual([id, fact, true]);
      }
    });

    it('shows no template reference (#ref) in any example: on arnInput it gives the component', () => {
      const sources = { basicHtml, errorsHtml, formsHtml, statesHtml, groupHtml };

      expect(Object.values(sources).every((source) => source.includes('arnInput'))).toBe(true);
      expect(
        Object.entries(sources)
          .filter(([, source]) => /<[^>]*\s#[a-zA-Z]/.test(source))
          .map(([name]) => name),
      ).toEqual([]);
    });
  });

  describe('examples', () => {
    it('shows five examples, each with HTML, TS and CSS options', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-FIELD-BASIC-EXAMPLE',
        'DOCS-FIELD-ERRORS-EXAMPLE',
        'DOCS-FIELD-FORMS-EXAMPLE',
        'DOCS-FIELD-STATES-EXAMPLE',
        'DOCS-FIELD-GROUP-EXAMPLE',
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
    it('has the keyboard table with Tab and Shift + Tab', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');
      const keys = Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(keys).toEqual(FIELD_KEYS.rows.map((row) => row.name));
      expect(keys).toEqual(['Tab', 'Shift + Tab']);
    });
  });

  describe('API and Styling', () => {
    it('documents exactly the inputs of ArnField, and none for the parts', () => {
      expectApiMatchesComponent(ArnField, { inputs: FIELD_INPUTS });
      expectApiMatchesComponent(ArnFieldLabel, { inputs: [] });
      expectApiMatchesComponent(ArnFieldHint, { inputs: [] });
      expectApiMatchesComponent(ArnFieldError, { inputs: [] });
    });

    it('lists the four selectors of the entry point in the Parts table', () => {
      expect(FIELD_PARTS.columns).toEqual(['Selector', 'Exported as', 'What it does']);
      expect(FIELD_PARTS.rows.map((row) => [row.name, row.cells[0]?.text])).toEqual([
        ['arn-field', 'ArnField'],
        ['label[arnFieldLabel]', 'ArnFieldLabel'],
        ['[arnFieldHint]', 'ArnFieldHint'],
        ['[arnFieldError]', 'ArnFieldError'],
      ]);
    });

    it('documents exactly the --arn-field-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(fieldCss);

      expect(
        componentTokenMismatches(FIELD_TOKENS, sheet, (name) => name.startsWith('--arn-field-')),
      ).toEqual([]);
    });

    it('gives each token, as its default, a fallback the stylesheet really writes', () => {
      expect(
        FIELD_TOKENS.filter((row) => !cssFallbacks(fieldCss, row.name).includes(row.default)).map(
          (row) =>
            `${row.name}: ${row.default} is not in [${cssFallbacks(fieldCss, row.name).join(' | ')}]`,
        ),
      ).toEqual([]);
    });

    it('lists every part class and state attribute the stylesheet uses', () => {
      const used = new Set(
        Array.from(
          fieldCss.matchAll(/\.arn-field[a-z-]*|\[data-[a-z-]+(?:='[a-z]+')?\]/g),
          (match) => match[0],
        ),
      );

      expect([...used].sort()).toEqual(
        FIELD_HOOKS.rows
          .map((row) => row.name)
          .filter((name) => name !== '[data-invalid]' && name !== '[data-required]')
          .sort(),
      );
    });

    it('says there are no outputs and no public methods', async () => {
      const section = text(query(await create(), 'docs-section:has(#api)'));

      expect(section).toContain('There are no outputs and no public methods.');
    });

    it('renders Keyboard, Parts, Inputs, What the field writes, CSS tokens and the hooks tables', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );

      expect(captions).toEqual([
        'Keyboard',
        'Parts',
        'Inputs',
        'What the field writes',
        'CSS tokens',
        'Part classes and state attributes',
      ]);
      expect(FIELD_WRITES.rows.map((row) => row.name)).toEqual([
        'id',
        'for',
        'aria-describedby',
        'aria-invalid',
        'id of a hint or an error',
      ]);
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

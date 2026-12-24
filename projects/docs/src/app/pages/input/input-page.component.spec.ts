import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import inputCss from '../../../../../ui/input/src/input.css?source' with { loader: 'text' };
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks } from '../../api/testing/css-fallbacks';
import { expectApiMatchesComponent } from '../../api/testing/expect-api';
import { componentTokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import { DocsTocService } from '../../toc/docs-toc.service';
import {
  INPUT_COLOR_TOKENS,
  INPUT_INPUTS,
  INPUT_KEYS,
  INPUT_NATIVE_ATTRIBUTES,
  INPUT_SIZE_TOKENS,
} from './input.api';
import { InputPageComponent } from './input-page.component';
import { exampleOptions } from '../../testing/example-card';

const ALL_TOKENS = [...INPUT_SIZE_TOKENS, ...INPUT_COLOR_TOKENS];

describe('InputPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<InputPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(InputPageComponent);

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
      expect(text(query(element, 'h1'))).toBe('Input');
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
        'variants',
        'sizes',
        'disabled-read-only-and-invalid',
        'types',
        'label-hint-and-error',
        'forms',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist, among them Accessibility from its Accessibility section', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(
        element.querySelector('docs-section:has(#accessibility) a[href="/accessibility"]'),
      ).not.toBeNull();
    });

    it('says the field is full width and a class of your own narrows it', async () => {
      const section = text(query(await create(), 'docs-section:has(#import)'));

      expect(section).toContain('The field is full width');
      expect(section).toContain('a class of your own is enough');
    });

    it('states the measured form facts: four paths, required attribute, no aria-invalid', async () => {
      const section = text(query(await create(), 'docs-section:has(#forms)'));

      for (const fact of [
        '[formField]',
        '[formControl]',
        'formControlName',
        '[(ngModel)]',
        'Use the required attribute.',
        'Validators.required in TypeScript validates too, but writes nothing to the element.',
        'No form path writes aria-invalid.',
        '[attr.aria-invalid]',
      ]) {
        expect([fact, section.includes(fact)]).toEqual([fact, true]);
      }
    });

    it('marks the required asterisk as decoration and says required tells assistive technology', async () => {
      const element = await create();
      const section = text(query(element, 'docs-section:has(#label-hint-and-error)'));
      const stars = Array.from(element.querySelectorAll('docs-input-field-example .required'));

      expect(section).toContain('the required attribute is what tells assistive technology');
      expect(stars.length).toBeGreaterThan(0);
      expect(stars.every((star) => star.getAttribute('aria-hidden') === 'true')).toBe(true);
    });
  });

  describe('examples', () => {
    it('shows six examples, each with HTML, TS and CSS options', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-INPUT-VARIANTS-EXAMPLE',
        'DOCS-INPUT-SIZES-EXAMPLE',
        'DOCS-INPUT-STATES-EXAMPLE',
        'DOCS-INPUT-TYPES-EXAMPLE',
        'DOCS-INPUT-FIELD-EXAMPLE',
        'DOCS-INPUT-FORMS-EXAMPLE',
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

      expect(keys).toEqual(INPUT_KEYS.rows.map((row) => row.name));
      expect(keys).toEqual(['Tab', 'Shift + Tab']);
    });
  });

  describe('API and Styling', () => {
    it('says where a default comes from: the component default, then the configuration', () => {
      const find = (name: string) => INPUT_INPUTS.find((entry) => entry.name === name);
      const row = (name: string) => ({
        default: find(name)?.default,
        source: [
          find(name)?.description.includes('Not given') ?? false,
          find(name)?.description.includes('of the configuration') ?? false,
        ],
      });
      const cell = (name: string, key: string, fallback: string): boolean =>
        (find(name)?.description.includes(key) ?? false) &&
        (find(name)?.description.includes(fallback) ?? false);

      expect(row('inputSize')).toEqual({
        default: 'undefined',
        source: [true, true],
      });
      expect(cell('inputSize', 'defaults.input.size', 'md by default')).toBe(true);
      expect(row('variant')).toEqual({ default: 'undefined', source: [true, true] });
      expect(cell('variant', 'defaults.input.variant', "'outline'")).toBe(true);
    });

    it('documents exactly the inputs of ArnInput', () => {
      expectApiMatchesComponent(ArnInput, { inputs: INPUT_INPUTS });
    });

    it('documents exactly the --arn-input-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(inputCss);

      expect(
        componentTokenMismatches(ALL_TOKENS, sheet, (name) => name.startsWith('--arn-input-')),
      ).toEqual([]);
    });

    it('gives each token, as its default, a fallback the stylesheet really writes (every size for <size>)', () => {
      const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'];

      expect(
        ALL_TOKENS.flatMap((row) => {
          const written = cssFallbacks(inputCss, row.name);
          const expected = row.default.includes('<size>')
            ? SIZES.map((size) => row.default.replaceAll('<size>', size))
            : [row.default];

          return expected
            .filter((value) => !written.includes(value))
            .map((value) => `${row.name}: ${value} is not in [${written.join(' | ')}]`);
        }),
      ).toEqual([]);
    });

    it('says there are no outputs and no public methods', async () => {
      const section = text(query(await create(), 'docs-section:has(#api)'));

      expect(section).toContain('no outputs and no public methods');
    });

    it('renders Keyboard, Inputs, Native attributes, Size and Color tables', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );
      const api = query(element, 'docs-section:has(#api)');
      const styling = query(element, 'docs-section:has(#styling)');
      const names = (root: HTMLElement): string[] =>
        Array.from(root.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(captions).toEqual(['Keyboard', 'Inputs', 'Native attributes', 'Size', 'Color']);
      expect(names(api)).toEqual([
        ...INPUT_INPUTS.map((row) => row.name),
        ...INPUT_NATIVE_ATTRIBUTES.rows.map((row) => row.name),
      ]);
      expect(names(styling)).toEqual(ALL_TOKENS.map((row) => row.name));
    });
  });

  // The library rules are in @layer arn.components and an unlayered rule beats them:
  // the site's own focus rule must skip the input
  describe('site styles', () => {
    it('does not add the site focus outline to an input', async () => {
      const element = await create();
      const input = query(element, 'docs-input-types-example input');

      input.focus({ focusVisible: true });

      expect(getComputedStyle(input).outlineColor).toBe('rgba(0, 0, 0, 0)');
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

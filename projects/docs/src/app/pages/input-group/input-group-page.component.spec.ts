import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import groupCss from '../../../../../ui/input-group/src/input-group.css?source' with {
  loader: 'text',
};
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
  INPUT_GROUP_COLOR_TOKENS,
  INPUT_GROUP_CONTENT,
  INPUT_GROUP_INPUT_TOKENS,
  INPUT_GROUP_INPUTS,
  INPUT_GROUP_KEYS,
  INPUT_GROUP_MOTION_TOKENS,
  INPUT_GROUP_SIZE_TOKENS,
} from './input-group.api';
import { InputGroupPageComponent } from './input-group-page.component';
import { exampleOptions } from '../../testing/example-card';

const GROUP_TOKENS = [
  ...INPUT_GROUP_SIZE_TOKENS,
  ...INPUT_GROUP_COLOR_TOKENS,
  ...INPUT_GROUP_MOTION_TOKENS,
];

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl'] as const;

/** The inline padding multiplier per size (the <n> of --arn-input-group-padding-inline). */
const PADDING_STEPS = { xs: '2', sm: '2', md: '3', lg: '3', xl: '4' } as const;

/** The defaults a row stands for: one per size where it has <size> or <n>. */
function expandedDefaults(value: string): string[] {
  return value.includes('<size>') || value.includes('<n>')
    ? SIZES.map((size) => value.replaceAll('<size>', size).replaceAll('<n>', PADDING_STEPS[size]))
    : [value];
}

describe('InputGroupPageComponent', () => {
  interface Page {
    fixture: ComponentFixture<InputGroupPageComponent>;
    element: HTMLElement;
  }

  async function render(): Promise<Page> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(InputGroupPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  async function create(): Promise<HTMLElement> {
    return (await render()).element;
  }

  const sheet = (): CSSStyleSheet => {
    const parsed = new CSSStyleSheet();

    parsed.replaceSync(groupCss);

    return parsed;
  };

  afterEach(() => {
    resetDocument(document);
  });

  describe('structure', () => {
    it('has a single top-level heading and carries the page class', async () => {
      const element = await create();

      expect(element.querySelectorAll('h1').length).toBe(1);
      expect(text(query(element, 'h1'))).toBe('Input group');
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
        'variants',
        'icons',
        'text-addon',
        'show-password',
        'clear-button',
        'loading',
        'invalid',
        'disabled-and-read-only',
        'sizes',
        'rtl',
        'accessibility',
        'api',
        'styling',
      ]);
    });

    it('links only to pages that exist: Input, Accessibility and its own Invalid section', async () => {
      const element = await create();

      expect(unknownInternalLinks(element)).toEqual([]);
      expect(element.querySelector('docs-section:has(#import) a[href="/input"]')).not.toBeNull();
      expect(
        element.querySelector('docs-section:has(#accessibility) a[href="/accessibility"]'),
      ).not.toBeNull();
      expect(
        element.querySelector('docs-section:has(#clear-button) a[href="/input-group#invalid"]'),
      ).not.toBeNull();
    });

    it('states the measured reset facts and the cost of binding aria-invalid="false"', async () => {
      const section = text(query(await create(), 'docs-section:has(#invalid)'));

      for (const fact of [
        "Bind [attr.aria-invalid] to 'true' or 'false'",
        'FormControl.reset()',
        'Only a native <form> reset clears it.',
        "the browser's own error look no longer shows on its own",
      ]) {
        expect([fact, section.includes(fact)]).toEqual([fact, true]);
      }
    });

    it('documents the click-to-focus rules and the addon selection cost', async () => {
      const section = text(query(await create(), 'docs-section:has(#accessibility)'));

      expect(section).toContain('A press on the group focuses the input.');
      expect(section).toContain('the text of an addon cannot be selected with the mouse');
      expect(section).toContain('the caret goes to the end of the value');
    });

    it('says the input box covers the gap and the padding, and what of autofill was checked by hand', async () => {
      const section = text(query(await create(), 'docs-section:has(#styling)'));

      expect(section).toContain("The input's box covers the gap next to it");
      expect(section).toContain('with a button at the end it stops before the button');
      expect(section).toContain("The library does not change the browser's autofill color.");
      expect(section).toContain(
        'Checked by hand on Windows with this layout: autofill in Chrome and password autofill in Firefox, in the dark and light themes. Autofill in Edge, Safari on macOS and iOS have not been checked.',
      );
      expect(section).toContain('change them with the tokens');
      expect(section).toContain('not with display: none');
    });

    it("gives the rule for Edge's own reveal button, as a rule of its own, and the hand check in Edge", async () => {
      const section = query(await create(), 'docs-section:has(#show-password)');
      const code = Array.from(
        section.querySelectorAll('docs-code-block pre'),
        (pre) => pre.textContent,
      );

      expect(text(section)).toContain('Edge adds a reveal button of its own to a password field');
      expect(text(section)).toContain('The library adds no such rule.');
      expect(text(section)).toContain(
        "Checked by hand in Edge on Windows: with the rule only the example's own button shows.",
      );
      expect(
        code.some((block) => block.includes('.arn-input-group > .arn-input::-ms-reveal {')),
      ).toBe(true);
    });

    it('recommends ghost action buttons and states the xs outline limit', async () => {
      const element = await create();

      expect(text(query(element, 'docs-section:has(#show-password)'))).toContain('Use ghost');
      expect(text(query(element, 'docs-section:has(#sizes)'))).toContain(
        "at xs an outline button draws its own border over the group's",
      );
    });
  });

  describe('examples', () => {
    it('shows eleven examples, each with HTML, TS and CSS options', async () => {
      const { element, fixture } = await render();
      const examples = Array.from(element.querySelectorAll('docs-example'));

      expect(
        examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
      ).toEqual([
        'DOCS-INPUT-GROUP-BASIC-EXAMPLE',
        'DOCS-INPUT-GROUP-VARIANTS-EXAMPLE',
        'DOCS-INPUT-GROUP-ICONS-EXAMPLE',
        'DOCS-INPUT-GROUP-ADDON-EXAMPLE',
        'DOCS-INPUT-GROUP-PASSWORD-EXAMPLE',
        'DOCS-INPUT-GROUP-CLEAR-EXAMPLE',
        'DOCS-INPUT-GROUP-LOADING-EXAMPLE',
        'DOCS-INPUT-GROUP-INVALID-EXAMPLE',
        'DOCS-INPUT-GROUP-STATES-EXAMPLE',
        'DOCS-INPUT-GROUP-SIZES-EXAMPLE',
        'DOCS-INPUT-GROUP-RTL-EXAMPLE',
      ]);

      // The options of the card, not a toggle in the demo (Show password has aria-pressed too)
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
    it('has the keyboard table with Tab, Shift + Tab and Enter or Space', async () => {
      const section = query(await create(), 'docs-section:has(#accessibility)');
      const keys = Array.from(section.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(keys).toEqual(INPUT_GROUP_KEYS.rows.map((row) => row.name));
      expect(keys).toEqual(['Tab', 'Shift + Tab', 'Enter or Space']);
    });
  });

  describe('API and Styling', () => {
    it('says where a default comes from: the component default, then the configuration', () => {
      const find = (name: string) => INPUT_GROUP_INPUTS.find((entry) => entry.name === name);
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

      expect(row('size')).toEqual({
        default: 'undefined',
        source: [true, true],
      });
      expect(cell('size', 'defaults.input.size', 'no key of its own')).toBe(true);
      expect(row('variant')).toEqual({ default: 'undefined', source: [true, true] });
      expect(cell('variant', 'defaults.input.variant', 'no key of its own')).toBe(true);
    });

    it('documents exactly the inputs of ArnInputGroup', () => {
      expectApiMatchesComponent(ArnInputGroup, { inputs: INPUT_GROUP_INPUTS });
    });

    it('documents exactly the --arn-input-group-* tokens the stylesheet reads, and it defines none', () => {
      expect(
        componentTokenMismatches(GROUP_TOKENS, sheet(), (name) =>
          name.startsWith('--arn-input-group-'),
        ),
      ).toEqual([]);
    });

    it('documents exactly the --arn-input-* tokens the group falls back to, and it defines none', () => {
      expect(
        componentTokenMismatches(
          INPUT_GROUP_INPUT_TOKENS,
          sheet(),
          (name) => name.startsWith('--arn-input-') && !name.startsWith('--arn-input-group-'),
        ),
      ).toEqual([]);
    });

    it('gives each token, as its default, a fallback the stylesheet really writes (every size)', () => {
      expect(
        [...GROUP_TOKENS, ...INPUT_GROUP_INPUT_TOKENS].flatMap((row) => {
          const written = cssFallbacks(groupCss, row.name);

          return expandedDefaults(row.default)
            .filter((value) => !written.includes(value))
            .map((value) => `${row.name}: ${value} is not in [${written.join(' | ')}]`);
        }),
      ).toEqual([]);
    });

    it('says there are no outputs and no public methods, and what is not supported', async () => {
      const section = text(query(await create(), 'docs-section:has(#api)'));

      expect(section).toContain('no outputs and no public methods');
      expect(section).toContain('Not supported: a <textarea>, more than one input in a group');
    });

    it('renders Keyboard, Inputs, Templates and the four token tables', async () => {
      const element = await create();
      const captions = Array.from(element.querySelectorAll('caption')).map((caption) =>
        text(caption),
      );
      const api = query(element, 'docs-section:has(#api)');
      const styling = query(element, 'docs-section:has(#styling)');
      const names = (root: HTMLElement): string[] =>
        Array.from(root.querySelectorAll('tbody th')).map((cell) => text(cell));

      expect(captions).toEqual([
        'Keyboard',
        'Inputs',
        'Templates',
        'Size',
        'Color',
        'Motion',
        'Input tokens the group follows',
      ]);
      expect(names(api)).toEqual([
        ...INPUT_GROUP_INPUTS.map((row) => row.name),
        ...INPUT_GROUP_CONTENT.map((row) => row.name),
      ]);
      expect(names(styling)).toEqual(
        [...GROUP_TOKENS, ...INPUT_GROUP_INPUT_TOKENS].map((row) => row.name),
      );
    });
  });

  // The library rules are in @layer arn.components and an unlayered rule beats them:
  // the site's own focus rule must skip the input
  describe('site styles', () => {
    it('does not add the site focus outline to the input in a group: the group draws the ring', async () => {
      const element = await create();
      const input = query(element, 'docs-input-group-basic-example input');
      const group = query(element, 'docs-input-group-basic-example arn-input-group');

      input.focus({ focusVisible: true });

      // The group strips the input's outline (outline: none), so its color is not read
      expect(getComputedStyle(input).outlineStyle).toBe('none');
      expect(getComputedStyle(group).boxShadow).toContain('0px 0px 0px 3px');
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

import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { ArnSelect } from '@arn-ng/ui/select';
import selectCss from '../../../../../ui/select/src/select.css?source' with { loader: 'text' };
import { expectNoA11yViolations } from '../../../../../ui/testing/a11y';
import { cssFallbacks } from '../../api/testing/css-fallbacks';
import { expectApiMatchesComponent } from '../../api/testing/expect-api';
import { componentTokenMismatches } from '../../api/testing/token-mismatches';
import { query, resetDocument, text } from '../../testing/dom';
import { exampleOptions } from '../../testing/example-card';
import { unknownInternalLinks } from '../../testing/links';
import { expectNoPageOverflow } from '../../testing/page-overflow';
import { A11Y_MODES } from '../../testing/render-example';
import {
  SELECT_HOOKS,
  SELECT_INPUTS,
  SELECT_KEYS,
  SELECT_METHODS,
  SELECT_OUTPUTS,
  SELECT_PANEL_TOKENS,
  SELECT_TRIGGER_TOKENS,
} from './select.api';
import { SelectPageComponent } from './select-page.component';

const TOKENS = [...SELECT_TRIGGER_TOKENS, ...SELECT_PANEL_TOKENS];

describe('SelectPageComponent', () => {
  async function render(): Promise<{
    fixture: ComponentFixture<SelectPageComponent>;
    element: HTMLElement;
  }> {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideArn({ applyToDocument: true })],
    });

    const fixture = TestBed.createComponent(SelectPageComponent);

    await fixture.whenStable();

    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => {
    resetDocument(document);
  });

  it('has a single top-level heading, and links only to pages that exist', async () => {
    const { element } = await render();

    expect(Array.from(element.querySelectorAll('h1'), (heading) => text(heading))).toEqual([
      'Select',
    ]);
    expect(element.classList.contains('docs-page')).toBe(true);
    expect(unknownInternalLinks(element)).toEqual([]);
  });

  it('states the decided facts and the measured limits', async () => {
    const { element } = await render();
    const facts: [section: string, fact: string][] = [
      ['import', 'A <label for> pointing at an id on <arn-select> does not work'],
      ['label-and-value', 'optionLabel does not change the value.'],
      ['label-and-value', '[formControl], formControlName and ngModel do not check the type'],
      ['label-and-value', 'Keep it in the class and name it in the template'],
      ['label-and-value', 'A value that is not in the list is never deleted.'],
      ['loading', 'do not put it on a field whose type has no null'],
      ['loading', 'a spinner takes the place of the arrow, and the panel shows one'],
      ['forms', 'null when cleared'],
      ['styling', 'Set it on :root, in a preset, or on a class that you give as panelClass.'],
    ];

    for (const [id, fact] of facts) {
      const section = text(query(element, `docs-section:has(#${id})`));

      expect([id, fact, section.includes(fact)]).toEqual([id, fact, true]);
    }
  });

  it('shows six examples, each with HTML, TS and CSS options', async () => {
    const { element, fixture } = await render();
    const examples = Array.from(element.querySelectorAll('docs-example'));

    expect(
      examples.map((example) => example.firstElementChild?.firstElementChild?.tagName),
    ).toEqual(
      ['BASIC', 'GROUPS', 'TEMPLATES', 'LOADING', 'STATES', 'FORMS'].map(
        (name) => `DOCS-SELECT-${name}-EXAMPLE`,
      ),
    );

    for (const example of examples) {
      expect(await exampleOptions(example, () => fixture.whenStable())).toEqual([
        'HTML',
        'TS',
        'CSS',
      ]);
    }
  });

  describe('API and Styling', () => {
    it('documents exactly the inputs and outputs of ArnSelect, and focus()', () => {
      expectApiMatchesComponent(ArnSelect, { inputs: SELECT_INPUTS, outputs: SELECT_OUTPUTS });
      expect(SELECT_METHODS.map((method) => method.name)).toEqual(['focus']);
      expect(typeof ArnSelect.prototype.focus).toBe('function');
    });

    it('documents exactly the --arn-select-* tokens the stylesheet reads, and it defines none', () => {
      const sheet = new CSSStyleSheet();

      sheet.replaceSync(selectCss);

      expect(
        componentTokenMismatches(TOKENS, sheet, (name) => name.startsWith('--arn-select-')),
      ).toEqual([]);
    });

    it('gives each token, as its default, a fallback the stylesheet really writes', () => {
      const missing = TOKENS.flatMap((row) =>
        (row.default.includes('<size>') ? ['xs', 'sm', 'md', 'lg', 'xl'] : ['']).flatMap((size) => {
          const value = row.default.replaceAll('<size>', size);
          const written = cssFallbacks(selectCss, row.name);

          return written.includes(value)
            ? []
            : [`${row.name}: ${value} is not in [${written.join(' | ')}]`];
        }),
      );

      expect(missing).toEqual([]);
    });

    it('lists every part class and state attribute the stylesheet uses', () => {
      const used = new Set(
        Array.from(selectCss.matchAll(/\.arn-select[a-z-]*|\[data-[a-z-]+/g), (match) =>
          match[0].startsWith('[') ? `${match[0]}]` : match[0],
        ),
      );

      // Not styled by the library: the disabled look follows :disabled (a disabled fieldset too),
      // and the group has only its label to style
      used.add('[data-disabled]').add('.arn-select-group');

      expect([...used].sort()).toEqual(SELECT_HOOKS.rows.map((row) => row.name).sort());
    });

    it('renders the keyboard, API, token and hooks tables', async () => {
      const { element } = await render();

      expect(Array.from(element.querySelectorAll('caption'), (caption) => text(caption))).toEqual([
        'Keyboard',
        'Inputs',
        'Outputs',
        'Templates',
        'Methods',
        'Trigger tokens',
        'Panel tokens',
        'Part classes and state attributes',
      ]);
      expect(
        Array.from(
          query(element, 'docs-section:has(#accessibility)').querySelectorAll('tbody th'),
          (cell) => text(cell),
        ),
      ).toEqual(SELECT_KEYS.rows.map((row) => row.name));
    });
  });

  it('the site adds no focus outline of its own to the trigger', async () => {
    const { element } = await render();
    const trigger = query(element, 'docs-select-basic-example .arn-select-trigger');

    trigger.focus({ focusVisible: true });

    expect(trigger.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(trigger).outlineColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('does not make a 320px page scroll sideways', async () => {
    const { fixture, element } = await render();

    await expectNoPageOverflow(element, () => fixture.whenStable());
  });

  for (const mode of A11Y_MODES) {
    it(`has no violations in ${mode.name} mode`, async () => {
      const { fixture, element } = await render();

      TestBed.inject(ArnConfigService).update(mode.config);
      await fixture.whenStable();

      await expectNoA11yViolations(element);
    });
  }
});

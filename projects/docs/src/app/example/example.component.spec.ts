import { LiveAnnouncer } from '@angular/cdk/a11y';
import type { Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ArnConfigService, provideArn } from '@arn-ng/ui/core';
import { expectNoA11yViolations } from '../../../../ui/testing/a11y';
import { contrastRatio } from '../../../../ui/testing/contrast';
import { DOCS_HIGHLIGHT_LOADER, DocsHighlighterService } from '../code/highlighter.service';
import { userEvent } from 'vitest/browser';
import { nextTask, query, queryAs, resetDocument, text } from '../testing/dom';
import { expectNoPageOverflow } from '../testing/page-overflow';
import { A11Y_MODES } from '../testing/render-example';
import { DOCS_CLIPBOARD, type DocsClipboard } from '../code/clipboard';
import { COPIED_RESET_MS, PEEK_LINES } from './example.component';
import {
  BASIC_EXAMPLE_HTML,
  BASIC_EXAMPLE_TS,
  ExampleHostComponent,
  LONG_EXAMPLE_HTML,
  LongExampleHostComponent,
  STYLED_EXAMPLE_CSS,
  STYLED_EXAMPLE_HTML,
  STYLED_EXAMPLE_TS,
  StyledExampleHostComponent,
} from './testing/example-host';

describe('ExampleComponent', () => {
  interface Example {
    fixture: ComponentFixture<unknown>;
    element: HTMLElement;
    announced: string[];
    settle: () => Promise<void>;
  }

  function setup(
    clipboard: DocsClipboard | null = { writeText: () => Promise.resolve() },
    host: Type<unknown> = ExampleHostComponent,
  ): Example {
    const announced: string[] = [];

    TestBed.configureTestingModule({
      providers: [
        provideArn({ applyToDocument: true }),
        { provide: DOCS_CLIPBOARD, useValue: clipboard },
        {
          provide: LiveAnnouncer,
          useValue: {
            announce: (message: string, politeness?: string) => {
              announced.push(`${message} (${politeness ?? 'default'})`);

              return Promise.resolve();
            },
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(host);

    fixture.detectChanges();

    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      announced,
      settle: async () => {
        await nextTask();
        await fixture.whenStable();
      },
    };
  }

  /** A clipboard that records what it is given. */
  function recording(copied: string[]): DocsClipboard {
    return {
      writeText: (value) => {
        copied.push(value);

        return Promise.resolve();
      },
    };
  }

  function options(element: HTMLElement): HTMLButtonElement[] {
    return Array.from(element.querySelectorAll<HTMLButtonElement>('.docs-example-option'));
  }

  function option(element: HTMLElement, label: string): HTMLButtonElement {
    const found = options(element).find((candidate) => text(candidate) === label);

    if (!found) {
      throw new Error(`No option is labelled "${label}".`);
    }

    return found;
  }

  function pressed(element: HTMLElement): string[] {
    return options(element)
      .filter((candidate) => candidate.getAttribute('aria-pressed') === 'true')
      .map(text);
  }

  function copyButton(element: HTMLElement): HTMLButtonElement {
    return queryAs(element, '.docs-copy-button', HTMLButtonElement);
  }

  function hideButton(element: HTMLElement): HTMLButtonElement | null {
    return element.querySelector<HTMLButtonElement>('.docs-example-hide');
  }

  function viewCodeButton(element: HTMLElement): HTMLButtonElement | null {
    return element.querySelector<HTMLButtonElement>('.docs-example-toggle[aria-expanded="false"]');
  }

  function viewCode(element: HTMLElement): HTMLButtonElement {
    const button = viewCodeButton(element);

    if (!button) {
      throw new Error('The code is shown: there is no View Code button.');
    }

    return button;
  }

  function region(element: HTMLElement): HTMLElement {
    return query(element, '.docs-example-code');
  }

  function status(element: HTMLElement): string {
    const found = element.querySelector('.docs-copy-status');

    return found ? text(found) : '';
  }

  function icon(element: HTMLElement): string | null {
    return copyButton(element).querySelector('svg')?.getAttribute('data-icon') ?? null;
  }

  /** Opens the code (View Code shows HTML), then presses the option labelled `label`. */
  async function show(example: Example, label = 'HTML'): Promise<void> {
    const closed = viewCodeButton(example.element);

    if (closed) {
      closed.click();
      await example.settle();
    }

    if (label !== 'HTML' || !closed) {
      option(example.element, label).click();
      await example.settle();
    }
  }

  async function hide(example: Example): Promise<void> {
    const button = hideButton(example.element);

    if (!button) {
      throw new Error('The code is not shown.');
    }

    button.focus();
    button.click();
    await example.settle();
  }

  async function copy(example: Example): Promise<void> {
    copyButton(example.element).click();
    await example.settle();
  }

  async function highlighted(example: Example): Promise<void> {
    await TestBed.inject(DocsHighlighterService).load();
    await example.settle();
  }

  afterEach(() => {
    vi.useRealTimers();
    resetDocument(document);
  });

  describe('card', () => {
    it('runs the example in the middle of the card', async () => {
      const example = setup();
      const demo = query(example.element, '.docs-example-demo');
      const button = queryAs(example.element, 'docs-basic-example button', HTMLButtonElement);

      expect(query(example.element, 'docs-example').firstElementChild).toBe(demo);
      expect(getComputedStyle(demo).justifyItems).toBe('center');

      button.click();
      await example.settle();

      expect(text(button)).toBe('Clicked 1 times');
    });

    it('has no Preview label; the code area follows the demo in the same frame', () => {
      const { element } = setup();
      const card = query(element, 'docs-example');

      expect(query(element, '.docs-example-demo').nextElementSibling).toBe(
        query(element, '.docs-example-source'),
      );
      expect(card.querySelector('.docs-example-label')).toBeNull();
      expect(text(card)).not.toContain('Preview');
    });
  });

  describe('closed', () => {
    it(`shows the first ${String(PEEK_LINES)} lines of the template as faded plain text, out of reach`, () => {
      const { element } = setup(undefined, LongExampleHostComponent);
      const peek = query(element, '.docs-example-peek');

      expect(peek.textContent).toBe(LONG_EXAMPLE_HTML.split('\n').slice(0, PEEK_LINES).join('\n'));
      expect(peek.querySelector('span')).toBeNull();
      expect(peek.getAttribute('aria-hidden')).toBe('true');
      expect(peek.hasAttribute('inert')).toBe(true);
      expect(peek.hasAttribute('tabindex')).toBe(false);
      expect(getComputedStyle(peek).overflowX).toBe('hidden');
      expect(getComputedStyle(peek).maskImage).toContain('linear-gradient');
      // Only the lines it shows; the rest is not in the card at all
      expect(text(element)).not.toContain('Line 6');
    });

    it('shows the whole template when it is shorter than that', () => {
      const { element } = setup();

      expect(query(element, '.docs-example-peek').textContent).toBe(BASIC_EXAMPLE_HTML);
    });

    it('offers View Code, which controls the hidden code region; no options yet', () => {
      const { element } = setup();
      const button = viewCode(element);

      expect(button.type).toBe('button');
      expect(text(button)).toBe('View Code');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe(region(element).id);
      expect(region(element).hidden).toBe(true);
      expect(options(element)).toEqual([]);
      expect(hideButton(element)).toBeNull();
      expect(element.querySelector('[role="tablist"], [role="tab"], [role="tabpanel"]')).toBeNull();
    });

    it('goes from View Code to the copy button with Tab, past the faded text', async () => {
      const { element } = setup(undefined, LongExampleHostComponent);

      viewCode(element).focus();
      await userEvent.tab();

      expect(document.activeElement).toBe(copyButton(element));
    });

    it('does not load the highlighter until the code is opened, then loads it once', async () => {
      const loader = vi.fn(() =>
        import('../code/docs-highlight').then((module) => module.loadDocsHighlight()),
      );

      TestBed.overrideProvider(DOCS_HIGHLIGHT_LOADER, { useValue: loader });

      const example = setup();

      await example.settle();

      expect(loader).not.toHaveBeenCalled();

      await show(example);
      await highlighted(example);

      expect(loader).toHaveBeenCalledTimes(1);
    });

    it('opens the template with View Code and moves focus to the pressed HTML option', async () => {
      const example = setup();

      viewCode(example.element).click();
      await example.settle();

      expect(region(example.element).hidden).toBe(false);
      expect(pressed(example.element)).toEqual(['HTML']);
      expect(viewCodeButton(example.element)).toBeNull();
      expect(document.activeElement).toBe(option(example.element, 'HTML'));
    });
  });

  describe('options', () => {
    it('offers HTML and TS as plain toggle buttons once the code is open, HTML pressed', async () => {
      const example = setup();

      await show(example);

      expect(options(example.element).map(text)).toEqual(['HTML', 'TS']);

      for (const button of options(example.element)) {
        expect(button.type).toBe('button');
        expect(button.getAttribute('aria-controls')).toBe(region(example.element).id);
      }

      expect(pressed(example.element)).toEqual(['HTML']);
      expect(option(example.element, 'TS').getAttribute('aria-pressed')).toBe('false');
      expect(
        example.element.querySelector('[role="tablist"], [role="tab"], [role="tabpanel"]'),
      ).toBeNull();
    });

    it('shows a file when its option is pressed, and presses only that option', async () => {
      const example = setup();

      await show(example, 'TS');

      expect(region(example.element).hidden).toBe(false);
      expect(pressed(example.element)).toEqual(['TS']);
      expect(query(example.element, '.docs-example-code pre').getAttribute('aria-label')).toBe(
        'TS code',
      );
      expect(hideButton(example.element)).not.toBeNull();

      await show(example, 'HTML');

      expect(pressed(example.element)).toEqual(['HTML']);
      expect(query(example.element, '.docs-example-code pre').getAttribute('aria-label')).toBe(
        'HTML code',
      );
    });

    it('keeps the code shown when the pressed option is pressed again', async () => {
      const example = setup();

      await show(example, 'TS');
      await show(example, 'TS');

      expect(query(example.element, '.docs-example-code').hidden).toBe(false);
      expect(pressed(example.element)).toEqual(['TS']);
    });

    it('hides the code with Hide code at the bottom: the options go and View Code comes back', async () => {
      const example = setup();

      await show(example);

      const button = hideButton(example.element);

      expect(text(button ?? example.element)).toBe('Hide code');
      expect(button?.getAttribute('aria-expanded')).toBe('true');
      expect(button?.getAttribute('aria-controls')).toBe(region(example.element).id);
      expect(
        (button?.getBoundingClientRect().top ?? 0) >=
          region(example.element).getBoundingClientRect().bottom - 1,
      ).toBe(true);

      await hide(example);

      expect(region(example.element).hidden).toBe(true);
      expect(options(example.element)).toEqual([]);
      expect(hideButton(example.element)).toBeNull();
      expect(viewCodeButton(example.element)).not.toBeNull();
    });

    it('returns focus to View Code when the code is hidden, whichever file was shown', async () => {
      const example = setup();

      await show(example, 'TS');
      await hide(example);

      expect(document.activeElement).toBe(viewCode(example.element));

      await show(example);
      await hide(example);

      expect(document.activeElement).toBe(viewCode(example.element));
    });

    it('names the copy icon button; View Code and Hide code are named by their text', async () => {
      const example = setup();
      const svg = copyButton(example.element).querySelector('svg');

      expect(copyButton(example.element).getAttribute('aria-label')).toBe('Copy code');
      expect(text(copyButton(example.element))).toBe('');
      expect(svg?.getAttribute('aria-hidden')).toBe('true');
      expect(svg?.getAttribute('focusable')).toBe('false');
      expect(viewCode(example.element).hasAttribute('aria-label')).toBe(false);

      await show(example);

      expect(hideButton(example.element)?.hasAttribute('aria-label')).toBe(false);
      expect(hideButton(example.element)?.querySelector('svg')).toBeNull();
    });

    it('leaves the arrow keys, Home and End alone', async () => {
      const example = setup();

      await show(example);
      option(example.element, 'HTML').focus();

      for (const key of ['ArrowRight', 'ArrowLeft', 'Home', 'End']) {
        const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });

        document.activeElement?.dispatchEvent(event);
        await example.settle();

        expect(event.defaultPrevented).toBe(false);
        expect(pressed(example.element)).toEqual(['HTML']);
        expect(document.activeElement).toBe(option(example.element, 'HTML'));
      }
    });
  });

  describe('code', () => {
    it('shows the template file, then the component file, exactly as they are compiled', async () => {
      const example = setup();

      await show(example);

      expect(query(example.element, '.docs-example-code pre').textContent).toBe(BASIC_EXAMPLE_HTML);

      await show(example, 'TS');

      expect(query(example.element, '.docs-example-code pre').textContent).toBe(BASIC_EXAMPLE_TS);
    });

    it('shows complete files: imports, decorator and the template the class points to', () => {
      expect(BASIC_EXAMPLE_TS).toContain("from '@angular/core';");
      expect(BASIC_EXAMPLE_TS).toContain("templateUrl: './basic.example.html'");
      expect(BASIC_EXAMPLE_TS).toContain('export class BasicExampleComponent');
      expect(BASIC_EXAMPLE_HTML).toContain('(click)="increment()"');
    });

    it('keeps the same text once it is highlighted', async () => {
      const example = setup();

      await show(example);
      await highlighted(example);

      const pre = query(example.element, '.docs-example-code pre');

      expect(pre.querySelectorAll('span').length).toBeGreaterThan(3);
      expect(pre.textContent).toBe(BASIC_EXAMPLE_HTML);
    });

    it('numbers the lines of the code panel', async () => {
      const example = setup();

      await show(example, 'TS');

      expect(example.element.querySelectorAll('.docs-code-block-line').length).toBe(
        BASIC_EXAMPLE_TS.replace(/\n$/, '').split('\n').length,
      );
    });
  });

  describe('copy', () => {
    it('copies the template while the code is hidden', async () => {
      const copied: string[] = [];
      const example = setup(recording(copied));

      await copy(example);

      expect(copied).toEqual([BASIC_EXAMPLE_HTML]);
      expect(region(example.element).hidden).toBe(true);
    });

    it('has one copy button in both states, above the code once open; the code adds none', async () => {
      const example = setup();
      const closed = copyButton(example.element);

      expect(example.element.querySelectorAll('[aria-label="Copy code"]').length).toBe(1);

      await show(example, 'TS');

      const buttons = example.element.querySelectorAll('[aria-label="Copy code"]');

      expect(buttons.length).toBe(1);
      // The same button, moved from the corner to the end of the options row
      expect(buttons[0]).toBe(closed);
      expect(closed.getBoundingClientRect().bottom).toBeLessThanOrEqual(
        region(example.element).getBoundingClientRect().top + 1,
      );
      expect(region(example.element).querySelector('button')).toBeNull();
    });

    it('keeps the card frame around the code panel, not a second surface', async () => {
      const example = setup();

      await show(example);

      const block = query(example.element, 'docs-code-block');

      expect(block.classList.contains('docs-code-block-embedded')).toBe(true);
      expect(getComputedStyle(block).borderTopStyle).toBe('none');
    });

    it('copies the shown file, shows a check mark and announces it politely', async () => {
      const copied: string[] = [];
      const example = setup(recording(copied));

      await show(example, 'TS');

      expect(icon(example.element)).toBe('copy');

      await copy(example);

      expect(copied).toEqual([BASIC_EXAMPLE_TS]);
      expect(icon(example.element)).toBe('check');
      expect(copyButton(example.element).getAttribute('aria-label')).toBe('Copy code');
      expect(status(example.element)).toBe('');
      expect(example.announced).toEqual(['Copied (polite)']);
    });

    it('shows and announces a failure when the browser refuses', async () => {
      const example = setup({ writeText: () => Promise.reject(new Error('denied')) });

      await show(example);
      await copy(example);

      expect(status(example.element)).toBe('Copy failed');
      expect(icon(example.element)).toBe('copy');
      expect(example.announced).toEqual(['Copy failed (polite)']);
    });

    it('shows and announces a failure when there is no clipboard', async () => {
      const example = setup(null);

      await copy(example);

      expect(status(example.element)).toBe('Copy failed');
      expect(example.announced).toEqual(['Copy failed (polite)']);
    });

    // Only the timeouts are faked; changes are rendered by hand, since whenStable() would wait for a
    // faked timeout.
    it(`turns the check mark back after ${String(COPIED_RESET_MS)} ms`, async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      const example = setup();
      const wait = async (ms: number): Promise<void> => {
        await vi.advanceTimersByTimeAsync(ms);
        example.fixture.detectChanges();
      };

      copyButton(example.element).click();
      await wait(0);

      expect(icon(example.element)).toBe('check');

      await wait(COPIED_RESET_MS - 1);

      expect(icon(example.element)).toBe('check');

      await wait(1);

      expect(icon(example.element)).toBe('copy');
    });

    it('keeps a failure past that time, until the code opens, an option, hide or copy', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      let calls = 0;
      const example = setup({
        writeText: () =>
          ++calls % 2 === 1 ? Promise.reject(new Error('denied')) : Promise.resolve(),
      });
      const step = async (action: () => void): Promise<void> => {
        action();
        await vi.advanceTimersByTimeAsync(0);
        example.fixture.detectChanges();
      };
      const fail = (): Promise<void> =>
        step(() => {
          copyButton(example.element).click();
        });

      // Wait well past the success time: the failure stays.
      await fail();
      await vi.advanceTimersByTimeAsync(COPIED_RESET_MS * 3);
      example.fixture.detectChanges();

      expect(status(example.element)).toBe('Copy failed');

      // Opening the code clears it.
      await step(() => {
        viewCode(example.element).click();
      });

      expect(status(example.element)).toBe('');

      // An option clears it.
      await step(() => {
        copyButton(example.element).click();
      });
      await fail();

      expect(status(example.element)).toBe('Copy failed');

      await step(() => {
        option(example.element, 'TS').click();
      });

      expect(status(example.element)).toBe('');

      // Hiding clears it.
      await step(() => {
        copyButton(example.element).click();
      });
      await fail();

      expect(status(example.element)).toBe('Copy failed');

      await step(() => {
        hideButton(example.element)?.click();
      });

      expect(status(example.element)).toBe('');

      // A new copy clears it.
      await step(() => {
        copyButton(example.element).click();
      });
      await fail();

      expect(status(example.element)).toBe('Copy failed');

      await step(() => {
        copyButton(example.element).click();
      });

      expect(status(example.element)).toBe('');
      expect(icon(example.element)).toBe('check');
    });

    it('clears the check mark when another option is pressed or the code is hidden', async () => {
      const example = setup();

      await show(example);
      await copy(example);
      await show(example, 'TS');

      expect(icon(example.element)).toBe('copy');

      await copy(example);
      await hide(example);

      expect(icon(example.element)).toBe('copy');
    });

    for (const scheme of ['light', 'dark'] as const) {
      it(`keeps the copy icon at 3:1, the text buttons and the failure at 4.5:1 (${scheme})`, async () => {
        const example = setup(null);

        TestBed.inject(ArnConfigService).update({ colorScheme: scheme });
        await example.settle();

        const check = (): void => {
          const button = copyButton(example.element);
          const svg = button.querySelector('svg') ?? button;
          const failure = query(example.element, '.docs-copy-status');
          const textButton = viewCodeButton(example.element) ?? hideButton(example.element);

          expect(getComputedStyle(svg).stroke).toBe(getComputedStyle(svg).color);
          expect(
            contrastRatio(getComputedStyle(svg).color, getComputedStyle(button).backgroundColor),
          ).toBeGreaterThanOrEqual(3);
          // The failure text carries its own background, over the faded text or the bar
          expect(
            contrastRatio(
              getComputedStyle(failure).color,
              getComputedStyle(failure).backgroundColor,
            ),
          ).toBeGreaterThanOrEqual(4.5);
          expect(
            contrastRatio(
              getComputedStyle(textButton ?? button).color,
              getComputedStyle(textButton ?? button).backgroundColor,
            ),
          ).toBeGreaterThanOrEqual(4.5);
        };

        // Closed: the corner over the faded template
        await copy(example);
        check();

        // Open: the end of the options row
        await show(example);
        await copy(example);
        check();
      });
    }

    it('swaps the icon and shows the failure without any motion', async () => {
      const example = setup(null);

      await show(example);
      await copy(example);

      for (const element of [
        copyButton(example.element),
        copyButton(example.element).querySelector('svg') ?? example.element,
        query(example.element, '.docs-copy-status'),
      ]) {
        const style = getComputedStyle(element);

        expect(style.transitionDuration).toBe('0s');
        expect(style.animationName).toBe('none');
      }
    });
  });

  describe('layout', () => {
    it('does not make a 320px page scroll sideways, closed, with a failure shown', async () => {
      const example = setup(null, LongExampleHostComponent);

      await copy(example);

      expect(status(example.element)).toBe('Copy failed');

      await expectNoPageOverflow(example.element, example.settle);
    });

    it('does not make a 320px page scroll sideways, with the code and a failure shown', async () => {
      const example = setup(null);

      await show(example, 'TS');
      await copy(example);

      expect(status(example.element)).toBe('Copy failed');

      await expectNoPageOverflow(example.element, example.settle);
    });

    it('scrolls long code inside the panel at 320px', async () => {
      const example = setup();
      const page = document.createElement('div');

      page.style.inlineSize = '320px';
      example.element.before(page);
      page.append(example.element);
      await show(example, 'TS');

      const pre = query(example.element, '.docs-example-code pre');

      expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
      expect(pre.scrollWidth).toBeGreaterThan(pre.clientWidth);

      example.element.remove();
      page.remove();
    });

    it('makes the code panel a tab stop only while its code overflows, as a block on its own', async () => {
      const example = setup();
      const page = document.createElement('div');

      page.style.inlineSize = '320px';
      example.element.before(page);
      page.append(example.element);

      await show(example, 'TS');

      const pre = query(example.element, '.docs-example-code pre');

      await expect.poll(() => pre.getAttribute('tabindex')).toBe('0');

      page.style.inlineSize = '1400px';
      await expect.poll(() => pre.hasAttribute('tabindex')).toBe(false);
      expect(pre.scrollWidth).toBeLessThanOrEqual(pre.clientWidth);

      example.element.remove();
      page.remove();
    });

    it('mirrors the code area in a right-to-left page and keeps the code left-to-right', async () => {
      const example = setup();

      TestBed.inject(ArnConfigService).update({ direction: 'rtl' });
      await example.settle();

      const source = query(example.element, '.docs-example-source').getBoundingClientRect();

      expect(getComputedStyle(example.element).direction).toBe('rtl');
      // Closed: the copy button in the top left corner, the faded template left-to-right
      expect(copyButton(example.element).getBoundingClientRect().left - source.left).toBeLessThan(
        source.right - copyButton(example.element).getBoundingClientRect().right,
      );
      expect(getComputedStyle(query(example.element, '.docs-example-peek')).direction).toBe('ltr');

      await show(example);

      // Open: the options on the right, the copy button on the left
      expect(option(example.element, 'HTML').getBoundingClientRect().left).toBeGreaterThan(
        copyButton(example.element).getBoundingClientRect().right,
      );
      expect(getComputedStyle(query(example.element, '.docs-example-code pre')).direction).toBe(
        'ltr',
      );
    });

    it('gives every button a target of at least 24 by 24px, in compact mode too', async () => {
      const example = setup();
      const buttons = (): Element[] =>
        Array.from(example.element.querySelectorAll('.docs-example-source button'));
      const expectTargets = (): void => {
        for (const button of buttons()) {
          const box = button.getBoundingClientRect();

          expect(box.height).toBeGreaterThanOrEqual(24);
          expect(box.width).toBeGreaterThanOrEqual(24);
        }
      };

      TestBed.inject(ArnConfigService).update({ density: 'compact' });
      await example.settle();

      // View Code and copy
      expect(buttons().length).toBe(2);
      expectTargets();

      await show(example);

      // HTML, TS, copy and Hide code
      expect(buttons().length).toBe(4);
      expectTargets();
    });

    describe('closed, at 320px', () => {
      /** The box of an element relative to the card's code area. */
      interface Box {
        readonly top: number;
        readonly right: number;
        readonly bottom: number;
        readonly left: number;
      }

      function overlaps(a: Box, b: Box): boolean {
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
      }

      function inside(inner: Box, outer: Box): boolean {
        return (
          inner.left >= outer.left - 0.5 &&
          inner.right <= outer.right + 0.5 &&
          inner.top >= outer.top - 0.5 &&
          inner.bottom <= outer.bottom + 0.5
        );
      }

      const hosts = [
        { name: 'a one-line template', host: ExampleHostComponent },
        { name: 'a long template', host: LongExampleHostComponent },
      ] as const;

      for (const { name, host } of hosts) {
        for (const density of ['comfortable', 'compact'] as const) {
          for (const scheme of ['light', 'dark'] as const) {
            for (const direction of ['ltr', 'rtl'] as const) {
              it(`keeps View Code, copy and "Copy failed" apart and inside, with ${name} (${density}, ${scheme}, ${direction})`, async () => {
                const example = setup(null, host);
                const page = document.createElement('div');

                page.style.inlineSize = '320px';
                example.element.before(page);
                page.append(example.element);
                TestBed.inject(ArnConfigService).update({
                  density,
                  colorScheme: scheme,
                  direction,
                });
                await copy(example);

                const area = query(example.element, '.docs-example-source');
                const peek = query(example.element, '.docs-example-peek').getBoundingClientRect();
                const toggle = viewCode(example.element).getBoundingClientRect();
                const copyBox = copyButton(example.element).getBoundingClientRect();
                const failure = query(example.element, '.docs-copy-status');
                const failureBox = failure.getBoundingClientRect();
                const areaBox = area.getBoundingClientRect();
                // The corner inset, resolved from the tokens in the card
                const probe = document.createElement('div');

                probe.style.blockSize = 'calc(var(--arn-spacing) * 3)';
                area.append(probe);

                const insetPx = probe.getBoundingClientRect().height;

                probe.remove();

                expect(status(example.element)).toBe('Copy failed');

                // Apart, and inside the code area
                expect(overlaps(toggle, copyBox)).toBe(false);
                expect(overlaps(toggle, failureBox)).toBe(false);
                expect(overlaps(copyBox, failureBox)).toBe(false);

                for (const box of [toggle, copyBox, failureBox]) {
                  expect(inside(box, areaBox)).toBe(true);
                  expect(box.width).toBeGreaterThan(0);
                }

                // View Code in the middle of the faded template, both ways
                expect(
                  Math.abs(toggle.left + toggle.width / 2 - (peek.left + peek.width / 2)),
                ).toBeLessThanOrEqual(1);
                expect(
                  Math.abs(toggle.top + toggle.height / 2 - (peek.top + peek.height / 2)),
                ).toBeLessThanOrEqual(1);

                // The copy button in the top inline-end corner, inset by the same amount both ways
                expect(Math.abs(copyBox.top - areaBox.top - insetPx)).toBeLessThanOrEqual(1);
                expect(
                  Math.abs(
                    direction === 'ltr'
                      ? areaBox.right - copyBox.right - insetPx
                      : copyBox.left - areaBox.left - insetPx,
                  ),
                ).toBeLessThanOrEqual(1);

                // The failure under the button, readable on its own background
                expect(failureBox.top).toBeGreaterThanOrEqual(copyBox.bottom);
                expect(
                  contrastRatio(
                    getComputedStyle(failure).color,
                    getComputedStyle(failure).backgroundColor,
                  ),
                ).toBeGreaterThanOrEqual(4.5);

                for (const box of [toggle, copyBox]) {
                  expect(box.width).toBeGreaterThanOrEqual(24);
                  expect(box.height).toBeGreaterThanOrEqual(24);
                }

                // Drawn over the faded template, not under it: the mask gives the template a
                // layer of its own. Hit testing follows the paint order but skips inert content,
                // so the template takes part only while it is measured.
                const peekElement = query(example.element, '.docs-example-peek');
                const hit = (box: DOMRect): Element | null =>
                  document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);

                peekElement.inert = false;

                expect(viewCode(example.element).contains(hit(toggle))).toBe(true);
                expect(copyButton(example.element).contains(hit(copyBox))).toBe(true);
                expect(failure.contains(hit(failureBox))).toBe(true);

                peekElement.inert = true;

                expect(page.scrollWidth).toBeLessThanOrEqual(page.clientWidth);
                await expectNoPageOverflow(example.element, example.settle);

                example.element.remove();
                page.remove();
              });
            }
          }
        }
      }
    });

    describe('closed, the first line of the faded template', () => {
      /** The box of the first line's text, measured with a Range. */
      function firstLine(peek: HTMLElement): DOMRect {
        const node = peek.firstChild;

        if (!(node instanceof Text)) {
          throw new Error('The faded template has no text.');
        }

        const end = node.data.indexOf('\n');
        const range = document.createRange();

        range.setStart(node, 0);
        range.setEnd(node, end === -1 ? node.data.length : end);

        return range.getBoundingClientRect();
      }

      /** A length in px, resolved from the tokens in the card. */
      function resolveLength(element: HTMLElement, expression: string): number {
        const probe = document.createElement('div');

        probe.style.inlineSize = expression;
        element.append(probe);

        const value = probe.getBoundingClientRect().width;

        probe.remove();

        return value;
      }

      for (const width of [320, 768]) {
        for (const density of ['comfortable', 'compact'] as const) {
          for (const direction of ['ltr', 'rtl'] as const) {
            it(`keeps the copy button off its text at ${String(width)}px (${density}, ${direction})`, () => {
              const example = setup(null, LongExampleHostComponent);
              const page = document.createElement('div');

              page.style.inlineSize = `${String(width)}px`;
              example.element.before(page);
              page.append(example.element);
              TestBed.inject(ArnConfigService).update({ density, direction });
              example.fixture.detectChanges();

              const peek = query(example.element, '.docs-example-peek');
              const line = firstLine(peek);
              const button = copyButton(example.element).getBoundingClientRect();
              const toggle = viewCode(example.element).getBoundingClientRect();
              const area = query(example.element, '.docs-example-source').getBoundingClientRect();

              expect(line.width).toBeGreaterThan(0);
              // Apart: the text of the line and the button do not share a pixel
              expect(
                line.left < button.right &&
                  button.left < line.right &&
                  line.top < button.bottom &&
                  button.top < line.bottom,
              ).toBe(false);

              if (direction === 'ltr') {
                // Left to right the template keeps its usual gutter: the line starts at it
                expect(
                  Math.abs(
                    line.left - area.left - resolveLength(peek, 'calc(var(--arn-spacing) * 4)'),
                  ),
                ).toBeLessThanOrEqual(1);
              }

              // View Code stays in the middle of the code area
              expect(
                Math.abs(toggle.left + toggle.width / 2 - (area.left + area.width / 2)),
              ).toBeLessThanOrEqual(1);

              example.element.remove();
              page.remove();
            });
          }
        }
      }
    });
  });

  describe('accessibility', () => {
    for (const mode of A11Y_MODES) {
      it(`has no violations in ${mode.name} mode with the code hidden`, async () => {
        const example = setup();

        TestBed.inject(ArnConfigService).update(mode.config);
        await example.settle();

        await expectNoA11yViolations(example.element);
      });

      it(`has no violations in ${mode.name} mode with highlighted code`, async () => {
        const example = setup();

        TestBed.inject(ArnConfigService).update(mode.config);
        await show(example);
        await highlighted(example);

        expect(example.element.querySelectorAll('pre span').length).toBeGreaterThan(3);
        await expectNoA11yViolations(example.element);

        await show(example, 'TS');
        await highlighted(example);

        await expectNoA11yViolations(example.element);
      });
    }
  });

  describe('with a CSS file', () => {
    function setupStyled(clipboard?: DocsClipboard): Example {
      return setup(clipboard, StyledExampleHostComponent);
    }

    it('adds a third option after HTML and TS, controlling the same code', async () => {
      const example = setupStyled();

      await show(example);

      expect(options(example.element).map(text)).toEqual(['HTML', 'TS', 'CSS']);
      expect(option(example.element, 'CSS').getAttribute('aria-controls')).toBe(
        region(example.element).id,
      );

      await show(example, 'CSS');

      expect(pressed(example.element)).toEqual(['CSS']);
      expect(query(example.element, '.docs-example-code pre').getAttribute('aria-label')).toBe(
        'CSS code',
      );
    });

    it('shows each file exactly as it is compiled; the class points to the stylesheet', async () => {
      const example = setupStyled();

      await show(example);

      expect(query(example.element, '.docs-example-code pre').textContent).toBe(
        STYLED_EXAMPLE_HTML,
      );

      await show(example, 'TS');

      expect(query(example.element, '.docs-example-code pre').textContent).toBe(STYLED_EXAMPLE_TS);
      expect(STYLED_EXAMPLE_TS).toContain("styleUrl: './styled.example.css'");

      await show(example, 'CSS');

      expect(query(example.element, '.docs-example-code pre').textContent).toBe(STYLED_EXAMPLE_CSS);
    });

    it('applies the stylesheet to the demo', () => {
      const { element } = setupStyled();
      const badge = query(element, 'docs-styled-example .badge');

      expect(getComputedStyle(badge).borderTopLeftRadius).not.toBe('0px');
    });

    it('copies the stylesheet when the CSS option is pressed; hiding returns focus to View Code', async () => {
      const copied: string[] = [];
      const example = setupStyled(recording(copied));

      await show(example, 'CSS');
      await copy(example);

      expect(copied).toEqual([STYLED_EXAMPLE_CSS]);

      await hide(example);

      expect(document.activeElement).toBe(viewCode(example.element));
    });

    it('keeps every option at least 24px tall in compact mode', async () => {
      const example = setupStyled();

      TestBed.inject(ArnConfigService).update({ density: 'compact' });
      await show(example);

      expect(options(example.element).length).toBe(3);

      for (const button of options(example.element)) {
        expect(button.getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
      }
    });

    for (const mode of A11Y_MODES) {
      it(`has no violations in ${mode.name} mode with highlighted CSS`, async () => {
        const example = setupStyled();

        TestBed.inject(ArnConfigService).update(mode.config);
        await show(example, 'CSS');
        await highlighted(example);

        expect(example.element.querySelectorAll('pre span').length).toBeGreaterThan(3);
        await expectNoA11yViolations(example.element);
      });
    }
  });
});

import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { expectNoA11yViolations } from '../../../../../../ui/testing/a11y';
import { query, queryAs, resetDocument, text } from '../../../testing/dom';
import { A11Y_MODES, renderExample } from '../../../testing/render-example';
import { GREETING_HTML, GREETING_TS } from '../installation.data';
import { Greeting } from './greeting';

describe('Greeting (Installation, "Your first component")', () => {
  afterEach(() => {
    resetDocument(document);
  });

  /** Rendered the way a new application has it: no provideArn(), no other provider. */
  async function renderBare(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(Greeting);

    await fixture.whenStable();

    return fixture.nativeElement as HTMLElement;
  }

  function type(input: HTMLInputElement, value: string): void {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  it('the source texts are the greeting files', () => {
    // Not Greeting.name: the test build renames the class (_Greeting).
    expect(GREETING_TS).toContain('export class Greeting {');
    expect(GREETING_TS).toContain("templateUrl: './greeting.html'");
    expect(GREETING_HTML).toContain('<input arnInput');
    expect(GREETING_HTML).toContain('<button arnButton');
  });

  it('works without provideArn(): the input and the button take their defaults', async () => {
    const element = await renderBare();
    const input = queryAs(element, 'input', HTMLInputElement);
    const button = queryAs(element, 'button', HTMLButtonElement);

    expect(input.classList.contains('arn-input')).toBe(true);
    expect(input.getAttribute('data-size')).toBe('md');
    expect(button.classList.contains('arn-button')).toBe(true);
    expect(button.getAttribute('data-size')).toBe('md');
    expect(button.getAttribute('data-variant')).toBe('default');
  });

  it('greets the name typed in, and the world when it is empty', async () => {
    const element = await renderBare();
    const input = queryAs(element, 'input', HTMLInputElement);
    const button = queryAs(element, 'button', HTMLButtonElement);
    const status = query(element, '[role="status"]');

    expect(text(status)).toBe('');

    type(input, '  Ada ');
    button.click();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(text(status)).toBe('Hello, Ada!');

    type(input, '');
    button.click();
    await TestBed.inject(ApplicationRef).whenStable();

    expect(text(status)).toBe('Hello, world!');
  });

  it('labels the input', async () => {
    const element = await renderBare();
    const input = queryAs(element, 'input', HTMLInputElement);

    expect(input.labels?.[0]?.textContent).toBe('Your name');
  });

  for (const mode of A11Y_MODES) {
    it(`has no accessibility violations in ${mode.name} mode`, async () => {
      const { element } = await renderExample(Greeting, mode.config);

      await expectNoA11yViolations(element);
    });
  }
});

import {
  ChangeDetectionStrategy,
  Component,
  type EnvironmentProviders,
  PLATFORM_ID,
  type Provider,
  reflectComponentType,
  signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { commands, page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { moveOff } from '../../testing/pointer';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from './field';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-field-host',
  imports: [
    ArnField,
    ArnFieldLabel,
    ArnFieldHint,
    ArnFieldError,
    ArnInput,
    ArnInputGroup,
    ArnButton,
  ],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><arn-input-group><input arnInput /></arn-input-group>' +
    '<p arnFieldHint>H</p><p arnFieldError>E</p></arn-field><button arnButton>B</button>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly invalid = signal<boolean | undefined>(undefined);
  readonly showError = signal(false);
  readonly showControl = signal(true);
  readonly required = signal(true);
  readonly disabled = signal(false);
  readonly hint = signal('First hint');
  readonly ariaInvalid = signal<string | null>('true');
  readonly id = signal('bound-id');
  readonly messages = signal<readonly string[]>(['One']);
}

/** The warnings the library writes (all of them start with "[@arn-ng/ui]"). */
const LIBRARY = '[@arn-ng/ui]';

describe('ArnField', () => {
  let fixture: ComponentFixture<Host> | undefined;
  let rem: number;

  async function render(
    template: string,
    providers: (Provider | EnvironmentProviders)[] = [],
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.configureTestingModule({ providers });
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  /** Change detection, effects, and the MutationObserver callbacks (a microtask later). */
  async function settle(): Promise<void> {
    await fixture?.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture?.whenStable();
  }

  function el(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  const control = (root: Element): HTMLInputElement => el(root, '.arn-input') as HTMLInputElement;
  const label = (root: Element): HTMLLabelElement => el(root, 'label') as HTMLLabelElement;

  /** A CSS color expression resolved the way the browser computes it, inside `root`. */
  function resolve(root: Element, expression: string): string {
    const probe = document.createElement('span');

    probe.style.color = expression;
    root.appendChild(probe);

    const color = getComputedStyle(probe).color;

    probe.remove();

    return color;
  }

  const px = (value: string): number => Math.round(parseFloat(value) * 1000) / 1000;
  const border = (element: Element): string => getComputedStyle(element).borderTopColor;

  /** Types a character, deletes it and leaves the field: the user has changed the value. */
  async function typeDeleteBlur(input: HTMLInputElement): Promise<void> {
    await userEvent.click(input);
    await userEvent.keyboard('a');
    await userEvent.keyboard('{Backspace}');
    input.blur();
    await moveOff(input);
    await settle();
  }

  function libraryWarnings(spy: { mock: { calls: unknown[][] } }): string[] {
    return spy.mock.calls
      .map((args) => args.map(String).join(' '))
      .filter((message) => message.startsWith(LIBRARY));
  }

  beforeEach(() => {
    rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  });

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
    vi.restoreAllMocks();
  });

  describe('API', () => {
    it('arn-field has invalid as its only input; the parts have none', () => {
      expect(reflectComponentType(ArnField)?.inputs.map((item) => item.propName)).toEqual([
        'invalid',
      ]);
      expect(reflectComponentType(ArnFieldLabel)?.inputs).toEqual([]);
      expect(reflectComponentType(ArnField)?.selector).toBe('arn-field');
      expect(reflectComponentType(ArnFieldLabel)?.selector).toBe('label[arnFieldLabel]');
    });

    it('puts the part classes on the host and the parts (parts contract v1)', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput required />
           <p arnFieldHint>Hint</p><p arnFieldError>Error</p></arn-field>`,
      );

      expect(el(root, 'arn-field').classList.contains('arn-field')).toBe(true);
      expect(label(root).classList.contains('arn-field-label')).toBe(true);
      expect(el(root, 'label > span').classList.contains('arn-field-required')).toBe(true);
      expect(el(root, '[arnFieldHint]').classList.contains('arn-field-hint')).toBe(true);
      expect(el(root, '[arnFieldError]').classList.contains('arn-field-error')).toBe(true);
    });
  });

  describe('the control and its id', () => {
    it('gives an id to a control without one and points the label at it', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Name</label><input arnInput /></arn-field>',
      );

      expect(control(root).id).toMatch(/^arn-field-control-\d+$/);
      expect(label(root).htmlFor).toBe(control(root).id);
    });

    it("keeps the control's own static id and points the label at it", async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Name</label><input arnInput id="mine" /></arn-field>',
      );

      expect(control(root).id).toBe('mine');
      expect(label(root).htmlFor).toBe('mine');
    });

    it('works for a textarea', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Notes</label><textarea arnInput></textarea></arn-field>',
      );

      expect(label(root).htmlFor).toBe(el(root, 'textarea').id);
      expect(el(root, 'textarea').id).not.toBe('');
    });

    it('two fields give two different ids', async () => {
      const { root } = await render(
        `<arn-field class="a"><label arnFieldLabel>A</label><input arnInput /></arn-field>
         <arn-field class="b"><label arnFieldLabel>B</label><input arnInput /></arn-field>`,
      );
      const a = el(root, '.a input').id;
      const b = el(root, '.b input').id;

      expect(a).not.toBe(b);
      expect((el(root, '.a label') as HTMLLabelElement).htmlFor).toBe(a);
      expect((el(root, '.b label') as HTMLLabelElement).htmlFor).toBe(b);
    });

    it('finds the input inside an arn-input-group through DI', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Amount</label>
           <arn-input-group><input arnInput /><span>TRY</span></arn-input-group>
           <p arnFieldHint>In lira.</p></arn-field>`,
      );

      expect(label(root).htmlFor).toBe(control(root).id);
      expect(control(root).getAttribute('aria-describedby')).toBe(el(root, '[arnFieldHint]').id);
      expect(el(root, 'arn-input-group').hasAttribute('aria-describedby')).toBe(false);
      expect(el(root, 'arn-input-group').hasAttribute('role')).toBe(false);
    });

    it('outside a field the input gets nothing written (bare input as before)', async () => {
      const { root } = await render(
        '<label for="x">X</label><input arnInput id="x" required aria-describedby="d" /><p id="d">D</p>',
      );
      const input = control(root);

      await typeDeleteBlur(input);

      expect(input.id).toBe('x');
      expect(input.getAttribute('aria-describedby')).toBe('d');
      expect(input.hasAttribute('aria-invalid')).toBe(false);
    });

    it('a control added later (@if) is linked; removed, the label loses its for', async () => {
      const { host, root } = await render(
        `<arn-field><label arnFieldLabel>Late</label>
           @if (showControl()) { <input arnInput /> }</arn-field>`,
      );

      expect(label(root).htmlFor).toBe(control(root).id);

      host.showControl.set(false);
      await settle();
      expect(label(root).hasAttribute('for')).toBe(false);

      host.showControl.set(true);
      await settle();
      expect(label(root).htmlFor).toBe(control(root).id);
    });

    it('a second control is ignored with a warning; the first stays linked', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { root } = await render(
        `<arn-field><label arnFieldLabel>One</label>
           <input arnInput class="first" /><input arnInput class="second" aria-label="Second" /></arn-field>`,
      );

      expect(label(root).htmlFor).toBe(el(root, '.first').id);
      expect(el(root, '.second').id).toBe('');
      expect(libraryWarnings(warn)).toEqual([
        expect.stringContaining('arn-field holds one control') as string,
      ]);
    });
  });

  describe('aria-describedby', () => {
    it('is the hints, in document order, while there is no error element', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Name</label><input arnInput />
           <p arnFieldHint class="one">One</p><p arnFieldHint class="two" id="own">Two</p></arn-field>`,
      );

      expect(control(root).getAttribute('aria-describedby')).toBe(`${el(root, '.one').id} own`);
      expect(el(root, '.one').id).toMatch(/^arn-field-hint-\d+$/);
    });

    it('is the errors while one is in the DOM, and the hints again when it goes', async () => {
      const { host, root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput />
           <p arnFieldHint>Hint</p>
           @if (showError()) { <p arnFieldError>Error</p> }</arn-field>`,
      );
      const hint = el(root, '[arnFieldHint]').id;

      expect(control(root).getAttribute('aria-describedby')).toBe(hint);

      host.showError.set(true);
      await settle();
      expect(control(root).getAttribute('aria-describedby')).toBe(el(root, '[arnFieldError]').id);

      host.showError.set(false);
      await settle();
      expect(control(root).getAttribute('aria-describedby')).toBe(hint);
    });

    it('an error placed before the hint in the DOM still wins, and errors keep their order', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput />
           <p arnFieldError id="e1">One</p><p arnFieldHint>Hint</p><p arnFieldError id="e2">Two</p></arn-field>`,
      );

      expect(control(root).getAttribute('aria-describedby')).toBe('e1 e2');
    });

    it('[invalid]="true" without an error element falls back to the hints', async () => {
      const { root } = await render(
        `<arn-field [invalid]="true"><label arnFieldLabel>Email</label><input arnInput />
           <p arnFieldHint id="h">Hint</p></arn-field>`,
      );

      expect(control(root).getAttribute('aria-invalid')).toBe('true');
      expect(control(root).getAttribute('aria-describedby')).toBe('h');
    });

    it('the field hides nothing: a hint stays visible next to an error', async () => {
      const { root } = await render(
        `<arn-field [invalid]="true"><label arnFieldLabel>Email</label><input arnInput />
           <p arnFieldHint>Hint</p><p arnFieldError>Error</p></arn-field>`,
      );

      for (const selector of ['[arnFieldHint]', '[arnFieldError]']) {
        const part = el(root, selector);

        expect([selector, part.hidden, getComputedStyle(part).display]).toEqual([
          selector,
          false,
          'block',
        ]);
      }
    });

    it('is not written when the field has no hint and no error', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Name</label><input arnInput /></arn-field>',
      );

      expect(control(root).hasAttribute('aria-describedby')).toBe(false);
    });
  });

  describe('aria-invalid', () => {
    it('without [invalid] none is written and :user-invalid alone shows the error', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Name</label><input arnInput required /></arn-field>',
      );
      const input = control(root);

      await typeDeleteBlur(input);

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.matches(':user-invalid')).toBe(true);
      expect(border(input)).toBe(resolve(root, 'var(--arn-destructive)'));
      expect(el(root, 'arn-field').hasAttribute('data-invalid')).toBe(false);
    });

    it('[invalid] true / false is written as "true" / "false" and sets data-invalid', async () => {
      const { host, root } = await render(
        `<arn-field [invalid]="invalid()"><label arnFieldLabel>Name</label><input arnInput /></arn-field>`,
      );
      const input = control(root);
      const field = el(root, 'arn-field');

      host.invalid.set(true);
      await settle();
      expect([input.getAttribute('aria-invalid'), field.hasAttribute('data-invalid')]).toEqual([
        'true',
        true,
      ]);
      expect(border(input)).toBe(resolve(root, 'var(--arn-destructive)'));

      host.invalid.set(false);
      await settle();
      expect([input.getAttribute('aria-invalid'), field.hasAttribute('data-invalid')]).toEqual([
        'false',
        false,
      ]);
      expect(border(input)).toBe(resolve(root, 'var(--arn-input)'));

      host.invalid.set(undefined);
      await settle();
      expect(input.hasAttribute('aria-invalid')).toBe(false);
    });

    it('[invalid]="false" keeps the normal look on a :user-invalid control', async () => {
      const { root } = await render(
        `<arn-field [invalid]="false"><label arnFieldLabel>Name</label><input arnInput required /></arn-field>`,
      );
      const input = control(root);

      await typeDeleteBlur(input);

      expect(input.matches(':user-invalid')).toBe(true);
      expect(border(input)).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('in a group the group shows the error look from the aria-invalid the field writes', async () => {
      const { root } = await render(
        `<arn-field [invalid]="true"><label arnFieldLabel>Amount</label>
           <arn-input-group><input arnInput /></arn-input-group></arn-field>`,
      );

      expect(border(el(root, 'arn-input-group'))).toBe(resolve(root, 'var(--arn-destructive)'));
    });
  });

  describe('required', () => {
    it('shows a decorative * after the label for a required control', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput required /></arn-field>
         <arn-field class="optional"><label arnFieldLabel>Name</label><input arnInput /></arn-field>`,
      );
      const star = el(root, 'label .arn-field-required');

      expect(star.textContent).toBe('*');
      expect(star.getAttribute('aria-hidden')).toBe('true');
      expect(el(root, 'arn-field').hasAttribute('data-required')).toBe(true);
      expect(root.querySelector('.optional .arn-field-required')).toBeNull();
      expect(el(root, '.optional').hasAttribute('data-required')).toBe(false);
    });

    it('follows a [required] binding (read from the DOM)', async () => {
      const { host, root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput [required]="required()" /></arn-field>`,
      );

      expect(root.querySelector('.arn-field-required')).not.toBeNull();

      host.required.set(false);
      await settle();
      expect(root.querySelector('.arn-field-required')).toBeNull();

      host.required.set(true);
      await settle();
      expect(root.querySelector('.arn-field-required')).not.toBeNull();
    });

    it('the * is not part of the accessible name of the control', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput required /></arn-field>`,
      );

      const snapshot = await commands.arnAriaSnapshot(page.elementLocator(control(root)).selector);

      expect(snapshot).toContain('textbox "Email"');
      expect(snapshot).not.toContain('*');
    });
  });

  describe('disabled', () => {
    it('sets data-disabled and dims the label, from the attribute and from a disabled fieldset', async () => {
      const { host, root } = await render(
        `<arn-field class="own"><label arnFieldLabel>Own</label><input arnInput [disabled]="disabled()" /></arn-field>
         <fieldset disabled><arn-field class="set"><label arnFieldLabel>Set</label><input arnInput /></arn-field></fieldset>`,
      );

      expect(el(root, '.own').hasAttribute('data-disabled')).toBe(false);
      expect(getComputedStyle(el(root, '.own label')).opacity).toBe('1');
      expect(el(root, '.set').hasAttribute('data-disabled')).toBe(true);

      host.disabled.set(true);
      await settle();
      expect(el(root, '.own').hasAttribute('data-disabled')).toBe(true);

      const style = getComputedStyle(el(root, '.own label'));

      expect([style.opacity, style.cursor]).toEqual(['0.5', 'not-allowed']);
    });
  });

  describe('a single owner: writes by the template are warned about', () => {
    it('a static aria-invalid or aria-describedby on the control, a for on the label', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await render(
        `<arn-field><label arnFieldLabel for="x">A</label>
           <input arnInput id="x" aria-invalid="true" aria-describedby="d" /><p arnFieldHint id="d">D</p></arn-field>`,
      );

      const messages = libraryWarnings(warn);

      expect(messages).toHaveLength(3);
      expect(messages.some((m) => m.includes('owns aria-invalid'))).toBe(true);
      expect(messages.some((m) => m.includes('owns aria-describedby'))).toBe(true);
      expect(messages.some((m) => m.includes('writes the for of arnFieldLabel'))).toBe(true);
    });

    it('a bound [attr.aria-invalid] on the control', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { host, root } = await render(
        `<arn-field [invalid]="false"><label arnFieldLabel>A</label>
           <input arnInput [attr.aria-invalid]="ariaInvalid()" /></arn-field>`,
      );

      await settle();
      expect(libraryWarnings(warn).some((m) => m.includes('owns aria-invalid'))).toBe(true);
      // The field's value is the one in the DOM after its effect ran
      expect(control(root).getAttribute('aria-invalid')).toBe('false');

      // A later change by the template is the last write (the field's effect does not run again):
      // it stays in the DOM; the warning was given once, for this attribute and field
      host.ariaInvalid.set('maybe');
      await settle();
      expect(control(root).getAttribute('aria-invalid')).toBe('maybe');
      expect(libraryWarnings(warn).filter((m) => m.includes('owns aria-invalid'))).toHaveLength(1);
    });

    it('an id bound after the field read it', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { root } = await render(
        `<arn-field><label arnFieldLabel>A</label><input arnInput [id]="id()" /></arn-field>`,
      );

      await settle();
      expect(control(root).id).toBe('bound-id');
      expect(libraryWarnings(warn).some((m) => m.includes('read the id of its control once'))).toBe(
        true,
      );
    });

    it('a part outside a field', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await render('<label arnFieldLabel>Lost</label><p arnFieldHint>Lost</p>');

      expect(libraryWarnings(warn)).toEqual([
        expect.stringContaining('arnFieldLabel is used outside an arn-field') as string,
        expect.stringContaining('arnFieldHint is used outside an arn-field') as string,
      ]);
    });

    it('a field used as documented writes no warning', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const { host } = await render(
        `<arn-field [invalid]="invalid()"><label arnFieldLabel>Email</label>
           <arn-input-group><input arnInput required [disabled]="disabled()" /></arn-input-group>
           @if (showError()) { <p arnFieldError>Error</p> } @else { <p arnFieldHint>Hint</p> }</arn-field>`,
      );

      host.invalid.set(true);
      host.showError.set(true);
      host.disabled.set(true);
      await settle();
      host.invalid.set(false);
      host.showError.set(false);
      await settle();

      expect(libraryWarnings(warn)).toEqual([]);
    });
  });

  describe('overridden content keeps the keyboard (done criteria a)', () => {
    it('a click on rich label content focuses the control', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>
             <svg aria-hidden="true" width="12" height="12"><circle cx="6" cy="6" r="5" /></svg>
             Work <strong class="rich">email</strong></label><input arnInput /></arn-field>`,
      );

      await userEvent.click(el(root, '.rich'));

      expect(document.activeElement).toBe(control(root));
    });

    it('custom hint and error templates (@for) keep the Tab order: control, group button, next', async () => {
      const { host, root } = await render(
        `<button class="before">Before</button>
         <arn-field [invalid]="true"><label arnFieldLabel>Code</label>
           <arn-input-group><input arnInput /><button arnButton severity="secondary" variant="ghost" class="inside">Go</button></arn-input-group>
           @for (message of messages(); track message) { <p arnFieldError><em>{{ message }}</em></p> }
           <p arnFieldHint><a href="#help" class="help">Help</a></p></arn-field>
         <button class="after">After</button>`,
      );

      host.messages.set(['One', 'Two']);
      await settle();
      expect(control(root).getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);

      el(root, '.before').focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(control(root));
      await userEvent.tab();
      expect(document.activeElement).toBe(el(root, '.inside'));
    });

    it('a click on a group addon still focuses the input inside a field', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Amount</label>
           <arn-input-group><input arnInput /><span class="addon">TRY</span></arn-input-group></arn-field>`,
      );

      await userEvent.click(el(root, '.addon'));

      expect(document.activeElement).toBe(control(root));
    });
  });

  describe('changing state does not rebuild the DOM (done criteria c)', () => {
    it('invalid, an error, a hint text and the error list keep the control, the label and the id', async () => {
      const { host, root } = await render(
        `<arn-field [invalid]="invalid()"><label arnFieldLabel>Name</label><input arnInput />
           <p arnFieldHint>{{ hint() }}</p>
           @if (showError()) {
             @for (message of messages(); track message) { <p arnFieldError>{{ message }}</p> }
           }</arn-field>`,
      );
      const input = control(root);
      const lbl = label(root);
      const hint = el(root, '[arnFieldHint]');
      const id = input.id;

      input.focus();

      host.invalid.set(true);
      host.showError.set(true);
      host.hint.set('Second hint');
      await settle();
      host.messages.set(['One', 'Two']);
      await settle();
      host.messages.set(['One', 'Two']); // a new array with the same items
      await settle();
      host.invalid.set(false);
      host.showError.set(false);
      await settle();

      expect(control(root)).toBe(input);
      expect(label(root)).toBe(lbl);
      expect(el(root, '[arnFieldHint]')).toBe(hint);
      expect(input.id).toBe(id);
      expect(lbl.htmlFor).toBe(id);
      expect(document.activeElement).toBe(input);
      expect(hint.textContent).toBe('Second hint');
    });
  });

  describe('look', () => {
    it('stacks label, control and hint with a 0.5rem gap that density does not scale', async () => {
      const { root } = await render(
        `<arn-field class="a"><label arnFieldLabel>A</label><input arnInput /><p arnFieldHint>H</p></arn-field>
         <div data-density="compact"><arn-field class="b"><label arnFieldLabel>B</label><input arnInput /></arn-field></div>`,
      );

      for (const selector of ['.a', '.b']) {
        const style = getComputedStyle(el(root, selector));

        expect([selector, style.display, px(style.rowGap)]).toEqual([selector, 'grid', 0.5 * rem]);
      }

      const lbl = el(root, '.a label').getBoundingClientRect();
      const input = el(root, '.a input').getBoundingClientRect();

      expect(px(String(input.top - lbl.bottom))).toBe(0.5 * rem);
    });

    it('label: --arn-text-sm, medium weight, --arn-foreground, as wide as its text', async () => {
      const { root } = await render(
        '<arn-field style="inline-size: 300px"><label arnFieldLabel>Name</label><input arnInput /></arn-field>',
      );
      const style = getComputedStyle(label(root));

      expect(px(style.fontSize)).toBe(0.875 * rem);
      expect(style.fontWeight).toBe('500');
      expect(style.color).toBe(resolve(root, 'var(--arn-foreground)'));
      expect(label(root).getBoundingClientRect().width).toBeLessThan(100);
    });

    it('hint: --arn-muted-foreground; error: --arn-destructive; both --arn-text-sm, no margin', async () => {
      const { root } = await render(
        `<arn-field [invalid]="true"><label arnFieldLabel>Name</label><input arnInput required />
           <p arnFieldHint>H</p><p arnFieldError>E</p></arn-field>`,
      );

      for (const [selector, color] of [
        ['[arnFieldHint]', 'var(--arn-muted-foreground)'],
        ['[arnFieldError]', 'var(--arn-destructive)'],
      ] as const) {
        const style = getComputedStyle(el(root, selector));

        expect([selector, style.color, px(style.fontSize), style.marginTop]).toEqual([
          selector,
          resolve(root, color),
          0.875 * rem,
          '0px',
        ]);
      }
    });

    it('the label keeps its color on an error (departure from shadcn/ui)', async () => {
      const { root } = await render(
        '<arn-field [invalid]="true"><label arnFieldLabel>Name</label><input arnInput /></arn-field>',
      );

      expect(getComputedStyle(label(root)).color).toBe(resolve(root, 'var(--arn-foreground)'));
    });

    it('the * is --arn-destructive with a logical start margin', async () => {
      const { root } = await render(
        `<arn-field><label arnFieldLabel>Email</label><input arnInput required /></arn-field>
         <div dir="rtl"><arn-field class="rtl"><label arnFieldLabel>Email</label><input arnInput required /></arn-field></div>`,
      );
      const ltr = getComputedStyle(el(root, 'label .arn-field-required'));
      const rtl = getComputedStyle(el(root, '.rtl .arn-field-required'));

      expect(ltr.color).toBe(resolve(root, 'var(--arn-destructive)'));
      expect([px(ltr.marginLeft), px(ltr.marginRight)]).toEqual([0.125 * rem, 0]);
      expect([px(rtl.marginRight), px(rtl.marginLeft)]).toEqual([0.125 * rem, 0]);
    });

    it('in RTL the label and the hint start at the right edge', async () => {
      const { root } = await render(
        `<div dir="rtl" style="inline-size: 300px"><arn-field><label arnFieldLabel>Name</label>
           <input arnInput /><p arnFieldHint><span class="text">Hint</span></p></arn-field></div>`,
      );
      const field = el(root, 'arn-field').getBoundingClientRect();

      expect(px(String(label(root).getBoundingClientRect().right))).toBe(px(String(field.right)));
      expect(px(String(el(root, '.text').getBoundingClientRect().right))).toBe(
        px(String(field.right)),
      );
    });

    it('does not overflow 320px with a long hint and error', async () => {
      const { root } = await render(
        `<div style="inline-size: 320px; overflow: auto" class="frame"><arn-field [invalid]="true">
           <label arnFieldLabel>A rather long label for a narrow screen</label>
           <arn-input-group><input arnInput /><span>TRY</span></arn-input-group>
           <p arnFieldHint>A long hint that has to wrap on a narrow screen without making it scroll sideways.</p>
           <p arnFieldError>Averylongwordwithoutanyspaceinsideitthatcouldpushthewidthoutofthescreen.</p>
         </arn-field></div>`,
      );
      const frame = el(root, '.frame');

      expect(frame.scrollWidth).toBeLessThanOrEqual(frame.clientWidth);
    });
  });

  describe('tokens', () => {
    const TOKENS = [
      'gap',
      'label-color',
      'label-font-size',
      'label-font-weight',
      'required-color',
      'hint-color',
      'hint-font-size',
      'error-color',
    ].map((name) => `--arn-field-${name}`);

    it('defines no --arn-field-* token, on the field or on :root', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput /></arn-field>',
      );

      for (const token of TOKENS) {
        expect([token, getComputedStyle(el(root, 'arn-field')).getPropertyValue(token)]).toEqual([
          token,
          '',
        ]);
        expect([token, getComputedStyle(document.documentElement).getPropertyValue(token)]).toEqual(
          [token, ''],
        );
      }
    });

    it('tokens set on a container reach the field and its parts', async () => {
      const { root } = await render(
        `<div style="--arn-field-gap: 3px; --arn-field-label-color: rgb(1, 2, 3); --arn-field-label-font-size: 21px;
                     --arn-field-label-font-weight: 700; --arn-field-required-color: rgb(4, 5, 6);
                     --arn-field-hint-color: rgb(7, 8, 9); --arn-field-hint-font-size: 11px; --arn-field-error-color: rgb(10, 11, 12)">
           <arn-field><label arnFieldLabel>A</label><input arnInput required />
             <p arnFieldHint>H</p><p arnFieldError>E</p></arn-field></div>`,
      );

      expect(getComputedStyle(el(root, 'arn-field')).rowGap).toBe('3px');
      expect(getComputedStyle(label(root)).color).toBe('rgb(1, 2, 3)');
      expect(getComputedStyle(label(root)).fontSize).toBe('21px');
      expect(getComputedStyle(label(root)).fontWeight).toBe('700');
      expect(getComputedStyle(el(root, '.arn-field-required')).color).toBe('rgb(4, 5, 6)');
      expect(getComputedStyle(el(root, '[arnFieldHint]')).color).toBe('rgb(7, 8, 9)');
      expect(getComputedStyle(el(root, '[arnFieldHint]')).fontSize).toBe('11px');
      expect(getComputedStyle(el(root, '[arnFieldError]')).fontSize).toBe('11px');
      expect(getComputedStyle(el(root, '[arnFieldError]')).color).toBe('rgb(10, 11, 12)');
    });

    it('a single-class rule of the consumer wins over the library rules (unlayered)', async () => {
      const style = document.createElement('style');

      style.textContent = '.my-label { color: rgb(9, 9, 9); }';
      document.head.append(style);

      try {
        const { root } = await render(
          '<arn-field><label arnFieldLabel class="my-label">A</label><input arnInput /></arn-field>',
        );

        expect(getComputedStyle(label(root)).color).toBe('rgb(9, 9, 9)');
      } finally {
        style.remove();
      }
    });
  });

  describe('a11y', () => {
    const modes = [
      { name: 'light', attributes: 'class="light"' },
      { name: 'dark', attributes: 'class="dark"' },
      { name: 'rtl', attributes: 'class="light" dir="rtl"' },
      { name: 'compact', attributes: 'class="light" data-density="compact"' },
    ];

    for (const mode of modes) {
      it(`has no axe violations in ${mode.name} mode`, async () => {
        const { root } = await render(
          `<div ${mode.attributes} style="background: var(--arn-background); color: var(--arn-foreground); padding: 1rem">
             <arn-field><label arnFieldLabel>Name</label><input arnInput placeholder="Ada Lovelace" />
               <p arnFieldHint>As on your passport.</p></arn-field>
             <arn-field [invalid]="true"><label arnFieldLabel>Email</label><input arnInput type="email" required />
               <p arnFieldError>Enter an email address.</p></arn-field>
             <arn-field><label arnFieldLabel>Amount</label>
               <arn-input-group><input arnInput /><span>TRY</span><button arnButton severity="secondary" variant="ghost" aria-label="Clear">×</button></arn-input-group>
               <p arnFieldHint>In lira.</p></arn-field>
             <arn-field><label arnFieldLabel>Disabled</label><input arnInput disabled /></arn-field>
             <arn-field><label arnFieldLabel>Notes</label><textarea arnInput></textarea></arn-field>
           </div>`,
        );

        await expectNoA11yViolations(root);
      });
    }
  });
});

describe('ArnField on the server', () => {
  it('writes id, for, aria-describedby, aria-invalid and the * without an error or a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      Host,
      `<arn-field [invalid]="true"><label arnFieldLabel>Email</label><input arnInput required />
         <p arnFieldError id="e">Error</p></arn-field>`,
    );

    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input');

    expect(input?.id).toMatch(/^arn-field-control-\d+$/);
    expect(root.querySelector('label')?.htmlFor).toBe(input?.id);
    expect(input?.getAttribute('aria-describedby')).toBe('e');
    expect(input?.getAttribute('aria-invalid')).toBe('true');
    expect(root.querySelector('.arn-field-required')).not.toBeNull();
    expect(warn).not.toHaveBeenCalled();
    fixture.destroy();
    warn.mockRestore();
  });
});

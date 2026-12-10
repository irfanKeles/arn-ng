import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  NgModel,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { map } from 'rxjs';
import { userEvent } from 'vitest/browser';
import { moveOff } from '../../testing/pointer';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from './field';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-field-forms-host',
  imports: [
    ArnField,
    ArnFieldLabel,
    ArnFieldHint,
    ArnFieldError,
    ArnInput,
    ArnInputGroup,
    FormField,
    FormsModule,
    ReactiveFormsModule,
  ],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><arn-input-group><input arnInput [formField]="f.name" /></arn-input-group>' +
    '<p arnFieldHint>H</p><p arnFieldError>E</p></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly control = new FormControl('', {
    nonNullable: true,
    validators: (control) => Validators.required(control),
  });
  readonly group = new FormGroup({
    name: new FormControl('', (control) => Validators.required(control)),
  });
  readonly model = signal({ name: '' });
  readonly off = signal(false);
  readonly f = form(this.model, (path) => {
    required(path.name);
    disabled(path.name, { when: () => this.off() });
  });
  readonly text = signal('');
  readonly ngModel = viewChild(NgModel);
  /**
   * The application's error timing, as in the docs: invalid and touched. From the control's own
   * state: `events` reports every status, touched and pristine change, reset() included.
   */
  readonly controlError = toSignal(
    this.control.events.pipe(map(() => this.control.invalid && this.control.touched)),
    { initialValue: false },
  );
  readonly signalError = computed(() => this.f.name().invalid() && this.f.name().touched());
}

/** The four form paths (rules/forms-a11y.md); `attributes` go on the input inside the field. */
const PATHS = [
  { name: '[formField]', attributes: '[formField]="f.name"' },
  { name: '[formControl]', attributes: 'required [formControl]="control"' },
  { name: 'formControlName', attributes: 'required formControlName="name"', group: true },
  { name: '[(ngModel)]', attributes: 'required name="n" [(ngModel)]="text"' },
] as const;

describe('ArnField with the form paths', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(template: string): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  /**
   * Change detection after a change made outside it (a call from the test, as an event handler
   * of the application would make, which runs change detection there), effects, and the
   * MutationObserver callbacks. A template reference (#m="ngModel") is read again only by change
   * detection.
   */
  async function settle(): Promise<void> {
    fixture?.componentRef.changeDetectorRef.markForCheck();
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

  function resolve(root: Element, expression: string): string {
    const probe = document.createElement('span');

    probe.style.color = expression;
    root.appendChild(probe);

    const color = getComputedStyle(probe).color;

    probe.remove();

    return color;
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  for (const path of PATHS) {
    for (const element of ['input', 'textarea'] as const) {
      it(`${path.name} on a ${element}: linked, *, value round trip`, async () => {
        const control =
          element === 'input'
            ? `<input arnInput ${path.attributes} />`
            : `<textarea arnInput ${path.attributes}></textarea>`;
        const field = `<arn-field><label arnFieldLabel>Name</label>${control}<p arnFieldHint>Hint</p></arn-field>`;
        const { host, root } = await render(
          'group' in path ? `<form [formGroup]="group">${field}</form>` : field,
        );
        const native = el(root, '.arn-input') as HTMLInputElement | HTMLTextAreaElement;

        expect((el(root, 'label') as HTMLLabelElement).htmlFor).toBe(native.id);
        expect(native.getAttribute('aria-describedby')).toBe(el(root, '[arnFieldHint]').id);
        // The native required comes from the schema ([formField]) or the attribute: the * follows it
        expect(root.querySelector('.arn-field-required')?.textContent).toBe('*');

        await userEvent.click(native);
        await userEvent.keyboard('Ada');
        await settle();

        const value = {
          '[formField]': () => host.model().name,
          '[formControl]': () => host.control.value,
          formControlName: () => host.group.value.name,
          '[(ngModel)]': () => host.text(),
        }[path.name]();

        expect(value).toBe('Ada');
      });
    }
  }

  it('disabled from a form reaches data-disabled (formControl.disable(), schema disabled())', async () => {
    const { host, root } = await render(
      `<arn-field class="a"><label arnFieldLabel>A</label><input arnInput [formControl]="control" /></arn-field>
       <arn-field class="b"><label arnFieldLabel>B</label><input arnInput [formField]="f.name" /></arn-field>`,
    );

    host.control.disable();
    host.off.set(true);
    await settle();

    expect(el(root, '.a').hasAttribute('data-disabled')).toBe(true);
    expect(el(root, '.b').hasAttribute('data-disabled')).toBe(true);
  });

  it('a [formField] control with the docs timing: invalid and touched', async () => {
    const { root } = await render(
      `<arn-field [invalid]="signalError()"><label arnFieldLabel>Name</label><input arnInput [formField]="f.name" />
         @if (signalError()) { <p arnFieldError>Enter a name.</p> } @else { <p arnFieldHint>Hint</p> }</arn-field>`,
    );
    const input = el(root, 'input') as HTMLInputElement;

    expect(input.getAttribute('aria-invalid')).toBe('false');

    input.focus();
    input.blur();
    await settle();

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(el(root, '[arnFieldError]').id);
  });

  /**
   * The case decisions 2026-12 "ArnInputGroup uygulaması" (11) left open: a required control the
   * user has edited, then emptied by a reset in code, keeps the browser's :user-invalid. Inside a
   * field, [invalid] comes from the form's own state (invalid and touched); a reset makes the
   * control untouched, the field writes aria-invalid="false" and the look is the normal one. Bare
   * and without a field it stays red (the control group).
   */
  describe('reset by code after a user edit', () => {
    const RESETS = [
      {
        name: 'FormControl.reset()',
        attributes: 'required [formControl]="control"',
        clear: (host: Host): void => {
          host.control.reset();
        },
        error: 'controlError()',
      },
      {
        name: "signal form reset() and model ''",
        attributes: '[formField]="f.name"',
        clear: (host: Host): void => {
          host.model.set({ name: '' });
          host.f.name().reset();
        },
        error: 'signalError()',
      },
      {
        name: "NgModel.reset('')",
        attributes: 'required name="n" [(ngModel)]="text" #m="ngModel"',
        clear: (host: Host): void => {
          host.ngModel()?.reset('');
        },
        error: '!!m.invalid && !!m.touched',
      },
    ] as const;

    for (const reset of RESETS) {
      for (const grouped of [true, false]) {
        for (const inField of [true, false]) {
          const where = `${grouped ? 'in a group' : 'bare'}, ${inField ? 'in a field with [invalid]' : 'no field'}`;

          it(`${reset.name}, ${where}: ${inField ? 'normal' : 'red'}`, async () => {
            const input = `<input arnInput aria-label="A" ${reset.attributes} />`;
            const control = grouped ? `<arn-input-group>${input}</arn-input-group>` : input;
            const { host, root } = await render(
              inField
                ? `<arn-field [invalid]="${reset.error}"><label arnFieldLabel>A</label>${control}</arn-field>`
                : control,
            );
            const element = el(root, 'input') as HTMLInputElement;
            const painted = grouped ? el(root, 'arn-input-group') : element;

            await userEvent.click(element);
            await userEvent.keyboard('a');
            element.blur();
            await moveOff(element);
            await settle();

            reset.clear(host);
            await settle();

            expect(element.value).toBe('');
            expect(element.matches(':user-invalid')).toBe(true);
            expect(element.getAttribute('aria-invalid')).toBe(inField ? 'false' : null);
            expect(getComputedStyle(painted).borderTopColor).toBe(
              resolve(root, inField ? 'var(--arn-input)' : 'var(--arn-destructive)'),
            );
          });
        }
      }
    }

    it('FormControl, the whole cycle: fill, empty, blur → red with aria-invalid="true"; reset() → normal with "false"', async () => {
      const { host, root } = await render(
        `<arn-field [invalid]="controlError()"><label arnFieldLabel>Email</label>
           <input arnInput required [formControl]="control" />
           @if (controlError()) { <p arnFieldError>Enter your email.</p> } @else { <p arnFieldHint>Hint</p> }</arn-field>`,
      );
      const element = el(root, 'input') as HTMLInputElement;
      const red = resolve(root, 'var(--arn-destructive)');
      const resting = resolve(root, 'var(--arn-input)');

      expect(element.getAttribute('aria-invalid')).toBe('false');

      await userEvent.click(element);
      await userEvent.keyboard('ada');
      await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
      element.blur();
      await moveOff(element);
      await settle();

      expect([host.control.invalid, host.control.touched]).toEqual([true, true]);
      expect(element.getAttribute('aria-invalid')).toBe('true');
      expect(getComputedStyle(element).borderTopColor).toBe(red);
      expect(element.getAttribute('aria-describedby')).toBe(el(root, '[arnFieldError]').id);

      host.control.reset();
      await settle();

      expect([host.control.invalid, host.control.touched]).toEqual([true, false]);
      expect(element.matches(':user-invalid')).toBe(true);
      expect(element.getAttribute('aria-invalid')).toBe('false');
      expect(getComputedStyle(element).borderTopColor).toBe(resting);
      expect(element.getAttribute('aria-describedby')).toBe(el(root, '[arnFieldHint]').id);
    });

    it('ngModel emptied by assignment (no reset): still touched, so the field says invalid', async () => {
      const { host, root } = await render(
        `<arn-field [invalid]="!!m.invalid && !!m.touched"><label arnFieldLabel>A</label>
           <input arnInput required name="n" [(ngModel)]="text" #m="ngModel" /></arn-field>`,
      );
      const element = el(root, 'input') as HTMLInputElement;

      await userEvent.click(element);
      await userEvent.keyboard('a');
      element.blur();
      await moveOff(element);
      await settle();
      expect(element.getAttribute('aria-invalid')).toBe('false');

      host.text.set('');
      await settle();

      expect(element.value).toBe('');
      expect(element.getAttribute('aria-invalid')).toBe('true');
      expect(getComputedStyle(element).borderTopColor).toBe(
        resolve(root, 'var(--arn-destructive)'),
      );
    });
  });
});

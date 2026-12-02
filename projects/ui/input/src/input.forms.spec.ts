import {
  ChangeDetectionStrategy,
  Component,
  signal,
  type Type,
  viewChild,
  viewChildren,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  NgModel,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { disabled, form, FormField, required } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { ArnInput } from './input';

// The native element path of rules/forms-a11y.md ("Yerel input/textarea direktifi"), locked with
// the real ArnInput. Each path has an <input> and a <textarea>; every cell runs on both.

const TEMPLATE_1 = `
    <form [formGroup]="group">
      <input arnInput formControlName="input" required />
      <textarea arnInput formControlName="textarea" required></textarea>
    </form>
  `;

const TEMPLATE_2 = `
    <input arnInput name="input" [(ngModel)]="input" [disabled]="off()" required />
    <textarea
      arnInput
      name="textarea"
      [(ngModel)]="textarea"
      [disabled]="off()"
      required
    ></textarea>
  `;

const TEMPLATE_3 = `
    <input arnInput class="fc" [formControl]="control" [required]="on()" />
    <form [formGroup]="group">
      <input arnInput class="fcn" formControlName="name" [required]="on()" />
    </form>
    <input arnInput class="ngm" name="m" [(ngModel)]="value" [required]="on()" />
    <input arnInput class="validator" [formControl]="validated" />
  `;

const ELEMENTS = ['input', 'textarea'] as const;

type Element = (typeof ELEMENTS)[number];

/** What every host offers to the shared tests. */
interface FormHost {
  /** The value the form holds for the element. */
  modelValue(element: Element): string;
  setModelValue(element: Element, value: string): void;
  setDisabled(on: boolean): void;
  touched(element: Element): boolean;
  invalid(element: Element): boolean;
}

@Component({
  imports: [ArnInput, FormField],
  template: `
    <input arnInput [formField]="f.input" />
    <textarea arnInput [formField]="f.textarea"></textarea>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SignalFormHost implements FormHost {
  readonly off = signal(false);
  readonly model = signal({ input: 'start', textarea: 'start' });
  readonly f = form(this.model, (path) => {
    required(path.input);
    required(path.textarea);
    disabled(path.input, { when: () => this.off() });
    disabled(path.textarea, { when: () => this.off() });
  });

  modelValue(element: Element): string {
    return this.model()[element];
  }

  setModelValue(element: Element, value: string): void {
    this.model.update((model) => ({ ...model, [element]: value }));
  }

  setDisabled(on: boolean): void {
    this.off.set(on);
  }

  touched(element: Element): boolean {
    return this.f[element]().touched();
  }

  invalid(element: Element): boolean {
    return this.f[element]().invalid();
  }
}

@Component({
  imports: [ArnInput, ReactiveFormsModule],
  template: `
    <input arnInput [formControl]="controls.input" required />
    <textarea arnInput [formControl]="controls.textarea" required></textarea>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormControlHost implements FormHost {
  readonly controls = {
    input: new FormControl('start', { nonNullable: true }),
    textarea: new FormControl('start', { nonNullable: true }),
  };

  modelValue(element: Element): string {
    return this.controls[element].value;
  }

  setModelValue(element: Element, value: string): void {
    this.controls[element].setValue(value);
  }

  setDisabled(on: boolean): void {
    for (const control of Object.values(this.controls)) {
      if (on) {
        control.disable();
      } else {
        control.enable();
      }
    }
  }

  touched(element: Element): boolean {
    return this.controls[element].touched;
  }

  invalid(element: Element): boolean {
    return this.controls[element].invalid;
  }
}

@Component({
  imports: [ArnInput, ReactiveFormsModule],
  template: TEMPLATE_1,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormControlNameHost implements FormHost {
  readonly group = new FormGroup({
    input: new FormControl('start', { nonNullable: true }),
    textarea: new FormControl('start', { nonNullable: true }),
  });

  modelValue(element: Element): string {
    return this.group.controls[element].value;
  }

  setModelValue(element: Element, value: string): void {
    this.group.controls[element].setValue(value);
  }

  setDisabled(on: boolean): void {
    if (on) {
      this.group.disable();
    } else {
      this.group.enable();
    }
  }

  touched(element: Element): boolean {
    return this.group.controls[element].touched;
  }

  invalid(element: Element): boolean {
    return this.group.controls[element].invalid;
  }
}

@Component({
  imports: [ArnInput, FormsModule],
  template: TEMPLATE_2,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class NgModelHost implements FormHost {
  readonly off = signal(false);
  readonly input = signal('start');
  readonly textarea = signal('start');
  private readonly models = viewChildren(NgModel);

  private model(element: Element): NgModel {
    const found = this.models()[ELEMENTS.indexOf(element)];

    if (!found) {
      throw new Error(`Expected the NgModel of <${element}>`);
    }

    return found;
  }

  modelValue(element: Element): string {
    return this[element]();
  }

  setModelValue(element: Element, value: string): void {
    this[element].set(value);
  }

  setDisabled(on: boolean): void {
    this.off.set(on);
  }

  touched(element: Element): boolean {
    return this.model(element).touched ?? false;
  }

  invalid(element: Element): boolean {
    return this.model(element).invalid ?? false;
  }
}

const PATHS: readonly {
  name: string;
  host: Type<FormHost>;
  /** Angular's ng-* state classes on the element */
  ngClasses: boolean;
}[] = [
  { name: '[formField]', host: SignalFormHost, ngClasses: false },
  { name: '[formControl]', host: FormControlHost, ngClasses: true },
  { name: 'formControlName', host: FormControlNameHost, ngClasses: true },
  { name: '[(ngModel)]', host: NgModelHost, ngClasses: true },
];

describe('ArnInput with forms', () => {
  let fixture: ComponentFixture<FormHost> | undefined;

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  async function render(host: Type<FormHost>): Promise<{ form: FormHost; root: HTMLElement }> {
    const created = TestBed.createComponent(host);

    fixture = created;
    await created.whenStable();

    return { form: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  async function settle(): Promise<void> {
    fixture?.detectChanges();
    await fixture?.whenStable();
  }

  function field(root: HTMLElement, element: Element): HTMLInputElement | HTMLTextAreaElement {
    const found = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(element);

    if (!found) {
      throw new Error(`Expected <${element}>`);
    }

    return found;
  }

  for (const path of PATHS) {
    describe(path.name, () => {
      for (const element of ELEMENTS) {
        it(`<${element}>: the value goes both ways`, async () => {
          const { form, root } = await render(path.host);
          const native = field(root, element);

          expect(native.value).toBe('start');

          form.setModelValue(element, 'from the model');
          await settle();

          expect(native.value).toBe('from the model');

          await userEvent.fill(native, 'typed');
          await settle();

          expect(form.modelValue(element)).toBe('typed');
        });

        it(`<${element}>: disabled from the form writes the native disabled`, async () => {
          const { form, root } = await render(path.host);
          const native = field(root, element);

          expect(native.disabled).toBe(false);

          form.setDisabled(true);
          await settle();

          expect(native.disabled).toBe(true);
          expect(native.hasAttribute('disabled')).toBe(true);

          form.setDisabled(false);
          await settle();

          expect(native.disabled).toBe(false);
        });

        it(`<${element}>: blur marks the control touched`, async () => {
          const { form, root } = await render(path.host);
          const native = field(root, element);

          expect(form.touched(element)).toBe(false);

          native.focus();
          native.blur();
          await settle();

          expect(form.touched(element)).toBe(true);
        });

        it(`<${element}>: ng-* classes ${path.ngClasses ? 'are' : 'are not'} on the element`, async () => {
          const { root } = await render(path.host);
          const classes = Array.from(field(root, element).classList).filter((name) =>
            name.startsWith('ng-'),
          );

          expect(classes.length > 0).toBe(path.ngClasses);
        });

        it(`<${element}>: an empty required field is invalid, natively required, and no aria-invalid is written`, async () => {
          const { form, root } = await render(path.host);
          const native = field(root, element);

          await userEvent.fill(native, '');
          native.blur();
          await settle();

          expect(form.invalid(element)).toBe(true);
          // Static required (classic paths) or the schema's required() ([formField]) is native
          expect(native.required).toBe(true);
          expect(native.matches(':user-invalid')).toBe(true);
          expect(native.hasAttribute('aria-invalid')).toBe(false);
        });
      }
    });
  }
});

// [required] binding and Validators.required on the classic paths (forms-a11y table)

@Component({
  imports: [ArnInput, ReactiveFormsModule, FormsModule],
  template: TEMPLATE_3,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class RequiredBindingHost {
  readonly on = signal(true);
  readonly control = new FormControl('', { nonNullable: true });
  readonly group = new FormGroup({ name: new FormControl('', { nonNullable: true }) });
  readonly validated = new FormControl('', {
    nonNullable: true,
    validators: [(control: AbstractControl) => Validators.required(control)],
  });
  readonly value = signal('');
  readonly ngModel = viewChild.required(NgModel);
}

describe('ArnInput: [required] binding and Validators.required', () => {
  it('[required] gives validation on [formControl], formControlName and [(ngModel)], and follows the binding', async () => {
    const fixture = TestBed.createComponent(RequiredBindingHost);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const host = fixture.componentInstance;
    const native = (selector: string): HTMLInputElement => {
      const found = root.querySelector<HTMLInputElement>(selector);

      if (!found) {
        throw new Error(`Expected ${selector}`);
      }

      return found;
    };
    const states = (): unknown[][] => [
      ['fc', native('.fc').required, host.control.invalid],
      ['fcn', native('.fcn').required, host.group.controls.name.invalid],
      ['ngm', native('.ngm').required, host.ngModel().invalid],
    ];

    expect(states()).toEqual([
      ['fc', true, true],
      ['fcn', true, true],
      ['ngm', true, true],
    ]);

    host.on.set(false);
    await fixture.whenStable();

    expect(states()).toEqual([
      ['fc', false, false],
      ['fcn', false, false],
      ['ngm', false, false],
    ]);

    fixture.destroy();
  });

  it('Validators.required makes the control invalid but writes no required to the element', async () => {
    const fixture = TestBed.createComponent(RequiredBindingHost);

    await fixture.whenStable();

    const native = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '.validator',
    );

    expect(fixture.componentInstance.validated.invalid).toBe(true);
    expect(native?.required).toBe(false);
    expect(native?.hasAttribute('required')).toBe(false);
    expect(native?.hasAttribute('aria-invalid')).toBe(false);

    fixture.destroy();
  });
});

import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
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
import { debounce, disabled, form, FormField, required } from '@angular/forms/signals';
import { ArnField, ArnFieldLabel } from '@arn-ng/ui/field';
import { userEvent } from 'vitest/browser';
import { ArnCheckbox } from './checkbox';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-checkbox-forms-host',
  imports: [ArnCheckbox, ArnField, ArnFieldLabel, FormField, FormsModule, ReactiveFormsModule],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><arn-checkbox [formField]="blurForm.ok" /></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly blurControl = new FormControl(false, { updateOn: 'blur' });
  readonly blurGroup = new FormGroup({ ok: new FormControl(false, { updateOn: 'blur' }) });
  readonly flag = signal(false);
  readonly blurModel = signal({ ok: false });
  readonly blurForm = form(this.blurModel, (path) => {
    debounce(path.ok, 'blur');
  });
  readonly ngModel = viewChild(NgModel);
  readonly box = viewChild(ArnCheckbox);

  readonly control = new FormControl<boolean | null>(false);
  readonly group = new FormGroup({ ok: new FormControl<boolean | null>(false) });
  readonly model = signal({ ok: false });
  readonly off = signal(false);
  readonly f = form(this.model, (path) => {
    required(path.ok);
    disabled(path.ok, { when: () => this.off() });
  });
  readonly needed = signal(false);
  readonly maybe = signal<boolean | null>(false);
  /** Its validators are set per test, before the render. */
  readonly checkedControl = new FormControl<boolean | null>(false);
}

describe('ArnCheckbox: forms', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(template: string): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  async function stable(): Promise<void> {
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

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  /**
   * updateOn 'blur' / debounce('blur'): the value reaches the form only with `touch`. WebKit gives
   * no focus to a checkbox on a mouse or label click, so no blur follows (measured in 22.2.6);
   * the checkbox also touches on a change while its input is not focused.
   */
  describe('the value reaches a blur-updated form after a click, and the box is touched', () => {
    const PATHS = [
      {
        name: '[formControl]',
        control: (attrs: string) => `<arn-checkbox ${attrs} [formControl]="blurControl" />`,
        read: (host: Host) => ({
          value: host.blurControl.value,
          touched: host.blurControl.touched,
        }),
      },
      {
        name: 'formControlName',
        control: (attrs: string) =>
          `<ng-container [formGroup]="blurGroup"><arn-checkbox ${attrs} formControlName="ok" /></ng-container>`,
        read: (host: Host) => ({
          value: host.blurGroup.controls.ok.value,
          touched: host.blurGroup.controls.ok.touched,
        }),
      },
      {
        name: '[(ngModel)] + ngModelOptions',
        control: (attrs: string) =>
          `<arn-checkbox ${attrs} [(ngModel)]="flag" [ngModelOptions]="{ updateOn: 'blur' }" />`,
        read: (host: Host) => ({ value: host.flag(), touched: host.ngModel()?.touched ?? false }),
      },
      {
        name: "[formField] + debounce('blur')",
        control: (attrs: string) => `<arn-checkbox ${attrs} [formField]="blurForm.ok" />`,
        read: (host: Host) => ({
          value: host.blurModel().ok,
          touched: host.blurForm.ok().touched(),
        }),
      },
    ];

    for (const path of PATHS) {
      it(`${path.name}: a mouse click on the box, then a click elsewhere`, async () => {
        const { host, root } = await render(
          `${path.control('aria-label="Accept"')}<button type="button">Elsewhere</button>`,
        );

        await userEvent.click(el(root, '.arn-checkbox-input'));
        await userEvent.click(el(root, 'button'));
        await stable();

        expect(path.read(host)).toEqual({ value: true, touched: true });
      });

      it(`${path.name}: a click on a wrapping label, then a click elsewhere`, async () => {
        const { host, root } = await render(
          `<label>${path.control('')} <span class="text">Accept</span></label><button type="button">Elsewhere</button>`,
        );

        await userEvent.click(el(root, '.text'));
        await userEvent.click(el(root, 'button'));
        await stable();

        expect(path.read(host)).toEqual({ value: true, touched: true });
      });

      it(`${path.name}: focused first, then a mouse click, then a click elsewhere`, async () => {
        const { host, root } = await render(
          `${path.control('aria-label="Accept"')}<button type="button">Elsewhere</button>`,
        );
        const box = el(root, '.arn-checkbox-input');

        box.focus();
        await userEvent.click(box);
        await userEvent.click(el(root, 'button'));
        box.blur();
        await stable();

        expect(path.read(host)).toEqual({ value: true, touched: true });
      });
    }
  });

  function resolve(root: Element, expression: string): string {
    const probe = document.createElement('span');

    probe.style.color = expression;
    root.appendChild(probe);

    const color = getComputedStyle(probe).color;

    probe.remove();

    return color;
  }

  /** The box as the user sees it and what the field around it shows. */
  function view(root: Element): { checked: boolean; dataChecked: boolean; disabled: boolean } {
    const input = el(root, '.arn-checkbox-input') as HTMLInputElement;

    return {
      checked: input.checked,
      dataChecked: el(root, 'arn-checkbox').hasAttribute('data-checked'),
      disabled: input.disabled,
    };
  }

  describe('four paths: value, reset, disabled', () => {
    const PATHS = [
      {
        name: '[formControl]',
        template: '<arn-checkbox aria-label="A" [formControl]="control" />',
        value: (host: Host) => host.control.value,
        set: (host: Host) => {
          host.control.setValue(true);
        },
        reset: (host: Host) => {
          host.control.reset();
        },
        disable: (host: Host) => {
          host.control.disable();
        },
        resetValue: null,
      },
      {
        name: 'formControlName',
        template:
          '<ng-container [formGroup]="group"><arn-checkbox aria-label="A" formControlName="ok" /></ng-container>',
        value: (host: Host) => host.group.controls.ok.value,
        set: (host: Host) => {
          host.group.controls.ok.setValue(true);
        },
        reset: (host: Host) => {
          host.group.reset();
        },
        disable: (host: Host) => {
          host.group.controls.ok.disable();
        },
        resetValue: null,
      },
      {
        name: '[(ngModel)]',
        template: '<arn-checkbox aria-label="A" [(ngModel)]="maybe" [disabled]="off()" />',
        value: (host: Host) => host.maybe(),
        set: (host: Host) => {
          host.maybe.set(true);
        },
        reset: (host: Host) => {
          host.ngModel()?.reset();
        },
        disable: (host: Host) => {
          host.off.set(true);
        },
        resetValue: null,
      },
      {
        name: '[formField]',
        template: '<arn-checkbox aria-label="A" [formField]="f.ok" />',
        value: (host: Host) => host.model().ok,
        set: (host: Host) => {
          host.model.set({ ok: true });
        },
        reset: (host: Host) => {
          host.model.set({ ok: false });
        },
        disable: (host: Host) => {
          host.off.set(true);
        },
        resetValue: false,
      },
    ];

    for (const path of PATHS) {
      it(`${path.name}: the model writes the box, a click writes the model`, async () => {
        const { host, root } = await render(path.template);

        path.set(host);
        await stable();
        expect(view(root)).toEqual({ checked: true, dataChecked: true, disabled: false });

        await userEvent.click(el(root, '.arn-checkbox-input'));
        await stable();
        expect([path.value(host), view(root).checked]).toEqual([false, false]);
      });

      it(`${path.name}: a reset after a click empties the box (classic: null)`, async () => {
        const { host, root } = await render(path.template);

        await userEvent.click(el(root, '.arn-checkbox-input'));
        await stable();
        expect(view(root).checked).toBe(true);

        path.reset(host);
        await stable();
        expect([path.value(host) ?? null, host.box()?.checked() ?? null, view(root)]).toEqual([
          path.resetValue,
          path.resetValue,
          { checked: false, dataChecked: false, disabled: false },
        ]);
      });

      it(`${path.name}: disabled from the form`, async () => {
        const { host, root } = await render(path.template);

        path.disable(host);
        await stable();
        expect(view(root).disabled).toBe(true);
        expect(el(root, 'arn-checkbox').hasAttribute('data-disabled')).toBe(true);
      });
    }
  });

  describe('in a field: invalid from the form state', () => {
    const PATHS = [
      { name: '[formControl]', control: '<arn-checkbox required [formControl]="control" />' },
      {
        name: 'formControlName',
        control:
          '<ng-container [formGroup]="group"><arn-checkbox required formControlName="ok" /></ng-container>',
      },
      { name: '[(ngModel)]', control: '<arn-checkbox required [(ngModel)]="maybe" />' },
      { name: '[formField]', control: '<arn-checkbox [formField]="f.ok" />' },
    ];

    for (const path of PATHS) {
      it(`${path.name}: invalid and touched → aria-invalid "true"; checked → "false"`, async () => {
        const { host, root } = await render(
          `<arn-field><label arnFieldLabel>Terms</label>${path.control}</arn-field>`,
        );

        // Empty for the required validator: null (classic) or false (signal forms required)
        host.control.setValue(null);
        host.group.controls.ok.setValue(null);
        host.maybe.set(null);
        await stable();

        const box = el(root, '.arn-checkbox-input');

        box.focus();
        box.blur();
        await stable();
        expect([
          box.getAttribute('aria-invalid'),
          el(root, 'arn-field').hasAttribute('data-invalid'),
        ]).toEqual(['true', true]);

        await userEvent.click(box);
        box.blur();
        await stable();
        expect([
          box.getAttribute('aria-invalid'),
          el(root, 'arn-field').hasAttribute('data-invalid'),
        ]).toEqual(['false', false]);
      });
    }
  });

  /** Angular 22.3 (#70723): what a real arn-checkbox gets from each source of `required`. */
  describe('validators (Angular 22.3)', () => {
    async function lock(
      template: string,
      validators: Parameters<FormControl['setValidators']>[0] | null,
    ): Promise<Record<string, unknown>> {
      const { host, root } = await renderWith(template, validators);

      const read = async (value: boolean | null): Promise<boolean> => {
        host.checkedControl.setValue(value);
        await stable();

        return host.checkedControl.valid;
      };

      return {
        falseValid: await read(false),
        nullValid: await read(null),
        input: host.box()?.required(),
        star: root.querySelector('.arn-field-required') !== null,
        native: (el(root, '.arn-checkbox-input') as HTMLInputElement).required,
      };
    }

    async function renderWith(
      control: string,
      validators: Parameters<FormControl['setValidators']>[0] | null,
    ): Promise<{ host: Host; root: HTMLElement }> {
      TestBed.overrideTemplate(
        Host,
        `<arn-field><label arnFieldLabel>A</label>${control}</arn-field>`,
      );

      const created = TestBed.createComponent(Host);

      fixture = created;
      created.componentInstance.checkedControl.setValidators(validators);
      created.componentInstance.checkedControl.updateValueAndValidity();
      await created.whenStable();
      await stable();

      return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
    }

    const CASES = [
      {
        name: 'template required: false is valid, * shows',
        template: '<arn-checkbox required [formControl]="checkedControl" />',
        validators: null,
        expected: { falseValid: true, nullValid: false, input: true, star: true, native: true },
      },
      {
        name: '[required]="false" + Validators.required: required stays true',
        template: '<arn-checkbox [required]="needed()" [formControl]="checkedControl" />',
        // hasValidator(Validators.required) compares references: a wrapper loses `required` and the *
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.required,
        expected: { falseValid: true, nullValid: false, input: true, star: true, native: true },
      },
      {
        name: 'Validators.required in a wrapper: it validates, but required stays false, no *',
        template: '<arn-checkbox [formControl]="checkedControl" />',
        validators: (c: AbstractControl) => Validators.required(c),
        expected: { falseValid: true, nullValid: false, input: false, star: false, native: false },
      },
      {
        name: 'Validators.requiredTrue alone: false is invalid, no *',
        template: '<arn-checkbox [formControl]="checkedControl" />',
        validators: (c: AbstractControl) => Validators.requiredTrue(c),
        expected: { falseValid: false, nullValid: false, input: false, star: false, native: false },
      },
      {
        name: 'recipe 1: [Validators.required, Validators.requiredTrue]',
        template: '<arn-checkbox [formControl]="checkedControl" />',
        // eslint-disable-next-line @typescript-eslint/unbound-method -- the reference, as above
        validators: [Validators.required, (c: AbstractControl) => Validators.requiredTrue(c)],
        expected: { falseValid: false, nullValid: false, input: true, star: true, native: true },
      },
      {
        name: 'recipe 2: Validators.requiredTrue + template required',
        template: '<arn-checkbox required [formControl]="checkedControl" />',
        validators: (c: AbstractControl) => Validators.requiredTrue(c),
        expected: { falseValid: false, nullValid: false, input: true, star: true, native: true },
      },
    ];

    for (const test of CASES) {
      it(test.name, async () => {
        expect(await lock(test.template, test.validators)).toEqual(test.expected);
      });
    }

    it('ngModel + template required: false is valid, null is not, * shows', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><arn-checkbox required [(ngModel)]="maybe" /></arn-field>',
      );
      const valid = async (value: boolean | null): Promise<boolean | null | undefined> => {
        host.maybe.set(value);
        await stable();

        return host.ngModel()?.valid;
      };

      expect({
        falseValid: await valid(false),
        nullValid: await valid(null),
        input: host.box()?.required(),
        star: root.querySelector('.arn-field-required') !== null,
      }).toEqual({ falseValid: true, nullValid: false, input: true, star: true });
    });

    it('signal forms required(): false is invalid, * shows', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><arn-checkbox [formField]="f.ok" /></arn-field>',
      );

      expect({
        valid: host.f.ok().valid(),
        input: host.box()?.required(),
        star: root.querySelector('.arn-field-required') !== null,
        native: (el(root, '.arn-checkbox-input') as HTMLInputElement).required,
      }).toEqual({ valid: false, input: true, star: true, native: true });
    });

    it('template required: RequiredValidator also writes required="" on the host element', async () => {
      const { host, root } = await renderWith(
        '<arn-checkbox [required]="needed()" [formControl]="checkedControl" />',
        null,
      );

      expect(el(root, 'arn-checkbox').getAttribute('required')).toBeNull();

      host.needed.set(true);
      await stable();
      expect(el(root, 'arn-checkbox').getAttribute('required')).toBe('');
    });
  });

  describe('the error look and the form', () => {
    it('no field, template required: an unchecked box is red while the form is valid (native required)', async () => {
      const { host, root } = await render(
        '<arn-checkbox aria-label="A" required [formControl]="control" />',
      );
      const box = el(root, '.arn-checkbox-input');

      await userEvent.click(box);
      await userEvent.click(box);
      box.blur();
      await stable();

      expect([host.control.value, host.control.valid, box.matches(':user-invalid')]).toEqual([
        false,
        true,
        true,
      ]);
      expect(getComputedStyle(box).borderTopColor).toBe(resolve(root, 'var(--arn-destructive)'));
    });

    it('in a field with the form directive, the same box is not red (aria-invalid "false")', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><arn-checkbox required [formControl]="control" /></arn-field>',
      );
      const box = el(root, '.arn-checkbox-input');

      await userEvent.click(box);
      await userEvent.click(box);
      box.blur();
      await stable();

      expect([host.control.valid, box.getAttribute('aria-invalid')]).toEqual([true, 'false']);
      expect(getComputedStyle(box).borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
    });

    it('no field, Validators.requiredTrue without a template required: invalid, but not red', async () => {
      const { host, root } = await renderNoField((c) => Validators.requiredTrue(c));
      const box = el(root, '.arn-checkbox-input');

      await userEvent.click(box);
      await userEvent.click(box);
      box.blur();
      await stable();

      expect([
        host.checkedControl.invalid,
        host.checkedControl.touched,
        (box as HTMLInputElement).required,
        box.hasAttribute('aria-invalid'),
        box.matches(':user-invalid'),
      ]).toEqual([true, true, false, false, false]);
      expect(getComputedStyle(box).borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
    });

    async function renderNoField(
      validators: Parameters<FormControl['setValidators']>[0],
    ): Promise<{ host: Host; root: HTMLElement }> {
      TestBed.overrideTemplate(
        Host,
        '<arn-checkbox aria-label="A" [formControl]="checkedControl" />',
      );

      const created = TestBed.createComponent(Host);

      fixture = created;
      created.componentInstance.checkedControl.setValidators(validators);
      created.componentInstance.checkedControl.updateValueAndValidity();
      await created.whenStable();

      return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
    }
  });
});

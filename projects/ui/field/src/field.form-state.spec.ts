import {
  ChangeDetectionStrategy,
  Component,
  provideCheckNoChangesConfig,
  resource,
  signal,
  viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import {
  type AbstractControl,
  type ControlEvent,
  FormControl,
  FormGroup,
  FormsModule,
  NgModel,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators,
} from '@angular/forms';
import { disabled, form, FormField, required, validateAsync } from '@angular/forms/signals';
import { ArnConfigDirective, type ArnFormErrorTrigger } from '@arn-ng/ui/core';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { Observable } from 'rxjs';
import { userEvent } from 'vitest/browser';
import { moveOff } from '../../testing/pointer';
import { ArnField, ArnFieldLabel } from './field';

/** Active subscriptions to a control's public `events`, counted by wrapping that observable. */
const subscribers = new WeakMap<AbstractControl, () => number>();

function counted<C extends AbstractControl>(control: C): C {
  const source = control.events;
  let active = 0;
  const events = new Observable<ControlEvent>((subscriber) => {
    active += 1;
    const inner = source.subscribe(subscriber);

    return () => {
      active -= 1;
      inner.unsubscribe();
    };
  });

  Object.defineProperty(control, 'events', { value: events, configurable: true });
  subscribers.set(control, () => active);

  return control;
}

function activeSubscribers(control: AbstractControl): number {
  const read = subscribers.get(control);

  if (!read) {
    throw new Error('Not a counted control');
  }

  return read();
}

function requiredControl(): FormControl<string> {
  return counted(
    new FormControl('', { nonNullable: true, validators: (c) => Validators.required(c) }),
  );
}

/** Writes a new value on every check: the template changes after it was checked (NG0100). */
@Component({
  selector: 'arn-field-state-unstable',
  template: '{{ next() }}',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Unstable {
  private count = 0;

  next(): number {
    this.count += 1;

    return this.count;
  }
}

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-field-state-host',
  imports: [
    ArnConfigDirective,
    ArnField,
    ArnFieldLabel,
    ArnInput,
    ArnInputGroup,
    FormField,
    FormsModule,
    ReactiveFormsModule,
    Unstable,
  ],
  template:
    '<div arnConfig><arn-field><label arnFieldLabel>A</label><arn-input-group><input arnInput [formField]="f.name" /></arn-input-group></arn-field></div><arn-field-state-unstable />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly control = requiredControl();
  readonly other = requiredControl();
  /** Touched and invalid before the first render. */
  readonly early = ((): FormControl<string> => {
    const control = requiredControl();

    control.markAsTouched();

    return control;
  })();
  readonly current = signal<FormControl<string>>(this.control);
  readonly groupA = new FormGroup({ name: requiredControl() });
  readonly groupB = new FormGroup({ name: requiredControl() });
  readonly group = signal(this.groupA);
  readonly blurControl = counted(
    new FormControl('', {
      nonNullable: true,
      updateOn: 'blur',
      validators: (c) => Validators.required(c),
    }),
  );
  /** Async validation that waits for the test: `settleAsync(errors)` ends the current run. */
  settleAsync: (errors: ValidationErrors | null) => void = () => undefined;
  readonly asyncControl = counted(
    new FormControl('', {
      nonNullable: true,
      asyncValidators: () =>
        new Promise<ValidationErrors | null>((resolve) => {
          this.settleAsync = resolve;
        }),
    }),
  );
  readonly text = signal('');
  readonly needed = signal(false);
  readonly show = signal(true);
  readonly forced = signal<boolean | undefined>(undefined);
  readonly trigger = signal<ArnFormErrorTrigger>('touched');
  readonly model = signal({ name: '' });
  readonly off = signal(false);
  readonly f = form(this.model, (path) => {
    required(path.name);
    disabled(path.name, { when: () => this.off() });
  });
  readonly ngModel = viewChild(NgModel);
  /** Two async validators on one signal form field, each ended by the test. */
  readonly checks: Record<'taken' | 'banned', (failed: boolean) => void> = {
    taken: () => undefined,
    banned: () => undefined,
  };
  readonly asyncOn = signal(false);
  readonly codeModel = signal({ code: '' });
  readonly codeForm = form(this.codeModel, (path) => {
    for (const kind of ['taken', 'banned'] as const) {
      validateAsync(path.code, {
        when: () => this.asyncOn(),
        params: (ctx) => ctx.value(),
        factory: (params) =>
          resource({
            params,
            loader: () =>
              new Promise<boolean>((resolve) => {
                this.checks[kind] = resolve;
              }),
          }),
        onSuccess: (failed: boolean | undefined) => (failed ? { kind } : undefined),
        onError: () => undefined,
      });
    }
  });
}

describe('ArnField: invalid from the form state', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(template: string): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await stable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  /**
   * Waits for what is already scheduled; schedules nothing itself (no markForCheck, no
   * detectChanges): a change the field does not notice stays unnoticed. Bounded, as a pending
   * validation may hold whenStable.
   */
  async function stable(): Promise<void> {
    for (let round = 0; round < 2; round += 1) {
      await Promise.race([
        fixture?.whenStable(),
        new Promise((resolve) => setTimeout(resolve, 500)),
      ]);
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  /** A change from code in a timer: no template event, no change detection of its own. */
  async function later(change: () => void): Promise<void> {
    await new Promise<void>((resolve) => {
      setTimeout(() => {
        change();
        resolve();
      });
    });
    await stable();
  }

  function el(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  /** `aria-invalid` of the control and `data-invalid` of the field, together. */
  function state(root: Element): { aria: string | null; data: boolean } {
    return {
      aria: el(root, '.arn-input').getAttribute('aria-invalid'),
      data: el(root, 'arn-field').hasAttribute('data-invalid'),
    };
  }

  const TRUE = { aria: 'true', data: true };
  const FALSE = { aria: 'false', data: false };
  const NONE = { aria: null, data: false };

  async function editAndLeave(input: HTMLElement): Promise<void> {
    await userEvent.click(input);
    await userEvent.keyboard('a{Backspace}');
    input.blur();
    await moveOff(input);
    await stable();
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  describe('the user: type, then leave (trigger touched)', () => {
    const PATHS = [
      { name: '[formControl]', control: '<input arnInput required [formControl]="control" />' },
      {
        name: 'formControlName',
        control: '<input arnInput required formControlName="name" />',
        group: true,
      },
      { name: '[(ngModel)]', control: '<input arnInput required name="n" [(ngModel)]="text" />' },
      { name: '[formField]', control: '<input arnInput [formField]="f.name" />' },
      {
        name: '[formControl] in an input group',
        control:
          '<arn-input-group><input arnInput required [formControl]="control" /></arn-input-group>',
      },
      {
        name: '[formField] in an input group',
        control: '<arn-input-group><input arnInput [formField]="f.name" /></arn-input-group>',
      },
    ];

    for (const path of PATHS) {
      it(`${path.name}: false while untouched, true once left empty`, async () => {
        const field = `<arn-field><label arnFieldLabel>A</label>${path.control}</arn-field>`;
        const { root } = await render(
          'group' in path ? `<form [formGroup]="groupA">${field}</form>` : field,
        );
        const input = el(root, '.arn-input');

        expect(state(root)).toEqual(FALSE);

        await userEvent.click(input);
        await userEvent.keyboard('a{Backspace}');
        await stable();

        // dirty, not touched yet
        expect(state(root)).toEqual(FALSE);

        input.blur();
        await moveOff(input);
        await stable();

        expect(state(root)).toEqual(TRUE);
      });
    }
  });

  describe('changes by code, in a timer, with no other change detection', () => {
    for (const path of ['[formControl]', 'formControlName'] as const) {
      it(`${path}: markAsTouched, setValue, setErrors, updateValueAndValidity, reset, markAsDirty`, async () => {
        const control =
          path === '[formControl]'
            ? '<input arnInput [formControl]="control" />'
            : '<form [formGroup]="groupA"><input arnInput formControlName="name" /></form>';
        const { host, root } = await render(
          `<arn-field><label arnFieldLabel>A</label>${control}</arn-field>`,
        );
        const target = path === '[formControl]' ? host.control : host.groupA.controls.name;

        expect(state(root)).toEqual(FALSE);
        // Followed from the first render on, not from a later check. (The status classes of the
        // form directive refresh this view on touched and status changes too, which alone would
        // hide a late subscription for the steps below.)
        expect(activeSubscribers(target)).toBe(1);

        // The first change after the first render
        await later(() => {
          target.markAsTouched();
        });
        expect(state(root)).toEqual(TRUE);

        await later(() => {
          target.setValue('x');
        });
        expect(state(root)).toEqual(FALSE);

        await later(() => {
          target.setErrors({ taken: true });
        });
        expect(state(root)).toEqual(TRUE);

        await later(() => {
          target.updateValueAndValidity();
        });
        expect(state(root)).toEqual(FALSE);

        await later(() => {
          target.reset();
        });
        expect(state(root)).toEqual(FALSE);

        await later(() => {
          target.markAsDirty();
        });
        expect(state(root)).toEqual(FALSE);

        await later(() => {
          target.markAsTouched();
        });
        expect(state(root)).toEqual(TRUE);
      });
    }

    it('[(ngModel)]: markAsTouched, value set by the model, reset', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput required name="n" [(ngModel)]="text" /></arn-field>',
      );
      const control = (): AbstractControl => {
        const model = host.ngModel();

        if (!model) {
          throw new Error('Expected NgModel');
        }

        return model.control;
      };

      expect(state(root)).toEqual(FALSE);

      await later(() => {
        control().markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.text.set('x');
      });
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.ngModel()?.reset('');
      });
      expect(state(root)).toEqual(FALSE);
    });

    it('[(ngModel)]: a validator added later ([required] turns on) while touched', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput name="n" [required]="needed()" [(ngModel)]="text" /></arn-field>',
      );

      await later(() => {
        host.ngModel()?.control.markAsTouched();
      });
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.needed.set(true);
      });
      expect(state(root)).toEqual(TRUE);
    });

    it('[formField]: markAsTouched, reset, value set by the model', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formField]="f.name" /></arn-field>',
      );

      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.f.name().markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.model.set({ name: 'x' });
      });
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.model.set({ name: '' });
        host.f.name().reset();
      });
      expect(state(root)).toEqual(FALSE);
    });
  });

  it('touched and invalid before the first render: right after one change detection', () => {
    TestBed.overrideTemplate(
      Host,
      '<arn-field><label arnFieldLabel>A</label><input arnInput [formControl]="early" /></arn-field>',
    );
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;

    expect(state(root)).toEqual(TRUE);
  });

  describe('pending and disabled', () => {
    it('pending: false while the validation runs, then from its result', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formControl]="asyncControl" /></arn-field>',
      );

      await later(() => {
        host.asyncControl.markAsTouched();
      });
      expect(host.asyncControl.status).toBe('PENDING');
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.settleAsync({ taken: true });
      });
      expect(host.asyncControl.status).toBe('INVALID');
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.asyncControl.setValue('x');
      });
      expect(host.asyncControl.status).toBe('PENDING');
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.settleAsync(null);
      });
      expect(host.asyncControl.status).toBe('VALID');
      expect(state(root)).toEqual(FALSE);
    });

    it('signal forms: a known error shows while another validator is still pending', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formField]="codeForm.code" /></arn-field>',
      );
      const code = (): ReturnType<Host['codeForm']['code']> => host.codeForm.code();

      await later(() => {
        code().markAsTouched();
        host.asyncOn.set(true);
      });
      expect([code().invalid(), code().pending()]).toEqual([false, true]);
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.checks.taken(true);
      });
      // FieldState.invalid: true with an error, whatever is still pending
      expect([code().invalid(), code().pending()]).toEqual([true, true]);
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.checks.banned(false);
      });
      expect([code().invalid(), code().pending()]).toEqual([true, false]);
      expect(state(root)).toEqual(TRUE);
    });

    it('[formControl] disable() turns it off, enable() back on', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formControl]="control" /></arn-field>',
      );

      await later(() => {
        host.control.markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.control.disable();
      });
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.control.enable();
      });
      expect(state(root)).toEqual(TRUE);
    });

    it('[formField] disabled() rule turns it off', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formField]="f.name" /></arn-field>',
      );

      await later(() => {
        host.f.name().markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.off.set(true);
      });
      expect(state(root)).toEqual(FALSE);
    });
  });

  it('[invalid] given wins over the form state; undefined gives it back', async () => {
    const { host, root } = await render(
      '<arn-field [invalid]="forced()"><label arnFieldLabel>A</label><input arnInput [formControl]="control" /></arn-field>',
    );

    await later(() => {
      host.control.markAsTouched();
    });
    expect(state(root)).toEqual(TRUE);

    await later(() => {
      host.forced.set(false);
    });
    expect(state(root)).toEqual(FALSE);

    await later(() => {
      host.control.setValue('x');
      host.forced.set(true);
    });
    expect(state(root)).toEqual(TRUE);

    await later(() => {
      host.forced.set(undefined);
    });
    expect(state(root)).toEqual(FALSE);
  });

  it('no form directive and no [invalid]: no aria-invalid, as before', async () => {
    const { root } = await render(
      '<arn-field><label arnFieldLabel>A</label><input arnInput required /></arn-field>',
    );

    await editAndLeave(el(root, '.arn-input'));

    expect(el(root, '.arn-input').matches(':user-invalid')).toBe(true);
    expect(state(root)).toEqual(NONE);
  });

  it('forms.showErrorsOn: dirty and touched, also switched at runtime', async () => {
    const { host, root } = await render(
      `<div arnConfig [forms]="{ showErrorsOn: trigger() }"><arn-field><label arnFieldLabel>A</label>
         <input arnInput [formControl]="control" /></arn-field></div>`,
    );

    await later(() => {
      host.trigger.set('dirty');
      host.control.markAsTouched();
    });
    expect(state(root)).toEqual(FALSE);

    await later(() => {
      host.control.markAsDirty();
    });
    expect(state(root)).toEqual(TRUE);

    await later(() => {
      host.control.markAsUntouched();
      host.trigger.set('touched');
    });
    expect(state(root)).toEqual(FALSE);

    await later(() => {
      host.trigger.set('dirty');
    });
    expect(state(root)).toEqual(TRUE);
  });

  /**
   * No NG0100 in dev mode, with the exhaustive check (OnPush views too). An NG0100 is not logged:
   * it is thrown and rejects whenStable, so it fails the step that waits through `stable()`; the
   * first test shows that with a template that changes after its check (measured: Chromium,
   * Firefox, WebKit).
   */
  describe('the control changes (no NG0100 in dev mode, exhaustive check)', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [provideCheckNoChangesConfig({ exhaustive: true })],
      });
    });

    it('control: an NG0100 under this setup fails the render', async () => {
      await expect(render('<arn-field-state-unstable />')).rejects.toThrow(/NG0100/);
    });

    it('[formControl] swapped: reads the new control, leaves the old one', async () => {
      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formControl]="current()" /></arn-field>',
      );

      host.control.markAsTouched();
      await later(() => {
        host.control.markAsDirty();
      });
      expect(state(root)).toEqual(TRUE);
      expect(activeSubscribers(host.control)).toBe(1);

      await later(() => {
        host.current.set(host.other);
      });
      expect(state(root)).toEqual(FALSE);
      expect(activeSubscribers(host.control)).toBe(0);
      expect(activeSubscribers(host.other)).toBe(1);

      // the old control no longer moves the field
      await later(() => {
        host.control.setValue('x');
        host.control.setValue('');
      });
      expect(state(root)).toEqual(FALSE);

      await later(() => {
        host.other.markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);
    });

    it('formControlName, the form group changed', async () => {
      const { host, root } = await render(
        `<form [formGroup]="group()"><arn-field><label arnFieldLabel>A</label>
           <input arnInput formControlName="name" /></arn-field></form>`,
      );
      const a = host.groupA.controls.name;
      const b = host.groupB.controls.name;

      await later(() => {
        a.markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);

      await later(() => {
        host.group.set(host.groupB);
      });
      expect(state(root)).toEqual(FALSE);
      expect(activeSubscribers(a)).toBe(0);
      expect(activeSubscribers(b)).toBe(1);

      await later(() => {
        b.markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);
    });

    it('@if: the control removed, then made again', async () => {
      const { host, root } = await render(
        `<arn-field><label arnFieldLabel>A</label>
           @if (show()) { <input arnInput [formControl]="control" /> }</arn-field>`,
      );

      await later(() => {
        host.control.markAsTouched();
      });
      expect(state(root)).toEqual(TRUE);
      expect(activeSubscribers(host.control)).toBe(1);

      await later(() => {
        host.show.set(false);
      });
      expect(activeSubscribers(host.control)).toBe(0);

      await later(() => {
        host.show.set(true);
      });
      expect(state(root)).toEqual(TRUE);
      expect(activeSubscribers(host.control)).toBe(1);

      await later(() => {
        host.control.reset();
      });
      expect(state(root)).toEqual(FALSE);
    });

    it('destroyed: no subscription left', async () => {
      const { host } = await render(
        '<arn-field><label arnFieldLabel>A</label><input arnInput [formControl]="control" /></arn-field>',
      );

      expect(activeSubscribers(host.control)).toBe(1);

      fixture?.destroy();
      fixture = undefined;

      expect(activeSubscribers(host.control)).toBe(0);
    });
  });

  it('[formField] has no events (InteropNgControl): no error, still follows the state', async () => {
    const errors: string[] = [];

    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      errors.push(args.map(String).join(' '));
    });

    const { host, root } = await render(
      '<arn-field><label arnFieldLabel>A</label><input arnInput [formField]="f.name" /></arn-field>',
    );

    await later(() => {
      host.f.name().markAsTouched();
    });

    vi.restoreAllMocks();

    expect(errors).toEqual([]);
    expect(state(root)).toEqual(TRUE);
  });

  it("updateOn: 'blur': both triggers turn on when the control is left", async () => {
    const rows: string[] = [];
    const { host, root } = await render(
      `<div arnConfig [forms]="{ showErrorsOn: trigger() }"><arn-field><label arnFieldLabel>A</label>
         <input arnInput required [formControl]="blurControl" /></arn-field></div>`,
    );
    const input = el(root, '.arn-input');
    const record = (step: string): void => {
      const c = host.blurControl;

      rows.push(
        `${host.trigger()} ${step}: t=${String(c.touched)} d=${String(c.dirty)} i=${String(c.invalid)} aria=${String(state(root).aria)}`,
      );
    };

    for (const trigger of ['touched', 'dirty'] as const) {
      await later(() => {
        host.blurControl.reset();
        host.trigger.set(trigger);
      });
      record('start');

      await userEvent.click(input);
      await userEvent.keyboard('a');
      await stable();
      record('typed a');

      await userEvent.keyboard('{Backspace}');
      await stable();
      record('emptied');

      input.blur();
      await moveOff(input);
      await stable();
      record('left');
    }

    // Measured the same in Chromium, Firefox and WebKit: with updateOn 'blur' typing marks
    // nothing; leaving marks touched and dirty together, so both triggers turn on at the blur
    expect(rows).toEqual([
      'touched start: t=false d=false i=true aria=false',
      'touched typed a: t=false d=false i=true aria=false',
      'touched emptied: t=false d=false i=true aria=false',
      'touched left: t=true d=true i=true aria=true',
      'dirty start: t=false d=false i=true aria=false',
      'dirty typed a: t=false d=false i=true aria=false',
      'dirty emptied: t=false d=false i=true aria=false',
      'dirty left: t=true d=true i=true aria=true',
    ]);
  });
});

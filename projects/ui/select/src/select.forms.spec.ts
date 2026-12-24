import { userEvent } from 'vitest/browser';
import {
  cleanup,
  click,
  el,
  field,
  type Fixture,
  get,
  make,
  openByKey,
  option,
  panel,
  press,
  type SelectHost,
  settle,
  tabTo,
  text,
  trigger,
} from './select.testing';

interface Path {
  readonly attribute: string;
  readonly blur: string;
  get(host: SelectHost): unknown;
  getBlur(host: SelectHost): unknown;
  set(host: SelectHost, value: unknown): void;
  touched(host: SelectHost): boolean;
  invalid(host: SelectHost): boolean;
  disable(host: SelectHost): void;
  reset(host: SelectHost): void;
}

const PATHS: Readonly<Record<string, Path>> = {
  formControl: {
    attribute: '[formControl]="control"',
    blur: '[formControl]="blurControl"',
    get: (host) => host.control.value,
    getBlur: (host) => host.blurControl.value,
    set: (host, value) => {
      host.control.setValue(value);
    },
    touched: (host) => host.control.touched,
    invalid: (host) => host.control.invalid,
    disable: (host) => {
      host.control.disable();
    },
    reset: (host) => {
      host.control.reset();
    },
  },
  formField: {
    attribute: '[formField]="form.x"',
    blur: '[formField]="blurForm.x"',
    get: (host) => host.model().x,
    getBlur: (host) => host.blurModel().x,
    set: (host, value) => {
      host.model.set({ x: value as string | null });
    },
    touched: (host) => host.form.x().touched(),
    invalid: (host) => host.form.x().invalid(),
    disable: (host) => {
      host.disabled.set(true);
    },
    reset: (host) => {
      host.form.x().reset(null);
    },
  },
};

const leave = (fixture: Fixture): Promise<void> => click(fixture, get('.outside'));

describe('ArnSelect in forms', () => {
  let warn: { mockRestore(): void };

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    cleanup();
    warn.mockRestore();
  });

  for (const [name, path] of Object.entries(PATHS)) {
    describe(name, () => {
      it('shows the initial and a later value without opening; null shows the placeholder', async () => {
        const fixture = await make(el(path.attribute), (host) => {
          path.set(host, 'c');
        });

        expect(text()).toBe('Cherry');
        path.set(fixture.componentInstance, 'a');
        await settle(fixture);
        expect(text()).toBe('Apple');
        path.set(fixture.componentInstance, null);
        await settle(fixture);
        expect(text()).toBe('Select an option');
      });

      it('mouse: value, then touched only after leaving', async () => {
        const fixture = await make(el(path.attribute));
        const host = fixture.componentInstance;

        expect(path.invalid(host)).toBe(true);
        await click(fixture, trigger());
        expect(path.touched(host)).toBe(false);
        await click(fixture, trigger());
        await click(fixture, trigger());
        await click(fixture, option('Cherry'));
        expect(path.get(host)).toBe('c');
        expect(path.invalid(host)).toBe(false);
        expect(path.touched(host)).toBe(false);
        await leave(fixture);
        expect(path.touched(host)).toBe(true);
      });

      it('keyboard: value, then touched only after Tab', async () => {
        const fixture = await make(el(path.attribute));
        const host = fixture.componentInstance;

        await openByKey(fixture);
        await press(fixture, '{ArrowDown}{Enter}');
        expect(path.get(host)).toBe('b');
        expect(path.touched(host)).toBe(false);
        await userEvent.tab();
        await settle(fixture);
        expect(path.touched(host)).toBe(true);
      });

      it('clear: null, invalid again, not touched yet', async () => {
        const fixture = await make(el(`${path.attribute} clearable`), (host) => {
          path.set(host, 'c');
        });
        const host = fixture.componentInstance;

        await click(fixture, get('.arn-select-clear'));
        expect(path.get(host)).toBeNull();
        expect(path.invalid(host)).toBe(true);
        expect(path.touched(host)).toBe(false);
        expect(text()).toBe('Select an option');
      });

      it('update on blur: the model waits until focus leaves', async () => {
        const fixture = await make(el(path.blur));
        const host = fixture.componentInstance;

        await click(fixture, trigger());
        await click(fixture, option('Cherry'));
        expect(path.getBlur(host)).toBeNull();
        expect(text()).toBe('Cherry');
        await leave(fixture);
        expect(path.getBlur(host)).toBe('c');
      });

      it('disabled from the form: closes when open; neither mouse nor keys open it', async () => {
        const fixture = await make(el(path.attribute));

        await openByKey(fixture);
        path.disable(fixture.componentInstance);
        await settle(fixture);
        expect(panel()).toBeNull();
        expect(trigger().disabled).toBe(true);
        await userEvent.click(get('.before'));
        await userEvent.click(trigger(), { force: true });
        await settle(fixture);
        expect(panel()).toBeNull();
        trigger().focus();
        await press(fixture, '{ArrowDown}{Enter}b');
        expect(panel()).toBeNull();
      });

      it('reset: placeholder, untouched, invalid again; picking works after', async () => {
        const fixture = await make(el(path.attribute));
        const host = fixture.componentInstance;

        await openByKey(fixture);
        await press(fixture, '{Enter}');
        await userEvent.tab();
        await settle(fixture);
        expect(path.get(host)).toBe('a');
        path.reset(host);
        await settle(fixture);
        expect(text()).toBe('Select an option');
        expect(path.get(host)).toBeNull();
        expect(path.touched(host)).toBe(false);
        expect(path.invalid(host)).toBe(true);
        await openByKey(fixture);
        expect(option('Apple').getAttribute('aria-selected')).toBe('false');
        await press(fixture, '{Enter}');
        expect(path.get(host)).toBe('a');
      });

      it('required reaches arn-field: the mark, and aria-invalid after touch', async () => {
        const fixture = await make(field(el(path.attribute)));

        expect(trigger().getAttribute('aria-required')).toBe('true');
        expect(trigger().getAttribute('aria-invalid')).not.toBe('true');
        await tabTo(fixture);
        await userEvent.tab();
        await settle(fixture);
        expect(trigger().getAttribute('aria-invalid')).toBe('true');
        expect(console.warn).not.toHaveBeenCalled();
      });

      it('outside a field the select writes aria-invalid itself, after touch', async () => {
        const fixture = await make(el(`${path.attribute} aria-label="F"`));

        expect(trigger().hasAttribute('aria-invalid')).toBe(false);
        await tabTo(fixture);
        await userEvent.tab();
        await settle(fixture);
        expect(trigger().getAttribute('aria-invalid')).toBe('true');
        await openByKey(fixture);
        await press(fixture, '{Enter}');
        expect(trigger().hasAttribute('aria-invalid')).toBe(false);
      });

      it('outside a field, showErrorsOn dirty: after a change, not after touch', async () => {
        const fixture = await make(
          `<div arnConfig [forms]="{ showErrorsOn: 'dirty' }">${el(
            `${path.attribute} clearable aria-label="F"`,
          )}</div>`,
        );

        await tabTo(fixture);
        await userEvent.tab();
        await settle(fixture);
        expect(trigger().hasAttribute('aria-invalid')).toBe(false);
        await openByKey(fixture);
        await press(fixture, '{Enter}');
        await press(fixture, '{Delete}');
        expect(trigger().getAttribute('aria-invalid')).toBe('true');
      });

      it('a value that is not in the list survives opening, moving and closing', async () => {
        const fixture = await make(el(path.attribute), (host) => {
          path.set(host, 'gone');
        });

        await openByKey(fixture);
        expect(path.get(fixture.componentInstance)).toBe('gone');
        await press(fixture, '{ArrowDown}{Escape}');
        expect(path.get(fixture.componentInstance)).toBe('gone');
        await openByKey(fixture);
        await press(fixture, '{Enter}');
        expect(path.get(fixture.componentInstance)).toBe('a');
      });

      it('compareWith: an equal object is selected and is not replaced', async () => {
        const value = { id: 2, name: 'Two' };
        const fixture = await make(
          `<arn-select [options]="options()" optionLabel="name" compareWith="id" ${path.attribute} />`,
          (host) => {
            host.options.set([
              { id: 1, name: 'One' },
              { id: 2, name: 'Two (new)' },
            ]);
            path.set(host, value);
          },
        );

        expect(text()).toBe('Two (new)');
        await openByKey(fixture);
        expect(option('Two (new)').getAttribute('aria-selected')).toBe('true');
        await press(fixture, '{Enter}');
        expect(path.get(fixture.componentInstance)).toBe(value);
        await openByKey(fixture);
        await press(fixture, '{Home}{Enter}');
        expect(path.get(fixture.componentInstance)).toEqual({ id: 1, name: 'One' });
      });
    });
  }

  it('ngModel: the value both ways, touched and disabled', async () => {
    const fixture = await make(
      el('[(ngModel)]="ngModelValue" #m="ngModel" required') +
        '<i class="state">{{ m.touched }} {{ m.valid }}</i>',
      (host) => {
        host.ngModelValue = 'b';
      },
    );

    expect(text()).toBe('Banana');
    await openByKey(fixture);
    await press(fixture, '{ArrowDown}{Enter}');
    expect(fixture.componentInstance.ngModelValue).toBe('c');
    await userEvent.tab();
    fixture.changeDetectorRef.markForCheck();
    await settle(fixture);
    expect(get('.state').textContent).toBe('true true');
  });

  it('formControlName inside a disabled fieldset cannot be used', async () => {
    const fixture = await make(`<fieldset disabled>${el('[formControl]="control"')}</fieldset>`);

    await userEvent.click(trigger(), { force: true });
    await settle(fixture);
    expect(panel()).toBeNull();
  });

  it('without a form: invalid shows at once; false removes it', async () => {
    const fixture = await make(
      el('[(value)]="value" [invalid]="invalid()" aria-label="F"'),
      (host) => {
        host.invalid.set(true);
      },
    );

    expect(trigger().getAttribute('aria-invalid')).toBe('true');
    fixture.componentInstance.invalid.set(false);
    await settle(fixture);
    expect(trigger().hasAttribute('aria-invalid')).toBe(false);
  });
});

import { userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import {
  cleanup,
  click,
  el,
  field,
  find,
  FRUITS,
  get,
  GROUPED,
  list,
  make,
  openByKey,
  option,
  optionElements,
  page,
  panel,
  press,
  settle,
  trigger,
} from './select.testing';

const VALUE = '[(value)]="value"';

async function expectClean(): Promise<void> {
  await expectNoA11yViolations(page().body, {
    rules: {
      'page-has-heading-one': { enabled: false },
      'landmark-one-main': { enabled: false },
    },
  });
}

describe('ArnSelect ARIA', () => {
  afterEach(cleanup);

  it('closed: combobox, expanded false, no reference to a missing id', async () => {
    const fixture = await make(field(el()));
    const check = (): void => {
      const element = trigger();

      expect([
        element.getAttribute('role'),
        element.getAttribute('aria-haspopup'),
        element.getAttribute('aria-expanded'),
        element.getAttribute('aria-controls'),
        element.getAttribute('aria-activedescendant'),
      ]).toEqual(['combobox', 'listbox', 'false', null, null]);
    };

    check();
    await openByKey(fixture);
    await press(fixture, '{Escape}');
    check();
  });

  it('open: expanded, controls the listbox, active descendant is an option of it', async () => {
    const fixture = await make(field(el()), (host) => {
      host.value.set('c');
    });

    await openByKey(fixture);

    const element = trigger();
    const active = page().getElementById(element.getAttribute('aria-activedescendant') ?? '');

    expect(element.getAttribute('aria-expanded')).toBe('true');
    expect(page().getElementById(element.getAttribute('aria-controls') ?? '')).toBe(list());
    expect(active).toBe(option('Cherry'));
    expect(list().contains(active)).toBe(true);
    expect(optionElements().map((item) => item.getAttribute('aria-selected'))).toEqual(
      FRUITS.map(({ id }) => String(id === 'c')),
    );
    expect(option('Date').getAttribute('aria-disabled')).toBe('true');
    expect(option('Apple').hasAttribute('aria-disabled')).toBe(false);
  });

  it('disabled: the native attribute; not in the Tab order', async () => {
    const fixture = await make(field(el(`${VALUE} disabled`)));

    expect(trigger().disabled).toBe(true);
    expect(get('arn-field').hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(get('.before'));
    await userEvent.tab();
    expect(page().activeElement?.className).toBe('after');
    fixture.destroy();
  });

  it('required: aria-required, and the arn-field shows its mark', async () => {
    const fixture = await make(field(el(`${VALUE} [required]="required()"`)));

    expect(trigger().hasAttribute('aria-required')).toBe(false);
    expect(find('.arn-field-required')).toBeNull();
    fixture.componentInstance.required.set(true);
    await settle(fixture);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    expect(find('.arn-field-required')).not.toBeNull();
  });

  it('readonly: aria-readonly, focusable, neither mouse nor keys open or clear it', async () => {
    const fixture = await make(field(el(`${VALUE} readonly clearable`)), (host) => {
      host.value.set('b');
    });

    expect(trigger().getAttribute('aria-readonly')).toBe('true');
    expect(find('.arn-select-clear')).toBeNull();
    await click(fixture, trigger());
    expect(page().activeElement).toBe(trigger());
    await press(fixture, '{ArrowDown}{Enter}[Space]c{Delete}');
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.value()).toBe('b');
  });

  it('aria-label and aria-labelledby go to the trigger, not to the host', async () => {
    await make(
      `<span id="names">City</span>${el(`${VALUE} aria-label="Fruit" aria-labelledby="names"`)}`,
    );
    expect(trigger().getAttribute('aria-label')).toBe('Fruit');
    expect(trigger().getAttribute('aria-labelledby')).toBe('names');
    expect(get('arn-select').hasAttribute('aria-label')).toBe(false);
    expect(get('arn-select').hasAttribute('aria-labelledby')).toBe(false);
  });

  it('the parts have the texts of the config, live', async () => {
    const fixture = await make(
      `<div arnConfig [messages]="{ select: { clearLabel: 'Sil', listLabel: 'Liste' } }">${el(
        `${VALUE} clearable aria-label="F"`,
      )}</div>`,
      (host) => {
        host.value.set('b');
      },
    );

    expect(get('.arn-select-clear').getAttribute('aria-label')).toBe('Sil');
    await click(fixture, trigger());
    expect(list().getAttribute('aria-label')).toBe('Liste');
  });

  for (const grouped of [false, true]) {
    it(`axe: ${grouped ? 'groups' : 'plain'}, closed and open`, async () => {
      const fixture = await make(field(el(`${VALUE} clearable`)), (host) => {
        host.options.set(grouped ? GROUPED : FRUITS);
        host.value.set('b');
      });

      await expectClean();
      await click(fixture, trigger());
      expect(panel()).not.toBeNull();
      await expectClean();
      await press(fixture, '{ArrowDown}');
      await expectClean();
    });
  }

  for (const loading of [false, true]) {
    it(`axe: ${loading ? 'loading' : 'empty'}, with no options`, async () => {
      const fixture = await make(field(el()), (host) => {
        host.options.set([]);
        host.loading.set(loading);
      });

      await click(fixture, trigger());
      expect(get('[role=status]').textContent).toBe(loading ? 'Loading…' : 'No options');
      await expectClean();
    });
  }

  it('axe: disabled, read-only and invalid', async () => {
    await make(
      field(el(`${VALUE} disabled`)) +
        field(el(`${VALUE} readonly variant="filled"`)) +
        field(el(`${VALUE} required`)).replace('<arn-field>', '<arn-field [invalid]="true">'),
    );
    await expectClean();
  });
});

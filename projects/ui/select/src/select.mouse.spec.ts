import { userEvent } from 'vitest/browser';
import { moveOnto } from '../../testing/pointer';
import {
  active,
  cleanup,
  click,
  el,
  find,
  get,
  list,
  make,
  many,
  openByKey,
  option,
  page,
  panel,
  press,
  settle,
  text,
  trigger,
} from './select.testing';

describe('ArnSelect mouse', () => {
  afterEach(cleanup);

  it('the trigger opens and closes, focus is on it', async () => {
    const fixture = await make(el());

    await click(fixture, trigger());
    expect(panel()).not.toBeNull();
    expect(page().activeElement).toBe(trigger());
    await click(fixture, trigger());
    expect(panel()).toBeNull();
    await click(fixture, trigger());
    expect(panel()).not.toBeNull();
  });

  it('an option picks, closes, and another can be picked', async () => {
    const fixture = await make(el());

    await click(fixture, trigger());
    await click(fixture, option('Cherry'));
    expect(fixture.componentInstance.value()).toBe('c');
    expect(panel()).toBeNull();
    expect(text()).toBe('Cherry');
    expect(page().activeElement).toBe(trigger());
    await click(fixture, trigger());
    await click(fixture, option('Banana'));
    expect(fixture.componentInstance.value()).toBe('b');
  });

  it('the selected option again: the value stays, it closes', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('c');
    });

    await click(fixture, trigger());
    await click(fixture, option('Cherry'));
    expect(fixture.componentInstance.value()).toBe('c');
    expect(panel()).toBeNull();
  });

  it('a click by a script or a screen reader (no place) opens it', async () => {
    const fixture = await make(el());

    trigger().click();
    await settle(fixture);
    expect(panel()).not.toBeNull();
  });

  it('a native label around it focuses it, and does not open it', async () => {
    const fixture = await make(`<label><b class="name">Fruit</b>${el()}</label>`);

    await click(fixture, get('.name'));
    expect(page().activeElement).toBe(trigger());
    expect(panel()).toBeNull();
  });

  it('the option under the pointer is active; the ring is for the keyboard only', async () => {
    const fixture = await make(el());

    await click(fixture, trigger());
    expect(find('[data-focus-visible]')).toBeNull();
    await moveOnto(option('Cherry'));
    await settle(fixture);
    expect(active()).toBe('Cherry');
    expect(find('[data-focus-visible]')).toBeNull();
    await press(fixture, '{ArrowDown}');
    expect(active()).toBe('Coconut');
    expect(find('[data-focus-visible]')).toBe(option('Coconut'));
    await moveOnto(option('Date'));
    await settle(fixture);
    expect(active()).toBe('Coconut');
  });

  it('a list that scrolls under a still pointer does not change the active option', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set(many(60));
    });

    await openByKey(fixture);
    await moveOnto(option('Item 3'));
    await settle(fixture);
    expect(active()).toBe('Item 3');
    await press(fixture, '{End}');
    expect(list().scrollTop).toBeGreaterThan(0);
    expect(active()).toBe('Item 59');
  });

  it('the clear button: clears, does not open, focus on the trigger, not in the Tab order', async () => {
    const fixture = await make(el('[(value)]="value" clearable'), (host) => {
      host.value.set('c');
    });

    await userEvent.click(get('.before'));
    await userEvent.tab();
    await userEvent.tab();
    expect(page().activeElement?.className).toBe('after');
    await click(fixture, get('.arn-select-clear'));
    expect(fixture.componentInstance.value()).toBeNull();
    expect(panel()).toBeNull();
    expect(page().activeElement).toBe(trigger());
    expect(find('.arn-select-clear')).toBeNull();
    expect(text()).toBe('Select an option');
  });
});

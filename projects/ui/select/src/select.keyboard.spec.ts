import { userEvent } from 'vitest/browser';
import {
  active,
  burst,
  cleanup,
  el,
  field,
  list,
  make,
  many,
  openByKey,
  option,
  page,
  panel,
  press,
  settle,
  sleep,
  tabTo,
  text,
  trigger,
} from './select.testing';

describe('ArnSelect keyboard', () => {
  afterEach(cleanup);

  for (const key of ['{ArrowDown}', '{ArrowUp}', '{Enter}', '[Space]']) {
    it(`closed: ${key} opens`, async () => {
      const fixture = await make(el());

      await tabTo(fixture);
      await press(fixture, key);
      expect(panel()).not.toBeNull();
      expect(active()).toBe('Apple');
      expect(fixture.componentInstance.value()).toBeNull();
    });
  }

  it('closed: a letter opens on the match', async () => {
    const fixture = await make(el());

    await tabTo(fixture);
    await press(fixture, 'b');
    expect(panel()).not.toBeNull();
    expect(active()).toBe('Banana');
  });

  it('closed: a letter finds the first option too', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set([{ id: 'v', name: 'Avocado' }, ...many(3), { id: 'x', name: 'Apple' }]);
    });

    await tabTo(fixture);
    await press(fixture, 'a');
    expect(active()).toBe('Avocado');
    await sleep(600);
    await press(fixture, 'a');
    expect(active()).toBe('Apple');
  });

  it('closed: two quick letters open on the match of both', async () => {
    const fixture = await make(el());

    await tabTo(fixture);
    await press(fixture, 'co');
    expect(active()).toBe('Coconut');
  });

  it('opens on the selected option', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('c');
    });

    await openByKey(fixture);
    expect(active()).toBe('Cherry');
  });

  it('Home, End, Page keys and arrows; the disabled option is skipped', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    expect(active()).toBe('Apple');
    await press(fixture, '{End}');
    expect(active()).toBe('New Zealand');
    await press(fixture, '{Home}');
    expect(active()).toBe('Apple');
    await press(fixture, '{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(active()).toBe('Coconut');
    await press(fixture, '{ArrowDown}');
    expect(active()).toBe('Elderberry');
    await press(fixture, '{ArrowUp}');
    expect(active()).toBe('Coconut');
    await press(fixture, '{PageDown}');
    expect(active()).toBe('New Zealand');
    await press(fixture, '{PageUp}');
    expect(active()).toBe('Apple');
  });

  it('open: letters move to the match, a disabled match is skipped', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    await press(fixture, 'e');
    expect(active()).toBe('Elderberry');
    await sleep(600);
    await press(fixture, 'd');
    expect(active()).toBe('Elderberry');
  });

  it('open: a letter and Enter without a pause pick the match', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    await press(fixture, 'b{Enter}');
    expect(fixture.componentInstance.value()).toBe('b');
  });

  it('open: typeahead takes a space inside a label', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    await press(fixture, 'new[Space]z');
    expect(active()).toBe('New Zealand');
    expect(fixture.componentInstance.value()).toBeNull();
  });

  it('open: the same letter goes through the options that start with it', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    await press(fixture, 'c');
    expect(active()).toBe('Cherry');
    await press(fixture, 'c');
    expect(active()).toBe('Coconut');
    await press(fixture, 'c');
    expect(active()).toBe('Cherry');
  });

  for (const key of ['{Enter}', '[Space]']) {
    it(`open: ${key} picks, closes, focus stays on the trigger`, async () => {
      const fixture = await make(el());

      await openByKey(fixture);
      await press(fixture, `{ArrowDown}${key}`);
      expect(fixture.componentInstance.value()).toBe('b');
      expect(panel()).toBeNull();
      expect(text()).toBe('Banana');
      expect(page().activeElement).toBe(trigger());
    });
  }

  it('picking the selected option again keeps the value and closes', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('b');
    });

    await openByKey(fixture);
    await press(fixture, '{Enter}');
    expect(fixture.componentInstance.value()).toBe('b');
    expect(panel()).toBeNull();
  });

  it('Escape closes, keeps value and focus; it opens again', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('b');
    });

    await openByKey(fixture);
    await press(fixture, '{ArrowDown}{Escape}');
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.value()).toBe('b');
    expect(page().activeElement).toBe(trigger());
    await press(fixture, '{ArrowDown}');
    expect(active()).toBe('Banana');
  });

  it('Tab closes and moves on, nothing is picked', async () => {
    const fixture = await make(el());

    await openByKey(fixture);
    await press(fixture, '{ArrowDown}');
    await userEvent.tab();
    await settle(fixture);
    expect(panel()).toBeNull();
    expect(page().activeElement?.className).toBe('after');
    expect(fixture.componentInstance.value()).toBeNull();
  });

  it('quick real keys from closed: nothing is lost', async () => {
    const fixture = await make(el());

    await tabTo(fixture);
    await press(fixture, '{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
    expect(fixture.componentInstance.value()).toBe('e');
    expect(panel()).toBeNull();
  });

  it('a key burst in one task from closed: nothing is lost', async () => {
    const fixture = await make(el());

    await tabTo(fixture);
    burst('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    await settle(fixture);
    expect(fixture.componentInstance.value()).toBe('c');
    expect(panel()).toBeNull();
  });

  it('a long list scrolls to the active option, the page does not', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set(many(60));
      host.value.set('40');
    });
    const inView = (label: string): boolean => {
      const view = list().getBoundingClientRect();
      const item = option(label).getBoundingClientRect();

      return item.bottom <= view.bottom + 1 && item.top >= view.top - 1;
    };

    await openByKey(fixture);
    expect(inView('Item 40')).toBe(true);
    await press(fixture, '{End}');
    expect(inView('Item 59')).toBe(true);
    await press(fixture, '{Home}');
    expect(inView('Item 0')).toBe(true);
    expect(page().defaultView?.scrollY).toBe(0);
  });

  it('arn-field label focuses and names it, and does not open it', async () => {
    const fixture = await make(field(el()));

    await openByKey(fixture);
    expect(trigger().labels[0]?.textContent).toContain('Fruit');
    await press(fixture, '{Escape}');
    trigger().blur();
    await userEvent.click(page().querySelector('label') as HTMLElement);
    await settle(fixture);
    expect(page().activeElement).toBe(trigger());
    expect(panel()).toBeNull();
  });

  it('a shortcut with Ctrl or Meta is left alone; Delete clears only a clearable select', async () => {
    const fixture = await make(el('[(value)]="value" [clearable]="clearable()"'), (host) => {
      host.value.set('b');
    });

    await tabTo(fixture);
    burst('Shift');
    trigger().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true }),
    );
    await settle(fixture);
    expect(panel()).toBeNull();
    await press(fixture, '{Delete}');
    expect(fixture.componentInstance.value()).toBeNull();
    expect(panel()).toBeNull();
    fixture.componentInstance.value.set('b');
    await settle(fixture);
    await press(fixture, '{Backspace}');
    expect(fixture.componentInstance.value()).toBeNull();

    fixture.componentInstance.value.set('b');
    fixture.componentInstance.clearable.set(false);
    await settle(fixture);
    // Not Backspace: left alone, it is the "back" key of WebKit (Playwright)
    await press(fixture, '{Delete}');
    expect(fixture.componentInstance.value()).toBe('b');
  });
});

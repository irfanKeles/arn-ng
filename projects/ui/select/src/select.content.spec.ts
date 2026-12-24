import {
  active,
  burst,
  cleanup,
  click,
  el,
  find,
  FRUITS,
  get,
  GROUPED,
  labels,
  make,
  openByKey,
  option,
  page,
  panel,
  press,
  settle,
  text,
  textOf,
  trigger,
} from './select.testing';
import { userEvent } from 'vitest/browser';

const OWN = `<ng-template [arnSelectOption]="[]" let-o let-selected="selected" let-off="disabled">
  <i class="ico" style="display: inline-block; inline-size: 20px; block-size: 12px">*</i>
  <b [class.sel]="selected" [class.off]="off">{{ $any(o).name }}!</b>
</ng-template>`;

describe('ArnSelect content', () => {
  afterEach(cleanup);

  it('groups: named groups, arrows and letters cross them', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set(GROUPED);
    });

    await openByKey(fixture);

    const groups = Array.from(page().querySelectorAll('[role=group]'));

    expect(
      groups.map((group) =>
        textOf(page().getElementById(group.getAttribute('aria-labelledby') ?? '')),
      ),
    ).toEqual(['Fruit', 'Vegetable']);
    expect(groups[1]?.contains(option('Kale'))).toBe(true);
    await press(fixture, '{ArrowDown}{ArrowDown}');
    expect(active()).toBe('Kale');
    await press(fixture, 'l{Enter}');
    expect(fixture.componentInstance.value()).toBe('l');
  });

  it('groups: scattered members come together, the keys follow what is shown', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set([
        { id: '1', name: 'Kale', kind: 'Vegetable' },
        { id: '2', name: 'Water', kind: null },
        { id: '3', name: 'Apple', kind: 'Fruit' },
        { id: '4', name: 'Leek', kind: 'Vegetable' },
        { id: '5', name: 'Salt', kind: '' },
      ]);
    });
    const seen: (string | null)[] = [];

    await openByKey(fixture);
    expect(labels()).toEqual(['Kale', 'Leek', 'Water', 'Salt', 'Apple']);
    expect(page().querySelectorAll('[role=group]')).toHaveLength(2);

    for (let i = 0; i < 5; i++) {
      seen.push(active());
      await press(fixture, '{ArrowDown}');
    }

    expect(seen).toEqual(labels());
    await click(fixture, option('Salt'));
    expect(fixture.componentInstance.value()).toBe('5');
  });

  it('a click on a disabled option or a group label does nothing and keeps the panel open', async () => {
    const fixture = await make(el(), (host) => {
      host.options.set([...FRUITS, ...GROUPED.slice(2)]);
    });

    await click(fixture, trigger());
    await userEvent.click(option('Date'), { force: true });
    await userEvent.click(get('.arn-select-group-label'));
    await settle(fixture);
    expect(fixture.componentInstance.value()).toBeNull();
    expect(panel()).not.toBeNull();
    expect(page().activeElement).toBe(trigger());
  });

  it('a selected disabled option shows and can be replaced', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('d');
    });

    expect(text()).toBe('Date');
    await openByKey(fixture);
    expect(option('Date').getAttribute('aria-selected')).toBe('true');
    await press(fixture, '{Home}{Enter}');
    expect(fixture.componentInstance.value()).toBe('a');
    expect(panel()).toBeNull();
  });

  it('own option template: rendered, clickable inside, letters use the label', async () => {
    const fixture = await make(el('[(value)]="value"', OWN), (host) => {
      host.value.set('b');
    });

    await openByKey(fixture);
    expect(option('*Banana!').querySelector('b')?.className).toBe('sel');
    expect(option('*Date!').querySelector('b')?.className).toBe('off');
    expect(text()).toBe('Banana');
    await press(fixture, 'c');
    expect(active()).toBe('*Cherry!');
    await click(fixture, get('[data-active] .ico'));
    expect(fixture.componentInstance.value()).toBe('c');
  });

  it('own value template: what the closed select shows; not for the placeholder', async () => {
    const fixture = await make(
      el(
        '[(value)]="value" placeholder="Pick"',
        '<ng-template [arnSelectValue]="[]" let-o><em>{{ $any(o).id }}: {{ $any(o).name }}</em></ng-template>',
      ),
    );

    expect(text()).toBe('Pick');
    fixture.componentInstance.value.set('c');
    await settle(fixture);
    expect(trigger().querySelector('em')?.textContent).toBe('c: Cherry');
  });

  it('own option template: a value set from outside keeps the elements', async () => {
    const fixture = await make(el('[(value)]="value"', OWN));

    await openByKey(fixture);

    const before = option('*Cherry!');

    fixture.componentInstance.value.set('c');
    await settle(fixture);
    expect(option('*Cherry!')).toBe(before);
    expect(before.querySelector('b')?.className).toBe('sel');
  });

  describe('options change while open', () => {
    it('one is added before: the active option stays, the keys follow the new order', async () => {
      const fixture = await make(el());

      await openByKey(fixture);
      await press(fixture, '{ArrowDown}');
      fixture.componentInstance.options.set([{ id: 'n', name: 'Aaa' }, ...FRUITS]);
      await settle(fixture);
      expect(active()).toBe('Banana');
      await press(fixture, '{ArrowUp}{ArrowUp}{Enter}');
      expect(fixture.componentInstance.value()).toBe('n');
    });

    it('the list is replaced by equal new objects: the active option stays', async () => {
      const fixture = await make(el());

      await openByKey(fixture);
      await press(fixture, '{ArrowDown}');
      fixture.componentInstance.options.set(FRUITS.map((fruit) => ({ ...fruit })));
      await settle(fixture);
      expect(active()).toBe('Banana');
      await press(fixture, '{ArrowDown}{Enter}');
      expect(fixture.componentInstance.value()).toBe('c');
    });

    it('the active one is removed: another is active, Enter never picks the removed one', async () => {
      const fixture = await make(el());

      await openByKey(fixture);
      await press(fixture, '{ArrowDown}');
      fixture.componentInstance.options.set(FRUITS.filter(({ id }) => id !== 'b'));
      await settle(fixture);
      expect(active()).toBe('Apple');
      await press(fixture, '{Enter}');
      expect(fixture.componentInstance.value()).toBe('a');
    });

    it('the active one is removed and Enter comes in the same task: nothing is picked', async () => {
      const fixture = await make(el());

      await openByKey(fixture);
      await press(fixture, '{ArrowDown}');
      fixture.componentInstance.options.set(FRUITS.filter(({ id }) => id !== 'b'));
      burst('Enter');
      await settle(fixture);
      expect(fixture.componentInstance.value()).toBeNull();
      expect(panel()).not.toBeNull();
    });

    it('the selected one is removed and comes back: the value is never lost', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fixture = await make(el(), (host) => {
        host.value.set('c');
      });

      await openByKey(fixture);
      fixture.componentInstance.options.set(FRUITS.filter(({ id }) => id !== 'c'));
      await settle(fixture);
      expect(fixture.componentInstance.value()).toBe('c');
      fixture.componentInstance.options.set(FRUITS);
      await settle(fixture);
      expect(fixture.componentInstance.value()).toBe('c');
      expect(option('Cherry').getAttribute('aria-selected')).toBe('true');
      expect(panel()).not.toBeNull();
      warn.mockRestore();
    });
  });

  describe('loading and empty', () => {
    it('options arrive after opening: value kept, selected one active, Enter works', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const fixture = await make(el(), (host) => {
        host.options.set(undefined);
        host.loading.set(true);
        host.value.set('c');
      });

      expect(text()).toBe('Select an option');
      await openByKey(fixture);
      expect(active()).toBeNull();
      expect(get('.arn-select-status').textContent).toBe('Loading…');
      fixture.componentInstance.options.set(FRUITS);
      fixture.componentInstance.loading.set(false);
      await settle(fixture);
      expect(find('.arn-select-status')).toBeNull();
      expect(text()).toBe('Cherry');
      expect(active()).toBe('Cherry');
      await press(fixture, '{ArrowDown}{Enter}');
      expect(fixture.componentInstance.value()).toBe('o');
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('keys pressed on the empty list do not break it', async () => {
      const fixture = await make(el(), (host) => {
        host.options.set([]);
      });

      await openByKey(fixture);
      expect(get('.arn-select-status').textContent).toBe('No options');
      await press(fixture, '{ArrowDown}{Enter}x{End}');
      expect(fixture.componentInstance.value()).toBeNull();
      fixture.componentInstance.options.set(FRUITS);
      await settle(fixture);
      expect(active()).toBe('Apple');
      await press(fixture, '{Enter}');
      expect(fixture.componentInstance.value()).toBe('a');
    });

    it('loading more: the text is below the options that are there', async () => {
      const fixture = await make(el(), (host) => {
        host.loading.set(true);
      });

      await click(fixture, trigger());
      expect(labels()).toHaveLength(FRUITS.length);
      expect(get('.arn-select-status').getBoundingClientRect().top).toBeGreaterThan(
        get('[role=listbox]').getBoundingClientRect().top,
      );
    });
  });
});

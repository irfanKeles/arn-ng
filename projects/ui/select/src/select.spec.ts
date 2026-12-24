import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideArn } from '@arn-ng/ui/core';
import type { MockInstance } from 'vitest';
import {
  cleanup,
  click,
  el,
  find,
  FRUITS,
  get,
  labels,
  make,
  openByKey,
  option,
  panel,
  press,
  SelectHost,
  settle,
  text,
  trigger,
} from './select.testing';

describe('ArnSelect', () => {
  afterEach(cleanup);

  describe('options', () => {
    it('a list of strings or numbers needs nothing else', async () => {
      const fixture = await make(
        '<arn-select [options]="options()" [(value)]="value" />',
        (host) => {
          host.options.set([10, 20, 0]);
        },
      );

      await click(fixture, trigger());
      expect(labels()).toEqual(['10', '20', '0']);
      await click(fixture, option('0'));
      expect(fixture.componentInstance.value()).toBe(0);
      expect(text()).toBe('0');
    });

    it('functions of the class instead of field names', async () => {
      const fixture = await make(
        '<arn-select [options]="$any(options())" [optionLabel]="nameOf" [optionValue]="idOf" [(value)]="value" />',
      );

      await click(fixture, trigger());
      await click(fixture, option('Cherry'));
      expect(fixture.componentInstance.value()).toBe('c');
    });

    it('without optionValue the value is the option itself; compareWith takes a function', async () => {
      const fixture = await make(
        '<arn-select [options]="$any(options())" optionLabel="name" [compareWith]="$any(byId)" [(value)]="value" />',
        (host) => {
          host.value.set({ id: 'b' });
        },
      );

      expect(text()).toBe('Banana');
      await click(fixture, trigger());
      await click(fixture, option('Cherry'));
      expect(fixture.componentInstance.value()).toBe(FRUITS[2]);
    });
  });

  describe('a value that is not in the options', () => {
    let warn: MockInstance<typeof console.warn>;

    beforeEach(() => {
      warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    });

    afterEach(() => {
      warn.mockRestore();
    });

    it('an id: the placeholder, a warning once, the clear button; the label when it comes', async () => {
      const fixture = await make(el('[(value)]="value" clearable'), (host) => {
        host.value.set('new');
      });

      expect(text()).toBe('Select an option');
      expect(find('.arn-select-clear')).not.toBeNull();
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain('not one of the options');
      fixture.componentInstance.options.set(FRUITS.slice(1));
      await settle(fixture);
      expect(warn).toHaveBeenCalledTimes(1);
      fixture.componentInstance.options.set([...FRUITS, { id: 'new', name: 'Quince' }]);
      await settle(fixture);
      expect(text()).toBe('Quince');
      expect(fixture.componentInstance.value()).toBe('new');
    });

    it('no warning while the options are loading, or there are none yet', async () => {
      const fixture = await make(el(), (host) => {
        host.value.set('new');
        host.options.set([]);
      });

      fixture.componentInstance.loading.set(true);
      fixture.componentInstance.options.set(FRUITS);
      await settle(fixture);
      expect(warn).not.toHaveBeenCalled();
    });

    it('a whole option: its own label, no warning', async () => {
      await make(
        '<arn-select [options]="$any(options())" optionLabel="name" [(value)]="value" />',
        (host) => {
          host.value.set({ id: 'old', name: 'Quince' });
        },
      );
      expect(text()).toBe('Quince');
      expect(warn).not.toHaveBeenCalled();
    });

    it('objects without optionLabel: a warning once', async () => {
      const fixture = await make('<arn-select [options]="options()" [(value)]="value" />');

      fixture.componentInstance.options.set([...FRUITS]);
      await settle(fixture);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(String(warn.mock.calls[0]?.[0])).toContain('optionLabel');
    });
  });

  describe('events', () => {
    const LOGGED = el(
      `[(value)]="value" clearable (input)="log.push(['input', value()])" (change)="log.push(['change', value()])" ` +
        `(optionSelect)="log.push(['optionSelect', $any($event)?.name ?? $event, value()])" ` +
        `(opened)="log.push(['opened'])" (closed)="onClosed($event)"`,
    );

    it('a pick: value, input, change, optionSelect with the option, closed', async () => {
      const fixture = await make(LOGGED);

      await openByKey(fixture);
      await press(fixture, '{ArrowDown}{Enter}');
      expect(fixture.componentInstance.log).toEqual([
        ['opened'],
        ['input', 'b'],
        ['change', 'b'],
        ['optionSelect', 'Banana', 'b'],
        ['closed', 'close'],
      ]);
    });

    it('a clear: the same with null, and nothing is opened', async () => {
      const fixture = await make(LOGGED, (host) => {
        host.value.set('b');
      });

      await click(fixture, get('.arn-select-clear'));
      expect(fixture.componentInstance.log).toEqual([
        ['input', null],
        ['change', null],
        ['optionSelect', null, null],
      ]);
    });

    it('a change by code and picking the selected option again send nothing', async () => {
      const fixture = await make(LOGGED);

      fixture.componentInstance.value.set('b');
      await settle(fixture);
      await openByKey(fixture);
      await press(fixture, '{Enter}');
      expect(fixture.componentInstance.log).toEqual([['opened'], ['closed', 'close']]);
    });

    it('the DOM events bubble from the host and cross a shadow root', async () => {
      const seen: [string, EventTarget | null, boolean][] = [];
      const fixture = await make(el());
      const listen = (event: Event): void => {
        seen.push([event.type, event.target, event.composed]);
      };

      get('arn-select').parentElement?.addEventListener('input', listen);
      get('arn-select').parentElement?.addEventListener('change', listen);
      await openByKey(fixture);
      await press(fixture, '{Enter}');
      expect(seen).toEqual([
        ['input', get('arn-select'), true],
        ['change', get('arn-select'), true],
      ]);
    });

    it('every way of closing sends one closed, with its reason', async () => {
      const fixture = await make(`<div class="box">${LOGGED}</div>`);
      const host = fixture.componentInstance;
      const reasonOf = async (close: () => Promise<unknown>): Promise<unknown[]> => {
        await openByKey(fixture);
        host.log.length = 0;
        await close();
        await settle(fixture);
        expect(panel()).toBeNull();

        return host.log.filter((entry) => Array.isArray(entry) && entry[0] === 'closed');
      };

      expect(await reasonOf(() => press(fixture, '{Escape}'))).toEqual([['closed', 'escape']]);
      expect(await reasonOf(() => press(fixture, '{Enter}'))).toEqual([['closed', 'close']]);
      expect(await reasonOf(() => press(fixture, '{Tab}'))).toEqual([['closed', 'close']]);
      expect(await reasonOf(() => click(fixture, trigger()))).toEqual([['closed', 'close']]);
      expect(await reasonOf(() => click(fixture, get('.outside')))).toEqual([
        ['closed', 'outside'],
      ]);
      expect(
        await reasonOf(async () => {
          get('.box').style.display = 'none';
          await settle(fixture);
          await settle(fixture);
        }),
      ).toEqual([['closed', 'origin-hidden']]);
    });

    it('destroyed while open: the panel goes, no error', async () => {
      const fixture = await make(`@if (shown()) {${LOGGED}}`);

      await openByKey(fixture);
      fixture.componentInstance.shown.set(false);
      await settle(fixture);
      expect(panel()).toBeNull();
    });

    it('destroyed by its own change event: no error', async () => {
      const fixture = await make(
        `@if (shown()) {${el('[(value)]="value" (change)="shown.set(false)" (optionSelect)="log.push(1)"')}}`,
      );

      await openByKey(fixture);
      await press(fixture, '{Enter}');
      expect(fixture.componentInstance.value()).toBe('a');
      expect(find('arn-select')).toBeNull();
      expect(panel()).toBeNull();
    });
  });

  describe('look settings', () => {
    it('size and variant: own, then defaults.input, then the size config', async () => {
      TestBed.configureTestingModule({
        providers: [provideArn({ size: 'lg', defaults: { input: { variant: 'filled' } } })],
      });

      const fixture = await make(
        `${el('[(value)]="value" [size]="size()" [variant]="variant()"')}<input arnInput />`,
      );
      const host = get('arn-select');

      expect([host.dataset['size'], host.dataset['variant']]).toEqual(['lg', 'filled']);
      await click(fixture, trigger());
      expect(panel()?.dataset['size']).toBe('lg');
      fixture.componentInstance.size.set('xs');
      fixture.componentInstance.variant.set('outline');
      await settle(fixture);
      expect([host.dataset['size'], host.dataset['variant']]).toEqual(['xs', 'outline']);
      expect(panel()?.dataset['size']).toBe('xs');
    });

    it('panelClass is on the pane; a token in it reaches the panel', async () => {
      const fixture = await make(el('[(value)]="value" panelClass="mine"'));

      await click(fixture, trigger());
      get('.mine').style.setProperty('--arn-select-panel-radius', '3px');
      expect(getComputedStyle(get('.arn-select-panel')).borderTopLeftRadius).toBe('3px');
    });
  });

  it('a closed select has no panel, no effect left behind and one element per part', async () => {
    const fixture = await make(el('[(value)]="value" clearable'));

    await openByKey(fixture);
    await press(fixture, '{Escape}');
    expect(find('.arn-overlay-host')).toBeNull();
    expect(get('arn-select').children).toHaveLength(1);
  });

  it('renders on the server without an error or a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      SelectHost,
      `<arn-field><label arnFieldLabel>A</label>${el('[(value)]="value" required')}</arn-field>`,
    );

    const fixture = TestBed.createComponent(SelectHost);

    fixture.componentInstance.value.set('b');
    await fixture.whenStable();

    const element = (fixture.nativeElement as HTMLElement).querySelector('[role=combobox]');

    expect([element?.textContent.trim(), element?.getAttribute('aria-required')]).toEqual([
      'Banana',
      'true',
    ]);
    expect(warn).not.toHaveBeenCalled();
    fixture.destroy();
    warn.mockRestore();
  });
});

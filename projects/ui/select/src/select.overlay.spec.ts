import { ChangeDetectionStrategy, Component } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { openTopLayerDialog } from '../../testing/overlay';
import { ArnSelect } from './select';
import {
  cleanup,
  click,
  css,
  el,
  type Fixture,
  find,
  FRUITS,
  get,
  make,
  many,
  option,
  page,
  panel,
  press,
  settle,
  sleep,
  tabTo,
  trigger,
} from './select.testing';

const rect = (element: Element | null): DOMRect => {
  if (!element) {
    throw new Error('No element');
  }

  return element.getBoundingClientRect();
};
/** The gap between the trigger and the panel below it. */
const gap = (): number => Math.round(rect(panel()).top - rect(trigger()).bottom);

/** The option is really on top at its own center. */
function onTop(label: string): boolean {
  const element = option(label);
  const { left, top, width, height } = rect(element);

  return element.contains(page().elementFromPoint(left + width / 2, top + height / 2));
}

@Component({
  selector: 'arn-select-in-dialog',
  imports: [ArnSelect],
  template: '<arn-select [options]="options" aria-label="Fruit" />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SelectInDialog {
  readonly options = ['Apple', 'Banana', 'Cherry'];
}

describe('ArnSelect panel', () => {
  afterEach(cleanup);

  const view = (): Window => page().defaultView as Window;

  it('room below: opens below, 4px away, as wide as the trigger', async () => {
    const fixture = await make(`<div style="inline-size: 300px">${el()}</div>`);

    await click(fixture, trigger());
    expect(gap()).toBe(4);
    expect(find('.arn-overlay-pane')?.dataset['side']).toBe('bottom');
    expect(Math.round(rect(panel()).width)).toBe(Math.round(rect(trigger()).width));
  });

  it('a trigger from edge to edge: the panel stays in the viewport and beside the trigger', async () => {
    const fixture = await make(el());

    await click(fixture, trigger());
    expect(rect(panel()).left).toBeGreaterThanOrEqual(0);
    expect(rect(panel()).right).toBeLessThanOrEqual(page().documentElement.clientWidth);
    expect(gap()).toBe(4);
  });

  it('a narrow trigger: as wide as the longest option, up to 24rem, then it wraps', async () => {
    const fixture = await make(`<div style="inline-size: 90px">${el()}</div>`, (host) => {
      host.options.set([{ id: '1', name: 'A name that is longer than the trigger' }]);
    });

    await click(fixture, trigger());
    expect(rect(panel()).width).toBeGreaterThan(150);

    const oneLine = rect(option('A name that is longer than the trigger')).height;

    fixture.componentInstance.options.set([{ id: '1', name: 'word '.repeat(40) }]);
    await settle(fixture);
    expect(Math.round(rect(panel()).width)).toBe(384);
    expect(rect(get('[role=option]')).height).toBeGreaterThan(oneLine * 1.5);
  });

  it('a long list: 20rem high; a small viewport: what fits beside the trigger', async () => {
    const fixture = await make(`<div class="space" style="block-size: 0"></div>${el()}`, (host) => {
      host.options.set(many(60));
    });

    await click(fixture, trigger());
    expect(Math.round(rect(panel()).height)).toBe(320);
    await press(fixture, '{Escape}');
    // The trigger near the middle: less than 20rem on either side
    get('.space').style.blockSize = `${String(view().innerHeight / 2 - 60)}px`;
    css('.arn-select-panel { --arn-select-panel-max-block-size: 60rem }');
    await click(fixture, trigger());
    expect(rect(panel()).bottom).toBeLessThanOrEqual(view().innerHeight);
    expect(rect(panel()).top).toBeGreaterThanOrEqual(0);
    expect(gap()).toBe(4);
  });

  it('end of the page, already scrolled: opens above; also when the options come later', async () => {
    const fixture = await make(`<div style="block-size: 1500px"></div>${el()}`, (host) => {
      host.options.set([]);
      host.loading.set(true);
    });

    view().scrollTo(0, page().documentElement.scrollHeight);
    await settle(fixture);
    await click(fixture, trigger());
    fixture.componentInstance.options.set(FRUITS);
    await settle(fixture);
    expect(rect(panel()).bottom).toBeLessThanOrEqual(rect(trigger()).top);
    expect(rect(panel()).top).toBeGreaterThanOrEqual(0);
    expect(find('.arn-overlay-pane')?.dataset['side']).toBe('top');
  });

  it('scrolling the page: the panel stays at the trigger', async () => {
    const fixture = await make(
      `<div style="block-size: 200px"></div>${el()}<div style="block-size: 1500px"></div>`,
    );

    await click(fixture, trigger());
    view().scrollTo(0, 100);
    await settle(fixture);
    expect(view().scrollY).toBe(100);
    expect(gap()).toBe(4);
  });

  it('screen edge: the panel stays inside', async () => {
    const fixture = await make(
      `<div style="position: absolute; inset-block-start: 60px; inset-inline-end: -100px; inline-size: 192px">${el()}</div>`,
    );

    trigger().focus({ preventScroll: true });
    await press(fixture, '{ArrowDown}');
    expect(rect(panel()).right).toBeLessThanOrEqual(page().documentElement.clientWidth);
  });

  it('RTL: direction and start edge follow, the arrow is at the end', async () => {
    const fixture = await make(
      `<div arnConfig direction="rtl" style="inline-size: 300px">${el('[(value)]="value" clearable')}</div>`,
      (host) => {
        host.value.set('a');
      },
    );

    await click(fixture, trigger());
    expect(getComputedStyle(get('.arn-select-panel')).direction).toBe('rtl');
    expect(Math.round(rect(panel()).right)).toBe(Math.round(rect(trigger()).right));
    expect(rect(get('.arn-select-trigger .arn-select-icon')).left).toBeLessThan(
      rect(get('.arn-select-value')).left,
    );
    expect(rect(get('.arn-select-clear')).right).toBeLessThanOrEqual(
      rect(get('.arn-select-value')).left + 1,
    );
    await press(fixture, '{ArrowDown}{Enter}');
    expect(fixture.componentInstance.value()).toBe('b');
  });

  it('an outside click closes, the value stays, it opens again', async () => {
    const fixture = await make(el(), (host) => {
      host.value.set('c');
    });

    await click(fixture, trigger());
    await click(fixture, get('.outside'));
    expect(panel()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.value()).toBe('c');
    await click(fixture, trigger());
    expect(panel()).not.toBeNull();
  });

  it('exit animation of the consumer: the options stay until it ends; it can open again', async () => {
    css(
      '@keyframes arn-test-out { to { opacity: 0 } } .arn-overlay-pane[data-state="closed"] { animation: arn-test-out 300ms }',
    );

    const fixture = await make(el('[(value)]="value" (closed)="onClosed($event)"'));

    await tabTo(fixture);
    await press(fixture, '{ArrowDown}');
    await userEvent.keyboard('{Escape}');
    await sleep(100);
    expect(find('.arn-overlay-pane')?.dataset['state']).toBe('closed');
    expect(page().querySelectorAll('[role=option]')).toHaveLength(8);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    await press(fixture, '{ArrowDown}');
    await sleep(400);
    expect(page().querySelectorAll('[role=listbox]')).toHaveLength(1);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.log).toEqual([['closed', 'escape']]);
    await press(fixture, '{ArrowDown}{Enter}');
    expect(fixture.componentInstance.value()).toBe('b');
  });

  it('in a sticky cell of a scrolling table: closes when the trigger goes under the header', async () => {
    const fixture = await make(
      `<div class="table" style="block-size: 200px; overflow: auto"><table>
        <thead><tr><th style="position: sticky; inset-block-start: 0; block-size: 40px; background: white">H</th></tr></thead>
        <tbody><tr><td style="inline-size: 200px">${el()}</td></tr>
        <tr><td><div style="block-size: 900px"></div></td></tr></tbody></table></div>`,
    );

    await click(fixture, trigger());
    get('.table').scrollTop = 10;
    await settle(fixture);
    expect(gap()).toBe(4);
    get('.table').scrollTop = 300;
    await settle(fixture);
    await settle(fixture);
    expect(panel()).toBeNull();
  });

  describe('in an arn modal', () => {
    const start = async (): Promise<Fixture> => {
      const fixture = await make(
        `<ng-template #modal><div class="modal-body" role="dialog" aria-label="M" style="padding: 20px; background: white; inline-size: 300px">
          <button class="first">x</button>${el()}</div></ng-template>`,
      );

      fixture.componentInstance.openModal();
      await settle(fixture);
      await settle(fixture);
      trigger().focus();
      await press(fixture, '{ArrowDown}');
      expect(panel()).not.toBeNull();

      return fixture;
    };

    it('the panel is on top and an option can be clicked', async () => {
      const fixture = await start();

      expect(onTop('Banana')).toBe(true);
      await click(fixture, option('Banana'));
      expect(fixture.componentInstance.value()).toBe('b');
      expect(find('.modal-body')).not.toBeNull();
    });

    it('Escape closes only the select, then the modal', async () => {
      const fixture = await start();

      await press(fixture, '{Escape}');
      expect(panel()).toBeNull();
      expect(find('.modal-body')).not.toBeNull();
      expect(page().activeElement).toBe(trigger());
      await press(fixture, '{Escape}');
      expect(find('.modal-body')).toBeNull();
    });
  });

  it('in a dialog of another CDK library (top layer): on top, Escape closes only the select', async () => {
    const fixture = await make('');
    const dialog = openTopLayerDialog(SelectInDialog);

    await settle(fixture);
    await click(fixture, trigger());
    expect(onTop('Banana')).toBe(true);
    await press(fixture, '{Escape}');
    expect(panel()).toBeNull();
    expect(dialog.hasAttached()).toBe(true);
    await click(fixture, trigger());
    await click(fixture, option('Cherry'));
    expect(trigger().textContent).toContain('Cherry');
    dialog.dispose();
  });

  it('in a native modal dialog: on top, an option can be clicked, Escape closes only the select', async () => {
    const fixture = await make(`<dialog style="inline-size: 300px">${el()}</dialog>`);
    const dialog = get('dialog') as HTMLDialogElement;

    dialog.showModal();
    await settle(fixture);
    await click(fixture, trigger());
    expect(onTop('Banana')).toBe(true);
    await click(fixture, option('Banana'));
    expect(fixture.componentInstance.value()).toBe('b');
    await press(fixture, '{ArrowDown}{Escape}');
    expect(panel()).toBeNull();
    expect(dialog.open).toBe(true);
    dialog.close();
  });

  it('in an arn popover: after a pick, scrolling the origin away keeps the popover', async () => {
    const fixture = await make(
      `<button class="origin">o</button><ng-template #modal><div style="background: white; inline-size: 200px">${el()}</div></ng-template><div style="block-size: 2000px"></div>`,
    );
    const host = fixture.componentInstance;
    const content = host.modal();

    if (!content) {
      throw new Error('No template');
    }

    const popover = host.overlay.open(content, {
      preset: 'popover',
      injector: host.injector,
      viewContainerRef: host.viewContainerRef,
      origin: get('.origin'),
    });

    await settle(fixture);
    await click(fixture, trigger());
    await click(fixture, option('Banana'));
    expect(popover.state()).toBe('open');
    view().scrollTo(0, 900);
    await settle(fixture);
    await settle(fixture);
    expect(popover.state()).toBe('open');
    popover.close();
  });

  it('opening changes neither the page scroll nor its size', async () => {
    const fixture = await make(`<div style="block-size: 1500px"></div>${el()}`, (host) => {
      host.options.set(many(200));
      host.value.set('150');
    });

    view().scrollTo(0, page().documentElement.scrollHeight);
    await settle(fixture);

    const before = [view().scrollY, page().documentElement.scrollHeight];

    trigger().focus();
    await press(fixture, '{ArrowDown}');
    expect([view().scrollY, page().documentElement.scrollHeight]).toEqual(before);
  });
});

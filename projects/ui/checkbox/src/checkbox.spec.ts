import {
  ChangeDetectionStrategy,
  Component,
  computed,
  PLATFORM_ID,
  provideCheckNoChangesConfig,
  reflectComponentType,
  signal,
  viewChild,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnField, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { page, userEvent } from 'vitest/browser';
import { expectNoA11yViolations } from '../../testing/a11y';
import { mediaStyleRules } from '../../testing/css-rules';
import { ArnCheckbox } from './checkbox';

/** The template is set per test (`TestBed.overrideTemplate`); the fields are what it binds. */
@Component({
  selector: 'arn-checkbox-host',
  imports: [ArnCheckbox, ArnField, ArnFieldHint, ArnFieldLabel],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><arn-checkbox /><p arnFieldHint>H</p></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly on = signal(false);
  readonly mixed = signal(false);
  readonly show = signal(true);
  readonly items = signal([false, false, false]);
  readonly all = computed(() => this.items().every(Boolean));
  readonly some = computed(() => this.items().some(Boolean) && !this.all());
  readonly box = viewChild(ArnCheckbox);
  readonly events: string[] = [];

  setAll(value: boolean): void {
    this.items.update((items) => items.map(() => value));
  }

  setItem(index: number, value: boolean): void {
    this.items.update((items) => items.map((item, i) => (i === index ? value : item)));
  }
}

describe('ArnCheckbox', () => {
  let fixture: ComponentFixture<Host> | undefined;

  async function render(template: string): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, template);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  async function settle(): Promise<void> {
    await fixture?.whenStable();
  }

  function el(root: Element, selector = '.arn-checkbox-input'): HTMLInputElement {
    const found = root.querySelector<HTMLInputElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  function node(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  function all(root: Element, selector = '.arn-checkbox-input'): HTMLInputElement[] {
    return Array.from(root.querySelectorAll<HTMLInputElement>(selector));
  }

  /** The host's state attributes and what the indicator draws. */
  function look(root: Element, index = 0): Record<string, boolean | string | null> {
    const host = all(root, '.arn-checkbox')[index];
    const input = all(root)[index];

    if (!host || !input) {
      throw new Error('Expected a checkbox');
    }

    return {
      checked: input.checked,
      indeterminate: input.indeterminate,
      dataChecked: host.hasAttribute('data-checked'),
      dataIndeterminate: host.hasAttribute('data-indeterminate'),
      path: host.querySelector('path')?.getAttribute('d') ?? null,
    };
  }

  const CHECK = 'M20 6 9 17l-5-5';
  const MINUS = 'M5 12h14';
  const EMPTY = {
    checked: false,
    indeterminate: false,
    dataChecked: false,
    dataIndeterminate: false,
    path: null,
  };
  const CHECKED = { ...EMPTY, checked: true, dataChecked: true, path: CHECK };

  function resolve(root: Element, expression: string): string {
    const probe = document.createElement('span');

    probe.style.color = expression;
    root.appendChild(probe);

    const color = getComputedStyle(probe).color;

    probe.remove();

    return color;
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;
  });

  describe('API and DOM', () => {
    it('has these inputs and outputs, and no content slot', () => {
      const mirror = reflectComponentType(ArnCheckbox);

      expect(mirror?.selector).toBe('arn-checkbox');
      expect(mirror?.inputs.map((i) => i.templateName).sort()).toEqual([
        'aria-label',
        'aria-labelledby',
        'checked',
        'disabled',
        'indeterminate',
        'readonly',
        'required',
      ]);
      expect(mirror?.outputs.map((o) => o.templateName).sort()).toEqual([
        'checkedChange',
        'indeterminateChange',
        'touch',
      ]);
      expect(mirror?.ngContentSelectors).toEqual([]);
    });

    it('renders a native checkbox and a hidden indicator inside the host', async () => {
      const { root } = await render('<arn-checkbox aria-label="A" />');
      const host = node(root, 'arn-checkbox');
      const input = el(root);
      const svg = node(root, 'svg');

      expect(host.classList.contains('arn-checkbox')).toBe(true);
      expect([input.type, input.parentElement]).toEqual(['checkbox', host]);
      expect(svg.getAttribute('class')).toBe('arn-checkbox-indicator');
      expect(svg.getAttribute('aria-hidden')).toBe('true');
      expect(getComputedStyle(svg).pointerEvents).toBe('none');
      expect(look(root)).toEqual(EMPTY);
    });

    it('focus() moves focus to the native input', async () => {
      const { host, root } = await render('<arn-checkbox aria-label="A" />');

      host.box()?.focus();

      expect(document.activeElement).toBe(el(root));
    });
  });

  describe('without a form or a field', () => {
    it('[checked] one way: follows the parent; a click changes the box, not the parent', async () => {
      const { host, root } = await render('<arn-checkbox aria-label="A" [checked]="on()" />');

      host.on.set(true);
      await settle();
      expect(look(root)).toEqual(CHECKED);

      await userEvent.click(el(root));
      await settle();
      expect([el(root).checked, host.on()]).toEqual([false, true]);

      host.on.set(false);
      await settle();
      host.on.set(true);
      await settle();
      expect(look(root)).toEqual(CHECKED);
    });

    it('[(checked)]: a click writes the parent; the parent writes the box', async () => {
      const { host, root } = await render('<arn-checkbox aria-label="A" [(checked)]="on" />');

      await userEvent.click(el(root));
      await settle();
      expect([host.on(), look(root)]).toEqual([true, CHECKED]);

      host.on.set(false);
      await settle();
      expect(look(root)).toEqual(EMPTY);
    });

    it('[(indeterminate)]: the parent sets the mixed state; a click clears it', async () => {
      const { host, root } = await render(
        '<arn-checkbox aria-label="A" [(checked)]="on" [(indeterminate)]="mixed" />',
      );

      host.mixed.set(true);
      await settle();
      expect(look(root)).toEqual({
        ...EMPTY,
        indeterminate: true,
        dataIndeterminate: true,
        path: MINUS,
      });

      await userEvent.click(el(root));
      await settle();
      expect([host.on(), host.mixed(), look(root)]).toEqual([true, false, CHECKED]);
    });

    it('select all: none, some, all; the native mixed state follows the model', async () => {
      const { host, root } = await render(
        `<arn-checkbox aria-label="All" [checked]="all()" [indeterminate]="some()" (checkedChange)="setAll($event)" />
         @for (item of items(); track $index) {
           <arn-checkbox aria-label="Item" [checked]="item" (checkedChange)="setItem($index, $event)" />
         }`,
      );
      const boxes = all(root);
      const [allBox, , second] = boxes;

      if (!allBox || !second) {
        throw new Error('Expected the boxes');
      }

      expect(look(root)).toEqual(EMPTY);

      await userEvent.click(second);
      await settle();
      expect(look(root)).toEqual({
        ...EMPTY,
        indeterminate: true,
        dataIndeterminate: true,
        path: MINUS,
      });

      // A partly selected list: a click on "all" selects all
      await userEvent.click(allBox);
      await settle();
      expect([host.items(), look(root)]).toEqual([[true, true, true], CHECKED]);

      await userEvent.click(allBox);
      await settle();
      expect([host.items(), look(root)]).toEqual([[false, false, false], EMPTY]);

      for (const box of boxes.slice(1)) {
        await userEvent.click(box);
      }

      await settle();
      expect(look(root)).toEqual(CHECKED);
    });

    it('a disabled box does not change on a click', async () => {
      const { host, root } = await render(
        '<arn-checkbox aria-label="A" disabled [(checked)]="on" />',
      );

      await userEvent.click(el(root), { force: true });
      await settle();
      expect([
        el(root).disabled,
        host.on(),
        el(root, 'arn-checkbox').hasAttribute('data-disabled'),
      ]).toEqual([true, false, true]);
    });
  });

  describe('read-only', () => {
    it('focusable, not dimmed; mouse, Space and a label change neither checked nor the mixed state', async () => {
      const { host, root } = await render(
        `<button type="button">Before</button>
         <label><arn-checkbox readonly [(checked)]="on" [(indeterminate)]="mixed" /> <span class="t">A</span></label>
         <label><arn-checkbox readonly [checked]="true" /> <span class="t2">B</span></label>`,
      );
      const [box, other] = all(root) as [HTMLInputElement, HTMLInputElement];

      host.mixed.set(true);
      await settle();

      await userEvent.click(box);
      await userEvent.click(node(root, '.t'));
      box.focus();
      await userEvent.keyboard(' ');
      await userEvent.click(other);
      await settle();

      expect([host.on(), host.mixed(), box.checked, box.indeterminate, other.checked]).toEqual([
        false,
        true,
        false,
        true,
        true,
      ]);
      expect(box.getAttribute('aria-readonly')).toBe('true');
      expect(node(root, 'arn-checkbox').hasAttribute('data-readonly')).toBe(true);
      expect(getComputedStyle(node(root, 'arn-checkbox')).opacity).toBe('1');

      node(root, 'button').focus();
      await userEvent.tab();
      expect(document.activeElement).toBe(box);
    });
  });

  describe('touch', () => {
    it('on blur; a change while focused does not touch', async () => {
      const { host, root } = await render(
        '<arn-checkbox aria-label="A" (touch)="events.push(\'touch\')" />',
      );
      const box = el(root);

      box.focus();
      await userEvent.keyboard(' ');
      await settle();
      expect([box.checked, host.events]).toEqual([true, []]);

      box.blur();
      expect(host.events).toEqual(['touch']);
    });

    it('on a change while the input is not focused, after checked is written', async () => {
      const { host, root } = await render(
        `<arn-checkbox aria-label="A" (checkedChange)="events.push('checked ' + $event)" (touch)="events.push('touch')" />`,
      );

      // A click by code: the input is not focused, as in WebKit on a mouse or label click
      el(root).click();
      await settle();

      expect(host.events).toEqual(['checked true', 'touch']);
    });
  });

  describe('accessible name', () => {
    it('aria-label and aria-labelledby go to the native input, not the host', async () => {
      const { root } = await render(
        `<span id="name">Newsletter</span>
         <arn-checkbox class="a" aria-label="Accept" />
         <arn-checkbox class="b" aria-labelledby="name" />`,
      );

      expect(page.getByRole('checkbox', { name: 'Accept', exact: true }).element()).toBe(
        el(root, '.a input'),
      );
      expect(page.getByRole('checkbox', { name: 'Newsletter', exact: true }).element()).toBe(
        el(root, '.b input'),
      );

      for (const host of all(root, 'arn-checkbox')) {
        expect([host.hasAttribute('aria-label'), host.hasAttribute('aria-labelledby')]).toEqual([
          false,
          false,
        ]);
      }
    });

    it('a wrapping native label names the box', async () => {
      const { root } = await render('<label><arn-checkbox /> Remember me</label>');

      expect(page.getByRole('checkbox', { name: 'Remember me' }).element()).toBe(el(root));
    });

    it('an arn-field label names the box and the hint describes it', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Terms</label><arn-checkbox required /><p arnFieldHint>Read them first.</p></arn-field>',
      );
      const box = el(root);

      expect(node(root, 'label').getAttribute('for')).toBe(box.id);
      expect(box.id).not.toBe('');
      expect(page.getByRole('checkbox', { name: 'Terms' }).element()).toBe(box);
      expect(box.getAttribute('aria-describedby')).toBe(node(root, '[arnFieldHint]').id);
      expect(root.querySelector('.arn-field-required')).not.toBeNull();
      expect(node(root, 'arn-field').hasAttribute('data-required')).toBe(true);
    });

    it('a label click in a field toggles the box', async () => {
      const { root } = await render(
        '<arn-field><label arnFieldLabel>Terms</label><arn-checkbox /></arn-field>',
      );

      await userEvent.click(node(root, 'label'));
      await settle();

      expect(el(root).checked).toBe(true);
    });
  });

  describe('in a field', () => {
    it('registers after its view exists, without NG0100, and unregisters on destroy', async () => {
      TestBed.configureTestingModule({
        providers: [provideCheckNoChangesConfig({ exhaustive: true })],
      });

      const { host, root } = await render(
        '<arn-field><label arnFieldLabel>A</label>@if (show()) {<arn-checkbox [disabled]="on()" />}</arn-field>',
      );

      expect(node(root, 'label').getAttribute('for')).toBe(el(root).id);

      host.on.set(true);
      await settle();
      expect(node(root, 'arn-field').hasAttribute('data-disabled')).toBe(true);

      host.show.set(false);
      await settle();
      expect(node(root, 'label').hasAttribute('for')).toBe(false);
    });
  });

  describe('look', () => {
    it('a 1rem box: --arn-input border, radius, no fill', async () => {
      const { root } = await render('<arn-checkbox aria-label="A" />');
      const box = el(root);
      const style = getComputedStyle(box);
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);

      expect([box.getBoundingClientRect().width, box.getBoundingClientRect().height]).toEqual([
        rem,
        rem,
      ]);
      expect(style.appearance).toBe('none');
      expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-input)'));
      expect(style.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    });

    it('checked and mixed: primary fill and border, primary-foreground indicator', async () => {
      const { root } = await render(
        '<arn-checkbox class="c" aria-label="A" [checked]="true" /><arn-checkbox class="m" aria-label="B" [indeterminate]="true" />',
      );
      const primary = resolve(root, 'var(--arn-primary)');

      for (const selector of ['.c', '.m']) {
        const style = getComputedStyle(el(root, `${selector} input`));

        expect([selector, style.backgroundColor, style.borderTopColor]).toEqual([
          selector,
          primary,
          primary,
        ]);
        expect(getComputedStyle(node(root, `${selector} svg`)).stroke).toBe(
          resolve(root, 'var(--arn-primary-foreground)'),
        );
      }
    });

    it('focus-visible: ring border, a 3px halo and a transparent outline', async () => {
      const { root } = await render(
        '<button type="button">Before</button><arn-checkbox aria-label="A" />',
      );

      node(root, 'button').focus();
      await userEvent.tab();

      const box = el(root);
      const style = getComputedStyle(box);

      expect(box.matches(':focus-visible')).toBe(true);
      expect(style.borderTopColor).toBe(resolve(root, 'var(--arn-ring)'));
      expect(style.boxShadow).toContain('3px');
      expect([style.outlineStyle, style.outlineColor, style.outlineWidth]).toEqual([
        'solid',
        'rgba(0, 0, 0, 0)',
        '3px',
      ]);
    });

    it('disabled: the whole box at half opacity (also in a disabled fieldset)', async () => {
      const { root } = await render(
        '<arn-checkbox class="a" aria-label="A" disabled [checked]="true" /><fieldset disabled><arn-checkbox class="b" aria-label="B" /></fieldset>',
      );

      for (const selector of ['.a', '.b']) {
        expect([selector, getComputedStyle(node(root, selector)).opacity]).toEqual([
          selector,
          '0.5',
        ]);
        expect(getComputedStyle(el(root, `${selector} input`)).cursor).toBe('not-allowed');
      }
    });

    it('invalid: aria-invalid="true" gives the destructive border; "false" keeps it off', async () => {
      const { root } = await render(
        '<arn-field class="t" [invalid]="true"><label arnFieldLabel>A</label><arn-checkbox /></arn-field><arn-field class="f" [invalid]="false"><label arnFieldLabel>B</label><arn-checkbox /></arn-field>',
      );

      expect(getComputedStyle(el(root, '.t input')).borderTopColor).toBe(
        resolve(root, 'var(--arn-destructive)'),
      );
      expect(getComputedStyle(el(root, '.f input')).borderTopColor).toBe(
        resolve(root, 'var(--arn-input)'),
      );
    });

    it('invalid: a native required box the user left unchecked (:user-invalid)', async () => {
      const { root } = await render('<arn-checkbox aria-label="A" required />');
      const box = el(root);

      await userEvent.click(box);
      await userEvent.click(box);
      box.blur();
      await settle();

      expect(box.matches(':user-invalid')).toBe(true);
      expect(getComputedStyle(box).borderTopColor).toBe(resolve(root, 'var(--arn-destructive)'));
    });

    it('forced colors: the indicator takes the text color, a checked box a highlighted border', async () => {
      await render('<arn-checkbox aria-label="A" />');

      const rules = mediaStyleRules(document, '(forced-colors: active)').filter((rule) =>
        rule.selectorText.includes('.arn-checkbox'),
      );

      expect(rules.map((rule) => [rule.style.stroke, rule.style.borderColor])).toEqual([
        ['canvastext', ''],
        ['', 'highlight'],
      ]);
    });

    it('rtl: the indicator stays centered on the box', async () => {
      const { root } = await render(
        '<div dir="rtl"><arn-checkbox aria-label="A" [checked]="true" /></div>',
      );
      const box = el(root).getBoundingClientRect();
      const mark = node(root, 'svg').getBoundingClientRect();

      expect(Math.round(mark.left + mark.width / 2)).toBe(Math.round(box.left + box.width / 2));
      expect(Math.round(mark.top + mark.height / 2)).toBe(Math.round(box.top + box.height / 2));
    });

    it('320px: a long label wraps next to the box without overflow', async () => {
      const { root } = await render(
        `<div style="inline-size: 320px; display: flex; gap: 0.5rem; align-items: flex-start" class="row">
           <arn-checkbox aria-labelledby="long" />
           <span id="long" style="min-inline-size: 0; overflow-wrap: anywhere">I agree to the terms of service and the privacy policy of this very long named company</span>
         </div>`,
      );
      const row = node(root, '.row');

      expect(row.scrollWidth).toBeLessThanOrEqual(row.clientWidth);
      expect(node(root, 'arn-checkbox').getBoundingClientRect().width).toBe(
        parseFloat(getComputedStyle(document.documentElement).fontSize),
      );
    });
  });

  describe('a11y', () => {
    const modes = [
      { name: 'light', attributes: 'class="light"' },
      { name: 'dark', attributes: 'class="dark"' },
      { name: 'rtl', attributes: 'class="light" dir="rtl"' },
      { name: 'compact', attributes: 'class="light" data-density="compact"' },
    ];

    for (const mode of modes) {
      it(`has no axe violations in ${mode.name} mode`, async () => {
        const { root } = await render(
          `<div ${mode.attributes} style="background: var(--arn-background); color: var(--arn-foreground); padding: 1rem">
             <label><arn-checkbox /> Remember me</label>
             <label><arn-checkbox [checked]="true" /> Checked</label>
             <arn-checkbox aria-label="Select all" [indeterminate]="true" />
             <label><arn-checkbox readonly [checked]="true" /> Read-only</label>
             <label><arn-checkbox disabled /> Disabled</label>
             <arn-field [invalid]="true"><label arnFieldLabel>Terms</label><arn-checkbox required /><p arnFieldHint>Required.</p></arn-field>
           </div>`,
        );

        await expectNoA11yViolations(root);
      });
    }
  });
});

describe('ArnCheckbox on the server', () => {
  it('renders without an error or a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      Host,
      '<arn-field><label arnFieldLabel>A</label><arn-checkbox [checked]="true" required /></arn-field>',
    );

    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    const input = root.querySelector('input');

    expect([
      input?.checked,
      input?.required,
      root.querySelector('arn-checkbox')?.hasAttribute('data-checked'),
    ]).toEqual([true, true, true]);
    expect(warn).not.toHaveBeenCalled();
    fixture.destroy();
    warn.mockRestore();
  });
});

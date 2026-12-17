import {
  ChangeDetectionStrategy,
  Component,
  PLATFORM_ID,
  provideCheckNoChangesConfig,
  signal,
} from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnCheckbox } from './checkbox';

/** The template is set per test (`TestBed.overrideTemplate`). */
@Component({
  selector: 'arn-checkbox-layout-host',
  imports: [ArnBadge, ArnCheckbox, ArnField, ArnFieldError, ArnFieldHint, ArnFieldLabel, ArnInput],
  // Replaced in every test; it uses the imports so the compiler keeps them
  template:
    '<arn-field><label arnFieldLabel>A</label><arn-checkbox /><input arnInput /><arn-badge>B</arn-badge><p arnFieldHint>H</p><p arnFieldError>E</p></arn-field>',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class Host {
  readonly show = signal(true);
}

/**
 * arn-field around arn-checkbox: the box before the label, hint and error under the label
 * (decisions 2026-12, "Field'da satır içi kontrol"). Positions are measured, in three engines.
 */
describe('ArnCheckbox in an arn-field: layout', () => {
  let fixture: ComponentFixture<Host> | undefined;
  const added: HTMLElement[] = [];

  async function render(
    template: string,
    wrapper = '',
  ): Promise<{ host: Host; root: HTMLElement }> {
    TestBed.overrideTemplate(Host, `<div ${wrapper}>${template}</div>`);

    const created = TestBed.createComponent(Host);

    fixture = created;
    await created.whenStable();

    return { host: created.componentInstance, root: created.nativeElement as HTMLElement };
  }

  function node(root: Element, selector: string): HTMLElement {
    const found = root.querySelector<HTMLElement>(selector);

    if (!found) {
      throw new Error(`Expected ${selector}`);
    }

    return found;
  }

  function rect(root: Element, selector: string): DOMRect {
    return node(root, selector).getBoundingClientRect();
  }

  /** A stylesheet outside any layer, as a consumer writes it. */
  function consumerStyle(css: string): void {
    const style = document.createElement('style');

    style.textContent = css;
    document.head.appendChild(style);
    added.push(style);
  }

  afterEach(() => {
    fixture?.destroy();
    fixture = undefined;

    for (const element of added.splice(0)) {
      element.remove();
    }
  });

  const BOX_FIRST =
    '<arn-field><arn-checkbox /><label arnFieldLabel>Accept the terms</label><p arnFieldHint>Read them first.</p><p arnFieldError>Required.</p></arn-field>';
  const LABEL_FIRST =
    '<arn-field><label arnFieldLabel>Accept the terms</label><arn-checkbox /><p arnFieldHint>Read them first.</p><p arnFieldError>Required.</p></arn-field>';

  for (const [name, template] of [
    ['box written first', BOX_FIRST],
    ['label written first', LABEL_FIRST],
  ] as const) {
    it(`${name}: the box before the label on one row, hint and error under the label`, async () => {
      const { root } = await render(template);
      const box = rect(root, '.arn-checkbox');
      const label = rect(root, '.arn-field-label');
      const hint = rect(root, '.arn-field-hint');
      const error = rect(root, '.arn-field-error');

      expect(node(root, 'arn-field').getAttribute('data-orientation')).toBe('horizontal');
      expect(box.width).toBe(16);
      expect(box.right).toBeLessThanOrEqual(label.left);
      expect(box.top).toBeLessThan(label.bottom);
      expect(box.bottom).toBeGreaterThan(label.top);
      expect([hint.left, error.left]).toEqual([label.left, label.left]);
      expect(hint.top).toBeGreaterThanOrEqual(label.bottom);
      expect(error.top).toBeGreaterThanOrEqual(hint.bottom);
    });
  }

  it('RTL: the box after the label in reading order (on its right), the text column aligned', async () => {
    const { root } = await render(LABEL_FIRST, 'dir="rtl"');
    const box = rect(root, '.arn-checkbox');
    const label = rect(root, '.arn-field-label');
    const hint = rect(root, '.arn-field-hint');

    expect(box.left).toBeGreaterThanOrEqual(label.right);
    expect(hint.right).toBeCloseTo(label.right, 2);
    expect(box.top).toBeLessThan(label.bottom);
  });

  it('a foreign <p>, <div> and arn-badge go in the text column; the box column stays the box width', async () => {
    const { root } = await render(
      `<arn-field>
        <label arnFieldLabel>Accept the terms</label>
        <arn-checkbox />
        <p class="foreign-p">A paragraph of the application that is not a part of the field.</p>
        <div class="foreign-div">A div of the application</div>
        <arn-badge class="foreign-badge">New</arn-badge>
        <p arnFieldHint>Read them first.</p>
      </arn-field>`,
    );
    const field = rect(root, 'arn-field');
    const box = rect(root, '.arn-checkbox');
    const label = rect(root, '.arn-field-label');
    const gap = parseFloat(getComputedStyle(node(root, 'arn-field')).columnGap);

    expect({
      boxColumn: label.left - field.left - gap,
      paragraph: rect(root, '.foreign-p').left,
      div: rect(root, '.foreign-div').left,
      badge: rect(root, '.foreign-badge').left,
      hint: rect(root, '.arn-field-hint').left,
      boxBesideLabel: box.right <= label.left && box.top < label.bottom,
    }).toEqual({
      boxColumn: 16,
      paragraph: label.left,
      div: label.left,
      badge: label.left,
      hint: label.left,
      boxBesideLabel: true,
    });
  });

  /**
   * The center of the box against the center of the label's first line (the line box: the label
   * has no padding, so its top plus half its line height). One line and several lines.
   */
  it("centers the box on the label's first line, with a one-line and a wrapped label", async () => {
    const { root } = await render(
      `<arn-field class="one"><arn-checkbox /><label arnFieldLabel>Accept</label></arn-field>
       <arn-field class="many" style="inline-size: 10rem">
         <arn-checkbox /><label arnFieldLabel>I accept the terms and the conditions and the privacy policy</label>
       </arn-field>`,
    );

    const measure = (field: string): { offset: number; lines: number; margin: number } => {
      const box = rect(root, `.${field} .arn-checkbox`);
      const labelElement = node(root, `.${field} .arn-field-label`);
      const label = labelElement.getBoundingClientRect();
      const style = getComputedStyle(labelElement);
      const lineHeight = parseFloat(style.lineHeight);

      return {
        offset: Math.abs(box.top + box.height / 2 - (label.top + lineHeight / 2)),
        lines: Math.round(label.height / lineHeight),
        margin: parseFloat(style.marginBlockStart),
      };
    };

    const one = measure('one');
    const many = measure('many');

    expect(one.lines).toBe(1);
    expect(many.lines).toBeGreaterThan(1);
    // The label moves up by half of (line height - 1rem): -2px at 14px / 20px
    expect([one.margin, many.margin]).toEqual([-2, -2]);
    expect(one.offset).toBeLessThanOrEqual(0.5);
    expect(many.offset).toBeLessThanOrEqual(0.5);
  });

  it('one consumer class stacks the parts again, in template order', async () => {
    consumerStyle('.stacked { grid-template-columns: minmax(0, 1fr); }');

    const { root } = await render(
      '<arn-field class="stacked"><label arnFieldLabel>A</label><arn-checkbox /><p arnFieldHint>H</p></arn-field>',
    );
    const label = rect(root, '.arn-field-label');
    const box = rect(root, '.arn-checkbox');
    const hint = rect(root, '.arn-field-hint');

    expect([box.left, hint.left]).toEqual([label.left, label.left]);
    expect(box.top).toBeGreaterThanOrEqual(label.bottom);
    expect(hint.top).toBeGreaterThanOrEqual(box.bottom);
  });

  it('the rule on unmarked children writes grid-column only, at zero specificity', () => {
    const found: CSSStyleRule[] = [];
    const walk = (rules: CSSRuleList): void => {
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSStyleRule && rule.selectorText.includes('data-field-control')) {
          found.push(rule);
        } else if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) {
          walk(rule.cssRules);
        }
      }
    };

    // The field's styles are in the document while a field exists (Angular removes unused ones)
    const created = TestBed.createComponent(Host);

    for (const sheet of Array.from(document.styleSheets)) {
      walk(sheet.cssRules);
    }

    created.destroy();

    expect(found.map((rule) => rule.selectorText.replace(/\s+/g, ' '))).toEqual([
      ':where(.arn-field[data-orientation="horizontal"]) > :where(:not([data-field-control="inline"]))',
    ]);
    expect(Array.from(found[0]?.style ?? []).sort()).toEqual([
      'grid-column-end',
      'grid-column-start',
    ]);
  });

  it("a consumer's own grid-column class wins over the field's", async () => {
    consumerStyle('.wide { grid-column: 1 / -1; }');

    const { root } = await render(
      '<arn-field><label arnFieldLabel>A</label><arn-checkbox /><p class="wide">Spans both columns</p></arn-field>',
    );

    expect(rect(root, '.wide').left).toBe(rect(root, 'arn-field').left);
    expect(rect(root, '.wide').left).toBe(rect(root, '.arn-checkbox').left);
  });

  it('a field without a label: the box beside the hint', async () => {
    const { root } = await render(
      '<arn-field><arn-checkbox aria-label="Accept" /><p arnFieldHint>Read them first.</p></arn-field>',
    );
    const box = rect(root, '.arn-checkbox');
    const hint = rect(root, '.arn-field-hint');

    expect(box.right).toBeLessThanOrEqual(hint.left);
    expect(box.top).toBeLessThan(hint.bottom);
    expect(rect(root, 'arn-field').height).toBeGreaterThanOrEqual(box.height);
  });

  /**
   * The mark must be on a direct child of the field: a wrapped control is an unmarked child, so
   * it goes in the text column under the label (the limit the docs state).
   */
  it('a control wrapped in a <div>: the wrapper goes in the text column, under the label', async () => {
    const { root } = await render(
      '<arn-field><label arnFieldLabel>Accept the terms</label><div class="wrap"><arn-checkbox /></div><p arnFieldHint>H</p></arn-field>',
    );
    const field = rect(root, 'arn-field');
    const label = rect(root, '.arn-field-label');
    const wrap = rect(root, '.wrap');
    const gap = parseFloat(getComputedStyle(node(root, 'arn-field')).columnGap);

    expect({
      boxColumn: label.left - field.left - gap,
      wrapUnderLabel: wrap.left === label.left && wrap.top >= label.bottom,
    }).toEqual({ boxColumn: 0, wrapUnderLabel: true });
  });

  it('writes the mark only in a field', async () => {
    const { root } = await render(
      '<arn-checkbox class="alone" aria-label="A" /><arn-field><label arnFieldLabel>B</label><arn-checkbox class="in" /></arn-field>',
    );

    expect([
      node(root, '.alone').getAttribute('data-field-control'),
      node(root, '.in').getAttribute('data-field-control'),
    ]).toEqual([null, 'inline']);
  });

  it('an input in a field: no data-orientation, the parts stay stacked', async () => {
    const { root } = await render(
      '<arn-field><label arnFieldLabel>Name</label><input arnInput /><p arnFieldHint>H</p></arn-field>',
    );
    const label = rect(root, '.arn-field-label');
    const input = rect(root, '.arn-input');

    expect(node(root, 'arn-field').hasAttribute('data-orientation')).toBe(false);
    expect(input.left).toBe(label.left);
    expect(input.top).toBeGreaterThanOrEqual(label.bottom);
  });

  it('writes the attribute without NG0100 and removes it with the checkbox', async () => {
    TestBed.configureTestingModule({
      providers: [provideCheckNoChangesConfig({ exhaustive: true })],
    });

    const { host, root } = await render(
      '<arn-field><label arnFieldLabel>A</label>@if (show()) {<arn-checkbox />}</arn-field>',
    );

    expect(node(root, 'arn-field').getAttribute('data-orientation')).toBe('horizontal');

    host.show.set(false);
    await fixture?.whenStable();

    expect(node(root, 'arn-field').hasAttribute('data-orientation')).toBe(false);
  });

  /**
   * The label is a part (overflow-wrap: anywhere), so one long word wraps too. A foreign paragraph
   * wraps at its spaces in the text column; the field writes nothing but grid-column on it, so a
   * single unbreakable word there is the application's to wrap.
   */
  it('320px: a long label and a foreign paragraph wrap in the text column without overflow', async () => {
    const { root } = await render(
      `<arn-field style="inline-size: 320px">
        <arn-checkbox />
        <label arnFieldLabel>Iacceptthetermsandtheconditionsandtheprivacypolicyofthisservice</label>
        <p class="foreign">A paragraph of the application that is not a part of the field and that is long enough to wrap over several lines here</p>
      </arn-field>`,
    );
    const field = node(root, 'arn-field');
    const label = rect(root, '.arn-field-label');
    const paragraph = rect(root, '.foreign');

    expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
    expect(rect(root, '.arn-checkbox').width).toBe(16);
    expect([paragraph.left, paragraph.right]).toEqual([label.left, label.right]);
    expect(label.right).toBeLessThanOrEqual(rect(root, 'arn-field').right);
  });
});

describe('ArnCheckbox in an arn-field on the server', () => {
  it('writes data-orientation and the mark in the server render', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.overrideTemplate(
      Host,
      '<arn-field><label arnFieldLabel>A</label><arn-checkbox /></arn-field>',
    );

    const fixture = TestBed.createComponent(Host);

    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('arn-field')
        ?.getAttribute('data-orientation'),
    ).toBe('horizontal');
    expect(
      (fixture.nativeElement as HTMLElement)
        .querySelector('arn-checkbox')
        ?.getAttribute('data-field-control'),
    ).toBe('inline');
    fixture.destroy();
  });
});

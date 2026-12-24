import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ArnBadge } from '@arn-ng/ui/badge';
import { ArnButton } from '@arn-ng/ui/button';
import { ArnCheckbox } from '@arn-ng/ui/checkbox';
import { ArnField, ArnFieldHint, ArnFieldLabel } from '@arn-ng/ui/field';
import { ArnInput } from '@arn-ng/ui/input';
import { ArnInputGroup } from '@arn-ng/ui/input-group';
import { ArnRippleDirective } from '@arn-ng/ui/ripple';
import { ArnSelect } from '@arn-ng/ui/select';

// The small live previews on the Components page. Only that page imports this file, so the previews
// load with its route, not with the shell. The card renders a preview inert and hidden from
// assistive technology: the card's link and text say what it is.

/** A row of controls, centered and wrapping in the preview box. */
const ROW = `:host {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--arn-spacing) * 2);
  align-items: center;
  justify-content: center;
}`;

/** One field, as wide as the box allows up to a comfortable width. */
const FIELD = `:host {
  display: block;
  inline-size: 100%;
  max-inline-size: 14rem;
}`;

@Component({
  selector: 'docs-button-preview',
  imports: [ArnButton],
  template: `
    <button arnButton type="button">Button</button>
    <button arnButton type="button" severity="secondary" variant="outline">Outline</button>
  `,
  styles: ROW,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonPreviewComponent {}

@Component({
  selector: 'docs-badge-preview',
  imports: [ArnBadge],
  template: `
    <arn-badge>Badge</arn-badge>
    <arn-badge severity="secondary">Secondary</arn-badge>
    <arn-badge severity="secondary" variant="outline">Outline</arn-badge>
  `,
  styles: ROW,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgePreviewComponent {}

@Component({
  selector: 'docs-input-preview',
  imports: [ArnInput],
  template: `<input arnInput aria-label="Email" placeholder="Email" />`,
  styles: FIELD,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputPreviewComponent {}

@Component({
  selector: 'docs-input-group-preview',
  imports: [ArnInput, ArnInputGroup],
  template: `
    <arn-input-group>
      <span>https://</span>
      <input arnInput aria-label="Website" placeholder="example.com" />
    </arn-input-group>
  `,
  styles: FIELD,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupPreviewComponent {}

@Component({
  selector: 'docs-field-preview',
  imports: [ArnField, ArnFieldHint, ArnFieldLabel, ArnInput],
  template: `
    <arn-field>
      <label arnFieldLabel>Email</label>
      <input arnInput placeholder="ada@example.com" required />
      <p arnFieldHint>We never share it.</p>
    </arn-field>
  `,
  styles: FIELD,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldPreviewComponent {}

@Component({
  selector: 'docs-checkbox-preview',
  imports: [ArnCheckbox],
  template: `
    <label class="option"><arn-checkbox [checked]="true" /> Email</label>
    <label class="option"><arn-checkbox /> SMS</label>
    <label class="option"><arn-checkbox [indeterminate]="true" /> All</label>
  `,
  styles: `
    ${ROW}

    .option {
      display: inline-flex;
      gap: calc(var(--arn-spacing) * 2);
      align-items: center;
      font-size: var(--arn-text-sm);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxPreviewComponent {}

@Component({
  selector: 'docs-select-preview',
  imports: [ArnSelect],
  template: `<arn-select [options]="['Ankara', 'Istanbul']" value="Istanbul" aria-label="City" />`,
  styles: FIELD,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectPreviewComponent {}

@Component({
  selector: 'docs-ripple-preview',
  imports: [ArnRippleDirective],
  template: `<span class="surface" arnRipple>Press</span>`,
  styles: `
    ${ROW}

    /* The wave fills the nearest positioned ancestor */
    .surface {
      position: relative;
      display: inline-flex;
      align-items: center;
      min-block-size: max(
        var(--arn-control-min-size),
        calc(var(--arn-control-height-md) * var(--arn-density))
      );
      padding-inline: calc(var(--arn-control-padding-inline-md) * var(--arn-density));
      border: var(--arn-border-width) solid var(--arn-input);
      border-radius: calc(var(--arn-radius) * 0.8);
      background: var(--arn-background);
      color: var(--arn-foreground);
      font-size: var(--arn-control-font-size-md);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RipplePreviewComponent {}

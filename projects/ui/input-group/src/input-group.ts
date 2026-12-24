import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  ViewEncapsulation,
} from '@angular/core';
import { type ArnInputVariant, type ArnSize, ɵinjectArnDefault } from '@arn-ng/ui/core';

/** A press on one of these (or inside one) is left alone: it has its own behavior. */
const INTERACTIVE = 'button, a, input, select, textarea, label, [tabindex]';

/**
 * Puts icons, a text addon or action buttons around one `input[arnInput]`. The side comes from
 * the DOM order: what comes before the input is at the start, what comes after it at the end. The
 * group draws the border, the focus ring, the error look and the hover, read-only and disabled
 * states; the input inside is bare.
 *
 * It writes no `role` and no `aria-*`, and adds no keyboard behavior. A press on the group's
 * padding, an icon or a text addon focuses the input.
 *
 * @example
 * <arn-input-group>
 *   <svg aria-hidden="true">â€¦</svg>
 *   <input arnInput type="search" aria-label="Search" />
 * </arn-input-group>
 */
@Component({
  selector: 'arn-input-group',
  template: '<ng-content />',
  styleUrl: './input-group.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-input-group',
    '[attr.data-size]': 'resolvedSize()',
    '[attr.data-variant]': 'resolvedVariant()',
    '(mousedown)': 'keepFocus($event)',
    '(click)': 'focusInput($event)',
  },
})
export class ArnInputGroup {
  /**
   * Height, padding, gap, icon and font size of the group and the input in it. Not given:
   * `defaults.input.size` of the config (the group has no key of its own), else the `size` config
   * (default `md`). The input inside reads the same default itself; this value is not passed to it.
   */
  readonly size = input<ArnSize>();

  /**
   * `outline` (a border only) or `filled` (a neutral fill too). Not given: `defaults.input.variant`
   * of the config, else `outline`. The group draws the field, so its variant decides the look
   * whatever the variant of the input inside; it is not passed to it.
   */
  readonly variant = input<ArnInputVariant>();

  protected readonly resolvedSize = ɵinjectArnDefault('input', 'size', this.size);
  protected readonly resolvedVariant = ɵinjectArnDefault('input', 'variant', this.variant);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);

  /**
   * While the input has focus, a press on the padding, an icon or a text addon would blur it (and
   * mark a form control touched): the press is cancelled. Without focus it is left alone, so the
   * text of an addon can be selected.
   */
  protected keepFocus(event: MouseEvent): void {
    const field = this.field();

    if (
      event.button === 0 &&
      field !== null &&
      this.document.activeElement === field &&
      !this.isInteractive(event.target)
    ) {
      event.preventDefault();
    }
  }

  /** A click on the padding, an icon or a text addon focuses the input. */
  protected focusInput(event: MouseEvent): void {
    const field = this.field();

    if (
      event.defaultPrevented ||
      field === null ||
      field.disabled ||
      this.isInteractive(event.target) ||
      this.hasSelectionInside()
    ) {
      return;
    }

    field.focus();
    this.caretToEnd(field, event);
  }

  /**
   * After a click after the input (an end addon, or the group's own padding or gap at the input's
   * inline end), Chromium and Firefox leave the caret at the start of the value: it goes to the
   * end. Only a caret at 0 is moved, so WebKit, which selects the whole value, and a selection kept
   * from before are left alone. A type without a selection API (email) has
   * `selectionStart === null`: nothing is done.
   */
  private caretToEnd(field: HTMLInputElement, event: MouseEvent): void {
    if (this.isAfter(field, event) && field.selectionStart === 0 && field.selectionEnd === 0) {
      const end = field.value.length;

      field.setSelectionRange(end, end);
    }
  }

  /**
   * On the group itself (its padding or a gap) the side is where the press was: past the input's
   * inline end, in the group's direction (an input with dir="ltr" in an RTL group still counts
   * from the group's side). On a child, its DOM order.
   */
  private isAfter(field: HTMLInputElement, event: MouseEvent): boolean {
    const target = event.target;

    if (target === this.host) {
      const box = field.getBoundingClientRect();
      const rtl = this.document.defaultView?.getComputedStyle(this.host).direction === 'rtl';

      return rtl ? event.clientX < box.left : event.clientX > box.right;
    }

    return (
      target instanceof Node &&
      (field.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
    );
  }

  private field(): HTMLInputElement | null {
    return this.host.querySelector<HTMLInputElement>(':scope > input.arn-input');
  }

  private isInteractive(target: EventTarget | null): boolean {
    if (!(target instanceof Element)) {
      return false;
    }

    const found = target.closest(INTERACTIVE);

    return found !== null && found !== this.host && this.host.contains(found);
  }

  /** The user has selected text in the group (an addon): focusing the input would drop it. */
  private hasSelectionInside(): boolean {
    const selection = this.document.defaultView?.getSelection();

    if (!selection || selection.isCollapsed) {
      return false;
    }

    return (
      this.host.contains(selection.anchorNode) ||
      this.host.contains(selection.focusNode) ||
      selection.containsNode(this.host, true)
    );
  }
}

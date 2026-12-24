import {
  afterNextRender,
  computed,
  DestroyRef,
  inject,
  Injectable,
  Injector,
  isDevMode,
  Renderer2,
  type Signal,
  signal,
} from '@angular/core';
import { ɵdevWarn, type ɵArnFieldHost } from '@arn-ng/ui/core';

/** What a control tells the field when it registers (`FieldHost.registerControl`). */
type Registration = Parameters<ɵArnFieldHost['registerControl']>[1];

/** A hint or an error of the field: its element and the id the control is described by. */
export interface FieldPart {
  readonly id: string;
  readonly element: HTMLElement;
}

let nextId = 0;

/** `arn-field-<kind>-<n>`; unique in the document (a counter per page load). */
export function fieldId(kind: string): string {
  nextId += 1;

  return `arn-field-${kind}-${String(nextId)}`;
}

/** The attributes the field owns on its control: a write by anyone else is warned about. */
const OWNED = ['aria-describedby', 'aria-invalid'] as const;

type Owned = (typeof OWNED)[number];

/** The native attribute, or `aria-required` on a control that has none (the trigger of a select). */
function isRequired(element: HTMLElement): boolean {
  return element.hasAttribute('required') || element.getAttribute('aria-required') === 'true';
}

/** Parts in document order (they may register in any order, e.g. an @if that turns on later). */
function inDocumentOrder(parts: readonly FieldPart[]): FieldPart[] {
  return [...parts].sort((a, b) =>
    a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
  );
}

/**
 * The state of one `arn-field`, provided by it: its control, its parts, and what it writes on the
 * control. Not exported from the entry point; the parts and the control (through `ɵARN_FIELD`)
 * reach it by DI only (decisions 2026-12, "ArnField uygulaması").
 */
@Injectable()
export class FieldRegistry implements ɵArnFieldHost {
  private readonly renderer = inject(Renderer2);
  private readonly injector = inject(Injector);
  private readonly control = signal<HTMLElement | null>(null);
  private readonly hints = signal<readonly FieldPart[]>([]);
  private readonly errors = signal<readonly FieldPart[]>([]);
  private readonly isRequired = signal(false);
  private readonly isDisabled = signal(false);
  private readonly id = signal<string | null>(null);
  private readonly layout = signal<'horizontal' | null>(null);
  private readonly invalidSource = signal<Signal<boolean | undefined> | null>(null);
  private observer: MutationObserver | null = null;
  /** What the field last wrote, per owned attribute (absent: it has never written it). */
  private readonly written = new Map<Owned, string | null>();
  /** Owned attributes already warned about: one warning per attribute and field. */
  private readonly warned = new Set<Owned>();

  /** The id of the control: its own, or the one the field gave it. */
  readonly controlId = this.id.asReadonly();
  /** The control has `required` or `aria-required="true"` (read from the DOM). */
  readonly required = this.isRequired.asReadonly();
  /** The control is disabled (its own attribute, or a disabled fieldset in the browser). */
  readonly disabled = this.isDisabled.asReadonly();
  /** `'horizontal'` while a control that sits before its label (a checkbox) is registered. */
  readonly orientation = this.layout.asReadonly();
  /** `[invalid]` of the field, else from its form directive; `undefined` when neither. */
  readonly invalid = computed(() => this.invalidSource()?.());

  /** The registered errors when there is one, else the hints; `null` when there is neither. */
  readonly describedBy = computed(() => {
    const errors = this.errors();
    const parts = errors.length > 0 ? errors : this.hints();

    return parts.length > 0
      ? inDocumentOrder(parts)
          .map((part) => part.id)
          .join(' ')
      : null;
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
    });
  }

  /** Called by ArnField with its `invalid` input. */
  connectInvalid(source: Signal<boolean | undefined>): void {
    this.invalidSource.set(source);
  }

  registerControl(element: HTMLElement, registration?: Registration): void {
    if (this.control() !== null) {
      ɵdevWarn(
        'arn-field holds one control; a second one inside the same field is ignored. Give each control its own arn-field.',
      );

      return;
    }

    for (const name of OWNED) {
      if (element.hasAttribute(name)) {
        this.warnForeign(name);
      }
    }

    if (element.id === '') {
      const id = fieldId('control');

      this.renderer.setAttribute(element, 'id', id);
      this.id.set(id);
    } else {
      this.id.set(element.id);
    }

    this.control.set(element);
    this.layout.set(registration?.orientation ?? null);
    this.isRequired.set(isRequired(element));
    this.isDisabled.set(element.hasAttribute('disabled'));
    this.observe(element);
  }

  unregisterControl(element: HTMLElement): void {
    if (this.control() !== element) {
      return;
    }

    this.observer?.disconnect();
    this.observer = null;
    this.written.clear();
    this.control.set(null);
    this.id.set(null);
    this.layout.set(null);
    this.isRequired.set(false);
    this.isDisabled.set(false);
  }

  addPart(kind: 'hint' | 'error', part: FieldPart): void {
    const list = kind === 'hint' ? this.hints : this.errors;

    list.update((parts) => [...parts, part]);
  }

  removePart(kind: 'hint' | 'error', part: FieldPart): void {
    const list = kind === 'hint' ? this.hints : this.errors;

    list.update((parts) => parts.filter((item) => item !== part));
  }

  /** Writes `aria-describedby` and `aria-invalid` on the control; run from an effect of ArnField. */
  sync(): void {
    const control = this.control();
    const invalid = this.invalid();

    if (control === null) {
      return;
    }

    this.write(control, 'aria-describedby', this.describedBy());
    this.write(control, 'aria-invalid', invalid === undefined ? null : String(invalid));
  }

  /**
   * Sets the attribute, or removes it when the value is `null` and the field had written it. An
   * attribute the field never wrote is left alone when the value is `null`. A value found in the
   * DOM that the field did not write (a binding of the template) is warned about, then replaced.
   */
  private write(control: HTMLElement, name: Owned, value: string | null): void {
    const before = this.written.get(name);
    const current = control.getAttribute(name);

    if (current !== null && current !== (before ?? null)) {
      this.warnForeign(name);
    }

    if (value === null) {
      if (before !== undefined && before !== null) {
        this.renderer.removeAttribute(control, name);
      }
    } else if (current !== value) {
      this.renderer.setAttribute(control, name, value);
    }

    this.written.set(name, value);
  }

  /** `disabled` in the browser also counts a disabled fieldset (`:disabled`). */
  private readState(element: HTMLElement): void {
    this.isRequired.set(isRequired(element));
    this.isDisabled.set(element.matches(':disabled'));
  }

  /**
   * In the browser: reads the state again once the control is in the document (a projected
   * control is not attached yet when it registers), follows `required` and `disabled` (a
   * [required] binding, a form directive), and in dev mode warns when someone else writes an
   * attribute the field owns, or changes the id after the field has read it. Not on the server:
   * there is no MutationObserver there, and the attributes read at registration stay.
   */
  private observe(element: HTMLElement): void {
    if (typeof MutationObserver === 'undefined') {
      return;
    }

    afterNextRender(
      () => {
        if (this.control() === element) {
          this.readState(element);
        }
      },
      { injector: this.injector },
    );

    this.observer = new MutationObserver((records) => {
      this.readState(element);

      if (!isDevMode()) {
        return;
      }

      for (const record of records) {
        const name = record.attributeName;

        if (name === 'id' && element.id !== this.id()) {
          ɵdevWarn(
            `arn-field read the id of its control once, as "${this.id() ?? ''}"; it changed to "${element.id}", and the label still points to the first one. Give the control a static id, or none.`,
          );
        } else if (
          (name === 'aria-describedby' || name === 'aria-invalid') &&
          element.getAttribute(name) !== (this.written.get(name) ?? null)
        ) {
          this.warnForeign(name);
        }
      }
    });
    this.observer.observe(element, {
      attributes: true,
      attributeFilter: ['required', 'aria-required', 'disabled', 'id', ...OWNED],
    });
  }

  private warnForeign(name: Owned): void {
    if (this.warned.has(name)) {
      return;
    }

    this.warned.add(name);

    const instead =
      name === 'aria-invalid'
        ? 'bind [invalid] on the arn-field instead'
        : 'put the text in an element with arnFieldHint or arnFieldError instead';

    ɵdevWarn(
      `arn-field owns ${name} on its control; a value written by the template is overwritten or left stale: ${instead}.`,
    );
  }
}

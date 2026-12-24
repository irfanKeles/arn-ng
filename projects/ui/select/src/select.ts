import { _IdGenerator } from '@angular/cdk/a11y';
import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  type AfterViewInit,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  type TemplateRef,
  viewChild,
  ViewContainerRef,
  ViewEncapsulation,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import {
  type ArnInputVariant,
  type ArnOverlayCloseReason,
  type ArnOverlayRef,
  ArnOverlayService,
  type ArnSize,
  injectArnConfig,
  ɵARN_FIELD,
  ɵdevWarn,
  ɵinjectArnDefault,
} from '@arn-ng/ui/core';
import { comparator, groupOptions, read, type SelectItem, toText } from './select-core';
import { SelectKeys } from './select-keys';
import { ArnSelectPanel } from './select-panel';
import { ArnSelectOptionTemplate, ArnSelectValueTemplate } from './select-templates';
import type { ArnOptionAccessor, ArnSelectValue, OptionText } from './select.types';

/**
 * A select: one value picked from a list. The options are data (`[options]`), of any shape:
 * `optionLabel`, `optionValue`, `optionDisabled` and `optionGroup` name the field to read, or are
 * functions. It works without a form (`[(value)]`) and with every form API of `@angular/forms`
 * (`ngModel`, `formControl`, `formControlName`, `[formField]`) as a `FormValueControl`. `null` is
 * the empty value.
 *
 * Name it with an `arn-field` label or `aria-label` / `aria-labelledby` (passed on to the
 * trigger). A `<label for>` that points at the host does not work: the host is not labelable.
 *
 * The user's choice (not a change by code) sets `value`, then sends the DOM events `input` and
 * `change` from the host, then `optionSelect`.
 *
 * @example
 * <arn-select [options]="cities()" optionLabel="name" optionValue="id" [(value)]="cityId" />
 * <arn-select [options]="['S', 'M', 'L']" aria-label="Size" [formField]="form.size" clearable />
 */
@Component({
  selector: 'arn-select',
  imports: [ArnSelectPanel, NgTemplateOutlet],
  templateUrl: './select.html',
  styleUrl: './select.css',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-select',
    '[attr.data-size]': 'resolvedSize()',
    '[attr.data-variant]': 'resolvedVariant()',
    '[attr.data-placeholder]': "shown() === null ? '' : null",
    '[attr.data-disabled]': "disabled() ? '' : null",
    '[attr.data-readonly]': "readonly() ? '' : null",
    '[attr.data-clearable]': "canClear() ? '' : null",
    // Passed on to the trigger; a static attribute is rendered on the host too, so remove it
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
})
export class ArnSelect<T, const K extends keyof T & string = never, R = never>
  implements FormValueControl<ArnSelectValue<T, K, R> | null>, AfterViewInit
{
  /** The options, in the order in which they are shown. `null` / `undefined`: none yet. */
  readonly options = input.required<readonly T[] | null | undefined>();
  /**
   * What is shown for an option: the name of a field, or a function. It does not change the value.
   * Not given: the option itself, for a list of strings or numbers.
   */
  readonly optionLabel = input<ArnOptionAccessor<NoInfer<T>, OptionText>>();
  /**
   * What `value` holds: the name of a field (`"id"`), or a function kept in the class. Not given:
   * the option itself.
   */
  readonly optionValue = input<K | ((option: T) => R)>();
  /** Which options cannot be picked: the name of a boolean field, or a function. */
  readonly optionDisabled = input<ArnOptionAccessor<NoInfer<T>, boolean | null | undefined>>();
  /**
   * The group of an option: the name of a field, or a function. A group is where its first option
   * is; an option with an empty group has no heading.
   */
  readonly optionGroup = input<ArnOptionAccessor<NoInfer<T>, OptionText>>();
  /**
   * When two values are the same: the name of a field (`"id"`), or a function. For values that are
   * objects loaded again (an edit form). Not given: `Object.is`.
   */
  readonly compareWith = input<
    | (keyof NonNullable<ArnSelectValue<T, K, R>> & string)
    | ((a: ArnSelectValue<T, K, R>, b: ArnSelectValue<T, K, R>) => boolean)
  >();
  /** The selected value; `null` when nothing is. A value that is not in the options is kept. */
  readonly value = model<ArnSelectValue<T, K, R> | null>(null);

  /** Disables the trigger. A form directive sets it too. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Focusable, but the panel does not open and the value cannot be cleared. */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** `aria-required` on the trigger. A form directive sets it from its validators. */
  readonly required = input(false, { transform: booleanAttribute });
  /**
   * Whether the value is invalid. Outside an `arn-field` it is shown when the select is touched or
   * dirty, as `forms.showErrorsOn` says; at once without a form. In an `arn-field` the field decides.
   */
  readonly invalid = input(false, { transform: booleanAttribute });
  /** Set by a form directive. Without one it is `true`: `invalid` is shown at once. */
  readonly touched = input(true);
  /** Set by a form directive. Without one it is `true`: `invalid` is shown at once. */
  readonly dirty = input(true);
  /**
   * A button (and Delete or Backspace on the closed select) that sets the value to `null`: do not
   * use it with a field whose type has no `null`.
   */
  readonly clearable = input(false, { transform: booleanAttribute });
  /**
   * The options are being loaded: a spinner takes the place of the arrow, and the panel says so
   * below the options that are there. The select can be used as before.
   */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Shown while nothing is selected. Not given: `messages.select.placeholder` of the config. */
  readonly placeholder = input<string>();
  /**
   * Height, padding and font size. Not given: `defaults.input.size` of the config, else the `size`
   * config (default `md`).
   */
  readonly size = input<ArnSize>();
  /** `outline` or `filled`. Not given: `defaults.input.variant` of the config, else `outline`. */
  readonly variant = input<ArnInputVariant>();
  /** Class(es) for the panel, which is not inside the select in the DOM. */
  readonly panelClass = input<string | string[]>();
  /** The accessible name, on the trigger (removed from the host). */
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  /** The ids of the naming elements, on the trigger (removed from the host). */
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

  /** Focus left the select (forms mark the control touched). */
  readonly touch = output();
  /** The user picked another option (the option itself, not its value) or cleared it (`null`). */
  readonly optionSelect = output<T | null>();
  /** The panel has opened. */
  readonly opened = output();
  /** The panel has closed, and why. */
  readonly closed = output<ArnOverlayCloseReason>();

  protected readonly optionTemplate = contentChild(ArnSelectOptionTemplate);
  protected readonly valueTemplate = contentChild(ArnSelectValueTemplate);
  protected readonly resolvedSize = ɵinjectArnDefault('input', 'size', this.size);
  protected readonly resolvedVariant = ɵinjectArnDefault('input', 'variant', this.variant);
  protected readonly listId = inject(_IdGenerator).getId('arn-select-list-');

  private readonly config = injectArnConfig();
  private readonly field = inject(ɵARN_FIELD, { optional: true });
  private readonly overlay = inject(ArnOverlayService);
  private readonly injector = inject(Injector);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly panelTemplate = viewChild.required<TemplateRef<unknown>>('panel');
  /** Once per select, in dev mode. */
  private readonly warned = new Set<string>();

  protected readonly messages = this.config.messages;
  protected readonly overlayRef = signal<ArnOverlayRef | undefined>(undefined);
  /** The keyboard of the open panel; kept while its exit animation runs. */
  protected readonly keys = signal<SelectKeys | undefined>(undefined);
  protected readonly open = computed(() => this.overlayRef()?.state() === 'open');
  protected readonly activeId = computed(() => {
    const active = this.open() ? this.keys()?.active() : null;

    return active ? `${this.listId}-option-${String(active.index)}` : null;
  });

  private readonly same = computed(() => comparator(this.compareWith()));
  private readonly collator = computed(
    () => new Intl.Collator(this.config.locale(), { sensitivity: 'base' }),
  );
  /** Read only while the panel is open. */
  protected readonly groups = computed(() =>
    groupOptions(this.options() ?? [], {
      label: this.optionLabel(),
      value: this.optionValue(),
      disabled: this.optionDisabled(),
      group: this.optionGroup(),
    }),
  );
  private readonly items = computed(() => this.groups().flatMap((group) => group.items));

  /** The option of the value and its label; `null`: the placeholder is shown. */
  protected readonly shown = computed(() => {
    const value = this.value();
    const options: readonly unknown[] = this.options() ?? [];
    const same = this.same();
    const readValue = this.optionValue();

    this.checkLabels(options[0]);

    if (value === null || value === undefined) {
      return null;
    }

    const index = options.findIndex((option) => same(read(option, readValue), value));

    // Without optionValue the value is the option: it has its label, in the list or not
    if (index < 0 && readValue !== undefined) {
      if (options.length > 0 && !this.loading()) {
        this.warnOnce(
          'arn-select: the value is not one of the options, so the placeholder is shown. The value is kept.',
        );
      }

      return null;
    }

    const option = index < 0 ? value : options[index];

    return { option, label: toText(read(option, this.optionLabel())) };
  });

  protected readonly canClear = computed(() => {
    const value = this.value();

    return (
      this.clearable() &&
      value !== null &&
      value !== undefined &&
      !this.disabled() &&
      !this.readonly()
    );
  });

  /** Only outside an arn-field: the field owns `aria-invalid` on its control. */
  protected readonly showsError = computed(() => {
    if (this.field !== null || !this.invalid()) {
      return false;
    }

    return this.config.forms().showErrorsOn === 'dirty' ? this.dirty() : this.touched();
  });

  protected readonly isSelected = (item: SelectItem): boolean => {
    const value = this.value();

    return value !== null && value !== undefined && this.same()(item.value, value);
  };

  /** The trigger exists from here on (it is in this component's view). */
  ngAfterViewInit(): void {
    const field = this.field;

    if (field !== null) {
      const element = this.triggerRef().nativeElement;

      field.registerControl(element);
      this.destroyRef.onDestroy(() => {
        field.unregisterControl(element);
      });
    }
  }

  /** Moves focus to the trigger (`[formField]` calls it for `focusBoundControl`). */
  focus(options?: FocusOptions): void {
    this.triggerRef().nativeElement.focus(options);
  }

  /** WebKit gives a button no focus on a click, and blurs a focused one. */
  protected onMousedown(event: MouseEvent): void {
    if (event.button === 0) {
      event.preventDefault();
      this.focus({ preventScroll: true });
    }
  }

  protected onClick(event: MouseEvent): void {
    this.focus({ preventScroll: true });

    // A label sends a click of its own to its control: it focuses the select, as a native one
    if (this.isFromLabel(event)) {
      return;
    }

    if (this.open()) {
      this.close();
    } else {
      this.openPanel(false);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const { key } = event;
    const command = event.ctrlKey || event.metaKey;

    if (this.readonly() || event.isComposing || command) {
      return;
    }

    const printable = /^.$/u.test(key) && !event.altKey;
    const keys = this.open() ? this.keys() : undefined;

    if (keys === undefined) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        this.openPanel(true);
      } else if ((key === 'Delete' || key === 'Backspace') && this.canClear()) {
        event.preventDefault();
        this.clear();
      } else if (printable) {
        event.preventDefault();
        this.openPanel(true);
        this.keys()?.type(event, this.shown() === null);
      }
    } else if (key === 'Enter' || (key === ' ' && !keys.isTyping(event))) {
      event.preventDefault();
      this.pickActive(keys);
    } else if (key === 'Tab') {
      this.close();
    } else if (printable) {
      event.preventDefault();
      keys.type(event);
    } else {
      keys.move(event);
    }
  }

  /** The window losing focus is not the user leaving the select: it stays the active element. */
  protected onFocusout(): void {
    const element = this.triggerRef().nativeElement;
    const root = element.getRootNode() as Document | ShadowRoot;

    if (root.activeElement !== element) {
      this.touch.emit();
    }
  }

  protected clear(): void {
    this.focus({ preventScroll: true });
    this.change(null, null);
    this.close();
  }

  protected pick(item: SelectItem): void {
    if (!this.isSelected(item)) {
      this.change(item.value as ArnSelectValue<T, K, R>, item.option as T);
    }

    this.close();
  }

  private change(value: ArnSelectValue<T, K, R> | null, option: T | null): void {
    this.value.set(value);
    this.host.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    this.host.dispatchEvent(new Event('change', { bubbles: true, composed: true }));

    if (!this.destroyRef.destroyed) {
      this.optionSelect.emit(option);
    }
  }

  /**
   * After the render: the options may have changed since the last one, and an option that is gone
   * (or another one in its place) must not be picked.
   */
  private pickActive(keys: SelectKeys): void {
    const active = keys.active();

    if (active === null) {
      return;
    }

    afterNextRender(
      () => {
        const same = this.same();
        const item = this.items().find((candidate) => same(candidate.value, active.value));

        if (item && !item.disabled && this.open()) {
          this.pick(item);
        }
      },
      { injector: this.injector },
    );
  }

  private close(): void {
    this.overlayRef()?.close();
  }

  private openPanel(keyboard: boolean): void {
    if (this.disabled() || this.readonly()) {
      return;
    }

    const keys = new SelectKeys(
      this.items,
      this.injector,
      (a, b) => this.same()(a.value, b.value),
      this.isSelected,
      this.collator,
    );

    keys.start(keyboard);
    this.keys.set(keys);

    const panelClass = this.panelClass();
    const ref = this.overlay.open(this.panelTemplate(), {
      preset: 'dropdown',
      injector: this.injector,
      origin: this.triggerRef(),
      viewContainerRef: this.viewContainerRef,
      ...(panelClass === undefined ? {} : { panelClass }),
    });

    this.overlayRef.set(ref);
    void ref.closed.then(({ reason }) => {
      keys.destroy();

      // Unless it was opened again during the exit animation
      if (this.overlayRef() === ref) {
        this.overlayRef.set(undefined);
        this.keys.set(undefined);
      }

      if (!this.destroyRef.destroyed) {
        this.closed.emit(reason);
      }
    });
    this.opened.emit();
  }

  /**
   * The click a browser sends to a control when its label is clicked has the place of the pointer,
   * which is not on the control. One sent by a script or a screen reader has no place (0, 0).
   */
  private isFromLabel({ clientX, clientY }: MouseEvent): boolean {
    if (clientX === 0 && clientY === 0) {
      return false;
    }

    const { left, right, top, bottom } = this.triggerRef().nativeElement.getBoundingClientRect();

    return clientX < left - 1 || clientX > right + 1 || clientY < top - 1 || clientY > bottom + 1;
  }

  private checkLabels(option: unknown): void {
    if (this.optionLabel() === undefined && typeof option === 'object' && option !== null) {
      this.warnOnce(
        'arn-select: the options are objects; say what to show with optionLabel (the name of a field or a function).',
      );
    }
  }

  private warnOnce(message: string): void {
    if (!this.warned.has(message)) {
      this.warned.add(message);
      ɵdevWarn(message);
    }
  }
}

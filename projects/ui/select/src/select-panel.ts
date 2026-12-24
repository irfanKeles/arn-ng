import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  effect,
  type ElementRef,
  inject,
  input,
  output,
  Renderer2,
  signal,
  type TemplateRef,
  untracked,
  viewChild,
  ViewEncapsulation,
} from '@angular/core';
import { type ArnOverlayRef, type ArnSize } from '@arn-ng/ui/core';
import type { SelectGroup, SelectItem } from './select-core';
import type { SelectKeys } from './select-keys';
import type { ArnSelectOptionContext } from './select.types';

/** The overlay keeps 8px free at both edges of the viewport. */
const EDGES = 16;

/** Below this the panel covers the trigger instead: a list of one line is of no use. */
const MIN_SPACE = 128;

/**
 * The open panel of a select: the list, its groups and options, the loading and the empty text.
 * Internal: `ArnSelect` puts it in an overlay, so everything that costs something (listeners,
 * effects) exists only while the select is open. Focus never comes here, it stays on the trigger.
 */
@Component({
  selector: 'arn-select-panel',
  imports: [NgTemplateOutlet],
  templateUrl: './select-panel.html',
  // The styles come with ArnSelect, which is always there first
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'arn-select-panel',
    '[attr.data-size]': 'size()',
    '[style.min-inline-size.px]': 'space().width',
    '[style.--_arn-select-available]': "space().height + 'px'",
    '(mousedown)': '$event.preventDefault()',
    '(window:resize)': 'measure()',
  },
})
export class ArnSelectPanel implements AfterViewInit {
  readonly trigger = input.required<HTMLElement>();
  readonly overlayRef = input.required<ArnOverlayRef | undefined>();
  readonly keys = input.required<SelectKeys>();
  readonly groups = input.required<readonly SelectGroup[]>();
  readonly isSelected = input.required<(item: SelectItem) => boolean>();
  readonly optionTemplate = input.required<
    TemplateRef<ArnSelectOptionContext<unknown>> | undefined
  >();
  readonly size = input.required<ArnSize>();
  readonly loading = input.required<boolean>();
  readonly listId = input.required<string>();
  readonly listLabel = input.required<string>();
  readonly loadingText = input.required<string>();
  readonly emptyText = input.required<string>();
  /** The select can no longer be used (disabled, read-only): the panel closes. */
  readonly locked = input.required<boolean>();
  /** An option that can be picked was clicked. */
  readonly pick = output<SelectItem>();

  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly renderer = inject(Renderer2);
  /** The width of the trigger, and the larger of the spaces above and below it. */
  protected readonly space = signal({ width: 0, height: 0 });

  constructor() {
    // Before the render, so that the template never sees an active option that is gone
    effect(() => {
      const keys = this.keys();

      this.groups();
      untracked(() => {
        keys.sync();
      });
    });
    effect(() => {
      if (this.locked()) {
        this.overlayRef()?.close();
      }
    });
    effect(() => {
      this.trigger();
      this.measure();
    });
    // The content came later, or the panel got another size
    afterRenderEffect(() => {
      this.groups();
      this.loading();
      this.space();
      this.overlayRef()?.updatePosition();
    });
    afterRenderEffect(() => {
      const keys = this.keys();
      const active = keys.active();

      if (active && keys.follow()) {
        this.reveal(active);
      }
    });
  }

  ngAfterViewInit(): void {
    const list = this.list().nativeElement;

    // One listener for all options; and not in the template, where every move would mark the view
    this.renderer.listen(list, 'pointermove', (event: PointerEvent) => {
      this.onPointermove(event);
    });
    this.renderer.listen(list, 'click', (event: MouseEvent) => {
      const item = this.itemOf(event);

      if (item && !item.disabled) {
        this.pick.emit(item);
      }
    });
  }

  protected measure(): void {
    const trigger = untracked(this.trigger);
    const { top, bottom, width } = trigger.getBoundingClientRect();
    const { clientWidth, clientHeight } = trigger.ownerDocument.documentElement;
    // Both edges, not one and the 4px gap: a panel that CDK has to push sideways (a trigger from
    // edge to edge) is measured by it against the height without both
    const height = Math.floor(Math.max(top, clientHeight - bottom)) - EDGES;

    this.space.set({
      width: Math.min(width, clientWidth - EDGES),
      height: Math.max(height, MIN_SPACE),
    });
  }

  /** The option under the mouse becomes the active one; a list that scrolls under it does not. */
  private onPointermove(event: PointerEvent): void {
    const moved = event.movementX !== 0 || event.movementY !== 0;

    if (!moved || event.pointerType === 'touch') {
      return;
    }

    const item = this.itemOf(event);

    if (item && item.index !== this.keys().active()?.index) {
      this.keys().point(item.index);
    }
  }

  /** The option that the event came from. */
  private itemOf({ target }: Event): SelectItem | undefined {
    const element = target instanceof Element ? target.closest('[data-index]') : null;

    return element === null
      ? undefined
      : this.groups()
          .flatMap((group) => group.items)
          .at(Number(element.getAttribute('data-index')));
  }

  /** Scrolls the list only: scrollIntoView() would move the page too. */
  private reveal(item: SelectItem): void {
    const list = this.list().nativeElement;
    const option = list.querySelector(`[data-index="${String(item.index)}"]`);

    if (!option) {
      return;
    }

    const view = list.getBoundingClientRect();
    const { top, bottom } = option.getBoundingClientRect();

    if (item.index === 0) {
      // With the label of its group
      list.scrollTop = 0;
    } else if (top < view.top) {
      list.scrollTop -= view.top - top;
    } else if (bottom > view.bottom) {
      list.scrollTop += bottom - view.bottom;
    }
  }
}

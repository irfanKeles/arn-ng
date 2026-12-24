import { ListKeyManager } from '@angular/cdk/a11y';
import { computed, type Injector, type Signal, signal } from '@angular/core';
import type { SelectItem } from './select-core';

/** Letters typed with a longer pause between them start a new search (as in a native select). */
const TYPING_PAUSE = 500;

/** What moved the active option last. `open`: nothing did, the panel has just opened with it. */
type Via = 'open' | 'keyboard' | 'pointer';

/**
 * The active option of an open panel: arrows, Home, End and Page keys (CDK's ListKeyManager) and
 * typeahead. Created when the panel opens and destroyed when it is gone, so a closed select has
 * none of it.
 *
 * The typeahead is not CDK's: that one waits for a pause before it moves (Enter right after a
 * letter would pick the option before) and compares with a locale-free `toLocaleUpperCase()`.
 */
export class SelectKeys {
  private readonly manager: ListKeyManager<SelectItem>;
  private readonly via = signal<Via>('open');
  private typed = '';
  private typedAt = Number.NEGATIVE_INFINITY;

  /** The option the keyboard is on; `null` when there is none (an empty list). */
  readonly active = computed(() => {
    const index = this.manager.activeItemIndex ?? -1;

    return this.items()[index] ?? null;
  });
  /** The active option is marked with the ring, not only with its background. */
  readonly ring = computed(() => this.via() === 'keyboard');
  /** The list scrolls to the active option; not to one that the pointer is on. */
  readonly follow = computed(() => this.via() !== 'pointer');

  /**
   * @param items The options in the order in which they are shown.
   * @param same Whether two items, of two versions of the list, are the same option.
   * @param isSelected Whether the item is the selected one.
   * @param collator Compares the typed letters in the language of the select.
   */
  constructor(
    private readonly items: Signal<readonly SelectItem[]>,
    injector: Injector,
    private readonly same: (a: SelectItem, b: SelectItem) => boolean,
    private readonly isSelected: (item: SelectItem) => boolean,
    private readonly collator: () => Intl.Collator,
  ) {
    this.manager = new ListKeyManager<SelectItem>(items, injector)
      .withHomeAndEnd()
      .withPageUpDown();
  }

  /** The panel opens: on the selected option, else on the first one that can be picked. */
  start(keyboard: boolean): void {
    this.via.set(keyboard ? 'keyboard' : 'open');
    this.activate(null);
  }

  /** The options changed: stays on the same option when it is still there, else starts again. */
  sync(): void {
    this.activate(this.manager.activeItem);
  }

  /** Whether a search is going on: a space belongs to the label then ("New York"). */
  isTyping(event: KeyboardEvent): boolean {
    return this.typed !== '' && event.timeStamp - this.typedAt <= TYPING_PAUSE;
  }

  /** Arrows, Home, End, PageUp and PageDown. */
  move(event: KeyboardEvent): void {
    this.typed = '';
    this.manager.onKeydown(event);

    if (event.defaultPrevented) {
      this.via.set('keyboard');
    }
  }

  /**
   * Moves to the option whose label starts with the letters typed so far; at once, so that Enter
   * right after a letter picks it. A first letter looks after the active option, more letters from
   * it on, and the same letter again goes through the options that start with it.
   *
   * @param fromStart The letter opened the panel and nothing is selected: look from the first one.
   */
  type(event: KeyboardEvent, fromStart = false): void {
    this.typed = (this.isTyping(event) ? this.typed : '') + event.key;
    this.typedAt = event.timeStamp;
    this.via.set('keyboard');

    const [first = ''] = this.typed;
    const next = fromStart ? 0 : (this.active()?.index ?? -1) + 1;
    const match =
      this.typed === first
        ? this.find(first, next)
        : (this.find(this.typed, Math.max(next - 1, 0)) ??
          (this.typed === first.repeat(this.typed.length) ? this.find(first, next) : undefined));

    if (match) {
      this.manager.updateActiveItem(match.index);
    }
  }

  /** The pointer moved onto an option. */
  point(index: number): void {
    const item = this.items()[index];

    if (item && !item.disabled) {
      this.via.set('pointer');
      this.manager.updateActiveItem(index);
    }
  }

  destroy(): void {
    this.manager.destroy();
  }

  private activate(previous: SelectItem | null): void {
    const enabled = this.items().filter((item) => !item.disabled);
    const next =
      (previous && enabled.find((item) => this.same(item, previous))) ??
      enabled.find((item) => this.isSelected(item)) ??
      enabled[0];

    this.manager.updateActiveItem(next?.index ?? -1);
  }

  private find(text: string, start: number): SelectItem | undefined {
    const items = this.items();
    const searched = text.normalize('NFC');
    const collator = this.collator();

    return items
      .map((_, index) => items[(start + index) % items.length])
      .find(
        (item) =>
          item !== undefined &&
          !item.disabled &&
          collator.compare(
            item.label.trimStart().normalize('NFC').slice(0, searched.length),
            searched,
          ) === 0,
      );
  }
}

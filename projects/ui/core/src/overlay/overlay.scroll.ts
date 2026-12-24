import type { OverlayRef, ScrollStrategy } from '@angular/cdk/overlay';
import type { NgZone } from '@angular/core';
import { activeElement } from './overlay.inherit';
import { type OriginSight, sightOf } from './overlay.sight';
import { renderedAncestors } from './overlay.tree';

/** What scrolled last: the page itself or a container inside it; `none` until something did. */
export type OriginScroller = 'none' | 'page' | 'container';

/**
 * Below this visible share the origin counts as out of sight. An origin that only touches the edge
 * of its container still "intersects" it, with a ratio of 0.
 */
const MIN_VISIBLE_RATIO = 0.001;

export interface FollowOriginOptions {
  readonly origin: HTMLElement;
  readonly zone: NgZone;
  /** Whether the element is in the panel or in an overlay opened from it. */
  readonly isInside: (element: Element) => boolean;
  /**
   * Whether the panel stays although the origin was scrolled out of sight. `changed`: the user
   * changed a value inside since it opened.
   */
  readonly staysOpen: (scroller: OriginScroller, changed: boolean) => boolean;
  /** Places the panel at `rect` from now on, or at the origin again. */
  readonly pin: (rect: DOMRect | null) => void;
  /** The origin is out of sight and the panel does not stay. */
  readonly onHidden: () => void;
}

/**
 * Keeps a connected overlay at its origin whatever scrolls around it, and tells when the origin
 * went out of sight. While it is, a panel that stays open keeps its last place instead of following
 * the origin out of its container.
 *
 * CDK's `reposition()` only hears the page and `cdkScrollable`; here one capture listener per
 * document / shadow root around the origin hears every container, without anything added to it.
 * Everything is attached in `enable()` and removed in `disable()`, so nothing listens while no
 * overlay is open.
 */
export class FollowOriginStrategy implements ScrollStrategy {
  private overlayRef: OverlayRef | undefined;
  private stop: (() => void) | undefined;
  private scroller: OriginScroller = 'none';
  /** Outside what its containers and the viewport show; `undefined` until first measured. */
  private clipped: boolean | undefined;
  /** What hit testing last said; `missed` counts only for an origin that was hit before. */
  private sight: OriginSight = 'missed';
  private hittable = false;
  /** Has the observer report again, although nothing changed for it. */
  private measureAgain: (() => void) | undefined;
  /** Where the origin was when it was last in sight. */
  private lastRect: DOMRect | undefined;
  private pinned = false;
  private changed = false;
  /** An overlay opened with its origin out of sight is left alone until the origin was seen. */
  private seen = false;

  constructor(private readonly options: FollowOriginOptions) {}

  attach(overlayRef: OverlayRef): void {
    this.overlayRef = overlayRef;
  }

  enable(): void {
    const { origin, zone } = this.options;
    const document = origin.ownerDocument;
    const view = document.defaultView;

    // No layout to follow on the server
    if (this.stop || !view || typeof view.IntersectionObserver !== 'function') {
      return;
    }

    this.stop = zone.runOutsideAngular(() => {
      const listeners = new AbortController();
      const { signal } = listeners;
      // `scroll` is not composed: a container in a shadow root is only heard on that root
      const roots = new Set<Node>([
        document,
        ...renderedAncestors(origin).map((element) => element.getRootNode()),
      ]);

      for (const root of roots) {
        root.addEventListener('scroll', this.onScroll, { capture: true, passive: true, signal });
      }

      let timer: ReturnType<typeof setTimeout> | undefined;
      let wasInside = false;
      // Focus may leave a panel that stayed open. Read once it has settled
      const onFocus = (event: Event): void => {
        wasInside ||= event.type === 'focusout' && this.isInside(event);
        clearTimeout(timer);
        timer = setTimeout(() => {
          const active = activeElement(document);
          const left = wasInside && !(active && this.options.isInside(active));

          wasInside = false;
          this.check(left);
        });
      };
      // `input` crosses shadow roots; `change` does not, but native controls send both
      const onChange = (event: Event): void => {
        this.changed ||= this.isInside(event);
      };

      document.addEventListener('input', onChange, { capture: true, signal });
      document.addEventListener('change', onChange, { capture: true, signal });

      document.addEventListener('focusin', onFocus, { signal });
      document.addEventListener('focusout', onFocus, { signal });

      const visibility = new view.IntersectionObserver(this.onVisibility, {
        root: document,
        threshold: [0, MIN_VISIBLE_RATIO],
      });
      // Hears an origin that loses its box while it is already scrolled out of sight
      const box = new view.ResizeObserver(() => {
        this.check();
      });

      visibility.observe(origin);
      box.observe(origin);
      this.measureAgain = () => {
        visibility.unobserve(origin);
        visibility.observe(origin);
      };

      return () => {
        listeners.abort();
        clearTimeout(timer);
        visibility.disconnect();
        box.disconnect();
      };
    });
  }

  disable(): void {
    this.stop?.();
    this.stop = undefined;
  }

  detach(): void {
    this.disable();
    this.overlayRef = undefined;
  }

  private readonly onScroll = (event: Event): void => {
    const { origin } = this.options;
    const target = event.target as Node;
    const page = target === origin.ownerDocument;

    // The panel's own content, or a container elsewhere on the page
    if (!page && !renderedAncestors(origin).includes(target as Element)) {
      return;
    }

    this.scroller = page ? 'page' : 'container';
    this.look();
    this.place();
    this.check();
  };

  private readonly onVisibility = (entries: IntersectionObserverEntry[]): void => {
    const entry = entries.at(-1);

    if (!entry) {
      return;
    }

    this.clipped = !entry.isIntersecting || entry.intersectionRatio < MIN_VISIBLE_RATIO;
    this.look();

    // In sight but not hit (inert under a modal `<dialog>`, or larger than its container with its
    // middle and edges scrolled out): only the observer knows now
    if (!this.clipped && this.sight === 'missed') {
      this.hittable = false;
    }

    this.check();

    // Scrolling places the panel itself; this is for what moved the origin without it
    if (this.stop && this.pinned !== this.isOutOfSight()) {
      this.place();
    }
  };

  private isInside(event: Event): boolean {
    const target = event.composedPath()[0];

    return target instanceof Element && this.options.isInside(target);
  }

  private look(): void {
    this.sight = sightOf(this.options.origin);
    this.hittable ||= this.sight !== 'missed';
  }

  /**
   * Known at the scroll event itself, so that the panel is not moved first and put back a frame
   * later. An origin that is never hit (`pointer-events: none`) has only the observer.
   */
  private isOutOfSight(): boolean {
    return this.hittable ? this.sight !== 'visible' : this.clipped === true;
  }

  private place(): void {
    const { origin, pin } = this.options;

    if (this.seen && this.lastRect && this.isOutOfSight()) {
      if (!this.pinned) {
        this.pinned = true;
        pin(this.lastRect);
        this.measureAgain?.();
      }

      return;
    }

    if (this.pinned) {
      this.pinned = false;
      pin(null);
    }

    this.lastRect = origin.getBoundingClientRect();
    this.overlayRef?.updatePosition();
  }

  private readonly check = (focusLeft = false): void => {
    const { origin, zone, staysOpen, onHidden } = this.options;

    if (this.clipped === undefined) {
      return;
    }

    // Removed from the DOM, or display: none on it or around it: nothing to come back to
    const gone = !origin.isConnected || origin.getClientRects().length === 0;

    if (!gone && !this.clipped && this.sight !== 'covered') {
      this.seen = true;
      this.lastRect ??= origin.getBoundingClientRect();
    } else if (this.seen && (gone || focusLeft || !staysOpen(this.scroller, this.changed))) {
      zone.run(onHidden);
    }
  };
}

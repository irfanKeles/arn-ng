import type { OverlayRef, ScrollStrategy } from '@angular/cdk/overlay';
import type { NgZone } from '@angular/core';
import { isCoveredBySticky } from './overlay.sticky';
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
  /** Whether the panel stays although the origin was scrolled out of sight (focus is inside). */
  readonly staysOpen: (scroller: OriginScroller) => boolean;
  /** The origin is out of sight and the panel does not stay. */
  readonly onHidden: () => void;
}

/**
 * Keeps a connected overlay at its origin whatever scrolls around it, and tells when the origin
 * went out of sight. CDK's `reposition()` only hears the page and `cdkScrollable`; here one capture
 * listener per document / shadow root around the origin hears every container, without anything
 * added to it. Everything is attached in `enable()` and removed in `disable()`, so nothing listens
 * while no overlay is open.
 */
export class FollowOriginStrategy implements ScrollStrategy {
  private overlayRef: OverlayRef | undefined;
  private stop: (() => void) | undefined;
  private scroller: OriginScroller = 'none';
  /** Outside what its containers and the viewport show; `undefined` until first measured. */
  private clipped: boolean | undefined;
  /** Completely under a sticky header or column. */
  private covered = false;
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
      // Focus may leave a panel that only stayed open because of it. Read once it has settled
      const onFocus = (): void => {
        clearTimeout(timer);
        timer = setTimeout(this.check);
      };

      document.addEventListener('focusin', onFocus, { signal });
      document.addEventListener('focusout', onFocus, { signal });

      const visibility = new view.IntersectionObserver(this.onVisibility, {
        root: document,
        threshold: [0, MIN_VISIBLE_RATIO],
      });
      // Hears an origin that loses its box while it is already scrolled out of sight
      const box = new view.ResizeObserver(this.check);

      visibility.observe(origin);
      box.observe(origin);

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
    this.overlayRef?.updatePosition();
    this.covered = isCoveredBySticky(origin);
    this.check();
  };

  private readonly onVisibility = (entries: IntersectionObserverEntry[]): void => {
    const entry = entries.at(-1);

    if (!entry) {
      return;
    }

    if (this.clipped === undefined) {
      this.covered = isCoveredBySticky(this.options.origin);
    }

    this.clipped = !entry.isIntersecting || entry.intersectionRatio < MIN_VISIBLE_RATIO;
    this.check();
  };

  private readonly check = (): void => {
    const { origin, zone, staysOpen, onHidden } = this.options;

    if (this.clipped === undefined) {
      return;
    }

    // Removed from the DOM, or display: none on it or around it: nothing to come back to
    const gone = !origin.isConnected || origin.getClientRects().length === 0;

    if (!gone && !this.clipped && !this.covered) {
      this.seen = true;
    } else if (this.seen && (gone || !staysOpen(this.scroller))) {
      zone.run(onHidden);
    }
  };
}

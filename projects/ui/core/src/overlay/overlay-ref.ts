import type { OverlayRef } from '@angular/cdk/overlay';
import { signal, type Signal } from '@angular/core';
import { runExit } from './overlay.motion';
import type { ArnOverlayClosed, ArnOverlayCloseReason, ArnOverlayState } from './overlay.types';

/**
 * Handle of an open overlay. `ArnOverlayService.open()` returns it and the content can inject it
 * (`inject(ArnOverlayRef)`) to close itself.
 */
export abstract class ArnOverlayRef<R = unknown> {
  /** `open`, then `closing` while the exit animation runs, then `closed`. */
  abstract readonly state: Signal<ArnOverlayState>;
  /**
   * Resolves once, when the overlay is removed from the DOM, with why it closed and, for
   * `reason: 'close'`, the value given to `close()`. The first path that starts the closing
   * decides the reason.
   */
  abstract readonly closed: Promise<ArnOverlayClosed<R>>;
  /**
   * Starts closing with `reason: 'close'`: the panel gets `data-state="closed"` and is removed
   * when the exit animation ends, or right away when there is none or the user prefers reduced
   * motion. Later calls are ignored.
   */
  abstract close(result?: R): void;
  /** Re-aligns the overlay with its origin, e.g. after its content changed size. */
  abstract updatePosition(): void;
}

/** Reasons that wait for the exit animation. */
type AnimatedReason = Extract<ArnOverlayCloseReason, 'close' | 'escape' | 'outside'>;

/** Reasons that remove the overlay at once. */
type ImmediateReason = Exclude<ArnOverlayCloseReason, AnimatedReason>;

/** Steps the service runs as the overlay goes away. */
export interface OverlayRefHooks {
  /** Closing has started: stop reacting to Escape and outside clicks. */
  closing(): void;
  /** Right before the DOM is removed. */
  disposing(): void;
  /** Right after the DOM is removed. */
  disposed(reason: ArnOverlayCloseReason): void;
}

export class OverlayRefImpl<R> extends ArnOverlayRef<R> {
  private readonly current = signal<ArnOverlayState>('open');
  private resolveClosed: (closed: ArnOverlayClosed<R>) => void = () => undefined;
  private cancelExit: (() => void) | undefined;
  /** Set by closeWith(): the outcome of a closing that waits for the exit animation. */
  private outcome: ArnOverlayClosed<R> | undefined;

  /** Set by the service once the overlay is wired up. */
  hooks: OverlayRefHooks | undefined;

  readonly state = this.current.asReadonly();
  readonly closed = new Promise<ArnOverlayClosed<R>>((resolve) => {
    this.resolveClosed = resolve;
  });

  constructor(
    private readonly overlayRef: OverlayRef,
    private readonly reducedMotion: () => boolean,
  ) {
    super();
  }

  close(result?: R): void {
    this.closeWith('close', result);
  }

  /**
   * Starts closing with the exit animation. Internal: the service passes `escape` and `outside`;
   * the public `close()` always passes `close`.
   */
  closeWith(reason: AnimatedReason, result?: R): void {
    if (this.current() !== 'open') {
      return;
    }

    const pane = this.overlayRef.overlayElement;
    const backdrop = this.overlayRef.backdropElement;

    const outcome = outcomeOf(reason, result);

    this.outcome = outcome;
    this.current.set('closing');
    this.hooks?.closing();
    this.cancelExit = runExit(
      pane,
      () => {
        pane.setAttribute('data-state', 'closed');
        backdrop?.setAttribute('data-state', 'closed');
        // The backdrop fades out while the panel animates; dispose() removes whatever is left
        this.overlayRef.detachBackdrop();
      },
      this.reducedMotion(),
      () => {
        this.finish(outcome);
      },
    );
  }

  updatePosition(): void {
    if (this.current() !== 'closed') {
      this.overlayRef.updatePosition();
    }
  }

  /**
   * Removes the overlay now, without waiting for an exit animation. While it is already closing,
   * the reason that started the closing is kept.
   */
  destroy(reason: ImmediateReason): void {
    // The first path wins: while closing, the outcome closeWith() stored is kept
    this.finish(this.outcome ?? outcomeOf(reason));
  }

  private finish(outcome: ArnOverlayClosed<R>): void {
    const previous = this.current();

    if (previous === 'closed') {
      return;
    }

    this.current.set('closed');
    this.cancelExit?.();

    if (previous === 'open') {
      this.hooks?.closing();
    }

    this.hooks?.disposing();
    this.overlayRef.dispose();
    this.hooks?.disposed(outcome.reason);
    this.resolveClosed(outcome);
  }
}

/** Only `close` carries a result, and only when one was given: no `result: undefined` key. */
function outcomeOf<R>(reason: ArnOverlayCloseReason, result?: R): ArnOverlayClosed<R> {
  if (reason === 'close') {
    return result === undefined ? { reason } : { reason, result };
  }

  return { reason };
}

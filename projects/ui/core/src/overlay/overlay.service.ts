import { FocusTrapFactory } from '@angular/cdk/a11y';
import { Directionality } from '@angular/cdk/bidi';
import {
  Overlay,
  OverlayContainer,
  type FlexibleConnectedPositionStrategy,
  type OverlayRef,
  type PositionStrategy,
} from '@angular/cdk/overlay';
import { ComponentPortal, TemplatePortal } from '@angular/cdk/portal';
import { isPlatformBrowser, Location } from '@angular/common';
import {
  DestroyRef,
  ElementRef,
  inject,
  Injectable,
  Injector,
  NgZone,
  PLATFORM_ID,
  TemplateRef,
  type Type,
  type ViewContainerRef,
  DOCUMENT,
} from '@angular/core';
import { devWarn } from '../config/dev-mode';
import { ArnOverlayRef, OverlayRefImpl } from './overlay-ref';
import {
  isFocusLost,
  isInside,
  rememberOpeners,
  rememberReturnTarget,
  returnTarget,
  staysOpen,
} from './overlay.focus';
import { activeElement, applyInheritedSettings, HOST_CLASS, parentZIndex } from './overlay.inherit';
import { SharedScrollLock } from './overlay.lock';
import { ARN_REDUCED_MOTION } from './overlay.motion';
import {
  connectedPositions,
  DEFAULT_OFFSET,
  OVERLAY_PRESETS,
  VIEWPORT_MARGIN,
  type OverlayPlacement,
  type OverlayPreset,
} from './overlay.presets';
import { FollowOriginStrategy } from './overlay.scroll';
import { topLayerPlace, type TopLayerPlace } from './overlay.top-layer';
import type { ArnOverlayConfig } from './overlay.types';

const MISSING_VIEW_CONTAINER =
  '[@arn-ng/ui] ArnOverlayService: template content needs "viewContainerRef".';

/** Something that can be unsubscribed; keeps rxjs types out of this file. */
interface Unsubscribable {
  unsubscribe(): void;
}

/** A connected position strategy and how to rebuild its positions when the direction changes. */
interface ConnectedPositioning {
  readonly strategy: FlexibleConnectedPositionStrategy;
  /** Builds the position list for the current direction and hands it to the strategy. */
  update(): void;
  placementOf(position: object): OverlayPlacement | undefined;
}

/**
 * Opens overlays (dropdown, popover, dialog, tooltip…) on top of CDK Overlay. Every overlay of
 * the library goes through here, so they share the stacking layers (`--arn-z-*`), inherit the
 * opener's direction, color scheme and density, and close the same way.
 *
 * The panel carries `data-state="open" | "closed"` and, when connected to an origin, `data-side`
 * and `data-align`; components hang their animations on these.
 *
 * @example
 * const ref = this.overlay.open<string>(this.panel(), {
 *   preset: 'popover',
 *   injector: this.injector,
 *   origin: this.trigger(),
 *   viewContainerRef: this.viewContainerRef,
 * });
 * const { reason, result } = await ref.closed;
 */
@Injectable({ providedIn: 'root' })
export class ArnOverlayService {
  private readonly overlay = inject(Overlay);
  private readonly container = inject(OverlayContainer);
  private readonly zone = inject(NgZone);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly focusTraps = inject(FocusTrapFactory);
  private readonly reducedMotion = inject(ARN_REDUCED_MOTION);
  private readonly location = inject(Location);
  private readonly scrollLock = new SharedScrollLock(() => this.overlay.scrollStrategies.block());

  /**
   * Opens `content` in an overlay.
   *
   * @param content A template (needs `config.viewContainerRef`) or a component class. It can
   * inject `ArnOverlayRef` to close itself.
   */
  open<R = unknown>(
    content: TemplateRef<unknown> | Type<unknown>,
    config: ArnOverlayConfig,
  ): ArnOverlayRef<R> {
    const preset = OVERLAY_PRESETS[config.preset];
    const layer = config.layer ?? preset.layer;
    const origin =
      config.origin instanceof ElementRef ? config.origin.nativeElement : config.origin;

    if (preset.connected && !origin) {
      throw new Error(`[@arn-ng/ui] ArnOverlayService: preset "${config.preset}" needs "origin".`);
    }

    // Before anything is added to the DOM
    if (content instanceof TemplateRef && !config.viewContainerRef) {
      throw new Error(MISSING_VIEW_CONTAINER);
    }

    warnAboutUnusedOptions(config, preset);

    const directionality = config.injector.get(Directionality);
    const positioning =
      preset.connected && origin
        ? this.connectedPositioning(origin, config, preset, directionality)
        : undefined;
    const positionStrategy: PositionStrategy =
      positioning?.strategy ??
      this.overlay.position().global().centerHorizontally().centerVertically();

    // Where the settings are read from: the origin, else the element of the opening component
    const source =
      origin ?? config.injector.get<ElementRef<Element> | null>(ElementRef, null)?.nativeElement;
    const previouslyFocused = this.isBrowser ? activeElement(this.document) : null;
    const topLayer = this.topLayerPlace(source, origin ? null : previouslyFocused);

    const overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy:
        preset.connected && origin
          ? new FollowOriginStrategy({
              origin,
              zone: this.zone,
              isInside: (element) => isInside(pane, element),
              staysOpen: (scroller, changed) => staysOpen(config.preset, pane, scroller, changed),
              pin: (rect) => positioning?.strategy.setOrigin(rect ?? origin),
              onHidden: () => {
                ref.destroy('origin-hidden');
              },
            })
          : this.scrollLock.strategy(),
      hasBackdrop: preset.backdrop,
      // The backdrop color becomes a token with the dialog; until then CDK's own applies
      backdropClass: [
        'arn-overlay-backdrop',
        `arn-overlay-backdrop-${layer}`,
        'cdk-overlay-dark-backdrop',
      ],
      panelClass: ['arn-overlay-pane', `arn-overlay-pane-${layer}`],
      direction: directionality,
      // Navigation is watched below through Location, so that it closes with its own reason
      disposeOnNavigation: false,
      // CDK 21+ renders overlays in the browser top layer (popover="manual") by default, where
      // z-index has no effect. The --arn-z-* layer contract (theme.css) needs the overlay
      // container, so only an overlay opened from the top layer goes there: it would be below it.
      usePopover: topLayer !== null,
    });
    const host = overlayRef.hostElement;
    const pane = overlayRef.overlayElement;
    const autoFocus = config.autoFocus ?? preset.autoFocus;
    // Without an origin focus tells too: the component may be on the page, its content in a panel
    const from = [source, origin ? null : previouslyFocused].filter((element) => !!element);

    rememberOpeners(pane, from);

    if (previouslyFocused) {
      rememberReturnTarget(pane, previouslyFocused);
    }

    // Before attach(), which shows the popover; CDK leaves a host that has a parent where it is
    topLayer?.parent?.appendChild(host);
    host.classList.add(HOST_CLASS, `${HOST_CLASS}-${layer}`);
    pane.setAttribute('data-state', 'open');

    if (config.panelClass) {
      overlayRef.addPanelClass(config.panelClass);
    }

    if (autoFocus) {
      // Focus target when the content has nothing tabbable
      pane.setAttribute('tabindex', '-1');
    }

    if (source) {
      applyInheritedSettings(source, pane);
    }

    if (positioning) {
      setPlacement(pane, {
        side: config.side ?? preset.side,
        align: config.align ?? preset.align,
      });
    }

    const ref = new OverlayRefImpl<R>(overlayRef, this.reducedMotion);
    const injector = Injector.create({
      parent: config.injector,
      providers: [{ provide: ArnOverlayRef, useValue: ref }],
    });

    overlayRef.attach(createPortal(content, config.viewContainerRef, injector));

    if (overlayRef.backdropElement) {
      overlayRef.backdropElement.setAttribute('data-state', 'open');
      rememberOpeners(overlayRef.backdropElement, from);
    }

    // In the top layer the order of opening decides, and the backdrop is inside the host: a z-index
    // would put it over the panel
    if (this.isBrowser && source && !topLayer) {
      this.raiseAboveParent(source, overlayRef);
    }

    const interactions = this.listenForDismissal(overlayRef, ref, config, preset, origin);
    const tracking: Unsubscribable[] = [
      // Back / forward and fragment changes, as CDK's disposeOnNavigation would
      this.location.subscribe(() => {
        ref.destroy('navigation');
      }),
      // CDK took the overlay away by itself: the content's view was destroyed from outside
      overlayRef.detachments().subscribe(() => {
        ref.destroy('opener-destroyed');
      }),
      directionality.change.subscribe(() => {
        overlayRef.setDirection(directionality);
        positioning?.update();
        overlayRef.updatePosition();
      }),
    ];

    if (positioning) {
      tracking.push(
        positioning.strategy.positionChanges.subscribe((change) => {
          const placement = positioning.placementOf(change.connectionPair);

          if (placement) {
            setPlacement(pane, placement);
          }
        }),
      );
    }

    const focusTrap =
      this.isBrowser && (preset.trapFocus || autoFocus) ? this.focusTraps.create(pane) : undefined;

    if (focusTrap) {
      focusTrap.enabled = preset.trapFocus;
    }

    if (focusTrap && autoFocus) {
      void focusTrap.focusInitialElementWhenReady().then((moved) => {
        if (!moved && ref.state() === 'open') {
          pane.focus();
        }
      });
    }

    const stopWatchingOpener = config.injector.get(DestroyRef).onDestroy(() => {
      ref.destroy('opener-destroyed');
    });
    const hostParent = host.parentElement;
    let restoreFocus = false;

    ref.hooks = {
      closing: () => {
        unsubscribeAll(interactions);
      },
      disposing: () => {
        const active = this.isBrowser ? activeElement(this.document) : null;

        // Only when focus would otherwise be lost: it is still in the panel, in one opened from it
        // (which may close along with it) or nowhere
        restoreFocus =
          (config.restoreFocus ?? preset.restoreFocus) &&
          (!active || isFocusLost(active, host) || isInside(pane, active));
        unsubscribeAll(tracking);
        stopWatchingOpener();
        focusTrap?.destroy();
      },
      disposed: (reason) => {
        const active = this.isBrowser ? activeElement(this.document) : null;

        // An overlay opened from this one that stays open keeps its focus
        if (restoreFocus && isFocusLost(active, hostParent)) {
          // Scrolling the origin back into sight would undo the user's own scrolling
          returnTarget(pane)?.focus({ preventScroll: reason === 'origin-hidden' });
        }
      },
    };

    return ref;
  }

  /**
   * Whether the overlay is opened from the browser's top layer, and where it goes then. Without an
   * origin the focused element counts too: content declared on the page can be shown in a dialog of
   * another library, and then only focus tells that the overlay is opened from there.
   */
  private topLayerPlace(
    source: Element | undefined,
    focused: Element | null,
  ): TopLayerPlace | null {
    if (!this.isBrowser) {
      return null;
    }

    const container = this.container.getContainerElement();

    return (
      (source ? topLayerPlace(source, container) : null) ??
      (focused ? topLayerPlace(focused, container) : null)
    );
  }

  private connectedPositioning(
    origin: HTMLElement,
    config: ArnOverlayConfig,
    preset: OverlayPreset,
    directionality: Directionality,
  ): ConnectedPositioning {
    const strategy = this.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPush(true)
      .withFlexibleDimensions(false)
      .withViewportMargin(VIEWPORT_MARGIN);
    let placements = new Map<object, OverlayPlacement>();
    const update = (): void => {
      const positions = connectedPositions(
        config.side ?? preset.side,
        config.align ?? preset.align,
        config.offset ?? DEFAULT_OFFSET,
        directionality.value === 'rtl',
      );

      placements = positions;
      strategy.withPositions([...positions.keys()]);
    };

    update();

    return { strategy, update, placementOf: (position) => placements.get(position) };
  }

  /**
   * An overlay opened from inside another one (a dropdown in a dialog) must not end up below it
   * when its own layer is lower. It is raised to the parent's z-index; being later in the DOM
   * then puts it on top.
   */
  private raiseAboveParent(source: Element, overlayRef: OverlayRef): void {
    const zIndex = parentZIndex(source, overlayRef.hostElement);

    if (zIndex !== null) {
      overlayRef.hostElement.style.zIndex = zIndex;

      if (overlayRef.backdropElement) {
        overlayRef.backdropElement.style.zIndex = zIndex;
      }
    }
  }

  /**
   * Escape and outside click. CDK gives Escape to the topmost overlay that listens to it: one that
   * does not close on it listens all the same, or the one below would close. A tooltip is not
   * something to shield, it lets both through.
   */
  private listenForDismissal(
    overlayRef: OverlayRef,
    ref: Pick<OverlayRefImpl<unknown>, 'closeWith'>,
    config: ArnOverlayConfig,
    preset: OverlayPreset,
    origin: HTMLElement | undefined,
  ): Unsubscribable[] {
    const subscriptions: Unsubscribable[] = [];

    const closeOnEscape = config.closeOnEscape ?? preset.closeOnEscape;

    if (closeOnEscape || config.preset !== 'tooltip') {
      subscriptions.push(
        overlayRef.keydownEvents().subscribe((event) => {
          const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;

          if (event.key === 'Escape' && !modified) {
            event.preventDefault();

            // One press closes one overlay, however long the key is held
            if (closeOnEscape && !event.repeat) {
              ref.closeWith('escape');
            }
          }
        }),
      );
    }

    if (config.closeOnOutsideClick ?? preset.closeOnOutsideClick) {
      if (preset.backdrop) {
        subscriptions.push(
          overlayRef.backdropClick().subscribe(() => {
            ref.closeWith('outside');
          }),
        );
      } else {
        this.closeOnClickOutside(overlayRef, ref, origin, subscriptions);
      }
    }

    return subscriptions;
  }

  /**
   * CDK skips an overlay without an outside-click listener (a modal, a tooltip) and reports the
   * click in it to the one below as outside. What was opened from the panel is inside here.
   */
  private closeOnClickOutside(
    overlayRef: OverlayRef,
    ref: Pick<OverlayRefImpl<unknown>, 'closeWith'>,
    origin: HTMLElement | undefined,
    subscriptions: Unsubscribable[],
  ): void {
    const pane = overlayRef.overlayElement;
    const targetOf = (event: Event): EventTarget | null => event.composedPath()[0] ?? event.target;
    // A drag that ends elsewhere (selecting text) sends its click to an element around both ends
    let pressed: EventTarget | null = null;
    let start: EventTarget | null = null;
    const onPress = (event: Event): void => {
      pressed = targetOf(event);
    };
    // Runs before CDK's listener on `<body>`. Every click uses up its press, also one in the panel
    const onClick = (): void => {
      start = pressed;
      pressed = null;
    };

    this.document.addEventListener('pointerdown', onPress, true);
    this.document.addEventListener('click', onClick, true);
    subscriptions.push(
      {
        unsubscribe: () => {
          this.document.removeEventListener('pointerdown', onPress, true);
          this.document.removeEventListener('click', onClick, true);
        },
      },
      overlayRef.outsidePointerEvents().subscribe((event) => {
        const target = targetOf(event);
        const ends = event.type === 'click' ? [target, start] : [target];

        // A click on the origin is left to the component (it toggles the overlay)
        if (origin && target instanceof Node && origin.contains(target)) {
          return;
        }

        if (!ends.some((end) => end instanceof Element && isInside(pane, end))) {
          ref.closeWith('outside');
        }
      }),
    );
  }
}

function createPortal(
  content: TemplateRef<unknown> | Type<unknown>,
  viewContainerRef: ViewContainerRef | undefined,
  injector: Injector,
): TemplatePortal | ComponentPortal<unknown> {
  if (!(content instanceof TemplateRef)) {
    return new ComponentPortal(content, viewContainerRef ?? null, injector);
  }

  if (!viewContainerRef) {
    throw new Error(MISSING_VIEW_CONTAINER);
  }

  return new TemplatePortal(content, viewContainerRef, undefined, injector);
}

function setPlacement(pane: HTMLElement, placement: OverlayPlacement): void {
  pane.setAttribute('data-side', placement.side);
  pane.setAttribute('data-align', placement.align);
}

function unsubscribeAll(subscriptions: Unsubscribable[]): void {
  for (const subscription of subscriptions.splice(0)) {
    subscription.unsubscribe();
  }
}

function warnAboutUnusedOptions(config: ArnOverlayConfig, preset: OverlayPreset): void {
  const hasPlacement =
    config.side !== undefined || config.align !== undefined || config.offset !== undefined;

  if (!preset.connected && hasPlacement) {
    devWarn(
      `ArnOverlayService: "side", "align" and "offset" have no effect with preset "${config.preset}".`,
    );
  }
}

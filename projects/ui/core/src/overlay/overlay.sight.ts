import { renderedAncestors } from './overlay.tree';

/** Where along the origin's width and height the points are taken; the middle is tried first. */
const STEPS = [0.5, 0, 1];
/** Distance of the outer points from the origin's edge in px. */
const INSET = 1;

/**
 * What hit testing says about the origin: `visible`, `covered` (completely under a sticky element,
 * a table's sticky header or column; it is still inside its container, so no clipping tells), or
 * `missed`: no point hit it. It is clipped then, unless it takes no pointer events at all.
 */
export type OriginSight = 'visible' | 'covered' | 'missed';

/**
 * Looks at up to nine points of the origin and stops at the first visible one. Of an origin larger
 * than its container all of them can be out of sight while the rest is not: that is `missed`, and
 * the caller asks the browser.
 */
export function sightOf(origin: Element): OriginSight {
  const rect = origin.getBoundingClientRect();
  const ancestors = renderedAncestors(origin);
  const around = new Set(ancestors);
  const originRoot = origin.getRootNode() as Document | ShadowRoot;

  // Out of the DOM: there is no document to hit
  if (!('elementsFromPoint' in originRoot)) {
    return 'missed';
  }

  // Per document / shadow root, the element there that is or holds the origin
  const holders = new Map<Document | ShadowRoot, Element>();

  for (const element of ancestors) {
    const root = element.getRootNode() as Document | ShadowRoot;

    // A slot has no box of its own and is never hit
    if (!holders.has(root) && element.localName !== 'slot') {
      holders.set(root, element);
    }
  }

  let covered = false;

  for (const stepY of STEPS) {
    for (const stepX of STEPS) {
      const x = pointAt(rect.left, rect.width, stepX);
      const y = pointAt(rect.top, rect.height, stepY);
      const isOrigin = (element: Element): boolean => origin.contains(element);

      // Clipped here, or not hit at all: this point says nothing
      if (!originRoot.elementsFromPoint(x, y).some(isOrigin)) {
        continue;
      }

      const under = [...holders].some(([root, holder]) => {
        for (const element of root.elementsFromPoint(x, y)) {
          if (isStickyOver(element, around)) {
            return true;
          }

          if (holder.contains(element)) {
            return false;
          }
        }

        return false;
      });

      if (!under) {
        return 'visible';
      }

      covered = true;
    }
  }

  return covered ? 'covered' : 'missed';
}

function pointAt(start: number, size: number, step: number): number {
  const inset = Math.min(INSET, size / 2);

  return start + inset + (size - 2 * inset) * step;
}

/** `element` is, or is in, a sticky element that does not hold the origin and is not in a panel. */
function isStickyOver(element: Element, around: ReadonlySet<Element>): boolean {
  let sticky = false;

  for (const current of renderedAncestors(element)) {
    if (around.has(current)) {
      break;
    }

    if (current.classList.contains('cdk-overlay-pane')) {
      return false;
    }

    sticky ||= current.ownerDocument.defaultView?.getComputedStyle(current).position === 'sticky';
  }

  return sticky;
}

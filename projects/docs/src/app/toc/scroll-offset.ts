/** The id of the shell's `<main>`, which carries the site's scroll margin (`styles.css`). */
export const DOCS_MAIN_ID = 'docs-main';

/**
 * How far below the top of the viewport a target scrolled into view stops: the sticky header plus
 * a gap, as `--docs-scroll-margin` sets it on main and everything in it. The router scrolls an
 * anchor to a computed position and ignores scroll-margin, so it is given this value as its
 * offset; read at scroll time, it follows the token. `0` without main.
 */
export function scrollOffset(document: Document): number {
  const main = document.getElementById(DOCS_MAIN_ID);
  const view = document.defaultView;

  if (!main || !view) {
    return 0;
  }

  return parseFloat(view.getComputedStyle(main).scrollMarginBlockStart) || 0;
}

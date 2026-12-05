// Used in tests only: reading an example card (`docs-example`) the way a reader uses it.

/** Opens the card's code with View Code, if it is closed. `settle` renders the change. */
export async function openExampleCode(
  card: Element,
  settle: () => Promise<unknown>,
): Promise<void> {
  const viewCode = card.querySelector(
    ':scope > .docs-example-source > .docs-example-toggle[aria-expanded="false"]',
  );

  if (viewCode instanceof HTMLButtonElement) {
    viewCode.click();
    await settle();
  }
}

/**
 * The labels of the card's file options (HTML, TS, CSS), after opening its code: a closed card
 * has none. Only the card's own options, not a toggle button in its demo.
 */
export async function exampleOptions(
  card: Element,
  settle: () => Promise<unknown>,
): Promise<string[]> {
  await openExampleCode(card, settle);

  return Array.from(
    card.querySelectorAll(':scope > .docs-example-source .docs-example-option'),
    (option) => option.textContent.trim(),
  );
}

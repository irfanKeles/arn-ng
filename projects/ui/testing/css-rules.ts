// Used in tests only; not exported from any entry point.

/**
 * The style rules directly inside every `@media` rule of the document with this condition. Walks
 * into cascade layers and other grouping rules: the library's rules sit in `@layer arn.*`, so a
 * search of the top-level rules alone would find nothing.
 */
export function mediaStyleRules(doc: Document, condition: string): CSSStyleRule[] {
  const found: CSSStyleRule[] = [];
  const walk = (rules: CSSRuleList): void => {
    for (const rule of Array.from(rules)) {
      if (rule instanceof CSSMediaRule && rule.conditionText === condition) {
        found.push(
          ...Array.from(rule.cssRules).filter(
            (inner): inner is CSSStyleRule => inner instanceof CSSStyleRule,
          ),
        );
      } else if ('cssRules' in rule && rule.cssRules instanceof CSSRuleList) {
        walk(rule.cssRules);
      }
    }
  };

  for (const sheet of Array.from(doc.styleSheets)) {
    walk(sheet.cssRules);
  }

  return found;
}

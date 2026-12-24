/*
 * The names of the look, shared by every component that has one. Color and style are two inputs:
 * `severity` says what the element means (its color), `variant` how that color is painted. A new
 * component takes `ArnSeverity` as it is and picks its styles from `ArnVariant`, so the same look
 * never gets a second name (decisions 2026-12, "Severity ve variant"). In core so that
 * `ArnConfig.defaults` can name them; the component entry points export their own types too.
 */

/** The color of a component, by meaning. `secondary` is the neutral, quiet one. */
export type ArnSeverity = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'destructive';

/** Every style name of the library. Not exported: each component exports its own subset. */
export type ArnVariant = 'solid' | 'soft' | 'outline' | 'filled' | 'ghost' | 'link';

/** How an `ArnButton` paints its severity: filled, bordered, bare or as a text link. */
export type ArnButtonVariant = Extract<ArnVariant, 'solid' | 'outline' | 'ghost' | 'link'>;

/**
 * How an `ArnBadge` paints its severity: filled, tinted or bordered. A link is `a[arnBadge]`, not
 * a variant.
 */
export type ArnBadgeVariant = Extract<ArnVariant, 'solid' | 'soft' | 'outline'>;

/**
 * How a text field (`ArnInput`, `ArnInputGroup`) is drawn: with a border only, or with a neutral
 * fill too. `filled` is not `solid`: a solid component is painted with its severity, and a field
 * has none.
 */
export type ArnInputVariant = Extract<ArnVariant, 'outline' | 'filled'>;

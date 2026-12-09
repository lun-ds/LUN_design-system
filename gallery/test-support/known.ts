/**
 * Axe findings that wait for a fix in the package, by page and then `<size>/<view>` or `*`
 * for every view: rule id to reason. Nothing else is switched off. A page with an entry here is `beta`.
 * The table is empty.
 */
export const KNOWN: Record<string, Record<string, Record<string, string>>> = {};

/** The same for the alpha pages: findings of components that are shown as built, not hardened. */
export const ALPHA_KNOWN: Record<string, Record<string, string>> = {};

/** The canonical lines of a piece of HTML. */
export function normalizeHtml(html: string): string;
/** Whether two pieces of HTML are the same markup, and the first line where they differ. */
export function sameMarkup(actual: string, expected: string): { same: boolean; difference: string };

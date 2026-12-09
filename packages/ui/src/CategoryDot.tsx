export type Category = 'media' | 'work' | 'workshop' | 'field' | 'system';

/** Marks a category beside its label; the label carries the meaning, so the dot is decorative. */
export function CategoryDot({ category }: { category: Category }) {
  return <span className="ui-dot" data-category={category} aria-hidden="true" />;
}

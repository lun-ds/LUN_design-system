import { Icon } from './Icon';

export type BreadcrumbItem = { label: string; href?: string };

/** Where you are, root first, on the contract `breadcrumb` (LUN-18.2). The last item is the current page and not a link. */
export function Breadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav className="lun-breadcrumb" aria-label="breadcrumb">
      <ol className="lun-breadcrumb-list">
        {items.map((item, index) => (
          <li key={item.label} className="lun-breadcrumb-item">
            {index > 0 ? <Icon name="chevron-right" /> : null}
            {index === items.length - 1 ? (
              <span aria-current="page">{item.label}</span>
            ) : (
              <a href={item.href ?? '#'}>{item.label}</a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

import type { MouseEvent } from 'react';
import { Icon } from './Icon';

const shown = (page: number, pages: number) => {
  const set = [...new Set([1, pages, page - 1, page, page + 1])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  return set.flatMap((n, index) => (index && n - set[index - 1] > 1 ? ['gap', n] : [n]));
};

/**
 * The pages of one list, on the contract `pagination` (LUN-18.2). Every page is a link, so a server renders it and it works
 * without JavaScript (LUN-18.3); `onChange` takes over the press for a client-rendered list. Nothing is disabled: there is
 * no step back on the first page and no step forward on the last (LUN-13).
 */
export function Pagination({
  page = 1,
  pages = 1,
  href = (n) => `?page=${n}`,
  onChange,
}: {
  page?: number;
  pages?: number;
  /** The address of a page. */
  href?: (page: number) => string;
  onChange?: (page: number) => void;
}) {
  const link = (n: number) => ({
    href: href(n),
    onClick: onChange
      ? (event: MouseEvent) => {
          event.preventDefault();
          onChange(n);
        }
      : undefined,
  });
  return (
    <nav className="lun-pagination" aria-label="pagination">
      {page > 1 ? (
        <a
          className="lun-pagination-step"
          aria-label="previous page"
          rel="prev"
          {...link(page - 1)}
        >
          <Icon name="chevron-left" />
        </a>
      ) : null}
      {shown(page, pages).map((n, index) =>
        n === 'gap' ? (
          <span key={`gap-${index}`} className="lun-pagination-gap" aria-hidden="true">
            …
          </span>
        ) : (
          <a
            key={n}
            className="lun-pagination-page"
            aria-label={`page ${n}`}
            aria-current={n === page ? 'page' : undefined}
            {...link(n as number)}
          >
            {n}
          </a>
        ),
      )}
      {page < pages ? (
        <a className="lun-pagination-step" aria-label="next page" rel="next" {...link(page + 1)}>
          <Icon name="chevron-right" />
        </a>
      ) : null}
    </nav>
  );
}

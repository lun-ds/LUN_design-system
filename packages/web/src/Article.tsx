import { createElement, type ReactNode } from 'react';

/**
 * A post on the contract `article` (LUN-18.2, LUN-18.10): the category and the date, the title, a lede, then the text of the post
 * and, at its foot, what the product puts there (for example `Tags`). The text is plain HTML (`p`, `h2`, `ul`, `ol`, `a`, `Figure`,
 * `Quote`): the class of the post sets its measure and rhythm. The post's title is the page's `<h1>` where the post is the page
 * (`level` 1, the default) and one level down in a list of posts.
 */
export function Article({
  title,
  category,
  date,
  dateLabel,
  lede,
  level = 1,
  footer,
  children,
}: {
  title: string;
  category?: string;
  /** The machine-readable date, `2026-12-01`. */
  date?: string;
  /** The date as the reader reads it. */
  dateLabel?: string;
  lede?: string;
  level?: 1 | 2 | 3;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <article className="lun-article">
      <header className="lun-article-header">
        {category || date ? (
          <p className="lun-article-meta">
            {category ? <span className="lun-article-category">{category}</span> : null}
            {date ? (
              <time className="lun-article-date" dateTime={date}>
                {dateLabel ?? date}
              </time>
            ) : null}
          </p>
        ) : null}
        {createElement(`h${level}`, { className: 'lun-article-title' }, title)}
        {lede ? <p className="lun-article-lede">{lede}</p> : null}
      </header>
      <div className="lun-article-body">{children}</div>
      {footer ? <footer className="lun-article-footer">{footer}</footer> : null}
    </article>
  );
}

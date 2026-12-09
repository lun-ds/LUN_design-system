import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * A stack of A4 pages on the page colour (LUN-12.52): each page is a white sheet with the card's shadow, one page's height of 297 to its
 * width of 210, its margin a tenth of its width and its number at the foot. The stack is as wide as it may be (to 748) in the width it
 * is given and sets the text size with it. The pages, and where one ends and the next begins, are the host's: it hands over the
 * content of each page. With `overview` the pages are thumbnails to press (`onPage`), the way to reveal a page; a stack takes no
 * part in the text on it. The text editor, the pagination and the formatting are the host's.
 */
export function PageStack({
  pages,
  overview = false,
  onPage,
  labels,
  className,
}: {
  /** The content of each page, in order. */
  pages: readonly ReactNode[];
  /** Show the pages as thumbnails to press. */
  overview?: boolean;
  /** A thumbnail was pressed: the page's index. */
  onPage?: (index: number) => void;
  labels: {
    /** The name of the pages as a group, for a screen reader. */
    pages: string;
    /** The name of one page. */
    page: (number: number) => string;
    /** The name of a page's thumbnail, for a screen reader: its number is what is shown. */
    open: (number: number) => string;
  };
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  useLayoutEffect(() => {
    const node = frame.current!;
    const update = () => setAvailable(node.clientWidth);
    const observer = new ResizeObserver(update);
    observer.observe(node);
    update();
    return () => observer.disconnect();
  }, []);
  const width = Math.max(160, Math.min(748, available));
  const margin = Math.max(22, Math.round(width * 0.1));
  const style = {
    '--page-width': `${width}px`,
    '--page-height': `${Math.round((width * 297) / 210)}px`,
    '--page-margin': `${margin}px`,
    '--page-font': `${Math.min(17, Math.max(13, Math.round(width * 0.027)))}px`,
  } as CSSProperties;
  return (
    <div
      ref={frame}
      className={`ui-page-stack${overview ? ' ui-page-overview' : ''}${className ? ` ${className}` : ''}`}
      style={style}
    >
      {overview ? (
        <div className="ui-thumbnails">
          {pages.map((page, index) => (
            <button
              type="button"
              key={index}
              className="ui-thumbnail"
              onClick={() => onPage?.(index)}
            >
              <span className="ui-visually-hidden">{labels.open(index + 1)}</span>
              <div className="ui-thumbnail-content" aria-hidden="true">
                {page}
              </div>
              <span aria-hidden="true">{index + 1}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="ui-sheets" role="group" aria-label={labels.pages}>
          {pages.map((page, index) => (
            <article key={index} className="ui-sheet" aria-label={labels.page(index + 1)}>
              <div className="ui-sheet-content">{page}</div>
              <span className="ui-sheet-number" aria-hidden="true">
                {index + 1}
              </span>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

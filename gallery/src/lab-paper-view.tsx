import { useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from 'react';
import { PageStack } from '../../packages/ui/src';
import {
  paginate,
  paragraphAttributes,
  type Block,
  type PaperPoint,
  type Sheet,
} from './lab-paper';

type PaperProps = ComponentProps<'div'> & {
  blocks: readonly Block[];
  host?: RefObject<HTMLDivElement | null>;
  overview?: boolean;
  onPage?: (point: PaperPoint) => void;
  afterLayout?: () => void;
};

export function PaperView({
  blocks,
  host,
  overview,
  onPage,
  afterLayout,
  className,
  ...props
}: PaperProps) {
  const frame = useRef<HTMLDivElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(0);
  const latest = useRef(afterLayout);
  latest.current = afterLayout;
  const [pages, setPages] = useState<Sheet[]>([]);
  const width = Math.max(160, Math.min(748, available));
  const margin = Math.max(22, Math.round(width * 0.1));
  const height = Math.round((width * 297) / 210);
  const font = Math.min(17, Math.max(13, Math.round(width * 0.027)));

  useLayoutEffect(() => {
    const node = frame.current!;
    const update = () => setAvailable(node.clientWidth);
    const observer = new ResizeObserver(update);
    observer.observe(node);
    update();
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (!available) return;
    const element = ruler.current!;
    const layout = () => setPages(paginate(blocks, element, height - 2 * margin));
    layout();
    if (document.fonts.status === 'loading') {
      let alive = true;
      void document.fonts.ready.then(() => {
        if (alive) layout();
      });
      return () => {
        alive = false;
      };
    }
  }, [blocks, available, height, margin]);

  useLayoutEffect(() => {
    if (pages.length) latest.current?.();
  }, [pages]);

  const markup = pages
    .map(({ fragments, before }, index) => {
      const row = fragments
        .map((fragment) => {
          const { id, from, tag, html } = fragment;
          return `<${tag} data-paper-block="${id}" data-from="${from}"${paragraphAttributes(fragment)}>${html}</${tag}>`;
        })
        .join('');
      const body = row || '<p><br></p>';
      return (
        `<article class="ui-sheet" aria-label="Page ${index + 1}"${before ? ` data-break-before="${before}"` : ''}>` +
        `<div class="ui-sheet-content paper-content">${body}</div><span class="ui-sheet-number" contenteditable="false" aria-hidden="true">${index + 1}</span></article>`
      );
    })
    .join('');

  return (
    <div
      className={`paper-frame${overview ? ' paper-overview' : ''}`}
      ref={frame}
      style={
        {
          '--page-width': `${width}px`,
          '--page-height': `${height}px`,
          '--page-margin': `${margin}px`,
          '--page-font': `${font}px`,
        } as React.CSSProperties
      }
    >
      <div aria-hidden="true" className="paper-ruler">
        <div className="ui-sheet-content paper-content" ref={ruler} />
      </div>
      {overview ? (
        <PageStack
          overview
          pages={pages.map(({ fragments }) =>
            fragments.map(({ id, from, tag: Tag, html }) => (
              <Tag key={`${id}-${from}`} dangerouslySetInnerHTML={{ __html: html }} />
            )),
          )}
          onPage={(index) => {
            const first = pages[index]?.fragments[0];
            if (first) onPage?.({ id: first.id, offset: first.from });
          }}
          labels={{
            pages: 'Pages',
            page: (number) => `Page ${number}`,
            open: (number) => `Open page ${number}`,
          }}
        />
      ) : (
        <div
          {...props}
          ref={host}
          className={`paper-pages ${className ?? ''}`}
          suppressContentEditableWarning
          dangerouslySetInnerHTML={{ __html: markup }}
        />
      )}
    </div>
  );
}

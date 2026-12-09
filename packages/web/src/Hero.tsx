import type { ReactNode } from 'react';

/**
 * The opening of a page on the contract `hero` (LUN-18.2): the one `<h1>`, a line under it and the actions, in the web's
 * largest type. The actions are `Button`s. The heading's id is `id-title`.
 */
export function Hero({
  id = 'hero',
  title,
  text,
  children,
}: {
  id?: string;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <section className="lun-hero" aria-labelledby={`${id}-title`}>
      <h1 className="lun-hero-title" id={`${id}-title`}>
        {title}
      </h1>
      {text ? <p className="lun-hero-text">{text}</p> : null}
      {children ? <div className="lun-hero-actions">{children}</div> : null}
    </section>
  );
}

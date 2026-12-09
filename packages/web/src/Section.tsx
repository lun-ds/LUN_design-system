import type { ReactNode } from 'react';

/**
 * A band of a page on the contract `section` (LUN-18.2): one heading, then its content, on the page's margin and
 * the web's section spacing. `block` stands on the block surface, `inverse` on the inverted ground. The heading's id is
 * `id-title`, so a server template writes the same.
 */
export function Section({
  id,
  title,
  tone = 'default',
  children,
}: {
  id: string;
  title: string;
  tone?: 'default' | 'block' | 'inverse';
  children?: ReactNode;
}) {
  return (
    <section className="lun-section" data-tone={tone} aria-labelledby={`${id}-title`}>
      <h2 className="lun-section-title" id={`${id}-title`}>
        {title}
      </h2>
      <div className="lun-section-body">{children}</div>
    </section>
  );
}

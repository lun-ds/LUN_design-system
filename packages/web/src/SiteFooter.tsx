export type FooterLink = { label: string; href?: string };

/**
 * The website footer on the inverted ground, on the contract `footer` (LUN-18.2): the brand as large type, link columns
 * without headings, the legal links last. `anchorZone` leaves the bottom free for a search anchor that floats over the page.
 */
export function SiteFooter({
  brand = 'LUN',
  columns = [],
  legal = [],
  note,
  anchorZone = false,
}: {
  brand?: string;
  columns?: readonly { links: readonly FooterLink[] }[];
  legal?: readonly FooterLink[];
  note?: string;
  anchorZone?: boolean;
}) {
  return (
    <footer className="lun-footer" data-anchor-zone={anchorZone ? '' : undefined}>
      <div className="lun-footer-main">
        <p className="lun-footer-brand">{brand}</p>
        {columns.map((column, index) => (
          <ul key={index} className="lun-footer-column">
            {column.links.map((link) => (
              <li key={link.label}>
                <a href={link.href ?? '#'}>{link.label}</a>
              </li>
            ))}
          </ul>
        ))}
      </div>
      <div className="lun-footer-legal">
        <ul className="lun-footer-legal-links">
          {legal.map((link) => (
            <li key={link.label}>
              <a href={link.href ?? '#'}>{link.label}</a>
            </li>
          ))}
        </ul>
        {note ? <p className="lun-footer-note">{note}</p> : null}
      </div>
    </footer>
  );
}

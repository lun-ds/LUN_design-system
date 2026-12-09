/**
 * A quotation on the contract `quote` (LUN-18.2, LUN-18.10): large type on the page, the one who said it below. A `<figure>` with a
 * `<blockquote>` and a `<figcaption>`; no line, no mark, no grey.
 */
export function Quote({
  quote,
  author,
  source,
}: {
  quote: string;
  author?: string;
  /** Where it was said: a role, a title, a place. */
  source?: string;
}) {
  return (
    <figure className="lun-quote">
      <blockquote className="lun-quote-text">
        <p>{quote}</p>
      </blockquote>
      {author || source ? (
        <figcaption className="lun-quote-source">
          {author ? <span className="lun-quote-author">{author}</span> : null}
          {source ? <span className="lun-quote-role">{source}</span> : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

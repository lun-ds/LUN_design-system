/**
 * A picture with its caption on the contract `figure` (LUN-18.2, LUN-18.10). With `ratio` the picture is cropped to that shape,
 * without it it keeps its own. The caption is read as text in the text colour (never a grey), below the picture. The picture loads
 * lazily, so that the page's own pictures keep their order.
 */
export function Figure({
  src,
  alt = '',
  caption,
  ratio,
}: {
  src: string;
  /** What the picture shows; empty where the caption says it. */
  alt?: string;
  caption?: string;
  ratio?: '4-5' | '1-1' | '3-2' | '16-9';
}) {
  return (
    <figure className="lun-figure" data-ratio={ratio}>
      <img className="lun-figure-media" src={src} alt={alt} loading="lazy" />
      {caption ? <figcaption className="lun-figure-caption">{caption}</figcaption> : null}
    </figure>
  );
}

export type Tag = { label: string; href?: string; current?: boolean };

/**
 * The topics of a post, or a filter, on the contract `tags` (LUN-18.2, LUN-18.10): a list of links that stand on the block surface,
 * the one that is current inverted as every chosen thing in LUN is. They are links, not toggles: a filter is a page of its own.
 */
export function Tags({ label, tags }: { label: string; tags: readonly Tag[] }) {
  return (
    <ul className="lun-tags" aria-label={label}>
      {tags.map((tag) => (
        <li key={tag.label}>
          <a
            className="lun-tag"
            href={tag.href ?? '#'}
            aria-current={tag.current ? 'true' : undefined}
          >
            {tag.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

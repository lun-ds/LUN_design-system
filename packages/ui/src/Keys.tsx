/**
 * A key combination: each key is a small surface, one text line high, and the combination never breaks across lines (LUN-11.107).
 * `keys` are the symbols or names as the product writes them ("⌘", "Shift", "S"); the order is the order of pressing.
 * Read as the keys it shows, or by `label` ("Command S") where the symbols are not read well.
 * @alpha
 */
export function Keys({ keys, label }: { keys: readonly string[]; label?: string }) {
  return (
    <span className="ui-keys" role={label ? 'group' : undefined} aria-label={label}>
      {keys.map((key, index) => (
        <kbd className="ui-key" key={`${index}:${key}`}>
          {key}
        </kbd>
      ))}
    </span>
  );
}

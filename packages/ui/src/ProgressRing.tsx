/**
 * A ring that fills with a measured value (BJ1, LUN-12.47): from the top, clockwise, in the ink of its context over a quiet track. With
 * no value (`null`) it is a full ring drawn dashed: work that runs without a reliable figure. It is as high as a control and takes
 * the colour of the text it stands in, so it follows the theme and an inverted surface. With a `label` it is a progress bar for a screen
 * reader; without one it is only a picture, for a place that already says it in words (the Rail's entry has its name).
 */
export function ProgressRing({
  value,
  label,
  valueText,
}: {
  /** 0 to 100, or `null` for work without a figure. */
  value: number | null;
  /** The name of what runs. Needed unless the ring is decoration. */
  label?: string;
  /** The words for the value, as the host says them (`72 %`, `Running`). */
  valueText?: string;
}) {
  const measured = value !== null;
  const named = label
    ? {
        role: 'progressbar' as const,
        'aria-label': label,
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': measured ? Math.round(value) : undefined,
        'aria-valuetext': valueText,
      }
    : { 'aria-hidden': true as const };
  return (
    <svg className="ui-ring" viewBox="0 0 64 64" {...named}>
      <circle className="ui-ring-track" cx="32" cy="32" r="27" />
      <circle
        className="ui-ring-value"
        cx="32"
        cy="32"
        r="27"
        data-dashed={!measured || undefined}
        pathLength={100}
        strokeDasharray={measured ? `${Math.max(0, Math.min(100, value))} 100` : undefined}
      />
    </svg>
  );
}

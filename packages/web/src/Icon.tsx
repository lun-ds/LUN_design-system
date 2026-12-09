import { ICONS, type WebIconName } from './icons.generated';

export type { WebIconName };

/** An icon as inline SVG in the text colour (LUN-18.4). It is decoration: a control that holds only an icon names itself. */
export function Icon({ name }: { name: WebIconName }) {
  return (
    <svg
      className="lun-icon"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {ICONS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

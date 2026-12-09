import outline from './assets/tabler/outline.json';
import type { IconName } from './icon-names';

export type { IconName };

/** A path of an icon: its `d`, or `d` with a fill, no stroke or an opacity, as Tabler draws it. */
type IconPath = string | { d: string; fill?: string; stroke?: string; opacity?: string };

/** Every Tabler outline icon: the set is LUN's, so any product may use any of its names. */
const paths = outline as unknown as Record<string, readonly IconPath[]>;

/** LUN's line weight: Tabler's 2 is drawn at 1.5 so the icons match the hairlines and type. */
export const ICON_STROKE = 1.5;

const urls = new Map<string, string>();

const attribute = (key: string, value?: string) => (value ? ` ${key}="${value}"` : '');

/** The icon as a data URL of an SVG with LUN's stroke; built once per name. */
export function iconUrl(name: IconName): string {
  let url = urls.get(name);
  if (url) return url;
  const body = (paths[name] || [])
    .map((path) =>
      typeof path === 'string'
        ? `<path d="${path}"/>`
        : `<path d="${path.d}"${attribute('fill', path.fill)}${attribute('stroke', path.stroke)}${attribute('opacity', path.opacity)}/>`,
    )
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"` +
    ` stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
  url = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  urls.set(name, url);
  return url;
}

/** Whether a name is in LUN's icon set (for names that come from data, such as a product's settings). */
export const isIconName = (name: string): name is IconName => Object.hasOwn(paths, name);

/**
 * An icon in the colour of its context: the shape is a mask over `currentColor`, so it follows the theme and the surface it stands on
 * (dark, an inverted control, forced colours) and never stays black. `tone="danger"` draws it in the danger colour instead
 * (a stop at rest, LUN-12.39).
 */
export function Icon({ name, tone }: { name: IconName; tone?: 'danger' }) {
  const image = `url("${iconUrl(name)}")`;
  return (
    <span
      className="ui-icon"
      data-tone={tone}
      aria-hidden="true"
      style={{ maskImage: image, WebkitMaskImage: image }}
    />
  );
}

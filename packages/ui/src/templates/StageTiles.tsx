import type { ReactNode } from 'react';
import { Heading } from 'react-aria-components';
import { Icon, type IconName } from '../Icon';

/** A responsive grid of equal-weight blocks: as many columns as fit `--stage-tile-min`, with no media query. */
export function StageTiles({ children }: { children: ReactNode }) {
  return <div className="stage-tiles">{children}</div>;
}

/**
 * One block among equal blocks: white with the card shadow (LUN-5.4). A title, a help text and an icon say what it is; `action` stands
 * at the tile's bottom edge, always in the same place. `span="all"` takes the whole row. A card of a board is a tile too.
 */
export function StageTile({
  title,
  help,
  icon,
  action,
  span = '1',
  preview,
  mark,
  tools,
  children,
}: {
  title?: string;
  help?: string;
  icon?: IconName;
  action?: ReactNode;
  span?: '1' | 'all';
  /** what the tile stands for, scaled into a 16:9 well above the title (a screen, a page). It takes no pointer. */
  preview?: ReactNode;
  /** a short word after the title, for example "editable". */
  mark?: string;
  /** small icon buttons in the corner of the preview (edit, share). */
  tools?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      className="stage-tile"
      data-span={span}
      data-bare={!(icon || title || help || action || preview) || undefined}
      aria-label={title}
    >
      {preview && (
        <div className="stage-tile-preview" aria-hidden="true" inert>
          <div className="stage-tile-preview-inner">{preview}</div>
        </div>
      )}
      {tools && <div className="stage-tile-tools">{tools}</div>}
      {icon && <Icon name={icon} />}
      {(title || help) && (
        <div className="stage-tile-text">
          {title && (
            <Heading level={2} className="stage-heading">
              {title}
              {mark && <span className="stage-tile-mark">{mark}</span>}
            </Heading>
          )}
          {help && <p className="stage-help">{help}</p>}
        </div>
      )}
      {children}
      {action && <div className="stage-tile-foot">{action}</div>}
    </section>
  );
}

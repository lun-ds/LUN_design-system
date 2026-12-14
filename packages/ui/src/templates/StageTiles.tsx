import type { ReactNode } from 'react';
import { Button as AriaButton, Heading } from 'react-aria-components';
import { Icon, type IconName } from '../Icon';

/** A responsive grid of equal-weight blocks: as many columns as fit `--stage-tile-min`, with no media query. */
export function StageTiles({ children }: { children: ReactNode }) {
  return <div className="stage-tiles">{children}</div>;
}

/**
 * One block among equal blocks: white with the card shadow (LUN-5.4). A title, a help text and an icon say what it is; `action` stands
 * at the tile's bottom edge, always in the same place. `span="all"` takes the whole row. A card of a board is a tile too.
 * With `onPress` the whole tile is one press, as a project card is one link (LUN-18.9): the title is its button, so a screen reader
 * hears one control named by the title, and its surface covers the tile. `tools` and `action` stay controls of their own, above it.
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
  onPress,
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
  /** The tile as a whole is pressed (open it, pick it). It needs a `title`, which names the press. */
  onPress?: () => void;
  children?: ReactNode;
}) {
  return (
    <section
      className="stage-tile"
      data-span={span}
      data-bare={!(icon || title || help || action || preview) || undefined}
      data-pressable={Boolean(onPress && title) || undefined}
      aria-label={title}
    >
      {preview && (
        <div className="stage-tile-preview" aria-hidden="true" inert>
          <div className="stage-tile-preview-inner">{preview}</div>
        </div>
      )}
      {icon && <Icon name={icon} />}
      {(title || help) && (
        <div className="stage-tile-text">
          {title && (
            <Heading level={2} className="stage-heading">
              {onPress && title ? (
                <AriaButton className="stage-tile-press" onPress={onPress}>
                  {title}
                  {mark && <span className="stage-tile-mark">{mark}</span>}
                </AriaButton>
              ) : (
                <>
                  {title}
                  {mark && <span className="stage-tile-mark">{mark}</span>}
                </>
              )}
            </Heading>
          )}
          {help && <p className="stage-help">{help}</p>}
        </div>
      )}
      {/* After the title, so that the press is reached first and the tools after it. */}
      {tools && <div className="stage-tile-tools">{tools}</div>}
      {children}
      {action && <div className="stage-tile-foot">{action}</div>}
    </section>
  );
}

import { useRef } from 'react';
import { Button as AriaButton, FileTrigger, isFileDropItem, useDrop } from 'react-aria-components';
import { Icon } from './Icon';
import { IconButton } from './Button';

/** A file the person has chosen. `detail` is what the product says about it (its size, in its own words). */
export type UploadFile = { id: string; name: string; detail?: string };

/**
 * Files are dropped on a recessed surface, or chosen through the browser's dialog (alpha, LUN-11.111). The whole surface is one
 * button, so that Tab, Enter and Space reach the dialog; dragging over it gives it the selected surface. `files` are the chosen ones,
 * under it as rows with a cross each; what is checked (type, size) and what happens next (the upload, shown in a `JobQueue`) is the
 * product's. `label` says what to do ("Drop files here or choose"); `accept` are the mime types or extensions that are allowed.
 * @alpha
 */
export function FileUpload({
  label,
  files,
  onAdd,
  onRemove,
  removeLabel,
  accept,
  multiple = false,
  isDisabled = false,
}: {
  label: string;
  files: readonly UploadFile[];
  onAdd: (added: File[]) => void;
  onRemove: (id: string) => void;
  /** The accessible name of a row's cross, for example "Remove notes.pdf". */
  removeLabel: (name: string) => string;
  accept?: readonly string[];
  multiple?: boolean;
  isDisabled?: boolean;
}) {
  // The surface takes files that are dragged onto it; React Aria's DropZone is not used, because it adds a stop of Tab of its own.
  const zone = useRef<HTMLDivElement>(null);
  const { dropProps, isDropTarget } = useDrop({
    ref: zone,
    isDisabled,
    onDrop: async (event) => {
      const dropped = await Promise.all(
        event.items.filter(isFileDropItem).map((item) => item.getFile()),
      );
      if (dropped.length > 0) onAdd(multiple ? dropped : dropped.slice(0, 1));
    },
  });
  return (
    <div className="ui-upload">
      <div
        ref={zone}
        {...dropProps}
        className="ui-upload-zone"
        data-drop-target={isDropTarget || undefined}
        data-disabled={isDisabled || undefined}
      >
        <FileTrigger
          acceptedFileTypes={accept}
          allowsMultiple={multiple}
          onSelect={(list) => list && list.length > 0 && onAdd(Array.from(list))}
        >
          <AriaButton className="ui-upload-press" isDisabled={isDisabled}>
            <Icon name="upload" />
            <span>{label}</span>
          </AriaButton>
        </FileTrigger>
      </div>
      {files.length > 0 && (
        <ul className="ui-upload-files">
          {files.map((file) => (
            <li key={file.id} className="ui-upload-file">
              <span className="ui-upload-name">{file.name}</span>
              {file.detail && <span className="ui-upload-detail">{file.detail}</span>}
              <IconButton
                icon="x"
                label={removeLabel(file.name)}
                variant="text"
                onPress={() => onRemove(file.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

import { useState, type KeyboardEvent } from 'react';
import { Alert } from './Alert';
import { Button } from './Button';

/** A key combination as text: Cmd, Ctrl, Alt, Shift in that order, then the key in capitals, joined by `+` (`Cmd+Shift+K`, `Space`). */
export function shortcutOf(
  event: Pick<KeyboardEvent, 'key' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>,
) {
  return [
    event.metaKey && 'Cmd',
    event.ctrlKey && 'Ctrl',
    event.altKey && 'Alt',
    event.shiftKey && 'Shift',
    event.key === ' ' ? 'Space' : event.key.toUpperCase(),
  ]
    .filter(Boolean)
    .join('+');
}

/**
 * Records a shortcut (PS2, LUN-11.103): a button that shows the combination; pressed, it waits for keys (solid while it does), reports
 * the combination and stops. Escape stops without a change, a modifier alone is waited through. The host decides what a combination
 * means: it keeps it by changing `value`, or it names the command that already has it in `conflict`, which the field shows as a warning
 * and keeps the value. A changed value offers its default back. The host supplies its command registry and every word.
 */
export function ShortcutField({
  label,
  value,
  defaultValue,
  onChange,
  conflict,
  labels,
}: {
  /** The command's name: it is in the button's accessible name. */
  label: string;
  value: string;
  defaultValue: string;
  /** Every combination that is recorded; the host keeps it (`value`) or refuses it (`conflict`). */
  onChange: (value: string) => void;
  /** The combination that was refused and the command that holds it. Gone when the host passes nothing. */
  conflict?: { key: string; command: string };
  labels: {
    /** On the button while it waits for keys. */
    recording: string;
    /** The name of the button at rest, with the command and the combination. */
    change: (label: string, value: string) => string;
    /** The name of the button while it waits. */
    press: (label: string) => string;
    restore: string;
    /** The warning's title for a refused combination. */
    conflict: (key: string, command: string) => string;
    /** The warning's text. */
    stays: (value: string) => string;
  };
}) {
  const [recording, setRecording] = useState(false);
  return (
    <div className="ui-shortcut">
      <div
        className="ui-shortcut-row"
        onKeyDownCapture={(event) => {
          if (!recording || ['Shift', 'Alt', 'Meta', 'Control', 'Tab'].includes(event.key)) return;
          event.preventDefault();
          event.stopPropagation();
          setRecording(false);
          if (event.key !== 'Escape') onChange(shortcutOf(event));
        }}
        onBlur={() => setRecording(false)}
      >
        <Button
          variant={recording ? 'solid' : 'ghost'}
          aria-label={recording ? labels.press(label) : labels.change(label, value)}
          onPress={() => setRecording(true)}
        >
          {recording ? labels.recording : value}
        </Button>
        {value !== defaultValue && (
          <Button variant="text" onPress={() => onChange(defaultValue)}>
            {labels.restore}
          </Button>
        )}
      </div>
      {conflict && (
        <Alert variant="warning" title={labels.conflict(conflict.key, conflict.command)}>
          {labels.stays(value)}
        </Alert>
      )}
    </div>
  );
}

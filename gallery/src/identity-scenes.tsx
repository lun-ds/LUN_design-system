import { type ReactNode, useState } from 'react';
import { Button, RadioGroup, Switch } from '@lun-ds/ui';

/**
 * Small compositions for the identity decks (identity/html): what a slide shows that no gallery page shows by itself. They are
 * built from the package's components only, so a deck can never draw a component the package does not have.
 */
function Stack({ children, width }: { children: ReactNode; width?: number }) {
  return (
    <div
      className="gallery-box"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--control-between)', width }}
    >
      {children}
    </div>
  );
}

function SceneChoice() {
  const [value, setValue] = useState('evening');
  return (
    <Stack width={280}>
      <RadioGroup
        label="Scene"
        options={[
          { id: 'evening', label: 'Evening', description: 'Reading light 30 %, heating 21°' },
          { id: 'work', label: 'Work' },
        ]}
        value={value}
        onChange={setValue}
      />
      <Button variant="primary">Activate evening</Button>
    </Stack>
  );
}

export const SCENES: Record<string, () => ReactNode> = {
  /** One Volcano action in a view; the alternative stays quiet. */
  'one-action': () => (
    <Stack width={280}>
      <Button variant="primary">Activate evening</Button>
      <Button variant="text">Cancel</Button>
    </Stack>
  ),
  /** What is on inverts neutral, never a colour of its own. */
  'on-inverts': () => (
    <Stack width={280}>
      <Switch defaultSelected>Wi-Fi</Switch>
      <Switch>Bluetooth</Switch>
    </Stack>
  ),
  /** The chosen scene inverts; the one action stands below it and names it. */
  'chosen-and-action': () => <SceneChoice />,
};

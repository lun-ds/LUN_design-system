import { useState, type ReactNode } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogTrigger,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  Popover,
  Toast,
} from '@lun-ds/ui';
import { Choice } from './lab-bench';
import { SIZES } from './lab-buttons';

/*
 * Messages and overlays in the Lab (owner 2026-12-05): decided here as a proposal under the components of that day, the
 * package's since the owner's approval the same day; here at every size. Lab only.
 */

const PARTS = [
  ['all', 'All'],
  ['toast', 'Toast'],
  ['alert', 'Alert'],
  ['open', 'Menu, Tooltip, Dialog'],
] as const;

const noop = () => {};

const toasts = (
  <>
    <Toast
      actionLabel="Undo"
      actionIcon="arrow-back-up"
      onAction={noop}
      dismissLabel="Dismiss"
      onDismiss={noop}
    >
      Project archived
    </Toast>
    <Toast actionLabel="Try later" onAction={noop} dismissLabel="Dismiss" onDismiss={noop}>
      Server busy
    </Toast>
  </>
);

const alerts = (['info', 'success', 'warning', 'danger'] as const).map((variant) => (
  <Alert
    key={variant}
    variant={variant}
    title="Export stopped"
    actionLabel="Review"
    onAction={noop}
    dismissLabel="Dismiss"
    onDismiss={noop}
  >
    The disk is full.
  </Alert>
));

const opened = (
  <div className="lab-ov-live">
    <MenuTrigger>
      <Button>Menu</Button>
      <Popover>
        <Menu aria-label="Actions" selectionMode="single" defaultSelectedKeys={['name']}>
          <MenuItem id="name">Sorted by name</MenuItem>
          <MenuItem id="date">Sorted by date</MenuItem>
          <MenuItem id="size">Sorted by size</MenuItem>
        </Menu>
      </Popover>
    </MenuTrigger>
    <IconButton icon="trash" label="Delete project" />
    <DialogTrigger>
      <Button>Dialog</Button>
      <Dialog
        title="Delete project?"
        cancelLabel="Cancel"
        action={(close) => (
          <Button variant="primary" onPress={close}>
            Delete
          </Button>
        )}
      >
        The project and its 12 files are removed.
      </Dialog>
    </DialogTrigger>
  </div>
);

const SPECIMENS: Record<string, ReactNode> = { toast: toasts, alert: alerts, open: opened };

export function OverlaysBench() {
  const [part, setPart] = useState('all');
  const shown = PARTS.filter(([id]) => id !== 'all' && (part === 'all' || part === id));
  return (
    <div className="lab-ov-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Messages and overlays
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="Messages and overlays">
              <Choice label="Part" options={PARTS} value={part} onChange={setPart} />
            </div>
          </div>
          <p>
            Point at and press the buttons. Menu, Tooltip and Dialog open over the page in the size
            of the Lab’s header.
          </p>
        </div>
      </div>
      <div className="lab-ov-stage">
        <h1 className="ui-visually-hidden">Messages and overlays</h1>
        {shown.map(([id, label]) => (
          <section key={id} aria-label={label}>
            <h2 className="ui-heading">{label}</h2>
            {id === 'open' ? (
              SPECIMENS[id]
            ) : (
              <div className="lab-ov-row">
                {SIZES.map(([density, size]) => (
                  <div key={density} className="lab-ov-cell" data-density={density} data-part={id}>
                    <span className="lab-ov-caption">{size}</span>
                    {SPECIMENS[id]}
                  </div>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

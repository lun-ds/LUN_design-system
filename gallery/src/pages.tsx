import { useState, type ReactNode } from 'react';
import {
  ActionList,
  Alert,
  Button,
  CategoryDot,
  Disclosure,
  PickList,
  ToastRegion,
  FileUpload,
  type UploadFile,
  createNotices,
  Keys,
  Checkbox,
  ColorField,
  NumberField,
  Slider,
  StateLine,
  Widget,
  WidgetGrid,
  type WidgetGridItem,
  Switch,
  WorkspacePath,
  Dialog,
  DialogTrigger,
  EmptyState,
  Icon,
  IconButton,
  Menu,
  MenuItem,
  MenuTrigger,
  Pending,
  Popover,
  RadioGroup,
  RowGroup,
  Stack,
  Select,
  SectionHeading,
  SearchField,
  SegmentedControl,
  Splitter,
  StatusGroup,
  StatusList,
  StatusRow,
  StatusTable,
  FieldRow,
  CodeField,
  Stepper,
  TabPanel,
  WorkspaceSplit,
  StageBoard,
  StageBoardColumn,
  StageCanvas,
  StageDetail,
  StageFocus,
  StageFrame,
  StageGroup,
  StageOverview,
  StageSteps,
  StageTable,
  StagePreview,
  StageSections,
  StageSection,
  StageSingle,
  StageSplit,
  StageTile,
  StageTiles,
  Tabs,
  TextField,
  Toast,
  type IconName,
} from '../../packages/ui/src';
import { DataTableDemo } from './data-table-pages';
import { GraphDemo, GraphEditDemo, GraphListDemo } from './graph-pages';
import { PlayerDemo } from './player-pages';
import {
  CommentListDemo,
  CubeDemo,
  JobQueueDemo,
  PageStackDemo,
  PersonRowDemo,
  PinsDemo,
  RingDemo,
  SegmentTextDemo,
  ShortcutDemo,
  ThreadsDemo,
  ValueListDemo,
} from './parts-pages';
import { ScreenEditDemo, WidgetDemo, WidgetStepDemo, WidgetTilesDemo } from './widget-pages';
import { WidgetDataDemo } from './widget-data-pages';
import { TimelineDemo } from './timeline-pages';
import { Force, Probe } from './live';
import { SHELL_SPECIMENS } from './shell-pages';
import { ASK_SPECIMENS } from './ask-pages';
import { MANIFEST, type PageMeta } from './manifest';

/** One column of a page: a control or template in the states it has. */
export type Specimen = {
  label: string;
  /** Takes the whole row (templates). */
  wide?: boolean;
  /** A whole shell in an iframe: tall as a window. */
  tall?: boolean;
  /** Shown in the first state of the overview only, so that a view holds one primary action (LUN-3.x). */
  once?: boolean;
  cells: Record<string, () => ReactNode>;
};

const noop = () => {};

function SplitterLive({ orientation }: { orientation: 'vertical' | 'horizontal' }) {
  const [size, setSize] = useState(200);
  return (
    <div className="gallery-splitter" data-orientation={orientation}>
      <div className="gallery-splitter-pane" style={{ flexBasis: size }}>
        Pane, {Math.round(size)}
      </div>
      <Splitter
        label="Resize the pane"
        orientation={orientation}
        value={size}
        min={100}
        max={300}
        onChange={setSize}
        onReset={() => setSize(200)}
      />
    </div>
  );
}
const lines = (n: number) => Array.from({ length: n }, (_, i) => `Line ${i + 1}`);

const ICONS: IconName[] = [
  'topology-star-3',
  'folder',
  'plus',
  'check',
  'trash',
  'upload',
  'download',
  'search',
  'arrow-left',
  'settings',
  'puzzle',
  'user-circle',
  'alert-circle',
  'x',
  'arrow-right',
  'device-floppy',
  'file',
  'video',
  'table',
  'language',
  'list',
  'arrows-maximize',
  'arrows-sort',
  'app-window',
  'users-group',
  'key',
  'clock',
  'activity',
  'info-circle',
  'microphone',
  'accessible',
];
const CHOICES = [
  { id: 'a', label: 'English', description: 'en' },
  { id: 'b', label: 'German', description: 'de' },
  { id: 'c', label: 'Italian' },
];
const TAB_OPTIONS = [
  { id: 'one', label: 'Overview' },
  { id: 'two', label: 'Details' },
  { id: 'three', label: 'History' },
];
const FLOW = [
  { id: 'select', label: 'Select' },
  { id: 'queue', label: 'Queue' },
  { id: 'check', label: 'Check' },
  { id: 'export', label: 'Export' },
];
function StepperLive({
  start,
  orientation,
}: {
  start: string;
  orientation: 'horizontal' | 'vertical';
}) {
  const [current, setCurrent] = useState(start);
  const next = FLOW[FLOW.findIndex((step) => step.id === current) + 1];
  return (
    <div className="gallery-flow">
      <Stepper
        label={`Export, ${orientation}`}
        steps={FLOW}
        current={current}
        onStep={setCurrent}
        orientation={orientation}
      />
      {next && <Button onPress={() => setCurrent(next.id)}>Next step</Button>}
    </div>
  );
}
const panels = TAB_OPTIONS.map((option) => (
  <TabPanel key={option.id} id={option.id}>
    {option.label} of the project.
  </TabPanel>
));

function ButtonCell({ variant, state }: { variant: (typeof variants)[number]; state: string }) {
  const label = `${variant[0].toUpperCase()}${variant.slice(1)}`;
  return (
    <Probe>
      {(act) =>
        state === 'busy' ? (
          <Button variant={variant} isPending>
            {label}
          </Button>
        ) : (
          <Force state={state}>
            <Button variant={variant} onPress={act}>
              {label}
            </Button>
          </Force>
        )
      }
    </Probe>
  );
}

const buttonStates = ['rest', 'hover', 'focus-visible', 'pressed', 'busy'];
const variants = ['ghost', 'primary', 'solid', 'danger', 'text', 'floating'] as const;

function SwitchLive({ on = false }: { on?: boolean }) {
  const [value, setValue] = useState(on);
  return (
    <Switch isSelected={value} onChange={setValue}>
      Send a copy
    </Switch>
  );
}
function CheckboxLive({ checked = false }: { checked?: boolean }) {
  const [on, setOn] = useState(checked);
  return <Checkbox label="Send a copy" checked={on} onChange={setOn} />;
}
/* Atoms in their containers: rows of a block, blocks of a form, buttons beside each other. */
function FormMolecule({ side }: { side: 'end' | 'start' }) {
  const [mail, setMail] = useState(true);
  const [archive, setArchive] = useState(false);
  const [format, setFormat] = useState('table');
  return (
    <Stack>
      <RowGroup label="Export">
        <Checkbox label="Send by e-mail" checked={mail} signSide={side} onChange={setMail} />
        <Switch defaultSelected signSide={side}>
          Save automatically
        </Switch>
        <Checkbox label="Keep an archive" checked={archive} signSide={side} onChange={setArchive} />
      </RowGroup>
      <RadioGroup
        label="Format"
        signSide={side}
        options={[
          { id: 'table', label: 'As a table' },
          { id: 'text', label: 'As a document' },
        ]}
        value={format}
        onChange={setFormat}
      />
      <div className="ui-actions">
        <Button variant="text">Cancel</Button>
        <Button variant="solid">Export</Button>
      </div>
    </Stack>
  );
}
function SelectLive({ labelPlacement }: { labelPlacement?: 'above' | 'inside' }) {
  const [value, setValue] = useState('a');
  return (
    <Select
      label="Language"
      showLabel
      labelPlacement={labelPlacement}
      choices={CHOICES}
      value={value}
      onChange={setValue}
    />
  );
}
function SeveralLive() {
  const [value, setValue] = useState<string[]>(['a']);
  return (
    <Select
      label="Languages"
      showLabel
      selectionMode="multiple"
      countText={(count) => `${count} languages`}
      choices={CHOICES}
      value={value}
      onChange={setValue}
    />
  );
}
function EmptySelect({ invalid, pending }: { invalid?: boolean; pending?: boolean }) {
  const [value, setValue] = useState(invalid || pending ? 'a' : '');
  return (
    <>
      <Select
        label="Language"
        showLabel
        description="Shown in the list of exports"
        invalid={invalid}
        pending={pending}
        aria-describedby={invalid ? 'select-message' : undefined}
        choices={CHOICES}
        value={value}
        onChange={setValue}
      />
      {invalid && <p id="select-message">The language is not available.</p>}
    </>
  );
}
function RadioLive({ value: first }: { value: string }) {
  const [value, setValue] = useState(first);
  return <RadioGroup label="Languages" options={CHOICES} value={value} onChange={setValue} />;
}
const ACTIONS = [
  {
    id: 'open',
    label: 'Open project',
    description: 'Atlas, edited today',
    icon: 'arrow-right' as IconName,
  },
  { id: 'add', label: 'Add language' },
  { id: 'copy', label: 'Add to document', description: 'Appends a section' },
];
const VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', icon: 'device-desktop' },
  { id: 'tablet', label: 'Tablet', icon: 'device-tablet' },
  { id: 'phone', label: 'Phone', icon: 'device-mobile' },
] as const;
const WORDS = VIEWPORTS.map(({ id, label }) => ({ id, label }));
function SegmentsLive({
  words = false,
  value: first = 'desktop',
  ...props
}: {
  words?: boolean;
  value?: string;
  iconOnly?: boolean;
  fill?: boolean;
  variant?: 'row' | 'floating';
}) {
  const [value, setValue] = useState(first);
  return (
    <SegmentedControl
      label="Viewport"
      options={words ? WORDS : VIEWPORTS}
      value={value}
      onChange={setValue}
      {...props}
    />
  );
}
type NumberLiveProps = {
  start?: number | null;
  label?: string;
  unit?: string;
  scrub?: boolean;
  icon?: IconName;
  clearLabel?: string;
  stepLabels?: { decrease: string; increase: string };
  isInvalid?: boolean;
  isPending?: boolean;
  'aria-describedby'?: string;
};
function NumberLive({ start = 1280, label = 'Width', ...props }: NumberLiveProps) {
  const [value, setValue] = useState<number | null>(start);
  return (
    <NumberField
      label={label}
      showLabel
      minValue={0}
      maxValue={4096}
      {...props}
      value={value}
      onChange={setValue}
    />
  );
}
const COLOUR_WORDS = {
  open: 'Choose a colour',
  area: 'Saturation and brightness',
  hue: 'Hue',
  transparency: 'Transparency',
};
function ColourLive({
  start = '#F2A65A',
  ...props
}: {
  start?: string;
  alpha?: boolean;
  showLabel?: boolean;
  isInvalid?: boolean;
}) {
  const [value, setValue] = useState(start);
  return (
    <ColorField
      label="Colour when calm"
      labels={COLOUR_WORDS}
      {...props}
      value={value}
      onChange={setValue}
    />
  );
}
function SliderLive({
  start = 40,
  ...props
}: {
  start?: number;
  valueText?: (value: number) => string;
  isInvalid?: boolean;
}) {
  const [value, setValue] = useState(start);
  return <Slider label="Intensity" {...props} value={value} onChange={setValue} />;
}
/** A slider in a widget on a grid: a drag that starts on the slider sets the value and never moves the widget (LUN-11.105). */
function SliderInWidget() {
  const [items, setItems] = useState<WidgetGridItem[]>([{ id: 'level', x: 0, y: 0, w: 6, h: 2 }]);
  return (
    <WidgetGrid
      label="Screen with a slider"
      items={items}
      ratio={[16, 9]}
      itemLabel={() => 'Level'}
      renderItem={() => (
        <Widget title="Level">
          <SliderLive />
        </Widget>
      )}
      onLayout={setItems}
    />
  );
}
/** A search field with what it sent and how often Escape went on to the layer around it: the field takes the first. */
function SearchLive({ start = '' }: { start?: string }) {
  const [value, setValue] = useState(start);
  const [sent, setSent] = useState<string[]>([]);
  const [reached, setReached] = useState(0);
  return (
    <div
      data-search-live
      onKeyDown={(event) => {
        if (event.key === 'Escape') setReached((count) => count + 1);
      }}
    >
      <SearchField
        label="Search projects"
        clearLabel="Clear"
        value={value}
        onChange={setValue}
        onSubmit={(text) => setSent((list) => [...list, text])}
      />
      <p data-search-log>
        Sent: {sent.length ? sent.map((text) => `"${text}"`).join(', ') : 'nothing'}. Escape went
        on: {reached}
      </p>
    </div>
  );
}
const UNITS = ['px', '%', 'em', 'rem', 'vw'];
function UnitsLive() {
  const [value, setValue] = useState<number | null>(1280);
  const [unit, setUnit] = useState('px');
  return (
    <NumberField
      label="Width"
      showLabel
      minValue={0}
      maxValue={4096}
      value={value}
      onChange={setValue}
      units={UNITS}
      unit={unit}
      onUnitChange={setUnit}
      unitLabel="Unit"
    />
  );
}

function ActionsLive({ withDescription = false }: { withDescription?: boolean }) {
  const actions = withDescription ? ACTIONS : ACTIONS.map(({ id, label }) => ({ id, label }));
  return (
    <Probe>
      {(act) => <ActionList label="Project actions" actions={actions} onAction={act} />}
    </Probe>
  );
}
function TabsLive() {
  const [value, setValue] = useState('one');
  return (
    <Tabs label="Views" value={value} onChange={setValue} options={TAB_OPTIONS}>
      {panels}
    </Tabs>
  );
}
const FILES = [
  { id: 'harbour', label: 'Harbour.md' },
  { id: 'tower', label: 'Tower interview.md', unsaved: 'Unsaved changes' },
  { id: 'exports', label: 'May exports.csv' },
];
function ClosableTabsLive() {
  const [files, setFiles] = useState(FILES);
  const [value, setValue] = useState('harbour');
  return (
    <Tabs
      label="Open files"
      options={files}
      value={value}
      onChange={setValue}
      closeLabel="Close"
      onClose={(id) => {
        const at = files.findIndex((file) => file.id === id);
        const rest = files.filter((file) => file.id !== id);
        setFiles(rest);
        if (id === value && rest.length) setValue(rest[Math.min(at, rest.length - 1)]!.id);
      }}
    >
      {files.map((file) => (
        <TabPanel key={file.id} id={file.id}>
          {file.label} is open.
        </TabPanel>
      ))}
    </Tabs>
  );
}
const body = (n = 3) => (
  <>
    <StatusList>
      <StatusRow label="Name" value="Atlas" />
      <StatusRow label="Owner" value="Studio" />
    </StatusList>
    <p>{lines(n).join('. ')}.</p>
  </>
);

const stageSample = (empty: boolean, content: () => ReactNode) =>
  empty ? (
    <EmptyState title="Nothing here yet" actionLabel="Add a project" onAction={noop}>
      Add the first project to see it here.
    </EmptyState>
  ) : (
    content()
  );

function templateSpecimens(name: string, content: (empty: boolean) => ReactNode): Specimen[] {
  return [
    { label: name, wide: true, cells: { rest: () => content(false), empty: () => content(true) } },
  ];
}

function CodeDemo() {
  const [code, setCode] = useState(
    '// Scale a value\nfunction scale(value, factor) {\n  return value * factor + 1;\n}\n',
  );
  return (
    <div style={{ width: 420 }}>
      <CodeField
        label="Script"
        description="Tab leaves the field; Mod+] indents."
        language="javascript"
        rows={6}
        value={code}
        onChange={setCode}
        isInvalid={code.includes('TODO')}
      />
    </div>
  );
}

function UploadDemo() {
  const [files, setFiles] = useState<UploadFile[]>([
    { id: 'a', name: 'harbor.mp4', detail: '24 MB' },
  ]);
  return (
    <div style={{ width: 360 }}>
      <FileUpload
        label="Drop files here or choose"
        multiple
        accept={['video/*', 'application/pdf']}
        files={files}
        onAdd={(added) =>
          setFiles((was) => [
            ...was,
            ...added.map((file) => ({
              id: `${file.name}:${file.size}`,
              name: file.name,
              detail: `${Math.max(1, Math.round(file.size / 1024))} KB`,
            })),
          ])
        }
        onRemove={(id) => setFiles((was) => was.filter((file) => file.id !== id))}
        removeLabel={(name) => `Remove ${name}`}
      />
    </div>
  );
}

function NoticeDemo() {
  const [notices] = useState(createNotices);
  return (
    <div className="shell gallery-box" style={{ width: 640, height: 300 }}>
      <div className="ui-actions" style={{ justifyContent: 'flex-start', padding: 24 }}>
        <Button
          onPress={() =>
            notices.add({
              text: 'Row deleted',
              kind: 'undo',
              actionLabel: 'Undo',
              actionIcon: 'arrow-back-up',
              onAction: () => {},
            })
          }
        >
          Delete row
        </Button>
        <Button onPress={() => notices.add({ text: 'Saved', kind: 'success' })}>Save</Button>
        <Button
          onPress={() => notices.add({ text: 'The project was changed by Ada', kind: 'info' })}
        >
          Show a note
        </Button>
      </div>
      <ToastRegion notices={notices} label="Notices" dismissLabel="Dismiss" />
    </div>
  );
}

const DEVICES = [
  {
    id: 'cam',
    label: 'Camera 1',
    description: 'Connected',
    icon: 'camera' as const,
    driver: '2.4.1',
  },
  {
    id: 'mic',
    label: 'Microphone',
    description: 'Connected',
    icon: 'microphone' as const,
    driver: '1.9.0',
  },
  {
    id: 'gpu',
    label: 'Graphics card',
    description: 'In use',
    icon: 'cpu' as const,
    driver: '551.2',
  },
];

function PickDemo() {
  const [id, setId] = useState<string | null>('cam');
  const device = DEVICES.find((entry) => entry.id === id);
  return (
    <div
      style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24, alignItems: 'start' }}
    >
      <PickList label="Devices" items={DEVICES} value={id} onChange={setId} />
      {device && (
        <StatusList>
          <StatusRow label="Device" value={device.label} />
          <StatusRow label="Driver" value={device.driver} />
        </StatusList>
      )}
    </div>
  );
}

const SPECIMENS: { id: string; specimens: Specimen[] }[] = [
  {
    id: 'button',
    specimens: [
      ...variants.map((variant) => ({
        label: variant,
        once: variant === 'primary',
        cells: Object.fromEntries(
          buttonStates.map((state) => [
            state,
            () => <ButtonCell variant={variant} state={state} />,
          ]),
        ),
      })),
      {
        label: 'with icons',
        cells: {
          rest: () => (
            <div className="ui-actions">
              <Button icon="download">Export</Button>
              <Button iconEnd="arrow-right">Next</Button>
            </div>
          ),
        },
      },
      {
        label: 'a link drawn as a button (href): read as a link, never submits',
        cells: {
          rest: () => (
            <div className="ui-actions">
              <Button href="#guide" iconEnd="arrow-right">
                Open the guide
              </Button>
              <Button href="#guide" variant="text">
                Guide
              </Button>
              <IconButton href="#guide" icon="arrow-right" label="Open the guide" />
            </div>
          ),
        },
      },
      {
        label: 'long text: wraps, or is cut',
        cells: {
          rest: () => (
            <div>
              <Button icon="download">Export the selected rows as a table for the archive</Button>
              <Button icon="download" truncate>
                Export the selected rows as a table for the archive
              </Button>
            </div>
          ),
        },
      },
      {
        label: 'IconButton',
        cells: {
          rest: () => (
            <Probe>
              {(act) => <IconButton icon="plus" label="Add" variant="ghost" onPress={act} />}
            </Probe>
          ),
          hover: () => (
            <Force state="hover">
              <IconButton icon="plus" label="Add" variant="ghost" />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <IconButton icon="plus" label="Add" variant="ghost" />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed">
              <IconButton icon="plus" label="Add" variant="ghost" />
            </Force>
          ),
          busy: () => <IconButton icon="plus" label="Add" variant="ghost" isPending />,
        },
      },
    ],
  },
  {
    id: 'icon',
    specimens: [
      {
        label: 'all icons',
        wide: true,
        cells: {
          rest: () => (
            <div className="gallery-icons">
              {ICONS.map((name) => (
                <span key={name} title={name}>
                  <Icon name={name} />
                </span>
              ))}
            </div>
          ),
        },
      },
    ],
  },
  {
    id: 'checkbox',
    specimens: [
      {
        label: 'Checkbox',
        cells: {
          rest: () => <Probe>{() => <CheckboxLive />}</Probe>,
          hover: () => (
            <Force state="hover">
              <CheckboxLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <CheckboxLive />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed">
              <CheckboxLive />
            </Force>
          ),
          selected: () => <CheckboxLive checked />,
        },
      },
      {
        label: 'mixed, and the sign before the text',
        cells: {
          rest: () => (
            <>
              <Checkbox label="All rows" checked={false} mixed onChange={noop} />
              <Checkbox
                label="Send a copy"
                description="To everyone who follows the project"
                checked
                signSide="start"
                onChange={noop}
              />
            </>
          ),
        },
      },
      {
        label: 'error: the system names it',
        cells: {
          rest: () => (
            <>
              <Checkbox
                label="I accept the terms"
                checked={false}
                invalid
                aria-describedby="terms-message"
                onChange={noop}
              />
              <p id="terms-message">The terms have to be accepted.</p>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'widget-grid',
    specimens: [
      {
        label:
          'editing: drag to move, the corner resizes, arrows and Shift+arrows; an overlap is refused',
        wide: true,
        cells: { rest: () => <WidgetDemo /> },
      },
      {
        label: 'read only: the same places, no handles',
        wide: true,
        cells: { rest: () => <WidgetDemo readOnly /> },
      },
      {
        label: 'a stepped line: a value that holds until it changes (step)',
        wide: true,
        cells: { rest: () => <WidgetStepDemo /> },
      },
      {
        label:
          'editing a screen: its proportion, dots at the cell corners, widgets dragged in from the picker',
        wide: true,
        cells: { rest: () => <ScreenEditDemo /> },
      },
      {
        label: 'screens as tiles: a scaled preview and a mark',
        wide: true,
        cells: { rest: () => <WidgetTilesDemo /> },
      },
    ],
  },
  {
    id: 'widget-data',
    specimens: [
      {
        label:
          'data views: the part the pointer or the arrows are on is inverted; the ring, bars, columns, trend, gauge, waffle, heat grid, distribution, clock, stack and scatter',
        wide: true,
        cells: { rest: () => <WidgetDataDemo /> },
      },
    ],
  },
  {
    id: 'graph-canvas',
    specimens: [
      {
        label: 'data: typed ports, fields at open inputs, a node that holds a graph',
        wide: true,
        cells: { rest: () => <GraphDemo scene="data" /> },
      },
      {
        label: 'data, orthogonal wires (the option)',
        wide: true,
        cells: { rest: () => <GraphDemo scene="data" wires="angular" /> },
      },
      {
        label: 'steps',
        wide: true,
        cells: { rest: () => <GraphDemo scene="steps" /> },
      },
      { label: 'tree', wide: true, cells: { rest: () => <GraphDemo scene="tree" /> } },
      {
        label:
          'a picture: a circle for a picture, records that name colour and points, the sensor set back, a frame with its state',
        wide: true,
        cells: { rest: () => <GraphDemo scene="picture" /> },
      },
      {
        label:
          'editing: connect by drag or by Enter and arrows, Shift draws a marquee, a wire or a frame is chosen, content in a node, undo and redo by the page',
        wide: true,
        cells: { rest: () => <GraphEditDemo /> },
      },
      {
        label: 'read only: no moving, connecting or fields',
        wide: true,
        cells: { rest: () => <GraphEditDemo readOnly /> },
      },
    ],
  },
  {
    id: 'graph-list',
    specimens: [
      {
        label: 'the same graph as rows',
        wide: true,
        cells: { rest: () => <GraphListDemo scene="data" /> },
      },
    ],
  },
  {
    id: 'player',
    specimens: [
      {
        label: 'paused, with a caption',
        wide: true,
        cells: { rest: () => <PlayerDemo caption="Wir kamen vor Sonnenaufgang am Hafen an." /> },
      },
      {
        label: 'with the media keys: Space, arrows, Home, End, N, S, Delete',
        wide: true,
        cells: { rest: () => <PlayerDemo keys /> },
      },
      {
        label: 'playing, sound off',
        wide: true,
        cells: { rest: () => <PlayerDemo playing muted /> },
      },
      {
        label: 'the controls inside the picture, shown while paused (PI1 to PI6)',
        wide: true,
        cells: {
          rest: () => (
            <PlayerDemo controls="inside" caption="Wir kamen vor Sonnenaufgang am Hafen an." />
          ),
        },
      },
    ],
  },
  {
    id: 'timeline',
    specimens: [
      {
        label:
          'picture, sound and words; the words of German being worked on, one line chosen with a finding',
        wide: true,
        cells: { rest: () => <TimelineDemo /> },
      },
      {
        label:
          'a take: two states that are on in stretches, and a curve whose points are dragged, moved with the arrows and taken away with Delete',
        wide: true,
        cells: { rest: () => <TimelineDemo take /> },
      },
      {
        label: 'a two-hour file with 10,000 lines: only the lines in view are drawn',
        wide: true,
        cells: { rest: () => <TimelineDemo many zoom={400} /> },
      },
    ],
  },
  {
    id: 'data-table',
    specimens: [
      {
        label: 'text side by side, four languages',
        wide: true,
        cells: { rest: () => <DataTableDemo scene="translate" /> },
      },
      {
        label: 'eight languages: the table scrolls sideways, the number and the first column stay',
        wide: true,
        cells: { rest: () => <DataTableDemo scene="translate" languages={8} /> },
      },
      {
        label: 'records: a state, a number, a note',
        wide: true,
        cells: { rest: () => <DataTableDemo scene="records" /> },
      },
    ],
  },
  {
    id: 'workspace-path',
    specimens: [
      {
        label: 'a path, and one line at the right that says what is shown',
        cells: {
          rest: () => (
            <WorkspacePath
              parts={['Harbour documentary', 'Episodes', 'Episode 1']}
              aside={
                <>
                  <span>12 of 14 rows</span>
                  <StateLine state="done">8 translated</StateLine>
                </>
              }
            />
          ),
        },
      },
      {
        label: 'floating over a canvas',
        cells: {
          rest: () => (
            <div style={{ position: 'relative', height: 120, background: 'var(--surface-block)' }}>
              <WorkspacePath parts={['Atlas']} float />
            </div>
          ),
        },
      },
      {
        label: 'state lines: open, done, checked; standing along an entry',
        cells: {
          rest: () => (
            <>
              <StateLine state="open">3 open</StateLine>
              <StateLine state="done">8 translated</StateLine>
              <StateLine state="checked">2 approved</StateLine>
              <div style={{ display: 'flex', height: 48, gap: 8 }}>
                <StateLine standing state="done" />
                <span>An entry that is done</span>
              </div>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'switch',
    specimens: [
      {
        label: 'Switch',
        cells: {
          rest: () => <SwitchLive />,
          hover: () => (
            <Force state="hover" target=".ui-switch">
              <SwitchLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-switch">
              <SwitchLive />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed" target=".ui-switch">
              <SwitchLive />
            </Force>
          ),
          selected: () => <SwitchLive on />,
        },
      },
      {
        label: 'working: the thumb carries it',
        cells: {
          rest: () => (
            <>
              <Switch isSelected isPending>
                Save automatically
              </Switch>
              <Switch isSelected={false} isPending signSide="start">
                Send a copy
              </Switch>
            </>
          ),
        },
      },
      {
        label: 'error: the system names it',
        cells: {
          rest: () => (
            <>
              <Switch isSelected isInvalid aria-describedby="save-message">
                Save automatically
              </Switch>
              <p id="save-message">The project is read only.</p>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'select',
    specimens: [
      {
        label: 'Select',
        cells: {
          rest: () => <SelectLive />,
          hover: () => (
            <Force state="hover">
              <SelectLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <SelectLive />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed">
              <SelectLive />
            </Force>
          ),
        },
      },
      {
        label: 'Several values, and the name in the empty box with a hint',
        cells: {
          rest: () => (
            <>
              <SeveralLive />
              <EmptySelect />
            </>
          ),
        },
      },
      {
        label: 'Error and working',
        cells: {
          invalid: () => <EmptySelect invalid />,
          pending: () => <EmptySelect pending />,
        },
      },
    ],
  },
  {
    id: 'text-field',
    specimens: [
      {
        label: 'The name moves: filled, and empty with a hint',
        cells: {
          rest: () => (
            <>
              <TextField label="Name" showLabel defaultValue="Ada Moreau" />
              <TextField label="Email" showLabel description="Used for the invoice" />
            </>
          ),
        },
      },
      {
        label: 'placeholder as label',
        cells: {
          rest: () => <TextField label="Search projects" />,
          hover: () => (
            <Force state="hover">
              <TextField label="Search projects" />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <TextField label="Search projects" />
            </Force>
          ),
        },
      },
      {
        label: 'With a shown name: focus, error and working',
        cells: {
          rest: () => (
            <TextField
              label="Project name"
              showLabel
              description="Shown in the Rail."
              defaultValue="Atlas"
            />
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <TextField label="Project name" showLabel defaultValue="Atlas" />
            </Force>
          ),
          invalid: () => (
            <>
              <TextField
                label="Project name"
                showLabel
                defaultValue="Atlas"
                isInvalid
                aria-describedby="name-message"
              />
              <p id="name-message">A project of this name exists.</p>
            </>
          ),
          pending: () => (
            <TextField label="Project name" showLabel defaultValue="Atlas" isPending />
          ),
        },
      },
      {
        label: 'Additions: an icon, a unit, the cross and the eye (LUN-11.86)',
        cells: {
          rest: () => (
            <>
              <TextField label="Search" icon="search" clearLabel="Clear" defaultValue="Atlas" />
              <TextField
                label="E-mail"
                showLabel
                icon="mail"
                defaultValue="mina.okafor@example.com"
              />
              <TextField label="Duration" showLabel unit="ms" defaultValue="300" />
              <TextField
                label="Password"
                showLabel
                type="password"
                showPasswordLabel="Show password"
                defaultValue="correct horse"
              />
            </>
          ),
        },
      },
      {
        label: 'Multi-line: two to six lines, the grip and the scrollbar',
        wide: true,
        cells: {
          rest: () => (
            <>
              <TextField label="Notes" showLabel multiline gripLabel="Height of Notes" />
              <TextField
                label="Summary"
                showLabel
                multiline
                gripLabel="Height of Summary"
                defaultValue={Array.from(
                  { length: 8 },
                  (_, index) => `${index + 1}. The rows of May, with the notes of the readers.`,
                ).join('\n')}
              />
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'search-field',
    specimens: [
      {
        label: 'Typed, and empty with its name as placeholder',
        cells: {
          rest: () => (
            <>
              <SearchLive start="atlas" />
              <SearchLive />
            </>
          ),
          hover: () => (
            <Force state="hover">
              <SearchLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <SearchLive start="atlas" />
            </Force>
          ),
        },
      },
      {
        label: 'Searching: the working line runs',
        cells: {
          pending: () => (
            <SearchField
              label="Search projects"
              clearLabel="Clear"
              defaultValue="atlas"
              isPending
            />
          ),
        },
      },
    ],
  },
  {
    id: 'color-field',
    specimens: [
      {
        label: 'A colour, and with its name shown and a transparency',
        cells: {
          rest: () => (
            <>
              <ColourLive />
              <ColourLive showLabel alpha start="#3A6FD8CC" />
            </>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <ColourLive showLabel />
            </Force>
          ),
          invalid: () => <ColourLive showLabel isInvalid />,
        },
      },
    ],
  },
  {
    id: 'slider',
    specimens: [
      {
        label: 'A value as a number, and in words',
        cells: {
          rest: () => (
            <>
              <SliderLive />
              <SliderLive valueText={(n) => (n < 34 ? 'low' : n < 67 ? 'middle' : 'high')} />
            </>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-slider-thumb">
              <SliderLive />
            </Force>
          ),
          invalid: () => <SliderLive isInvalid />,
        },
      },
      {
        label: 'In a widget: a drag on the slider sets the value, the widget stays',
        cells: { rest: () => <SliderInWidget /> },
      },
    ],
  },
  {
    id: 'number-field',
    specimens: [
      {
        label: 'A number with a unit, and empty with its name shown',
        cells: {
          rest: () => (
            <>
              <NumberLive unit="px" />
              <NumberLive start={null} label="Height" unit="px" />
            </>
          ),
          hover: () => (
            <Force state="hover">
              <NumberLive unit="px" />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <NumberLive unit="px" />
            </Force>
          ),
        },
      },
      {
        label: 'Drag the name or the unit; the arrows step by 1, Shift by 10',
        cells: { rest: () => <NumberLive unit="px" scrub /> },
      },
      {
        label: 'A unit to choose: its list grows out of the unit',
        cells: { rest: () => <UnitsLive /> },
      },
      {
        label: 'Minus and plus for touch, and the cross',
        cells: {
          rest: () => (
            <>
              <NumberLive unit="px" stepLabels={{ decrease: 'Decrease', increase: 'Increase' }} />
              <NumberLive icon="ruler-measure" clearLabel="Clear" />
            </>
          ),
        },
      },
      {
        label: 'Error and working',
        cells: {
          invalid: () => (
            <>
              <NumberLive unit="px" isInvalid aria-describedby="width-message" />
              <p id="width-message">The width is more than the window allows.</p>
            </>
          ),
          pending: () => <NumberLive unit="px" isPending />,
        },
      },
    ],
  },
  {
    id: 'alert',
    specimens: (['info', 'success', 'warning', 'danger'] as const).map((variant) => ({
      label: variant,
      cells: {
        rest: () => (
          <Probe>
            {(act) => (
              <Alert
                variant={variant}
                title={`${variant} title`}
                actionLabel="Review"
                onAction={act}
                dismissLabel="Dismiss"
                onDismiss={act}
              >
                What happened and what to do next.
              </Alert>
            )}
          </Probe>
        ),
        'focus-visible': () => (
          <Force state="focus-visible" target=".ui-alert-action">
            <Alert
              variant={variant}
              title={`${variant} title`}
              actionLabel="Review"
              onAction={noop}
            >
              What happened and what to do next.
            </Alert>
          </Force>
        ),
      },
    })),
  },
  {
    id: 'toast',
    specimens: [
      {
        label: 'Toast',
        cells: {
          rest: () => (
            <Probe>
              {(act) => (
                <Toast
                  actionLabel="Undo"
                  actionIcon="arrow-back-up"
                  onAction={act}
                  dismissLabel="Dismiss"
                  onDismiss={noop}
                >
                  Project archived
                </Toast>
              )}
            </Probe>
          ),
          'focus-visible': () => (
            <Force state="focus-visible">
              <Toast actionLabel="Try later" onAction={noop}>
                Server busy
              </Toast>
            </Force>
          ),
        },
      },
    ],
  },
  {
    id: 'empty-state',
    specimens: [
      {
        label: 'EmptyState',
        once: true,
        cells: {
          empty: () => (
            <Probe>
              {(act) => (
                <EmptyState title="No projects yet" actionLabel="Add a project" onAction={act}>
                  Add the first project to see it here.
                </EmptyState>
              )}
            </Probe>
          ),
        },
      },
    ],
  },
  {
    id: 'row-group',
    specimens: [
      {
        label: 'a form with nothing set by hand',
        cells: { rest: () => <FormMolecule side="end" /> },
      },
      {
        label: 'signs before the text: one column',
        cells: { rest: () => <FormMolecule side="start" /> },
      },
    ],
  },
  {
    id: 'radio-group',
    specimens: [
      {
        label: 'single choice',
        cells: {
          rest: () => <RadioLive value="a" />,
          hover: () => (
            <Force state="hover" target=".ui-radio:not([data-selected])">
              <RadioLive value="a" />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-radio:not([data-selected])">
              <RadioLive value="a" />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed" target=".ui-radio:not([data-selected])">
              <RadioLive value="a" />
            </Force>
          ),
          selected: () => <RadioLive value="b" />,
        },
      },
      {
        label: 'error, and the tick before the text',
        cells: {
          rest: () => (
            <>
              <RadioGroup
                label="Format"
                options={[
                  { id: 'table', label: 'As a table' },
                  { id: 'text', label: 'As a document' },
                ]}
                value=""
                invalid
                aria-describedby="format-message"
                onChange={noop}
              />
              <p id="format-message">Choose a format.</p>
              <RadioGroup
                label="Reach"
                options={[
                  { id: 'all', label: 'Everyone' },
                  { id: 'team', label: 'The team', description: 'Only its members' },
                ]}
                value="team"
                signSide="start"
                onChange={noop}
              />
            </>
          ),
        },
      },
      {
        label: 'no options',
        cells: {
          empty: () => (
            <>
              <RadioGroup label="Nothing to choose" options={[]} value="" onChange={noop} />
              <EmptyState title="No languages yet">Add a language to choose one.</EmptyState>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'page-stack',
    specimens: [
      {
        label: 'A4 pages on the page colour, the text size follows the width',
        wide: true,
        cells: { rest: () => <PageStackDemo /> },
      },
      {
        label: 'the overview: thumbnails to press',
        cells: { rest: () => <PageStackDemo overview /> },
      },
    ],
  },
  {
    id: 'segment-text',
    specimens: [
      {
        label: 'sentences chosen by a press, the word by a second press, the keys on the parts',
        cells: { rest: () => <SegmentTextDemo /> },
      },
    ],
  },
  {
    id: 'orientation-cube',
    specimens: [
      {
        label: 'the cube turns with the camera: a press on a face aligns, a drag orbits',
        cells: { rest: () => <CubeDemo /> },
      },
    ],
  },
  {
    id: 'review',
    specimens: [
      {
        label:
          'marks on the work: a comment, the current one inverted, all resolved, a finding alone, both',
        cells: { rest: () => <PinsDemo /> },
      },
      {
        label:
          'comments as a conversation: theirs left, yours right, one open with its replies, one resolved',
        cells: { rest: () => <ThreadsDemo /> },
      },
      {
        label:
          'the Inspector section: what is shown, add, filter; a group per part, a field for a new comment',
        cells: { rest: () => <CommentListDemo /> },
      },
    ],
  },
  {
    id: 'progress-ring',
    specimens: [
      {
        label: 'measured at 0, 35, 72 and 100, then without a figure (dashed)',
        cells: { rest: () => <RingDemo /> },
      },
    ],
  },
  {
    id: 'job-queue',
    specimens: [
      {
        label:
          'measured, failed where it stopped, running without a figure, done; the action is the host’s',
        cells: { rest: () => <JobQueueDemo /> },
      },
    ],
  },
  {
    id: 'person-row',
    specimens: [
      {
        label:
          'a list of people: the current one inverted, a role under the name, initials as high as a control',
        cells: { rest: () => <PersonRowDemo /> },
      },
    ],
  },
  {
    id: 'value-list',
    specimens: [
      {
        label: 'what is set, with a value each, and one field that adds the others',
        cells: { rest: () => <ValueListDemo /> },
      },
      {
        label: 'every kind in: no field to add',
        cells: { rest: () => <ValueListDemo full /> },
      },
    ],
  },
  {
    id: 'shortcut-field',
    specimens: [
      {
        label: 'the combination as a button; a refused one is named, a changed one can go back',
        cells: { rest: () => <ShortcutDemo /> },
      },
      {
        label: 'changed: the default can be restored',
        cells: { rest: () => <ShortcutDemo start="K" /> },
      },
      {
        label: 'refused: the command that holds the combination is named, the value stays',
        cells: { rest: () => <ShortcutDemo refused /> },
      },
    ],
  },
  {
    id: 'segmented-control',
    specimens: [
      {
        label: 'words',
        cells: {
          rest: () => <SegmentsLive words />,
          hover: () => (
            <Force state="hover" target=".ui-segment:not([data-selected])">
              <SegmentsLive words />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-segment:not([data-selected])">
              <SegmentsLive words />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed" target=".ui-segment:not([data-selected])">
              <SegmentsLive words />
            </Force>
          ),
          selected: () => <SegmentsLive words value="phone" />,
        },
      },
      {
        label: 'icons with words, icons alone, floating, filling its row',
        cells: {
          rest: () => (
            <>
              <SegmentsLive />
              <SegmentsLive iconOnly />
              <SegmentsLive variant="floating" />
              <SegmentsLive words fill />
            </>
          ),
        },
      },
      {
        label: 'too little room for the words: the icons stand alone',
        cells: {
          rest: () => (
            <div className="gallery-narrow">
              <SegmentsLive />
            </div>
          ),
        },
      },
      {
        label: 'no options',
        cells: {
          empty: () => (
            <>
              <SegmentedControl label="Nothing to choose" options={[]} value="" onChange={noop} />
              <EmptyState title="No viewports yet">Add one to choose it.</EmptyState>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'action-list',
    specimens: [
      {
        label: 'rows that act',
        cells: {
          rest: () => <ActionsLive />,
          hover: () => (
            <Force state="hover" target=".ui-action">
              <ActionsLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-action">
              <ActionsLive />
            </Force>
          ),
          pressed: () => (
            <Force state="pressed" target=".ui-action">
              <ActionsLive />
            </Force>
          ),
          'with description': () => <ActionsLive withDescription />,
        },
      },
      {
        label: 'no actions',
        cells: {
          empty: () => (
            <>
              <ActionList label="Nothing to do" actions={[]} onAction={noop} />
              <EmptyState title="No actions yet">Nothing can be started here.</EmptyState>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'tabs',
    specimens: [
      {
        label: 'Tabs',
        cells: {
          rest: () => <TabsLive />,
          hover: () => (
            <Force state="hover" target=".ui-tab:not([data-selected])">
              <TabsLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-tab:not([data-selected])">
              <TabsLive />
            </Force>
          ),
          selected: () => (
            <Tabs label="Views" value="two" onChange={noop} options={TAB_OPTIONS}>
              {panels}
            </Tabs>
          ),
        },
      },
      {
        label: 'Closable, with unsaved changes',
        cells: {
          rest: () => <ClosableTabsLive />,
          hover: () => (
            <Force state="hover" target=".ui-tab:not([data-selected])">
              <ClosableTabsLive />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-tab:not([data-selected])">
              <ClosableTabsLive />
            </Force>
          ),
        },
      },
    ],
  },
  {
    id: 'stepper',
    specimens: (['horizontal', 'vertical'] as const).map((orientation) => ({
      label: orientation,
      wide: orientation === 'horizontal',
      cells: {
        // Mid flow shows every step state: done (a button), current, upcoming.
        rest: () => <StepperLive start="check" orientation={orientation} />,
        first: () => <StepperLive start="select" orientation={orientation} />,
        last: () => <StepperLive start="export" orientation={orientation} />,
      },
    })),
  },
  {
    id: 'state-line',
    specimens: [
      ...(['open', 'done', 'checked'] as const).map((state) => ({
        label: state,
        cells: {
          rest: () => (
            <p className="gallery-line">
              <StateLine state={state}>{state}</StateLine>
            </p>
          ),
        },
      })),
      {
        label: 'Standing along an entry',
        cells: {
          rest: () => (
            <div className="gallery-entry">
              <StateLine state="done" standing />
              <span>An entry that is done</span>
            </div>
          ),
        },
      },
    ],
  },
  {
    id: 'file-upload',
    specimens: [
      {
        label: 'A recessed surface that is one button; the chosen files under it',
        cells: { rest: () => <UploadDemo /> },
      },
    ],
  },
  {
    id: 'toast-region',
    specimens: [
      {
        label: 'The notices of a shell: momentary, undo for 6 s, a note that stays',
        cells: { rest: () => <NoticeDemo /> },
      },
    ],
  },
  {
    id: 'pick-list',
    specimens: [
      {
        label: 'A list and its detail: the chosen row is inverted, the detail follows it',
        cells: { rest: () => <PickDemo /> },
      },
    ],
  },
  {
    id: 'disclosure',
    specimens: [
      {
        label: 'Closed: a line with the arrow before its name',
        cells: {
          rest: () => (
            <Disclosure title="Diagnostics">
              <StatusList>
                <StatusRow label="Driver" value="2.4.1" />
                <StatusRow label="Last sync" value="09:12" />
              </StatusList>
            </Disclosure>
          ),
        },
      },
      {
        label: 'Open: what it holds stands on the name’s text edge',
        cells: {
          rest: () => (
            <Disclosure title="Diagnostics" defaultExpanded>
              <StatusList>
                <StatusRow label="Driver" value="2.4.1" />
                <StatusRow label="Last sync" value="09:12" />
              </StatusList>
            </Disclosure>
          ),
        },
      },
    ],
  },
  {
    id: 'keys',
    specimens: [
      {
        label: 'In a list of facts: the combination stays whole, where the row is narrow too',
        cells: {
          rest: () => (
            <div style={{ width: 220 }}>
              <StatusList>
                <StatusRow label="Save" value={<Keys keys={['⌘', 'S']} label="Command S" />} />
                <StatusRow label="Save as" value={<Keys keys={['⌘', '⇧', 'S']} />} />
                <StatusRow
                  label="Show all panels"
                  value={<Keys keys={['Ctrl', 'Alt', 'Shift', 'P']} />}
                />
              </StatusList>
            </div>
          ),
        },
      },
      {
        label: 'In a button, at its end, on each ground',
        cells: {
          rest: () => (
            <div className="ui-actions">
              <Button keys={['⌥', 'R']}>Run</Button>
              <Button variant="primary" keys={['⌘', '↵']}>
                Start
              </Button>
              <Button variant="solid" keys={['⌘', 'S']}>
                Save
              </Button>
              <Button variant="text" keys={['Esc']}>
                Cancel
              </Button>
            </div>
          ),
        },
      },
    ],
  },
  {
    id: 'category-dot',
    specimens: (['media', 'work', 'workshop', 'field', 'system'] as const).map((category) => ({
      label: category,
      cells: {
        rest: () => (
          <p className="gallery-line">
            <CategoryDot category={category} /> {category}
          </p>
        ),
      },
    })),
  },
  {
    id: 'code-field',
    specimens: [
      {
        label:
          'Calm at rest; keywords, strings and numbers take the syntax colours while it has the focus',
        cells: { rest: () => <CodeDemo /> },
      },
    ],
  },
  {
    id: 'field-row',
    specimens: [
      {
        label: 'Two numbers that belong together, as wide as each other',
        cells: {
          rest: () => (
            <div style={{ width: 320 }}>
              <FieldRow label="Aspect ratio">
                <NumberLive label="Width" start={16} />
                <NumberLive label="Height" start={9} />
              </FieldRow>
            </div>
          ),
        },
      },
    ],
  },
  {
    id: 'status-table',
    specimens: (['none', 'head', 'all'] as const).map((grey) => ({
      label: grey === 'none' ? 'on nothing' : `on grey: ${grey}`,
      cells: {
        rest: () => (
          <div style={{ width: 320 }}>
            <StatusTable
              label={`Berths, grey ${grey}`}
              grey={grey}
              columns={[
                { id: 'berth', label: 'Berth' },
                { id: 'length', label: 'Length (m)', align: 'end' },
                { id: 'state', label: 'State' },
              ]}
              rows={[
                { id: 'a', cells: { berth: 'North 1', length: '180', state: 'Free' } },
                { id: 'b', cells: { berth: 'North 2', length: '95', state: 'Taken' } },
                { id: 'c', cells: { berth: 'Quay', length: '1 240', state: 'Closed' } },
              ]}
            />
          </div>
        ),
      },
    })),
  },
  {
    id: 'status-list',
    specimens: [
      {
        label: 'StatusList',
        cells: {
          rest: () => (
            <StatusList>
              <StatusRow label="Name" value="Atlas" />
              <StatusRow label="Owner" value="Studio" />
              <StatusRow label="Updated" value="12 Nov" />
            </StatusList>
          ),
        },
      },
      {
        label: 'groups, names on grey, values in one column (LUN-11.84)',
        cells: {
          rest: () => (
            <StatusList grey="names" values="column">
              <StatusGroup title="File">
                <StatusRow label="Created" value="12 November 2026" />
                <StatusRow label="Changed by" value="Not set" />
              </StatusGroup>
              <StatusGroup title="Export">
                <StatusRow label="Format" value="CSV" />
                <StatusRow label="Folder" value="Projects / Atlas / May exports" />
              </StatusGroup>
            </StatusList>
          ),
        },
      },
      {
        label: 'all on grey',
        cells: {
          rest: () => (
            <StatusList grey="all">
              <StatusRow label="Name" value="Atlas" />
              <StatusRow label="Owner" value="Studio" />
              <StatusRow label="Updated" value="12 Nov" />
            </StatusList>
          ),
        },
      },
      {
        label: 'stacked',
        cells: {
          rest: () => (
            <StatusList layout="stacked">
              <StatusGroup title="File">
                <StatusRow label="Created" value="12 November 2026" />
                <StatusRow label="Rows" value="1 240" />
              </StatusGroup>
              <StatusGroup title="Export">
                <StatusRow label="Format" value="CSV" />
              </StatusGroup>
            </StatusList>
          ),
        },
      },
      {
        label: 'columns (the Inspector, LUN-12.13)',
        cells: {
          rest: () => (
            <StatusList layout="columns">
              <StatusRow label="Name" value="Atlas" />
              <StatusRow label="Owner" value="Studio" />
              <StatusRow label="Updated" value="12 Nov" />
              <StatusRow label="Floors" value="14" />
            </StatusList>
          ),
        },
      },
      {
        // T2: Cyrillic is in DINish; Japanese is not and shows the operating system's own face.
        label: 'other scripts',
        cells: {
          rest: () => (
            <StatusList>
              <StatusRow label="Name" value="Атлас, проект студии" />
              <StatusRow label="名前" value="アトラス、スタジオのプロジェクト" />
            </StatusList>
          ),
        },
      },
      {
        label: 'no rows',
        cells: {
          empty: () => (
            <>
              <StatusList>{[]}</StatusList>
              <EmptyState title="No facts yet" level={2}>
                Facts appear once the project has been read.
              </EmptyState>
            </>
          ),
        },
      },
    ],
  },
  {
    id: 'feedback',
    specimens: [
      {
        label: 'SectionHeading',
        cells: { rest: () => <SectionHeading level={2}>Display</SectionHeading> },
      },
    ],
  },
  {
    id: 'overlays',
    specimens: [
      {
        label: 'Dialog',
        cells: {
          rest: () => (
            <Probe>
              {(act) => (
                <DialogTrigger>
                  <Button>Delete project</Button>
                  <Dialog
                    title="Delete project"
                    cancelLabel="Cancel"
                    action={(close) => (
                      <Button
                        variant="primary"
                        onPress={() => {
                          act();
                          close();
                        }}
                      >
                        Delete
                      </Button>
                    )}
                  >
                    The project and its files are removed.
                  </Dialog>
                </DialogTrigger>
              )}
            </Probe>
          ),
          'open-dialog': () => (
            <DialogTrigger defaultOpen>
              <Button>Delete project</Button>
              <Dialog
                title="Delete project"
                cancelLabel="Cancel"
                action={(close) => (
                  <Button variant="primary" onPress={close}>
                    Delete
                  </Button>
                )}
              >
                The project and its files are removed.
              </Dialog>
            </DialogTrigger>
          ),
        },
      },
      {
        label: 'Menu',
        cells: {
          rest: () => (
            <Probe>
              {(act) => (
                <MenuTrigger>
                  <Button>Actions</Button>
                  <Popover>
                    <Menu aria-label="Actions" onAction={act}>
                      <MenuItem id="rename">Rename</MenuItem>
                      <MenuItem id="copy">Duplicate</MenuItem>
                      <MenuItem id="del">Delete</MenuItem>
                    </Menu>
                  </Popover>
                </MenuTrigger>
              )}
            </Probe>
          ),
          'open-menu': () => (
            <MenuTrigger defaultOpen>
              <Button>Actions</Button>
              <Popover>
                <Menu aria-label="Actions">
                  <MenuItem id="rename">Rename</MenuItem>
                  <MenuItem id="copy">Duplicate</MenuItem>
                  <MenuItem id="del">Delete</MenuItem>
                </Menu>
              </Popover>
            </MenuTrigger>
          ),
        },
      },
    ],
  },
  {
    id: 'pending',
    specimens: [
      {
        label: 'Pending',
        cells: { busy: () => <Pending active label="Reading the plugins …" /> },
      },
    ],
  },
  {
    id: 'splitter',
    specimens: [
      {
        label: 'between columns',
        cells: {
          rest: () => <SplitterLive orientation="vertical" />,
          hover: () => (
            <Force state="hover" target=".ui-splitter">
              <SplitterLive orientation="vertical" />
            </Force>
          ),
          'focus-visible': () => (
            <Force state="focus-visible" target=".ui-splitter">
              <SplitterLive orientation="vertical" />
            </Force>
          ),
        },
      },
      {
        label: 'between rows',
        cells: { rest: () => <SplitterLive orientation="horizontal" /> },
      },
    ],
  },
  {
    id: 'workspace-split',
    specimens: [
      {
        label: 'row',
        wide: true,
        cells: {
          rest: () => (
            <WorkspaceSplit
              kind="gallery-workspace-row"
              label="Resize the side"
              first={body(6)}
              second={body(2)}
            />
          ),
        },
      },
      {
        label: 'column',
        wide: true,
        cells: {
          rest: () => (
            <WorkspaceSplit
              kind="gallery-workspace-column"
              label="Resize the lower pane"
              orientation="column"
              first={body(6)}
              second={body(2)}
            />
          ),
        },
      },
      {
        label: 'one pane',
        wide: true,
        cells: {
          empty: () => (
            <WorkspaceSplit kind="gallery-workspace-single" label="Resize" first={body(3)} />
          ),
        },
      },
    ],
  },
  {
    id: 'stage-frame',
    specimens: templateSpecimens('StageFrame', (empty) => (
      <StageFrame title="Projects" secondary="Eleven projects, two need review">
        {stageSample(empty, () => body())}
      </StageFrame>
    )),
  },
  {
    id: 'stage-single',
    specimens: templateSpecimens('StageSingle', (empty) => (
      <StageFrame title="New project">
        <StageSingle>
          {stageSample(empty, () => (
            <TextField label="Project name" showLabel />
          ))}
        </StageSingle>
      </StageFrame>
    )),
  },
  {
    id: 'stage-split',
    specimens: (['2:1', '1:1', '1:2'] as const).map((ratio) => ({
      label: `ratio ${ratio}`,
      wide: true,
      cells: {
        rest: () => (
          <StageFrame title="Review">
            <StageSplit
              kind={`gallery-split-${ratio}`}
              ratio={ratio}
              sideLabel="Details"
              main={body(8)}
              side={
                <StatusList>
                  <StatusRow label="State" value="Open" />
                </StatusList>
              }
            />
          </StageFrame>
        ),
        // The empty state holds the primary action, so only one ratio shows it.
        ...(ratio === '2:1'
          ? {
              empty: () => (
                <StageFrame title="Review">
                  <StageSplit
                    kind={`gallery-split-empty-${ratio}`}
                    ratio={ratio}
                    sideLabel="Details"
                    main={stageSample(true, () => null)}
                    side={
                      <StatusList>
                        <StatusRow label="State" value="None" />
                      </StatusList>
                    }
                  />
                </StageFrame>
              ),
            }
          : {}),
      },
    })),
  },
  {
    id: 'stage-preview',
    specimens: templateSpecimens('StagePreview', (empty) => (
      <StageFrame title="Appearance">
        <StagePreview
          kind={`gallery-preview-${empty ? 'empty' : 'rest'}`}
          previewLabel="Preview"
          preview={stageSample(empty, () => body(2))}
          options={<TextField label="Title" showLabel />}
        />
      </StageFrame>
    )),
  },
  {
    id: 'stage-sections',
    specimens: templateSpecimens('StageSections', (empty) => (
      <StageFrame title="Settings">
        <StageSections>
          <StageSection title="Display" help="How the app looks.">
            {stageSample(empty, () => (
              <Switch defaultSelected>Compact</Switch>
            ))}
          </StageSection>
          <StageSection title="Language">
            <StatusList>
              <StatusRow label="Interface" value="English" />
            </StatusList>
          </StageSection>
        </StageSections>
      </StageFrame>
    )),
  },
  {
    id: 'stage-tiles',
    specimens: templateSpecimens('StageTiles', (empty) => (
      <StageFrame title="Overview">
        <StageTiles>
          <StageTile title="Projects">
            {stageSample(empty, () => (
              <StatusList>
                <StatusRow label="Open" value="11" />
              </StatusList>
            ))}
          </StageTile>
          <StageTile
            title="Reviews"
            onPress={noop}
            tools={<IconButton icon="pencil" label="Edit" variant="text" />}
            action={<Button variant="text">Share</Button>}
          >
            <StatusList>
              <StatusRow label="Waiting" value="2" />
            </StatusList>
          </StageTile>
          <StageTile title="Activity" span="all">
            <p>{lines(2).join('. ')}.</p>
          </StageTile>
        </StageTiles>
      </StageFrame>
    )),
  },
  {
    id: 'stage-detail',
    specimens: templateSpecimens('StageDetail', (empty) => (
      <StageFrame title="Speakers">
        <StageDetail
          kind="gallery-detail"
          listLabel="Speakers"
          list={['Ada Moreau', 'Jonas Weber', 'Mina Okafor'].map((who, index) => (
            <Button key={who} variant={index === 0 ? 'solid' : 'text'}>
              {who}
            </Button>
          ))}
        >
          {stageSample(empty, () => (
            <>
              <StatusList layout="columns">
                <StatusRow label="Language" value="French" />
                <StatusRow label="Spoken" value="148 lines" />
              </StatusList>
              <TextField label="Shown as" labelPlacement="inside" defaultValue="Ada Moreau" />
            </>
          ))}
        </StageDetail>
      </StageFrame>
    )),
  },
  {
    id: 'stage-table',
    specimens: templateSpecimens('StageTable', (empty) => (
      <StageFrame title="Projects">
        <StageTable
          label="Projects"
          shown={empty ? 'None of 5 projects: nothing chosen' : 'All 5 projects'}
          onOpen={noop}
          columns={[
            { id: 'name', label: 'Project' },
            { id: 'state', label: 'State' },
            { id: 'lines', label: 'Lines', align: 'end' },
          ]}
          rows={
            empty
              ? []
              : [
                  { id: 'a', cells: ['Harbour documentary', 'In review', '148'] },
                  { id: 'b', cells: ['Tower interview', 'Draft', '96'] },
                  { id: 'c', cells: ['Atlas trailer', 'Exported', '212'] },
                ]
          }
          empty={<EmptyState title="Nothing shown">Choose what to show in the Peek.</EmptyState>}
        />
      </StageFrame>
    )),
  },
  {
    id: 'stage-steps',
    specimens: templateSpecimens('StageSteps', (empty) => (
      <StageFrame title="New project">
        <StageSteps
          label="Steps"
          current={empty ? 'name' : 'media'}
          steps={[
            { id: 'name', label: 'Name' },
            { id: 'media', label: 'Media' },
            { id: 'languages', label: 'Languages' },
          ]}
        >
          <h2 className="ui-heading">
            {empty ? 'What is the project called?' : 'Which video is it about?'}
          </h2>
          <TextField label="Name" labelPlacement="inside" defaultValue="Harbour" />
        </StageSteps>
      </StageFrame>
    )),
  },
  {
    id: 'stage-overview',
    specimens: templateSpecimens('StageOverview', (empty) => (
      <StageFrame title="Overview">
        <StageOverview
          figures={
            <StatusList layout="columns">
              <StatusRow label="Projects" value="12" />
              <StatusRow label="In review" value="3" />
            </StatusList>
          }
        >
          <StageGroup title="Needs you">
            {stageSample(empty, () => (
              <ActionList
                label="Needs you"
                onAction={noop}
                actions={[
                  {
                    id: 'a',
                    label: 'Harbour documentary',
                    description: 'In review',
                    icon: 'arrow-right',
                  },
                  { id: 'b', label: 'Tower interview', description: 'Draft', icon: 'arrow-right' },
                ]}
              />
            ))}
          </StageGroup>
          <StageGroup title="Last opened">
            <ActionList
              label="Last opened"
              onAction={noop}
              actions={[
                { id: 'c', label: 'Atlas trailer', description: '9 Nov 2026', icon: 'arrow-right' },
              ]}
            />
          </StageGroup>
        </StageOverview>
      </StageFrame>
    )),
  },
  {
    id: 'stage-board',
    specimens: templateSpecimens('StageBoard', (empty) => (
      <StageFrame title="Review">
        <StageBoard>
          <StageBoardColumn title="Draft">
            {stageSample(empty, () => (
              <StageTile>
                <span>Tower interview</span>
                <span>English</span>
              </StageTile>
            ))}
          </StageBoardColumn>
          <StageBoardColumn title="In review" count={1}>
            <StageTile>
              <span>Harbour documentary</span>
            </StageTile>
          </StageBoardColumn>
          <StageBoardColumn title="Exported">{null}</StageBoardColumn>
        </StageBoard>
      </StageFrame>
    )),
  },
  {
    id: 'stage-focus',
    specimens: templateSpecimens('StageFocus', (empty) => (
      <StageFrame title="Projects">
        <StageFocus>
          <EmptyState
            title={empty ? 'Nothing to do' : 'No project yet'}
            actionLabel={empty ? undefined : 'New project'}
            onAction={noop}
          >
            A project holds one video, its subtitles and their translations.
          </EmptyState>
        </StageFocus>
      </StageFrame>
    )),
  },
  {
    id: 'stage-canvas',
    specimens: templateSpecimens('StageCanvas', (empty) => (
      <StageFrame title="Preview">
        <StageCanvas label="Preview" foot={empty ? undefined : 'Frame 1 of 240'}>
          <p>{empty ? 'No video yet' : 'Wir kamen vor Sonnenaufgang am Hafen an.'}</p>
        </StageCanvas>
      </StageFrame>
    )),
  },
  ...SHELL_SPECIMENS,
  ...ASK_SPECIMENS,
];

export type PageDef = PageMeta & { specimens: Specimen[] };
export const PAGES: PageDef[] = MANIFEST.map((meta) => ({
  ...meta,
  specimens: SPECIMENS.find((entry) => entry.id === meta.id)!.specimens,
}));

const ORDER = ['rest', 'hover', 'focus-visible', 'pressed', 'selected', 'invalid', 'busy', 'empty'];
export function statesOf(page: PageDef): string[] {
  const found = new Set(page.specimens.flatMap((s) => Object.keys(s.cells)));
  return [...ORDER.filter((s) => found.has(s)), ...[...found].filter((s) => !ORDER.includes(s))];
}

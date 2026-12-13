import type { IconName } from '../../packages/ui/src';

/**
 * the graphs the lab draws. One model for every product: a node has a look, a name, a kind in words and, when it
 * needs them, ports. A product that needs less leaves parts out: no ports gives the item of a project tree, flow ports alone
 * give a course or a study, typed ports give a data graph.
 */
export type PortType = 'number' | 'bool' | 'text' | 'event' | 'record' | 'flow' | 'image';
export type Port = {
  id: string;
  label: string;
  type: PortType;
  typeLabel?: string;
  unit?: string;
  /** The one short value a port may show (an output), or the typed value of an input that has no wire. */
  value?: string;
  /** An input that is written at the node while no wire arrives. */
  field?: boolean;
  /** How many values travel: one, a list, or a tree of lists. */
  access?: 'list' | 'tree';
};
/** LUN-11.43, widened: where values come from is recessed, what works on them is flat, what acts on the world is raised. */
export type Look = 'source' | 'process' | 'sink';
export type GraphNode = {
  id: string;
  x: number;
  y: number;
  w?: number;
  /** `node` has rows of ports, `compact` is one line, `item` is a thing without ports, `slot` adds, `note` is text. */
  variant?: 'node' | 'compact' | 'item' | 'slot' | 'note';
  look: Look;
  name: string;
  kind: string;
  icon: IconName;
  about?: string;
  status?: string;
  /** A fault the system reports, in words. */
  fault?: string;
  /** The one value of a node that shows or holds a value. */
  value?: string;
  /** A node that holds a graph: how many nodes are inside. */
  holds?: number;
  /** What the things inside are called; nodes when not said. */
  holdsWord?: string;
  /** Set back: drawn as below 55 % zoom at every zoom (LUN-11.106). */
  back?: boolean;
  /** Two shares between 0 and 1: done, and checked over it (LUN-12.22). */
  progress?: readonly [number, number];
  ins?: readonly Port[];
  outs?: readonly Port[];
};
export type GraphEdge = {
  from: readonly [string, string];
  to: readonly [string, string];
  /** Where the wire turns, when the middle would lie on another wire. */
  mid?: number;
  kind?: 'reference';
  /** Relays a person has set: points the wire is led through. */
  via?: readonly { x: number; y: number }[];
};
export type GraphFrame = {
  label: string;
  status?: string;
  x: number;
  y: number;
  w: number;
  h: number;
};
export type Scene = {
  title: string;
  use: string;
  commit?: string;
  selected?: string;
  nodes: readonly GraphNode[];
  edges: readonly GraphEdge[];
  frames?: readonly GraphFrame[];
};

const num = (id: string, label: string, more: Partial<Port> = {}): Port => ({
  id,
  label,
  type: 'number',
  ...more,
});
const flow = (id: string, label = ''): Port => ({ id, label, type: 'flow' });

const data: Scene = {
  title: 'Breathing',
  use: 'Data graph: typed ports, values at open inputs, a node that holds a graph, outputs that act',
  commit: 'Activate',
  selected: 'rhythm',
  frames: [{ label: 'Pace', x: 260, y: -40, w: 520, h: 200 }],
  nodes: [
    {
      id: 'note',
      x: 0,
      y: 20,
      variant: 'note',
      look: 'process',
      name: 'The belt sits below the ribs. Wait for ten breaths before the valve opens.',
      kind: 'Note',
      icon: 'info-circle',
    },
    {
      id: 'belt',
      x: 0,
      y: 100,
      look: 'source',
      name: 'Chest belt',
      kind: 'Sensor',
      icon: 'activity',
      status: 'Live',
      about: 'Measures how the chest widens.',
      outs: [
        num('rate', 'Rate', { unit: '/min', value: '14' }),
        { id: 'breath', label: 'Breath', type: 'event' },
        num('samples', 'Samples', { access: 'list' }),
      ],
    },
    {
      id: 'clamp',
      x: 280,
      y: 0,
      look: 'process',
      name: 'Keep within limits',
      kind: 'Numbers',
      icon: 'arrows-sort',
      about: 'Limits a value to a range.',
      ins: [
        num('value', 'Value'),
        num('min', 'Minimum', { field: true, value: '6' }),
        num('max', 'Maximum', { field: true, value: '20' }),
      ],
      outs: [num('result', 'Result')],
    },
    {
      id: 'compare',
      x: 280,
      y: 200,
      look: 'process',
      name: 'Compare numbers',
      kind: 'Logic',
      icon: 'topology-star-3',
      about: 'Says whether A is above B.',
      ins: [num('a', 'A'), num('b', 'B', { field: true, value: '18' })],
      outs: [{ id: 'above', label: 'Above', type: 'bool', value: 'no' }],
    },
    {
      id: 'total',
      x: 280,
      y: 350,
      look: 'process',
      name: 'Running total',
      kind: 'Numbers',
      icon: 'plus',
      about: 'Counts what arrives.',
      ins: [{ id: 'event', label: 'Breath', type: 'event' }],
      outs: [num('count', 'Count')],
    },
    {
      id: 'stats',
      x: 280,
      y: 470,
      look: 'process',
      name: 'Summarize a list',
      kind: 'Lists',
      icon: 'list',
      about: 'One number for a whole list.',
      ins: [num('list', 'Samples', { access: 'list' })],
      outs: [num('mean', 'Mean')],
    },
    {
      id: 'rhythm',
      x: 560,
      y: 0,
      look: 'process',
      name: 'Rhythm',
      kind: 'Molecule',
      icon: 'puzzle',
      holds: 6,
      holdsWord: 'nodes',
      about: 'Turns a breathing rate into the opening of a valve.',
      ins: [
        num('rate', 'Rate', { unit: '/min' }),
        num('pace', 'Pace', { field: true, value: '0.8' }),
      ],
      outs: [
        num('open', 'Open', { unit: '%', value: '62' }),
        { id: 'phase', label: 'Phase', type: 'text', value: 'inhale' },
      ],
    },
    {
      id: 'change',
      x: 560,
      y: 200,
      look: 'process',
      name: 'Detect a change',
      kind: 'Events',
      icon: 'refresh',
      about: 'Tells when a condition turns.',
      ins: [{ id: 'condition', label: 'Condition', type: 'bool' }],
      outs: [{ id: 'changed', label: 'Changed', type: 'event' }],
    },
    {
      id: 'session',
      x: 560,
      y: 300,
      variant: 'compact',
      look: 'source',
      name: 'Session',
      kind: 'Studies',
      icon: 'device-floppy',
      outs: [{ id: 'record', label: 'Session', type: 'record' }],
    },
    {
      id: 'show',
      x: 560,
      y: 350,
      look: 'sink',
      name: 'Show a number',
      kind: 'Display',
      icon: 'eye',
      value: '212',
      about: 'Shows one value while the project runs.',
      ins: [num('value', 'Value')],
    },
    {
      id: 'script',
      x: 560,
      y: 470,
      look: 'process',
      name: 'Python calculation',
      kind: 'Advanced',
      icon: 'app-window',
      fault: 'Package missing',
      about: 'A calculation written by hand.',
      ins: [num('x', 'x')],
      outs: [num('y', 'y')],
    },
    {
      id: 'valve',
      x: 840,
      y: 0,
      look: 'sink',
      name: 'Valve 1',
      kind: 'Output',
      icon: 'upload',
      status: 'Running',
      about: 'Opens the first valve of the pneumatic host.',
      ins: [
        num('open', 'Open', { unit: '%' }),
        { id: 'enable', label: 'Enabled', type: 'bool', field: true, value: 'yes' },
      ],
    },
    {
      id: 'screen',
      x: 840,
      y: 150,
      look: 'sink',
      name: 'Live view',
      kind: 'Display',
      icon: 'app-window',
      about: 'Collects what the screens of this project show.',
      ins: [
        { id: 'phase', label: 'Phase', type: 'text' },
        { id: 'alert', label: 'Alert', type: 'event' },
        { id: 'record', label: 'Session', type: 'record' },
      ],
    },
    {
      id: 'marker',
      x: 840,
      y: 350,
      look: 'sink',
      name: 'Study marker',
      kind: 'Studies',
      icon: 'link',
      about: 'Writes a marker into the running study.',
      ins: [{ id: 'marker', label: 'Marker', type: 'event' }],
    },
    {
      id: 'valve2',
      x: 840,
      y: 470,
      look: 'sink',
      name: 'Valve 2',
      kind: 'Output',
      icon: 'upload',
      fault: 'Offline since 20:12',
      about: 'Opens the second valve of the pneumatic host.',
      ins: [num('open', 'Open', { unit: '%' })],
    },
  ],
  edges: [
    { from: ['belt', 'rate'], to: ['clamp', 'value'], mid: 250 },
    { from: ['belt', 'rate'], to: ['compare', 'a'], mid: 250 },
    { from: ['belt', 'breath'], to: ['total', 'event'], mid: 230 },
    { from: ['belt', 'samples'], to: ['stats', 'list'], via: [{ x: 220, y: 530 }] },
    { from: ['session', 'record'], to: ['screen', 'record'] },
    { from: ['clamp', 'result'], to: ['rhythm', 'rate'] },
    { from: ['compare', 'above'], to: ['change', 'condition'] },
    { from: ['total', 'count'], to: ['show', 'value'] },
    { from: ['stats', 'mean'], to: ['script', 'x'] },
    { from: ['rhythm', 'open'], to: ['valve', 'open'] },
    { from: ['rhythm', 'phase'], to: ['screen', 'phase'], mid: 800 },
    { from: ['change', 'changed'], to: ['screen', 'alert'], mid: 810 },
    { from: ['change', 'changed'], to: ['marker', 'marker'], mid: 820 },
    { from: ['script', 'y'], to: ['valve2', 'open'] },
  ],
};

const page = (id: string, x: number, y: number, name: string, kind = 'Page'): GraphNode => ({
  id,
  x,
  y,
  look: 'process',
  name,
  kind,
  icon: 'file',
  ins: [flow('in')],
  outs: [flow('next', 'Next')],
});

const steps: Scene = {
  title: 'Relaxation study',
  use: 'Flow graph: what comes next, named exits, paths that join, one value from a device',
  selected: 'wait',
  nodes: [
    {
      id: 'start',
      x: 0,
      y: 60,
      w: 120,
      variant: 'compact',
      look: 'source',
      name: 'Start',
      kind: 'Start',
      icon: 'player-play',
      outs: [flow('next')],
    },
    {
      id: 'consent',
      x: 200,
      y: 20,
      look: 'process',
      name: 'Consent',
      kind: 'Card',
      icon: 'check',
      about: 'Asks whether the data may be used.',
      ins: [flow('in')],
      outs: [flow('yes', 'Yes'), flow('no', 'No')],
    },
    { ...page('intro', 480, 20, 'Welcome', 'Card'), progress: [1, 1] },
    {
      id: 'random',
      x: 760,
      y: 20,
      look: 'process',
      name: 'Random group',
      kind: 'Logic',
      icon: 'refresh',
      about: 'Sends each person one of two ways, decided once.',
      ins: [flow('in')],
      outs: [flow('a', 'Group A'), flow('b', 'Group B')],
    },
    { ...page('calm', 1040, -40, 'Calm video', 'Card'), icon: 'video', progress: [1, 0.4] },
    { ...page('task', 1040, 80, 'Counting task', 'Card'), progress: [0.3, 0] },
    {
      id: 'band',
      x: 1040,
      y: 220,
      look: 'source',
      name: 'Headband',
      kind: 'Device',
      icon: 'activity',
      status: 'Live',
      about: 'Gives how relaxed the person is, between 0 and 1.',
      outs: [num('relaxation', 'Relaxation', { value: '0.71' })],
    },
    {
      id: 'wait',
      x: 1320,
      y: 20,
      look: 'process',
      name: 'Wait until relaxed',
      kind: 'Logic',
      icon: 'clock',
      about: 'Goes on when the value stays above the limit, or after the time is over.',
      ins: [
        flow('in'),
        num('value', 'Value'),
        num('limit', 'Limit', { field: true, value: '0.6' }),
      ],
      outs: [flow('done', 'Done'), flow('late', 'Too late')],
    },
    { ...page('rating', 1600, 20, 'Rating', 'Card'), icon: 'list' },
    {
      id: 'end',
      x: 1880,
      y: 60,
      w: 120,
      variant: 'compact',
      look: 'sink',
      name: 'End',
      kind: 'End',
      icon: 'check',
      ins: [flow('in')],
    },
    {
      id: 'late',
      x: 1600,
      y: 140,
      w: 200,
      variant: 'compact',
      look: 'sink',
      name: 'End, no rating',
      kind: 'End',
      icon: 'x',
      ins: [flow('in')],
    },
    {
      id: 'discard',
      x: 480,
      y: 160,
      w: 200,
      variant: 'compact',
      look: 'sink',
      name: 'End, discard',
      kind: 'End',
      icon: 'trash',
      ins: [flow('in')],
    },
  ],
  edges: [
    { from: ['start', 'next'], to: ['consent', 'in'] },
    { from: ['consent', 'yes'], to: ['intro', 'in'] },
    { from: ['consent', 'no'], to: ['discard', 'in'], mid: 440 },
    { from: ['intro', 'next'], to: ['random', 'in'] },
    { from: ['random', 'a'], to: ['calm', 'in'], mid: 1000 },
    { from: ['random', 'b'], to: ['task', 'in'], mid: 1010 },
    { from: ['calm', 'next'], to: ['wait', 'in'], mid: 1280 },
    { from: ['task', 'next'], to: ['wait', 'in'], mid: 1280 },
    { from: ['band', 'relaxation'], to: ['wait', 'value'], mid: 1290 },
    { from: ['wait', 'done'], to: ['rating', 'in'] },
    { from: ['wait', 'late'], to: ['late', 'in'], mid: 1560 },
    { from: ['rating', 'next'], to: ['end', 'in'] },
  ],
};

const item = (
  id: string,
  x: number,
  y: number,
  name: string,
  kind: string,
  icon: IconName,
  more: Partial<GraphNode> = {},
): GraphNode => ({ id, x, y, variant: 'item', look: 'process', name, kind, icon, ...more });
const lang = (
  id: string,
  y: number,
  name: string,
  status: string,
  progress: readonly [number, number],
): GraphNode => item(id, 840, y, name, 'Language', 'language', { status, progress });

const tree: Scene = {
  title: 'Harbour documentary',
  use: 'Item graph: no ports, things and what they belong to, progress on the node',
  selected: 'fr',
  nodes: [
    item('project', 0, 160, 'Harbour documentary', 'Project', 'topology-star-3', {
      look: 'source',
    }),
    item('episodes', 280, 80, 'Episodes', 'Folder', 'folder', { holds: 2, holdsWord: 'videos' }),
    item('extras', 280, 320, 'Trailer', 'Folder', 'folder', { holds: 1, holdsWord: 'table' }),
    item('e1', 560, 0, 'Episode 1', 'Video', 'video'),
    item('e2', 560, 160, 'Episode 2', 'Video', 'video'),
    item('cut', 560, 320, 'Trailer cut', 'Table', 'table'),
    lang('de', -40, 'German', '148 of 148 translated', [1, 0.6]),
    lang('fr', 40, 'French', '104 of 148 translated', [0.7, 0.1]),
    lang('de2', 160, 'German', '41 of 136 translated', [0.3, 0]),
    {
      id: 'add',
      x: 840,
      y: 240,
      w: 60,
      variant: 'slot',
      look: 'process',
      name: 'Add a language',
      kind: 'Add',
      icon: 'plus',
    },
    lang('en', 320, 'English', 'Checked', [1, 1]),
  ],
  edges: [
    { from: ['project', ''], to: ['episodes', ''] },
    { from: ['project', ''], to: ['extras', ''] },
    { from: ['episodes', ''], to: ['e1', ''] },
    { from: ['episodes', ''], to: ['e2', ''] },
    { from: ['extras', ''], to: ['cut', ''] },
    { from: ['e1', ''], to: ['de', ''] },
    { from: ['e1', ''], to: ['fr', ''] },
    { from: ['e2', ''], to: ['de2', ''] },
    { from: ['e2', ''], to: ['add', ''] },
    { from: ['cut', ''], to: ['en', ''] },
    // G16: related, not part of it: no value runs and no path follows it.
    { from: ['e2', ''], to: ['cut', ''], kind: 'reference' },
  ],
};

/** A picture drawn from nodes: ports that carry a picture (a circle), a colour and points (records with a word of their own). */
const colour = (id: string, label: string): Port => ({
  id,
  label,
  type: 'record',
  typeLabel: 'Colour',
});
const picture: Scene = {
  title: 'Picture',
  use: 'A picture from nodes: picture ports, colour and points as records with their own word, the control part set back, a frame with its state',
  selected: 'mix',
  frames: [{ label: 'Variants', status: 'running', x: 240, y: -50, w: 280, h: 250 }],
  nodes: [
    {
      id: 'visitor',
      x: 0,
      y: 40,
      look: 'source',
      name: 'Visitor',
      kind: 'Sensor',
      icon: 'activity',
      status: 'Live',
      back: true,
      outs: [num('calm', 'Calm', { value: '0.7' })],
    },
    {
      id: 'mix',
      x: 280,
      y: 0,
      look: 'process',
      name: 'Mix colours',
      kind: 'Colour',
      icon: 'color-swatch',
      ins: [num('amount', 'Amount'), colour('warm', 'Warm'), colour('cold', 'Cold')],
      outs: [colour('colour', 'Colour')],
    },
    {
      id: 'gradient',
      x: 560,
      y: 0,
      look: 'process',
      name: 'Gradient',
      kind: 'Picture',
      icon: 'chart-area',
      ins: [colour('colour', 'Colour')],
      outs: [{ id: 'picture', label: 'Picture', type: 'image' }],
    },
    {
      id: 'particles',
      x: 560,
      y: 190,
      look: 'process',
      name: 'Particles',
      kind: 'Picture',
      icon: 'dots',
      ins: [num('count', 'Count', { field: true, value: '120' })],
      outs: [
        { id: 'points', label: 'Points', type: 'record', typeLabel: 'Points', access: 'list' },
      ],
    },
    {
      id: 'layers',
      x: 840,
      y: 60,
      look: 'process',
      name: 'Layers',
      kind: 'Picture',
      icon: 'stack-2',
      ins: [
        { id: 'base', label: 'Base', type: 'image' },
        { id: 'points', label: 'Points', type: 'record', typeLabel: 'Points', access: 'list' },
      ],
      outs: [{ id: 'picture', label: 'Picture', type: 'image' }],
    },
    {
      id: 'screen',
      x: 1120,
      y: 80,
      look: 'sink',
      name: 'Screen',
      kind: 'Display',
      icon: 'device-desktop',
      ins: [{ id: 'picture', label: 'Picture', type: 'image' }],
    },
  ],
  edges: [
    { from: ['visitor', 'calm'], to: ['mix', 'amount'] },
    { from: ['mix', 'colour'], to: ['gradient', 'colour'] },
    { from: ['gradient', 'picture'], to: ['layers', 'base'] },
    { from: ['particles', 'points'], to: ['layers', 'points'] },
    { from: ['layers', 'picture'], to: ['screen', 'picture'] },
  ],
};

export const SCENES = { data, steps, tree, picture } as const;
export type SceneId = keyof typeof SCENES;

/** The type of a port in words: shape and word carry it, never colour alone. */
export const TYPE_WORDS: Record<PortType, string> = {
  number: 'Number',
  bool: 'Yes or no',
  text: 'Text',
  event: 'Event',
  record: 'Record',
  flow: 'Next step',
  image: 'Picture',
};

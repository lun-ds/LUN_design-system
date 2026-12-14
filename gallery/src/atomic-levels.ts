/**
 * LUN by the atomic principle of UI design: the level, theme and purpose of every module of `@lun-ds/ui`. One source for the
 * list in `docs/ATOMIC.md` (written by `tools/atomic.mjs`) and the Lab's showcase. What an assembly is built from is read from the
 * code, by `partsOf`, in both.
 */
export type Level = 'atom' | 'molecule' | 'organism' | 'template';
export type Entry = { theme: string; purpose: string };

export const LEVEL_TITLES: Record<Level, { title: string; text: string }> = {
  atom: {
    title: 'Atoms',
    text: 'The single components. Each does one thing and is built from nothing else of LUN but its icons.',
  },
  molecule: { title: 'Molecules', text: 'Small assemblies: a few atoms that work as one part.' },
  organism: {
    title: 'Organisms',
    text: 'Large assemblies: a working area or a part of the shell, built from atoms and molecules.',
  },
  template: {
    title: 'Templates',
    text: 'The Stage layouts: where the assemblies of one task stand (LUN-17.10).',
  },
};

/** The modules of each level by file, in the order of their themes. */
export const LEVELS: Record<Level, Record<string, Entry>> = {
  atom: {
    Button: {
      theme: 'Actions',
      purpose: 'A press that does one thing; with an icon only, an icon button.',
    },
    Checkbox: { theme: 'Choices', purpose: 'An independent yes or no.' },
    Switch: { theme: 'Choices', purpose: 'On or off, taking effect at once.' },
    RadioGroup: { theme: 'Choices', purpose: 'One choice out of a few, as rows.' },
    ProgressRing: {
      theme: 'Signs',
      purpose: 'A ring that fills with a measured value, or runs dashed without a figure.',
    },
    SegmentText: {
      theme: 'Input',
      purpose: 'Text chosen by its sentences: a press, a second press for the word.',
    },
    OrientationCube: {
      theme: 'Parts of a Workspace',
      purpose: 'The small cube of a 3D Workspace: align to a face, orbit, return to isometric.',
    },
    SegmentedControl: {
      theme: 'Choices',
      purpose: 'One choice out of a few in a line, to set how something is shown.',
    },
    Select: { theme: 'Choices', purpose: 'One or several values out of a list.' },
    TextField: { theme: 'Input', purpose: 'A field to type in, one line or many.' },
    SearchField: {
      theme: 'Input',
      purpose: 'The field a search is typed in: icon, cross, Enter sends, Escape clears.',
    },
    NumberField: {
      theme: 'Input',
      purpose: 'A number to type, step with the arrows or drag, with its unit.',
    },
    ColorField: {
      theme: 'Input',
      purpose: 'A colour as text with its swatch; a picker opens from the swatch. Alpha.',
    },
    Slider: {
      theme: 'Input',
      purpose: 'A continuous value set by hand, on a recessed track. Alpha.',
    },
    FieldEnds: {
      theme: 'Input',
      purpose: 'What a field carries besides its value: icon, unit, cross, eye; not exported.',
    },
    MultiLine: {
      theme: 'Input',
      purpose: 'The box of a multi-line field, inside TextField; not exported.',
    },
    Icon: { theme: 'Signs', purpose: "One icon of the Tabler set, drawn at LUN's stroke." },
    CodeField: {
      theme: 'Input',
      purpose:
        'A field for code: indentation, brackets and undo, calm until it has the focus. Alpha.',
    },
    FileUpload: {
      theme: 'Input',
      purpose:
        'Files dropped on a recessed surface or chosen by its button, listed as rows. Alpha.',
    },
    Keys: {
      theme: 'Signs',
      purpose: 'A key combination: a surface a key, never broken across lines. Alpha.',
    },
    CategoryDot: { theme: 'Signs', purpose: "A dot in a category's colour beside its label." },
    StateLine: { theme: 'Signs', purpose: 'A state as a short line before a word.' },
    Pending: { theme: 'Signs', purpose: 'Names what is coming when a wait is long.' },
    feedback: { theme: 'Structure', purpose: "A section's heading." },
    StatusList: {
      theme: 'Structure',
      purpose: 'Facts to read: name and value on one line or two, with or without grey.',
    },
    StatusTable: {
      theme: 'Structure',
      purpose: 'Facts in more than two columns, small and read only, for a note or a node. Alpha.',
    },
    ScrollBar: {
      theme: 'Structure',
      purpose: 'The slim scrollbar of a field and an open list; not exported.',
    },
    Tabs: { theme: 'Structure', purpose: 'Views of one thing side by side, one shown.' },
    Splitter: {
      theme: 'Structure',
      purpose: 'The handle between two panes: drag, arrows, a double press resets.',
    },
  },
  molecule: {
    Alert: { theme: 'Messages', purpose: 'A message in place that stays until it is dealt with.' },
    ToastRegion: {
      theme: 'Messages',
      purpose: 'The place of the notices in the shell: the queue, the clocks, the stack. Alpha.',
    },
    Toast: { theme: 'Messages', purpose: 'A short message with at most one action, such as Undo.' },
    EmptyState: { theme: 'Messages', purpose: 'What is missing and the one next step.' },
    Disclosure: {
      theme: 'Containers',
      purpose:
        'Detail on request: a quiet line with an arrow that opens what stands under it. Alpha.',
    },
    PickList: {
      theme: 'Lists',
      purpose: 'Rows of which one stays chosen, inverted: the list beside a detail. Alpha.',
    },
    ActionList: { theme: 'Actions and steps', purpose: 'Rows that each start one action.' },
    Stepper: { theme: 'Actions and steps', purpose: 'The steps of one task, joined by one line.' },
    overlays: { theme: 'Layers', purpose: 'Dialog, popover and menu: what opens over the view.' },
    WorkspacePath: {
      theme: 'Parts of a Workspace',
      purpose: 'Where the work is: the path at the top of a Workspace.',
    },
    FieldRow: {
      theme: 'Containers',
      purpose: 'Fields beside each other in one row, as wide as each other. Alpha.',
    },
    RowGroup: {
      theme: 'Containers',
      purpose: 'Bring the distance: rows of a block, blocks of a form. No atom has a margin.',
    },
    Player: {
      theme: 'Parts of a Workspace',
      purpose: 'The picture and one transport line of a video.',
    },
    Conversation: {
      theme: 'Conversation',
      purpose:
        'A chat or a comment thread as a flow: marker, line, what was said; earlier steps folded. Alpha.',
    },
    ChatTabs: {
      theme: 'Conversation',
      purpose:
        'The open chats as folder tabs on the Anchor card, with arrows, plus and a handle for the height. Alpha.',
    },
    AskContext: {
      theme: 'Conversation',
      purpose:
        'The line above the field: what goes with a question, and the choices of how it is answered. Alpha.',
    },
    PersonRow: {
      theme: 'Lists',
      purpose: 'A person in a list: initials or picture, name and role, one pressable row.',
    },
    ValueList: {
      theme: 'Lists',
      purpose: 'A list of choices that each carry a value, and one field that adds the others.',
    },
    ShortcutField: {
      theme: 'Input',
      purpose:
        'Records a shortcut: the combination as a button, a refusal named, a default to restore.',
    },
  },
  organism: {
    'shell/ShellFrame': {
      theme: 'Shell',
      purpose: 'The whole window: Rail, Workspace or Stage, Peek, Inspector and Anchor.',
    },
    'shell/RailFrame': {
      theme: 'Shell',
      purpose: 'The Rail at the left: where to go, steps and tools.',
    },
    'shell/PeekFrame': {
      theme: 'Shell',
      purpose: "The Peek at the right: the Inspector's sections and the commit.",
    },
    'shell/InspectorFrame': {
      theme: 'Shell',
      purpose: 'The Inspector: one page per section, beside the Peek.',
    },
    'shell/AnchorBar': { theme: 'Shell', purpose: 'The Anchor: the one search, at the bottom.' },
    'shell/DialogHost': { theme: 'Shell', purpose: 'Asks one question before something is lost.' },
    DataTable: {
      theme: 'Workspaces',
      purpose: 'Rows to read and edit, with states and findings: the table workspace.',
    },
    Timeline: {
      theme: 'Workspaces',
      purpose: 'Ruler, tracks and clips of a video, the playhead over them.',
    },
    GraphCanvas: {
      theme: 'Workspaces',
      purpose: 'Nodes and wires on a canvas: the graph workspace.',
    },
    GraphList: {
      theme: 'Workspaces',
      purpose: 'The same graph as rows, for the keyboard and screen readers.',
    },
    Widget: { theme: 'Workspaces', purpose: 'Blocks of data on a grid a person builds.' },
    WidgetData: {
      theme: 'Workspaces',
      purpose:
        'Eleven ways to draw numbers in a widget: ring, bars, trend, gauge, heat grid, clock and more.',
    },
    JobQueue: {
      theme: 'Workspaces',
      purpose: 'The queue of background jobs: a row each, the progress line along its edge.',
    },
    AskBar: {
      theme: 'Workspaces',
      purpose:
        'The Anchor that also asks an assistant or a person: cell, field, rows and the card that unfolds. Alpha.',
    },
    Review: {
      theme: 'Workspaces',
      purpose:
        'The review layer: pins on the work, comments as a conversation, the Inspector list.',
    },
    PageStack: {
      theme: 'Workspaces',
      purpose: 'A stack of A4 pages and their overview: the surface of a document.',
    },
    WorkspaceSplit: {
      theme: 'Workspaces',
      purpose: 'Two panes and a splitter, stacked when narrow.',
    },
  },
  template: {
    'templates/StageFrame': {
      theme: 'Frame',
      purpose: 'The frame of every Stage: title, one line, the body.',
    },
    'templates/StageGroup': {
      theme: 'Frame',
      purpose: 'A topic inside a Stage, under its heading.',
    },
    'templates/StageSingle': {
      theme: 'Forms and settings',
      purpose: 'One task in one readable column.',
    },
    'templates/StageSections': {
      theme: 'Forms and settings',
      purpose: 'Settings as rows: name and help left, the control right.',
    },
    'templates/StageDetail': {
      theme: 'Lists',
      purpose: 'A list on the left, the chosen item on the right.',
    },
    'templates/StageTable': { theme: 'Lists', purpose: 'Many items with the same facts.' },
    'templates/StageTiles': { theme: 'Lists', purpose: 'Equal blocks in a grid.' },
    'templates/StageBoard': { theme: 'Lists', purpose: 'Items moving through columns.' },
    'templates/StageSplit': {
      theme: 'Two sides',
      purpose: 'Two sides, each scrolling on its own.',
    },
    'templates/StagePreview': {
      theme: 'Two sides',
      purpose: 'The effect large, its options beside it.',
    },
    'templates/StageSteps': {
      theme: 'Flow and states',
      purpose: 'Steps on top, one question in the middle.',
    },
    'templates/StageOverview': {
      theme: 'Flow and states',
      purpose: 'A start page: figures, then up to two groups.',
    },
    'templates/StageFocus': {
      theme: 'Flow and states',
      purpose: 'One message and one next step in the middle.',
    },
    'templates/StageCanvas': {
      theme: 'Flow and states',
      purpose: 'Content filling the Stage, its tools floating on it.',
    },
  },
};

const capital = (name: string) => /^[A-Z]/.test(name);

/** The exported components of a module's source. */
export function exportsOf(source: string): string[] {
  return [...source.matchAll(/^export function (\w+)/gm)].map((match) => match[1]!).filter(capital);
}

/** The components a module builds on, by name, from its relative imports. */
export function partsOf(source: string, known: ReadonlySet<string>): string[] {
  const names = [...source.matchAll(/import \{([^}]*)\} from '\.{1,2}\/[^']+'/g)].flatMap((match) =>
    match[1]!.split(',').map((name) => name.replace(/\btype\b/, '').trim()),
  );
  return [...new Set(names.filter((name) => known.has(name)))].sort();
}

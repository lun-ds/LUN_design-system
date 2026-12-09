import type { ReactNode } from 'react';
import {
  Alert,
  Button,
  EmptyState,
  RadioGroup,
  StatusList,
  StatusRow,
  Stepper,
  Tabs,
  TabPanel,
  TextField,
} from '@lun-ds/ui';

/*
 * The hierarchy of font weights (LUN-3.12, owner 2026-12-01): one weight, one job. Every role as the package draws it, to look
 * things up and to see a new part beside the others. Where a table or a graph is too much to build for one word, the package's own
 * class names stand on a plain element.
 */

type Role = { name: string; sample: () => ReactNode };

const GROUPS: readonly { weight: string; job: string; roles: readonly Role[] }[] = [
  {
    weight: '600',
    job: 'orders and names',
    roles: [
      {
        name: 'Open part of a path',
        sample: () => (
          <div className="ui-workspace-path">
            <div className="lab-hierarchy-path">
              <span>Atlas /</span>
              <span aria-current="page">Exports</span>
            </div>
          </div>
        ),
      },
      { name: 'Stage title', sample: () => <p className="stage-frame-title">Speakers</p> },
      { name: 'Section title', sample: () => <p className="ui-heading">Export</p> },
      {
        name: 'Name of a fact',
        sample: () => (
          <StatusList layout="stacked">
            <StatusRow label="Created" value="12 November 2026" />
          </StatusList>
        ),
      },
      {
        name: 'Name of a field',
        sample: () => <TextField label="Name" showLabel defaultValue="Atlas export" />,
      },
      {
        name: 'Title of an alert',
        sample: () => <Alert title="The export is ready">It holds 1 240 rows.</Alert>,
      },
      {
        name: 'Title of an empty state',
        sample: () => <EmptyState title="No exports yet">Export a table to see it.</EmptyState>,
      },
      { name: 'Main title (h1)', sample: () => <h1>Projects</h1> },
      {
        name: 'Table head on a Stage',
        sample: () => (
          <div className="lab-hierarchy-line">
            <span className="stage-table-head">Name</span>
            <span className="stage-table-head">Changed</span>
          </div>
        ),
      },
      {
        name: 'Table to work in: head (still to be looked at)',
        sample: () => (
          <div className="ui-dt-head">
            <span>Name</span>
            <span data-active="">Changed ↓</span>
            <span>Size</span>
          </div>
        ),
      },
      {
        name: 'Timeline tracks (the active one: its clips)',
        sample: () => (
          <div>
            <div className="ui-timeline-track" data-active="">
              <div className="ui-timeline-name">Video 1</div>
            </div>
            <div className="ui-timeline-track">
              <div className="ui-timeline-name">Voice</div>
            </div>
          </div>
        ),
      },
      {
        name: 'Name of a graph node',
        sample: () => <span className="ui-graph-name">Mix colours</span>,
      },
      {
        name: 'Large figure',
        sample: () => (
          <p className="ui-widget-value">
            1 240<small>rows</small>
          </p>
        ),
      },
    ],
  },
  {
    weight: '500',
    job: 'acts and shows where you are',
    roles: [
      {
        name: 'Buttons',
        sample: () => (
          <div className="ui-actions">
            <Button variant="solid">Export</Button>
            <Button>Duplicate</Button>
            <Button variant="text">Cancel</Button>
          </div>
        ),
      },
      {
        name: 'A text button beside text, never inside a sentence',
        sample: () => (
          <div className="lab-hierarchy-line">
            <span>Three rows have no language.</span>
            <Button variant="text">Show rows</Button>
          </div>
        ),
      },
      {
        name: 'Current tab',
        sample: () => (
          <Tabs
            label="Views"
            options={[
              { id: 'a', label: 'Table' },
              { id: 'b', label: 'Graph' },
            ]}
            value="a"
            onChange={() => {}}
          >
            <TabPanel id="a">{null}</TabPanel>
          </Tabs>
        ),
      },
      {
        name: 'Current step',
        sample: () => (
          <Stepper
            label="Steps"
            steps={[
              { id: 'a', label: 'Name' },
              { id: 'b', label: 'Media' },
            ]}
            current="b"
            onStep={() => {}}
          />
        ),
      },
      {
        name: 'Chosen frame of a graph',
        sample: () => (
          <div className="ui-graph-frame">
            <span data-chosen="">Lighting</span>
            <span>Sound</span>
          </div>
        ),
      },
    ],
  },
  {
    weight: '400',
    job: 'is read',
    roles: [
      {
        name: 'Running text',
        sample: () => <p>The rows of May, with the notes of the readers.</p>,
      },
      {
        name: 'First column of a table',
        sample: () => (
          <div>
            {['Atlas', 'Harbour'].map((name) => (
              <div key={name} className="stage-table-row">
                <span className="stage-table-cell">{name}</span>
                <span className="stage-table-cell">12 Nov</span>
              </div>
            ))}
          </div>
        ),
      },
      {
        name: 'Options of a choice',
        sample: () => (
          <RadioGroup
            label="Copies"
            options={[
              { id: 'a', label: 'As a table', description: 'One row per line' },
              { id: 'b', label: 'As a document' },
            ]}
            value="a"
            onChange={() => {}}
          />
        ),
      },
      {
        name: 'Empty field and its hint',
        sample: () => (
          <TextField label="Email" showLabel description="Used for the invoice" defaultValue="" />
        ),
      },
    ],
  },
];

export function Hierarchy() {
  return (
    <section className="lab-hierarchy" aria-label="Hierarchy of font weights">
      <h2>One weight, one job</h2>
      <p>
        Weight says the role, size says the level. No line is added for what is active: a track is
        told by its tinted clips. The table to work in is still to be looked at.
      </p>
      {GROUPS.map((group) => (
        <table key={group.weight}>
          <caption>
            {group.weight}: {group.job}
          </caption>
          <thead>
            <tr>
              <th scope="col">Role</th>
              <th scope="col">As the package draws it</th>
            </tr>
          </thead>
          <tbody>
            {group.roles.map(({ name, sample }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{sample()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </section>
  );
}

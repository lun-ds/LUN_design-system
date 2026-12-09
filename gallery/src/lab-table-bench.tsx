import { useState } from 'react';
import { Choice } from './lab-bench';
import { DataTableDemo } from './data-table-pages';

/*
 * The DataTable in the Lab (owner 2026-12-04): decided here as a proposal beside the table of that day, the package's since
 * the owner's approval the same day. Lab only.
 */

const LANGUAGES = [
  ['4', 'Four languages'],
  ['8', 'Eight languages'],
] as const;

export function TableBench() {
  const [languages, setLanguages] = useState('4');
  return (
    <div className="lab-table-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> DataTable
          </strong>
        </div>
        <div className="lab-control-drawer">
          <div className="lab-control-row">
            <div className="lab-control-group" role="group" aria-label="DataTable">
              <Choice
                label="Columns"
                options={LANGUAGES}
                value={languages}
                onChange={setLanguages}
              />
            </div>
          </div>
          <p>
            Click into a French field: the lines, the checks and the progress move to French.
            Mod+Enter approves the entry and goes to the next row. The interface size is in the
            Lab’s header.
          </p>
        </div>
      </div>
      <div className="lab-table">
        <h1 className="ui-visually-hidden">DataTable</h1>
        <DataTableDemo key={languages} scene="translate" languages={Number(languages)} />
        <DataTableDemo scene="records" />
      </div>
    </div>
  );
}

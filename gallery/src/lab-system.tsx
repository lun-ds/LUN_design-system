import { useLayoutEffect, useRef, useState } from 'react';

/*
 * LUN's one px system (owner, 2026-11-30): the only measures a part may be built from. Every number here is not written but read from
 * an element drawn with the measure at that size, so the table cannot say anything else than the tokens do. Lab only.
 */

const SIZES = ['xs', 's', 'm', 'l'] as const;
const MEASURES = [
  ['Height', '--control-height', 'every row: button, field, choice, option, fact'],
  ['Text line', '--control-line-height', 'text, icon, box'],
  ['Above and below', '--control-pad', '(height − line) ÷ 2'],
  ['At the sides', '--control-inset', 'edge to content'],
  ['Inside an element', '--control-gap', 'icon to text'],
  ['Between elements', '--control-between', 'buttons, fields, facts'],
  ['Between blocks', '--gap-group', 'groups, parts of a form'],
  ['Small line', '--label-line', 'name of a field, title of a group'],
  ['Below a small line', '--label-gap', 'name to its field'],
] as const;
const EXCEPTIONS = [
  ['Stroke', '--line-width', 'edges of boxes'],
  ['Line in the lane', '--progress-height', 'focus, error, working, scroll'],
  ['Air of the lane', '--line-air', 'outside the line'],
  ['Line lane', '--line-lane', 'air, line, air; the grip stands above it'],
] as const;

const onGrid = (value: number) => value % 4 === 0;

export function SystemTable() {
  const probes = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<Record<string, number[]>>({});
  useLayoutEffect(() => {
    const read: Record<string, number[]> = {};
    for (const part of probes.current!.querySelectorAll<HTMLElement>('[data-token]'))
      (read[part.dataset.token!] ??= []).push(part.offsetHeight);
    setValues(read);
  }, []);
  const table = (caption: string, rows: typeof MEASURES | typeof EXCEPTIONS, grid: boolean) => (
    <table>
      <caption className="ui-visually-hidden">{caption}</caption>
      <thead>
        <tr>
          <th scope="col">{caption}</th>
          {SIZES.map((size) => (
            <th key={size} scope="col" data-number>
              {size.toUpperCase()}
            </th>
          ))}
          <th scope="col">For</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([name, token, use]) => (
          <tr key={token}>
            <th scope="row">
              {name}
              <br />
              <code>{token}</code>
            </th>
            {SIZES.map((size, index) => {
              const value = values[token]?.[index];
              return (
                <td key={size} data-number>
                  {value}
                  {grid && value !== undefined && !onGrid(value) && ' !'}
                </td>
              );
            })}
            <td>{use}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <div className="lab-system">
      <h1>One px system</h1>
      <p>
        Grid unit 4 px. A part is built from these measures and no others. “!” would mark a value
        off the grid.
      </p>
      {table('Measure, px', MEASURES, true)}
      <p>The only measures beside the grid. Corner radii are form, not distance.</p>
      {table('Exception, px', EXCEPTIONS, false)}
      <div ref={probes} aria-hidden="true">
        {SIZES.map((size) => (
          <div key={size} data-density={size}>
            <div className="lab-system-probe">
              {[...MEASURES, ...EXCEPTIONS].map(([, token]) => (
                <i key={token} data-token={token} style={{ height: `var(${token})` }} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

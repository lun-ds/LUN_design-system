import { useState } from 'react';
import {
  Button,
  Checkbox,
  EmptyState,
  StageDetail,
  StageFrame,
  StageGroup,
  StageTable,
  TextField,
  Toast,
  type PeekSlot,
  type SearchProvider,
} from '@lun-ds/ui';

/*
 * Find and replace for every Workspace (RV2). The Anchor is the one search (LUN-11.31, LUN-12.30): a match reveals its
 * place, "Replace … in …" opens one Stage where each match can be left out, the replacement is previewed before and after, the
 * Peek applies all included matches as one change, and a Toast undoes it (LUN-12.14). A Workspace gives what can be searched and
 * how to write the change; `apply` returns the undo.
 */

export type Searchable = { id: string; target: string; label: string; text: string };
/** `skip` holds `${searchable id}:${start}` of every match left out. */
export type ReplaceRequest = { query: string; replacement: string; skip: ReadonlySet<string> };

export function matchesIn(text: string, query: string) {
  const starts: number[] = [];
  if (!query) return starts;
  for (let at = text.indexOf(query); at !== -1; at = text.indexOf(query, at + query.length))
    starts.push(at);
  return starts;
}

/** Replaces every match in `text` except the skipped ones; for Workspaces whose content is plain text. */
export function replaceIn(text: string, id: string, { query, replacement, skip }: ReplaceRequest) {
  let result = '';
  let from = 0;
  for (const start of matchesIn(text, query)) {
    if (skip.has(`${id}:${start}`)) continue;
    result += text.slice(from, start) + replacement;
    from = start + query.length;
  }
  return result + text.slice(from);
}

export function useReplace({
  context,
  texts,
  apply,
  reveal,
  closeSearch,
}: {
  /** What the search covers, as the Anchor names it ("Field notes", "Sensor mount"). */
  context: string;
  texts: readonly Searchable[];
  apply: (request: ReplaceRequest) => () => void;
  reveal: (searchable: Searchable, start: number) => void;
  /** Closes the Anchor's search without sending focus back. */
  closeSearch: () => void;
}) {
  const [term, setTerm] = useState<string | null>(null);
  const [replacement, setReplacement] = useState('');
  const [skip, setSkip] = useState<ReadonlySet<string>>(new Set());
  const [previewId, setPreviewId] = useState('');
  const [change, setChange] = useState<{ undo: () => void; count: number } | null>(null);

  const find = (query: string) =>
    texts.flatMap((searchable) =>
      matchesIn(searchable.text, query).map((start) => ({
        searchable,
        start,
        id: `${searchable.id}:${start}`,
      })),
    );
  const matches = term ? find(term) : [];
  const included = matches.filter(({ id }) => !skip.has(id));
  const preview = matches.find(({ id }) => id === previewId) ?? matches[0];
  const snippet = (text: string, start: number, length: number) =>
    `${start > 24 ? '…' : ''}${text.slice(Math.max(0, start - 24), start + length + 24)}${
      start + length + 24 < text.length ? '…' : ''
    }`;

  const providers: SearchProvider[] = [
    {
      id: 'replace',
      label: 'Replace',
      query: (text) => {
        const query = text.trim();
        return query && find(query).length
          ? [{ id: `replace:${query}`, label: `Replace “${query}” in ${context}` }]
          : [];
      },
    },
    {
      id: 'matches',
      label: 'Matches',
      query: (text) =>
        text.trim()
          ? find(text.trim()).map(({ searchable, start, id }) => ({
              id: `match:${id}`,
              label: `${searchable.label}: ${snippet(searchable.text, start, text.trim().length)}`,
            }))
          : [],
    },
  ];

  function onChoose(id: string) {
    if (id.startsWith('replace:')) {
      setTerm(id.slice('replace:'.length));
      setReplacement('');
      setSkip(new Set());
      setPreviewId('');
      setChange(null);
      closeSearch();
      return true;
    }
    const at = id.lastIndexOf(':');
    const searchable = texts.find((entry) => entry.id === id.slice('match:'.length, at));
    if (searchable) reveal(searchable, Number(id.slice(at + 1)));
    return true;
  }

  const close = () => setTerm(null);
  const commit: PeekSlot | null =
    term && included.length > 0 && replacement !== term
      ? {
          icon: 'replace',
          label: `Replace ${included.length} ${included.length === 1 ? 'match' : 'matches'}`,
          run: () => {
            const undo = apply({ query: term, replacement, skip });
            setChange({ undo, count: included.length });
            setTerm(null);
          },
        }
      : null;

  const marked = (text: string, start: number, length: number, inserted: string) => (
    <p>
      {text.slice(0, start)}
      <strong>{inserted}</strong>
      {text.slice(start + length)}
    </p>
  );

  const stage = term !== null && (
    <StageFrame
      title="Replace"
      secondary={`${matches.length} ${matches.length === 1 ? 'match' : 'matches'} for “${term}” in ${context}`}
    >
      <StageDetail
        kind="lab-replace"
        listLabel="Matches"
        list={
          <StageTable
            label="Matches"
            columns={[
              { id: 'target', label: 'Where' },
              { id: 'match', label: 'Match' },
              { id: 'include', label: 'Include' },
            ]}
            rows={matches.map(({ searchable, start, id }) => ({
              id,
              cells: [
                searchable.label,
                <Button
                  className="lab-match"
                  variant={preview?.id === id ? 'solid' : 'ghost'}
                  aria-pressed={preview?.id === id}
                  onPress={() => setPreviewId(id)}
                >
                  {snippet(searchable.text, start, term.length)}
                </Button>,
                <Checkbox
                  label={`Include ${searchable.label}`}
                  checked={!skip.has(id)}
                  onChange={(on) => {
                    const next = new Set(skip);
                    if (on) next.delete(id);
                    else next.add(id);
                    setSkip(next);
                  }}
                />,
              ],
            }))}
            empty={<EmptyState title="No matches" />}
          />
        }
      >
        <TextField label="Replace with" showLabel value={replacement} onChange={setReplacement} />
        {preview && (
          <>
            <StageGroup title="Before">
              {marked(preview.searchable.text, preview.start, term.length, term)}
            </StageGroup>
            <StageGroup title="After">
              {skip.has(preview.id) ? (
                <p>{preview.searchable.text}</p>
              ) : (
                marked(preview.searchable.text, preview.start, term.length, replacement)
              )}
            </StageGroup>
          </>
        )}
      </StageDetail>
    </StageFrame>
  );

  const feedback = change && (
    <Toast
      actionLabel="Undo"
      onAction={() => {
        change.undo();
        setChange(null);
      }}
      dismissLabel="Dismiss"
      onDismiss={() => setChange(null)}
    >
      {change.count} {change.count === 1 ? 'match' : 'matches'} replaced
    </Toast>
  );

  return { providers, onChoose, stage, close, commit, feedback, open: term !== null };
}

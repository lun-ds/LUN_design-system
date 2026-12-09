import { AnchorBar, useAnchorSearch, type SearchProvider } from '@lun-ds/ui';

/*
 * The Anchor in the Lab (owner 2026-12-05): decided here as a proposal above the Anchor of that day, the package's since
 * the owner's approval the same day. Lab only.
 */

const matching = (names: string[]) => (text: string) =>
  names
    .filter((name) => name.toLowerCase().includes(text.trim().toLowerCase()))
    .map((name) => ({ id: name, label: name }));
const PROVIDERS: readonly SearchProvider[] = [
  {
    id: 'projects',
    label: 'Projects',
    query: matching(['Atlas', 'Harbour documentary', 'Tower interview']),
  },
  { id: 'commands', label: 'Commands', query: matching(['Export subtitles', 'Close project']) },
];

export function AnchorBench() {
  const search = useAnchorSearch();
  return (
    <div className="lab-anchor-bench">
      <div className="lab-control" role="region" aria-label="Lab control" data-density="xs">
        <div className="lab-control-bar">
          <strong>
            <span>LAB</span> Anchor
          </strong>
        </div>
        <div className="lab-control-drawer">
          <p>
            Take the bar, type “a”, walk with the arrows, press Escape twice. The interface size is
            in the Lab’s header; at XS a product shows the search as a Rail icon until it opens.
          </p>
        </div>
      </div>
      <div className="shell lab-anchor-stage">
        <h1 className="ui-visually-hidden">Anchor</h1>
        <AnchorBar
          label="Search"
          context="Workspace"
          category="system"
          clearLabel="Clear"
          moreLabel="More"
          emptyLabel="No matches"
          providers={PROVIDERS}
          open={search.open}
          inputRef={search.input}
          onOpenChange={search.onOpenChange}
          onChoose={() => true}
        />
      </div>
    </div>
  );
}

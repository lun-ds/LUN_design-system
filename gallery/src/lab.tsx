import { StrictMode, useEffect, useState, type MouseEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { DialogHost, Select, useDensity, type Density } from '@lun-ds/ui';
import type { Level } from './atomic-levels';
import { DocumentWorkspace } from './lab-document';
import { JobsLab, SettingsLab } from './lab-patterns';
import { Showcase } from './lab-showcase';
import { ButtonBench } from './lab-button-bench';
import { ChoiceBench } from './lab-choice-bench';
import { FieldBench } from './lab-field-bench';
import { SystemTable } from './lab-system';
import { Hierarchy } from './lab-hierarchy';
import { SegmentBench } from './lab-segment-bench';
import { AdditionBench } from './lab-addition-bench';
import { SearchBench } from './lab-search-bench';
import { TabsBench } from './lab-tabs-bench';
import { SignsBench } from './lab-signs-bench';
import { ColorBench, SliderBench } from './lab-color-slider-bench';
import { TableBench } from './lab-table-bench';
import { AnchorBench } from './lab-anchor-bench';
import { AskLab } from './lab-ask';
import { CommentsLab } from './lab-comments';
import { PointLab } from './lab-point';
import { OverlaysBench } from './lab-overlays-bench';
import { StepsBench } from './lab-steps-bench';
import { FrameBench } from './lab-frame-bench';
import { StagesBench } from './lab-stages-bench';
import { PlayerBench } from './lab-player-bench';
import { TimelineBench } from './lab-timeline-bench';
import { WidgetsBench } from './lab-widgets-bench';
import {
  DESKTOP,
  WEB,
  WIDTHS,
  currentPage,
  groupOf,
  hrefOf,
  modeOf,
  type LabPage,
  type ShowId,
} from './lab-nav';
import { SpatialLab } from './lab-spatial';
import { VideoLab } from './lab-video';
import '@lun-ds/ui/styles.css';
import './gallery.css';
import './stages.css';
import './lab.css';

const LETTER = { extra_small: 'xs', small: 's', medium: 'm', large: 'l' } as const;
const SIZES = [
  { id: 'extra_small', label: 'Size XS' },
  { id: 'small', label: 'Size S' },
  { id: 'medium', label: 'Size M' },
  { id: 'large', label: 'Size L' },
] as const;
const MODES = [
  { id: 'desktop', label: 'Desktop', page: DESKTOP[4].pages[0] },
  { id: 'web', label: 'Web', page: WEB[0].pages[0] },
] as const;

const params = new URLSearchParams(location.search);
const query = () => new URLSearchParams(location.search);
/** The pages that are bodies of the Lab's own code; the rest of the showcase is read from the package. */
const BENCHES: Partial<Record<ShowId, (size: 'xs' | 's' | 'm' | 'l') => ReactNode>> = {
  system: () => <SystemTable />,
  hierarchy: () => <Hierarchy />,
  buttons: () => <ButtonBench />,
  choices: () => <ChoiceBench />,
  segments: () => <SegmentBench />,
  fields: () => <FieldBench />,
  additions: () => <AdditionBench />,
  search: () => <SearchBench />,
  tabs: () => <TabsBench />,
  signs: () => <SignsBench />,
  colors: () => <ColorBench />,
  slider: () => <SliderBench />,
  datatable: () => <TableBench />,
  anchor: () => <AnchorBench />,
  overlays: () => <OverlaysBench />,
  steps: () => <StepsBench />,
  frame: (size) => <FrameBench size={size} />,
  stagepx: (size) => <StagesBench size={size} />,
  timelinepx: (size) => <TimelineBench size={size} />,
  playerpx: () => <PlayerBench />,
  widgets: () => <WidgetsBench />,
};
/** A gallery page to open inside the components reference ("All states" of the showcase). */
const referencePage = params.get('page');

function Body({ page, size, width }: { page: LabPage; size: Density; width: string }) {
  const letter = LETTER[size as keyof typeof LETTER] ?? 'm';
  if (page.kind === 'show')
    return BENCHES[page.id]?.(letter) ?? <Showcase level={page.id as Level} size={size} />;
  if (page.kind === 'ref')
    return (
      <iframe
        className="lab-reference"
        title={`Approved: ${page.label}`}
        src={`${page.page}?size=${letter}${
          referencePage ? `&page=${encodeURIComponent(referencePage)}&view=all` : ''
        }`}
      />
    );
  if (page.kind === 'web') {
    const px = WIDTHS.find(({ id }) => id === width)?.px ?? 0;
    return (
      <div className="lab-web" data-width={px || 'full'}>
        <iframe
          className="lab-reference"
          title={`Web: ${page.label}`}
          src={`/web.html?page=${page.id}`}
          style={px ? { width: px } : undefined}
        />
      </div>
    );
  }
  return (
    <DialogHost>
      {(page.id === 'write' || page.id === 'translate') && (
        <DocumentWorkspace workspace={page.id} />
      )}
      {page.id === 'spatial' && <SpatialLab />}
      {page.id === 'video' && <VideoLab />}
      {page.id === 'jobs' && <JobsLab />}
      {page.id === 'settings' && <SettingsLab />}
      {page.id === 'ask' && <AskLab />}
      {page.id === 'comments' && <CommentsLab />}
      {page.id === 'point' && <PointLab />}
    </DialogHost>
  );
}

function Lab() {
  const [page, setPage] = useState(() => currentPage(query()));
  const [density, setDensity] = useState<Density>(
    SIZES.find(({ id }) => id === params.get('size'))?.id ?? 'medium',
  );
  const [width, setWidth] = useState(
    WIDTHS.find(({ id }) => id === params.get('width'))?.id ?? 'desktop',
  );
  useEffect(() => {
    const navigate = () => setPage(currentPage(query()));
    window.addEventListener('popstate', navigate);
    return () => window.removeEventListener('popstate', navigate);
  }, []);
  useDensity(density);
  const mode = modeOf(page);
  const groups = mode === 'web' ? WEB : DESKTOP;
  const group = groupOf(page);
  const search = { size: density, width };
  /** Write and Translate share one workspace: switching between them keeps the document and does not reload the page. */
  const swap = (target: LabPage) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      !(page.kind === 'view' && (page.id === 'write' || page.id === 'translate')) ||
      !(target.kind === 'view' && (target.id === 'write' || target.id === 'translate')) ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    if (page.id !== target.id) {
      history.pushState(null, '', event.currentTarget.href);
      setPage(target);
    }
  };
  return (
    <div className="lab">
      <header className="lab-header">
        <a className="lab-brand" href="/" aria-label="LUN Lab, back to the gallery">
          LUN <span>Lab</span>
        </a>
        <nav className="lab-modes" aria-label="Mode">
          {MODES.map(({ id, label, page: first }) => (
            <a
              key={id}
              href={hrefOf(first, search)}
              aria-current={mode === id ? 'page' : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <nav className="lab-sections" aria-label="Lab sections">
          {groups.map((candidate) => (
            <a
              key={candidate.id}
              href={hrefOf(candidate.pages[0], search)}
              aria-current={group.id === candidate.id ? 'page' : undefined}
            >
              {candidate.label}
            </a>
          ))}
        </nav>
        {mode === 'web' ? (
          <Select
            label="Width"
            choices={WIDTHS}
            value={width}
            onChange={(id) => setWidth(id as typeof width)}
          />
        ) : (
          <Select
            label="Interface size"
            choices={SIZES}
            value={density}
            onChange={(id) => setDensity(id as Density)}
          />
        )}
        {group.pages.length > 1 && (
          <nav className="lab-pages" aria-label={group.navLabel}>
            {group.pages.map((target) => (
              <a
                key={`${target.kind}-${target.id}`}
                href={hrefOf(target, search)}
                aria-current={
                  target.kind === page.kind && target.id === page.id ? 'page' : undefined
                }
                onClick={swap(target)}
              >
                {target.label}
              </a>
            ))}
          </nav>
        )}
      </header>
      <div className="lab-body" role="region" aria-label="LUN preview">
        <Body page={page} size={density} width={width} />
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
);

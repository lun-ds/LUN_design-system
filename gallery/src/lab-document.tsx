import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from 'react';
import { useAnchorSearch, useInspectorPane, type PeekAction } from '@lun-ds/ui';
import { useAudit } from './lab-audit';
import { Outline, ParagraphTools, TypeTools } from './lab-document-tools';
import { sentences } from './lab-document-sample';
import { LabShell } from './lab-shell';
import { PaperView } from './lab-paper-view';
import { htmlText, type Block, type PaperPoint } from './lab-paper';
import { useReplace } from './lab-replace';
import { ReviewOverlay, useReview, type Finding, type Thread, PAGE } from './lab-review';
import { useTranslation } from './lab-translation';
import { useTranslationTools } from './lab-translation-tools';
import { useWriting } from './lab-writing';
import './lab-paper.css';

const SINGLE = { id: 'single', label: 'Single' };
const OVERVIEW = { id: 'overview', label: 'Page overview' };
const INFO = [
  { title: 'Project', value: 'Harbor operations' },
  { title: 'Document', value: 'Field notes' },
  { title: 'Reviewers', value: 'Maya Laurent, Elliot Park, Jordan Lee' },
];
type Section = NonNullable<ComponentProps<typeof LabShell>['sections']>[number];
type Pane = ReturnType<typeof useInspectorPane>;

function DocumentShell({
  sections,
  paneRef,
  ...shell
}: Omit<ComponentProps<typeof LabShell>, 'pane' | 'sections'> & {
  sections: Section[];
  paneRef: RefObject<Pane | null>;
}) {
  const pane = useInspectorPane({
    mode: 'peek',
    sectionIds: sections.map(({ id }) => id),
  });
  paneRef.current = pane;
  return <LabShell {...shell} sections={sections} pane={pane} />;
}

const words = (text: string, count: number) => {
  const all = text.trim().split(/\s+/);
  return all.length > count ? `${all.slice(0, count).join(' ')}…` : text.trim();
};

/** The lab's writing checks: a sentence over twenty words, a double space. */
function checkWriting(blocks: readonly Block[]): Finding[] {
  return blocks.flatMap((block) => {
    if (block.tag !== 'p') return [];
    const text = htmlText(block.html);
    return [
      ...sentences(text).flatMap((sentence) => {
        const count = sentence.trim().split(/\s+/).length;
        return count > 20 ? [{ target: block.id, reason: `Long sentence: ${count} words` }] : [];
      }),
      ...(/ {2,}/.test(text) ? [{ target: block.id, reason: 'Double space' }] : []),
    ];
  });
}

const WRITE_THREADS: Thread[] = [
  {
    id: 'write-page',
    target: PAGE,
    author: 'jordan',
    at: '08:50',
    text: 'Can we publish these notes before the evening shift?',
    resolved: false,
    replies: [
      {
        id: 'write-page-reply',
        author: 'maya',
        at: '09:05',
        text: 'Yes, once the scale is named.',
      },
    ],
  },
  {
    id: 'write-wind',
    target: 'paragraph-0-1',
    author: 'maya',
    at: '11:02',
    text: 'Is the second line required in every wind, or only from the west?',
    resolved: false,
    replies: [],
  },
  {
    id: 'write-scale',
    target: 'paragraph-1-1',
    author: 'elliot',
    at: '11:26',
    text: 'Name the fixed scale the crew should use.',
    resolved: false,
    replies: [
      { id: 'write-scale-reply', author: 'jordan', at: '13:15', text: 'The one on the east wall.' },
    ],
  },
  {
    id: 'write-departure',
    target: 'heading-2',
    author: 'jordan',
    at: '13:48',
    text: 'Departure reads well.',
    resolved: true,
    replies: [],
  },
];

/** On a paper page the pin stands in the right margin beside its paragraph or sentence, the finding's line along its left edge. */
const paperPlace = (element: HTMLElement, frame: { top: number; left: number }) => {
  const sheet = element.closest<HTMLElement>('.ui-sheet');
  if (!sheet) return null;
  const rect = element.getBoundingClientRect();
  const top = rect.top - frame.top;
  return {
    pin: { top, left: sheet.getBoundingClientRect().right - frame.left },
    line: { top, left: rect.left - frame.left, height: rect.height },
  };
};

export function DocumentWorkspace({
  workspace,
  flow,
}: {
  workspace: 'write' | 'translate';
  /** The comments drawn as a chat (the Lab's Comments page), with their section open at the start. */
  flow?: boolean;
}) {
  const [lastViews, setLastViews] = useState({ write: SINGLE.id, translate: SINGLE.id });
  const view = lastViews[workspace];
  const setView = (view: string) =>
    setLastViews((previous) => ({ ...previous, [workspace]: view }));
  const writing = useWriting();
  const writingPosition = useRef(0);
  const restoreWritingPosition = useRef(true);
  const viewport = useRef<HTMLDivElement>(null);
  const paneRef = useRef<Pane | null>(null);
  const audits = useRef<{ write?: () => void; translate?: () => void }>({});
  const translating = workspace === 'translate';
  const translation = useTranslation(writing.blocks, view === 'paired');
  const resources = useTranslationTools(translation);
  const views = translating
    ? [SINGLE, { id: 'paired', label: 'Source and target' }]
    : [SINGLE, OVERVIEW];
  const search = useAnchorSearch();
  const openSection = (section: string) => paneRef.current?.select(section, true);
  const compared = flow !== undefined;
  useEffect(() => {
    if (compared) openSection('comments');
  }, [compared]);

  useLayoutEffect(() => {
    if (!translating) restoreWritingPosition.current = true;
    else if (view === 'paired') {
      translation.showIn('source');
      translation.showIn('target');
    } else translation.showIn('single');
  }, [workspace, view]);

  function jump(point: PaperPoint, length?: number) {
    setView('single');
    writing.jump(point, length);
  }

  // Write: paragraphs and headings are the targets, named by their section and place ("Inspection ¶2").
  let section = 'Field notes';
  let paragraph = 0;
  const writeTargets = writing.blocks.flatMap((block) => {
    const text = htmlText(block.html);
    if (block.tag === 'break' || !text.trim()) return [];
    if (block.tag !== 'p') {
      section = text;
      paragraph = 0;
      return [{ id: block.id, label: text, text }];
    }
    return [{ id: block.id, label: `${section} ¶${++paragraph}`, text }];
  });
  const writeReview = useReview({
    flow,
    targets: writeTargets,
    selected: writing.selected?.id ?? null,
    reveal: (id) => jump({ id, offset: 0 }),
    open: openSection,
    seed: WRITE_THREADS,
    page: 'Harbor field notes',
    kind: 'Paragraph',
    check: () => checkWriting(writing.blocks),
    version: JSON.stringify(writeTargets.map(({ text }) => text)),
    onAudit: () => audits.current.write?.(),
  });
  const writeReplace = useReplace({
    context: 'Field notes',
    texts: writeTargets.map(({ id, label, text }) => ({ id, target: id, label, text })),
    apply: ({ query, replacement, skip }) => {
      const before = writing.blocks;
      writing.replaceAll(query, replacement, skip);
      return () => writing.restore(before);
    },
    reveal: ({ target }, start) => jump({ id: target, offset: start }),
    closeSearch: () => search.setOpen(false),
  });
  const writeAudit = useAudit(writeReview, { title: 'Field notes', info: INFO });
  audits.current.write = writeAudit.show;

  // Translate: segments are the targets, their target text is what is searched and replaced.
  const translateTargets = translation.rows.map(({ id, source }) => ({
    id,
    label: words(source, 5),
  }));
  const translateReview = useReview({
    targets: translateTargets,
    selected: translation.active?.id ?? null,
    reveal: (id) => translation.open(id),
    open: openSection,
    seed: translation.rows[1]
      ? [
          {
            id: 'translate-weber',
            target: translation.rows[1].id,
            author: 'elliot',
            at: '14:20',
            text: 'Keep the title “Dr.” in every language.',
            resolved: false,
            replies: [],
          },
        ]
      : [],
    page: 'Field notes',
    kind: 'Segment',
    check: resources.checkNow,
    version: resources.signature,
    onAudit: () => audits.current.translate?.(),
  });
  const translateReplace = useReplace({
    context: `Field notes, ${translation.locale === 'fr' ? 'French' : 'German'}`,
    texts: translation.rows
      .filter(({ target }) => target)
      .map(({ id, source, target }) => ({ id, target: id, label: words(source, 5), text: target })),
    apply: translation.replaceTargets,
    reveal: ({ target }) => translation.open(target),
    closeSearch: () => search.setOpen(false),
  });
  const translateAudit = useAudit(translateReview, {
    title: 'Field notes',
    info: [...INFO, { title: 'Languages', value: 'English to German and French' }],
  });
  audits.current.translate = translateAudit.show;

  const review = translating ? translateReview : writeReview;
  const replace = translating ? translateReplace : writeReplace;
  const audit = translating ? translateAudit : writeAudit;
  const staged = replace.open || audit.open;

  const sections: Section[] = !translating
    ? [
        {
          id: 'typography',
          icon: 'text-size',
          label: 'Typography',
          body: <TypeTools writing={writing} />,
        },
        {
          id: 'paragraph',
          icon: 'align-left',
          label: 'Paragraph',
          body: <ParagraphTools writing={writing} />,
        },
        {
          id: 'outline',
          icon: 'sitemap',
          label: 'Outline',
          body: <Outline writing={writing} jump={jump} />,
        },
        ...review.sections,
      ]
    : [
        {
          id: 'sentence',
          icon: 'file-description',
          label: translation.active?.paragraph ? 'Paragraph' : 'Sentence',
          body: resources.segment,
        },
        { id: 'glossary', icon: 'book', label: 'Glossary', body: resources.glossary },
        { id: 'memory', icon: 'history', label: 'Translation memory', body: resources.memory },
        ...review.sections,
        { id: 'language', icon: 'language', label: 'Languages', body: resources.options },
      ];
  const history: PeekAction[] = translating
    ? []
    : [
        ...(writing.canUndo
          ? [{ id: 'undo', icon: 'arrow-back-up' as const, label: 'Undo edit', run: writing.undo }]
          : []),
        ...(writing.canRedo
          ? [
              {
                id: 'redo',
                icon: 'arrow-forward-up' as const,
                label: 'Redo edit',
                run: writing.redo,
              },
            ]
          : []),
      ];
  const approve =
    translating && translation.activeValue.trim() && !translation.isReviewed
      ? {
          icon: 'check' as const,
          label: translation.active?.paragraph ? 'Approve paragraph' : 'Approve sentence',
          run: translation.review,
        }
      : null;

  return (
    <DocumentShell
      key={workspace}
      paneRef={paneRef}
      path={['Harbor operations', 'Field notes']}
      pathAside={
        translating &&
        `English → ${translation.locale === 'fr' ? 'French' : 'German'} · ${
          translation.rows.filter((row) => row.reviewed).length
        } of ${translation.rows.length} approved`
      }
      sections={sections}
      steps={
        audit.open
          ? audit.steps
          : replace.open
            ? []
            : [
                {
                  id: 'document-view',
                  icon: 'layout',
                  label: 'Document view',
                  run: () => {},
                  choices: views.map(({ id, label }) => ({
                    id,
                    label,
                    selected: view === id,
                    run: () => setView(id),
                  })),
                },
                audit.entry,
              ]
      }
      slots={{
        actions: staged ? [] : [...history, ...review.peekActions],
        commit: replace.open ? replace.commit : audit.open ? audit.commit : approve,
        remove: null,
      }}
      anchor={{
        label: 'Search',
        context: 'Field notes',
        ...search,
        inputRef: search.input,
        clearLabel: 'Clear',
        moreLabel: 'More matches',
        emptyLabel: 'No matches',
        providers: replace.providers,
        onChoose: replace.onChoose,
      }}
      stage={replace.stage || audit.stage}
      closeStage={replace.open ? replace.close : audit.close}
      feedback={review.feedback || replace.feedback}
    >
      <div
        className="paper-workspace"
        aria-label={views.find(({ id }) => id === view)?.label}
        role="region"
        tabIndex={0}
        ref={viewport}
        onScroll={(event) => {
          if (!translating && view === 'single' && !restoreWritingPosition.current)
            writingPosition.current = event.currentTarget.scrollTop;
        }}
      >
        {view === 'overview' ? (
          <PaperView blocks={writing.blocks} overview onPage={jump} />
        ) : translating ? (
          translation.surface
        ) : (
          <PaperView
            key="writing"
            blocks={writing.blocks}
            host={writing.host}
            afterLayout={() => {
              if (restoreWritingPosition.current && viewport.current) {
                viewport.current.scrollTop = writingPosition.current;
                restoreWritingPosition.current = false;
              }
              writing.viewport.current = viewport.current;
              writing.afterLayout();
            }}
            role="textbox"
            aria-label="Document text"
            aria-multiline="true"
            contentEditable
            spellCheck={false}
            {...writing.events}
          />
        )}
        {view !== 'overview' && (
          <ReviewOverlay
            review={review}
            className="lab-paper-marks"
            place={paperPlace}
            find={(box, target) => {
              const all = box.querySelectorAll<HTMLElement>(
                // Only on the pages: PaperView's hidden ruler holds the same blocks for measuring.
                translating
                  ? `.ui-sheet [data-sentence="${CSS.escape(target)}"]`
                  : `.ui-sheet [data-paper-block="${CSS.escape(target)}"]`,
              );
              // In the paired view a segment stands twice; its mark belongs to the target.
              return all.length ? all[translating ? all.length - 1 : 0]! : null;
            }}
          />
        )}
      </div>
    </DocumentShell>
  );
}

import {
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { WorkspaceSplit } from '@lun-ds/ui';
import { replaceIn, type ReplaceRequest } from './lab-replace';
import { sentences, wordAt } from './lab-document-sample';
import {
  escapeText,
  htmlText,
  restorePaperSelection,
  sliceInline,
  textAt,
  type Block,
  type PaperSelection,
} from './lab-paper';
import { PaperView } from './lab-paper-view';

type Unit = {
  id: string;
  block: string;
  source: string;
  gap: string;
  start: number;
  paragraph?: true;
};
type Flow = 'source' | 'target' | 'single';
type Word = { index: number; segment: string };
type Cursor = {
  id: string;
  flow: Flow;
  offset?: number;
  selection?: PaperSelection;
  focus: boolean;
  reveal: boolean;
};

const EMPTY = '\u200b';
type Entry = { source: string; value: string; reviewed?: boolean };
const keyFor = (locale: string, id: string) => `${locale}:${id}`;

function occurrences(host: HTMLElement | null, id: string) {
  return Array.from(
    host?.querySelectorAll<HTMLElement>(`[data-sentence="${CSS.escape(id)}"]`) ?? [],
  );
}

function offsetIn(part: HTMLElement, node: Node, offset: number) {
  const range = document.createRange();
  range.selectNodeContents(part);
  range.setEnd(node, offset);
  return range.toString().length;
}

export function useTranslation(blocks: Block[], paired: boolean) {
  const [locale, setLocale] = useState('de');
  const [autoAdvance, setAutoAdvance] = useState(true);
  const [recorded, setRecorded] = useState<Record<string, Record<string, string>>>({});
  const lastChange = useRef<{ key: string; previous: Entry | undefined } | null>(null);
  const lastCursor = useRef<{ id: string; start: number; end: number } | null>(null);
  const [activeId, setActiveId] = useState('');
  const [editing, setEditing] = useState(false);
  const [translations, setTranslations] = useState<Record<string, Entry>>({});
  const [word, setWord] = useState<Word | null>(null);
  const [original, setOriginal] = useState(false);
  const source = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  const single = useRef<HTMLDivElement>(null);
  const host = { source, target, single };
  const pending = useRef<Cursor[]>([]);
  const content = useMemo(() => {
    const result: Unit[] = [];
    // A source edit starts a new reference. Identical sentences keep their IDs through reflow.
    for (const block of blocks) {
      if (block.tag !== 'p') continue;
      const duplicates = new Map<string, number>();
      let start = 0;
      for (const text of sentences(htmlText(block.html))) {
        const at = start;
        start += text.length;
        const phrase = text.trimEnd();
        if (!phrase.trim()) continue;
        const count = duplicates.get(phrase) ?? 0;
        duplicates.set(phrase, count + 1);
        result.push({
          id: `${block.id}-${phrase.replace(/[^A-Za-z0-9]/g, (character) => `_${character.charCodeAt(0).toString(16)}_`)}-${count}`,
          source: phrase,
          start: at,
          block: block.id,
          gap: text.slice(phrase.length),
        });
      }
    }
    return result;
  }, [blocks]);
  const paragraphs = useMemo(
    () =>
      new Map(
        blocks
          .filter((block) => block.tag === 'p' && htmlText(block.html).trim())
          .map((block): [string, Unit] => [
            block.id,
            {
              id: `${block.id}-paragraph`,
              block: block.id,
              source: htmlText(block.html).trimEnd(),
              start: 0,
              gap: '',
              paragraph: true,
            },
          ]),
      ),
    [blocks],
  );
  const active =
    content.find(({ id }) => id === activeId) ??
    Array.from(paragraphs.values()).find(({ id }) => id === activeId);
  const committedUnits = blocks.flatMap((block) => {
    const paragraph = paragraphs.get(block.id);
    return paragraph && value(paragraph)?.trim()
      ? [paragraph]
      : content.filter((item) => item.block === block.id);
  });
  const visibleUnits =
    active?.paragraph && !value(active)?.trim()
      ? blocks.flatMap((block) =>
          block.id === active.block
            ? [active]
            : committedUnits.filter((item) => item.block === block.id),
        )
      : committedUnits;

  function nextUnit(item: Unit, direction = 1) {
    return visibleUnits[visibleUnits.indexOf(item) + direction];
  }

  function entry(item: Unit) {
    const entry = translations[keyFor(locale, item.id)];
    return entry?.source === item.source ? entry : undefined;
  }

  function value(item: Unit) {
    return entry(item)?.value;
  }

  function draft(item: Unit) {
    return (
      value(item) ??
      (item.paragraph
        ? content
            .filter(({ block }) => block === item.block)
            .map(value)
            .filter(Boolean)
            .join(' ')
        : '')
    );
  }

  function setValue(item: Unit, value: string, reviewed = false) {
    const key = keyFor(locale, item.id);
    const previous = translations[key];
    if (previous?.value === value && Boolean(previous.reviewed) === reviewed) return;
    lastChange.current = { key, previous };
    setTranslations({ ...translations, [key]: { source: item.source, value, reviewed } });
  }

  function undo() {
    const latest = lastChange.current;
    if (!latest) return;
    const next = { ...translations };
    if (latest.previous) next[latest.key] = latest.previous;
    else delete next[latest.key];
    lastChange.current = null;
    setEditing(false);
    setOriginal(false);
    setTranslations(next);
    if (active)
      queue({ id: active.id, flow: paired ? 'source' : 'single', focus: true, reveal: true });
  }

  function setLanguage(next: string) {
    setEditing(false);
    setLocale(next);
    lastCursor.current = null;
    lastChange.current = null;
  }

  function review() {
    const text = active && draft(active);
    if (!active || !text?.trim()) return;
    setValue(active, text, true);
    setRecorded({ ...recorded, [locale]: { ...recorded[locale], [active.source]: text } });
    const next = autoAdvance && nextUnit(active);
    if (next) {
      select(next, paired ? 'target' : 'single');
      if (!paired) begin(next);
    } else end(false);
  }

  function cursor(flow: Flow) {
    const selection = getSelection();
    const part = selection?.focusNode?.parentElement?.closest<HTMLElement>('[data-editing]');
    if (
      !part ||
      !host[flow].current?.contains(part) ||
      !selection?.anchorNode ||
      !selection.focusNode ||
      !part.contains(selection.anchorNode)
    )
      return;
    const id = part.dataset.sentence!;
    const parts = occurrences(host[flow].current, id);
    const before = parts
      .slice(0, parts.indexOf(part))
      .reduce((length, node) => length + node.textContent!.length, 0);
    const a = before + offsetIn(part, selection.anchorNode, selection.anchorOffset);
    const b = before + offsetIn(part, selection.focusNode, selection.focusOffset);
    lastCursor.current = { id, start: Math.min(a, b), end: Math.max(a, b) };
  }

  function apply(text: string, replace: boolean) {
    if (!active) return;
    const previous = draft(active);
    const current = lastCursor.current?.id === active.id ? lastCursor.current : null;
    const start = Math.min(previous.length, current?.start ?? previous.length);
    const end = Math.min(previous.length, current?.end ?? previous.length);
    const insert =
      !replace && start > 0 && !/\s$/.test(previous.slice(0, start)) ? ` ${text}` : text;
    setValue(active, replace ? text : previous.slice(0, start) + insert + previous.slice(end));
    setEditing(true);
    setOriginal(false);
    const at = replace ? text.length : start + insert.length;
    lastCursor.current = { id: active.id, start: at, end: at };
    queue({
      id: active.id,
      flow: paired ? 'target' : 'single',
      offset: at,
      focus: true,
      reveal: true,
    });
  }

  function afterLayout(flow: Flow) {
    const index = pending.current.findIndex((item) => item.flow === flow);
    if (index === -1) return;
    const [request] = pending.current.splice(index, 1);
    if (!request) return;
    const parts = occurrences(host[flow].current, request.id);
    let element = parts[0];
    if (!element) return;
    if (request.offset !== undefined) {
      let offset = request.offset;
      for (const part of parts) {
        element = part;
        const length = part.textContent!.replaceAll(EMPTY, '').length;
        if (offset <= length) break;
        offset -= length;
      }
      if (request.focus) {
        element.focus({ preventScroll: true });
        const point = textAt(element, offset);
        getSelection()?.collapse(point.node, point.offset);
      }
    } else if (request.focus) element.focus({ preventScroll: true });
    if (request.selection && host[flow].current)
      restorePaperSelection(host[flow].current, request.selection);
    if (request.reveal) element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function queue(request: Cursor) {
    pending.current = [...pending.current.filter(({ flow }) => flow !== request.flow), request];
  }

  function select(item: Unit, flow: Flow, selection?: PaperSelection) {
    setActiveId(item.id);
    lastCursor.current = null;
    setWord(null);
    setOriginal(Boolean(selection && !paired && draft(item)));
    if (paired && !selection) {
      setEditing(true);
      queue({
        id: item.id,
        flow: 'target',
        offset: draft(item).length,
        focus: true,
        reveal: true,
      });
      if (flow === 'target') queue({ id: item.id, flow: 'source', focus: false, reveal: true });
    } else {
      setEditing(false);
      queue({ id: item.id, flow, selection, focus: true, reveal: !selection });
      if (paired && selection) queue({ id: item.id, flow: 'target', focus: false, reveal: true });
    }
  }

  function begin(item: Unit, firstText?: string) {
    const previous = draft(item);
    if (firstText !== undefined) setValue(item, previous + firstText);
    setOriginal(false);
    setEditing(true);
    queue({
      id: item.id,
      flow: paired ? 'target' : 'single',
      offset: previous.length + (firstText?.length ?? 0),
      focus: true,
      reveal: true,
    });
  }

  function end(move: boolean) {
    if (!active) return;
    const next = (move && nextUnit(active)) || active;
    setEditing(false);
    setActiveId(next.id);
    setOriginal(false);
    setWord(null);
    queue({ id: next.id, flow: paired ? 'source' : 'single', focus: true, reveal: true });
    if (paired && move) queue({ id: next.id, flow: 'target', focus: false, reveal: true });
  }

  function paper(flow: Flow) {
    return blocks.map((block) => {
      if (block.tag !== 'p') return block;
      const items = visibleUnits.filter((item) => item.block === block.id);
      return {
        ...block,
        html: items
          .map((item, index) => {
            const current = active?.id === item.id;
            const edit = current && editing && flow !== 'source';
            const showSource = flow === 'source' || (flow === 'single' && current && original);
            const saved = current && item.paragraph ? draft(item) || undefined : value(item);
            const body = edit
              ? draft(item) || EMPTY
              : showSource
                ? item.source
                : saved || item.source;
            const same = !edit && (showSource || !saved);
            const slice = (from: number, to: number) =>
              sliceInline(block.html, item.start + from, item.start + to);
            let text = same ? slice(0, item.source.length) : escapeText(body);
            if (same && current && word) {
              text =
                slice(0, word.index) +
                `<span class="ui-word">${slice(word.index, word.index + word.segment.length)}</span>` +
                slice(word.index + word.segment.length, item.source.length);
            }
            const tab = current || (!active && item === visibleUnits[0]) ? 0 : -1;
            const label = item.paragraph
              ? 'Translate paragraph'
              : `Translate sentence ${content.indexOf(item) + 1}`;
            const reference = escapeText(item.source).replaceAll('"', '&quot;');
            const hint = flow === 'single' && !item.paragraph ? reference : 'Write translation';
            const softened = current && flow === 'single' && same && !original;
            const attrs = edit
              ? `contenteditable="plaintext-only" tabindex="0" role="textbox" aria-label="${label}" data-editing${body === EMPTY ? ` data-empty data-source-reference="${hint}"` : ''}`
              : `role="button" tabindex="${tab}" aria-keyshortcuts="Shift+Enter" aria-pressed="${current}"${softened ? ' data-quiet-source' : ''}`;
            return (
              `<span class="ui-sentence" data-keeps-inspector data-sentence="${item.id}" lang="${same ? 'en' : locale}" ${attrs}>${text}</span>` +
              escapeText(index === items.length - 1 ? '' : item.gap || ' ')
            );
          })
          .join(''),
      };
    });
  }

  function fromEvent(event: { target: EventTarget }) {
    const element =
      event.target instanceof Element ? event.target.closest<HTMLElement>('[data-sentence]') : null;
    const item = visibleUnits.find(({ id }) => id === element?.dataset.sentence);
    return element && item ? { element, item } : null;
  }

  function pickParagraph(item: Unit, flow: Flow) {
    const paragraph = paragraphs.get(item.block);
    if (paragraph) select(paragraph, flow);
  }

  function clearSelection(item: Unit, flow: Flow) {
    setActiveId('');
    setEditing(false);
    setOriginal(false);
    setWord(null);
    const next =
      committedUnits.find(({ id }) => id === item.id) ??
      committedUnits.find(({ block }) => block === item.block);
    if (next) queue({ id: next.id, flow, focus: true, reveal: false });
  }

  function click(event: MouseEvent<HTMLDivElement>, flow: Flow) {
    const match = fromEvent(event);
    if (!match || match.element.isContentEditable) return;
    const { element, item } = match;
    if (event.shiftKey) {
      pickParagraph(item, flow);
      return;
    }
    if (getSelection()?.toString().trim()) return;
    if (
      active?.id === item.id &&
      (flow === 'source' || (flow === 'single' && !editing && (!value(item) || original)))
    ) {
      const hit = document.caretRangeFromPoint(event.clientX, event.clientY);
      if (hit && element.contains(hit.startContainer)) {
        const parts = occurrences(host[flow].current, item.id);
        const preceding = parts
          .slice(0, parts.indexOf(element))
          .reduce((length, part) => length + part.textContent!.length, 0);
        setWord(
          wordAt(item.source, preceding + offsetIn(element, hit.startContainer, hit.startOffset)) ??
            null,
        );
        queue({ id: item.id, flow, focus: true, reveal: false });
      }
    } else if (flow === 'single' && active?.id === item.id && value(item)) begin(item);
    else select(item, flow);
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>, flow: Flow) {
    cursor(flow);
    if (event.button !== 0 || event.shiftKey || flow === 'target') return;
    const selection = getSelection();
    const text = selection?.toString().trim();
    const root = host[flow].current;
    if (!selection?.anchorNode || !selection.focusNode || !text || !root) return;
    const paragraphAt = (node: Node) => {
      const element = node instanceof Element ? node : node.parentElement;
      if (!element || !root.contains(element) || element.closest('[data-editing]')) return;
      const block = element.closest<HTMLElement>('p[data-paper-block]')?.dataset.paperBlock;
      return block && paragraphs.get(block);
    };
    const first = paragraphAt(selection.anchorNode);
    const last = paragraphAt(selection.focusNode);
    const paragraph = [first, last].find((item) => item && item.source.trim() === text);
    if (!paragraph || paragraph.id === active?.id) return;
    const leading = paragraph.source.length - paragraph.source.trimStart().length;
    const start = { id: paragraph.block, offset: leading };
    const end = { id: paragraph.block, offset: leading + text.length };
    const range = selection.getRangeAt(0);
    const forward =
      selection.anchorNode === range.startContainer && selection.anchorOffset === range.startOffset;
    select(
      paragraph,
      flow,
      forward ? { anchor: start, focus: end } : { anchor: end, focus: start },
    );
  }

  function keys(event: KeyboardEvent<HTMLDivElement>, flow: Flow) {
    const match = fromEvent(event);
    if (!match || event.nativeEvent.isComposing) return;
    const { element, item } = match;
    if (
      (event.metaKey || event.ctrlKey) &&
      event.key.toLowerCase() === 'z' &&
      !event.shiftKey &&
      lastChange.current &&
      flow !== 'source'
    ) {
      event.preventDefault();
      undo();
      return;
    }
    if (element.isContentEditable) {
      if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        event.stopPropagation();
        review();
        return;
      }
      if (event.key === 'Escape' || (event.key === 'Enter' && !event.shiftKey)) {
        event.preventDefault();
        event.stopPropagation();
        end(event.key === 'Enter');
      }
      return;
    }
    if (event.key === 'Escape' && active?.id === item.id) {
      event.preventDefault();
      event.stopPropagation();
      clearSelection(item, flow);
    } else if (event.shiftKey && event.key === 'Enter') {
      event.preventDefault();
      pickParagraph(item, flow);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = nextUnit(item, event.key === 'ArrowUp' ? -1 : 1);
      if (next) {
        occurrences(host[flow].current, next.id)[0]?.focus();
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (active?.id === item.id && flow !== 'source') begin(item);
      else if (active?.id === item.id && flow === 'source' && editing)
        occurrences(target.current, item.id)[0]?.focus();
      else select(item, flow);
    } else if (event.key === 'ArrowRight' && active?.id === item.id && flow !== 'target') {
      event.preventDefault();
      let at = word ? word.index + word.segment.length : 0;
      let next: Word | undefined;
      while (at < item.source.length && !next) next = wordAt(item.source, at++);
      queue({ id: item.id, flow, focus: true, reveal: false });
      setWord(next ?? null);
    } else if (
      flow === 'single' &&
      active?.id === item.id &&
      event.key.length === 1 &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey
    ) {
      const selectedText = getSelection()?.toString().trim();
      if (selectedText && (!item.paragraph || selectedText !== item.source.trim())) return;
      event.preventDefault();
      begin(item, event.key);
    }
  }

  function input(event: FormEvent<HTMLDivElement>, flow: Flow) {
    if ((event.nativeEvent as InputEvent).isComposing) return;
    const match = fromEvent(event);
    if (!match?.element.isContentEditable) return;
    const { element, item } = match;
    const parts = occurrences(host[flow].current, item.id);
    const caret = getSelection();
    const preceding = parts
      .slice(0, parts.indexOf(element))
      .map((part) => part.textContent!.replaceAll(EMPTY, ''))
      .join('');
    const offset =
      preceding.length +
      (caret?.focusNode && element.contains(caret.focusNode)
        ? offsetIn(element, caret.focusNode, caret.focusOffset)
        : element.textContent!.length);
    const draft = parts.map((part) => part.innerText.replaceAll(EMPTY, '')).join('');
    queue({ id: item.id, flow, offset: Math.min(draft.length, offset), focus: true, reveal: true });
    lastCursor.current = { id: item.id, start: offset, end: offset };
    setValue(item, draft);
  }

  function paste(event: ClipboardEvent<HTMLDivElement>, flow: Flow) {
    const match = fromEvent(event);
    if (
      flow !== 'single' ||
      !match ||
      match.element.isContentEditable ||
      active?.id !== match.item.id
    )
      return;
    const text = event.clipboardData.getData('text/plain');
    if (!text) return;
    event.preventDefault();
    begin(match.item, text);
  }

  function copy(event: ClipboardEvent<HTMLDivElement>, flow: Flow) {
    const match = fromEvent(event);
    if (
      !match ||
      match.element.isContentEditable ||
      active?.id !== match.item.id ||
      getSelection()?.toString()
    )
      return;
    const source = flow === 'source' || (flow === 'single' && original);
    event.preventDefault();
    event.clipboardData.setData(
      'text/plain',
      source ? match.item.source : value(match.item) || match.item.source,
    );
  }

  function render(flow: Flow) {
    return (
      <PaperView
        blocks={paper(flow)}
        host={host[flow]}
        afterLayout={() => afterLayout(flow)}
        onClick={(event) => click(event, flow)}
        onKeyDown={(event) => keys(event, flow)}
        onKeyUp={() => cursor(flow)}
        onPointerUp={(event) => pointerUp(event, flow)}
        onBlur={() => cursor(flow)}
        onPaste={(event) => paste(event, flow)}
        onCopy={(event) => copy(event, flow)}
        onInput={(event) => input(event, flow)}
        onCompositionEnd={(event) => input(event, flow)}
      />
    );
  }

  return {
    showIn: (flow: Flow) => {
      if (active) queue({ id: active.id, flow, focus: false, reveal: true });
    },
    word,
    active,
    locale,
    recorded: recorded[locale] ?? {},
    setLanguage,
    autoAdvance,
    setAutoAdvance,
    editing,
    begin: () => {
      if (active) begin(active);
    },
    advance: () => end(true),
    original,
    canShowOriginal: !paired && !!active && !!draft(active),
    toggleOriginal: () => {
      setEditing(false);
      setOriginal(!original);
    },
    canSelectParagraph: !!active && !active.paragraph,
    selectParagraph: () => {
      if (active) pickParagraph(active, paired ? 'target' : 'single');
    },
    rows: committedUnits.map((item) => ({
      id: item.id,
      source: item.source,
      target: value(item) ?? '',
      reviewed: Boolean(entry(item)?.reviewed),
    })),
    activeValue: active ? draft(active) : '',
    isReviewed: !!active && Boolean(entry(active)?.reviewed),
    open: (id: string) => {
      const item = committedUnits.find((entry) => entry.id === id);
      if (item) select(item, paired ? 'target' : 'single');
    },
    review,
    undo,
    /** Replaces in the current language's targets as one change; a changed approved target is translated again (TW4). */
    replaceTargets: (request: ReplaceRequest) => {
      const before = translations;
      const next = { ...translations };
      for (const item of committedUnits) {
        const current = entry(item);
        if (!current) continue;
        const changed = replaceIn(current.value, item.id, request);
        if (changed !== current.value)
          next[keyFor(locale, item.id)] = { ...current, value: changed, reviewed: false };
      }
      setTranslations(next);
      return () => setTranslations(before);
    },
    canUndo: Boolean(lastChange.current),
    apply,
    surface: paired ? (
      <div className="paper-pair">
        <WorkspaceSplit
          kind="lab-paper-pair"
          ratio="1:1"
          label="Source and target widths"
          first={
            <section aria-label="Source" className="paper-column">
              <p>Source</p>
              {render('source')}
            </section>
          }
          secondLabel="Target"
          second={
            <div className="paper-column">
              <p>Target</p>
              {render('target')}
            </div>
          }
        />
      </div>
    ) : (
      render('single')
    ),
  };
}

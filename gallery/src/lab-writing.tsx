import { useRef, useState, type KeyboardEvent } from 'react';
import { INITIAL } from './lab-document-sample';
import {
  cleanInline,
  PARAGRAPH_OPTIONS,
  escapeText,
  htmlText,
  sliceInline,
  readPaperSelection,
  restorePaperSelection,
  splitBlock,
  type Block,
  type PaperPoint,
  type ParagraphOption,
  type PaperSelection,
} from './lab-paper';

type Snapshot = { blocks: Block[]; caret: PaperSelection | null };

function readBlocks(host: HTMLElement, existing: Block[], nextId: () => string): Block[] {
  const formats = new Map(existing.map(({ id, format }) => [id, format]));
  const result: Block[] = [];
  for (const page of host.querySelectorAll<HTMLElement>('.ui-sheet')) {
    if (page.dataset.breakBefore)
      result.push({ id: page.dataset.breakBefore, tag: 'break', html: '' });
    for (const fragment of page.querySelector<HTMLElement>('.paper-content')?.children ?? []) {
      if (!(fragment instanceof HTMLElement)) continue;
      const id = fragment.dataset.paperBlock ?? nextId();
      let html = Array.from(fragment.childNodes, cleanInline).join('');
      if (html === '<br>') html = '';
      const previous = result.at(-1);
      if (previous?.id === id) previous.html += html;
      else
        result.push({
          id,
          tag: fragment.tagName === 'H2' ? 'h2' : fragment.tagName === 'H3' ? 'h3' : 'p',
          html,
          format: formats.get(id),
        });
    }
  }
  return result.length
    ? result
    : [{ id: nextId(), tag: 'p', html: escapeText(host.textContent ?? '') }];
}

export function useWriting() {
  const [blocks, setBlocks] = useState(INITIAL);
  const host = useRef<HTMLDivElement>(null);
  const [selectedId, setSelectedId] = useState('paragraph-0-0');
  const [inlineType, setInlineType] = useState<{ family?: string; size?: string }>({});
  const [marks, setMarks] = useState({ bold: false, italic: false, underline: false });
  const viewport = useRef<HTMLDivElement>(null);
  const selection = useRef<PaperSelection | null>(null);
  const restore = useRef<PaperSelection | null>(null);
  const origin = useRef<PaperPoint | null>(null);
  const undo = useRef<Snapshot[]>([]);
  const redo = useRef<Snapshot[]>([]);
  const serial = useRef(0);
  const nextId = () => `write-${++serial.current}`;
  const readMarks = () => {
    const bold = document.queryCommandState('bold');
    const italic = document.queryCommandState('italic');
    const underline = document.queryCommandState('underline');
    setMarks((previous) =>
      previous.bold === bold && previous.italic === italic && previous.underline === underline
        ? previous
        : { bold, italic, underline },
    );
  };
  const remember = () => {
    const present = host.current && readPaperSelection(host.current);
    if (present) {
      selection.current = present;
      setSelectedId(present.focus.id);
      readMarks();
      const element = getSelection()?.focusNode?.parentElement;
      const type = {
        family:
          element?.closest('span[data-paper-family]')?.getAttribute('data-paper-family') ??
          undefined,
        size:
          element?.closest('span[data-paper-size]')?.getAttribute('data-paper-size') ?? undefined,
      };
      setInlineType((previous) =>
        previous.family === type.family && previous.size === type.size ? previous : type,
      );
    }
    return selection.current;
  };
  const snapshot = () => ({ blocks, caret: selection.current });
  const save = (next: Block[], caret: PaperSelection | null) => {
    undo.current.push(snapshot());
    redo.current = [];
    if (undo.current.length > 100) undo.current.shift();
    restore.current = caret;
    selection.current = caret;
    if (caret) setSelectedId(caret.focus.id);
    setBlocks(next);
  };
  const history = (forward: boolean) => {
    const stack = forward ? redo.current : undo.current;
    const entry = stack.pop();
    if (!entry) return;
    (forward ? undo.current : redo.current).push(snapshot());
    restore.current = entry.caret;
    selection.current = entry.caret;
    if (entry.caret) setSelectedId(entry.caret.focus.id);
    setBlocks(entry.blocks);
  };
  const afterLayout = () => {
    if (!host.current) return;
    const pending = restore.current;
    if (pending) {
      restore.current = null;
      restorePaperSelection(host.current, pending);
      readMarks();
      const node = getSelection()?.focusNode;
      const element = node instanceof Element ? node : node?.parentElement;
      const sheet = element?.closest('.ui-sheet');
      const view = viewport.current;
      if (element && sheet && view) {
        const range = getSelection()!.getRangeAt(0).cloneRange();
        range.collapse(false);
        const caret = range.getBoundingClientRect();
        const visible = view.getBoundingClientRect();
        if (caret.height && caret.bottom > visible.bottom)
          view.scrollTop += caret.bottom - visible.bottom + 24;
        else if (caret.height && caret.top < visible.top)
          view.scrollTop -= visible.top - caret.top + 24;
      }
    }
    if (origin.current) {
      const { id, offset } = origin.current;
      const fragments = host.current.querySelectorAll<HTMLElement>(
        `[data-paper-block="${CSS.escape(id)}"]`,
      );
      const fragment = Array.from(fragments)
        .reverse()
        .find((node) => Number(node.dataset.from) <= offset);
      fragment?.closest('.ui-sheet')?.scrollIntoView({ block: 'start', inline: 'nearest' });
      origin.current = null;
    }
  };
  const input = () => {
    if (!host.current) return;
    const caret = readPaperSelection(host.current);
    const next = readBlocks(host.current, blocks, nextId);
    if (JSON.stringify(next) !== JSON.stringify(blocks)) save(next, caret);
  };
  const replaceSelection = (lines: string[], page = false) => {
    const caret = remember();
    if (!caret) return;
    const a = blocks.findIndex((block) => block.id === caret.anchor.id);
    const b = blocks.findIndex((block) => block.id === caret.focus.id);
    if (a < 0 || b < 0) return;
    const backward = a > b || (a === b && caret.anchor.offset > caret.focus.offset);
    const start = backward ? caret.focus : caret.anchor;
    const end = backward ? caret.anchor : caret.focus;
    const i = Math.min(a, b);
    const j = Math.max(a, b);
    const [left] = splitBlock(blocks[i]!, start.offset);
    const [, right] = splitBlock(blocks[j]!, end.offset);
    const first = { ...blocks[i]!, html: left + escapeText(lines[0]!) };
    const extra = lines
      .slice(1)
      .map((line): Block => ({ id: nextId(), tag: 'p', html: escapeText(line) }));
    const last = extra.at(-1) ?? first;
    last.html += right;
    const next = [...blocks];
    next.splice(
      i,
      j - i + 1,
      first,
      ...(page ? [{ id: nextId(), tag: 'break' as const, html: '' }] : []),
      ...extra,
    );
    const at = { id: last.id, offset: (extra.length ? 0 : start.offset) + lines.at(-1)!.length };
    save(next, { anchor: at, focus: at });
  };
  const backAcrossPage = (event: KeyboardEvent) => {
    const caret = remember();
    if (!caret || caret.anchor.id !== caret.focus.id || caret.anchor.offset !== caret.focus.offset)
      return;
    const root = host.current!;
    const node = getSelection()?.focusNode;
    const fragment = (node instanceof Element ? node : node?.parentElement)?.closest<HTMLElement>(
      '[data-paper-block]',
    );
    if (!fragment || Number(fragment.dataset.from) !== caret.focus.offset) return;
    const at = blocks.findIndex((block) => block.id === caret.focus.id);
    if (at < 0) return;
    if (caret.focus.offset > 0) {
      event.preventDefault();
      const block = blocks[at]!;
      const start = caret.focus.offset - 1;
      const [left] = splitBlock(block, start);
      const [, right] = splitBlock(block, caret.focus.offset);
      const point = { id: block.id, offset: start };
      save(
        blocks.map((entry) => (entry.id === block.id ? { ...block, html: left + right } : entry)),
        { anchor: point, focus: point },
      );
    } else if (at > 0 && blocks[at - 1]?.tag === 'break') {
      event.preventDefault();
      save(
        blocks.filter((_, index) => index !== at - 1),
        caret,
      );
    } else if (
      fragment.parentElement?.firstElementChild === fragment &&
      fragment.closest('article') !== root.firstElementChild &&
      at > 0
    ) {
      event.preventDefault();
      const previous = blocks[at - 1]!;
      const element = document.createElement('div');
      element.innerHTML = previous.html;
      const point = { id: previous.id, offset: element.textContent!.length };
      const result = [...blocks];
      result.splice(at - 1, 2, { ...previous, html: previous.html + blocks[at]!.html });
      save(result, { anchor: point, focus: point });
    }
  };
  const keyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    const command = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (command && (key === 'z' || key === 'y')) {
      event.preventDefault();
      history(event.shiftKey || key === 'y');
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      replaceSelection(['', ''], command);
    } else if (
      (event.key === 'Backspace' || event.key === 'Delete') &&
      getSelection()?.isCollapsed === false &&
      host.current &&
      readPaperSelection(host.current)
    ) {
      event.preventDefault();
      replaceSelection(['']);
    } else if (event.key === 'Backspace') {
      backAcrossPage(event);
    }
  };
  function focus() {
    const caret = remember();
    host.current?.focus({ preventScroll: true });
    if (host.current) restorePaperSelection(host.current, caret);
    return remember();
  }

  function format(command: 'heading' | 'bold' | 'italic' | 'underline' | 'break') {
    const caret = focus();
    if (command === 'break') replaceSelection(['', ''], true);
    else if (command === 'heading' && caret) {
      setParagraph(
        'tag',
        blocks.find(({ id }) => id === caret.focus.id)?.tag === 'h2' ? 'p' : 'h2',
      );
    } else if (command !== 'heading') {
      document.execCommand(command);
      readMarks();
    }
  }

  function setParagraph(key: ParagraphOption | 'tag', value: string) {
    const caret = remember();
    const start = blocks.findIndex(({ id }) => id === (caret?.anchor.id ?? selectedId));
    const end = blocks.findIndex(({ id }) => id === (caret?.focus.id ?? selectedId));
    if (start < 0 || end < 0) return;
    const next = blocks.map((block, index): Block => {
      if (block.tag === 'break' || index < Math.min(start, end) || index > Math.max(start, end))
        return block;
      if (key === 'tag') return { ...block, tag: value === 'h2' || value === 'h3' ? value : 'p' };
      return { ...block, format: { ...block.format, [key]: value } };
    });
    save(next, document.activeElement === host.current ? caret : null);
    if (caret) selection.current = caret;
  }

  function setTypeface(key: 'family' | 'size', value: string) {
    const caret = remember();
    if (
      !caret ||
      (caret.anchor.id === caret.focus.id && caret.anchor.offset === caret.focus.offset)
    ) {
      setParagraph(key, value);
      return;
    }
    if (!(PARAGRAPH_OPTIONS[key] as readonly string[]).includes(value)) return;
    const a = blocks.findIndex(({ id }) => id === caret.anchor.id);
    const b = blocks.findIndex(({ id }) => id === caret.focus.id);
    if (a < 0 || b < 0) return;
    const reverse = a > b || (a === b && caret.anchor.offset > caret.focus.offset);
    const start = reverse ? caret.focus : caret.anchor;
    const end = reverse ? caret.anchor : caret.focus;
    const next = blocks.map((block, index) => {
      if (index < Math.min(a, b) || index > Math.max(a, b) || block.tag === 'break') return block;
      const size = htmlText(block.html).length;
      const low = block.id === start.id ? start.offset : 0;
      const high = block.id === end.id ? end.offset : size;
      if (low === high) return block;
      const part = document.createElement('span');
      part.innerHTML = sliceInline(block.html, low, high);
      const attribute = `data-paper-${key}`;
      for (const previous of part.querySelectorAll(`[${attribute}]`))
        previous.removeAttribute(attribute);
      part.setAttribute(attribute, value);
      return {
        ...block,
        html:
          sliceInline(block.html, 0, low) + part.outerHTML + sliceInline(block.html, high, size),
      };
    });
    save(next, null);
    selection.current = caret;
    setInlineType({ ...inlineType, [key]: value });
  }

  function jump(point: PaperPoint, range: number = 0) {
    const at = { anchor: point, focus: { ...point, offset: point.offset + range } };
    origin.current = point;
    restore.current = at;
    selection.current = at;
    setSelectedId(point.id);
    if (host.current) {
      host.current.focus({ preventScroll: true });
      afterLayout();
    }
  }

  /** One undo step. `skip` holds `${block id}:${offset}` of the matches left out (lab-replace.tsx). */
  function replaceAll(query: string, replacement: string, skip: ReadonlySet<string> = new Set()) {
    if (!query) return;
    const next = blocks.map((block) => {
      if (block.tag === 'break') return block;
      const text = htmlText(block.html);
      let start = 0;
      let at = text.indexOf(query);
      if (at === -1) return block;
      let html = '';
      while (at >= 0) {
        if (!skip.has(`${block.id}:${at}`)) {
          html += sliceInline(block.html, start, at) + escapeText(replacement);
          start = at + query.length;
        }
        at = text.indexOf(query, at + query.length);
      }
      return { ...block, html: html + sliceInline(block.html, start, text.length) };
    });
    save(next, null);
  }

  return {
    blocks,
    host,
    viewport,
    origin,
    afterLayout,
    format,
    jump,
    replaceAll,
    /** Puts earlier blocks back as one new undo step (the Toast's Undo after a replace). */
    restore: (previous: Block[]) => save(previous, null),
    setParagraph,
    setTypeface,
    inlineType,
    marks,
    selected: blocks.find(({ id }) => id === selectedId),
    canUndo: undo.current.length > 0,
    canRedo: redo.current.length > 0,
    undo: () => history(false),
    redo: () => history(true),
    events: {
      onInput: (event: React.FormEvent<HTMLDivElement>) => {
        if (!(event.nativeEvent as InputEvent).isComposing) input();
      },
      onCompositionEnd: input,
      onFocus: () => {
        if (host.current && !readPaperSelection(host.current)) {
          const first = host.current.querySelector<HTMLElement>('[data-paper-block]');
          const at = first?.dataset.paperBlock && { id: first.dataset.paperBlock, offset: 0 };
          if (at)
            restorePaperSelection(host.current, selection.current ?? { anchor: at, focus: at });
        }
      },
      onKeyDown: keyDown,
      onBlur: remember,
      onKeyUp: remember,
      onPointerUp: remember,
      onPaste: (event: React.ClipboardEvent<HTMLDivElement>) => {
        event.preventDefault();
        replaceSelection(event.clipboardData.getData('text/plain').split(/\r?\n/));
      },
      onDrop: (event: React.DragEvent<HTMLDivElement>) => event.preventDefault(),
    },
  };
}

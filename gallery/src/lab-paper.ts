export const PARAGRAPH_OPTIONS = {
  family: ['default', 'serif', 'mono'],
  size: ['default', '12', '16', '20', '24', '32'],
  align: ['default', 'center', 'end', 'justify'],
  leading: ['default', '1', '1.5', '2'],
  space: ['default', '0', '0.5', '1.25', '2'],
  indent: ['default', '1', '2', '3'],
  list: ['default', 'bullet', 'number'],
} as const;
export type ParagraphOption = keyof typeof PARAGRAPH_OPTIONS;
export type Block = {
  id: string;
  tag: 'p' | 'h2' | 'h3' | 'break';
  html: string;
  format?: Partial<Record<ParagraphOption, string>>;
};
export type Fragment = Omit<Block, 'tag'> & {
  tag: Exclude<Block['tag'], 'break'>;
  from: number;
  ordinal?: number;
};

function formatAttributes(format: Block['format']) {
  return Object.entries(format ?? {}).flatMap(([key, value]) => {
    const choices = PARAGRAPH_OPTIONS[key as ParagraphOption] as readonly string[] | undefined;
    return value !== 'default' && choices?.includes(value) ? [[`data-paper-${key}`, value]] : [];
  });
}

export function paragraphAttributes(block: Pick<Fragment, 'format' | 'from' | 'ordinal'>) {
  const attrs = formatAttributes(block.format).map(([name, value]) => ` ${name}="${value}"`);
  if (block.from) attrs.push(' data-continuation');
  if (block.ordinal) attrs.push(` data-paper-ordinal="${block.ordinal}."`);
  return attrs.join('');
}

export function htmlText(html: string) {
  const node = document.createElement('div');
  node.innerHTML = html;
  return node.textContent ?? '';
}
export type Sheet = { fragments: Fragment[]; before?: string };
export type PaperPoint = { id: string; offset: number };
export type PaperSelection = { anchor: PaperPoint; focus: PaperPoint };

export function escapeText(text: string) {
  const span = document.createElement('span');
  span.textContent = text;
  return span.innerHTML;
}

export function textAt(element: Node, offset: number) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  let text = walker.nextNode();
  while (text && offset > text.textContent!.length) {
    offset -= text.textContent!.length;
    text = walker.nextNode();
  }
  return text ? { node: text, offset } : { node: element, offset: 0 };
}

function contents(element: HTMLElement, from: number, to: number) {
  let position = 0;
  const copy = (node: Node): Node | null => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      const start = position;
      position += text.length;
      const part = text.slice(Math.max(0, from - start), Math.max(0, to - start));
      return part ? document.createTextNode(part) : null;
    }
    const clone = node.cloneNode(false);
    if (node instanceof HTMLElement && node.tagName === 'BR')
      return from <= position && position < to ? clone : null;
    for (const child of node.childNodes) {
      const part = copy(child);
      if (part) clone.appendChild(part);
    }
    return clone.hasChildNodes() ? clone : null;
  };
  const result = copy(element) as HTMLElement | null;
  return result?.innerHTML ?? '';
}

export function paginate(blocks: readonly Block[], measure: HTMLElement, limit: number) {
  const pages: Sheet[] = [{ fragments: [] }];
  let page = pages[0]!;
  const advance = (before?: string) => {
    page = { fragments: [], before };
    pages.push(page);
    measure.replaceChildren();
  };
  let ordinal = 0;
  for (const block of blocks) {
    ordinal = block.format?.list === 'number' ? ordinal + 1 : 0;
    if (block.tag === 'break') {
      advance(block.id);
      continue;
    }
    const full = document.createElement(block.tag);
    full.innerHTML = block.html;
    const length = full.textContent!.length;
    let from = 0;
    do {
      const line = document.createElement(block.tag);
      for (const [name, value] of formatAttributes(block.format)) line.setAttribute(name, value!);
      if (from) line.setAttribute('data-continuation', '');
      if (ordinal) line.setAttribute('data-paper-ordinal', `${ordinal}.`);
      measure.append(line);
      line.innerHTML = from ? contents(full, from, length) : block.html || '<br>';
      if (measure.scrollHeight <= limit) {
        page.fragments.push({ ...block, tag: block.tag, from, ordinal, html: line.innerHTML });
        break;
      }

      let low = from;
      let high = length;
      while (low + 1 < high) {
        const middle = Math.floor((low + high) / 2);
        line.innerHTML = contents(full, from, middle);
        if (measure.scrollHeight <= limit) low = middle;
        else high = middle;
      }
      if (low === from && page.fragments.length) {
        advance();
        continue;
      }
      if (low === from) low = Math.min(length, from + 1);
      // The browser wraps at a word boundary. Split there rather than duplicating its last line.
      const piece = full.textContent!.slice(from, low);
      const boundary = Array.from(piece.matchAll(/\s+/g)).at(-1);
      if (boundary && boundary.index! > 0) low = from + boundary.index! + boundary[0].length;
      page.fragments.push({
        ...block,
        tag: block.tag,
        from,
        ordinal,
        html: contents(full, from, low),
      });
      from = low;
      if (from < length) advance();
    } while (from < length);
  }
  measure.replaceChildren();
  return pages;
}

export function readPaperSelection(host: HTMLElement): PaperSelection | null {
  const selection = getSelection();
  if (!selection?.anchorNode || !selection.focusNode) return null;
  const point = (node: Node, offset: number) => {
    const element = node instanceof Element ? node : node.parentElement;
    const fragment = element?.closest<HTMLElement>('[data-paper-block]');
    if (!fragment || !host.contains(fragment)) return null;
    const range = document.createRange();
    range.selectNodeContents(fragment);
    range.setEnd(node, offset);
    return {
      id: fragment.dataset.paperBlock!,
      offset: Number(fragment.dataset.from) + range.toString().length,
    };
  };
  const anchor = point(selection.anchorNode, selection.anchorOffset);
  const focus = point(selection.focusNode, selection.focusOffset);
  return anchor && focus ? { anchor, focus } : null;
}

export function restorePaperSelection(host: HTMLElement, saved: PaperSelection | null) {
  if (!saved) return;
  const locate = ({ id, offset }: PaperPoint) => {
    const fragments = host.querySelectorAll<HTMLElement>(`[data-paper-block="${CSS.escape(id)}"]`);
    const fragment = Array.from(fragments)
      .reverse()
      .find((item) => Number(item.dataset.from) <= offset);
    return fragment ? textAt(fragment, offset - Number(fragment.dataset.from)) : null;
  };
  const anchor = locate(saved.anchor);
  const focus = locate(saved.focus);
  if (anchor && focus)
    getSelection()?.setBaseAndExtent(anchor.node, anchor.offset, focus.node, focus.offset);
}

export function sliceInline(html: string, from: number, to: number) {
  const element = document.createElement('div');
  element.innerHTML = html;
  return contents(element, from, to);
}

export function splitBlock(block: Block, offset: number) {
  const element = document.createElement('div');
  element.innerHTML = block.html;
  return [
    contents(element, 0, offset),
    contents(element, offset, element.textContent!.length),
  ] as const;
}

export function cleanInline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return escapeText(node.textContent ?? '');
  if (!(node instanceof HTMLElement)) return '';
  if (node.tagName === 'BR') return '<br>';
  const inner = Array.from(node.childNodes, cleanInline).join('');
  if (node.tagName === 'B' || node.tagName === 'STRONG') return `<b>${inner}</b>`;
  if (node.tagName === 'I' || node.tagName === 'EM') return `<i>${inner}</i>`;
  if (node.tagName === 'U') return `<u>${inner}</u>`;
  if (node.tagName === 'SPAN') {
    const marks = ['family', 'size'].flatMap((key) => {
      const value = node.getAttribute(`data-paper-${key}`);
      return value &&
        (PARAGRAPH_OPTIONS[key as 'family' | 'size'] as readonly string[]).includes(value)
        ? [` data-paper-${key}="${value}"`]
        : [];
    });
    if (marks.length) return `<span${marks.join('')}>${inner}</span>`;
  }
  return inner;
}

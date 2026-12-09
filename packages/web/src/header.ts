/**
 * The scroll behaviour of the header (LUN-18.3, LUN-18.8), added to a header that already works: `data-scroll` names it
 * (`hide`, `condense`, `float`; `static` or none does nothing). The module sets `data-ready` once it runs, which is when the
 * header stays at the top; `data-scrolled` while the page is not at its top; and for `hide` `data-hidden` while the reader scrolls
 * down, taken away at the first move up (a move of a few pixels is not one). Returns the function that takes it away again.
 */
const STEP = 4;

export function initHeader(header: HTMLElement): () => void {
  const mode = header.dataset.scroll;
  if (!mode || mode === 'static') return () => undefined;

  let last = window.scrollY;
  let waiting = false;
  const update = () => {
    waiting = false;
    const y = Math.max(window.scrollY, 0);
    header.toggleAttribute('data-scrolled', y > 0);
    if (mode === 'hide' && Math.abs(y - last) >= STEP) {
      header.toggleAttribute('data-hidden', y > last && y > header.offsetHeight);
      last = y;
    }
    if (y === 0) header.removeAttribute('data-hidden');
  };
  const onScroll = () => {
    if (waiting) return;
    waiting = true;
    window.requestAnimationFrame(update);
  };
  header.setAttribute('data-ready', '');
  window.addEventListener('scroll', onScroll, { passive: true });
  update();

  return () => {
    window.removeEventListener('scroll', onScroll);
    header.removeAttribute('data-ready');
    header.removeAttribute('data-scrolled');
    header.removeAttribute('data-hidden');
  };
}

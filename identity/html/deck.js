// The deck's frame (identity/html/deck.css): scales the slides to the window, steps through them with the keys, fills the
// chapter links of an opener, and shows the 12-column grid with G. No dependency.
(() => {
  const chapters = [
    ['01', 'Foundation'], ['02', 'Interaction'], ['03', 'Typography'], ['04', 'Color'], ['05', 'Form'], ['06', 'Material'],
    ['07', 'Space'], ['08', 'Imagery'], ['09', 'Motion'], ['10', 'Time'], ['11', 'Components'], ['12', 'Shell'],
    ['13', 'Rules'], ['14', 'Anti-LUN'], ['15', 'Examples'], ['16', 'Proof'], ['17', 'Desktop-profile'], ['18', 'Web-profile'],
  ];
  const scale = () =>
    document.documentElement.style.setProperty(
      '--deck-scale',
      String(Math.min(window.innerWidth / 1920, window.innerHeight / 1080)),
    );
  const slides = () => [...document.querySelectorAll('main.deck > section')];
  const step = (by) => {
    const all = slides();
    const at = all.findIndex((slide) => slide.getBoundingClientRect().bottom > 1);
    all[Math.min(Math.max(at + by, 0), all.length - 1)]?.scrollIntoView();
  };
  const start = () => {
    scale();
    document.querySelectorAll('nav[data-ch]').forEach((nav) => {
      nav.innerHTML = chapters
        .map(
          ([no, name]) =>
            `<a href="./${no}-${name}.html" title="${name}"${no === nav.dataset.ch ? ' aria-current="page"' : ''}>${no}</a>`,
        )
        .join('');
    });
  };
  window.addEventListener('resize', scale);
  window.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || /input|textarea|select/i.test(event.target?.tagName ?? '')) return;
    if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(event.key)) (event.preventDefault(), step(1));
    else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(event.key)) (event.preventDefault(), step(-1));
    else if (event.key === 'g' || event.key === 'G') document.body.classList.toggle('grid-on');
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

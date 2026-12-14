import { useEffect, useState } from 'react';

/** Whether a row that scrolls sideways has more behind either edge. `slack` is room at the end that is not an item. */
export function useMore(row: () => HTMLElement, slack: number, count: number) {
  const [over, setOver] = useState({ left: false, right: false });
  useEffect(() => {
    const element = row();
    const measure = () => {
      const left = element.scrollLeft > 1;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - slack;
      setOver((now) => (now.left === left && now.right === right ? now : { left, right }));
    };
    // React Aria draws the items after this component, and the card opens from nothing: the sizes are watched.
    const sizes = new ResizeObserver(measure);
    sizes.observe(element);
    if (element.firstElementChild) sizes.observe(element.firstElementChild);
    element.addEventListener('scroll', measure, { passive: true });
    return () => {
      sizes.disconnect();
      element.removeEventListener('scroll', measure);
    };
  }, [count]);
  return over;
}

import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Something grows or goes back from the height it had, as a disclosure does (`--dur-reveal`, `--ease-std`), and what it then
 * holds resolves by opacity `--dur-state` later (LUN-9.9). Under reduced motion it changes at once (LUN-9.3).
 */
export function disclose(element: HTMLElement, from: number, content: HTMLElement = element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const token = (name: string) => getComputedStyle(element).getPropertyValue(name).trim();
  const time = (name: string) => parseFloat(token(name)) * (token(name).endsWith('ms') ? 1 : 1000);
  const easing = token('--ease-std');
  const duration = time('--dur-reveal');
  element.style.height = `${from}px`;
  // Started at once, so that the new content is never seen before it resolves.
  content.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration,
    easing,
    delay: time('--dur-state'),
    fill: 'backwards',
  });
  // What is held is drawn a moment after React: the height to reach is read then.
  requestAnimationFrame(() => {
    element.style.height = '';
    element.animate([{ height: `${from}px` }, { height: `${element.offsetHeight}px` }], {
      duration,
      easing,
    });
  });
}

/**
 * The card grows or shrinks to another kind of content (a list, a conversation) as a disclosure does. Within one kind
 * nothing moves.
 */
export function useChangeOfFace(
  card: { current: HTMLDivElement | null },
  content: { current: HTMLDivElement | null },
  face: string,
) {
  const last = useRef({ face, height: 0 });
  useEffect(() => {
    const sizes = new ResizeObserver(() => {
      last.current.height = card.current!.offsetHeight;
    });
    sizes.observe(card.current!);
    return () => sizes.disconnect();
  }, []);
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { face, height: before.height };
    if (before.face !== face && face !== 'none' && before.face !== 'none')
      disclose(card.current!, before.height, content.current!);
  }, [face]);
}

import { useEffect, useLayoutEffect, useRef } from 'react';
import { duration } from './duration';

/**
 * Something grows or goes back from the height it had, as a disclosure does (`--dur-reveal`, `--ease-std`), and what it then
 * holds resolves by opacity `--dur-state` later (LUN-9.9). Under reduced motion it changes at once (LUN-9.3).
 */
export function disclose(element: HTMLElement, from: number, content: HTMLElement = element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const easing = getComputedStyle(element).getPropertyValue('--ease-std').trim();
  const reveal = duration(element, '--dur-reveal');
  element.style.height = `${from}px`;
  // An element that shows what stands beyond it at rest (the Ask card, for its handle) clips while its height moves.
  element.style.overflow = 'hidden';
  // Started at once, so that the new content is never seen before it resolves.
  content.animate([{ opacity: 0 }, { opacity: 1 }], {
    duration: reveal,
    easing,
    delay: duration(element, '--dur-state'),
    fill: 'backwards',
  });
  // What is held is drawn a moment after React: the height to reach is read then.
  requestAnimationFrame(() => {
    element.style.height = '';
    element.animate([{ height: `${from}px` }, { height: `${element.offsetHeight}px` }], {
      duration: reveal,
      easing,
    }).onfinish = () => (element.style.overflow = '');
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

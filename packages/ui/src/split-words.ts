import { createContext, useContext } from 'react';

/** "Resize {pane}" in the user's language; the shell provides it. Without a provider the splitter carries the pane's name alone. */
export const SplitWords = createContext<string | null>(null);

export function useSplitLabel(pane: string): string {
  const words = useContext(SplitWords);
  return words ? words.replace('{pane}', pane) : pane;
}

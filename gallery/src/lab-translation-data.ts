export type Term = {
  source: string;
  de: string;
  fr: string;
  note: string;
  approved: boolean;
};

export const TERMS: Term[] = [
  {
    source: 'mooring line',
    de: 'Festmacherleine',
    fr: 'amarre',
    note: 'A line that secures a boat to a berth.',
    approved: true,
  },
  {
    source: 'quay',
    de: 'Kai',
    fr: 'quai',
    note: 'A landing where vessels can berth.',
    approved: true,
  },
  {
    source: 'fairlead',
    de: 'Seilführung',
    fr: 'chaumard',
    note: 'A fitting that guides a line as it changes direction.',
    approved: true,
  },
  {
    source: 'tide board',
    de: 'Gezeitentafel',
    fr: 'tableau des marées',
    note: 'Board displaying local tide information.',
    approved: false,
  },
];

export type Memory = { source: string; de: string; fr: string; origin: string };
export const MEMORY: Memory[] = [
  {
    source: 'Secure the mooring line before the crew steps onto the quay.',
    de: 'Die Festmacherleine sichern, bevor die Mannschaft den Kai betritt.',
    fr: 'Fixer l’amarre avant que l’équipage descende sur le quai.',
    origin: 'Harbor maintenance guide',
  },
  {
    source: 'Check the mooring line and record any signs of wear.',
    de: 'Die Festmacherleine prüfen und Abnutzungserscheinungen dokumentieren.',
    fr: 'Vérifier l’amarre et noter les signes d’usure.',
    origin: 'Safety checklist',
  },
  {
    source: 'Release the mooring line after the harbor signal clears.',
    de: 'Die Festmacherleine lösen, sobald das Hafensignal freie Fahrt meldet.',
    fr: 'Larguer l’amarre quand le signal du port indique la voie libre.',
    origin: 'Departure checklist',
  },
];
const tokens = (text: string) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);

export function score(source: string, reference: string) {
  const normalize = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();
  if (normalize(source) === normalize(reference)) return 100;
  const first = tokens(source);
  const second = tokens(reference);
  return Math.min(
    99,
    Math.round(
      (200 * [...first].filter((word) => second.has(word)).length) /
        (first.size + second.size || 1),
    ),
  );
}

export function checks(source: string, target: string, terms: Term[], language: 'de' | 'fr') {
  if (!target.trim()) return [];
  const issues: string[] = [];
  const numbers = (text: string) => (text.match(/\d+(?:[.,]\d+)?/g) ?? []).sort().join('|');
  const placeholders = (text: string) => (text.match(/\{[^{}]+\}|%[sd]/g) ?? []).sort().join('|');
  if (numbers(source) !== numbers(target)) issues.push('Numbers differ from source');
  if (placeholders(source) !== placeholders(target)) issues.push('Placeholders differ from source');
  if (/[.!?]$/.exec(source.trim())?.[0] !== /[.!?]$/.exec(target.trim())?.[0])
    issues.push('Ending punctuation differs');
  if (target.length > source.length * 1.6) issues.push('Target is over 60% longer than source');
  for (const term of terms)
    if (
      term.approved &&
      term[language] &&
      source.toLowerCase().includes(term.source.toLowerCase()) &&
      !target.toLowerCase().includes(term[language].toLowerCase())
    )
      issues.push(`Check approved term “${term[language]}”`);
  return issues;
}

import { lucideLookIcons } from '../../icons/lucide-look-icons';

/** Every icon a look can use, sorted. */
export const lookIconNames: readonly string[] = Object.keys(lucideLookIcons);

/** Search words that point at icons by meaning. Keys are lowercase single words. */
export const lookIconSynonyms: Readonly<Record<string, readonly string[]>> = {
  law: ['scale', 'gavel', 'landmark'],
  legal: ['scale', 'gavel', 'landmark'],
  money: ['wallet', 'banknote', 'coins', 'piggy-bank'],
  finance: ['wallet', 'banknote', 'coins', 'piggy-bank'],
  marketing: ['megaphone', 'share-2', 'at-sign'],
  social: ['megaphone', 'share-2', 'at-sign'],
  design: ['palette', 'pen-tool', 'brush'],
  code: ['code', 'terminal', 'git-branch'],
  dev: ['code', 'terminal', 'git-branch'],
  tax: ['calculator', 'receipt'],
  ops: ['workflow', 'settings-2'],
  health: ['heart-pulse', 'stethoscope'],
  docs: ['folder-open', 'file-text'],
  people: ['users'],
  hr: ['users'],
  sales: ['handshake', 'briefcase'],
  data: ['chart-line', 'database'],
  support: ['headphones'],
  research: ['flask-conical', 'search'],
};

/** A short starting row for the "Suggested" group. */
export const lookIconSuggested: readonly string[] = [
  'code', 'pen-tool', 'palette', 'megaphone', 'scale', 'wallet', 'calculator', 'chart-line', 'users', 'wrench', 'book-open', 'shield-check', 'briefcase', 'search', 'flask-conical', 'headphones',
];

const words = (text: string): string[] => text.toLowerCase().split(/[\s_-]+/).filter(Boolean);

/**
 * Icons for a search text, best first: the targets of a synonym word, then names with a part equal to every word, then names
 * with a part starting with every word. An empty text gives every name. Each name appears once.
 */
export function searchLookIcons(query: string, names: readonly string[] = lookIconNames): string[] {
  const q = words(query);
  if (q.length === 0) return [...names];
  const pool = new Set(names);
  const out = new Set<string>();
  for (const w of q) for (const n of lookIconSynonyms[w] ?? []) if (pool.has(n)) out.add(n);
  const exact: string[] = [];
  const prefix: string[] = [];
  for (const name of names) {
    const parts = name.split('-');
    if (q.every((w) => parts.includes(w))) exact.push(name);
    else if (q.every((w) => parts.some((p) => p.startsWith(w)))) prefix.push(name);
  }
  for (const n of [...exact, ...prefix]) out.add(n);
  return [...out];
}

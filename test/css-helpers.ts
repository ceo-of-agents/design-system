import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const readSrc = (path: string) => readFileSync(join(__dirname, '../src', path), 'utf8');

/** The declarations of the rule whose selector is exactly `selector`. */
export function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1] ?? '';
}

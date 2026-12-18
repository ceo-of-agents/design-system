import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const source = readFileSync(join(__dirname, 'Logo.tsx'), 'utf8');
const hexes = (text: string) => [...new Set(text.match(/#[0-9A-Fa-f]{6}\b/g) ?? [])].sort();

describe('Logo mark colours', () => {
  it('uses only the teal, violet and connector brand colours', () => {
    expect(hexes(source)).toEqual(['#2DD4BF', '#64748B', '#A78BFA']);
  });

  it('paints each part with its brand colour', () => {
    expect(source).toContain('<g stroke="#64748B" strokeWidth="24">');
    expect(source).toContain('<g stroke="#2DD4BF" strokeWidth="24">');
    expect(source).toContain('<circle cx="512" cy="496" r="62" fill="#2DD4BF" stroke="none" />');
    expect(source).toContain('<circle cx="512" cy="300" r="62" fill="#A78BFA" stroke="none" />');
  });
});

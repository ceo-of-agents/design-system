import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tokens } from '../src/tokens';

const asset = (name: string) => readFileSync(join(__dirname, '../assets', name), 'utf8');

describe('Storybook brand assets', () => {
  it.each(['logo-mark.svg', 'logo-tile.svg'])('%s carries no title, description, comment or metadata', (name) => {
    const svg = asset(name);
    expect(svg).not.toMatch(/<title|<desc|<!--|<metadata|aria-labelledby/);
  });

  it('the tile paints the flat mark on the light ink token, never recoloured', () => {
    const tile = asset('logo-tile.svg');
    expect(tile).toContain(`fill="${tokens.color.action.primary.bg.default.light}"`);
    for (const colour of ['#64748B', '#2DD4BF', '#A78BFA']) {
      expect(asset('logo-mark.svg')).toContain(colour);
      expect(tile).toContain(colour);
    }
  });
});

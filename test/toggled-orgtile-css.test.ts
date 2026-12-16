import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts: jsdom does not paint, so these prove which selectors and tokens are declared. */
describe('IconButton toggled styling (stylesheet contract)', () => {
  const css = readSrc('components/IconButton/IconButton.css');

  it('styles aria-pressed only on the ghost variant', () => {
    const body = rule(css, '.ds-icon-button--ghost[aria-pressed="true"]');
    expect(body).toContain('--_bg: var(--color-bg-selected)');
    expect(body).toContain('--_bg-hover: var(--color-bg-soft-hover)');
    expect(body).toContain('--_bg-pressed: var(--color-bg-soft-pressed)');
    const pressedSelectors = [...css.matchAll(/^([^{}\n]*aria-pressed[^{}\n]*)\{/gm)].map((m) => m[1]?.trim());
    expect(pressedSelectors).toEqual(['.ds-icon-button--ghost[aria-pressed="true"]']);
  });
});

describe('OrgTile radius (stylesheet contract)', () => {
  const css = readSrc('components/Avatar/OrgTile.css');

  it('the 40 px tile, its avatar and the add tile use radius.md (12)', () => {
    expect(rule(css, '.ds-org-tile__tile')).toContain('border-radius: var(--radius-md)');
    expect(rule(css, '.ds-org-tile__plus')).toContain('border-radius: var(--radius-md)');
    expect(rule(css, '.ds-org-tile .ds-avatar--org.ds-avatar--40')).toContain('--_radius: var(--radius-md)');
    expect(css).not.toContain('--radius-avatar-40');
  });

  it('a standalone 40 px avatar keeps radius.avatar.40 (8)', () => {
    expect(rule(readSrc('components/Avatar/Avatar.css'), '.ds-avatar--org.ds-avatar--40')).toContain('var(--radius-avatar-40)');
  });
});

import { readSrc, rule } from './css-helpers';

/** Stylesheet contract: jsdom does not lay out, so this proves what gives way first in a narrow top bar. */
describe('TopBar status text', () => {
  const css = readSrc('components/TopBar/TopBar.css');

  it('gives the right group what the org name leaves, up to its content, in every state', () => {
    const body = rule(css, '.ds-topbar__right');
    expect(body).toContain('flex: 1 1 0');
    expect(body).toContain('max-width: max-content');
  });

  it('lets only the texts shrink, down to nothing', () => {
    expect(css).toContain('.ds-topbar__right > :not(.ds-topbar__plugin),\n.ds-topbar__plugin > :not(.ds-topbar__plugin-text) { flex: none; }');
    expect(rule(css, '.ds-topbar__plugin-text')).toContain('grid-template-columns: minmax(0, max-content)');
    const message = rule(css, '.ds-topbar__message');
    expect(message).toContain('min-width: 0');
    expect(message).toContain('text-overflow: ellipsis');
  });

  it('keeps the icon in a column of its own', () => {
    expect(rule(css, '.ds-topbar__plugin-text:has(> .ds-topbar__message:not(:first-child))')).toContain('grid-template-columns: auto minmax(0, max-content)');
  });

  it('cuts a text without an error before an error in the other slot', () => {
    expect(rule(css, '.ds-topbar__right.has-error > .ds-topbar__plugin:not(.is-error)')).toContain('flex-shrink: 1000000');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts: jsdom does not lay out, so these prove what keeps the request readable and the buttons in reach. */
describe('PermissionCard stylesheet contract', () => {
  const css = readSrc('components/PermissionCard/PermissionCard.css');

  it('the code block has a height limit from its token and scrolls inside', () => {
    const body = rule(css, '.ds-permission-code__block');
    expect(body).toContain('max-height: var(--size-code-max-height)');
    expect(body).toContain('overflow-y: auto');
    expect(body).toContain('direction: ltr');
    const tokens = JSON.parse(readFileSync(join(__dirname, '../tokens/semantic.json'), 'utf8'));
    expect(tokens.size.code['max-height'].$value).toBe('{dimension.240}');
  });

  it.each(['.ds-permission-code__text', '.ds-permission-card__text code'])('%s wraps anywhere, keeps spaces, is isolated and has no ligatures', (selector) => {
    const body = rule(css, selector);
    expect(body).toContain('white-space: pre-wrap');
    expect(body).toContain('overflow-wrap: anywhere');
    expect(body).toContain('unicode-bidi: isolate');
    expect(body).toContain('font-variant-ligatures: none');
    expect(body).toContain('font-feature-settings: "calt" 0');
  });

  it('a part is its own isolated line with a hanging indent', () => {
    const body = rule(css, '.ds-permission-code__line');
    expect(body).toContain('display: block');
    expect(body).toContain('unicode-bidi: isolate');
    expect(body).toContain('padding-inline-start: var(--space-16)');
    expect(body).toContain('text-indent: calc(-1 * var(--space-16))');
  });

  it('nothing is cut with an ellipsis, clamped or scrolled sideways', () => {
    expect(css).not.toMatch(/text-overflow|line-clamp|overflow-x|white-space: nowrap/);
  });

  it('keeps a border on the card and the block with increased contrast and forced colours', () => {
    expect(css).toMatch(
      /@media \(prefers-contrast: more\), \(forced-colors: active\) \{\s*\.ds-permission-card,\s*\.ds-permission-code__block \{ border: var\(--border-width-hairline\) solid var\(--color-border-control\); \}/,
    );
  });
});

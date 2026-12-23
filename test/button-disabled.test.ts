import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readSrc, rule } from './css-helpers';

const buttonCss = readSrc('components/Button/Button.css');
const tokensCss = readFileSync(join(__dirname, '../dist/tokens.css'), 'utf8');

/**
 * jsdom does not resolve custom properties through the cascade, so these tests read the stylesheet itself:
 * they prove the declared contract (which tokens a disabled button points at, and that the token set defines
 * them), not the painted pixels.
 */
describe('Button disabled styling (stylesheet contract)', () => {
  it('points every variant at the disabled tokens, with no opacity', () => {
    const body = rule(buttonCss, '.ds-button:disabled');
    expect(body).toContain('--_bg: var(--color-action-disabled-bg)');
    expect(body).toContain('--_fg: var(--color-action-disabled-fg)');
    expect(body).toContain('cursor: default');
    expect(buttonCss).not.toMatch(/opacity\s*:/);
  });

  it('keeps the ghost transparent, with the disabled label colour', () => {
    const body = rule(buttonCss, '.ds-button--ghost:disabled');
    expect(body).toContain('--_bg: var(--color-action-ghost-bg)');
    expect(body).not.toContain('--_fg:');
  });

  it('has no descendant disabled selector that can never match', () => {
    expect(buttonCss).not.toMatch(/\.ds-button--sm\s+\.ds-button--ghost/);
  });

  it('the disabled rule out-ranks the variant rules (class + pseudo-class against one class)', () => {
    expect(buttonCss.indexOf('.ds-button:disabled')).toBeGreaterThan(buttonCss.indexOf('.ds-button--danger {'));
    // The variants set their colours with a single-class selector; `:disabled` adds a second.
    for (const variant of ['primary', 'ghost', 'destructive', 'danger']) {
      expect(buttonCss).toMatch(new RegExp(`\\n\\.ds-button--${variant} \\{`));
    }
  });

  it('defines the disabled tokens', () => {
    const start = tokensCss.indexOf(':root {');
    expect(start).toBeGreaterThanOrEqual(0);
    const body = tokensCss.slice(start, tokensCss.indexOf('}', start));
    expect(body).toMatch(/--color-action-disabled-bg:\s*\S+/);
    expect(body).toMatch(/--color-action-disabled-fg:\s*\S+/);
  });
});

describe('Button aria-disabled styling (stylesheet contract)', () => {
  it('shares the disabled rules, and leaves a loading button its loading look', () => {
    expect(buttonCss).toContain('.ds-button[aria-disabled="true"]:not([aria-busy="true"]),\n.ds-button:disabled {');
    expect(buttonCss).toContain('.ds-button--ghost[aria-disabled="true"]:not([aria-busy="true"]),\n.ds-button--ghost:disabled {');
  });
});

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const buttonCss = readFileSync(join(__dirname, '../src/components/Button/Button.css'), 'utf8');
const tokensCss = readFileSync(join(__dirname, '../dist/tokens.css'), 'utf8');

/** The declarations of the rule whose selector is exactly `selector`. */
function rule(css: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|\\})\\s*${escaped}\\s*\\{([^}]*)\\}`, 'm').exec(css);
  if (!match) throw new Error(`no rule for ${selector}`);
  return match[1] ?? '';
}

/**
 * jsdom does not resolve custom properties through the cascade, so these tests read the stylesheet itself:
 * they prove the declared contract (which tokens a disabled button points at, and that both themes define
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

  it('defines the disabled tokens in both themes', () => {
    const themes = [':root,\n[data-theme="light"]', '[data-theme="dark"]'];
    for (const theme of themes) {
      const start = tokensCss.indexOf(theme);
      expect(start).toBeGreaterThanOrEqual(0);
      const body = tokensCss.slice(start, tokensCss.indexOf('}', start));
      expect(body).toMatch(/--color-action-disabled-bg:\s*\S+/);
      expect(body).toMatch(/--color-action-disabled-fg:\s*\S+/);
    }
  });
});

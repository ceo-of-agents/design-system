import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts: jsdom does not paint, so these prove which selectors and tokens are declared. */
describe('Avatar edge and department icon (stylesheet contract)', () => {
  const css = readSrc('components/Avatar/Avatar.css');

  it('every avatar kind carries the 1 px avatar border', () => {
    expect(rule(css, '.ds-avatar')).toContain('border: var(--border-width-hairline) solid var(--color-avatar-border)');
    // No kind switches the border off or recolours it, except the org tile, which keeps its edge hairline.
    expect(rule(css, '.ds-avatar--cos')).not.toContain('border');
    expect(rule(css, '.ds-avatar--department')).not.toContain('border');
    expect(css).toMatch(/\.ds-avatar--org \{[^}]*border: var\(--border-width-hairline\) solid var\(--color-border-edge\)/);
  });

  it('the 96 px department icon is 40 px', () => {
    const body = rule(css, '.ds-avatar__icon--96');
    expect(body).toContain('width: var(--size-avatar-40)');
    expect(body).toContain('height: var(--size-avatar-40)');
  });
});

describe('Button small and icon-start (stylesheet contract)', () => {
  const css = readSrc('components/Button/Button.css');

  it('the small size gaps by space.4', () => {
    expect(rule(css, '.ds-button--sm')).toContain('gap: var(--space-4)');
  });

  it('a leading icon trims the left padding, after the size rule so it wins', () => {
    expect(rule(css, '.ds-button--icon-start')).toContain('padding-left: var(--space-12)');
    expect(rule(css, '.ds-button--sm.ds-button--icon-start')).toContain('padding-left: var(--space-8)');
    expect(css.indexOf('.ds-button--icon-start {')).toBeGreaterThan(css.indexOf('.ds-button--sm {'));
  });
});

describe('Menu radio item with a description (stylesheet contract)', () => {
  const css = readSrc('components/Menu/Menu.css');

  it('its label uses ui-strong, and no other menu label does', () => {
    const body = rule(css, '.ds-menu__item--rich[role="menuitemradio"] .ds-menu__label');
    expect(body).toContain('font: var(--font-ui-strong)');
    expect(body).toContain('letter-spacing: var(--tracking-ui-strong)');
    expect(css.match(/var\(--font-ui-strong\)/g)).toHaveLength(1);
  });
});

describe('Filter chip selected (stylesheet contract)', () => {
  const css = readSrc('components/Chip/Chip.css');

  it('hover and pressed never apply to a selected chip', () => {
    const rules = [...css.matchAll(/([^{}]*(?::hover|:active|\.is-hover|\.is-pressed)[^{}]*)\{/g)].flatMap((m) =>
      (m[1] ?? '').split(',').map((s) => s.trim()).filter((s) => s.startsWith('.ds-chip--filter')),
    );
    expect(rules.length).toBeGreaterThanOrEqual(4);
    for (const selector of rules) expect(selector).toContain(':not([aria-pressed="true"])');
  });
});

describe('Code font ligatures (stylesheet contract)', () => {
  const off = /font-variant-ligatures: none; ?font-feature-settings: "calt" 0|font-variant-ligatures: none;\s*font-feature-settings: "calt" 0/;
  it('the shared code rule and the code surfaces turn ligatures off', () => {
    expect(rule(readSrc('base.css'), 'code,\npre,\nkbd,\nsamp,\n.ds-input--code')).toMatch(off);
    expect(rule(readSrc('components/CommandBox/CommandBox.css'), '.ds-command-box__code')).toMatch(off);
    expect(rule(readSrc('components/MarkdownBody/MarkdownBody.css'), '.ds-markdown code')).toMatch(off);
    expect(rule(readSrc('components/SkillDetail/SkillDetail.css'), '.ds-skill .ds-skill__editor')).toMatch(off);
  });
});

describe('Timeline search and settings breakpoint (stylesheet contract)', () => {
  it('the timeline search field is size.search.timeline high', () => {
    expect(rule(readSrc('components/Timeline/Timeline.css'), '.ds-tl-panel__search .ds-input')).toContain('height: var(--size-search-timeline)');
  });
  it('the literal settings container query names its token', () => {
    expect(readSrc('components/SettingsPanel/SettingsPanel.css')).toContain('size.breakpoint.settings-compact');
  });
});

describe('MarkdownBody headings (stylesheet contract)', () => {
  const css = readSrc('components/MarkdownBody/MarkdownBody.css');

  it.each(['h1', 'h2', 'h3', 'h4'])('%s has its own margin and line height from tokens', (h) => {
    const body = rule(css, h === 'h4' ? '.ds-markdown h4,\n.ds-markdown h5,\n.ds-markdown h6' : `.ds-markdown ${h}`);
    expect(body).toMatch(/margin: var\(--_h\d?-top, var\(--space-\d+\)\) 0 var\(--_h-bottom, var\(--space-\d+\)\)/);
    expect(body).toMatch(/font: var\(--font-[a-z-]+\)/); // the font shorthand carries the line height
  });

  it('a first heading has no top margin, and a table followed by h1 keeps a gap', () => {
    expect(css).toMatch(/\.ds-markdown > h1:first-child[\s\S]*?\{ margin-top: 0; \}/);
    expect(rule(css, '.ds-markdown h1')).toContain('var(--space-24)');
  });

  it('chat messages shrink the heading margins with the same properties', () => {
    const body = rule(css, '.ds-chat-message .ds-markdown');
    expect(body).toContain('--_h1-top: var(--space-16)');
    expect(body).toContain('--_h-bottom: var(--space-4)');
  });
});

describe('Quiet select sizing (stylesheet contract)', () => {
  const css = readSrc('components/Select/Select.css');

  it('sizes to its label, with a fixed token gap before the chevron', () => {
    const body = rule(css, '.ds-select--quiet .ds-select__control');
    expect(body).toContain('field-sizing: content');
    expect(body).toContain('width: auto');
    expect(body).toContain('padding: 0 calc(var(--space-8) + var(--space-12) + var(--space-4)) 0 var(--space-8)');
  });
});

describe('Skill content toggle (stylesheet contract)', () => {
  it('pulls the ghost button left by its padding so the label meets the heading edge', () => {
    expect(rule(readSrc('components/SkillDetail/SkillDetail.css'), '.ds-skill__row.ds-skill__toggle')).toContain('margin-inline-start: calc(-1 * var(--space-16))');
  });
});

describe('Skill reset leaves nested Markdown alone (stylesheet contract)', () => {
  const css = readSrc('components/SkillDetail/SkillDetail.css');

  it('resets paragraph and list margins only outside a .ds-markdown body', () => {
    expect(rule(css, '.ds-skill :where(p, ul):not(.ds-markdown *)')).toContain('margin: 0');
    expect(rule(css, '.ds-skill ul:not(.ds-markdown *)')).toContain('padding-inline-start');
    expect(css).not.toMatch(/\.ds-skill p, \.ds-skill ul \{/);
  });
});

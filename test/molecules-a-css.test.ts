import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for the group A molecules: jsdom does not paint, so these prove which tokens are declared. */
const files = {
  tabs: readSrc('components/Tabs/Tabs.css'),
  field: readSrc('components/FormField/FormField.css'),
  setting: readSrc('components/SettingsRow/SettingsRow.css'),
  option: readSrc('components/OptionRow/OptionRow.css'),
  panel: readSrc('components/PanelSection/PanelSection.css'),
  timeline: readSrc('components/TimelineRow/TimelineRow.css'),
};

describe('group A molecules: colour and shadow rules', () => {
  it('never use violet, teal or an overlay shadow (the busy dot and the badge are atoms)', () => {
    for (const [name, css] of Object.entries(files)) {
      expect(css, name).not.toMatch(/--color-you-|--color-live-|--shadow-(sm|lg)|--color-bg-overlay/);
    }
  });

  it('status hues appear only in the field error', () => {
    for (const [name, css] of Object.entries(files)) {
      if (name === 'field') continue;
      expect(css, name).not.toMatch(/--color-status-/);
    }
    expect(rule(files.field, '.ds-field__error')).toContain('color: var(--color-status-danger-fg)');
    expect(rule(files.field, '.ds-field__error-icon')).toContain('color: var(--color-status-danger-icon)');
    expect(rule(files.field, '.ds-field__label')).not.toContain('status');
  });

  it('use semantic tokens only', () => {
    for (const [name, css] of Object.entries(files)) expect(css, name).not.toContain('--p-');
  });
});

describe('Tabs (stylesheet contract)', () => {
  it('gaps: conversation space.4, underline space.24, list border.width.ring', () => {
    expect(rule(files.tabs, '.ds-tabs--conversation')).toContain('gap: var(--space-4)');
    expect(rule(files.tabs, '.ds-tabs--underline')).toContain('gap: var(--space-24)');
    expect(rule(files.tabs, '.ds-tabs--list')).toContain('gap: var(--border-width-ring)');
  });

  it('sizes: conversation control.sm and tab min and max; underline and list control.md', () => {
    const wrap = rule(files.tabs, '.ds-tab-wrap');
    expect(wrap).toContain('min-width: var(--size-tab-min)');
    expect(wrap).toContain('max-width: var(--size-tab-max)');
    expect(wrap).toContain('height: var(--size-control-sm)');
    expect(rule(files.tabs, '.ds-tab--underline')).toContain('height: var(--size-control-md)');
    expect(rule(files.tabs, '.ds-tab--list')).toContain('height: var(--size-control-md)');
  });

  it('radius: capsule for conversation, md for list, xs on the underline focus', () => {
    expect(rule(files.tabs, '.ds-tab--conversation')).toContain('border-radius: var(--radius-capsule)');
    expect(rule(files.tabs, '.ds-tab--list')).toContain('border-radius: var(--radius-md)');
    expect(rule(files.tabs, '.ds-tab--underline')).toContain('border-radius: var(--radius-xs)');
  });

  it('the underline bar is a 2 px ink bar over the list hairline', () => {
    expect(rule(files.tabs, '.ds-tabs--underline')).toContain('border-bottom: var(--border-width-hairline) solid var(--color-border-separator)');
    const bar = rule(files.tabs, '.ds-tab--underline::after');
    expect(bar).toContain('height: var(--border-width-ring)');
    expect(bar).toContain('background: var(--color-text-primary)');
  });

  it('selected is text.primary plus strong weight, on a soft fill for conversation and list', () => {
    const selected = rule(files.tabs, '.ds-tab[aria-selected="true"]');
    expect(selected).toContain('color: var(--color-text-primary)');
    expect(selected).toContain('font-weight: var(--font-weight-strong)');
  });
});

describe('Settings row (stylesheet contract)', () => {
  it('has a minimum height of control.md plus space.40, padding space.16 and a gap of space.24', () => {
    const row = rule(files.setting, '.ds-setting');
    expect(row).toContain('min-height: calc(var(--size-control-md) + var(--space-40))');
    expect(row).toContain('padding: var(--space-16) 0');
    expect(row).toContain('column-gap: var(--space-24)');
    expect(row).toContain('grid-template-columns: minmax(0, 1fr) auto');
  });

  it('draws one hairline between every row, never a box, and does not react to hover', () => {
    expect(rule(files.setting, '.ds-setting + .ds-setting')).toContain('border-top: var(--border-width-hairline) solid var(--color-border-separator)');
    expect(files.setting).not.toMatch(/:hover/);
    expect(rule(files.setting, '.ds-settings-group')).not.toMatch(/border:|box-shadow|background/);
  });

  it('keeps the control on the right edge; only the stacked variant moves it under the label', () => {
    expect(rule(files.setting, '.ds-setting__controls')).toContain('justify-content: flex-end');
    expect(rule(files.setting, '.ds-setting--stacked')).toContain('grid-template-columns: minmax(0, 1fr)');
  });
});

describe('Option row (stylesheet contract)', () => {
  it('the selected ring is border.selected, 2 px in total, with the label strong', () => {
    const selected = rule(files.option, '.ds-option[aria-checked="true"]');
    expect(selected).toContain('border-color: var(--color-border-selected)');
    expect(selected).toContain('calc(var(--border-width-ring) - var(--border-width-hairline))');
    expect(rule(files.option, '.ds-option[aria-checked="true"] .ds-option__label')).toContain('font-weight: var(--font-weight-strong)');
  });

  it('padding, gap and radius follow the spec', () => {
    const row = rule(files.option, '.ds-option');
    expect(row).toContain('padding: var(--space-12) var(--space-16)');
    expect(row).toContain('gap: var(--space-12)');
    expect(row).toContain('border-radius: var(--radius-md)');
    expect(rule(files.option, '.ds-option__mark')).toContain('width: var(--size-icon-20)');
    expect(rule(files.option, '.ds-option-group')).toContain('gap: var(--space-8)');
  });

  it('disabled uses the disabled tokens and no hover', () => {
    const disabled = rule(files.option, '.ds-option:disabled');
    expect(disabled).toContain('color: var(--color-text-disabled)');
    expect(disabled).toContain('background: var(--color-bg-soft)');
    expect(files.option).toContain('.ds-option:hover:not(:disabled)');
  });
});

describe('Panel section (stylesheet contract)', () => {
  it('the header is at least 32 px high (title line plus space.4 twice) with the spec padding and gap, and no rule under it', () => {
    const head = rule(files.panel, '.ds-section-head');
    expect(head).toContain('min-height: calc(var(--space-24) + 2 * var(--space-4))');
    expect(head).toContain('padding: 0 var(--space-4) 0 var(--space-8)');
    expect(head).toContain('gap: var(--space-8)');
    expect(head).not.toMatch(/border-(top|bottom)|border:|box-shadow/);
    expect(rule(files.panel, '.ds-section-head--compact')).toContain('height: var(--size-control-sm)');
  });

  it('the fold animates with duration.fold and easing.move, and the chevron turns -90 degrees when closed', () => {
    expect(rule(files.panel, '.ds-panel-section.is-animating > .ds-fold')).toContain('transition: grid-template-rows var(--motion-duration-fold) var(--motion-easing-move)');
    expect(files.panel).toContain('.ds-section-head__toggle[aria-expanded="false"] .ds-section-head__chevron { transform: rotate(-90deg); }');
  });

  it('the title is font.title and the plain count is a muted caption', () => {
    expect(rule(files.panel, '.ds-section-head__toggle')).toContain('font: var(--font-title)');
    const count = rule(files.panel, '.ds-section-head__count');
    expect(count).toContain('font: var(--font-caption)');
    expect(count).toContain('color: var(--color-text-muted)');
  });
});

describe('Timeline row (stylesheet contract)', () => {
  it('here is bg.selected with the strong weight, and the hit is strong on bg.soft', () => {
    expect(rule(files.timeline, '.ds-timeline-topic[aria-current="location"]')).toContain('background: var(--color-bg-selected)');
    const match = rule(files.timeline, '.ds-timeline-topic__match');
    expect(match).toContain('background: var(--color-bg-soft)');
    expect(match).toContain('font-weight: var(--font-weight-strong)');
  });

  it('title, summary and note use ui-strong, small and caption type', () => {
    expect(rule(files.timeline, '.ds-timeline-topic__title')).toContain('font: var(--font-ui-strong)');
    expect(rule(files.timeline, '.ds-timeline-topic__summary')).toContain('font: var(--font-small)');
    expect(rule(files.timeline, '.ds-timeline-topic__summary')).toContain('color: var(--color-text-secondary)');
    expect(rule(files.timeline, '.ds-timeline-topic__asof')).toContain('font: var(--font-caption)');
    expect(rule(files.timeline, '.ds-timeline-topic__asof')).toContain('color: var(--color-text-muted)');
  });

  it('has no coloured edge on any row', () => {
    expect(files.timeline).not.toMatch(/border-left|border-inline|border-color/);
  });

  it('review fixes: topic font reset, fold reduced motion, disabled select without opacity', () => {
    expect(rule(files.timeline, '.ds-timeline-topic')).toContain('font: inherit');
    expect(files.panel).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*\.is-animating > \.ds-fold[\s\S]*\.ds-section-head__chevron[\s\S]*transition-duration: var\(--motion-duration-frame\)/);
    const select = rule(readSrc('components/Select/Select.css'), '.ds-select__control:disabled');
    expect(select).toContain('opacity: 1');
    expect(select).toContain('color: var(--color-text-disabled)');
    expect(select).toContain('border-color: var(--color-border-disabled)');
  });
});

describe('dispatch rows under a department row (stylesheet contract)', () => {
  const css = readSrc('components/DispatchIndicator/DispatchIndicator.css');

  it('adds no space above the first task', () => {
    expect(rule(css, '.ds-dispatch-list')).toContain('padding: 0 var(--space-8) var(--space-4) calc(');
  });

  it('their holder takes back the list gap, on the holder so that the line motion opens and closes it', () => {
    expect(rule(css, '.ds-dept-list > :has(> .ds-dispatch-list)')).toContain('margin-block-start: calc(var(--space-4) * -1)');
    expect(rule(readSrc('components/DepartmentRow/DepartmentRow.css'), '.ds-dept-list')).toContain('gap: var(--space-4)');
  });

  it('the helpers block keeps the space above its rows', () => {
    expect(rule(css, '.ds-helpers .ds-dispatch-list')).toContain('padding-block-start: var(--space-4)');
  });
});

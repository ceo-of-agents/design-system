import { readSrc, rule } from './css-helpers';

/** Stylesheet contract: `TopBar` measures the room and marks the bar; the styles swap the texts. */
describe('TopBar short usage texts', () => {
  const css = readSrc('components/TopBar/TopBar.css');
  const chips = '.ds-topbar[data-short-usage] .ds-usage-chip:has(> :nth-child(3))';

  it('hides the short text by default', () => {
    expect(rule(readSrc('components/UsageChip/UsageChip.css'), '.ds-usage-chip__short')).toContain('display: none');
  });

  it('swaps the texts of three windows only in a marked bar', () => {
    expect(rule(css, `${chips} .ds-usage-chip__full`)).toContain('display: none');
    expect(rule(css, `${chips} .ds-usage-chip__short`)).toContain('display: inline');
  });

  it('keeps one rule, the same with an error and without', () => {
    expect(css).not.toContain('@container');
    expect(css).not.toMatch(/has-error[^{]*ds-usage-chip/);
  });
});

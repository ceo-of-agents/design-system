import tokens from '../tokens/semantic.json';
import primitives from '../tokens/primitive.json';
import { readSrc, rule } from './css-helpers';

/** Stylesheet contract: jsdom does not lay out, so this proves when a narrow top bar shows the short usage texts. */
describe('TopBar short usage texts', () => {
  const css = readSrc('components/TopBar/TopBar.css');
  const start = css.indexOf('@container ds-topbar');
  const block = css.slice(start, css.indexOf('\n}\n', start));

  it('hides the short text by default', () => {
    expect(rule(readSrc('components/UsageChip/UsageChip.css'), '.ds-usage-chip__short')).toContain('display: none');
  });

  it('swaps the texts only with an error and three windows', () => {
    const chips = '.has-error .ds-usage-chip:has(> :nth-child(3))';
    expect(rule(block.slice(block.indexOf('{') + 1), `${chips} .ds-usage-chip__full`)).toContain('display: none');
    expect(block).toContain(`${chips} .ds-usage-chip__short { display: inline; }`);
  });

  it('is a container only in that case, and keeps its width', () => {
    const body = rule(css, '.ds-topbar:has(.has-error .ds-usage-chip__chip:nth-child(3) .ds-usage-chip__short)');
    expect(body).toContain('container: ds-topbar / inline-size');
    expect(body).toContain('width: 100%');
    expect(rule(css, '.ds-topbar')).not.toContain('container');
  });

  it('uses size.breakpoint.topbar-compact as its literal width', () => {
    const name = tokens.size.breakpoint['topbar-compact'].$value.slice('{dimension.'.length, -1) as '885';
    expect(css).toContain('size.breakpoint.topbar-compact');
    expect(block).toContain(`(width < ${primitives.dimension[name].$value})`);
  });
});

import { readSrc, rule } from './css-helpers';

/** Stylesheet contract: jsdom does not lay out, so this proves what a narrow resizable panel declares for a waiting card. */
describe('WaitingCard in a resizable side panel (stylesheet contract)', () => {
  const css = readSrc('components/WaitingCard/WaitingCard.css');
  const start = css.indexOf('@container ds-side-panel (min-width: 0)');
  const block = css.slice(start, css.indexOf('\n}\n', start));
  // The fluid modifier and the report block wrap at any width; only cards with those classes get them.
  const outside = css.replace(block, '').replace(/^[^{}\n]*(?:\n[^{}\n]*,)*[^{}]*(?:--fluid|__report)[^{}]*\{[^}]*\}/gm, '');

  it('lets the tracks go under their content and the action labels wrap', () => {
    expect(block).toContain('grid-template-columns: minmax(0, 1fr)');
    for (const declaration of ['height: auto', 'min-width: 0', 'max-width: 100%', 'white-space: normal']) expect(block).toContain(declaration);
    expect(block).toContain('.ds-waiting-card__slot { flex: none; white-space: nowrap; }');
  });

  it('changes nothing outside that container', () => {
    expect(start).toBeGreaterThan(0);
    expect(outside).not.toContain('minmax(0, 1fr)');
    expect(outside).not.toContain('white-space: normal');
    expect(rule(outside, '.ds-waiting-card__head')).not.toContain('flex-wrap');
  });
});

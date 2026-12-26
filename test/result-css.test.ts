import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for results beside the chat: jsdom does not paint, so these prove what is declared. */
describe('result card, preview and picture ring (stylesheet contract)', () => {
  const card = readSrc('components/ResultCard/ResultCard.css');
  const preview = readSrc('components/ResultPreview/ResultPreview.css');

  it('the card is as wide as its token, and the title covers it', () => {
    expect(rule(card, '.ds-result-card')).toContain('max-width: var(--size-result-card)');
    expect(rule(card, '.ds-result-card__open::after')).toContain('inset: 0');
    expect(rule(card, '.ds-result-card__more')).toContain('position: relative');
  });

  it('the hidden view keeps its layout, so its scroll position stays', () => {
    expect(preview).toMatch(/\.ds-result-preview__result\.ds-tab-panel\[hidden\] \{\s*visibility: hidden;\s*content-visibility: hidden;/);
    expect(rule(preview, '.ds-result-preview__body')).toContain('overflow: auto');
  });

  it('a skeleton waits for the spinner delay, and a full body leaves the resize handle free', () => {
    expect(rule(preview, '.ds-result-preview__loading')).toContain('var(--motion-delay-spinner)');
    expect(rule(preview, '.ds-result-preview__body--fill')).toContain('margin-inline-start: var(--space-12)');
  });

  it('the ring of the open picture is 2 px, 2 px outside the stage', () => {
    const css = readSrc('components/Picture/Picture.css');
    expect(css).toContain('outline: var(--border-width-ring) solid var(--color-border-selected)');
    expect(css).toContain('outline-offset: var(--space-2)');
  });
});

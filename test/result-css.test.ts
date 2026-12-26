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

describe('result full view and wide tables (stylesheet contract)', () => {
  const view = readSrc('components/ResultFullView/ResultFullView.css');
  const markdown = readSrc('components/MarkdownBody/MarkdownBody.css');

  it('covers the window at the view level, and only the header moves the window', () => {
    expect(rule(view, '.ds-result-full-view')).toContain('z-index: var(--z-view)');
    expect(rule(view, '.ds-result-full-view')).toContain('background: var(--color-bg-page)');
    expect(rule(view, '.ds-result-full-view__head')).toContain('-webkit-app-region: drag');
    expect(view).toMatch(/__head \[role="button"\] \{ -webkit-app-region: no-drag;/);
  });

  it('the page line is one line of a fixed height, and the page has no padding', () => {
    expect(rule(view, '.ds-result-full-view__page-line')).toContain('height: var(--size-tabstrip)');
    expect(rule(view, '.ds-result-full-view__page-line')).toContain('white-space: nowrap');
    expect(rule(view, '.ds-result-full-view__page')).not.toContain('padding');
  });

  it('a wide table is measured against the scrolling body, only when asked', () => {
    expect(rule(view, '.ds-result-full-view__scroll')).toContain('container-type: inline-size');
    expect(rule(markdown, '.ds-markdown--wide-tables > table')).toContain('max-width: calc(100cqi - var(--space-40) - var(--space-40))');
    expect(markdown).toContain('.ds-markdown table { display: block; max-width: 100%;');
  });

  it('fades only, one frame with reduced motion', () => {
    expect(rule(view, '.ds-result-full-view')).toContain('ds-fade-in var(--motion-duration-base) var(--motion-easing-appear)');
    expect(view).toMatch(/prefers-reduced-motion[\s\S]*animation-duration: var\(--motion-duration-frame\)/);
  });
});

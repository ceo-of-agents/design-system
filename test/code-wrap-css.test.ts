import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts: jsdom does not lay out, so these prove every code block is declared to wrap, never to scroll sideways. */
describe('Code blocks wrap long lines and unbroken strings (stylesheet contract)', () => {
  const surfaces = [
    ['MarkdownBody', 'components/MarkdownBody/MarkdownBody.css', '.ds-markdown pre'],
    ['SkillDetail, shown as text', 'components/SkillDetail/SkillDetail.css', '.ds-skill__code'],
    ['TopBar error details', 'components/TopBar/TopBar.css', '.ds-topbar__details pre'],
    ['QuestionCard option preview', 'components/QuestionCard/QuestionCard.css', '.ds-question-block__preview'],
    ['Scheduled instructions and quoted run message', 'components/_internal/plain-text.css', '.ds-plain-text'],
  ] as const;

  it.each(surfaces)('%s keeps line breaks and indentation and breaks anywhere', (_name, file, selector) => {
    const body = rule(readSrc(file), selector);
    expect(body).toMatch(/white-space: pre-wrap/);
    expect(body).toMatch(/overflow-wrap: anywhere/);
    expect(body).not.toMatch(/overflow-x: (auto|scroll)/);
  });

  it('a code element inside a markdown block does not switch wrapping off again', () => {
    const body = rule(readSrc('components/MarkdownBody/MarkdownBody.css'), '.ds-markdown pre code');
    expect(body).not.toMatch(/white-space|overflow-wrap/);
  });

  it('the top bar error panel is held inside the bar width, under the row', () => {
    const body = rule(readSrc('components/TopBar/TopBar.css'), '.ds-topbar__details pre');
    expect(body).toContain('position: absolute');
    expect(body).toContain('max-width: calc(100% - 2 * var(--space-12))');
  });
});

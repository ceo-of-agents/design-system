import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts for ReplyQuotes: jsdom does not paint, so these prove what each rule declares. */
const css = readSrc('components/ChatThread/ChatParts.css');

describe('reply quotes', () => {
  it('the column can be narrower than the nowrap text, so a long quote is cut instead of widening the thread', () => {
    expect(rule(css, '.ds-reply-quotes')).toContain('grid-template-columns: minmax(0, auto)');
    expect(rule(css, '.ds-reply-quote__text')).toContain('text-overflow: ellipsis');
  });

  it('a static quote counts its padding and edge inside the column, as a button does', () => {
    const quote = rule(css, '.ds-reply-quote');
    expect(quote).toContain('box-sizing: border-box');
    expect(quote).toContain('max-width: 100%');
  });
});

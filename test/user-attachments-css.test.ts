import { readSrc, rule } from './css-helpers';

/** Stylesheet contracts: jsdom does not paint, so these prove which selectors and tokens are declared. */
describe('Attachments of a user message (stylesheet contract)', () => {
  const css = readSrc('components/ChatThread/ChatThread.css');
  const list = '.ds-chat-message--you :is(.ds-chat-message__col, .is-bare) > .ds-attachment-list';

  it('every list is a row that ends where the bubble ends', () => {
    expect(rule(css, list)).toContain('display: flex');
    expect(rule(css, list)).toContain('justify-content: flex-end');
    expect(rule(css, list)).toContain('align-items: flex-start');
  });

  it('only image tiles have a fixed width, with a selector that outranks the leaving rule of the grid', () => {
    expect(rule(css, `${list}--grid > .ds-image-attachment--message`)).toContain('width: var(--size-avatar-96)');
    const classes = (selector: string) => selector.match(/\.[\w-]+/g)?.length ?? 0;
    expect(classes(`${list}--grid > .ds-image-attachment--message`)).toBeGreaterThan(classes('.ds-attachment-list--grid > .ds-attachment-item.is-leaving'));
  });
});

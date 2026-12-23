import { render, screen } from '@testing-library/react';
import { readSrc, rule } from '../../../test/css-helpers';
import { TopicLink } from './TopicLink';

/** jsdom has no layout, so this pins what keeps the button on the line of the last word (checked in a browser). */
describe('TopicLink line-end contract', () => {
  const css = readSrc('components/TopicLink/TopicLink.css');

  it('the room for the button closes after the link text, not on the slot, and the button hangs back over it', () => {
    render(<TopicLink title="Login fix" onClick={() => {}} tooltip="Go to chat" onDetails={() => {}} detailsLabel="Details" detailsTooltip="Details" />);
    const text = screen.getByRole('link').closest('.ds-topic-link__text');
    expect(text?.nextElementSibling).toHaveClass('ds-topic-link__slot');
    expect(rule(css, '.ds-topic-link')).toContain('unicode-bidi: isolate');
    expect(rule(css, '.ds-topic-link__text')).toContain('padding-inline-end: var(--size-control-sm)');
    expect(rule(css, '.ds-topic-link__slot')).not.toContain('padding');
    expect(rule(css, '.ds-tooltip-anchor.ds-topic-link__details')).toContain('inset-inline-start: calc(var(--size-control-sm) * -1)');
  });
});

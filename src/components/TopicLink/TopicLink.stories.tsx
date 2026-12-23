import type { Meta, StoryObj } from '@storybook/react';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { PickedUpRow, TopicLink } from './TopicLink';
import type { TopicLinkProps } from './TopicLink';

const meta: Meta<typeof TopicLink> = {
  title: 'Molecules/Topic link',
  tags: ['autodocs'],
  component: TopicLink,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A reference to a topic inside a message: the link goes to the chat, the small button reads the details. It is made of inline elements, the link wraps like text, and the button stays on the line of the last word without adding line height. With `unavailableReason` the link is `aria-disabled` and the button still works. `PickedUpRow` is the "Picked up from" row, with the same disabled form.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof TopicLink>;

const link = (title: string, unavailableReason?: string): TopicLinkProps => ({
  title,
  unavailableReason,
  onClick: () => {},
  tooltip: 'Go to chat',
  onDetails: () => {},
  detailsLabel: `Read the details: ${title}`,
  detailsTooltip: 'Read the details',
});

export const InAParagraph: Story = {
  name: 'In a paragraph',
  render: () => (
    <div className="ds-kit-narrow">
      <MarkdownBody>
        <p>
          Ada agreed the plan in <TopicLink {...link('Pricing page for ACME')} />, and the notes are ready for review.
        </p>
        <p>
          The sign-in loop is fixed, as written in <TopicLink {...link('Login fix')} />. An older one has no messages here:{' '}
          <TopicLink {...link('Terms update', 'Not in this chat')} />.
        </p>
      </MarkdownBody>
    </div>
  ),
};

/** The same sentence at growing widths, so the link falls at every place near the line end. */
export const NearTheLineEnd: Story = {
  name: 'Near the line end',
  render: () => (
    <div className="ds-kit-stack">
      {['40%', '43%', '46%', '49%', '52%', '55%'].map((width) => (
        <div key={width} style={{ width }}>
          <MarkdownBody>
            <p>
              Ada agreed the plan in <TopicLink {...link('the pricing page for ACME')} /> last week.
            </p>
          </MarkdownBody>
        </div>
      ))}
    </div>
  ),
};

/** Nothing follows the link: the button still stays on the line of the last word and no empty line appears. */
export const EndsAParagraph: Story = {
  name: 'Ends a paragraph',
  render: () => (
    <div className="ds-kit-stack">
      {['40%', '43%', '46%', '49%', '52%', '55%'].map((width) => (
        <div key={width} style={{ width }}>
          <MarkdownBody>
            <p>
              Ada agreed the plan in <TopicLink {...link('the pricing page for ACME')} />
            </p>
          </MarkdownBody>
        </div>
      ))}
    </div>
  ),
};

export const PickedUp: Story = {
  name: 'Picked up from',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-8)', justifyItems: 'start' }}>
      <PickedUpRow label="Picked up from: Login fix" onClick={() => {}} />
      <PickedUpRow label="Picked up from: Terms update" onClick={() => {}} unavailableReason="Not in this chat" />
    </div>
  ),
};

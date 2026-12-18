import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Link, LinkButton } from './Link';

const meta: Meta<typeof Link> = {
  title: 'Components/Link',
  tags: ['autodocs'],
  component: Link,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'The accent colour marks a link. There is no visited style. `LinkButton` is the same look on a real button, for in-app text actions. Only `https:`, `mailto:`, relative and `#` hrefs make an anchor; any other scheme (`http:`, `javascript:`, `file:`, `data:`) shows the text without a link, with a warning in development. An `https:` link to another origin gets `rel="noopener noreferrer"`, and `external` also opens it in a new tab.' } },
  },
  args: { href: '#', children: 'Read the guide', external: false },
};
export default meta;
type Story = StoryObj<typeof Link>;

export const Playground: Story = {};

const states = ['default', 'hover', 'focus-visible'] as const;
type State = (typeof states)[number];
const cls = (s: State) => (s === 'hover' ? 'is-hover' : s === 'focus-visible' ? 'is-focus' : undefined);

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={[
        { label: 'internal', render: (s: State) => <Link href="#" className={cls(s)}>Read the guide</Link> },
        { label: 'external', render: (s: State) => <Link href="https://example.com" external className={cls(s)}>Read the guide</Link> },
        { label: 'button', render: (s: State) => <LinkButton className={cls(s)}>Show more</LinkButton> },
        { label: 'reference', render: (s: State) => <LinkButton variant="reference" className={cls(s)}>Reply to the vendor</LinkButton> },
      ]}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const Reference: Story = {
  name: 'Reference',
  parameters: { docs: { description: { story: 'An item, decision or chapter reference inside a message: a link-styled button that shows the title only, never a code. A reference to an item that is no longer pending (`handled`) is plain secondary text with a check and hidden words, not a button.' } } },
  render: () => (
    <p style={{ maxWidth: 480 }}>
      Waiting on <LinkButton variant="reference">Reply to the vendor</LinkButton>, then <LinkButton variant="reference" handled handledLabel="No longer pending">Approve the budget</LinkButton> is done.
    </p>
  ),
};

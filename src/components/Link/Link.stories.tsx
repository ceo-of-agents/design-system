import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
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
      ]}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'State grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import { Disclosure } from './Disclosure';

const meta: Meta<typeof Disclosure> = {
  title: 'Components/Disclosure',
  tags: ['autodocs'],
  component: Disclosure,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A quiet show and hide on the native details and summary. A 16 px chevron points right when closed and down when open, turning over the fold duration, while the content opens and closes by its height (fold, move); with reduced motion both are instant. The summary has the focus ring; Enter and Space open it. Use it for detail the person does not need at first, such as logs or the command behind a step.',
      },
    },
  },
  args: { label: 'Show details', children: 'The command ran in the folder you chose and finished without errors.' },
};
export default meta;
type Story = StoryObj<typeof Disclosure>;

export const Playground: Story = {};
export const Open: Story = { args: { open: true } };

const states = ['closed', 'open', 'hover', 'focus-visible'] as const;
type State = (typeof states)[number];

function cell(state: State) {
  const node = (
    <Disclosure label="Show details" open={state === 'open' ? true : undefined}>
      The command ran in the folder you chose.
    </Disclosure>
  );
  if (state === 'hover') return <ForceState state="hover" target="summary">{node}</ForceState>;
  if (state === 'focus-visible') return <ForceState state="focus" target="summary">{node}</ForceState>;
  return node;
}

export const StateGridStory: Story = {
  name: 'State grid',
  render: () => <StateGrid states={states} rows={[{ label: 'Disclosure', render: (s: State) => cell(s) }]} />,
};

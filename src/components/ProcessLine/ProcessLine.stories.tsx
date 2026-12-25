import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { ProcessLine, ProcessLineList } from './ProcessLine';
import { longer, otherHelper, helper, same } from '../DispatchIndicator/story-data';

const meta: Meta<typeof ProcessLine> = {
  title: 'Molecules/Process line',
  tags: ['autodocs'],
  component: ProcessLine,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One line of running work: the icon of its kind, what is being done on up to two lines and, under it, the state (first level only) or the model, then the time. The icon says the kind, never the state, and is not a button. One tooltip for the whole line. `showKind` writes the kind in words for places without a tooltip of their own.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof ProcessLine>;

const panel = (children: ReactNode) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)', width: 'var(--size-panel-side)', padding: 'var(--space-8)', background: 'var(--color-bg-side)' }}>{children}</div>
);

export const Kinds: Story = {
  name: 'Every kind',
  render: () =>
    panel(
      <>
        <ProcessLine title="Fix the images in the long answers" state={{ tone: 'working', label: 'Working' }} time="4 min 10 s" onOpen={() => {}} />
        <ProcessLine level="helper" {...helper(same, 'w', 'worker', 'Check the contrast', '26 s')} />
        <ProcessLine level="helper" {...helper(same, 'r', 'reader', 'Read the rules for images', '1 min 4 s')} />
        <ProcessLine kind="scheduled" kindLabel="Scheduled task" title="Morning summary" state={{ tone: 'working', label: 'On trial' }} time="40 s" onOpen={() => {}} />
        <ProcessLine kind="observer" kindLabel="Observer" title="Watch the conversations of the week" model="Haiku" time="2 min" />
        <ProcessLine level="helper" {...otherHelper(same, 'o', 'Translate the answers to English', '15 s')} />
      </>,
    ),
};

const states = [
  ['working', 'Working', '4 min 10 s'],
  ['done', 'Done', '4 min'],
  ['failed', 'Failed', '4 min'],
  ['stopped', 'Stopped', '4 min'],
  ['unknown', 'From the last run', undefined],
] as const;

const stateLines = panel(
  states.map(([tone, label, time]) => <ProcessLine key={tone} title="Prepare the texts of the price page" state={{ tone, label }} time={time} onOpen={() => {}} />),
);

export const States: Story = { name: 'Every state', render: () => stateLines };
export const StatesGreyscale: Story = { name: 'Every state, greyscale', render: () => <div style={{ filter: 'grayscale(1)' }}>{stateLines}</div> };

export const Variants: Story = {
  name: 'Just started, hint, no description, long texts',
  render: () =>
    panel(
      <>
        <ProcessLine title="Check the links of the site" state={{ tone: 'working', label: 'Working' }} time="0 s" onOpen={() => {}} />
        <ProcessLine title="Task with no description" state={{ tone: 'working', label: 'Working' }} time="1 min" onOpen={() => {}} />
        <ProcessLine level="helper" kind="reader" kindLabel="Reader" title="Reader" model="Sonnet" time="3 s" />
        <ProcessLine title="Check the links of the site" state={{ tone: 'working', label: 'Working' }} time="18 min" hint={longer('May be stuck: 14 min quiet')} onOpen={() => {}} />
        <ProcessLine title="Fix the images in the long answers" state={{ tone: 'done', label: 'Done, helpers still at work' }} onOpen={() => {}} />
        <ProcessLineList label="Helpers" items={[helper(same, 'w', 'worker', 'Fix the size of the images', '26 s')]} />
        <ProcessLine
          title="Read the app code for the setting that decides where the side panel scrolls and report what you found there"
          state={{ tone: 'working', label: 'Working' }}
          time="2 min"
          onOpen={() => {}}
        />
        <ProcessLine level="helper" kind="other" kindLabel="translator-of-the-long-answers" agentName="translator-of-the-long-answers" title="Translate the answers" model="a-model-name-the-app-does-not-know" time="1 h 5 min" />
      </>,
    ),
};

/** The name and the model are cut: the comma and the time follow the ellipsis. */
export const CutName: Story = {
  name: 'Cut name and model',
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)', width: 'var(--size-panel-side-min)', padding: 'var(--space-8)', background: 'var(--color-bg-side)' }}>
        <ProcessLine level="helper" kind="other" kindLabel="Designer of the pages" agentName="Designer of the pages and of the pictures" title="Draw the price page" model="Sonnet" time="1 min 7 s" />
        <ProcessLine kind="other" kindLabel="translator" agentName="translator-of-the-long-answers" title="Translate the answers" state={{ tone: 'working', label: 'Working' }} model="Sonnet" time="15 min" onOpen={() => {}} />
        <ProcessLine level="helper" kind="other" kindLabel="revisore" agentName="revisore dei testi lunghissimi e delle traduzioni" title="Rileggi le risposte" model="Sonnet" time="12 min 40 s" />
    </div>
  ),
};

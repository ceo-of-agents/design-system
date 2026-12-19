import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import type { TabsVariant } from './Tabs';

const meta: Meta<typeof Tabs> = {
  title: 'Molecules/Tabs',
  tags: ['autodocs'],
  component: Tabs,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Three tab forms with one behaviour. The conversation tab is a capsule for a chat, with an optional teal busy dot (an agent is working: the dot breathes while it works) and a close button. The selected conversation tab is the tab’s own fill (it fades in 100 ms); in the list the selected fill slides to the new tab (200 ms, move curve; it jumps with reduced motion). The underline tab switches two or three views above a panel. The list tab is the vertical list of Settings. Selection shows as fill and weight (or an ink bar and weight), never as colour, and never violet. Roving tabindex: the selected tab is the one tab stop; arrows, Home and End move and select. The close button is a tab stop only on the selected tab. A label that may truncate takes its full name in a Tooltip.',
      },
    },
  },
  args: { variant: 'conversation' },
  argTypes: { variant: { control: 'inline-radio', options: ['conversation', 'underline', 'list'] } },
};
export default meta;
type Story = StoryObj<typeof Tabs>;

const labels = {
  conversation: ['Nora (Engineering)', 'Ivo (Design)', 'Lena (Legal)'],
  underline: ['Your skills', 'Discover'],
  list: ['General', 'Permissions', 'Look'],
} as const;

function Demo({ variant }: { variant: TabsVariant }) {
  const names = labels[variant];
  return (
    <div style={{ display: 'flex', flexDirection: variant === 'list' ? 'row' : 'column', gap: 'var(--space-16)' }}>
      <Tabs variant={variant} defaultValue="0">
        <div style={variant === 'list' ? { width: 'var(--size-popover)' } : undefined}>
          <TabList aria-label="Example tabs">
            {names.map((name, i) => (
              <Tab
                key={name}
                value={String(i)}
                tooltip={variant === 'conversation' ? name : undefined}
                busy={variant === 'conversation' && i === 1}
                busyLabel="Working"
                onClose={variant === 'conversation' ? () => undefined : undefined}
                closeLabel={`Close ${name}`}
              >
                {name}
              </Tab>
            ))}
          </TabList>
        </div>
        {names.map((name, i) => (
          <TabPanel key={name} value={String(i)}>
            <p style={{ margin: 0, padding: 'var(--space-16)', color: 'var(--color-text-secondary)', font: 'var(--font-small)' }}>
              Content of {name}.
            </p>
          </TabPanel>
        ))}
      </Tabs>
    </div>
  );
}

export const Playground: Story = { render: (args) => <Demo variant={args.variant ?? 'conversation'} /> };

const states = ['default', 'hover', 'pressed', 'selected', 'focus-visible', 'busy', 'disabled'] as const;
type State = (typeof states)[number];

function Cell({ variant, state }: { variant: TabsVariant; state: State }) {
  if (state === 'busy' && variant !== 'conversation') return <span>n/a</span>;
  if (state === 'pressed' && variant === 'underline') return <span>n/a</span>;
  const forced = { hover: 'is-hover', pressed: 'is-pressed', 'focus-visible': 'is-focus' }[state as 'hover'] as string | undefined;
  return (
    <div style={{ width: 'var(--size-tab-min)' }}>
      <Tabs variant={variant} value={state === 'selected' || state === 'busy' ? 'x' : undefined}>
        <TabList aria-label={`${variant} ${state}`}>
          <Tab
            value="x"
            className={forced}
            disabled={state === 'disabled'}
            busy={state === 'busy'}
            busyLabel="Working"
            onClose={variant === 'conversation' ? () => undefined : undefined}
            closeLabel="Close chat"
          >
            {variant === 'conversation' ? 'Nora (Engineering)' : variant === 'underline' ? 'Discover' : 'Permissions'}
          </Tab>
        </TabList>
        {/* Present for valid aria-controls, but not drawn: the grid shows the tab only. */}
        <TabPanel value="x" style={{ display: 'none' }}>
          Panel
        </TabPanel>
      </Tabs>
    </div>
  );
}

function Grid() {
  return (
    <StateGrid
      states={states}
      rows={(['conversation', 'underline', 'list'] as const).map((variant) => ({
        label: variant,
        render: (state: State) => <Cell variant={variant} state={state} />,
      }))}
    />
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const Conversation: Story = {
  name: 'Conversation tabs, selected, busy and closable',
  parameters: {
    docs: {
      description: {
        story:
          'The busy dot is the only coloured part of a tab. The selected tab has the one close button in the tab order; the others are reached with the pointer, and keyboard users close a chat from the app menu.',
      },
    },
  },
  render: () => <Demo variant="conversation" />,
};

export const Underline: Story = { name: 'Underline tabs with panels', render: () => <Demo variant="underline" /> };
export const List: Story = { name: 'List tabs (vertical) with panels', render: () => <Demo variant="list" /> };

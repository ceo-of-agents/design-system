import type { Meta, StoryObj } from '@storybook/react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { PanelSection } from './PanelSection';

const meta: Meta<typeof PanelSection> = {
  title: 'Components/Panel section',
  tags: ['autodocs'],
  component: PanelSection,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The header of a collapsible region of the side panel, with its folded content. A toggle button (chevron and title), a count, and up to two trailing Icon buttons. The count is either the soft violet badge (only for "waiting on you") or a plain muted number. The fold animates and nothing else does: the badge pops once when its count changes, never on first paint. Collapsed content is `inert` while it folds and `hidden` after, so it leaves the tab order. The title is sentence case; no rule is drawn under the header. The compact form is the period row of a timeline.',
      },
    },
  },
  args: { title: 'Waiting on you', count: 3, countKind: 'badge', countLabel: '3 waiting on you', defaultOpen: true, compact: false },
  argTypes: { countKind: { control: 'inline-radio', options: ['plain', 'badge'] } },
};
export default meta;
type Story = StoryObj<typeof PanelSection>;

const orgChart = (
  <IconButton size="sm" label="Open org chart">
    <Icon name="org-chart" />
  </IconButton>
);
const trailing = (
  <>
    <IconButton size="sm" label="Expand to focus view">
      <Icon name="expand" />
    </IconButton>
    {orgChart}
  </>
);

const body = (
  <p style={{ margin: 0, padding: 'var(--space-8)', font: 'var(--font-small)', color: 'var(--color-text-secondary)' }}>
    Nora (Engineering) asks whether to merge the login fix.
  </p>
);

export const Playground: Story = {
  render: (args) => (
    <div className="ds-kit-narrow">
      <PanelSection {...args} actions={trailing}>
        {body}
      </PanelSection>
    </div>
  ),
};

/** Adds a forced-state class to the toggle (or the badge) once, for the documentation grids. */
function Forced({ selector, cls, children }: { selector: string; cls: string; children: ReactNode }) {
  const node = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    node.current?.querySelector(selector)?.classList.add(cls);
  }, [selector, cls]);
  return <div ref={node}>{children}</div>;
}

const variants = ['Badge count, two actions', 'Plain count, one action', 'No count', 'Compact (timeline period)'] as const;
type Variant = (typeof variants)[number];
const firstStates = ['expanded', 'collapsed', 'hover'] as const;
const secondStates = ['pressed', 'focus-visible', 'count changing'] as const;
type State = (typeof firstStates)[number] | (typeof secondStates)[number];

function Cell({ variant, state }: { variant: Variant; state: State }) {
  const forced =
    state === 'hover'
      ? { selector: '.ds-section-head__toggle', cls: 'is-hover' }
      : state === 'pressed'
        ? { selector: '.ds-section-head__toggle', cls: 'is-pressed' }
        : state === 'focus-visible'
          ? { selector: '.ds-section-head__toggle', cls: 'is-focus' }
          : state === 'count changing'
            ? { selector: '.ds-badge, .ds-section-head__count', cls: 'is-popping' }
            : undefined;
  const badge = variant === 'Badge count, two actions';
  const section = (
    <PanelSection
      title={badge ? 'Waiting on you' : variant === 'Compact (timeline period)' ? 'This week' : 'Departments'}
      count={variant === 'No count' ? undefined : badge ? 3 : 4}
      countKind={badge ? 'badge' : 'plain'}
      countLabel={badge ? '3 waiting on you' : undefined}
      compact={variant === 'Compact (timeline period)'}
      defaultOpen={state !== 'collapsed'}
      actions={badge ? trailing : variant === 'Plain count, one action' ? orgChart : undefined}
    >
      {body}
    </PanelSection>
  );
  return (
    <div style={{ width: 'var(--size-popover)' }}>{forced ? <Forced {...forced}>{section}</Forced> : section}</div>
  );
}

function Grid() {
  return (
    <div className="ds-kit-stack">
      {[firstStates, secondStates].map((states) => (
        <StateGrid
          key={states.join()}
          states={states}
          rows={variants.map((variant) => ({ label: variant, render: (state: State) => <Cell variant={variant} state={state} /> }))}
        />
      ))}
    </div>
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

function PopDemo() {
  const [count, setCount] = useState(2);
  return (
    <div className="ds-kit-narrow">
      <PanelSection title="Waiting on you" count={count} countKind="badge" countLabel={`${count} waiting on you`}>
        {body}
      </PanelSection>
      <div style={{ paddingTop: 'var(--space-16)' }}>
        <Button onClick={() => setCount(count + 1)}>A new item arrives</Button>
      </div>
    </div>
  );
}

export const PopOnChange: Story = {
  name: 'Count changing: the badge pops once',
  parameters: { docs: { description: { story: 'The pop answers a new item. It does not play on first paint, and a plain count never pops. Reduced motion: no pop.' } } },
  render: () => <PopDemo />,
};

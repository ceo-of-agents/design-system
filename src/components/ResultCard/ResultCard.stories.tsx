import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import { pictureSrc } from '../Picture/picture-story-kit';
import { ResultCard } from './ResultCard';
import type { ResultCardProps } from './ResultCard';

const sample = (over: Partial<ResultCardProps> = {}): ResultCardProps => ({
  title: 'Launch plan',
  meta: 'Document, by Sam',
  excerpt: 'The launch goes in three steps, starting with the people who asked for it.',
  icon: 'file-text',
  openLabel: `Open ${over.title ?? 'Launch plan'} beside the chat`,
  onOpen: () => undefined,
  moreLabel: `More actions for ${over.title ?? 'Launch plan'}`,
  menuItems: [
    { id: 'open', label: 'Open in the default app', icon: 'external-link' },
    { id: 'reveal', label: 'Show in folder', icon: 'folder-open' },
  ],
  ...over,
});

const meta: Meta<typeof ResultCard> = {
  title: 'Molecules/Result card',
  tags: ['autodocs'],
  component: ResultCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'A result of an agent, in the chat. The title is the one button and its hit area covers the card; the `more` menu is a sibling, never nested. The words of a state come from the app, in `note`, which takes the line of the excerpt so the card keeps its height.',
      },
    },
  },
  args: sample(),
};
export default meta;
type Story = StoryObj<typeof ResultCard>;

export const Playground: Story = {};

const states: [string, ResultCardProps][] = [
  ['Default', sample()],
  ['Open now', sample({ status: 'open', note: 'Now beside the chat' })],
  ['Being changed', sample({ status: 'changing', note: 'Sam is working on it' })],
  ['Changed since you looked', sample({ status: 'changed', note: 'Last changed at 10:46' })],
  ['Not found', sample({ status: 'not-found', note: 'This file is no longer here. It may have been moved or deleted.' })],
  ['Too large', sample({ status: 'too-large', note: 'This file is 62 MB, too large to show here.' })],
  ['Opens outside', sample({ status: 'external', title: 'Price list', meta: 'PDF, by Sam', excerpt: undefined, icon: 'file', note: 'Opens in the default app' })],
  ['Outside the folders', sample({ status: 'outside', note: "This file is outside this org's folders, so the app does not open it.", menuItems: undefined })],
  ['Picture', sample({ title: 'Orders by month', meta: 'Picture, by Sam', excerpt: undefined, thumbnail: pictureSrc.chart, icon: 'image' })],
];

export const AllStates: Story = {
  name: 'All states',
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, var(--size-result-card)))', gap: 'var(--space-16)', alignItems: 'start' }}>
      {states.map(([name, props]) => (
        <div key={name}>
          <p style={{ color: 'var(--color-text-muted)', font: 'var(--font-small)' }}>{name}</p>
          <ResultCard {...props} />
        </div>
      ))}
    </div>
  ),
};

const forced = ['default', 'hover', 'focus'] as const;

export const StateGridStory: Story = {
  name: 'State grid',
  render: () => (
    <StateGrid
      states={forced}
      rows={[
        {
          label: 'card',
          render: (state: (typeof forced)[number]) => {
            const card = (
              <div style={{ width: 'var(--size-popover)' }}>
                <ResultCard {...sample()} />
              </div>
            );
            return state === 'default' ? (
              card
            ) : (
              <ForceState state={state} target=".ds-result-card">
                {card}
              </ForceState>
            );
          },
        },
      ]}
    />
  ),
};

export const LongText: Story = {
  name: 'Long text',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)', width: 'var(--size-popover)' }}>
      <ResultCard
        {...sample({
          title: 'Piano di lancio per il nuovo abbonamento annuale, con le date di ogni passaggio e chi se ne occupa',
          meta: 'Documento, di Sam (Ingegneria e assistenza ai clienti)',
          excerpt: 'Il lancio avviene in tre passaggi, a partire dalle persone che lo hanno chiesto per prime.',
        })}
      />
      <ResultCard {...sample({ status: 'changing', note: 'Sam (Ingegneria e assistenza ai clienti) ci sta lavorando' })} />
    </div>
  ),
};

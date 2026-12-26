import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState } from '../_internal/overlay-story-kit';
import { PictureTile } from './PictureTile';
import type { PictureTileProps } from './PictureTile';
import { pictureSrc, sample } from './picture-story-kit';

const meta: Meta<typeof PictureTile> = {
  title: 'Molecules/Picture tile',
  tags: ['autodocs'],
  component: PictureTile,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One picture in an answer. The stage is the only box and, when the picture can be opened, one button; the name and the `more` menu sit under it. It is never cropped, a bitmap is never drawn over its own size, and a transparent picture gets a dark or light backing. With `width` and `height` the tile takes its final size before the picture is drawn. A picture fades in once; with reduced motion that is one frame and the skeleton is still.',
      },
    },
  },
  args: sample(),
};
export default meta;
type Story = StoryObj<typeof PictureTile>;

/** A message column of the given width. */
const Column = ({ width = 'var(--size-chat-max)', children }: { width?: string; children: ReactNode }) => (
  <div style={{ width, maxWidth: '100%' }}>{children}</div>
);

export const Playground: Story = {
  render: (args) => (
    <Column>
      <PictureTile {...args} />
    </Column>
  ),
};

const states = ['ready', 'hover', 'focus', 'pressed'] as const;
const loading: PictureTileProps = sample({ status: 'loading', loadingLabel: 'Loading Orders by month' });
const making: PictureTileProps = sample({ status: 'making', makingLabel: 'Being made…' });

export const StateGridStory: Story = {
  name: 'State grid',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-24)' }}>
      <StateGrid
        states={states}
        rows={[
          {
            label: 'picture',
            render: (state: (typeof states)[number]) => {
              const tile = (
                <Column width="var(--size-popover)">
                  <PictureTile {...sample()} />
                </Column>
              );
              return state === 'ready' ? (
                tile
              ) : (
                <ForceState state={state} target=".ds-picture__stage">
                  {tile}
                </ForceState>
              );
            },
          },
        ]}
      />
      <StateGrid
        states={['being made', 'loading', 'no description'] as const}
        rows={[
          {
            label: 'other',
            render: (state) => (
              <Column width="var(--size-popover)">
                <PictureTile {...(state === 'loading' ? loading : state === 'being made' ? making : sample({ description: undefined }))} />
              </Column>
            ),
          },
        ]}
      />
    </div>
  ),
};

const action = (label: string) => ({ label, onClick: () => undefined });
const problems: [string, PictureTileProps][] = [
  ['Orders by month', sample({ status: 'problem', problem: { text: 'This picture was not found.', action: action('Ask again') }, menuItems: undefined })],
  ['Cannot be read', sample({ status: 'problem', name: 'Sign-up flow', problem: { text: 'This picture cannot be read.', action: action('Ask again') } })],
  ['Too big', sample({ status: 'problem', name: 'Site map', problem: { text: 'This picture is too big to show here.', action: action('Ask for a smaller one') } })],
  ['Type', sample({ status: 'problem', name: 'Walkthrough', problem: { text: 'This type of picture cannot be shown here.' } })],
  ['Outside', sample({ status: 'problem', name: 'Logo draft', problem: { icon: 'alert', text: "This picture is outside this org's folders, so the app does not show it.", action: action('Ask again') }, menuItems: undefined })],
];

export const Problems: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, var(--size-popover))', gap: 'var(--space-24)', alignItems: 'start' }}>
      {problems.map(([key, props]) => (
        <PictureTile key={key} {...props} />
      ))}
    </div>
  ),
};

export const MenuWithDisabledItem: Story = {
  render: () => (
    <Column width="var(--size-popover)">
      <PictureTile
        {...sample({
          menuItems: [
            { id: 'save', label: 'Save a copy…', icon: 'download' },
            { id: 'reveal', label: 'Show in folder', icon: 'folder-open', disabled: true, description: 'The file was moved or deleted' },
          ],
        })}
      />
    </Column>
  ),
};

export const VeryWideAndVeryTall: Story = {
  name: 'Very wide and very tall',
  render: () => (
    <Column>
      <PictureTile {...sample({ name: 'Release timeline (10 to 1)', src: pictureSrc.wide, width: 2000, height: 200 })} />
      <PictureTile {...sample({ name: 'Onboarding steps (1 to 5)', src: pictureSrc.tall, width: 200, height: 1000 })} />
    </Column>
  ),
};

export const SmallPictures: Story = {
  render: () => (
    <Column>
      <PictureTile {...sample({ name: 'Bitmap of 32 px', src: pictureSrc.small, width: 32, height: 32, scalable: false })} />
      <PictureTile {...sample({ name: 'Vector of 32 px', src: pictureSrc.small, width: 32, height: 32, scalable: true })} />
    </Column>
  ),
};

export const Backings: Story = {
  render: () => (
    <Column>
      <PictureTile {...sample({ name: 'Black mark on light', src: pictureSrc.darkMark, width: 400, height: 400, backing: 'light' })} />
      <PictureTile {...sample({ name: 'White mark on dark', src: pictureSrc.lightMark, width: 400, height: 400, backing: 'dark' })} />
    </Column>
  ),
};

export const BackingWhileWaiting: Story = {
  name: 'Backing while waiting',
  render: () => {
    const mark = { src: pictureSrc.darkMark, width: 400, height: 400, backing: 'light' } as const;
    const tiles: PictureTileProps[] = [
      sample({ ...mark, name: 'Loading', status: 'loading', loadingLabel: 'Loading the mark' }),
      sample({ ...mark, name: 'Being made', status: 'making', makingLabel: 'Being made…' }),
      sample({ ...mark, name: 'Ready' }),
    ];
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, var(--size-popover))', gap: 'var(--space-24)', alignItems: 'start' }}>
        {tiles.map((props) => (
          <PictureTile key={props.name} {...props} />
        ))}
      </div>
    );
  },
};

export const LongText: Story = {
  render: () => (
    <Column width="var(--size-popover)">
      <PictureTile {...sample({ name: 'Orders by month and by region, compared with the same months of the year before' })} />
      <PictureTile {...sample({ status: 'making', name: 'Ordini mese per mese e zona per zona', makingLabel: 'Ancora in preparazione, un momento…' })} />
      <PictureTile
        {...sample({
          status: 'problem',
          name: 'Iscrizioni per canale di provenienza',
          problem: {
            text: "Questa immagine è fuori dalle cartelle di questa organizzazione, quindi l'applicazione non la mostra per sicurezza.",
            action: action('Chiedi di nuovo una versione più leggera'),
          },
        })}
      />
    </Column>
  ),
};

export const BesideTheChat: Story = {
  name: 'Beside the chat',
  render: () => {
    const tiles: [string, string | null, PictureTileProps][] = [
      ['press opens the side area (hover)', 'hover', sample({ opensBeside: true })],
      ['open there now', null, sample({ opensBeside: true, shownBeside: true })],
      ['open there, keyboard focus', 'focus', sample({ opensBeside: true, shownBeside: true })],
    ];
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-24)', padding: 'var(--space-8)' }}>
        {tiles.map(([label, state, props]) => {
          const tile = (
            <div style={{ width: 'var(--size-popover)' }}>
              <p style={{ color: 'var(--color-text-muted)', font: 'var(--font-small)' }}>{label}</p>
              <PictureTile {...props} />
            </div>
          );
          return state ? (
            <ForceState key={label} state={state as 'hover' | 'focus'} target=".ds-picture__stage">
              {tile}
            </ForceState>
          ) : (
            <div key={label}>{tile}</div>
          );
        })}
      </div>
    );
  },
};

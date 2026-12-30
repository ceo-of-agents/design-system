import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { streamColorNames } from '../../stream-colors';
import { italianNames, sampleNone, sampleStreams, sampleWords } from './sample';
import { StreamChip } from './StreamChip';
import { StreamFilter } from './StreamFilter';
import type { StreamFilterProps } from './StreamFilter';

const meta: Meta<typeof StreamFilter> = {
  title: 'Molecules/StreamFilter',
  tags: ['autodocs'],
  component: StreamFilter,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The filter chips of a list by stream: "All", one chip per stream in the order given, "+N", then the items without a stream. Two rows at most: chips that are on are placed first and are cut only when they alone need more room, then the other streams take what is left, cut down to 56 px of name and no wider than 144 px. "+N" opens a popover with one checkbox per stream not shown. Controlled, several chips can be on, "All" clears them. Render it only when there is at least one stream.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof StreamFilter>;

type DemoProps = Pick<StreamFilterProps, 'streams'> & Partial<StreamFilterProps> & { width: number; on?: string[] };

function Demo({ width, on = [], ...props }: DemoProps) {
  const [selected, setSelected] = useState<string[]>(on);
  return (
    <div style={{ width, maxWidth: '100%' }}>
      <StreamFilter {...sampleWords} none={sampleNone} {...props} selected={selected} onSelectedChange={setSelected} />
    </div>
  );
}

const column = { display: 'grid', gap: 'var(--space-24)', justifyItems: 'start' } as const;

export const Playground: Story = { render: () => <Demo width={268} streams={sampleStreams(8)} /> };

/** The content widths of a 256, 300 and 400 px panel. */
export const Widths: Story = {
  render: () => (
    <div style={column}>
      {[224, 268, 368].map((width) => (
        <Demo key={width} width={width} streams={sampleStreams(8)} on={['s1', 's3']} />
      ))}
    </div>
  ),
};

export const Amounts: Story = {
  render: () => (
    <div style={column}>
      {[1, 6, 10].flatMap((length) =>
        [[], ['s1'], ['s1', 's3'], ['s1', 's3', 's4']].map((on) =>
          on.length > length ? null : <Demo key={`${length}-${on.length}`} width={268} streams={sampleStreams(length)} on={on} />,
        ),
      )}
    </div>
  ),
};

/** Longer words: every chip still fits two rows. */
export const Italian: Story = {
  render: () => (
    <div style={column}>
      {[224, 268, 368].map((width) => (
        <Demo
          key={width}
          width={width}
          label="Filtra per stream"
          allLabel="Tutti"
          moreText={(hidden, on) => (on ? `+${hidden}, ${on} attivi` : `+${hidden}`)}
          moreLabel={(hidden, on) => `Mostra altri ${hidden} stream${on ? `, ${on} attivi` : ''}`}
          none={{ id: 'none', label: 'Senza stream', count: 1 }}
          streams={sampleStreams(8, italianNames)}
          on={width === 224 ? ['s1', 's2', 's3', 's4', 's5'] : ['s1']}
        />
      ))}
    </div>
  ),
};

const states = [
  { name: 'Rest', on: false, className: undefined },
  { name: 'Hover', on: false, className: 'is-hover' },
  { name: 'Pressed', on: false, className: 'is-pressed' },
  { name: 'On', on: true, className: undefined },
  { name: 'On, hover', on: true, className: 'is-hover' },
  { name: 'Keyboard focus', on: false, className: 'is-focus' },
];

export const StateGrid: Story = {
  render: () => (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${states.length + 1}, max-content)`, gap: 'var(--space-16)', alignItems: 'center', font: 'var(--font-small)', color: 'var(--color-text-muted)' }}>
      <span />
      {states.map((state) => <span key={state.name}>{state.name}</span>)}
      {[...streamColorNames, undefined].map((color) => (
        <div key={color ?? 'neutral'} style={{ display: 'contents' }}>
          <span>{color ?? 'neutral'}</span>
          {states.map((state) => (
            <span key={state.name}>
              <StreamChip on={state.on} color={color} aria-pressed={state.on} className={state.className}>
                <span className="ds-stream-chip__name">Hiring</span> <span className="ds-stream-chip__count">2</span>
              </StreamChip>
            </span>
          ))}
        </div>
      ))}
    </div>
  ),
};

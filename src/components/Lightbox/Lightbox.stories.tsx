import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { ForceState, placeholderImage } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { Lightbox } from './Lightbox';
import type { LightboxImage } from './Lightbox';

const images: LightboxImage[] = [
  { src: placeholderImage('plan.png', 'light'), alt: 'plan.png' },
  { src: placeholderImage('chart.png', 'mid'), alt: 'chart.png' },
  { src: placeholderImage('notes.png', 'dark'), alt: 'notes.png' },
];

const labels = {
  getLabel: (n: number, count: number) => `Image ${n} of ${count}`,
  previousLabel: 'Previous image',
  nextLabel: 'Next image',
  closeLabel: 'Close',
};

const meta: Meta<typeof Lightbox> = {
  title: 'Components/Lightbox',
  tags: ['autodocs'],
  component: Lightbox,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'An image viewer for the images of one message, on the scrim. The controls never sit bare on the scrim: Previous, Next and Close are Icon buttons (overlay variant) and the counter is a Chip on `bg.overlay`. It is a modal dialog labelled "Image n of count", announced politely when the image changes. Left and Right move, Escape closes, Tab is trapped, and focus returns to the thumbnail. Use it for images only; files open with the system.',
      },
    },
  },
  args: { ...labels, images, index: 0 },
  argTypes: { images: { control: false }, index: { control: { type: 'number', min: 0, max: 2 } } },
};
export default meta;
type Story = StoryObj<typeof Lightbox>;

export const Playground: Story = {
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    return (
      <div style={{ display: 'flex', gap: 'var(--space-8)' }}>
        {images.map((image, position) => (
          <button
            key={image.alt}
            type="button"
            aria-label={image.alt}
            style={{ border: 0, padding: 0, background: 'none', borderRadius: 'var(--radius-sm)' }}
            onClick={() => {
              setIndex(position);
              setOpen(true);
            }}
          >
            <img src={image.src} alt="" style={{ display: 'block', width: 'var(--size-thumb)', height: 'var(--size-thumb)', objectFit: 'cover', borderRadius: 'var(--radius-sm)' }} />
          </button>
        ))}
        <Lightbox {...args} open={open} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} />
      </div>
    );
  },
};

const noop = () => undefined;
const positions = ['first image', 'middle image', 'last image'] as const;
type Position = (typeof positions)[number];
const indexOf: Record<Position, number> = { 'first image': 0, 'middle image': 1, 'last image': 2 };

function Frame({ index, children }: { index: number; children?: never }) {
  void children;
  return (
    <div style={{ width: 'var(--size-toast)', height: 'calc(var(--size-toast) * 0.7)', display: 'grid' }}>
      <Lightbox inline open onClose={noop} images={images} index={index} onIndexChange={noop} {...labels} />
    </div>
  );
}

const controlStates = ['close hover', 'next focus-visible', 'next pressed'] as const;
type ControlState = (typeof controlStates)[number];
const forced: Record<ControlState, { state: ForcedState; target: string }> = {
  'close hover': { state: 'hover', target: '.ds-lightbox__close' },
  'next focus-visible': { state: 'focus', target: '.ds-lightbox__next' },
  'next pressed': { state: 'pressed', target: '.ds-lightbox__next' },
};

function Grid() {
  return (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <StateGrid states={positions} rows={[{ label: 'default', render: (p: Position) => <Frame index={indexOf[p]} /> }]} />
      <StateGrid
        states={controlStates}
        rows={[
          {
            label: 'controls',
            render: (s: ControlState) => (
              <ForceState state={forced[s].state} target={forced[s].target}>
                <Frame index={1} />
              </ForceState>
            ),
          },
        ]}
      />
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

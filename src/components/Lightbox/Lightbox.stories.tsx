import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { ForceState, placeholderImage } from '../_internal/overlay-story-kit';
import type { ForcedState } from '../_internal/overlay-story-kit';
import { pictureSrc } from '../Picture/picture-story-kit';
import { Lightbox } from './Lightbox';
import type { LightboxImage, LightboxProps } from './Lightbox';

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
  title: 'Molecules/Lightbox',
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

const extras = {
  zoom: { inLabel: 'Zoom in', fitLabel: 'Fit to window' },
  backing: { lightLabel: 'Show on a light background', darkLabel: 'Show on a dark background' },
};
const save = { id: 'save', label: 'Save a copy', icon: 'download' as const, onClick: noop };
const reveal = { id: 'reveal', label: 'Show in folder', icon: 'folder-open' as const, onClick: noop };

const chart: LightboxImage = {
  src: pictureSrc.chart,
  alt: 'orders.svg',
  name: '1. Orders by month',
  description: 'Orders by month, from 120 in July to 310 in December',
  width: 960,
  height: 600,
  scalable: true,
};
const mark = (name: string, src: string, backing: 'dark' | 'light'): LightboxImage => ({
  src,
  alt: name,
  name,
  backing,
  width: 400,
  height: 400,
  scalable: true,
});
const wide: LightboxImage = { src: pictureSrc.wide, alt: 'timeline.svg', name: 'Release timeline', width: 2000, height: 200, scalable: true };
const tall: LightboxImage = { src: pictureSrc.tall, alt: 'steps.svg', name: 'Onboarding steps', width: 200, height: 1000, scalable: true };

/** A rich lightbox drawn in place at a given size, moving between its images. */
function Rich({
  items,
  start = 0,
  width = '960px',
  height = '640px',
  ...props
}: Partial<LightboxProps> & { items: LightboxImage[]; start?: number; width?: string; height?: string }) {
  const [index, setIndex] = useState(start);
  return (
    <div style={{ width, height, maxWidth: '100%', display: 'grid', gridTemplate: 'minmax(0, 1fr) / minmax(0, 1fr)', position: 'relative' }}>
      <Lightbox
        inline
        open
        onClose={noop}
        images={items}
        index={index}
        onIndexChange={setIndex}
        {...labels}
        getLabel={(n, count) => (count > 1 ? `${items[n - 1]?.name}, ${n} of ${count}` : `${items[n - 1]?.name}`)}
        {...extras}
        actions={[save, reveal]}
        {...props}
      />
    </div>
  );
}

export const RichOne: Story = { name: 'Rich: one picture', render: () => <Rich items={[chart]} /> };

export const RichSeveral: Story = {
  name: 'Rich: several, disabled action',
  render: () => (
    <Rich
      items={[chart, mark('2. Black mark', pictureSrc.darkMark, 'light'), wide]}
      actions={[save, { ...reveal, disabled: true, disabledReason: 'The file was moved or deleted' }]}
    />
  ),
};

export const RichBackings: Story = {
  name: 'Rich: transparent on both backings',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <Rich items={[mark('Black mark', pictureSrc.darkMark, 'light')]} height="420px" />
      <Rich items={[mark('White mark', pictureSrc.lightMark, 'dark')]} height="420px" />
    </div>
  ),
};

export const RichWide: Story = { name: 'Rich: very wide (zoom to read)', render: () => <Rich items={[wide]} /> };

export const RichTall: Story = { name: 'Rich: very tall (zoom to read)', render: () => <Rich items={[tall]} /> };

export const RichLongText: Story = {
  name: 'Rich: long description and labels at 960 x 640',
  render: () => (
    <Rich
      items={[
        {
          ...chart,
          name: '1. Orders by month and by region, compared with the same months of the year before',
          description:
            'Orders by month and by region. July 120, August 135, September 180, October 215, November 260, December 310. The north grows fastest, from 40 to 140; the south stays near 50 all year; the islands double in the last two months. Compared with the year before, every month is higher, December by more than a third.',
        },
        mark('2. Black mark', pictureSrc.darkMark, 'light'),
      ]}
      previousLabel="Immagine precedente nella serie"
      nextLabel="Immagine successiva nella serie"
      closeLabel="Chiudi la visualizzazione"
      zoom={{ inLabel: 'Ingrandisci ancora di più', fitLabel: 'Adatta alla finestra intera' }}
      actions={[{ ...save, label: 'Salva una copia sul computer…' }, { ...reveal, label: 'Mostra nella cartella del computer' }]}
    />
  ),
};

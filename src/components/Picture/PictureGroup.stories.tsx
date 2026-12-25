import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Lightbox } from '../Lightbox/Lightbox';
import { PictureGroup } from './PictureGroup';
import type { PictureGroupProps } from './PictureGroup';
import { groupLabels, numbered, pictureSrc, sample } from './picture-story-kit';

const meta: Meta<typeof PictureGroup> = {
  title: 'Molecules/Picture group',
  tags: ['autodocs'],
  component: PictureGroup,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The pictures of one place in an answer. One draws as a single tile; two or more are a named list of equal 4 to 3 stages, 2 columns under a group width of 560 and, from there, 2 for two or four pictures and 3 otherwise. Over six, the rest opens with one button and focus moves to the first new picture. The columns follow the group, not the window.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof PictureGroup>;

const widths = { narrow: '412px', wide: 'var(--size-chat-max)' };

function Group({ count, width = 'wide', ...props }: Partial<PictureGroupProps> & { count: number; width?: keyof typeof widths }) {
  return (
    <div style={{ width: widths[width], maxWidth: '100%', marginBottom: 'var(--space-32)' }}>
      <PictureGroup pictures={numbered(count)} {...groupLabels(count)} {...props} />
    </div>
  );
}

export const OneToSix: Story = {
  name: 'One, two, three and six',
  render: () => (
    <>
      {[1, 2, 3, 6].map((count) => (
        <Group key={count} count={count} />
      ))}
    </>
  ),
};

export const OverSix: Story = {
  render: () => (
    <>
      <Group count={8} />
      <Group count={8} defaultExpanded />
    </>
  ),
};

export const Narrow: Story = {
  name: 'Narrow column',
  render: () => (
    <>
      {[2, 3, 6].map((count) => (
        <Group key={count} count={count} width="narrow" />
      ))}
    </>
  ),
};

const mixed = numbered(3);
mixed[1] = {
  ...mixed[1]!,
  status: 'problem',
  problem: { text: 'This picture is too big to show here.', action: { label: 'Ask for a smaller one', onClick: () => undefined } },
};

export const WithAProblem: Story = {
  render: () => (
    <>
      <Group count={3} pictures={mixed} />
      <Group count={3} pictures={mixed} width="narrow" />
    </>
  ),
};

export const BackingsInOneGroup: Story = {
  render: () => (
    <Group
      count={2}
      pictures={[
        { id: 'dark', ...sample({ name: '1. Black mark', src: pictureSrc.darkMark, width: 400, height: 400, backing: 'light' }) },
        { id: 'light', ...sample({ name: '2. White mark', src: pictureSrc.lightMark, width: 400, height: 400, backing: 'dark' }) },
      ]}
    />
  ),
};

export const MixedShapes: Story = {
  render: () => (
    <Group
      count={3}
      pictures={[
        { id: 'wide', ...sample({ name: '1. Very wide', src: pictureSrc.wide, width: 2000, height: 200 }) },
        { id: 'tall', ...sample({ name: '2. Very tall', src: pictureSrc.tall, width: 200, height: 1000 }) },
        { id: 'small', ...sample({ name: '3. Small bitmap', src: pictureSrc.small, width: 32, height: 32, scalable: false }) },
      ]}
    />
  ),
};

/** The group opening the lightbox, as an app would wire them. */
export const WithLightbox: Story = {
  render: function Render() {
    const [index, setIndex] = useState<number | null>(null);
    const [last, setLast] = useState(0);
    const pictures = numbered(3).map((picture, i) => ({
      ...picture,
      onOpen: () => {
        setIndex(i);
        setLast(i);
      },
    }));
    const at = index ?? last;
    return (
      <div style={{ width: widths.wide, maxWidth: '100%' }}>
        <PictureGroup pictures={pictures} {...groupLabels(3)} />
        <Lightbox
          open={index !== null}
          onClose={() => setIndex(null)}
          images={pictures.map((p) => ({
            src: p.src!,
            alt: p.name,
            name: p.name,
            description: p.description,
            width: p.width,
            height: p.height,
            scalable: true,
          }))}
          index={at}
          onIndexChange={(next) => {
            setIndex(next);
            setLast(next);
          }}
          getLabel={(n, count) => `${pictures[n - 1]?.name}, ${n} of ${count}`}
          previousLabel="Previous image"
          nextLabel="Next image"
          closeLabel="Close"
          zoom={{ inLabel: 'Zoom in', fitLabel: 'Fit to window' }}
          actions={[{ id: 'save', label: 'Save a copy', icon: 'download', onClick: () => undefined }]}
        />
      </div>
    );
  },
};

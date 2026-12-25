import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid } from '../_internal/controls-story-kit';
import { AttachmentList, FileAttachment, ImageAttachment, ReplyChip } from './Attachment';
import type { AttachmentStatus } from './Attachment';

/** A small gradient picture, inline, so the stories need no network. */
const picture = (a: string, b: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="96" height="96" fill="url(#g)"/><circle cx="64" cy="32" r="10" fill="white" opacity="0.7"/><path d="M0 80 L30 48 L52 70 L68 54 L96 82 V96 H0Z" fill="white" opacity="0.55"/></svg>`,
  )}`;
const chart = picture('#7DA2C8', '#2F4B6B');
const photo = picture('#C8A27D', '#6B4B2F');

const meta: Meta<typeof FileAttachment> = {
  title: 'Molecules/Attachment',
  tags: ['autodocs'],
  component: FileAttachment,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Attachments in the composer and in a message. `FileAttachment` is a chip (attach icon, name cut in the middle so the extension stays, a 24 px remove button); in a message it is openable: the whole chip is one button. `ImageAttachment` is a 48 px thumbnail with a corner remove button on the overlay surface, or a tile of the message image grid. `ReplyChip` quotes the message being answered. Uploading shows a spinner in place of the icon; an error is a danger chip, with a dismiss button only when it has `onRemove`. `AttachmentList` moves focus after a removal to the next attachment, else to the element from `fallbackFocus` (the message field). With `leaving` and `onLeft` (set `leaving` when `onRemove` is called, drop the item in `onLeft`) a removed attachment fades out (fast, exit) and then its width and gap close (fold, move); under reduced motion the removal takes one frame. Without them the removal is instant. The lightbox is a separate component.',
      },
    },
  },
  args: { name: 'quarterly-report-final.pdf', removeLabel: 'Remove quarterly-report-final.pdf', onRemove: () => {} },
  decorators: [
    (Story) => (
      <AttachmentList label="Attachments" style={{ width: 'var(--size-popover)' }}>
        <Story />
      </AttachmentList>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof FileAttachment>;

export const Playground: Story = {};

function ComposerDemo() {
  const [items, setItems] = useState(['quarterly-report-final.pdf', 'chart.png', 'pricing.csv', 'photo.png']);
  const field = useRef<HTMLTextAreaElement>(null);
  // Removal keeps the item mounted while it leaves (`leaving`), then drops it in `onLeft`.
  const [leaving, setLeaving] = useState<string[]>([]);
  const remove = (name: string) => setLeaving((all) => [...all, name]);
  const drop = (name: string) => {
    setItems((all) => all.filter((x) => x !== name));
    setLeaving((all) => all.filter((x) => x !== name));
  };
  return (
    <div style={{ display: 'grid', gap: 'var(--space-8)', width: 'var(--size-popover)' }}>
      <AttachmentList label="Attachments" fallbackFocus={() => field.current}>
        <ReplyChip label="Replying to" text="Can you check the numbers before Friday?" removeLabel="Remove reply" onRemove={() => {}} />
        {items.map((name) =>
          name.endsWith('.png') ? (
            <ImageAttachment key={name} name={name} src={name === 'chart.png' ? chart : photo} removeLabel={`Remove ${name}`} onRemove={() => remove(name)} leaving={leaving.includes(name)} onLeft={() => drop(name)} />
          ) : (
            <FileAttachment key={name} name={name} removeLabel={`Remove ${name}`} onRemove={() => remove(name)} leaving={leaving.includes(name)} onLeft={() => drop(name)} />
          ),
        )}
      </AttachmentList>
      <textarea ref={field} aria-label="Message" rows={2} placeholder="Remove an attachment: focus moves on" />
    </div>
  );
}
export const ComposerPlayground: Story = { name: 'Composer playground (exit, gap close, focus after removal)', decorators: [], render: () => <ComposerDemo /> };

const states = ['default', 'focus-visible', 'uploading', 'error'] as const;
type State = (typeof states)[number];
const status = (s: State): AttachmentStatus => (s === 'uploading' ? 'uploading' : s === 'error' ? 'error' : 'ready');
const cls = (s: State) => (s === 'focus-visible' ? 'is-focus' : undefined);
const one = (node: ReactNode) => <AttachmentList label="Example">{node}</AttachmentList>;

function Grid() {
  return (
    <>
      <StateGrid
        states={states}
        rows={[
          {
            label: 'File chip',
            render: (s: State) =>
              one(
                <FileAttachment
                  name="report-q3.pdf"
                  status={status(s)}
                  className={cls(s)}
                  removeLabel="Remove report-q3.pdf"
                  onRemove={() => {}}
                  uploadingLabel="Uploading report-q3.pdf"
                  errorLabel="Could not attach report-q3.pdf"
                />,
              ),
          },
          {
            label: 'Image thumbnail',
            render: (s: State) =>
              one(
                <ImageAttachment
                  name="chart.png"
                  src={chart}
                  status={status(s)}
                  className={cls(s)}
                  removeLabel="Remove chart.png"
                  onRemove={() => {}}
                  uploadingLabel="Uploading chart.png"
                  errorLabel="Could not attach chart.png"
                />,
              ),
          },
          {
            label: 'Reply chip',
            render: (s: State) =>
              s === 'default' || s === 'focus-visible'
                ? one(<ReplyChip label="Replying to" text="Can you check the numbers before Friday?" removeLabel="Remove reply" onRemove={() => {}} className={cls(s)} />)
                : null,
          },
        ]}
      />
      <StateGrid
        states={['default', 'hover', 'pressed', 'focus-visible'] as const}
        rows={[
          {
            label: 'Openable file chip',
            render: (s: string) =>
              one(<FileAttachment name="budget-2027.xlsx" onOpen={() => {}} className={s === 'hover' ? 'is-hover' : s === 'pressed' ? 'is-pressed' : s === 'focus-visible' ? 'is-focus' : undefined} />),
          },
          {
            label: 'Image tile',
            render: (s: string) => (
              <div style={{ width: 'var(--size-avatar-96)' }}>
                <AttachmentList label="Image" layout="grid">
                  <ImageAttachment name="photo.png" src={photo} placement="message" onOpen={() => {}} className={s === 'focus-visible' ? 'is-focus' : undefined} />
                </AttachmentList>
              </div>
            ),
          },
        ]}
      />
    </>
  );
}

export const StateGridStory: Story = { name: 'State grid', decorators: [], render: () => <Grid /> };

export const MessageGrid: Story = {
  name: 'Message image grid and files',
  decorators: [],
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-8)', width: 'var(--size-popover)' }}>
      <AttachmentList label="Images in the message" layout="grid">
        <ImageAttachment name="chart.png" src={chart} placement="message" onOpen={() => {}} />
        <ImageAttachment name="photo.png" src={photo} placement="message" onOpen={() => {}} />
        <ImageAttachment name="chart-2.png" src={chart} placement="message" onOpen={() => {}} />
        <FileAttachment name="Image 4" status="error" errorLabel="Image not available" />
      </AttachmentList>
      <AttachmentList label="Files in the message">
        <FileAttachment name="budget-2027.xlsx" onOpen={() => {}} />
        <FileAttachment name="quarterly-report-final.pdf" onOpen={() => {}} />
      </AttachmentList>
    </div>
  ),
};

export const FileWithSize: Story = {
  name: 'File with size',
  decorators: [],
  render: () => (
    <AttachmentList label="Attachments">
      <FileAttachment name="quarterly-report-final.pdf" size="2.4 MB" removeLabel="Remove quarterly-report-final.pdf" onRemove={() => {}} />
      <FileAttachment name="notes.md" size="12 KB" onOpen={() => {}} />
    </AttachmentList>
  ),
};

export const OpenableThumbnails: Story = {
  name: 'Composer thumbnails that open',
  decorators: [],
  render: () => (
    <AttachmentList label="Attachments" onOpenAttachment={() => {}}>
      <ImageAttachment name="chart.png" src={chart} openLabel="Open chart.png" removeLabel="Remove chart.png" onRemove={() => {}} />
      <ImageAttachment name="photo.png" src={photo} openLabel="Open photo.png" removeLabel="Remove photo.png" onRemove={() => {}} />
    </AttachmentList>
  ),
};

export const FileKinds: Story = {
  name: 'File kinds (icon from the MIME type)',
  decorators: [],
  render: () => (
    <AttachmentList label="Attachments">
      <FileAttachment name="demo.mp4" mimeType="video/mp4" size="48 MB" onOpen={() => {}} />
      <FileAttachment name="memo.m4a" mimeType="audio/mp4" size="3.1 MB" onOpen={() => {}} />
      <FileAttachment name="quarterly-report-final.pdf" mimeType="application/pdf" size="2.4 MB" onOpen={() => {}} />
      <FileAttachment name="chart.png" mimeType="image/png" size="210 KB" onOpen={() => {}} />
      <FileAttachment name="notes.txt" mimeType="text/plain" size="2 KB" onOpen={() => {}} />
    </AttachmentList>
  ),
};

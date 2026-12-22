import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { FileAttachment, AttachmentList } from '../Attachment/Attachment';
import { InboxBanner } from '../ChatThread/ChatParts';
import { ConfirmBar } from '../ConfirmBar/ConfirmBar';
import { Select } from '../Select/Select';
import { Composer, ComposerDropZone, ComposerHandoffChip } from './Composer';
import type { ComposerProps } from './Composer';

const meta: Meta<typeof Composer> = {
  title: 'Organisms/Composer',
  tags: ['autodocs'],
  component: Composer,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The message box. A raised shell holds chips, attachments and the input row (Attach, a text area that grows to eight lines, Send); the footer holds the hint on the left and, on the right, the handoff chip, three quiet selects and a note. Enter sends, Shift+Enter adds a line, Enter during IME composition does not send. Esc removes the quote or the reply chip and leaves focus in the text area. A quote with a label is a block (label, up to two lines, remove at the top end). Focus-within darkens the hairline; a drag of files over the thread darkens it too and tints the shell, and both colour changes run in the fast time on the move curve. The text area grows by a fold (move), not by a jump. Wrap the thread and the composer in `ComposerDropZone` so a drag of files anywhere over the thread gives the shell the dragover look. Reduced motion: the colours change in one frame and the field grows at once.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof Composer>;

const common = {
  textareaLabel: 'Message Sam',
  placeholder: 'Message Sam',
  attachLabel: 'Attach files',
  attachTooltip: 'Attach files (the model does not read video natively)',
  sendLabel: 'Send',
  hint: 'Enter to send, Shift+Enter for a new line',
  commandHint: 'Runs as you in the project folder after you confirm. The output goes to Sam with your next message.',
} satisfies Partial<ComposerProps>;

const selects = (
  <>
    <Select variant="quiet" size="sm" aria-label="Model for this chat" defaultValue="a">
      <option value="a">Model: Standard</option>
    </Select>
    <Select variant="quiet" size="sm" aria-label="Effort for this chat" defaultValue="m">
      <option value="m">Effort: Medium</option>
    </Select>
    <Select variant="quiet" size="sm" aria-label="Permission mode for this organisation" defaultValue="ask">
      <option value="ask" title="Each step asks you first">
        Mode: Ask
      </option>
    </Select>
  </>
);

function Live(props: Partial<ComposerProps>) {
  const [value, setValue] = useState(props.value ?? '');
  return <Composer {...common} selects={selects} onSend={() => setValue('')} {...props} value={value} onChange={setValue} />;
}

export const Idle: Story = { render: () => <Live /> };

export const At960px: Story = {
  name: 'At 960 px',
  render: () => (
    <div style={{ width: 960, maxWidth: '100%' }}>
      <Live />
    </div>
  ),
  parameters: { docs: { description: { story: 'In a 960 px container. The hint is never cut with an ellipsis: when the whole text does not fit on its line it is hidden.' } } },
};

export const WithChips: Story = {
  render: () => (
    <Live
      chips={[
        { id: 'r', kind: 'resume', label: 'Resuming:', text: 'Launch plan', removeLabel: 'Stop resuming this chapter', onRemove: () => undefined },
        { id: 'q', kind: 'quote', text: 'Can we move the date?', openLabel: 'Go to the quoted message: Can we move the date?', onOpen: () => undefined, removeLabel: 'Remove the quote', onRemove: () => undefined },
        { id: 'p', kind: 'reply', label: 'Replying to:', text: 'Approve the launch copy', removeLabel: 'Stop replying to this item', onRemove: () => undefined },
      ]}
    />
  ),
};

const block = {
  id: 'q',
  kind: 'quote' as const,
  label: 'Reply to Sam',
  removeLabel: 'Remove the quote',
  onRemove: () => undefined,
};

export const QuoteBlock: Story = {
  name: 'Quote block (short, long, cut, no jump)',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-16)' }}>
      <Live chips={[{ ...block, text: 'The launch moves to Friday.', openLabel: 'Go to the quoted message: The launch moves to Friday.', onOpen: () => undefined }]} />
      <Live chips={[{ ...block, text: 'We can move the launch to Friday if the copy is approved by Wednesday, the pricing page is updated, and the two open questions about the trial are answered before the notes go out to everyone on the list.', openLabel: 'Go to the quoted message: We can move the launch to Friday if the copy is approved by Wednesday, the pricing page is updated, and the two open questions about the trial are answered before the notes go out to everyone on the list.', onOpen: () => undefined }]} />
      <Live chips={[{ ...block, label: 'Reply to your message, first 2,000 characters', text: 'First line\nSecond line\nThird line is not shown', openLabel: 'Go to the quoted message: First line Second line Third line is not shown', onOpen: () => undefined }]} />
      <Live chips={[{ ...block, text: 'This message is no longer loaded, so there is no jump.' }]} />
    </div>
  ),
};

export const WithAttachments: Story = {
  render: () => (
    <Live
      hasAttachments
      videoNote="Videos are not read natively by the model: it gets the file path and can use tools on it, for example to extract frames."
      attachments={
        <AttachmentList label="Attachments">
          <FileAttachment name="report.pdf" removeLabel="Remove report.pdf" onRemove={() => undefined} />
          <FileAttachment name="clip.mp4" icon="image" removeLabel="Remove clip.mp4" onRemove={() => undefined} />
        </AttachmentList>
      }
    />
  ),
};

const longName = 'Message Customer Research, Onboarding and Long Term Partnership Operations Team';

export const LongPlaceholder: Story = {
  name: 'Long placeholder',
  parameters: { docs: { description: { story: 'A placeholder that does not fit on one line is cut with an ellipsis (at the edge while the box has focus, as browsers do): the empty box stays one line tall. Typed text still grows it. The whole placeholder stays in the attribute for assistive technology.' } } },
  render: () => <Live textareaLabel={longName} placeholder={longName} />,
};

export const Alignment: Story = {
  name: 'Alignment (one line and four lines)',
  parameters: { docs: { description: { story: 'With one line, Attach and Send are centred on the text line. As the text grows they stay pinned to the bottom, centred on the last line.' } } },
  render: () => (
    <>
      <Live value="One line of text" />
      <Live value={'Four lines of text\nSecond line\nThird line\nFourth line'} />
    </>
  ),
};

export const EightLines: Story = {
  name: 'Eight lines (the limit)',
  parameters: { docs: { description: { story: 'The input grows to eight lines of body type, then scrolls. Attach and Send stay on the last line.' } } },
  render: () => <Live value={Array.from({ length: 8 }, (_, i) => `Line ${i + 1} of the message`).join('\n')} />,
};

export const CommandMode: Story = { render: () => <Live value="!ls notes" /> };

export const Footer: Story = {
  render: () => <Live handoffChip={<ComposerHandoffChip>2 handoffs waiting</ComposerHandoffChip>} note="Applies from your next message" />,
};

export const WithHandoffBanner: Story = {
  name: 'Composer with handoff banner',
  parameters: { docs: { description: { story: 'The `notice` slot sits above the shell in the composer column: the banner has the shell\'s width and left and right edges (760 at most, the compact gutter on narrow windows) and 8 px above it.' } } },
  render: () => (
    <Live notice={<InboxBanner text="2 handoff notes waiting: Nora, Ivo" actionLabel="Ask Maya to read them" />} />
  ),
};

export const At960pxWithHandoffBanner: Story = {
  name: 'Composer with handoff banner at 960 px',
  render: () => (
    <div style={{ width: 960, maxWidth: '100%' }}>
      <Live notice={<InboxBanner text="1 handoff note waiting: Nora" actionLabel="Ask Maya to read it" />} />
    </div>
  ),
};

export const Error: Story = { render: () => <Live value="Hello" error="Could not send the message. Check the connection and try again." /> };

export const Disabled: Story = { render: () => <Live disabled placeholder="Waiting for the handoff…" /> };

export const WithConfirmBar: Story = {
  name: 'With auto mode confirm bar',
  render: () => (
    <Live confirm={<ConfirmBar autoFocus={false} question="Switch to Auto mode?" confirmLabel="Switch to Auto mode" cancelLabel="Cancel" onConfirm={() => undefined} onCancel={() => undefined} />} />
  ),
};

export const DragOver: Story = {
  name: 'Drag and drop (drag files here)',
  parameters: { docs: { description: { story: 'Drag a file over the area: the shell colours change (fast, move) and change back when the drag leaves.' } } },
  render: () => (
    <ComposerDropZone onDropFiles={() => undefined}>
      <div style={{ minHeight: 'var(--size-popover)', display: 'grid', alignContent: 'end' }}>
        <Live />
      </div>
    </ComposerDropZone>
  ),
};

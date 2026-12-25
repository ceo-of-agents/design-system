import { useEffect, useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { InboxBanner } from '../ChatThread/ChatParts';
import { Composer } from '../Composer/Composer';
import { HeldNotesDialog } from './HeldNotesDialog';
import type { HeldNote, HeldNotesDialogProps } from './HeldNotesDialog';

const labels = {
  unreadable: 'This note could not be read. It is still in the org.',
  retry: 'Try again',
  empty: 'This note has no text.',
  cut: 'Only the first part is shown.',
  gone: 'No longer set aside',
  loading: 'Loading the note',
};
const ask = { label: 'Ask Sam where it stands', onAsk: () => undefined };

const body = (
  <>
    <h2>What is left</h2>
    <p>Robin finished a first draft of the new pricing page. It still has to be compared with what customers ask most often.</p>
    <h2>Where we are</h2>
    <ul>
      <li>The three main paragraphs are written.</li>
      <li>
        The comparison table needs a check, see <code>pricing.md</code>.
      </li>
    </ul>
    <pre>
      <code>{'plan: monthly\nseats: per person'}</code>
    </pre>
    <p>
      The questions are collected in the <a href="https://example.com">shared list</a>.
    </p>
  </>
);

const pricing: HeldNote = { id: 'pricing', title: 'Check the pricing page', meta: 'From Robin (Marketing), since 12 December', state: 'ready', body };
const delivery: HeldNote = { id: 'delivery', title: 'Repeated questions about delivery times', meta: 'From Lee (Support), since 8 December', state: 'ready', body };
const unknown: HeldNote = { id: 'unknown', title: 'Note from unknown sender', meta: 'From unknown sender', state: 'ready', body };

const meta: Meta<typeof HeldNotesDialog> = {
  title: 'Organisms/HeldNotesDialog',
  tags: ['autodocs'],
  component: HeldNotesDialog,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The notes set aside for later, read only: one disclosure per note, separator lines between them. With one note its row starts open. An open row has the one action (a question, which closes the dialog) and then the text. No footer and no filled button. Drawn inline here; the real one renders in a portal.',
      },
    },
  },
  args: {
    open: true,
    inline: true,
    onClose: () => undefined,
    title: 'Set aside for later',
    closeLabel: 'Close',
    intro: 'Notes left for Sam to pick up later. What needs you is in “Waiting on you”.',
    notes: [pricing],
    ask,
    labels,
  },
};
export default meta;
type Story = StoryObj<typeof HeldNotesDialog>;

export const OneNote: Story = { name: 'One note' };
export const ThreeNotes: Story = { name: 'Three notes', args: { notes: [delivery, pricing, unknown] } };
export const Loading: Story = { args: { notes: [{ ...pricing, state: 'loading', body: undefined }] } };
export const Unreadable: Story = { args: { notes: [{ ...pricing, state: 'unreadable', body: undefined }], onRetry: () => undefined } };
export const Cut: Story = { name: 'Only the first part', args: { notes: [{ ...pricing, cut: true }] } };
export const Empty: Story = { args: { notes: [{ ...pricing, state: 'empty', body: undefined }] } };
export const GoneClosed: Story = { name: 'No longer set aside, closed', args: { notes: [{ ...pricing, gone: true }, delivery] } };
export const GoneWhileOpen: Story = { name: 'No longer set aside while open', args: { notes: [{ ...pricing, gone: true }] } };
export const NoAsk: Story = { name: 'Nothing to ask (closed org)', args: { ask: undefined } };
export const AskWithReason: Story = { name: 'Cannot ask, with the reason', args: { ask: { ...ask, disabledReason: 'Sign in again to send a message.' } } };

export const LongText: Story = {
  name: 'Long titles and longer text',
  args: {
    title: 'Set aside for later, to be picked up when there is time',
    intro: 'These are the notes that were left for Sam, your chief of staff, to pick up again at a later moment. Everything that actually needs something from you is listed under “Waiting on you”.',
    ask: { label: 'Ask Sam where this note currently stands and what is left', onAsk: () => undefined, disabledReason: 'Your sign-in has expired: sign in again before you can send a message to Sam.' },
    notes: [
      {
        ...pricing,
        title: 'Collect every question customers keep asking about delivery times, refunds and plan changes in one single list before spring',
        meta: 'From the department that looks after onboarding, long term partnerships and customer research, since 12 December of last year',
      },
      { ...delivery, title: 'Averylongtitlewithoutspacesthathastobreakinsidethedialoginsteadofwideningit' },
    ],
  },
};

function Arriving(args: HeldNotesDialogProps) {
  const [notes, setNotes] = useState([pricing]);
  useEffect(() => {
    const timer = setTimeout(() => setNotes([pricing, delivery]), 2000);
    return () => clearTimeout(timer);
  }, []);
  return <HeldNotesDialog {...args} notes={notes} />;
}

export const NewNoteArriving: Story = { name: 'A note arriving (after two seconds)', render: (args) => <Arriving {...args} /> };

function FromTheLine(args: HeldNotesDialogProps) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <p role="status">{sent}</p>
      <Composer
        ref={box}
        textareaLabel="Message Sam"
        placeholder="Message Sam"
        attachLabel="Attach files"
        sendLabel="Send"
        hint="Enter to send, Shift+Enter for a new line"
        value=""
        onChange={() => undefined}
        onSend={() => undefined}
        notice={<InboxBanner held text="Set aside for later: 3 notes" onOpen={() => setOpen(true)} />}
      />
      <HeldNotesDialog
        {...args}
        inline={false}
        open={open}
        onClose={() => setOpen(false)}
        notes={[delivery, pricing, { ...unknown, gone: true }]}
        ask={{ label: 'Ask Sam where it stands', onAsk: (id) => setSent(`Asked about ${id}.`) }}
        fallbackFocus={box}
        focusAfterAsk={box}
      />
    </>
  );
}

export const OpenFromTheLine: Story = { name: 'Open from the line (interactive)', render: (args) => <FromTheLine {...args} /> };

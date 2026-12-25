import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { AttachmentList, FileAttachment, ImageAttachment } from '../Attachment/Attachment';
import { Button } from '../Button/Button';
import { ConfirmBar } from '../ConfirmBar/ConfirmBar';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { ReplyQuotes } from './ChatParts';
import { useThreadHistory } from './useThreadHistory';
import { ChatMessage, ChatThread, CommandMessage, DayDivider, HandoffCard, SystemLine, ThreadEmpty, TurnActivity } from './ChatThread';

const meta: Meta<typeof ChatThread> = {
  title: 'Organisms/ChatThread',
  tags: ['autodocs'],
  component: ChatThread,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The conversation: a polite log (`role="log"`) with messages, a handoff card, system lines, dividers, a command message, the turn activity line and a jump button. A user message is a soft plate flush right with a tail; an assistant message sits on the page. Rows from the same author are follow-on rows (no avatar or name; the time shows on hover and keyboard focus). New messages enter once (the shared enter: a short fade and a small slide); Jump to latest enters in the fast time; the live phase text shimmers and the done check pops once. Under reduced motion every one of these is a one-frame fade or plain.',
      },
    },
  },
  args: { label: 'Chat with Sam' },
};
export default meta;
type Story = StoryObj<typeof ChatThread>;

const frame = { height: 'var(--size-viewport)', maxHeight: '100vh' } as const;

export const Conversation: Story = {
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <DayDivider label="Tuesday 17 December" />
        <ChatMessage author="you" name="You" time="09:41" delivery={{ state: 'taken', label: 'Read. The agent has taken this message in.' }}>
          What is waiting on me today?
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:42" onCopy={() => undefined} copyLabel="Copy message" above={<TurnActivity state="done" summary="2 steps, 0:14" stepsLabel="Steps" steps={[{ text: 'Reading', detail: 'notes.md', duration: '2 s' }, { text: 'Searching the folder' }]} />}>
          Two things: the launch copy needs your approval, and a date needs picking.
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:42" continuation>
          The date is due on 20 January.
        </ChatMessage>
        <HandoffCard department="Research" title="Research handed over: Market notes" note="Taken from an earlier note" />
        <SystemLine>Context compacted to keep the work going.</SystemLine>
        <ChatMessage author="you" name="You" time="09:44" delivery={{ state: 'queued', label: 'Sent. Waiting in the queue: it reads this at its next step.' }} onStopAndReplace={() => undefined} stopAndReplaceLabel="Stop and replace">
          Also add the pricing page.
        </ChatMessage>
        <TurnActivity state="live" phase="Reading notes.md" timer="0:14" />
      </ChatThread>
    </div>
  ),
};

export const DeliveryTicks: Story = {
  name: 'Delivery ticks (sent, read, withdrawn)',
  parameters: { docs: { description: { story: 'The ticks trail the last line of text inside the user bubble, bottom right (WhatsApp style); they drop to a new line only when the last line is too long to share it. Sent is muted, read is primary. A withdrawn message shows a word under the bubble. One-line and multi-line messages.' } } },
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ChatMessage author="you" name="You" time="09:41" delivery={{ state: 'queued', label: 'Sent. Waiting in the queue.' }}>
          Sent, one line.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:42" delivery={{ state: 'taken', label: 'Read.' }}>
          Read, one line.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:43" delivery={{ state: 'queued', label: 'Sent. Waiting in the queue.' }}>
          {'Sent, several lines.\nThe second line.\nThe third line, a little longer than the others so the bubble is wide.'}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" delivery={{ state: 'taken', label: 'Read.' }}>
          {'Read, several lines.\nThe second line.\nThe third line.'}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" delivery={{ state: 'queued', label: 'Sent. Waiting in the queue.' }}>
          A longer message that wraps over several lines inside the bubble, so the ticks sit at the end of the last line of text and not on a line of their own below it.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" delivery={{ state: 'taken', label: 'Read.' }}>
          This last line is as wide as the bubble can be, so the ticks drop below it.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:45" delivery={{ state: 'withdrawn', label: 'Withdrawn' }}>
          Withdrawn message.
        </ChatMessage>
      </ChatThread>
    </div>
  ),
};

export const WithJumpButton: Story = {
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args} forceJump hasNewMessages jumpLabel="Jump to latest" jumpLabelWithNew="Jump to latest (new messages)">
        <ChatMessage author="assistant" name="Sam" time="09:42">
          A message above the fold.
        </ChatMessage>
      </ChatThread>
    </div>
  ),
};

/** Scroll up in the thread: the button enters. Press it or scroll back to the end: it sinks and fades (fast, exit), then goes. Focus moves to the log after a press, never to the page body. One frame under reduced motion. */
export const JumpButtonExit: Story = {
  name: 'Jump button: enter and exit',
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args} jumpLabel="Jump to latest">
        {Array.from({ length: 24 }, (_, i) => (
          <ChatMessage key={i} author={i % 2 ? 'you' : 'assistant'} name={i % 2 ? 'You' : 'Sam'} time="09:42" instant>
            Message {i + 1}. Scroll up to bring the jump button in.
          </ChatMessage>
        ))}
      </ChatThread>
    </div>
  ),
};

function HistoryDemo() {
  const total = 400;
  const { start, topSentinelRef, loadingOlder } = useThreadHistory({ total, initial: 40, page: 30, onLoadOlder: () => new Promise((resolve) => setTimeout(resolve, 600)) });
  return (
    <div style={frame}>
      <ChatThread label="Chat with Sam" stickToBottom loadingOlder={loadingOlder} topSentinelRef={start > 0 ? topSentinelRef : undefined}>
        {Array.from({ length: total - start }, (_, i) => {
          const n = start + i;
          return (
            <ChatMessage key={n} author={n % 2 ? 'you' : 'assistant'} name={n % 2 ? 'You' : 'Sam'} time="09:42" instant>
              Message {n + 1} of {total}. Scroll up: older rows are added when the top comes within one screen, and your place holds.
            </ChatMessage>
          );
        })}
      </ChatThread>
    </div>
  );
}

/** A long thread: only the newest rows are drawn at first, older ones are paged in above (rows off screen are skipped by the browser). The log is busy while they load. */
export const LongThread: Story = { name: 'Long thread (paged history)', render: () => <HistoryDemo /> };

export const TurnMotion: Story = {
  name: 'Turn: live, then done',
  parameters: {
    docs: {
      description: {
        story:
          'While the agent works the phase text shimmers on the shared live phase and the timer stays plain. Press "Finish the turn": the done check pops once and the activity becomes the "N steps, m:ss" toggle; the steps open with a fold. "Send a message" shows a message entering; "Replay" starts again. Reduced motion: plain text, no pop, one-frame fades.',
      },
    },
  },
  render: function Render(args) {
    const [done, setDone] = useState(false);
    const [messages, setMessages] = useState(1);
    return (
      <div style={frame}>
        <div style={{ display: 'flex', gap: 'var(--space-8)', padding: 'var(--space-8) var(--space-16)' }}>
          <Button size="sm" onClick={() => setDone(true)} disabled={done}>
            Finish the turn
          </Button>
          <Button size="sm" variant="quiet" onClick={() => setMessages((n) => n + 1)}>
            Send a message
          </Button>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              setDone(false);
              setMessages(1);
            }}
          >
            Replay
          </Button>
        </div>
        <ChatThread {...args}>
          {Array.from({ length: messages }, (_, i) => (
            <ChatMessage key={i} author={i % 2 === 0 ? 'you' : 'assistant'} name={i % 2 === 0 ? 'You' : 'Sam'} time="09:41">
              {i === 0 ? 'What is waiting on me today?' : `Another message (${i + 1})`}
            </ChatMessage>
          ))}
          {done ? (
            <TurnActivity state="done" justDone summary="2 steps, 0:14" stepsLabel="Steps" steps={[{ text: 'Reading', detail: 'notes.md', duration: '2 s' }, { text: 'Searching the folder' }]} />
          ) : (
            <TurnActivity state="live" phase="Reading notes.md" timer="0:14" />
          )}
        </ChatThread>
      </div>
    );
  },
};

export const Empty: Story = {
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ThreadEmpty title="Start with a question for Sam" suggestionsLabel="Suggestions" suggestions={['What is waiting on me?', 'Give me the status', 'What should I do next?']} />
      </ChatThread>
    </div>
  ),
};

export const Commands: Story = {
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <CommandMessage name="You" time="10:02" intro="You ran a command in the project folder" command="ls notes" output={'a.md\nb.md'} outputLabel="Command output" noOutputLabel="No output." status="Done" />
        <CommandMessage name="You" time="10:03" intro="You ran a command in the project folder" command="false" output="" outputLabel="Command output" noOutputLabel="No output." status="Failed with exit code 1" failed />
        <CommandMessage name="You" time="10:04" intro="You ran a command in the project folder" command="sleep 30" outputLabel="Command output" noOutputLabel="No output." running runningLabel="Running…" stopLabel="Stop" onStop={() => undefined} />
      </ChatThread>
    </div>
  ),
};

export const StopAndReplaceBar: Story = {
  name: 'Stop and replace bar',
  render: function Render() {
    const [open, setOpen] = useState(true);
    return (
      <div style={{ padding: 'var(--space-24)', maxWidth: 'var(--size-chat-max)' }}>
        {open ? (
          <ConfirmBar
            role="alertdialog"
            question="This stops what the agent is doing now and withdraws every message it has not taken in yet, not only this one. Their text comes back into the box."
            confirmLabel="Stop and withdraw"
            cancelLabel="Keep waiting"
            onConfirm={() => setOpen(false)}
            onCancel={() => setOpen(false)}
            autoFocus={false}
          />
        ) : null}
      </div>
    );
  },
};

export const MessageTools: Story = {
  name: 'Message tools: name tooltip, Copied, Reply, history rows',
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args} stickToBottom>
        <ChatMessage author="assistant" name="Sam" time="09:41" instant onReply={() => {}} replyLabel="Reply to this message">
          An older message loaded with the history: no enter animation, with a Reply action.
        </ChatMessage>
        <ChatMessage
          author="assistant"
          name="Sam"
          time="09:42"
          nameTooltip="Model: Sonnet"
          onCopy={() => {}}
          copyLabel="Copy"
          copiedLabel="Copied"
          onReply={() => {}}
          replyLabel="Reply to this message"
        >
          Hover or focus the name to see the model. Copy shows a check and "Copied".
        </ChatMessage>
        <TurnActivity
          state="done"
          summary="2 steps, 0:14"
          defaultOpen
          steps={[
            { text: 'Read', detail: 'notes.md', avatar: { name: 'Design', kind: 'department' } },
            { text: 'Asked Legal to review', avatar: { name: 'Legal', kind: 'department', look: 'blue' } },
          ]}
        />
      </ChatThread>
    </div>
  ),
};

export const AvatarButtons: Story = {
  name: 'Avatar opens the sender look',
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ChatMessage author="assistant" name="Sam" time="09:41" onAvatarClick={() => {}} avatarLabel="Open Sam's look">
          Press the avatar to open the sender's look.
        </ChatMessage>
        <HandoffCard department="Design" title="Design handed over: logo" onAvatarClick={() => {}} avatarLabel="Open Design's look" />
      </ChatThread>
    </div>
  ),
};

// An unbroken string with no break point first: it fills the whole first line at any width.
const longLine = `${'0f9c2a7b4e1d8c6a5b3f9e2d'.repeat(8)} is the fingerprint of the full report.`;

const followContent = (
  <MarkdownBody>
    <pre>
      <code>{'npx example-sync --source https://example.com/workspaces/harbor-studio/reports/weekly --output ./build/reports/weekly-summary.md'}</code>
    </pre>
    <table>
      <thead>
        <tr><th>Section</th><th>Owner</th><th>State</th><th>Note</th></tr>
      </thead>
      <tbody>
        <tr><td>What shipped</td><td>Engineering</td><td>Done</td><td>Ready for a last read before it goes out</td></tr>
      </tbody>
    </table>
  </MarkdownBody>
);

export const FollowUpHoverTime: Story = {
  name: 'Follow-up messages: hover time never covers content',
  parameters: {
    docs: {
      description: {
        story: 'On a follow-up row the time shows in the row of message tools, under the content, on hover and keyboard focus. The row keeps its height whether the time shows or not, so nothing moves.',
      },
    },
  },
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ChatMessage author="assistant" name="Sam" time="09:41" instant onCopy={() => {}} copyLabel="Copy message" onReply={() => {}} replyLabel="Reply to this message">
          Here is the weekly report.
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:42" continuation instant onCopy={() => {}} copyLabel="Copy message" onReply={() => {}} replyLabel="Reply to this message">
          {longLine}
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:43" continuation instant>
          {followContent}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" instant onReply={() => {}} replyLabel="Reply to this message">
          Thanks.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:45" continuation instant onReply={() => {}} replyLabel="Reply to this message">
          {longLine}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:46" continuation instant>
          {followContent}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:47" continuation instant delivery={{ state: 'taken', label: 'Read.' }}>
          Ok.
        </ChatMessage>
      </ChatThread>
    </div>
  ),
};

const actions = (name: string) => ({
  onCopy: () => true,
  copyLabel: `Copy message from ${name}`,
  copyTooltip: 'Copy',
  copiedLabel: 'Copied',
  copyFailedLabel: 'Could not copy',
  onReply: () => {},
  replyLabel: `Reply to ${name}`,
  replyTooltip: 'Reply',
});

const longText = 'We can move the launch to Friday if the copy is approved by Wednesday and the pricing page is updated. The two open questions about the trial need an answer before the notes go out, and somebody has to read the whole announcement once more on a phone.';

export const MessageActions: Story = {
  name: 'Message actions (both authors)',
  parameters: {
    docs: {
      description: {
        story: 'Copy and Reply on every message with text. Beside the bubble for your messages, under the text for the others. They show on hover and keyboard focus; hovering one marks its own message. A message that streams or has no text takes no handlers and so has no actions.',
      },
    },
  },
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ChatMessage author="assistant" name="Sam" time="09:41" instant {...actions('Sam')}>
          Here is the weekly report.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:42" instant {...actions('you')}>
          Thanks.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:43" continuation instant {...actions('you')}>
          Ok.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" instant {...actions('you')} above={<ReplyQuotes quotes={[{ id: 'q', text: longText, label: `Go to the quoted message: ${longText}`, onJump: () => {} }]} foldLabel="" showLabel="" hideLabel="" />}>
          {longText}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:44" continuation instant {...actions('you')}>
          {'npm run build\n\n| Section | Owner |\n| What shipped | Engineering |'}
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:45" instant {...actions('Sam')}>
          {followContent}
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:46" continuation instant {...actions('Sam')}>
          {longText}
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:47" instant {...actions('Sam')} onCopy={() => false}>
          Copying this one fails.
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:48" continuation instant {...actions('Sam')} replyDisabledReason="You can reply once the handover is done">
          Reply is not available for now.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:49" instant />
        <ChatMessage author="assistant" name="Sam" time="09:50" instant aria-busy="true">
          This one is still being written
        </ChatMessage>
        <ChatMessage author="assistant" name="Sam" time="09:51" continuation instant>
          And so is this follow-up
        </ChatMessage>
      </ChatThread>
    </div>
  ),
};

const swatch = `data:image/svg+xml;utf8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#2F4B6B"/><circle cx="64" cy="32" r="12" fill="#C8A27D"/></svg>')}`;

const images = (count: number) => (
  <AttachmentList label="Images" layout="grid">
    {Array.from({ length: count }, (_, i) => (
      <ImageAttachment key={i} name={`image-${i + 1}.png`} src={swatch} placement="message" onOpen={() => {}} />
    ))}
  </AttachmentList>
);

const files = (...names: string[]) => (
  <AttachmentList label="Files">
    {names.map((name) => (
      <FileAttachment key={name} name={name} onOpen={() => {}} />
    ))}
  </AttachmentList>
);

export const UserAttachments: Story = {
  name: 'User message with attachments',
  parameters: { docs: { description: { story: 'Image tiles and file chips end where the bubble ends; rows that wrap do too. Image tiles have one fixed size. A loading or unavailable image is a chip, with no dismiss button. With no text there is no bubble: actions and time sit beside the attachments, delivery ticks below them.' } } },
  render: (args) => (
    <div style={frame}>
      <ChatThread {...args}>
        <ChatMessage author="you" name="You" time="09:41" instant above={images(1)}>
          {longText}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:42" instant above={images(4)}>
          Four versions.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:43" instant above={images(1)} {...actions('your message, 09:43')} delivery={{ state: 'taken', label: 'Read.' }} />
        <ChatMessage author="you" name="You" time="09:43" instant continuation above={files('release-notes.pdf')} {...actions('your message, 09:43')}>
          {''}
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:43" instant continuation above={images(3)} delivery={{ state: 'queued', label: 'Queued.' }} onStopAndReplace={() => {}} stopAndReplaceLabel="Stop and replace" />
        <ChatMessage author="you" name="You" time="09:44" instant above={files('release-notes.pdf')}>
          The notes.
        </ChatMessage>
        <ChatMessage
          author="you"
          name="You"
          time="09:45"
          instant
          above={
            <>
              <ReplyQuotes quotes={[{ id: 'q', text: 'The heading is one step too large.', label: 'Go to the quoted message', onJump: () => {} }]} foldLabel="" showLabel="" hideLabel="" />
              {images(1)}
            </>
          }
        >
          Yes, this one.
        </ChatMessage>
        <ChatMessage author="you" name="You" time="09:46" instant above={files('quarterly-report-final.pdf', 'pricing-table-draft.csv', 'welcome-screen-notes.md', 'launch-checklist.txt', 'budget-2027.xlsx', 'meeting-recording.m4a')}>
          Several files.
        </ChatMessage>
        <ChatMessage
          author="you"
          name="You"
          time="09:47"
          instant
          above={
            <AttachmentList label="Images" layout="grid">
              <ImageAttachment name="image-1.png" src={swatch} placement="message" onOpen={() => {}} />
              <FileAttachment name="Image 2" status="uploading" uploadingLabel="Loading image 2" />
              <FileAttachment name="Image 3" status="error" errorLabel="Image not available" />
            </AttachmentList>
          }
        >
          One loaded, one loading, one unavailable.
        </ChatMessage>
      </ChatThread>
    </div>
  ),
};

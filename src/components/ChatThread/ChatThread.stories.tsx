import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ConfirmBar } from '../ConfirmBar/ConfirmBar';
import { ChatMessage, ChatThread, CommandMessage, DayDivider, HandoffCard, SystemLine, ThreadEmpty, TurnActivity } from './ChatThread';

const meta: Meta<typeof ChatThread> = {
  title: 'Organisms/ChatThread',
  tags: ['autodocs'],
  component: ChatThread,
  globals: { theme: 'dark' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The conversation: a polite log (`role="log"`) with messages, a handoff card, system lines, dividers, a command message, the turn activity line and a jump button. A user message is a soft plate flush right with a tail; an assistant message sits on the page. Rows from the same author are follow-on rows (no avatar or name; the time shows on hover and keyboard focus). New messages enter once with a short fade and slide; under reduced motion it is a one-frame fade.',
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

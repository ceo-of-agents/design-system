import { useEffect, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ErrorPlate, InboxBanner, BackfillBanner, ReplyQuotes, StreamingText, ThreadHead, TopicLine } from './ChatParts';
import type { BackfillState } from './ChatParts';

const meta: Meta = {
  title: 'Organisms/ChatThread parts',
  tags: ['autodocs'],
  globals: { theme: 'dark' },
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Pieces around the thread: reply quotes, streaming text, the topic line, the department thread head, the inbox and backfill banners and the error plate. Reduced motion keeps the streaming pace and drops the fade.',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const wrap = { display: 'grid', gap: 'var(--space-16)', maxWidth: 'var(--size-chat-max)' } as const;
const quote = (id: string, text: string) => ({ id, text, label: `Go to your message: ${text}` });

export const Quotes: Story = {
  render: () => (
    <div style={wrap}>
      <ReplyQuotes quotes={[quote('1', 'Can you check the release notes before Friday?')]} foldLabel="" showLabel="" hideLabel="" />
      <ReplyQuotes quotes={[quote('1', 'Can you check the release notes before Friday?'), quote('2', 'And the changelog too, please')]} foldLabel="" showLabel="" hideLabel="" />
      <ReplyQuotes
        quotes={[quote('1', 'Can you check the release notes?'), quote('2', 'And the changelog too'), quote('3', 'Plus the migration guide')]}
        foldLabel="3 messages"
        showLabel="Show the 3 messages this reply answers"
        hideLabel="Hide the 3 messages this reply answers"
      />
    </div>
  ),
};

const sample = 'Here is the plan. First I read the notes, then I compare them with the changelog, and last I list what is missing so you can decide what ships on Friday. ';

function Stream() {
  const [text, setText] = useState('');
  const [run, setRun] = useState(0);
  useEffect(() => {
    setText('');
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      setText(sample.repeat(3).slice(0, n * 90));
      if (n * 90 >= sample.length * 3) clearInterval(timer);
    }, 600);
    return () => clearInterval(timer);
  }, [run]);
  return (
    <div style={wrap}>
      <p style={{ margin: 0 }}>
        <StreamingText text={text} />
      </p>
      <button type="button" onClick={() => setRun(run + 1)}>
        Replay
      </button>
    </div>
  );
}

export const Streaming: Story = { render: () => <Stream /> };

export const Topic: Story = {
  render: () => (
    <div style={{ ...wrap, maxWidth: 'var(--size-focus-view)' }}>
      <TopicLine prefix="Topic in view: " period="Last week" title="Launch plan for the beta" />
      <TopicLine prefix="Topic in view: " period="A very long period label that has to be cut with an ellipsis well before the title" title="A very long topic title that also has to be cut with an ellipsis before it reaches the scrollbar of the thread" />
    </div>
  ),
};

export const DepartmentHead: Story = {
  name: 'Department thread head',
  render: () => (
    <div style={wrap}>
      <ThreadHead handOverLabel="Hand over to Maya" disabled disabledReason="Hand over is available after Nora has done some work (a turn that used tools) since this chat started or since the last handoff." />
      <ThreadHead handOverLabel="Hand over to Maya" />
      <ThreadHead handOverLabel="Hand over to Maya" handingOverLabel="Handing over to Maya" />
    </div>
  ),
};

export const Banners: Story = {
  render: () => {
    const states: Array<[BackfillState, string, string?]> = [
      ['offer', 'Chapters are not built for older chats yet.', 'Build chapters'],
      ['running', 'Building chapters: 12 of 40 done.'],
      ['paused', 'Building chapters paused.', 'Resume'],
      ['failed', 'Building chapters failed.', 'Try again'],
      ['done', 'Chapters are up to date.'],
    ];
    return (
      <div style={wrap}>
        <InboxBanner text="2 handoff notes waiting: Nora, Ivo" actionLabel="Ask Maya to read them" />
        <InboxBanner text="2 handoff notes waiting: Nora, Ivo" actionLabel="Ask Maya to read them" actionDisabled />
        <InboxBanner held text="1 handoff note on hold" />
        {states.map(([state, text, action]) => (
          <BackfillBanner key={state} state={state} text={text} actionLabel={action} />
        ))}
      </div>
    );
  },
};

export const Errors: Story = {
  render: () => (
    <div style={wrap}>
      <ErrorPlate groupLabel="Error" actionLabel="Try again">
        Claude Code stopped unexpectedly. Your next message starts it again.
      </ErrorPlate>
      <ErrorPlate groupLabel="Error">You reached the usage limit. It resets at 18:00.</ErrorPlate>
    </div>
  ),
};

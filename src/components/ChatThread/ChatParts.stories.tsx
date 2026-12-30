import { useEffect, useState } from 'react';
import { CommandBox } from '../CommandBox/CommandBox';
import { Disclosure } from '../Disclosure/Disclosure';
import type { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';
import { Composer } from '../Composer/Composer';
import { ForceState } from '../_internal/overlay-story-kit';
import { ChapterMarker, ErrorPlate, InboxBanner, BackfillBanner, ReplyQuotes, StreamingText, ThreadHead } from './ChatParts';
import type { BackfillState } from './ChatParts';

const meta: Meta = {
  title: 'Organisms/ChatThread parts',
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Pieces around the thread: reply quotes, streaming text, the department thread head, the inbox and backfill banners and the error plate. Reduced motion keeps the streaming pace and drops the fade.',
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

/** A very small safe renderer for the stories only (paragraphs, lists, **bold**, *em*, `code`, fences). The app passes its own. */
function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
    return part;
  });
}
function renderMarkdown(text: string): ReactNode {
  const out: ReactNode[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith('```')) {
      const code: string[] = [];
      for (i++; i < lines.length && !lines[i]!.startsWith('```'); i++) code.push(lines[i]!);
      out.push(<pre key={i}><code>{code.join('\n')}</code></pre>);
    } else if (line.startsWith('- ')) {
      const items: string[] = [];
      for (; i < lines.length && lines[i]!.startsWith('- '); i++) items.push(lines[i]!.slice(2));
      i--;
      out.push(<ul key={i}>{items.map((item, k) => <li key={k}>{inline(item)}</li>)}</ul>);
    } else if (line.trim()) {
      out.push(<p key={i}>{inline(line)}</p>);
    }
  }
  return out;
}
const markdownSample = 'Here is the **plan** for Friday.\n\n- Read the notes in `notes.md`\n- Compare them with the *changelog*\n- List what is missing\n\n```\nnpm test\nnpm run build\n```\n\nThen you decide what ships.';

function MarkdownStream({ done = false }: { done?: boolean }) {
  const [text, setText] = useState('');
  const [streaming, setStreaming] = useState(!done);
  const [run, setRun] = useState(0);
  useEffect(() => {
    if (done) {
      setText(markdownSample);
      return undefined;
    }
    setText('');
    setStreaming(true);
    let n = 0;
    const timer = setInterval(() => {
      n += 1;
      setText(markdownSample.slice(0, n * 12));
      if (n * 12 >= markdownSample.length) {
        clearInterval(timer);
        setStreaming(false);
      }
    }, 200);
    return () => clearInterval(timer);
  }, [run, done]);
  return (
    <div style={wrap}>
      <StreamingText text={text} streaming={streaming} renderMarkdown={renderMarkdown} />
      <button type="button" onClick={() => setRun(run + 1)}>
        Replay
      </button>
    </div>
  );
}

/** Markdown through the app's renderer, with the teal caret at the end of the last block. An unfinished marker never shows raw; an open fence is already a code block. When the stream ends the caret fades out. */
export const StreamingMarkdown: Story = { name: 'Streaming Markdown with a caret', render: () => <MarkdownStream /> };

/** Reduced motion: the caret is a static bar and is removed at once at the end; the pace is the same. */
export const CaretReducedMotion: Story = {
  name: 'Caret under reduced motion',
  parameters: { docs: { description: { story: 'Turn on "Reduce motion" in the system settings and press Replay: the caret does not pulse and vanishes at once.' } } },
  render: () => <MarkdownStream />,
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

export const BackfillBusyAndDisabled: Story = {
  name: 'Backfill banner busy and disabled',
  render: () => (
    <div style={wrap}>
      <BackfillBanner state="offer" text="Chapters are not built for older chats yet." actionLabel="Build chapters" actionDisabled />
      <BackfillBanner state="offer" text="Chapters are not built for older chats yet." actionLabel="Build chapters" actionBusy />
    </div>
  ),
};

export const StaticQuotes: Story = {
  name: 'Static quote labels and full tooltip',
  render: () => (
    <div style={wrap}>
      <ReplyQuotes
        quotes={[{ ...quote('1', 'Can you check the release notes before Friday?'), fullText: 'Can you check the release notes before Friday? I want to be sure the changelog lists the new sign-in flow.' }]}
        foldLabel=""
        showLabel=""
        hideLabel=""
      />
      <ReplyQuotes quotes={[{ ...quote('2', 'Can you check the release notes before Friday?'), onJump: () => {} }]} foldLabel="" showLabel="" hideLabel="" />
    </div>
  ),
};

const longLink = 'https://example.com/releases/2026/notes/a-very-long-address-with-no-place-to-break-0123456789abcdefghijklmnopqrstuvwxyz0123456789abcdefghijklmnopqrstuvwxyz';

export const LongLinkQuotes: Story = {
  name: 'Quotes with a long link',
  parameters: { docs: { description: { story: 'A quote stays on one line and is cut with an ellipsis, also when it holds a long link with no place to break. Open the folded list to see it with three quotes.' } } },
  render: () => (
    <div style={wrap}>
      <ReplyQuotes quotes={[{ ...quote('1', longLink), onJump: () => {} }]} foldLabel="" showLabel="" hideLabel="" />
      <ReplyQuotes quotes={[{ ...quote('1', 'Can you check this page?'), onJump: () => {} }, { ...quote('2', longLink), onJump: () => {} }]} foldLabel="" showLabel="" hideLabel="" />
      <ReplyQuotes quotes={[quote('1', longLink)]} foldLabel="" showLabel="" hideLabel="" />
      <ReplyQuotes
        quotes={[quote('1', 'Can you check this page?'), quote('2', longLink), quote('3', 'And the changelog too')]}
        foldLabel="3 messages"
        showLabel="Show the 3 messages this reply answers"
        hideLabel="Hide the 3 messages this reply answers"
      />
    </div>
  ),
};

export const ChapterMarkers: Story = {
  render: () => (
    <div style={wrap}>
      <ChapterMarker period="16 Dec" title="Price for the beta" />
      <ChapterMarker period="16-18 Dec" title="Price for the beta" flash />
    </div>
  ),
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

const rawError =
  'API Error: 400 {"type":"error","error":{"type":"invalid_request_error","message":"prompt is too long: 212431 tokens > 200000 maximum"},"request_id":"req_01HZX4PQ7M2N8V5KJ3RTYB6WCE"}\n    at async sendMessage (/Applications/Example.app/Contents/Resources/app/dist/main/agent/session.js:418:13)';

const errorDetail = (open: boolean) => (
  <Disclosure label="Show details" open={open}>
    <CommandBox command={rawError} copyLabel="Copy details" copiedLabel="Copied" copyFailedLabel="Could not copy" />
  </Disclosure>
);

const contextFull = 'The conversation is too long for the model. Start a new session to continue.';

export const ErrorWithDetails: Story = {
  render: () => (
    <div style={wrap}>
      <ErrorPlate groupLabel="Error" actionLabel="Start again">
        {contextFull}
        {errorDetail(false)}
      </ErrorPlate>
      <ErrorPlate groupLabel="Error" actionLabel="Try again">
        Claude Code stopped unexpectedly.
        {errorDetail(true)}
      </ErrorPlate>
      <ErrorPlate groupLabel="Error">
        You reached the usage limit.
        {errorDetail(false)}
      </ErrorPlate>
    </div>
  ),
};

export const ErrorWithDetailsNarrow: Story = {
  render: () => (
    <div style={{ ...wrap, maxWidth: 'var(--size-popover)' }}>
      <ErrorPlate groupLabel="Error" actionLabel="Start again">
        {contextFull}
        {errorDetail(false)}
      </ErrorPlate>
      <ErrorPlate groupLabel="Error" actionLabel="Start again">
        {contextFull}
        {errorDetail(true)}
      </ErrorPlate>
    </div>
  ),
};

const heldTitle = 'Set aside for later: Check the pricing page';
const heldLong = 'Set aside for later: Collect every question customers keep asking about delivery times, refunds and plan changes in one list';
const waiting = <InboxBanner text="1 handoff note waiting: Lee" actionLabel="Ask Sam to read it" />;
const held = (text: string) => <InboxBanner held text={text} onOpen={() => undefined} />;

/** The held line where the app puts it: in the message box's notice slot. */
function Column({ width, notice }: { width?: string; notice: ReactNode }) {
  return (
    <div style={{ width, maxWidth: '100%' }}>
      <Composer
        textareaLabel="Message Sam"
        placeholder="Message Sam"
        attachLabel="Attach files"
        sendLabel="Send"
        hint="Enter to send, Shift+Enter for a new line"
        value=""
        onChange={() => undefined}
        onSend={() => undefined}
        notice={notice}
      />
    </div>
  );
}

export const HeldLineTitle: Story = { name: 'Held line, one note', render: () => <Column notice={held(heldTitle)} /> };
export const HeldLineMany: Story = { name: 'Held line, many notes', render: () => <Column notice={held('Set aside for later: 3 notes')} /> };
export const HeldLineCut: Story = { name: 'Held line, long title cut', render: () => <Column width="var(--size-chat-floor)" notice={held(heldLong)} /> };

export const HeldLineStates: Story = {
  name: 'Held line, hover and focus',
  render: () => (
    <div style={wrap}>
      {held(heldTitle)}
      <ForceState state="hover">{held(heldTitle)}</ForceState>
      <ForceState state="focus">{held(heldTitle)}</ForceState>
    </div>
  ),
};

export const HeldLineWithBanner: Story = {
  name: 'Held line under a waiting note, wider and narrowest column',
  render: () => (
    <div style={{ display: 'grid', gap: 'var(--space-32)' }}>
      {/* The chat column of a 960 window with the side panel open, then the narrowest the thread gets. */}
      <Column width="var(--size-chat-min)" notice={<>{waiting}{held(heldTitle)}</>} />
      <Column width="var(--size-chat-floor)" notice={<>{waiting}{held(heldLong)}</>} />
    </div>
  ),
};

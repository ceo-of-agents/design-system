import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Button } from '../Button/Button';
import { durationMs } from '../_internal/motion';
import { QuestionCard } from './QuestionCard';

const meta: Meta<typeof QuestionCard> = {
  title: 'Organisms/QuestionCard',
  tags: ['autodocs'],
  component: QuestionCard,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'The agent asks one or more questions. One block per question: a header chip, the question, a hint, option rows (one or several), an optional preview and an always visible Other field. Send answer stays disabled until every question has an answer.',
      },
    },
  },
  args: {
    title: 'A question for you',
    recommendedLabel: 'Recommended',
    previewLabel: 'Preview',
    otherPlaceholder: 'Type your own answer',
    sendLabel: 'Send answer',
    skipLabel: 'Skip',
    questions: [
      {
        id: 'q1',
        header: 'Format',
        question: 'Which format should the summary use?',
        hint: 'Pick one',
        otherLabel: 'Other: Which format should the summary use?',
        options: [
          { value: 'short', label: 'Short list', description: 'Five bullets at most.', recommended: true, preview: '- Shipped the editor\n- Fixed sync\n- Next: billing' },
          { value: 'long', label: 'Full report', description: 'Sections with detail.', preview: '## Shipped\n...' },
        ],
      },
    ],
  },
  decorators: [(Story) => <div style={{ maxWidth: 'var(--size-chat-max)' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof QuestionCard>;

export const Default: Story = {};
export const Several: Story = {
  args: {
    questions: [
      {
        id: 'q1',
        header: 'Format',
        question: 'Which format should the summary use?',
        hint: 'Pick one',
        otherLabel: 'Other: Which format should the summary use?',
        options: [
          { value: 'short', label: 'Short list', recommended: true },
          { value: 'long', label: 'Full report' },
        ],
      },
      {
        id: 'q2',
        header: 'Sections',
        question: 'Which sections should it include?',
        hint: 'Pick one or more',
        multiple: true,
        otherLabel: 'Other: Which sections should it include?',
        options: [
          { value: 'shipped', label: 'What shipped' },
          { value: 'risks', label: 'Risks', description: 'Anything that could slip.' },
          { value: 'next', label: 'What is next' },
        ],
      },
    ],
  },
};
export const Sending: Story = { args: { sending: true, sendingLabel: 'Sending' } };
export const Refused: Story = { args: { error: 'The answer was not accepted. Check it and send it again.' } };

export const SendResolveAndLeave: Story = {
  name: 'Send, refuse, resolve',
  parameters: {
    docs: {
      description: {
        story:
          'No undo window. Send answer disables the button by a colour step and, if the answer takes longer than a moment, a Spinner fades in beside it; the label does not change. The first answer is refused: the text enters and Send works again. The second is accepted: the card fades out and its slot closes. "Replay" starts again.',
      },
    },
  },
  render: function Render(args) {
    const [phase, setPhase] = useState<'idle' | 'sending' | 'refused' | 'gone'>('idle');
    const [tries, setTries] = useState(0);
    const [shown, setShown] = useState(true);
    return (
      <div style={{ display: 'grid', gap: 'var(--space-12)' }}>
        <div>
          <Button
            size="sm"
            variant="quiet"
            onClick={() => {
              setPhase('idle');
              setTries(0);
              setShown(true);
            }}
          >
            Replay
          </Button>
        </div>
        {shown ? (
          <QuestionCard
            {...args}
            sending={phase === 'sending'}
            sendingLabel="Sending"
            error={phase === 'refused' ? 'The answer was not accepted. Check it and send it again.' : undefined}
            leaving={phase === 'gone'}
            onLeft={() => setShown(false)}
            onSend={() => {
              setPhase('sending');
              window.setTimeout(() => {
                setTries((n) => n + 1);
                setPhase(tries === 0 ? 'refused' : 'gone');
              }, durationMs('panel') * 2);
            }}
          />
        ) : null}
      </div>
    );
  },
};

const longPreview = [
  'npx example-sync --source https://example.com/workspaces/harbor-studio/reports/weekly --output ./build/reports/weekly-summary.md --include-drafts --verbose',
  '  https://example.com/workspaces/harbor-studio/reports/weekly/2026/summary/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f6e5d4c3b2a1908f7e6d5c4b3a2918f7e6d5c4b3a291807f6e5d4c3b2a1',
].join('\n');

export const LongPreview: Story = {
  name: 'Preview: long command and unbroken URL',
  args: {
    questions: [
      {
        id: 'q1',
        header: 'Command',
        question: 'Which command should run?',
        hint: 'Pick one',
        otherLabel: 'Other: Which command should run?',
        options: [{ value: 'sync', label: 'Sync the report', preview: longPreview }],
      },
    ],
  },
};

import type { Meta, StoryObj } from '@storybook/react';
import { QuestionCard } from './QuestionCard';

const meta: Meta<typeof QuestionCard> = {
  title: 'Organisms/QuestionCard',
  tags: ['autodocs'],
  component: QuestionCard,
  globals: { theme: 'dark' },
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
export const Sending: Story = { args: { sending: true } };

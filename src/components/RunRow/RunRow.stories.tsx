import type { Meta, StoryObj } from '@storybook/react';
import { fullRunLink, hint, quoteRun, reportRun, run, sampleRuns } from '../_internal/scheduled-story-data';
import { RunRow } from './RunRow';

const meta: Meta<typeof RunRow> = {
  title: 'Molecules/RunRow',
  tags: ['autodocs'],
  component: RunRow,
  parameters: {
    layout: 'padded',
    docs: { description: { component: 'One run: day, time and the result in words. With a report or a message it opens. Put the rows in a `ul`.' } },
  },
  decorators: [(Story) => <ul style={{ maxWidth: 'var(--size-chat-max)', margin: 0, padding: 0 }}><Story /></ul>],
  args: { when: 'Today, 08:30', status: { tone: 'fine', label: 'Done' }, run: reportRun, externalHint: hint },
};
export default meta;
type Story = StoryObj<typeof RunRow>;

export const Closed: Story = {};
export const Open: Story = { args: { defaultOpen: true } };
export const Quoted: Story = { name: 'Quoted message', args: { run: quoteRun, status: { tone: 'unknown', label: 'Finished' }, defaultOpen: true } };
export const NoReport: Story = { name: 'No report', args: { status: { tone: 'unknown', label: 'Finished' }, run: { kind: 'closed', link: fullRunLink } } };
export const Unreadable: Story = {
  args: { status: { tone: 'failed', label: 'Failed' }, run: { kind: 'closed', note: 'We could not read the report of this run.', link: fullRunLink } },
};
export const NotConfirmed: Story = {
  name: 'Not confirmed',
  args: {
    when: 'Wed 16 Dec, 08:30',
    status: { tone: 'unknown', label: 'Not confirmed' },
    run: { kind: 'closed', note: 'We cannot confirm it ran at 08:30.', link: { label: 'Check on Claude', href: 'https://example.com/task' } },
  },
};
export const Recorded: Story = { args: { defaultOpen: true, run: { ...reportRun, links: [] } } };
export const ResultWords: Story = {
  name: 'Each result word',
  render: () => (
    <>
      {[
        ...sampleRuns,
        run('Sun 13 Dec, 08:30', 'Needs your OK', 'action', { kind: 'closed', link: fullRunLink }),
        run('Sat 12 Dec, 08:30', 'Was running at 08:45', 'unknown', { kind: 'closed', link: fullRunLink }),
      ].map(({ key, ...props }) => <RunRow key={key} {...props} />)}
    </>
  ),
};
export const Narrow: Story = {
  args: { defaultOpen: true, style: { maxWidth: 'calc(var(--space-96) * 3.5)' } },
};

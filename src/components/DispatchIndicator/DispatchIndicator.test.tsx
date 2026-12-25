import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DispatchList, HelpersBlock, RunningWorkSheet } from './DispatchIndicator';
import type { DispatchItem } from './DispatchIndicator';
import { expectNoA11yViolations } from '../_internal/axe';

const items: DispatchItem[] = [
  { id: '1', state: 'working', stateLabel: 'Working', description: 'Fix the login bug', time: '2 min' },
  { id: '2', state: 'failed', stateLabel: 'Failed', description: 'Update the docs', time: '10 min' },
];

describe('DispatchList', () => {
  it('is a named list of rows with one button each', async () => {
    const onOpen = vi.fn();
    render(<DispatchList label="Tasks dispatched to Sam" items={items} onOpen={onOpen} />);
    const list = screen.getByRole('list', { name: 'Tasks dispatched to Sam' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    await userEvent.click(screen.getByRole('button', { name: 'Update the docs. Failed' }));
    expect(onOpen).toHaveBeenCalledWith(items[1]);
  });

  it('draws nothing without tasks', () => {
    const { container } = render(<DispatchList label="x" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('HelpersBlock', () => {
  it('has a polite status head and the rows', async () => {
    const { container } = render(
      <HelpersBlock label="Helpers of Robin" head="Robin: 1 at work" items={items.slice(0, 1)} listLabel="Helpers" />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Robin: 1 at work');
    await expectNoA11yViolations(container);
  });
});

describe('RunningWorkSheet', () => {
  const sheet = (onClose = () => {}) => (
    <RunningWorkSheet
      open
      onClose={onClose}
      title="Running work"
      backLabel="Back"
      taskHeading="Task"
      task="Fix the login bug"
      nowHeading="Now"
      now="Reading the test output"
      facts={[
        { term: 'Who', value: 'Sam' },
        { term: 'State', value: 'Working' },
        { term: 'Elapsed', value: '2 min' },
      ]}
    />
  );

  it('is a modal dialog with headings and a facts list', () => {
    render(sheet());
    const dialog = screen.getByRole('dialog', { name: 'Running work' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(within(dialog).getByRole('heading', { level: 2, name: 'Running work' })).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { level: 3, name: 'Now' })).toBeInTheDocument();
    expect(dialog.querySelectorAll('dt')).toHaveLength(3);
  });

  it('closes on Escape and on Back', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(sheet(onClose));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('DispatchList and RunningWorkSheet optional props (#43)', () => {
  it('draws no separator without a time, and none before a comma', () => {
    const { container } = render(
      <DispatchList
        label="Tasks"
        items={[
          { id: 'a', state: 'unknown', stateLabel: 'Unknown', description: 'No time' },
          { id: 'b', state: 'unknown', stateLabel: 'Unknown', description: 'Empty time', time: '' },
          { id: 'c', state: 'working', stateLabel: 'Working', description: 'With time', model: 'Sonnet', time: '2 min' },
        ]}
      />,
    );
    expect(Array.from(container.querySelectorAll('.ds-process__meta'), (m) => m.textContent)).toEqual(['?Unknown', '?Unknown', 'Working, Sonnet, 2 min']);
    expect(container.textContent).not.toContain(' ,');
  });

  it('carries the full title in the line tooltip', async () => {
    const long = 'Read the app code for the setting that decides where the side panel scrolls and report what you found';
    const user = userEvent.setup();
    render(<DispatchList label="Tasks" items={[{ id: 'l', state: 'working', stateLabel: 'Working', description: long, time: '2 min' }]} />);
    const button = screen.getByRole('button');
    expect(button.querySelector('.ds-dispatch-row__text')).toHaveTextContent(long);
    await user.hover(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(long);
  });

  it('the Helpers block rows carry the tooltip on keyboard focus too', async () => {
    const user = userEvent.setup();
    render(<HelpersBlock label="Helpers of Robin" head="Robin: 1 at work" listLabel="Helpers" items={[{ id: 'h', state: 'working', stateLabel: 'Working', description: 'A very long helper task' }]} />);
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('A very long helper task');
  });

  const sheet = (testId?: string) => (
    <RunningWorkSheet
      open inline testId={testId} onClose={() => undefined} title="Running work" backLabel="Back"
      taskHeading="Task" task="Fix it" nowHeading="Now" now="Reading" facts={[{ term: 'Who', value: 'Sam' }]}
    />
  );

  it('adds stable data-testid hooks only when testId is set', async () => {
    const { container, rerender } = render(sheet());
    expect(container.querySelector('[data-testid]')).toBeNull();
    rerender(sheet('work'));
    for (const id of ['work', 'work-task', 'work-now', 'work-facts', 'work-close']) expect(screen.getByTestId(id)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});

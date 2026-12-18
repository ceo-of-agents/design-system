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
    await userEvent.click(screen.getByRole('button', { name: 'Failed: Update the docs, 10 min' }));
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
      <HelpersBlock label="Helpers of Robin" head="Robin: 1 helper working" items={items.slice(0, 1)} listLabel="Helpers" />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Robin: 1 helper working');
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
  it('ends the row text without ", " when the time is unknown', () => {
    render(<DispatchList label="Tasks" items={[{ id: '1', state: 'unknown', stateLabel: 'Unknown', description: 'Lost task' }]} />);
    const button = screen.getByRole('button', { name: 'Unknown: Lost task' });
    expect(button.textContent).toBe('Unknown: Lost task');
  });

  it('joins only the non-empty parts: no stray comma for an undefined or empty time', () => {
    render(
      <DispatchList
        label="Tasks"
        items={[
          { id: 'a', state: 'unknown', stateLabel: 'Unknown', description: 'No time' },
          { id: 'b', state: 'unknown', stateLabel: 'Unknown', description: 'Empty time', time: '' },
          { id: 'c', state: 'working', stateLabel: 'Working', description: 'With time', time: '2 min' },
        ]}
      />,
    );
    expect(screen.getByRole('button', { name: 'Unknown: No time' }).textContent).toBe('Unknown: No time');
    expect(screen.getByRole('button', { name: 'Unknown: Empty time' }).textContent).toBe('Unknown: Empty time');
    expect(screen.getByRole('button', { name: 'Working: With time, 2 min' })).toBeInTheDocument();
  });

  it('keeps the text on one truncating cell and carries the full line in the row Tooltip', async () => {
    const long = 'Read the app code for the setting that decides where the side panel scrolls and report what you found';
    const user = userEvent.setup();
    const { container } = render(<DispatchList label="Tasks" items={[{ id: 'l', state: 'working', stateLabel: 'Working', description: long, time: '2 min' }]} />);
    const button = screen.getByRole('button');
    expect(button.querySelector('.ds-dispatch-row__text')).toHaveTextContent(`Working: ${long}`);
    expect(container.querySelector('.ds-dispatch-row__anchor')).not.toBeNull();
    await user.hover(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(`Working: ${long}, 2 min`);
  });

  it('the Helpers block rows truncate and carry the full line the same way', async () => {
    const user = userEvent.setup();
    render(<HelpersBlock label="Helpers of Robin" head="Robin: 1 helper working" listLabel="Helpers" items={[{ id: 'h', state: 'working', stateLabel: 'Working', description: 'A very long helper task' }]} />);
    const button = screen.getByRole('button');
    expect(button.querySelector('.ds-dispatch-row__text')).not.toBeNull();
    await user.tab();
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Working: A very long helper task');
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

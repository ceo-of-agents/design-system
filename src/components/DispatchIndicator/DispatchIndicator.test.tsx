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

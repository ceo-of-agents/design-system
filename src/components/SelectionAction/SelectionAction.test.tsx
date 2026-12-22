import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expectNoA11yViolations } from '../_internal/axe';
import { computeSelectionPosition } from '../_internal/position';
import { SelectionAction } from './SelectionAction';

const anchor = { top: 200, bottom: 224, left: 300, right: 500 };

describe('computeSelectionPosition', () => {
  const bounds = { top: 100, left: 200, right: 612, bottom: 600 };
  const size = { width: 100, height: 40 };
  const run = (firstLine: typeof anchor, lastLine = firstLine) => computeSelectionPosition({ firstLine, lastLine, size, bounds, gap: 8, margin: 8 });

  it('centres over the first line, 8 above it', () => {
    expect(run(anchor, { ...anchor, top: 260, bottom: 284 })).toEqual({ top: 152, left: 350, side: 'top' });
  });

  it('goes under the last line when there is no room above the first', () => {
    const first = { top: 120, bottom: 144, left: 300, right: 500 };
    expect(run(first, { top: 180, bottom: 204, left: 210, right: 310 })).toEqual({ top: 212, left: 210, side: 'bottom' });
  });

  it('stays 8 inside the bounds at both sides and when neither place fits', () => {
    expect(run({ top: 300, bottom: 324, left: 200, right: 220 }).left).toBe(208);
    expect(run({ top: 300, bottom: 324, left: 600, right: 612 }).left).toBe(504);
    expect(run({ top: 100, bottom: 600, left: 300, right: 500 })).toMatchObject({ side: 'bottom', top: 552 });
  });
});

describe('SelectionAction', () => {
  it('is a button that replies, never takes focus and keeps the selection on press', async () => {
    const onReply = vi.fn();
    const user = userEvent.setup();
    const { container } = render(
      <>
        <input aria-label="Message" autoFocus />
        <SelectionAction open anchor={anchor} label="Reply" shortcut="Ctrl+Shift+R" onReply={onReply} />
      </>,
    );
    const input = screen.getByRole('textbox');
    expect(input).toHaveFocus();
    const button = screen.getByRole('button', { name: 'Reply' });
    expect(fireEvent.mouseDown(button)).toBe(false);
    await user.click(button);
    expect(onReply).toHaveBeenCalledTimes(1);
    expect(input).toHaveFocus();
    expect(button).toHaveAccessibleDescription(/Reply\s*Ctrl\+Shift\+R/);
    await expectNoA11yViolations(container);
  });

  it('shows a sentence and no button for a selection over two messages', async () => {
    const { container } = render(<SelectionAction open anchor={anchor} message="Select text in one message to reply" />);
    expect(screen.getByRole('status')).toHaveTextContent('Select text in one message to reply');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    await expectNoA11yViolations(container);
  });

  it('calls onDismiss on Escape, which goes no further', () => {
    const onDismiss = vi.fn();
    const outer = vi.fn();
    render(
      <div onKeyDown={outer}>
        <input aria-label="Message" />
        <SelectionAction open anchor={anchor} label="Reply" onReply={() => {}} onDismiss={onDismiss} />
      </div>,
    );
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' });
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it('draws nothing while closed and leaves after the exit', () => {
    vi.useFakeTimers();
    const { rerender } = render(<SelectionAction open={false} anchor={null} label="Reply" onReply={() => {}} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<SelectionAction open anchor={anchor} label="Reply" onReply={() => {}} />);
    rerender(<SelectionAction open={false} anchor={null} label="Reply" onReply={() => {}} />);
    expect(document.querySelector('.ds-selection-action')).toHaveClass('is-leaving');
    act(() => void vi.advanceTimersByTime(500));
    expect(document.querySelector('.ds-selection-action')).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});

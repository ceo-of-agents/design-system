import { act, fireEvent, render, screen } from '@testing-library/react';
import { ResizeHandle } from './ResizeHandle';

const props = {
  label: 'Side panel width',
  valueText: (px: number) => `${px} pixels`,
  value: 300,
  min: 256,
  max: 480,
  defaultValue: 300,
  controls: 'panel',
  onCommit: () => {},
};

describe('ResizeHandle', () => {
  afterEach(() => vi.useRealTimers());

  it('shows the hint after the usual delay and closes it on press until the pointer comes back', () => {
    vi.useFakeTimers();
    render(<ResizeHandle {...props} hint="Drag to change the width." />);
    const node = screen.getByRole('separator');
    const tip = () => screen.queryByRole('tooltip');
    fireEvent.mouseEnter(node.parentElement!);
    act(() => void vi.advanceTimersByTime(200));
    expect(tip()).toHaveTextContent('Drag to change the width.');
    fireEvent.pointerDown(node, { pointerId: 1, button: 0, isPrimary: true, clientX: 10 });
    expect(tip()).toBeNull();
    fireEvent.mouseEnter(node.parentElement!);
    act(() => void vi.advanceTimersByTime(200));
    expect(tip()).toBeNull();
  });
});

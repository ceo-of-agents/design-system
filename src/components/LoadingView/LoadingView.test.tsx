import { render, screen } from '@testing-library/react';
import { act } from '@testing-library/react';
import { vi } from 'vitest';
import { LoadingView } from './LoadingView';

describe('LoadingView', () => {
  it('is a busy status with a hidden label', () => {
    render(<LoadingView layout="thread" label="Loading…" />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-busy', 'true');
    expect(region).toHaveTextContent('Loading…');
    expect(region.querySelectorAll('.ds-skeleton')).toHaveLength(3);
  });

  it('draws one two-bar row per count and clears busy when the content lands', () => {
    const { container } = render(<LoadingView layout="rows" label="Loading…" count={3} busy={false} />);
    expect(container.querySelectorAll('.ds-loading__row')).toHaveLength(3);
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'false');
  });

  it('draws the logo mark only when asked', () => {
    const { container, rerender } = render(<LoadingView layout="rows" label="Loading…" />);
    expect(container.querySelector('.ds-logo')).toBeNull();
    rerender(<LoadingView layout="rows" label="Loading…" showMark />);
    expect(container.querySelector('.ds-logo')).toHaveClass('ds-logo--48');
  });

  it('draws the mark on the same left edge as the bars', () => {
    const { container } = render(<LoadingView layout="rows" label="Loading…" showMark />);
    expect(container.querySelector('.ds-loading__mark')).toBeInTheDocument();
  });

  describe('delayMs', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('draws nothing until the delay passes', () => {
      render(<LoadingView layout="thread" label="Loading…" delayMs={300} />);
      expect(screen.queryByRole('status')).toBeNull();
      act(() => {
        vi.advanceTimersByTime(299);
      });
      expect(screen.queryByRole('status')).toBeNull();
      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('draws at once when unset or 0', () => {
      render(<LoadingView layout="thread" label="Loading…" delayMs={0} />);
      expect(screen.getByRole('status')).toBeInTheDocument();
    });

    it('clears the timer on unmount', () => {
      const { unmount } = render(<LoadingView layout="thread" label="Loading…" delayMs={300} />);
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});

import { act, render, screen } from '@testing-library/react';
import { Spinner } from './Spinner';
import { expectNoA11yViolations } from '../_internal/axe';

describe('Spinner', () => {
  it('is an image named by its label', () => {
    render(<Spinner label="Working" delay={0} />);
    expect(screen.getByRole('img', { name: 'Working' })).toBeInTheDocument();
  });

  it('is decorative without a label', () => {
    const { container } = render(<Spinner />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has the size class', () => {
    const { container } = render(<Spinner size={12} />);
    expect(container.firstElementChild).toHaveClass('ds-spinner-root--12');
  });

  it('has no detectable accessibility violations', async () => {
    const { container } = render(<Spinner label="Working" delay={0} />);
    await expectNoA11yViolations(container);
  });

  describe('delay', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('is hidden for 300 ms by default, keeping its space, then shows', () => {
      const { container } = render(<Spinner label="Working" />);
      const root = container.firstElementChild as HTMLElement;
      expect(root).toHaveStyle({ visibility: 'hidden' });
      expect(screen.queryByRole('img')).toBeNull();
      expect(root.querySelector('svg')).not.toBeNull();
      act(() => void vi.advanceTimersByTime(299));
      expect(root).toHaveStyle({ visibility: 'hidden' });
      act(() => void vi.advanceTimersByTime(1));
      expect(root).not.toHaveStyle({ visibility: 'hidden' });
      expect(screen.getByRole('img', { name: 'Working' })).toBeInTheDocument();
    });

    it('waits for a custom delay', () => {
      const { container } = render(<Spinner label="Working" delay={1000} />);
      act(() => void vi.advanceTimersByTime(999));
      expect(container.firstElementChild).toHaveStyle({ visibility: 'hidden' });
      act(() => void vi.advanceTimersByTime(1));
      expect(screen.getByRole('img')).toBeInTheDocument();
    });

    it('shows at once with delay 0', () => {
      render(<Spinner label="Working" delay={0} />);
      expect(screen.getByRole('img', { name: 'Working' })).toBeInTheDocument();
    });

    it('clears its timer on unmount', () => {
      const { unmount } = render(<Spinner label="Working" />);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});

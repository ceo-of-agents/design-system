import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs } from '../_internal/motion';
import { WaitingCard } from './WaitingCard';
import type { WaitingCardProps } from './WaitingCard';
import { sampleLabels as labels } from './sample';

const base: WaitingCardProps = {
  kind: 'approve',
  title: 'Approve the launch copy',
  avatar: { name: 'Research', kind: 'department' },
  kindLabel: 'Approve',
  labels,
};

const reducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: reduced, media: '', addEventListener: () => undefined, removeEventListener: () => undefined })));

describe('WaitingCard motion: the approve sequence (section 10)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('press, approving with a drawn check and a draining bar, then sent after the undo window', () => {
    vi.useFakeTimers();
    const onCommit = vi.fn();
    const { container } = render(<WaitingCard {...base} onCommit={onCommit} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(screen.getByRole('status')).toHaveTextContent('Approving…');
    expect(container.querySelector('.ds-waiting-card__check')).toBeInTheDocument();
    // The bar drains linearly over the undo window (the CSS duration is motion.duration.undo).
    expect(container.querySelector('.ds-progress--drain')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(durationMs('undo') - 1);
    });
    expect(onCommit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onCommit).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.getByRole('status')).toHaveTextContent('Sent to Sam');
    expect(container.querySelector('.ds-progress')).not.toBeInTheDocument();
  });

  it('Undo restores the card and nothing is sent when the window would have ended', () => {
    vi.useFakeTimers();
    const onCommit = vi.fn();
    const onUndo = vi.fn();
    const { container } = render(<WaitingCard {...base} onCommit={onCommit} onUndo={onUndo} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledWith({ type: 'approve' });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.querySelector('.ds-progress')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(durationMs('undo') * 2);
    });
    expect(onCommit).not.toHaveBeenCalled();
  });

  it('the card fades out and its slot closes, then calls onLeft once (fast + fold)', () => {
    vi.useFakeTimers();
    const onLeft = vi.fn();
    const { container } = render(<WaitingCard {...base} leaving onLeft={onLeft} />);
    expect(container.querySelector('.ds-waiting-card')).toHaveClass('is-leaving');
    act(() => {
      vi.advanceTimersByTime(durationMs('fast') + durationMs('fold') - 1);
    });
    expect(onLeft).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });

  it('draws the violet active marker once, and not on a card that is leaving', () => {
    const { container, rerender } = render(<WaitingCard {...base} />);
    expect(container.querySelector('.ds-waiting-card__marker')).not.toBeInTheDocument();
    rerender(<WaitingCard {...base} active />);
    expect(container.querySelector('.ds-waiting-card__marker')).toBeInTheDocument();
    rerender(<WaitingCard {...base} active leaving />);
    expect(container.querySelector('.ds-waiting-card__marker')).not.toBeInTheDocument();
  });

  it('the undo bar takes its duration from undoWindowMs through a custom property, and from the token by default', () => {
    const { container, unmount } = render(<WaitingCard {...base} undoWindowMs={3000} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(container.querySelector<HTMLElement>('.ds-progress--drain')!.style.getPropertyValue('--_drain')).toBe('3000ms');
    unmount();
    const second = render(<WaitingCard {...base} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(second.container.querySelector<HTMLElement>('.ds-progress--drain')!.style.getPropertyValue('--_drain')).toBe('');
  });

  it('reduced motion: the undo bar still drains (linear, it is progress) and the state is the label and Undo', () => {
    reducedMotion(true);
    const { container } = render(<WaitingCard {...base} />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    const bar = container.querySelector('.ds-progress');
    expect(bar).toBeInTheDocument();
    expect(bar).toHaveClass('ds-progress--drain');
    expect(bar).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Approving…');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeInTheDocument();
  });

  it('reduced motion: the slot closes in one frame', () => {
    reducedMotion(true);
    vi.useFakeTimers();
    const onLeft = vi.fn();
    render(<WaitingCard {...base} leaving onLeft={onLeft} />);
    act(() => {
      vi.advanceTimersByTime(durationMs('frame'));
    });
    expect(onLeft).toHaveBeenCalledTimes(1);
  });
});

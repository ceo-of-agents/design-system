import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs } from '../_internal/motion';
import { FocusView } from './FocusView';
import { sampleItems, sampleLabels } from './sample';

function Host() {
  const [index, setIndex] = useState(0);
  return <FocusView open items={sampleItems} labels={sampleLabels} onClose={() => undefined} index={index} onIndexChange={setIndex} undoWindowMs={durationMs('undo')} />;
}

describe('FocusView motion (10.7)', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('a slide change slides the old one out towards the previous side for the fast time, the new one in', () => {
    vi.useFakeTimers();
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    const out = document.querySelector('.ds-focus-view__slide--out-next');
    expect(out).toBeInTheDocument();
    expect(out).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('.ds-focus-view__slide--next:not([class*="--out-"])')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(durationMs('fast'));
    });
    expect(document.querySelector('[class*="--out-"]')).not.toBeInTheDocument();
  });

  it('Previous slides the other way', () => {
    vi.useFakeTimers();
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    act(() => {
      vi.advanceTimersByTime(durationMs('fast'));
    });
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' }));
    expect(document.querySelector('.ds-focus-view__slide--out-previous')).toBeInTheDocument();
  });

  it('approving fades the footer actions out for the strip with Undo; Undo brings the actions back', () => {
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(document.querySelector('.ds-focus-view__actions')).toHaveClass('is-away');
    expect(document.querySelector('.ds-focus-view__strip')).toBeInTheDocument();
    expect(document.querySelector('.ds-progress--drain')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(document.querySelector('.ds-focus-view__actions')).not.toHaveClass('is-away');
    expect(document.querySelector('.ds-focus-view__strip')).not.toBeInTheDocument();
  });

  it('reduced motion: no outgoing slide and the undo bar is static', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, media: '', addEventListener: () => undefined, removeEventListener: () => undefined })));
    render(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Next item' }));
    expect(document.querySelector('[class*="--out-"]')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous item' }));
    expect(document.querySelector('[class*="--out-"]')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
    expect(document.querySelector('.ds-focus-view__foot .ds-progress')).toBeInTheDocument();
    expect(document.querySelector('.ds-progress--drain')).not.toBeInTheDocument();
  });
});

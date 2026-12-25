import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { durationMs } from '../_internal/motion';
import { TabStrip } from './TabStrip';
import type { TabStripItem } from './TabStrip';

const cos: TabStripItem = { value: 'cos', label: 'Nora (Chief of staff)' };
const eng: TabStripItem = { value: 'eng', label: 'Sam (Platform)', closeLabel: 'Close Sam', onClose: () => undefined };
const des: TabStripItem = { value: 'des', label: 'Ada (Design)', closeLabel: 'Close Ada', onClose: () => undefined };
const all: TabStripItem[] = [cos, eng, des];

const strip = (tabs: TabStripItem[]) => <TabStrip label="Chats" tabs={tabs} value="cos" onValueChange={() => undefined} />;

describe('TabStrip motion', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('a new tab grows its width; the first tabs do not', () => {
    const { rerender } = render(strip(all.slice(0, 2)));
    expect(document.querySelector('.ds-tabstrip__new')).not.toBeInTheDocument();
    rerender(strip(all));
    expect(screen.getByRole('tab', { name: /Ada/ })).toHaveClass('ds-tabstrip__new');
  });

  it('a closed tab collapses for the fold, takes no input, then goes', () => {
    vi.useFakeTimers();
    const { rerender } = render(strip(all));
    rerender(strip([cos, des]));
    const leaving = screen.getByRole('tab', { name: /Sam/ });
    expect(leaving).toHaveClass('ds-tabstrip__leaving');
    expect(leaving).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Close Sam' })).not.toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(durationMs('fold'));
    });
    expect(screen.queryByRole('tab', { name: /Sam/ })).not.toBeInTheDocument();
  });

  it('unmounted while a tab collapses, it leaves no timer behind', () => {
    vi.useFakeTimers();
    const { rerender, unmount } = render(strip(all));
    rerender(strip([cos, des]));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('reduced motion: a closed tab goes at once', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true, media: '', addEventListener: () => undefined, removeEventListener: () => undefined })));
    const { rerender } = render(strip(all));
    rerender(strip([cos, des]));
    expect(screen.queryByRole('tab', { name: /Sam/ })).not.toBeInTheDocument();
  });
});

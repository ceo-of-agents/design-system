import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ChatMessage, ChatThread } from './ChatThread';
import { useThreadHistory } from './useThreadHistory';

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;
let callbacks: Callback[] = [];
let options: IntersectionObserverInit[] = [];

beforeEach(() => {
  callbacks = [];
  options = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: Callback, opts: IntersectionObserverInit) {
        callbacks.push(cb);
        options.push(opts);
      }
      observe() {}
      disconnect() {}
      unobserve() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

function Host({ total, onLoadOlder, initial = 10, page = 5 }: { total: number; onLoadOlder?: () => void | Promise<unknown>; initial?: number; page?: number }) {
  const { start, topSentinelRef, loadingOlder } = useThreadHistory({ total, initial, page, onLoadOlder });
  return (
    <ChatThread label="Chat" loadingOlder={loadingOlder} topSentinelRef={start > 0 ? topSentinelRef : undefined}>
      {Array.from({ length: total - start }, (_, i) => (
        <ChatMessage key={start + i} author="assistant" name="Sam" instant>
          Row {start + i}
        </ChatMessage>
      ))}
    </ChatThread>
  );
}
const reach = () => act(() => callbacks[callbacks.length - 1]!([{ isIntersecting: true }]));

describe('useThreadHistory', () => {
  it('draws the newest rows at first', () => {
    render(<Host total={30} />);
    expect(screen.getAllByRole('article')).toHaveLength(10);
    expect(screen.getByText('Row 29')).toBeInTheDocument();
    expect(screen.queryByText('Row 19')).not.toBeInTheDocument();
  });

  it('watches the top one viewport height early and adds a page when it is reached', () => {
    const onLoadOlder = vi.fn();
    render(<Host total={30} onLoadOlder={onLoadOlder} />);
    expect(options[options.length - 1]?.rootMargin).toBe('100% 0px 0px 0px');
    reach();
    expect(onLoadOlder).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('article')).toHaveLength(15);
    expect(screen.getByText('Row 15')).toBeInTheDocument();
  });

  it('removes the sentinel and stops at the first row', () => {
    const { container } = render(<Host total={12} />);
    expect(container.querySelector('.ds-chat-thread__sentinel')).toBeInTheDocument();
    reach();
    expect(screen.getAllByRole('article')).toHaveLength(12);
    expect(container.querySelector('.ds-chat-thread__sentinel')).toBeNull();
  });

  it('marks the log busy while a promise from onLoadOlder is pending, then adds the page', async () => {
    let finish: () => void = () => {};
    const onLoadOlder = () => new Promise<void>((resolve) => (finish = resolve));
    render(<Host total={30} onLoadOlder={onLoadOlder} />);
    reach();
    expect(screen.getByRole('log')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getAllByRole('article')).toHaveLength(10);
    await act(async () => finish());
    expect(screen.getByRole('log')).not.toHaveAttribute('aria-busy');
    expect(screen.getAllByRole('article')).toHaveLength(15);
  });

  it('keeps new rows at the end when the total grows', () => {
    const { rerender } = render(<Host total={30} />);
    rerender(<Host total={32} />);
    expect(screen.getAllByRole('article')).toHaveLength(12);
    expect(screen.getByText('Row 31')).toBeInTheDocument();
  });

  it('rows carry the containment class; messages are rows', () => {
    const { container } = render(<Host total={5} />);
    expect(container.querySelectorAll('.ds-thread-row')).toHaveLength(5);
  });
});

import { useCallback, useEffect, useRef, useState } from 'react';

export type CopyState = 'idle' | 'copied' | 'failed';

/** What a copy callback may return: nothing or `true` means copied; `false`, a throw or a rejection means failed. */
export type CopyResult = boolean | void | Promise<boolean | void>;

const isThenable = (value: unknown): value is PromiseLike<boolean | void> => typeof (value as PromiseLike<unknown> | null)?.then === 'function';

/**
 * The state behind a copy control. `copy` runs the callback and records the result; a callback that answers at once
 * is recorded at once. With `resetMs` the state returns to `idle` after that time, counted from the latest result.
 */
export function useCopyFeedback(resetMs?: number): { state: CopyState; copy: (run: () => CopyResult) => void } {
  const [result, setResult] = useState<{ state: CopyState; at: number }>({ state: 'idle', at: 0 });
  const attempt = useRef(0);

  useEffect(() => {
    if (resetMs === undefined || result.state === 'idle') return undefined;
    const timer = setTimeout(() => setResult({ state: 'idle', at: result.at }), resetMs);
    return () => clearTimeout(timer);
  }, [result, resetMs]);

  const copy = useCallback((run: () => CopyResult) => {
    const at = ++attempt.current;
    // A slow copy that answers after a newer one is ignored.
    const settle = (ok: boolean) => {
      if (at === attempt.current) setResult({ state: ok ? 'copied' : 'failed', at });
    };
    try {
      const value = run();
      if (isThenable(value)) value.then((answer) => settle(answer !== false), () => settle(false));
      else settle(value !== false);
    } catch {
      settle(false);
    }
  }, []);

  return { state: result.state, copy };
}

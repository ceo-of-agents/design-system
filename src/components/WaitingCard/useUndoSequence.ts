import { useCallback, useEffect, useRef, useState } from 'react';
import { durationMs } from '../_internal/motion';

export type UndoStage = 'undo' | 'sent';

export interface UndoPending<A> {
  action: A;
  stage: UndoStage;
}

export interface UndoSequenceOptions<A> {
  /** The undo window in ms. Default: `motion.duration.undo` (4 s). */
  windowMs?: number;
  /** Called when the window ends without an undo: the action is sent. */
  onCommit?: (action: A) => void;
  /** Called when the person undid the action inside the window. */
  onUndo?: (action: A) => void;
}

/**
 * The approve sequence shared by the waiting card and the focus view: an action starts a window (stage `undo`); Undo
 * cancels it; when it ends the stage becomes `sent` and the action is committed. A new action interrupts the one running.
 */
export function useUndoSequence<A>({ windowMs, onCommit, onUndo }: UndoSequenceOptions<A> = {}) {
  const [pending, setPending] = useState<UndoPending<A> | null>(null);
  const callbacks = useRef({ onCommit, onUndo });
  callbacks.current = { onCommit, onUndo };
  const windowLength = windowMs ?? durationMs('undo');

  useEffect(() => {
    if (!pending || pending.stage !== 'undo') return undefined;
    const timer = setTimeout(() => {
      setPending({ action: pending.action, stage: 'sent' });
      callbacks.current.onCommit?.(pending.action);
    }, windowLength);
    return () => clearTimeout(timer);
  }, [pending, windowLength]);

  const start = useCallback((action: A) => setPending({ action, stage: 'undo' }), []);
  const undo = useCallback(() => {
    setPending((current) => {
      if (current?.stage === 'undo') callbacks.current.onUndo?.(current.action);
      return current?.stage === 'undo' ? null : current;
    });
  }, []);
  const reset = useCallback(() => setPending(null), []);

  return { pending, start, undo, reset };
}

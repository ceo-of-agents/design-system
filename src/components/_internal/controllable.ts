import { useCallback, useRef, useState } from 'react';

/** An open/closed flag that is controlled when `value` is given and uncontrolled otherwise. */
export function useOpenState(value: boolean | undefined, defaultValue: boolean, onChange?: (open: boolean) => void): [boolean, (open: boolean) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : internal;
  const currentRef = useRef(current);
  currentRef.current = current;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const set = useCallback(
    (next: boolean) => {
      if (next === currentRef.current) return;
      if (!controlled) setInternal(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );
  return [current, set];
}

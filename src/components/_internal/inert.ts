import { useLayoutEffect } from 'react';
import type { RefObject } from 'react';

/** Sets or removes the `inert` attribute on an element (React 18 has no typed prop for it). */
export function useInert(ref: RefObject<HTMLElement>, inert: boolean): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (inert) el.setAttribute('inert', '');
    else el.removeAttribute('inert');
  }, [ref, inert]);
}

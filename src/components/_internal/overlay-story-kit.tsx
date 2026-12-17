import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export type ForcedState = 'hover' | 'pressed' | 'focus';

/**
 * Stories only. Adds the forced state class (`is-hover`, `is-pressed`, `is-focus`) to one element inside, so a
 * documentation grid can show a nested control (a button in a toast, say) in a state the pointer cannot hold.
 */
export function ForceState({ state, target = 'button', index = 0, children }: { state: ForcedState; target?: string; index?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelectorAll(target)[index]?.classList.add(`is-${state}`);
  }, [state, target, index]);
  return (
    <div ref={ref} style={{ display: 'contents' }}>
      {children}
    </div>
  );
}

/** Stories only. A neutral placeholder image as a data address, so stories need no files. */
export function placeholderImage(label: string, tone: 'light' | 'mid' | 'dark' = 'mid'): string {
  const fills = { light: ['#E2E8F0', '#CBD5E1'], mid: ['#94A3B8', '#64748B'], dark: ['#334155', '#1E293B'] }[tone];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="640" viewBox="0 0 960 640"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${fills[0]}"/><stop offset="1" stop-color="${fills[1]}"/></linearGradient></defs><rect width="960" height="640" fill="url(#g)"/><text x="480" y="330" font-family="sans-serif" font-size="40" text-anchor="middle" fill="#F8FAFC">${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

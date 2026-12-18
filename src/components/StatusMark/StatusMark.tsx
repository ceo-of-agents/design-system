import { forwardRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { useLivePhase } from '../_internal/motion';
import { SpinnerGlyph } from '../_internal/spinner';
import { cx, mergeRefs } from '../_internal/refs';

/**
 * Status marks: `done`, `working`, `waiting`, `action` (needs action), `failed`.
 * `live` is the 32 x 12 "Working" mark of a turn's live line: three rings that fill in turn (the middle one stays filled under reduced motion).
 * Dispatch marks: `stopped` (a neutral square) and `unknown` (a neutral question mark); `working`, `done` and `failed` are shared.
 * Health marks: `fine` (a muted check, no colour), `syncing` (the spinner). For a health problem use `action`
 * (warning) or `failed` (danger) with a label such as "Needs sync" or "Problem".
 */
export type StatusTone = 'done' | 'working' | 'waiting' | 'action' | 'failed' | 'fine' | 'syncing' | 'live' | 'stopped' | 'unknown';

export interface StatusMarkProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Which mark to draw: a status or a health mark. */
  tone: StatusTone;
  /** Makes the label a polite live region (`role="status"`), so a change is announced. Use it for health. */
  announce?: boolean;
  /**
   * The word beside the mark (for example "Done", "Needs action"). It is the accessible name: the mark is hidden.
   * Leave it out only where the row already says the state in words (a dispatch row); the mark is then decorative.
   */
  children?: ReactNode;
}

const icons: Partial<Record<StatusTone, IconName>> = {
  done: 'check',
  action: 'alert',
  failed: 'alert',
  fine: 'check',
};

/**
 * A 12 px mark and a word. The word always shows: colour is never the only cue, and green appears only on `done`.
 * Motion: `working` breathes like the live Dot (steady dot, teal halo, shared 1600 ms phase); a `done` check pops once;
 * `failed` and `action` only fade in; a change of tone crossfades. Reduced motion: steady mark, one-frame fade, no pop.
 */
export const StatusMark = forwardRef<HTMLSpanElement, StatusMarkProps>(function StatusMark(
  { tone, announce = false, className, children, ...rest },
  ref,
) {
  // The fade runs on mount and restarts when the tone changes. The element is not re-created (a live label must
  // keep its node to be announced), so the animation name alternates between two copies of the same keyframes.
  const [fade, setFade] = useState({ tone, count: 0 });
  if (fade.tone !== tone) setFade({ tone, count: fade.count + 1 });
  const icon = icons[tone];
  const phase = useLivePhase<HTMLSpanElement>();
  return (
    <span {...rest} ref={mergeRefs(ref, phase)} className={cx('ds-status-mark', `ds-status-mark--${tone}`, `ds-status-mark--fade-${fade.count % 2}`, className)}>
      <span className={cx('ds-status-mark__mark', tone === 'working' && 'ds-live-halo', tone === 'done' && 'ds-pop')} aria-hidden="true">
        {icon ? (
          <Icon name={icon} size={12} />
        ) : tone === 'syncing' ? (
          <SpinnerGlyph />
        ) : tone === 'live' ? (
          <>
            <span className="ds-status-mark__ring" />
            <span className="ds-status-mark__ring" />
            <span className="ds-status-mark__ring" />
          </>
        ) : tone === 'unknown' ? (
          '?'
        ) : null}
      </span>
      {children != null ? (
        <span className="ds-status-mark__label" role={announce ? 'status' : undefined}>
          {children}
        </span>
      ) : null}
    </span>
  );
});

import { forwardRef } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export type UsageTone = 'normal' | 'warning' | 'full';

export interface UsageWindow {
  id: string;
  /** The whole chip text, composed by the caller ("Session 62%, 2 h 5 min"). */
  text: string;
  /**
   * Shown in place of `text` in a narrow `TopBar` with three windows and no room for the full texts ("Session 62%").
   * Keep the full text in the button's `label` and in the `tooltip`.
   */
  shortText?: string;
  /** Used percent. From 80 the chip turns warning, from 100 full, unless `tone` is given. */
  percent?: number | null;
  /** Overrides the tone derived from `percent` (Claude Code reported a warning or a rejection). */
  tone?: UsageTone;
}

export interface UsageChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'aria-busy'> {
  /** One chip per usage window. Empty draws the unknown chip. */
  windows: UsageWindow[];
  /** Text of the unknown chip ("Usage unknown"). */
  unknownText: string;
  /** Accessible name of the whole button ("Plan usage: Session 62%, 2 h 5 min"). */
  label: string;
  /** Rich Tooltip content: one row per window, then the as-of row and the refresh hint. */
  tooltip?: ReactNode;
  /** A reading is running: `aria-busy`. */
  busy?: boolean;
  /** The last refresh failed and the chip keeps the previous reading: it is drawn dimmed (`opacity.stale`). The tooltip says how old it is. */
  stale?: boolean;
}

function toneOf(window: UsageWindow): UsageTone {
  if (window.tone) return window.tone;
  if (window.percent != null && window.percent >= 100) return 'full';
  if (window.percent != null && window.percent >= 80) return 'warning';
  return 'normal';
}

/** One button holding one chip per usage window. A click reads usage now. Warning and full show as fill, and the text stays the same (`shortText` is only for a narrow `TopBar`). */
export const UsageChip = forwardRef<HTMLButtonElement, UsageChipProps>(function UsageChip(
  { windows, unknownText, label, tooltip, busy = false, stale = false, className, type = 'button', ...rest },
  ref,
) {
  const button = (
    <button {...rest} ref={ref} type={type} aria-label={label} aria-busy={busy || undefined} className={cx('ds-usage-chip', stale && 'is-stale', className)}>
      {windows.length === 0 ? (
        <span className="ds-usage-chip__chip ds-usage-chip__chip--normal">{unknownText}</span>
      ) : (
        windows.map((window) => {
          const tone = toneOf(window);
          return (
            <span key={window.id} className={cx('ds-usage-chip__chip', `ds-usage-chip__chip--${tone}`)}>
              <span key={window.text} className="ds-usage-chip__text">
                {window.shortText === undefined ? (
                  window.text
                ) : (
                  <>
                    <span className="ds-usage-chip__full">{window.text}</span>
                    <span className="ds-usage-chip__short">{window.shortText}</span>
                  </>
                )}
              </span>
            </span>
          );
        })
      )}
    </button>
  );
  return tooltip ? <Tooltip content={tooltip} placement="bottom">{button}</Tooltip> : button;
});

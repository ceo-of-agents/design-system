import { forwardRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Button } from '../Button/Button';
import type { ButtonVariant } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { cx } from '../_internal/refs';

/**
 * `panel`: title only. `icon`: a neutral check on a soft disc. `full`: title, body and one quiet button.
 * `error`: a danger icon and a fix. `thread`: the start of a chat, with a title and suggestion buttons.
 */
export type EmptyStateVariant = 'panel' | 'icon' | 'full' | 'error' | 'thread';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Default `panel`. */
  variant?: EmptyStateVariant;
  /** Says what is missing, in sentence case ("No departments yet."). In `thread` it is `title` type; elsewhere `ui-strong`. */
  title: string;
  /** Level of the title heading. Without it the title is a paragraph; `thread` defaults to 2. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** One or two short sentences in the muted colour, for `full` and `error`. */
  body?: string;
  /** Replaces the default icon of `icon` (check) and `error` (alert). */
  icon?: IconName;
  /** Text of the one quiet button, a verb phrase ("Add department"). Used by `full` and `error`. */
  actionLabel?: string;
  /** Button look. Default `quiet`; `primary` only when the view has no other primary button. */
  actionVariant?: ButtonVariant;
  /** Called by the button. */
  onAction?: () => void;
  /** Used by `full` and `error` in place of the button, for a control such as a menu trigger. */
  actionSlot?: ReactNode;
  /** `thread` only: the three suggestions, each a quiet button. */
  suggestions?: string[];
  /** `thread` only: names the group of suggestions. */
  suggestionsLabel?: string;
  /** Called with the suggestion text. */
  onSuggest?: (suggestion: string) => void;
  /** Announce the empty state politely (`role="status"`). Use it only when a list became empty because the person cleared it; never on first paint. */
  announce?: boolean;
}

/**
 * What a view says when it has nothing to show. Offers one next step; never apologises, never draws an illustration.
 * It fades in once (base, appear; one frame under reduced motion): mount it after the last row has left.
 */
export const EmptyState = forwardRef<HTMLDivElement, EmptyStateProps>(function EmptyState(
  { variant = 'panel', title, headingLevel, body, icon, actionLabel, actionVariant = 'quiet', onAction, actionSlot, suggestions, suggestionsLabel, onSuggest, announce = false, className, ...rest },
  ref,
) {
  const iconName = icon ?? (variant === 'error' ? 'alert' : variant === 'icon' ? 'check' : undefined);
  const level = headingLevel ?? (variant === 'thread' ? 2 : undefined);
  const Title = level ? (`h${level}` as const) : 'p';
  return (
    <div
      {...rest}
      ref={ref}
      role={announce ? 'status' : undefined}
      className={cx('ds-empty', 'ds-fade-in', `ds-empty--${variant}`, className)}
    >
      {iconName && (variant === 'icon' || variant === 'error') ? (
        <span className="ds-empty__icon">
          <Icon name={iconName} size={20} />
        </span>
      ) : null}
      <Title className="ds-empty__title">{title}</Title>
      {body ? <p className="ds-empty__body">{body}</p> : null}
      {actionSlot && variant !== 'thread' ? (
        <div className="ds-empty__action">{actionSlot}</div>
      ) : actionLabel && variant !== 'thread' ? (
        <Button variant={actionVariant} onClick={onAction} className="ds-empty__action">
          {actionLabel}
        </Button>
      ) : null}
      {variant === 'thread' && suggestions && suggestions.length > 0 ? (
        <div role="group" aria-label={suggestionsLabel} className="ds-empty__suggestions">
          {suggestions.slice(0, 3).map((suggestion) => (
            <Button key={suggestion} variant="quiet" onClick={() => onSuggest?.(suggestion)}>
              {suggestion}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
});

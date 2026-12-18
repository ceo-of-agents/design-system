import { forwardRef } from 'react';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, MouseEvent, ReactNode, Ref } from 'react';
import { cx } from '../_internal/refs';

interface CardLook {
  /** `bg.soft` with no edge: the tip box. Never put a soft card inside a raised one. */
  soft?: boolean;
  /** `space.16` padding instead of `space.20`, for the side panel. */
  compact?: boolean;
}

export interface CardProps extends CardLook, Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** `article` (default) for a card that stands alone, `section` for one that groups content. */
  as?: 'article' | 'section';
  /** The title, which names the thing. A static card carries a heading. */
  title?: ReactNode;
  /** Heading level of the title. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Actions after the body. At most one is primary. */
  actions?: ReactNode;
  /** The body: one or two lines. */
  children?: ReactNode;
}

/** A static card: raised surface, one hairline edge, no shadow. Not interactive: see `InteractiveCard`. */
export const Card = forwardRef<HTMLElement, CardProps>(function Card(
  { as: Tag = 'article', title, headingLevel = 3, actions, soft = false, compact = false, className, children, ...rest },
  ref,
) {
  const Heading = `h${headingLevel}` as const;
  return (
    <Tag {...rest} ref={ref} className={cx('ds-card', soft && 'ds-card--soft', compact && 'ds-card--compact', className)}>
      {title ? <Heading className="ds-card__title">{title}</Heading> : null}
      {children ? <div className="ds-card__body">{children}</div> : null}
      {actions ? <div className="ds-card__actions">{actions}</div> : null}
    </Tag>
  );
});

interface InteractiveCommon extends CardLook {
  /** The title, which names the thing. */
  title?: ReactNode;
  /** The selected card: a 2 px ring. Give the content a cue as well (a check, a "Selected" word), never the ring alone. */
  selected?: boolean;
  /** The body. No interactive children: the whole card is the control. */
  children?: ReactNode;
}

export interface InteractiveCardButtonProps
  extends InteractiveCommon,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'title' | 'children' | 'aria-pressed'> {
  href?: undefined;
}

export interface InteractiveCardLinkProps
  extends InteractiveCommon,
    Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'title' | 'children'> {
  /** Makes the whole card a link. */
  href: string;
  /** Disabled links lose their `href` and keep `aria-disabled`. */
  disabled?: boolean;
}

export type InteractiveCardProps = InteractiveCardButtonProps | InteractiveCardLinkProps;

/**
 * A card that is one control: a `<button>` (a toggle, with `aria-pressed` while selected) or, with `href`, an `<a>`
 * (`aria-current` while selected). Hover darkens the edge, focus draws the ring outside, and the card scales to
 * `motion.scale.press` while pressed (no scale under reduced motion). A static `Card` stays still.
 */
export const InteractiveCard = forwardRef<HTMLButtonElement | HTMLAnchorElement, InteractiveCardProps>(function InteractiveCard(
  props,
  ref,
) {
  const { title, selected = false, soft = false, compact = false, children, className, ...rest } = props;
  const classes = cx(
    'ds-card',
    'ds-card--interactive',
    'ds-pressable',
    soft && 'ds-card--soft',
    compact && 'ds-card--compact',
    selected && 'is-selected',
    className,
  );
  const content = (
    <>
      {title ? <span className="ds-card__title">{title}</span> : null}
      {children ? <span className="ds-card__body">{children}</span> : null}
    </>
  );

  if (typeof props.href === 'string') {
    const { href, disabled, onClick, ...anchor } = rest as Omit<InteractiveCardLinkProps, keyof InteractiveCommon | 'className'>;
    return (
      <a
        {...anchor}
        ref={ref as Ref<HTMLAnchorElement>}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        aria-current={selected ? 'true' : undefined}
        onClick={(event: MouseEvent<HTMLAnchorElement>) => {
          if (disabled) event.preventDefault();
          else onClick?.(event);
        }}
        className={classes}
      >
        {content}
      </a>
    );
  }

  const { type = 'button', ...button } = rest as Omit<InteractiveCardButtonProps, keyof InteractiveCommon | 'className'>;
  return (
    <button {...button} ref={ref as Ref<HTMLButtonElement>} type={type} aria-pressed={selected} className={classes}>
      {content}
    </button>
  );
});

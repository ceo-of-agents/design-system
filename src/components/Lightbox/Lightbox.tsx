import { forwardRef, useEffect, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';

export interface LightboxImage {
  /** Image address. */
  src: string;
  /** The file name, as in the message thumbnail (`alt="{file name}"`). */
  alt: string;
}

export interface LightboxProps extends Omit<HTMLAttributes<HTMLDivElement>, 'role' | 'children' | 'aria-label'> {
  /** Shows the lightbox. It stays mounted for the exit animation after this turns false. */
  open: boolean;
  /** Called on Escape, the close button, or a click on the scrim. */
  onClose: () => void;
  /** The images of the message, in order. */
  images: LightboxImage[];
  /** Zero-based index of the image shown. */
  index: number;
  /** Called with the next index when Previous, Next, Left or Right is used. */
  onIndexChange: (index: number) => void;
  /** The dialog's name and the polite announcement on change: "Image {n} of {count}". */
  getLabel: (n: number, count: number) => string;
  /** The counter text in the chip. Default "{n} / {count}". */
  getCounter?: (n: number, count: number) => string;
  /** Accessible name of the previous button. */
  previousLabel: string;
  /** Accessible name of the next button. */
  nextLabel: string;
  /** Accessible name of the close button. */
  closeLabel: string;
  /** Where focus goes on close if the thumbnail that opened the lightbox is gone. */
  fallbackFocus?: RefObject<HTMLElement | null>;
  /** Draws the open lightbox in place: no portal, no focus trap, no inert background. For documentation grids. */
  inline?: boolean;
}

/**
 * An image viewer for one message's images: the image on the scrim, Previous and Next, a counter, and Close. Controls are
 * on the overlay surface, never bare on the scrim. Left and Right move, Escape closes, focus is trapped and returns to
 * the thumbnail. Use it for images only; files open with the system.
 */
export const Lightbox = forwardRef<HTMLDivElement, LightboxProps>(function Lightbox(props, ref) {
  const { mounted, leaving } = usePresence(props.open);
  if (!mounted) return null;
  return <LightboxSurface {...props} ref={ref} leaving={leaving} />;
});

const LightboxSurface = forwardRef<HTMLDivElement, LightboxProps & { leaving: boolean }>(function LightboxSurface(
  {
    open: _open,
    onClose,
    images,
    index,
    onIndexChange,
    getLabel,
    getCounter = (n, count) => `${n} / ${count}`,
    previousLabel,
    nextLabel,
    closeLabel,
    fallbackFocus,
    inline = false,
    leaving,
    className,
    onKeyDown,
    onClick,
    ...rest
  },
  ref,
) {
  void _open;
  const root = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const previousRef = useRef<HTMLButtonElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const count = images.length;
  const n = index + 1;
  const image = images[index];
  const hasPrevious = index > 0;
  const hasNext = index < count - 1;

  useInertBackground(root, !inline && !leaving);
  useFocusTrap(root, { active: !inline && !leaving, fallbackFocus, initialFocus: () => closeRef.current });

  // A button that disables itself at either end hands focus to the other direction, or to Close.
  useEffect(() => {
    if (inline) return;
    const active = document.activeElement;
    if (active !== document.body && !(active instanceof HTMLButtonElement && active.disabled)) return;
    [previousRef.current, nextRef.current, closeRef.current].find((button) => button && !button.disabled)?.focus();
  }, [index, inline]);

  const go = (target: number) => {
    if (target >= 0 && target < count) onIndexChange(target);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!inline) onClose();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      go(index + 1);
    }
  };

  const tree = (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      role="dialog"
      aria-modal={inline ? undefined : true}
      aria-label={getLabel(n, count)}
      tabIndex={-1}
      className={cx('ds-scrim', 'ds-lightbox', inline && 'ds-scrim--inline', leaving && 'is-leaving', className)}
      onKeyDown={handleKeyDown}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        if (event.target === event.currentTarget && !inline) onClose();
      }}
      {...(leaving ? { inert: '' } : {})}
    >
      {image ? <img className="ds-lightbox__image" src={image.src} alt={image.alt} /> : null}
      <IconButton ref={closeRef} variant="overlay" label={closeLabel} className="ds-lightbox__close" onClick={onClose}>
        <Icon name="close" size={16} />
      </IconButton>
      <IconButton
        ref={previousRef}
        variant="overlay"
        label={previousLabel}
        className="ds-lightbox__previous"
        disabled={!hasPrevious}
        onClick={() => go(index - 1)}
      >
        <Icon name="chevron-left" size={16} />
      </IconButton>
      <IconButton ref={nextRef} variant="overlay" label={nextLabel} className="ds-lightbox__next" disabled={!hasNext} onClick={() => go(index + 1)}>
        <Icon name="chevron-right" size={16} />
      </IconButton>
      <Chip className="ds-lightbox__counter">{getCounter(n, count)}</Chip>
      <span className="ds-visually-hidden" aria-live="polite">
        {getLabel(n, count)}
      </span>
    </div>
  );
  return inline ? tree : createPortal(tree, document.body);
});

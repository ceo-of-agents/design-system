import { forwardRef, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from '../Tooltip/Tooltip';
import { useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { spacePx } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { TruncationTooltip } from '../_internal/truncation';
import type { LightboxAction, LightboxImage, LightboxProps } from './Lightbox';
import { pictureShape, pictureSize } from './picture-size';

type Backing = NonNullable<LightboxImage['backing']>;
type Size = { width: number; height: number };

/** The size of an element's box, read again when it changes. 0 until it has a layout. */
function useBoxSize(node: HTMLElement | null): Size {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  useLayoutEffect(() => {
    if (!node) return undefined;
    // The border box, so scrollbars that appear when zoomed do not change the free space.
    const measure = () =>
      setSize((previous) =>
        previous.width === node.offsetWidth && previous.height === node.offsetHeight
          ? previous
          : { width: node.offsetWidth, height: node.offsetHeight },
      );
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);
  return size;
}

/** True while the element's content is taller than the element. */
function useOverflows(node: HTMLElement | null, watch: unknown): boolean {
  const [overflows, setOverflows] = useState(false);
  useEffect(() => {
    if (!node) return undefined;
    const measure = () => setOverflows(node.scrollHeight > node.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, watch]);
  return overflows;
}

function ActionButton({ action }: { action: LightboxAction }) {
  const reasonId = useId();
  const reason = action.disabled ? action.disabledReason : undefined;
  return (
    <>
      <Tooltip
        placement="bottom"
        content={
          reason ? (
            <>
              {action.label}
              <br />
              {reason}
            </>
          ) : (
            action.label
          )
        }
      >
        <IconButton
          variant="overlay"
          label={action.label}
          aria-disabled={action.disabled || undefined}
          aria-describedby={reason ? reasonId : undefined}
          onClick={() => {
            if (!action.disabled) action.onClick();
          }}
        >
          <Icon name={action.icon} size={16} />
        </IconButton>
      </Tooltip>
      {reason ? (
        <span id={reasonId} hidden>
          {reason}
        </span>
      ) : null}
    </>
  );
}

/**
 * The lightbox with its optional parts: the name, the actions, the backing switch, the description and one step of
 * zoom. `Lightbox` draws this one as soon as any of them is used.
 */
export const RichLightbox = forwardRef<HTMLDivElement, LightboxProps & { leaving: boolean }>(function RichLightbox(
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
    zoom,
    backing,
    actions,
    leaving,
    className,
    onKeyDown,
    onClick,
    ...rest
  },
  ref,
) {
  void _open;
  const descriptionId = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const zoomRef = useRef<HTMLButtonElement | null>(null);
  const previousRef = useRef<HTMLButtonElement | null>(null);
  const nextRef = useRef<HTMLButtonElement | null>(null);
  const pictureRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<HTMLDivElement | null>(null);
  const [plate, setPlate] = useState<HTMLDivElement | null>(null);
  const count = images.length;
  const n = index + 1;
  const image = images[index];
  const several = count > 1;
  const hasPrevious = index > 0;
  const hasNext = index < count - 1;

  // Natural sizes read from the image itself, for images that do not give theirs.
  const [loaded, setLoaded] = useState<Record<string, Size>>({});
  const natural =
    image?.width && image.height ? { width: image.width, height: image.height } : image ? loaded[image.src] : undefined;

  const [zoomState, setZoomState] = useState({ index, on: false });
  if (zoomState.index !== index) setZoomState({ index, on: false });

  // The backing chosen with the switch, per image, until the lightbox closes.
  const [chosen, setChosen] = useState<Record<number, Backing>>({});

  // While leaving, nothing changes on screen. Reopened before the exit ends, it starts fresh.
  const [wasLeaving, setWasLeaving] = useState(leaving);
  if (wasLeaving !== leaving) {
    setWasLeaving(leaving);
    if (!leaving) {
      setZoomState({ index, on: false });
      setChosen({});
    }
  }
  const shownBacking = image?.backing ? (chosen[index] ?? image.backing) : undefined;

  const box = useBoxSize(view);
  const inset = shownBacking ? spacePx('12') : 0;
  const free = { width: box.width - 2 * inset, height: box.height - 2 * inset };
  const measured =
    natural && free.width > 0 && free.height > 0
      ? pictureSize({
          ...natural,
          freeWidth: free.width,
          freeHeight: free.height,
          scalable: image?.scalable ?? false,
        })
      : undefined;
  const canZoom = zoom !== undefined && (measured?.canZoom ?? false);
  const zoomed = canZoom && zoomState.index === index && zoomState.on;
  const scale = measured ? (zoomed ? measured.zoomed : measured.fitted) : undefined;
  const shape = natural ? pictureShape(natural.width, natural.height) : 'regular';
  const overflows = useOverflows(plate, image?.description);

  useInertBackground(root, !inline && !leaving);
  useFocusTrap(root, { active: !inline && !leaving, fallbackFocus, initialFocus: () => closeRef.current });

  // A focused control that goes away, or disables itself, hands focus on inside the dialog.
  const controls = `${shownBacking ? 'backing ' : ''}${(actions ?? []).map((action) => action.id).join(' ')}`;
  useEffect(() => {
    if (inline) return;
    const active = document.activeElement;
    if (active !== document.body && !(active instanceof HTMLButtonElement && active.disabled)) return;
    [previousRef.current, nextRef.current, closeRef.current].find((button) => button && !button.disabled)?.focus();
  }, [index, controls, inline]);

  // The picture takes its final size at once and scales from the old one.
  const last = useRef<{ index: number; zoomed: boolean; scale: number | undefined }>({ index, zoomed, scale });
  useLayoutEffect(() => {
    const before = last.current;
    last.current = { index, zoomed, scale };
    const picture = pictureRef.current;
    if (!picture || !view) return;
    if (before.index !== index) {
      delete picture.dataset['scaling'];
      return;
    }
    if (before.zoomed === zoomed || !before.scale || !scale) return;
    delete picture.dataset['scaling'];
    void picture.offsetWidth; // restarts the animation
    picture.style.setProperty('--_from', `${before.scale / scale}`);
    picture.dataset['scaling'] = '';
  }, [index, zoomed, scale, view]);

  // Zoomed, a tall picture starts at its top and a wide one at its start; the others at their centre.
  useLayoutEffect(() => {
    if (!view) return;
    const centre = (content: number, frame: number) => Math.max(0, (content - frame) / 2);
    view.scrollLeft = zoomed && shape !== 'wide' ? centre(view.scrollWidth, view.clientWidth) : 0;
    view.scrollTop = zoomed && shape !== 'tall' ? centre(view.scrollHeight, view.clientHeight) : 0;
  }, [view, zoomed, shape, index]);

  // The scrolling area stops being focusable when the zoom ends: its focus goes to the zoom button.
  useEffect(() => {
    if (!zoomed && view && document.activeElement === view) (zoomRef.current ?? closeRef.current)?.focus();
  }, [zoomed, view]);

  const go = (target: number) => {
    if (target >= 0 && target < count) onIndexChange(target);
  };
  const toggleZoom = () => {
    if (canZoom) setZoomState({ index, on: !zoomed });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!inline) onClose();
      return;
    }
    const arrow = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!arrow) return;
    const [x = 0, y = 0] = arrow;
    if (zoomed) {
      // In the description the arrows scroll the text, as anywhere else.
      if (plate?.contains(event.target as Node)) return;
      event.preventDefault();
      if (view) {
        view.scrollLeft += x * spacePx('56');
        view.scrollTop += y * spacePx('56');
      }
    } else if (x !== 0) {
      event.preventDefault();
      go(index + x);
    }
  };

  const name = image?.name;
  const description = image?.description;
  const size = natural && scale ? { width: natural.width * scale, height: natural.height * scale } : undefined;

  const tree = (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      role="dialog"
      aria-modal={inline ? undefined : true}
      aria-label={getLabel(n, count)}
      aria-describedby={description ? descriptionId : undefined}
      tabIndex={-1}
      className={cx(
        'ds-scrim',
        'ds-lightbox',
        'ds-lightbox--rich',
        inline && 'ds-scrim--inline',
        leaving && 'is-leaving',
        className,
      )}
      onKeyDown={handleKeyDown}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        onClick?.(event);
        const target = event.target as HTMLElement;
        // Empty space closes: the scrim and the empty parts of the layout.
        if (inline || (target !== event.currentTarget && target.dataset['empty'] === undefined)) return;
        // A press on a scrollbar of the zoomed picture is not on empty space.
        const { offsetX, offsetY } = event.nativeEvent;
        if (target === view && zoomed && (offsetX > view.clientWidth || offsetY > view.clientHeight)) return;
        onClose();
      }}
      {...(leaving ? { inert: '' } : {})}
    >
      <div className="ds-lightbox__top" data-empty="">
        {name ? (
          <Chip className="ds-lightbox__name">
            <TruncationTooltip content={name} placement="bottom" watch={name}>
              <span className="ds-lightbox__name-text">{name}</span>
            </TruncationTooltip>
          </Chip>
        ) : null}
        <div className="ds-lightbox__actions">
          {zoom ? (
            <Tooltip placement="bottom" content={zoomed ? zoom.fitLabel : zoom.inLabel}>
              <IconButton
                ref={zoomRef}
                variant="overlay"
                label={zoomed ? zoom.fitLabel : zoom.inLabel}
                aria-disabled={canZoom ? undefined : true}
                onClick={toggleZoom}
              >
                <Icon name={zoomed ? 'minus' : 'plus'} size={16} />
              </IconButton>
            </Tooltip>
          ) : null}
          {backing && shownBacking ? (
            <Tooltip placement="bottom" content={shownBacking === 'dark' ? backing.lightLabel : backing.darkLabel}>
              <IconButton
                variant="overlay"
                label={shownBacking === 'dark' ? backing.lightLabel : backing.darkLabel}
                onClick={() => setChosen((all) => ({ ...all, [index]: shownBacking === 'dark' ? 'light' : 'dark' }))}
              >
                <Icon name="backing" size={16} />
              </IconButton>
            </Tooltip>
          ) : null}
          {actions?.map((action) => (
            <ActionButton key={action.id} action={action} />
          ))}
          <IconButton ref={closeRef} variant="overlay" label={closeLabel} onClick={onClose} className="ds-lightbox__close">
            <Icon name="close" size={16} />
          </IconButton>
        </div>
      </div>
      {several ? (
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
      ) : null}
      <div
        ref={setView}
        data-empty=""
        className={cx('ds-lightbox__view', zoomed && 'is-zoomed')}
        role={zoomed ? 'group' : undefined}
        aria-label={zoomed ? (name ?? image?.alt) : undefined}
        tabIndex={zoomed ? 0 : undefined}
      >
        {image ? (
          <div
            ref={pictureRef}
            className={cx(
              'ds-lightbox__picture',
              shownBacking && `ds-lightbox__picture--${shownBacking}`,
              !size && 'ds-lightbox__picture--unmeasured',
              canZoom && 'ds-lightbox__picture--zoomable',
              zoomed && 'is-zoomed',
              `ds-lightbox__picture--${shape}`,
            )}
            onClick={toggleZoom}
          >
            <img
              key={image.src}
              className="ds-lightbox__image"
              src={image.src}
              alt={name ? '' : image.alt}
              style={size as CSSProperties | undefined}
              draggable={false}
              onLoad={(event) => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalWidth && naturalHeight) {
                  setLoaded((all) => ({ ...all, [image.src]: { width: naturalWidth, height: naturalHeight } }));
                }
              }}
            />
          </div>
        ) : null}
      </div>
      {several ? (
        <IconButton ref={nextRef} variant="overlay" label={nextLabel} className="ds-lightbox__next" disabled={!hasNext} onClick={() => go(index + 1)}>
          <Icon name="chevron-right" size={16} />
        </IconButton>
      ) : null}
      {description || several ? (
        <div className="ds-lightbox__bottom" data-empty="">
          {description ? (
            <div className="ds-lightbox__plate">
              <div ref={setPlate} id={descriptionId} className="ds-lightbox__description" tabIndex={overflows ? 0 : undefined}>
                {description}
              </div>
            </div>
          ) : null}
          {several ? <Chip className="ds-lightbox__counter">{getCounter(n, count)}</Chip> : null}
        </div>
      ) : null}
      <span className="ds-visually-hidden" aria-live="polite">
        {getLabel(n, count)}
      </span>
    </div>
  );
  return inline ? tree : createPortal(tree, document.body);
});

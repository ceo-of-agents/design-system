import { forwardRef, useId } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { Menu } from '../Menu/Menu';
import type { MenuEntry } from '../Menu/Menu';
import { Skeleton, SkeletonGroup } from '../Skeleton/Skeleton';
import { cx } from '../_internal/refs';
import { TruncationTooltip } from '../_internal/truncation';

export type PictureStatus = 'ready' | 'loading' | 'making' | 'problem';

/** What is behind a transparent picture. An opaque picture has none. */
export type PictureBacking = 'dark' | 'light';

export interface PictureProblem {
  /** The 20 px icon. Default `image`. */
  icon?: IconName;
  /** What is wrong, as plain text. */
  text: string;
  /** At most one quiet button. */
  action?: { label: string; onClick: () => void };
}

export interface PictureTileProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The visible caption, already with its number when it has one ("2. Open circle"). */
  name: string;
  /** The text alternative: it describes the open button, or is the image's `alt` when the picture cannot be opened. */
  description?: string;
  /** `ready` (default) shows the picture; `making` and `loading` a skeleton; `problem` a short text. */
  status?: PictureStatus;
  /** Image address. */
  src?: string;
  /** Natural width in px. With `height` it lets the tile take its final size before the picture is drawn. */
  width?: number;
  /** Natural height in px. */
  height?: number;
  /** A vector picture: it scales up to the limits. A bitmap (default) is never drawn over its own size. */
  scalable?: boolean;
  /** Only for a transparent picture. Pass it as soon as it is known, while `loading` and `making` too: the tile then
   * keeps its size when the picture arrives. The colour shows only on a ready picture. */
  backing?: PictureBacking;
  /** Accessible name of the button that opens the picture ("Open {name}"). */
  openLabel?: string;
  /** Without it the picture is not a button. */
  onOpen?: () => void;
  /** A press opens the picture in the side area, not full screen: the mark on the stage is the side panel's. */
  opensBeside?: boolean;
  /** This picture is the one open in the side area: a ring around the stage. */
  shownBeside?: boolean;
  /** Accessible name of the `more` button and of its menu. */
  moreLabel?: string;
  /** The `more` button shows only when there are items, and only on a ready or problem tile. */
  menuItems?: MenuEntry[];
  /** Shown in place of the `more` button while the picture is being made. It is not announced. */
  makingLabel?: string;
  /** Names the skeleton while the picture loads. */
  loadingLabel?: string;
  /** The text and action of the `problem` status. */
  problem?: PictureProblem;
}

/** A ratio from which a picture counts as very wide: it may use the whole column. */
const wideRatio = 3;

/** The custom properties that size a single picture with no measuring: its ratio and the widest it may be drawn. */
function sizeStyle(width: number | undefined, height: number | undefined, scalable: boolean): CSSProperties | undefined {
  if (!width || !height) return undefined;
  const ratio = width / height;
  const byHeight = `calc(var(--size-picture-max-height) * ${ratio})`;
  return { '--_ratio': `${ratio}`, '--_fit': scalable ? byHeight : `min(${byHeight}, ${width}px)` } as CSSProperties;
}

/**
 * One picture with its caption: the stage (the only box, and one button when it can be opened), the name, and a
 * `more` menu. A single tile hugs its picture within the size limits; inside a `PictureGroup` of two or more the
 * stages are equal and the picture is fitted inside. Nothing is cropped.
 */
export const PictureTile = forwardRef<HTMLDivElement, PictureTileProps>(function PictureTile(
  {
    name,
    description,
    status = 'ready',
    src,
    width,
    height,
    scalable = false,
    backing,
    openLabel,
    onOpen,
    opensBeside = false,
    shownBeside = false,
    moreLabel,
    menuItems,
    makingLabel,
    loadingLabel,
    problem,
    className,
    style,
    ...rest
  },
  ref,
) {
  const descriptionId = useId();
  const ready = status === 'ready';
  // The size of a problem tile does not follow the picture it could not draw.
  const sized = status === 'problem' ? undefined : sizeStyle(width, height, scalable);
  const ratio = sized && width && height ? width / height : undefined;
  const opens = ready && onOpen !== undefined;
  // The caption repeats what the button or the image already says.
  const nameIsSaid = ready && (opens || !description);
  const hasMenu = (ready || status === 'problem') && moreLabel !== undefined && menuItems !== undefined && menuItems.length > 0;
  const stageClass = cx('ds-picture__stage', ready && backing && `ds-picture__stage--${backing}`);

  const image =
    ready && src ? (
      <img
        className="ds-picture__image"
        src={src}
        alt={opens ? '' : (description ?? name)}
        width={width}
        height={height}
        draggable={false}
      />
    ) : null;

  let stage;
  if (opens) {
    stage = (
      <button
        type="button"
        className={stageClass}
        aria-label={openLabel ?? name}
        aria-describedby={description ? descriptionId : undefined}
        aria-current={shownBeside ? 'true' : undefined}
        onClick={onOpen}
      >
        {image}
        <span className="ds-picture__mark" aria-hidden="true">
          <Icon name={opensBeside ? 'side-panel' : 'expand'} size={16} />
        </span>
      </button>
    );
  } else if (ready) {
    stage = <div className={stageClass}>{image}</div>;
  } else if (status === 'problem') {
    stage = (
      <div className={stageClass}>
        <div className="ds-picture__message">
          <Icon name={problem?.icon ?? 'image'} size={20} />
          {problem ? <span className="ds-picture__problem">{problem.text}</span> : null}
          {problem?.action ? (
            <Button size="sm" onClick={problem.action.onClick}>
              {problem.action.label}
            </Button>
          ) : null}
        </div>
      </div>
    );
  } else {
    const skeleton = (
      <>
        <span className="ds-picture__sizer" />
        <span className="ds-picture__wait">
          <Skeleton variant="block" />
        </span>
      </>
    );
    stage =
      status === 'loading' && loadingLabel !== undefined ? (
        <SkeletonGroup label={loadingLabel} className={stageClass}>
          {skeleton}
        </SkeletonGroup>
      ) : (
        <div className={stageClass}>{skeleton}</div>
      );
  }

  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        'ds-picture',
        `ds-picture--${status}`,
        ratio !== undefined && 'ds-picture--sized',
        ratio !== undefined && ratio > wideRatio && 'ds-picture--wide',
        status !== 'problem' && backing && 'ds-picture--backed',
        ready && scalable && 'ds-picture--scalable',
        shownBeside && 'ds-picture--shown',
        className,
      )}
      style={{ ...sized, ...style }}
    >
      {stage}
      {opens && description ? (
        <span id={descriptionId} hidden>
          {description}
        </span>
      ) : null}
      <div className="ds-picture__caption">
        <span className="ds-picture__name-slot" aria-hidden={nameIsSaid || undefined}>
          <TruncationTooltip content={name} watch={name}>
            <span className="ds-picture__name">{name}</span>
          </TruncationTooltip>
        </span>
        {status === 'making' && makingLabel ? <span className="ds-picture__note">{makingLabel}</span> : null}
        {hasMenu ? (
          <Menu
            label={moreLabel}
            items={menuItems}
            align="end"
            trigger={
              <IconButton label={moreLabel} className="ds-picture__more">
                <Icon name="more" size={16} />
              </IconButton>
            }
          />
        ) : null}
      </div>
    </div>
  );
});

import { forwardRef, useEffect, useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Button } from '../Button/Button';
import { cx, mergeRefs } from '../_internal/refs';
import { PictureTile } from './PictureTile';
import type { PictureTileProps } from './PictureTile';

export interface PictureGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The pictures, in order. `id` is the stable key: it is not set on the element. */
  pictures: (PictureTileProps & { id: string })[];
  /** The list's name ("3 pictures"). Used with two or more. */
  label: string;
  /** The label of the button that shows the rest ("Show 2 more"). */
  getShowMoreLabel: (n: number) => string;
  /** Starts with every picture shown. */
  defaultExpanded?: boolean;
}

/** How many pictures show before the rest is behind a button. */
const shownAtFirst = 6;

/**
 * The pictures of one place in an answer. One picture draws as a single `PictureTile`; two or more are a list in a
 * grid of equal 4 to 3 stages, with 2 or 3 columns by the width of the group. The elements are the same in both
 * cases, so a second picture arriving does not remount the first.
 */
export const PictureGroup = forwardRef<HTMLDivElement, PictureGroupProps>(function PictureGroup(
  { pictures, label, getShowMoreLabel, defaultExpanded = false, className, ...rest },
  ref,
) {
  const root = useRef<HTMLDivElement | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [pressed, setPressed] = useState(false);
  const count = pictures.length;
  const many = count > 1;
  const hiddenCount = count - shownAtFirst;
  const shown = expanded ? pictures : pictures.slice(0, shownAtFirst);

  // The button that was pressed is gone: focus goes to the first picture it showed.
  useEffect(() => {
    if (!pressed) return;
    const item = root.current?.querySelectorAll<HTMLElement>('.ds-picture-group__item')[shownAtFirst];
    if (!item) return;
    const control = item.querySelector<HTMLElement>('button:not([disabled])');
    if (control) {
      control.focus();
    } else {
      item.tabIndex = -1;
      item.focus();
    }
  }, [pressed]);

  return (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      className={cx('ds-picture-group', many && 'ds-picture-group--many', count !== 2 && count !== 4 && 'ds-picture-group--three', className)}
    >
      <div className="ds-picture-group__grid" role={many ? 'list' : undefined} aria-label={many ? label : undefined}>
        {shown.map(({ id, ...picture }) => (
          <div key={id} className="ds-picture-group__item" role={many ? 'listitem' : undefined}>
            <PictureTile {...picture} />
          </div>
        ))}
      </div>
      {!expanded && hiddenCount > 0 ? (
        <Button
          variant="ghost"
          size="sm"
          className="ds-picture-group__show-more"
          onClick={() => {
            setExpanded(true);
            setPressed(true);
          }}
        >
          {getShowMoreLabel(hiddenCount)}
        </Button>
      ) : null}
    </div>
  );
});

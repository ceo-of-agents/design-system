import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../_internal/refs';

export interface GroupHeadingProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
  /** The group's heading. */
  title: string;
  /** A muted note beside the heading. It is not part of the heading's name. */
  note?: string;
  /** Heading level of `title`. Default 3. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Id of the heading element, so that a list can be labeled by it. */
  headingId?: string;
}

/** The heading of a group in a page, with an optional note beside it, or under it when the line is too short. */
export const GroupHeading = forwardRef<HTMLDivElement, GroupHeadingProps>(function GroupHeading(
  { title, note, headingLevel = 3, headingId, className, ...rest },
  ref,
) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} ref={ref} className={cx('ds-group-heading', className)}>
      <Heading id={headingId} className="ds-group-heading__title">
        {title}
      </Heading>
      {note ? <span className="ds-group-heading__note">{note}</span> : null}
    </div>
  );
});

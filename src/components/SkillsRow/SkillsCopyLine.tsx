import { createContext, forwardRef, Fragment, useContext, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Avatar, avatarInitial } from '../Avatar/Avatar';
import type { AvatarFaceProps } from '../Avatar/Avatar';
import { Chip } from '../Chip/Chip';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';
import type { SkillsRowChip } from './SkillsRow';

/** Avatars drawn on a line before the rest fold into "+N". */
const MAX_USERS = 4;

/** Set by `SkillsRow` on a line that is past the ones shown while the list of copies is closed. */
export const CopyFoldContext = createContext(false);

/**
 * A role that uses a copy: its name and, optionally, the kind of its avatar (default `department`, `cos` for the chief of
 * staff) and its look, icon or picture.
 */
export interface SkillsCopyUser extends Omit<AvatarFaceProps, 'name'> {
  name: string;
}

export interface SkillsCopyLineProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children' | 'title'> {
  /** The line's name, for example "Copy in Harbor Studio". Cut with an ellipsis, with the full text in a Tooltip. */
  title: string;
  /** Second, muted text under the title, for example "Copied from Northwind". */
  note?: string;
  /** Status chips, most urgent first. Only the first two are drawn (and named); the rest belong to the detail. */
  chips?: SkillsRowChip[];
  /** The roles that use the copy, drawn as stacked 20 px avatars: four at most, then "+N". */
  users?: SkillsCopyUser[];
  /** Names the users for assistive technology ("used by Design and Engineering"). Without it the names are listed. */
  usedByLabel?: (names: string[]) => string;
  /** Muted text at the end when there are no users ("Not connected"). Leave it out to draw nothing. */
  notConnectedText?: string;
  /**
   * Replaces the accessible name of the line. Default: the line's own content (title, note, chips, then the users as visually
   * hidden words, or `notConnectedText`). A label of yours should contain the visible text, in the same order (WCAG 2.5.3).
   */
  label?: string;
  /** Called when the line is activated. */
  onOpen?: () => void;
}

/**
 * An avatar of the stack. Its initial and "+N" are drawn as generated content, not as text: the stack is decoration, and a
 * letter in the page text would count as part of the visible label, which the accessible name has to contain.
 */
function UserAvatar({ user }: { user: SkillsCopyUser }) {
  const kind = user.kind ?? 'department';
  const drawsIcon = Boolean(user.iconNode) || (user.icon !== undefined && kind !== 'org');
  return (
    <Avatar
      {...user}
      kind={kind}
      size={20}
      decorative
      iconNode={drawsIcon ? user.iconNode : <span className="ds-skills-copy__initial" data-text={avatarInitial(user.name, user.initials)} />}
      className={cx('ds-skills-copy__user', user.className)}
    />
  );
}

/** One copy of a skill, under its `SkillsRow` (the `copies` slot). The whole line is one button. */
export const SkillsCopyLine = forwardRef<HTMLLIElement, SkillsCopyLineProps>(function SkillsCopyLine(
  { title, note, chips, users = [], usedByLabel, notConnectedText, label, onOpen, className, ...rest },
  ref,
) {
  const folded = useContext(CopyFoldContext);
  const [titleNode, setTitleNode] = useState<HTMLElement | null>(null);
  const [noteNode, setNoteNode] = useState<HTMLElement | null>(null);
  const titleCut = useIsTruncated(titleNode, title);
  const noteCut = useIsTruncated(noteNode, note);
  const shownChips = chips?.slice(0, 2) ?? [];
  const names = users.map((user) => user.name);
  const usedBy = names.length > 0 ? (usedByLabel ? usedByLabel(names) : names.join(', ')) : notConnectedText;

  return (
    <li
      {...rest}
      ref={ref}
      aria-hidden={folded ? true : undefined}
      {...(folded ? { inert: '' } : {})}
      className={cx('ds-skills-copy', folded && 'is-folded', className)}
    >
      {/* The Tooltip is always there, so the button is never remounted; it opens only while a text is cut. */}
      <Tooltip content={[titleCut ? title : null, noteCut ? note : null].filter(Boolean).join(', ')} forceOpen={titleCut || noteCut ? undefined : false} className="ds-skills-copy__anchor">
        <button type="button" aria-label={label} tabIndex={folded ? -1 : undefined} onClick={onOpen} className="ds-skills-copy__main">
          <span className="ds-skills-copy__text">
            <span ref={setTitleNode} className="ds-skills-copy__title">
              {title}
            </span>
            {note ? (
              <>
                {' '}
                <span ref={setNoteNode} className="ds-skills-copy__note">
                  {note}
                </span>
              </>
            ) : null}
          </span>{' '}
          {shownChips.length > 0 ? (
            <>
              <span className="ds-skills-copy__chips">
                {shownChips.map((chip, index) => (
                  <Fragment key={chip.label}>
                    {index > 0 ? ' ' : null}
                    <Chip tone={chip.tone} icon={chip.icon}>
                      {chip.label}
                    </Chip>
                  </Fragment>
                ))}
              </span>{' '}
            </>
          ) : null}
          {users.length > 0 ? (
            <span aria-hidden="true" className="ds-skills-copy__end ds-skills-copy__users">
              {users.slice(0, MAX_USERS).map((user) => (
                <UserAvatar key={user.name} user={user} />
              ))}
              {users.length > MAX_USERS ? <span className="ds-skills-copy__extra" data-text={`+${users.length - MAX_USERS}`} /> : null}
            </span>
          ) : notConnectedText ? (
            <span className="ds-skills-copy__end ds-skills-copy__not-connected">{notConnectedText}</span>
          ) : null}
          {users.length > 0 ? <span className="ds-visually-hidden">{usedBy}</span> : null}
        </button>
      </Tooltip>
    </li>
  );
});

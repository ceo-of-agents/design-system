import { createContext, forwardRef, useContext, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Avatar } from '../Avatar/Avatar';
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

/** A department that uses a copy: its name and, optionally, the look, icon or picture of its avatar. */
export interface SkillsCopyUser extends Omit<AvatarFaceProps, 'name' | 'kind'> {
  name: string;
}

export interface SkillsCopyLineProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children' | 'title'> {
  /** The line's name, for example "Copy in Harbor Studio". Cut with an ellipsis, with the full text in a Tooltip. */
  title: string;
  /** Second, muted text under the title, for example "Copied from Northwind". */
  note?: string;
  /** Status chips, most urgent first. Only the first two are drawn (and named); the rest belong to the detail. */
  chips?: SkillsRowChip[];
  /** The departments that use the copy, drawn as stacked 20 px avatars: four at most, then "+N". */
  users?: SkillsCopyUser[];
  /** Names the users for the accessible name ("used by Design and Engineering"). Without it the names are listed. */
  usedByLabel?: (names: string[]) => string;
  /** Muted text at the end when there are no users ("Not connected"). Leave it out to draw nothing. */
  notConnectedText?: string;
  /** Accessible name of the line. Default: title, note, chips, then the users or `notConnectedText`, joined by commas. */
  label?: string;
  /** Called when the line is activated. */
  onOpen?: () => void;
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
  const name = label ?? [title, note, ...shownChips.map((chip) => chip.label), usedBy].filter(Boolean).join(', ');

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
        <button type="button" aria-label={name} tabIndex={folded ? -1 : undefined} onClick={onOpen} className="ds-skills-copy__main">
          <span className="ds-skills-copy__text">
            <span ref={setTitleNode} className="ds-skills-copy__title">
              {title}
            </span>
            {note ? (
              <span ref={setNoteNode} className="ds-skills-copy__note">
                {note}
              </span>
            ) : null}
          </span>
          {shownChips.length > 0 ? (
            <span className="ds-skills-copy__chips">
              {shownChips.map((chip) => (
                <Chip key={chip.label} tone={chip.tone} icon={chip.icon}>
                  {chip.label}
                </Chip>
              ))}
            </span>
          ) : null}
          {users.length > 0 ? (
            <span aria-hidden="true" className="ds-skills-copy__end ds-skills-copy__users">
              {users.slice(0, MAX_USERS).map((user) => (
                <Avatar key={user.name} {...user} kind="department" size={20} decorative className={cx('ds-skills-copy__user', user.className)} />
              ))}
              {users.length > MAX_USERS ? <span className="ds-skills-copy__extra">+{users.length - MAX_USERS}</span> : null}
            </span>
          ) : notConnectedText ? (
            <span className="ds-skills-copy__end ds-skills-copy__not-connected">{notConnectedText}</span>
          ) : null}
        </button>
      </Tooltip>
    </li>
  );
});

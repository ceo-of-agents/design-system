import { forwardRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { tokens } from '../../generated/tokens';
import type { LookName } from '../../looks';
import { contrastRatio } from '../../utils/contrast';
import { Dot } from '../Badge/Badge';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

/**
 * `person` is the CEO's circle, `cos` the chief of staff's circle, `department` a rounded square with a look,
 * `org` the organisation tile.
 */
export type AvatarKind = 'person' | 'cos' | 'department' | 'org';
export type AvatarSize = 16 | 20 | 24 | 28 | 40 | 96;

export interface AvatarProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'color'> {
  /** Which avatar to draw. Default `person`. */
  kind?: AvatarKind;
  /**
   * Side in px: 16, 20, 24, 28, 40 or 96. Default 24. 16 is for department and org tiles: one initial or the look icon, never a
   * picture. A person or chief of staff avatar is never drawn at 16 (it could not show a picture): it is drawn at 20.
   */
  size?: AvatarSize;
  /** Full name. Names the avatar for assistive technology and, without `initials`, gives the initials. */
  name: string;
  /** Picture URL. A picture wins over an icon, and an icon over initials. When it fails to load, the next one is drawn. */
  src?: string;
  /** Overrides the initials drawn from `name`: one or two letters, as typed. Initials taken from `name` keep its case. */
  initials?: string;
  /** One of the ten looks. A department defaults to `neutral`; a person or chief of staff keeps its own look unless one is given. Violet and teal never fill an avatar. */
  look?: LookName;
  /** A custom colour (#RGB or #RRGGBB) drawn as given, on a person, chief of staff or department. The glyph is ink or paper, whichever contrasts more. Overrides `look`. */
  color?: string;
  /** An icon instead of initials, shown while a picture loads or when it fails: 12 px up to size 24, 16 at 28 and 40, 40 at 96. */
  icon?: IconName;
  /** Any icon drawn instead of initials (an app's own SVG or icon component). Wins over `icon`, any kind. Sized by the caller. */
  iconNode?: ReactNode;
  /** With `label`: the avatar becomes a button that calls this. Without `label` it stays a plain span with a click handler. */
  onClick?: HTMLAttributes<HTMLSpanElement>['onClick'];
  /** Accessible name of the button made by `onClick` (for example "Open Sam's look"). The avatar inside is then decorative. */
  label?: string;
  /** Hides the avatar from assistive technology, for use beside a visible name. */
  decorative?: boolean;
  /** Something is wrong with this avatar's look or identity: a small warning dot at the top right and a tooltip with these words (also read as its description). */
  problem?: string;
}

/** Avatar props a composite component accepts for its avatar: everything but the size, which the composite owns. */
export type AvatarFaceProps = Partial<Omit<AvatarProps, 'size'>>;

function firstGrapheme(text: string): string {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    for (const part of segmenter.segment(text)) return part.segment;
    return '';
  }
  return Array.from(text)[0] ?? '';
}

function deriveInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';
  const first = firstGrapheme(words[0]!);
  const last = words.length > 1 ? firstGrapheme(words[words.length - 1]!) : '';
  return first + last;
}

const hexColour = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const ink = tokens.color.look.custom['glyph-ink'];
const paper = tokens.color.look.custom['glyph-paper'];

/** Ink or paper glyph for a custom tile: the higher WCAG contrast wins, ink wins ties. */
export function customGlyph(background: string): 'ink' | 'paper' {
  return contrastRatio(ink.value, background) >= contrastRatio(paper.value, background) ? 'ink' : 'paper';
}

/** The one letter a tile of up to 20 px draws: of `initials` as typed, else of `name`. */
export function avatarInitial(name: string, initials?: string): string {
  return firstGrapheme(initials ?? deriveInitials(name)).toLocaleUpperCase();
}

/** A person, a department or an organisation tile. A picture, an icon or initials, on a token fill. */
export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  { kind = 'person', size: askedSize = 24, name, src, initials, look, color, icon, iconNode, onClick, label, decorative = false, problem, className, style, ...rest },
  ref,
) {
  const [failed, setFailed] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const size: AvatarSize = askedSize === 16 && (kind === 'person' || kind === 'cos') ? 20 : askedSize;
  const showImage = Boolean(src) && failed !== src && size !== 16;
  const isDepartment = kind === 'department';
  const hasFace = kind === 'person' || kind === 'cos' || isDepartment;
  const custom = hasFace && color !== undefined && hexColour.test(color) ? color : undefined;
  const customStyle: CSSProperties | undefined = custom
    ? {
        background: custom,
        color: customGlyph(custom) === 'ink' ? ink.var : paper.var,
      }
    : undefined;
  const showIcon = hasFace && icon !== undefined;
  const oneInitial = size <= 20;
  const fallback =
    iconNode !== undefined && iconNode !== null && iconNode !== false ? (
      iconNode
    ) : showIcon ? (
      size === 96 ? <Icon name={icon} size={20} className="ds-avatar__icon--96" /> : <Icon name={icon} size={size <= 24 ? 12 : 16} />
    ) : oneInitial ? (
      avatarInitial(name, initials)
    ) : (
      (initials ?? deriveInitials(name))
    );
  const asButton = onClick !== undefined && label !== undefined;
  const isDecorative = decorative || asButton;

  const avatar = (
    <span
      {...rest}
      onClick={asButton ? undefined : onClick}
      ref={ref}
      role={isDecorative ? undefined : 'img'}
      aria-label={isDecorative ? undefined : name}
      aria-hidden={isDecorative ? true : undefined}
      style={customStyle ? { ...customStyle, ...style } : style}
      className={cx(
        'ds-avatar',
        `ds-avatar--${kind}`,
        `ds-avatar--${size}`,
        custom ? 'ds-avatar--custom' : hasFace && (look ?? (isDepartment ? 'neutral' : undefined)) !== undefined && `ds-avatar--look-${look ?? 'neutral'}`,
        className,
      )}
    >
      <span className="ds-avatar__face" aria-hidden="true">
        {fallback}
        {showImage ? (
          <img
            className={cx('ds-avatar__image', loaded !== src && 'ds-avatar__image--pending')}
            src={src}
            alt=""
            draggable={false}
            onLoad={() => setLoaded(src ?? null)}
            onError={() => setFailed(src ?? null)}
          />
        ) : null}
      </span>
      {problem ? <Dot ring size="sm" className="ds-avatar__problem" /> : null}
    </span>
  );
  const shown = asButton ? (
    <button type="button" className="ds-avatar-button" aria-label={label} onClick={onClick}>
      {avatar}
    </button>
  ) : (
    avatar
  );
  return problem ? (
    <Tooltip content={problem} describes>
      {shown}
    </Tooltip>
  ) : (
    shown
  );
});

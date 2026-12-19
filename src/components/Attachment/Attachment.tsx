import { createContext, forwardRef, useContext, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode, RefObject } from 'react';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import type { IconName } from '../Icon/icons';
import { IconButton } from '../IconButton/IconButton';
import { Spinner } from '../Spinner/Spinner';
import { cx, mergeRefs } from '../_internal/refs';
import { splitFileName } from '../_internal/truncation';

export type AttachmentStatus = 'ready' | 'uploading' | 'error';

interface AttachmentListState {
  /** Moves focus off an attachment that is about to be removed: to the next attachment, else the fallback. */
  beforeRemove: (item: HTMLElement) => void;
  /** Called by an image attachment when it is opened and has no `onOpen` of its own. */
  open?: (name: string, item: HTMLElement) => void;
}
const AttachmentListContext = createContext<AttachmentListState | null>(null);

export interface AttachmentListProps extends HTMLAttributes<HTMLUListElement> {
  /** Names the list (for example "Attachments"). */
  label: string;
  /** `row` (default): chips and thumbnails that wrap, `space.8` apart. `grid`: the image grid of a message, up to the message width. */
  layout?: 'row' | 'grid';
  /** Where focus goes when the last attachment is removed, for example `() => composerRef.current`. */
  fallbackFocus?: () => HTMLElement | null | undefined;
  /**
   * Makes every `ImageAttachment` in the list openable (its thumbnail becomes a button), unless the item sets its own `onOpen`.
   * Called with the file name and the item's position in the list.
   */
  onOpenAttachment?: (name: string, index: number) => void;
  /** `FileAttachment`, `ImageAttachment` and `ReplyChip` items. */
  children?: ReactNode;
}

/** The container of the attachments of a composer or a message. After a removal, focus moves to the next attachment, else to `fallbackFocus`. */
export const AttachmentList = forwardRef<HTMLUListElement, AttachmentListProps>(function AttachmentList(
  { label, layout = 'row', fallbackFocus, onOpenAttachment, className, children, ...rest },
  ref,
) {
  const beforeRemove = (item: HTMLElement) => {
    let sibling = item.nextElementSibling;
    while (sibling) {
      const target = sibling.querySelector<HTMLElement>('[data-attachment-focus]');
      if (target) {
        target.focus();
        return;
      }
      sibling = sibling.nextElementSibling;
    }
    fallbackFocus?.()?.focus();
  };
  const open = onOpenAttachment
    ? (name: string, item: HTMLElement) => onOpenAttachment(name, Array.prototype.indexOf.call(item.parentElement?.children ?? [], item))
    : undefined;
  return (
    <AttachmentListContext.Provider value={{ beforeRemove, open }}>
      <ul {...rest} ref={ref} aria-label={label} className={cx('ds-attachment-list', layout === 'grid' && 'ds-attachment-list--grid', className)}>
        {children}
      </ul>
    </AttachmentListContext.Provider>
  );
});

function FileName({ name, size }: { name: string; size?: string }) {
  const { start: head, end: tail } = splitFileName(name);
  return (
    <span className="ds-attachment__name">
      <span className="ds-visually-hidden">{name}</span>
      {head ? (
        <span className="ds-attachment__head" aria-hidden="true">
          {head}
        </span>
      ) : null}
      <span className="ds-attachment__tail" aria-hidden="true">
        {tail}
      </span>
      {size ? <span className="ds-attachment__size">{size}</span> : null}
    </span>
  );
}

function useItem(onRemove: (() => void) | undefined) {
  const list = useContext(AttachmentListContext);
  const liRef = useRef<HTMLLIElement>(null);
  const remove = () => {
    if (liRef.current) list?.beforeRemove(liRef.current);
    onRemove?.();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || !onRemove) return;
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      remove();
    }
  };
  return { liRef, remove, onKeyDown, list };
}

interface AttachmentCommon {
  /** The file name. Never a path. It is truncated in the middle and named in full for assistive technology. */
  name: string;
  /** `ready` (default), `uploading` (a spinner in place of the icon) or `error` (a danger chip). */
  status?: AttachmentStatus;
  /** Accessible name of the remove button (for example "Remove report.pdf"). Needed with `onRemove`. */
  removeLabel?: string;
  /** Makes it removable: the remove button, and Backspace or Delete while it is focused, call it. */
  onRemove?: () => void;
  /** Accessible name of the spinner while `uploading` (for example "Uploading report.pdf"). */
  uploadingLabel?: string;
  /** The whole error text for `error` (for example "Could not attach report.pdf"). */
  errorLabel?: string;
}

function ErrorItem({ liRef, errorLabel, removeLabel, remove, className, ...rest }: {
  liRef: RefObject<HTMLLIElement>;
  errorLabel?: string;
  removeLabel?: string;
  remove: () => void;
  className?: string;
} & Omit<HTMLAttributes<HTMLLIElement>, 'className'>) {
  return (
    <li {...rest} ref={liRef} className={cx('ds-attachment-item', className)}>
      <span className="ds-attachment ds-attachment--error">
        <span role="alert" className="ds-attachment__error">
          <Chip tone="danger" icon="alert">
            {errorLabel}
          </Chip>
        </span>
        <IconButton label={removeLabel ?? ''} size="xs" data-attachment-focus="" onClick={remove}>
          <Icon name="close" size={12} />
        </IconButton>
      </span>
    </li>
  );
}

export interface FileAttachmentProps extends AttachmentCommon, Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  /** Icon before the name. Default `attach`. */
  icon?: IconName;
  /** The file size as text ("2.4 MB"), after the name in secondary type. The app formats it. */
  size?: string;
  /** Message form: the whole chip is a button that opens the file with the system. */
  onOpen?: () => void;
  /** Accessible name of the open button. Default is the file name. */
  openLabel?: string;
}

/** An attached file as a chip. Removable in the composer, openable in a message. Put it in an `AttachmentList`. */
export const FileAttachment = forwardRef<HTMLLIElement, FileAttachmentProps>(function FileAttachment(
  { name, status = 'ready', removeLabel, onRemove, uploadingLabel, errorLabel, icon = 'attach', size, onOpen, openLabel, className, ...rest },
  ref,
) {
  const { liRef, remove, onKeyDown } = useItem(onRemove);
  if (status === 'error') {
    return <ErrorItem {...rest} liRef={liRef} errorLabel={errorLabel} removeLabel={removeLabel} remove={remove} className={className} />;
  }
  const uploading = status === 'uploading';
  const lead = uploading ? <Spinner size={12} delay={0} label={uploadingLabel} /> : <Icon name={icon} size={12} />;
  const merged = mergeRefs(ref, liRef);
  if (onOpen && !onRemove) {
    return (
      <li {...rest} ref={merged} className={cx('ds-attachment-item', className)}>
        <button
          type="button"
          aria-label={openLabel}
          aria-busy={uploading || undefined}
          data-attachment-focus=""
          onClick={onOpen}
          className="ds-chip ds-chip--file ds-attachment ds-attachment--open"
        >
          {lead}
          <FileName name={name} size={size} />
        </button>
      </li>
    );
  }
  const removable = Boolean(onRemove);
  return (
    <li {...rest} ref={merged} className={cx('ds-attachment-item', className)}>
      <span
        role="group"
        aria-label={name}
        aria-busy={uploading || undefined}
        tabIndex={removable ? 0 : undefined}
        data-attachment-focus={removable ? '' : undefined}
        onKeyDown={onKeyDown}
        className={cx('ds-chip', 'ds-chip--file', 'ds-attachment', removable && 'ds-chip--removable')}
      >
        {lead}
        <FileName name={name} size={size} />
        {removable ? (
          <IconButton label={removeLabel ?? name} size="xs" tabIndex={-1} className="ds-chip__remove" onClick={remove}>
            <Icon name="close" size={12} />
          </IconButton>
        ) : null}
      </span>
    </li>
  );
});

export interface ImageAttachmentProps extends AttachmentCommon, Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  /** The image source. */
  src: string;
  /** `composer` (default): a 48 px thumbnail with a remove button on its corner. `message`: a tile of the image grid, openable. */
  placement?: 'composer' | 'message';
  /** Opens the image (in the lightbox). The thumbnail, in either placement, becomes a button; the remove button stays separate and never opens it. */
  onOpen?: () => void;
  /** Accessible name of the open button (for example "Open report.png"). Default is the file name. */
  openLabel?: string;
}

/**
 * An image attachment: a thumbnail with a corner remove button in the composer, a grid tile in a message. The `img` alt is the file name.
 * A thumbnail that is dropped in pops once (base, pop; a one-frame fade under reduced motion).
 */
export const ImageAttachment = forwardRef<HTMLLIElement, ImageAttachmentProps>(function ImageAttachment(
  { name, src, status = 'ready', placement = 'composer', removeLabel, onRemove, uploadingLabel, errorLabel, onOpen, openLabel, className, ...rest },
  ref,
) {
  const { liRef, remove, list } = useItem(onRemove);
  if (status === 'error') {
    return <ErrorItem {...rest} liRef={liRef} errorLabel={errorLabel} removeLabel={removeLabel} remove={remove} className={className} />;
  }
  const uploading = status === 'uploading';
  const merged = mergeRefs(ref, liRef);
  const open = onOpen ?? (list?.open ? () => liRef.current && list.open?.(name, liRef.current) : undefined);
  const image = <img className="ds-image-attachment__img" src={src} alt={name} />;
  if (placement === 'message') {
    return (
      <li {...rest} ref={merged} className={cx('ds-attachment-item', 'ds-image-attachment', 'ds-image-attachment--message', className)}>
        {open ? (
          <button type="button" aria-label={openLabel} data-attachment-focus="" onClick={open} className="ds-image-attachment__open">
            {image}
          </button>
        ) : (
          image
        )}
      </li>
    );
  }
  return (
    <li {...rest} ref={merged} aria-busy={uploading || undefined} className={cx('ds-attachment-item', 'ds-image-attachment', 'ds-pop', className)}>
      {open ? (
        <button type="button" aria-label={openLabel} onClick={open} className="ds-image-attachment__open">
          {image}
        </button>
      ) : (
        image
      )}
      {uploading ? (
        <span className="ds-image-attachment__busy">
          <Spinner size={12} delay={0} label={uploadingLabel} />
        </span>
      ) : null}
      {onRemove ? (
        <IconButton
          label={removeLabel ?? name}
          size="xs"
          variant="overlay"
          data-attachment-focus=""
          className="ds-image-attachment__remove"
          onClick={remove}
        >
          <Icon name="close" size={12} />
        </IconButton>
      ) : null}
    </li>
  );
});

export interface ReplyChipProps extends Omit<HTMLAttributes<HTMLLIElement>, 'children'> {
  /** The quoted text. Truncated with an ellipsis at the end. */
  text: string;
  /** Names the chip for assistive technology (for example "Replying to"). */
  label: string;
  /** Accessible name of the remove button (for example "Remove reply"). */
  removeLabel?: string;
  /** Makes it removable: the remove button, and Backspace or Delete while it is focused, call it. */
  onRemove?: () => void;
  /** Icon before the text. Default `reply`. */
  icon?: IconName;
}

/** The message being replied to, as a chip above the composer. */
export const ReplyChip = forwardRef<HTMLLIElement, ReplyChipProps>(function ReplyChip(
  { text, label, removeLabel, onRemove, icon = 'reply', className, ...rest },
  ref,
) {
  const { liRef, remove, onKeyDown } = useItem(onRemove);
  const removable = Boolean(onRemove);
  return (
    <li {...rest} ref={mergeRefs(ref, liRef)} className={cx('ds-attachment-item', className)}>
      <span
        role="group"
        aria-label={label}
        tabIndex={removable ? 0 : undefined}
        data-attachment-focus={removable ? '' : undefined}
        onKeyDown={onKeyDown}
        className={cx('ds-chip', 'ds-chip--file', 'ds-attachment', 'ds-reply-chip', removable && 'ds-chip--removable')}
      >
        <Icon name={icon} size={12} />
        <span className="ds-reply-chip__text">{text}</span>
        {removable ? (
          <IconButton label={removeLabel ?? label} size="xs" tabIndex={-1} className="ds-chip__remove" onClick={remove}>
            <Icon name="close" size={12} />
          </IconButton>
        ) : null}
      </span>
    </li>
  );
});

import { createContext, forwardRef, useContext, useId, useRef, useState } from 'react';
import type { ClipboardEvent, DragEvent, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Textarea } from '../Textarea/Textarea';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';

/* -------------------------------------------------------------- Drop zone */

interface DropState {
  /** Files are over a chat that can take them. */
  over: boolean;
  /** The chat cannot take files right now. */
  blocked: boolean;
}
const DropContext = createContext<DropState>({ over: false, blocked: false });

export interface ComposerDropZoneProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onDrop'> {
  /** False while the chat hands over: the cursor shows "not allowed" and a drop is ignored. */
  canWrite?: boolean;
  /** Called with the dropped files on a writable chat. */
  onDropFiles?: (files: File[]) => void;
}

const hasFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');

/**
 * Wrap the whole thread and the composer: the thread is the drop target, not only the shell. Only a drag of files counts.
 * The composer inside takes the focus look while files are over a chat that can take them, and leaves it when the pointer leaves the zone
 * (moving over its children does not flicker the look).
 */
export const ComposerDropZone = forwardRef<HTMLDivElement, ComposerDropZoneProps>(function ComposerDropZone(
  { canWrite = true, onDropFiles, className, children, ...rest },
  ref,
) {
  const [over, setOver] = useState(false);
  const accept = (event: DragEvent<HTMLDivElement>) => {
    if (!hasFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = canWrite ? 'copy' : 'none';
    if (canWrite) setOver(true);
  };
  return (
    <DropContext.Provider value={{ over: over && canWrite, blocked: !canWrite }}>
      <div
        {...rest}
        ref={ref}
        className={cx('ds-composer-dropzone', className)}
        onDragEnter={accept}
        onDragOver={accept}
        onDragLeave={(event) => {
          const next = event.relatedTarget;
          if (next instanceof Node && event.currentTarget.contains(next)) return;
          setOver(false);
        }}
        onDrop={(event) => {
          if (!hasFiles(event)) return;
          event.preventDefault();
          setOver(false);
          if (canWrite) onDropFiles?.(Array.from(event.dataTransfer.files));
        }}
      >
        {children}
      </div>
    </DropContext.Provider>
  );
});

/* ------------------------------------------------------------------ Chips */

export interface ComposerChipData {
  id: string;
  /** `resume` and `reply` show a label before the text; `quote` holds a quoted message or passage and jumps to its source. */
  kind: 'resume' | 'quote' | 'reply';
  /**
   * The visible label before the text ("Resuming:", "Replying to:"). On a quote it draws the block form: the label
   * ("Reply to Sam") on its own line, then up to two lines of the text.
   */
  label?: string;
  /** The title or first line (one line, ellipsis). */
  text: string;
  /** Accessible name of the remove button ("Stop resuming this chapter"). */
  removeLabel: string;
  onRemove: () => void;
  /** Quote only: jumps to the quoted message. Not set: the quote is plain text, not a button. */
  onOpen?: () => void;
  /** Quote only: accessible name of the jump button ("Go to the quoted message: {text}"). */
  openLabel?: string;
}

/* --------------------------------------------------------------- Composer */

export interface ComposerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'children'> {
  /** The chat's name, for the text area's accessible name. */
  textareaLabel: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  /** Enter sends. Called with the text. */
  onSend: (text: string) => void;
  /** True while the chat hands over: the shell takes the page colour and every control is disabled. */
  disabled?: boolean;
  /** True while a requirement is unmet (a prerequisite banner). Send stays disabled. */
  sendBlocked?: boolean;
  /** A notice above the shell, in the composer's column: same width and edges as the shell, 8 px above it (for example a handoff banner). */
  notice?: ReactNode;
  /** Chips above the attachments: resume, quote, reply. Escape in the text area removes the quote or the reply chip. */
  chips?: ComposerChipData[];
  /** The attachments row (an `AttachmentList`). */
  attachments?: ReactNode;
  /** True when at least one attachment is present, so Send can be ready without text. */
  hasAttachments?: boolean;
  /** Attach button: accessible name and tooltip. */
  attachLabel: string;
  attachTooltip?: string;
  onAttach?: () => void;
  /** Called with image files pasted into the text area. Plain text pastes as usual. */
  onPasteFiles?: (files: File[]) => void;
  sendLabel: string;
  /** Hint under the shell ("Enter to send, Shift+Enter for a new line"). Plain muted text. Omit once the person has sent three messages. */
  hint?: string;
  /** Replaces the hint while the text starts with "!". */
  commandHint?: string;
  /** Note under the shell while a video is attached. */
  videoNote?: string;
  /** The error line. Says what failed and what to do. */
  error?: string;
  /** Rows above the footer: the auto mode confirm bar, drawn under the shell. Also used for the "Stop and replace" bar (above). */
  confirm?: ReactNode;
  /** The handoff chip, chief of staff chat only. */
  handoffChip?: ReactNode;
  /** The quiet selects (model, effort, permission mode). */
  selects?: ReactNode;
  /** A note such as "Applies from your next message". */
  note?: ReactNode;
  /** Read politely to screen readers when it changes ("Quoting Sam", "Quote replaced", "Quote removed"). Not drawn. */
  announcement?: string;
}

/** The message box: chips, attachments, the text area, Attach and Send, then the footer. Enter sends, Shift+Enter adds a line. */
export const Composer = forwardRef<HTMLTextAreaElement, ComposerProps>(function Composer(
  {
    textareaLabel,
    placeholder,
    value,
    onChange,
    onSend,
    disabled = false,
    sendBlocked = false,
    notice,
    chips = [],
    attachments,
    hasAttachments = false,
    attachLabel,
    attachTooltip,
    onAttach,
    onPasteFiles,
    sendLabel,
    hint,
    commandHint,
    videoNote,
    error,
    confirm,
    handoffChip,
    selects,
    note,
    announcement,
    className,
    ...rest
  },
  ref,
) {
  const drop = useContext(DropContext);
  const hintId = useId();
  const [hintNode, setHintNode] = useState<HTMLElement | null>(null);
  const inner = useRef<HTMLTextAreaElement | null>(null);
  const commandMode = value.startsWith('!');
  const hintText = commandMode && commandHint ? commandHint : hint;
  const hintCut = useIsTruncated(hintNode, hintText);
  const canSend = !disabled && !sendBlocked && (value.trim() !== '' || hasAttachments);

  const send = () => {
    if (canSend) onSend(value);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
      return;
    }
    if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
      // Esc clears the reply context (a quote or the reply chip), the newest first; a resume chip stays.
      const context = [...chips].reverse().find((chip) => chip.kind !== 'resume');
      if (context) {
        event.preventDefault();
        context.onRemove();
      }
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData?.files ?? []).filter((file) => file.type.startsWith('image/'));
    if (files.length === 0) return;
    event.preventDefault();
    onPasteFiles?.(files);
  };

  const attach = (
    <IconButton size="md" label={attachLabel} disabled={disabled} onClick={onAttach}>
      <Icon name="attach" size={20} />
    </IconButton>
  );

  return (
    <div {...rest} className={cx('ds-composer-wrap', className)}>
      {notice ? <div className="ds-composer__notice">{notice}</div> : null}
      <div className={cx('ds-composer', disabled && 'is-disabled', drop.over && 'is-dragover')}>
        {chips.length > 0 ? (
          <ul className="ds-composer__chips">
            {chips.map((chip) => {
              const block = chip.kind === 'quote' && Boolean(chip.label);
              const remove = () => {
                chip.onRemove();
                // The button goes with its chip: focus returns to the text area.
                if (chip.kind !== 'resume') inner.current?.focus();
              };
              const text =
                chip.kind === 'quote' && chip.onOpen ? (
                  <button type="button" className="ds-composer__chip-text ds-composer__chip-button" aria-label={chip.openLabel} onClick={chip.onOpen}>
                    {chip.text}
                  </button>
                ) : (
                  <span className="ds-composer__chip-text">
                    {chip.kind !== 'quote' && chip.label ? <span className="ds-composer__chip-label">{chip.label} </span> : null}
                    {chip.text}
                  </span>
                );
              return (
                <li key={chip.id} className={cx('ds-composer__chip', `ds-composer__chip--${chip.kind}`, block && 'ds-composer__chip--block')}>
                  {block ? (
                    <div className="ds-composer__quote">
                      <span className="ds-composer__chip-label">{chip.label}</span>
                      {text}
                    </div>
                  ) : (
                    text
                  )}
                  <IconButton size={block ? 'sm' : 'xs'} label={chip.removeLabel} onClick={remove}>
                    <Icon name="close" size={block ? 16 : 12} />
                  </IconButton>
                </li>
              );
            })}
          </ul>
        ) : null}
        {attachments ? <div className="ds-composer__attachments">{attachments}</div> : null}
        <div className="ds-composer__row">
          {attachTooltip && !disabled ? <Tooltip content={attachTooltip}>{attach}</Tooltip> : attach}
          <Textarea
            ref={mergeRefs(ref, inner)}
            variant="composer"
            rows={1}
            className="ds-composer__input"
            aria-label={textareaLabel}
            aria-describedby={hintText ? hintId : undefined}
            placeholder={placeholder}
            value={value}
            disabled={disabled}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
          <IconButton size="md" variant="primary" label={sendLabel} disabled={!canSend} onClick={send}>
            <Icon name="send" size={20} />
          </IconButton>
        </div>
      </div>
      {videoNote ? <p className="ds-composer__note-line">{videoNote}</p> : null}
      {error ? (
        <p role="alert" className="ds-composer__error">
          <Icon name="alert" size={12} />
          <span>{error}</span>
        </p>
      ) : null}
      {confirm}
      {announcement !== undefined ? (
        <span role="status" className="ds-visually-hidden">
          {announcement}
        </span>
      ) : null}
      <div className="ds-composer__foot">
        {hintText ? (
          <p id={hintId} ref={setHintNode} className={cx('ds-composer__hint', hintCut && 'is-hidden')}>
            {hintText}
          </p>
        ) : (
          <span className="ds-composer__hint" />
        )}
        <div className="ds-composer__foot-end">
          {handoffChip}
          {selects ? <div className="ds-composer__selects">{selects}</div> : null}
          {note ? <span className="ds-composer__note">{note}</span> : null}
        </div>
      </div>
    </div>
  );
});

export interface ComposerHandoffChipProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
}

/** "1 handoff waiting": a neutral capsule in the footer, chief of staff chat only. */
export const ComposerHandoffChip = forwardRef<HTMLSpanElement, ComposerHandoffChipProps>(function ComposerHandoffChip({ className, children, ...rest }, ref) {
  return (
    <span {...rest} ref={ref} className={cx('ds-composer__handoff-chip', className)}>
      {children}
    </span>
  );
});

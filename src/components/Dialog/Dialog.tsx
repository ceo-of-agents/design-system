import { forwardRef, useId, useRef } from 'react';
import type { HTMLAttributes, KeyboardEvent, MouseEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';

export type DialogSize = 'sm' | 'lg';
export type DialogActionsLayout = 'row' | 'stack';

export interface DialogProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'role' | 'children'> {
  /** Shows the dialog. It stays mounted for the exit animation after this turns false. */
  open: boolean;
  /** Called when the person asks to close: Escape, the close button, or (if allowed) a click on the scrim. Escape is the same as the cancel button. */
  onClose: () => void;
  /** The title. It names the thing ("Close the chat with Ivo?") and labels the dialog. */
  title: ReactNode;
  /** The body. It describes the dialog and scrolls when long; the head and actions stay. */
  children?: ReactNode;
  /** The action buttons. Exactly one primary; the rest are quiet or ghost (a red solid fill only for a destructive confirm). */
  actions?: ReactNode;
  /** `row` (default): end-aligned buttons. `stack`: full-width block buttons, for a choice. */
  actionsLayout?: DialogActionsLayout;
  /** Width: `sm` 440 (default) or `lg` 640. */
  size?: DialogSize;
  /** `alertdialog` for confirmations. Default `dialog`. */
  role?: 'dialog' | 'alertdialog';
  /** When set, the head shows a close button with this accessible name. Use it for read-only content. */
  closeLabel?: string;
  /** Whether a click on the scrim closes it. Default true; set it false for destructive dialogs. */
  dismissOnScrim?: boolean;
  /**
   * The element focus moves to when it opens. Default: an element with `data-autofocus`, else the first field of a
   * form, else the close button, else the first control.
   */
  initialFocus?: RefObject<HTMLElement | null>;
  /** Where focus goes on close if the control that opened the dialog is gone (a closed tab): the next logical control. */
  fallbackFocus?: RefObject<HTMLElement | null>;
  /** Read on close: when it holds an element that is in the page, focus goes there and not back to the opener. */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Error text for the danger banner above the actions. The dialog stays open. */
  error?: ReactNode;
  /** Label of the banner's one fix ("Try again"). */
  errorActionLabel?: string;
  /** Called when the banner's fix is pressed. */
  onErrorAction?: () => void;
  /** Draws the open dialog in place: no portal, no focus trap, no inert background. For documentation grids. */
  inline?: boolean;
}

/**
 * A modal dialog: a scrim, a surface with head, body and actions. The rest of the page is `inert`, Tab is trapped,
 * focus moves in and returns on close. It renders in a portal on `document.body`.
 */
export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(props, ref) {
  const { mounted, leaving } = usePresence(props.open);
  if (!mounted) return null;
  return <DialogSurface {...props} ref={ref} leaving={leaving} />;
});

const DialogSurface = forwardRef<HTMLDivElement, DialogProps & { leaving: boolean }>(function DialogSurface(
  {
    open: _open,
    onClose,
    title,
    children,
    actions,
    actionsLayout = 'row',
    size = 'sm',
    role = 'dialog',
    closeLabel,
    dismissOnScrim = true,
    initialFocus,
    fallbackFocus,
    returnFocus,
    error,
    errorActionLabel,
    onErrorAction,
    inline = false,
    leaving,
    className,
    onKeyDown,
    ...rest
  },
  ref,
) {
  void _open;
  const titleId = useId();
  const bodyId = useId();
  const scrimRef = useRef<HTMLDivElement | null>(null);
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const pressedScrim = useRef(false);

  useInertBackground(scrimRef, !inline && !leaving);
  useFocusTrap(surfaceRef, {
    active: !inline && !leaving,
    fallbackFocus,
    returnFocus,
    initialFocus: () => {
      const surface = surfaceRef.current;
      if (!surface) return null;
      return (
        initialFocus?.current ??
        surface.querySelector<HTMLElement>('[data-autofocus]') ??
        surface.querySelector<HTMLElement>('.ds-dialog__body input:not([type="hidden"]):not([disabled]), .ds-dialog__body textarea:not([disabled]), .ds-dialog__body select:not([disabled])') ??
        closeRef.current
      );
    },
  });

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || inline || event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    onClose();
  };

  const tree = (
    <div
      ref={scrimRef}
      className={cx('ds-scrim', inline && 'ds-scrim--inline', leaving && 'is-leaving')}
      onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
        pressedScrim.current = event.target === event.currentTarget;
        // A press on the scrim must not drop focus to the page: Escape and Tab keep working inside the dialog.
        if (pressedScrim.current) event.preventDefault();
      }}
      onClick={(event: MouseEvent<HTMLDivElement>) => {
        if (event.target === event.currentTarget && pressedScrim.current && dismissOnScrim && !inline) onClose();
        pressedScrim.current = false;
      }}
      onKeyDown={handleKeyDown}
      {...(leaving ? { inert: '' } : {})}
    >
      <div
        {...rest}
        ref={mergeRefs(ref, surfaceRef)}
        role={role}
        aria-modal={inline ? undefined : true}
        aria-labelledby={titleId}
        aria-describedby={children ? bodyId : undefined}
        tabIndex={-1}
        className={cx('ds-dialog', `ds-dialog--${size}`, className)}
      >
        <div className="ds-dialog__head">
          <h2 className="ds-dialog__title" id={titleId}>
            {title}
          </h2>
          {closeLabel ? (
            <IconButton ref={closeRef} size="sm" label={closeLabel} className="ds-dialog__close" onClick={onClose}>
              <Icon name="close" size={16} />
            </IconButton>
          ) : null}
        </div>
        {children ? (
          <div className="ds-dialog__body" id={bodyId}>
            {children}
          </div>
        ) : null}
        {error ? (
          <Banner tone="danger" role="alert" className="ds-dialog__error" actionLabel={errorActionLabel} onAction={onErrorAction}>
            {error}
          </Banner>
        ) : null}
        {actions ? <div className={cx('ds-dialog__actions', actionsLayout === 'row' && 'ds-dialog__actions--row')}>{actions}</div> : null}
      </div>
    </div>
  );
  return inline ? tree : createPortal(tree, document.body);
});

export type ConfirmVariant = 'choice' | 'destructive' | 'command';

export interface ConfirmDialogProps extends Omit<DialogProps, 'open' | 'onClose' | 'actions' | 'actionsLayout' | 'role' | 'size' | 'closeLabel' | 'initialFocus'> {
  /** Shows the dialog. */
  open: boolean;
  /**
   * `choice`: stacked block buttons (confirm primary, an alternative quiet, cancel ghost). `destructive`: row actions
   * with a red solid confirm; focus starts on Cancel. `command`: the command in code style, "Run" primary and cancel ghost.
   */
  variant: ConfirmVariant;
  /** The confirm button. It names the act and repeats the verb of the title ("Stop and close"), never "OK" or "Yes". */
  confirmLabel: string;
  /** The cancel button ("Cancel", "Keep waiting"). Escape does the same. */
  cancelLabel: string;
  /** Called on confirm. */
  onConfirm: () => void;
  /** Called on cancel and on Escape. */
  onCancel: () => void;
  /** `choice` only: the second way forward, a quiet button ("Close without handover"). */
  alternativeLabel?: string;
  /** `choice` only: called when the alternative is chosen. */
  onAlternative?: () => void;
  /** `command` only: the command text, drawn in code style on the soft background. */
  command?: string;
  /** The confirm button shows loading while the act runs. Cancel stays enabled unless `cancelDisabled`. */
  busy?: boolean;
  /** Disables Cancel (and Escape) when the act cannot be stopped. */
  cancelDisabled?: boolean;
}

/** A confirmation: `role="alertdialog"`, focus starts on the safe button, and a scrim click closes it only when the act is not destructive. */
export const ConfirmDialog = forwardRef<HTMLDivElement, ConfirmDialogProps>(function ConfirmDialog(
  { variant, confirmLabel, cancelLabel, onConfirm, onCancel, alternativeLabel, onAlternative, command, busy = false, cancelDisabled = false, children, dismissOnScrim, ...rest },
  ref,
) {
  const stacked = variant === 'choice';
  const destructive = variant === 'destructive';
  const cancel = (
    <Button key="cancel" variant="ghost" block={stacked} disabled={cancelDisabled} onClick={onCancel} data-autofocus={destructive ? '' : undefined}>
      {cancelLabel}
    </Button>
  );
  const confirm = (
    <Button
      key="confirm"
      variant={destructive ? 'danger' : 'primary'}
      block={stacked}
      loading={busy}
      onClick={onConfirm}
      data-autofocus={destructive ? undefined : ''}
    >
      {confirmLabel}
    </Button>
  );
  const actions = stacked
    ? [
        confirm,
        alternativeLabel ? (
          <Button key="alternative" variant="quiet" block onClick={onAlternative}>
            {alternativeLabel}
          </Button>
        ) : null,
        cancel,
      ]
    : [cancel, confirm];

  return (
    <Dialog
      {...rest}
      ref={ref}
      role="alertdialog"
      size="sm"
      onClose={cancelDisabled ? () => undefined : onCancel}
      dismissOnScrim={dismissOnScrim ?? !destructive}
      actionsLayout={stacked ? 'stack' : 'row'}
      actions={actions}
    >
      {children}
      {command ? <pre className="ds-dialog__command">{command}</pre> : null}
    </Dialog>
  );
});

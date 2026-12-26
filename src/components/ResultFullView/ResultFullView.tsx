import { forwardRef, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react';
import type { AnimationEvent, HTMLAttributes, KeyboardEvent, ReactNode, Ref, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { EmptyState } from '../EmptyState/EmptyState';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { PageLine } from '../PageLine/PageLine';
import type { ResultPreviewMessage } from '../ResultPreview/ResultPreview';
import { StatusMark } from '../StatusMark/StatusMark';
import { Tooltip } from '../Tooltip/Tooltip';
import { useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { durationMs, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { TruncationTooltip } from '../_internal/truncation';

interface ResultFullViewBaseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'title' | 'role'> {
  /** Shows the view. It stays mounted for the exit fade after this turns false. */
  open: boolean;
  /** Called on Escape and on the close button. */
  onClose: () => void;
  /** Called once the view has faded in: a native page is shown only then. Never after it closed or unmounted. */
  onOpened?: () => void;
  /** The result's title, one line. It names the dialog. */
  title: string;
  /** "Document, by Sam, last changed at 10:42". It is never cut: the title is. */
  meta?: ReactNode;
  /** An agent is working on it: the teal mark before `meta`. */
  working?: boolean;
  /**
   * The buttons before Close, usually `IconButton size="sm"`: for a document open in the default app and show in
   * folder; a page has no open button. Give each a `Tooltip placement="bottom"`: nothing the app draws can sit on a
   * native page.
   */
  actions?: ReactNode;
  /** Accessible name and tooltip of the close button. */
  closeLabel: string;
  /** The key shown in the close tooltip ("Esc"). */
  closeShortcut?: string;
  /** Keep the start of the header clear of the macOS window buttons in a frameless window (default false). */
  windowButtonsInset?: boolean;
  /** A `Banner` under the header, such as "This file is no longer here". The content stays. */
  banner?: ReactNode;
  /** `ready` (default) shows the content; `message` shows `message` in its place, and `bodyRef` is then empty. */
  status?: 'ready' | 'message';
  message?: ResultPreviewMessage;
  /** `document`: the scrolling body. `page`: the element a native page is placed over. */
  bodyRef?: Ref<HTMLDivElement>;
  /** Where focus goes on close, instead of the element that had it when the view opened. */
  returnFocus?: RefObject<HTMLElement | null>;
  /** Where focus goes on close if the element that had it is gone. */
  fallbackFocus?: RefObject<HTMLElement | null>;
  children?: ReactNode;
}

export type ResultFullViewProps = ResultFullViewBaseProps &
  (
    | {
        /** A scrolling column of `size.measure`. */
        kind: 'document';
        isolated?: never;
        newVersion?: never;
        updateLabel?: never;
        onUpdate?: never;
      }
    | {
        /** The content takes all the space under the page line. */
        kind: 'page';
        /** The sentence about the isolated page, always visible. */
        isolated: string;
        /** "There is a new version". The line has its height from the start, so the page does not move. */
        newVersion?: string;
        updateLabel?: string;
        onUpdate?: () => void;
      }
  );

/**
 * A result over the whole window, below dialogs: a header that moves the window, then a document to read or a page. What is
 * behind is inert, focus is trapped, Escape closes it, and focus goes back where it was.
 */
export const ResultFullView = forwardRef<HTMLDivElement, ResultFullViewProps>(function ResultFullView(props, ref) {
  const reduced = usePrefersReducedMotion();
  const { mounted, leaving } = usePresence(props.open, durationMs(reduced ? 'frame' : 'fast'));
  if (!mounted) return null;
  return <Surface {...props} ref={ref} leaving={leaving} />;
});

const Surface = forwardRef<HTMLDivElement, ResultFullViewProps & { leaving: boolean }>(function Surface(
  {
    open: _open,
    kind,
    onClose,
    onOpened,
    title,
    meta,
    working = false,
    actions,
    closeLabel,
    closeShortcut,
    windowButtonsInset = false,
    banner,
    status = 'ready',
    message,
    bodyRef,
    returnFocus,
    fallbackFocus,
    isolated,
    newVersion,
    updateLabel,
    onUpdate,
    children,
    leaving,
    className,
    onKeyDown,
    onKeyDownCapture,
    onAnimationEnd,
    ...rest
  },
  ref,
) {
  void _open;
  const titleId = useId();
  const root = useRef<HTMLDivElement | null>(null);
  const body = useRef<HTMLDivElement | null>(null);
  const messageRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const showMessage = status === 'message' && message !== undefined;

  const setBody = useMemo(() => mergeRefs(body, bodyRef), [bodyRef]);
  // A document takes focus on its text, so that Space and the arrows scroll at once; a page on Close.
  const firstFocus = useCallback(() => (kind === 'document' ? (body.current ?? closeRef.current) : closeRef.current), [kind]);

  useInertBackground(root, !leaving);
  useFocusTrap(root, { active: !leaving, initialFocus: firstFocus, returnFocus, fallbackFocus });

  // Once per opening: at the end of the fade, or a little after it where no animation runs.
  const opened = useRef(false);
  const openedRef = useRef(onOpened);
  openedRef.current = onOpened;
  const announceOpened = useCallback(() => {
    if (opened.current) return;
    opened.current = true;
    openedRef.current?.();
  }, []);
  useEffect(() => {
    if (leaving) {
      opened.current = false;
      return undefined;
    }
    const timer = setTimeout(announceOpened, durationMs('base') + durationMs('fast'));
    return () => clearTimeout(timer);
  }, [leaving, announceOpened]);

  // What had focus may go (the content, the Update button): it must not fall out of the layer. A message takes it.
  useLayoutEffect(() => {
    if (leaving) return;
    const active = document.activeElement;
    if (active && active !== document.body) return;
    (messageRef.current?.querySelector('button') ?? firstFocus())?.focus({ preventScroll: true });
  }, [status, newVersion, leaving, firstFocus]);

  const close = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) onClose();
  };

  const tree = (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      role="dialog"
      aria-modal={true}
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cx('ds-result-full-view', `ds-result-full-view--${kind}`, leaving && 'is-leaving', className)}
      onKeyDownCapture={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDownCapture?.(event);
        // A header tooltip would take the first Escape to hide itself: one press closes the view.
        const trigger = (event.target as Element).closest('.ds-result-full-view__head .ds-tooltip-anchor > *');
        if (trigger && trigger.getAttribute('aria-expanded') !== 'true') close(event);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => {
        onKeyDown?.(event);
        close(event);
      }}
      onAnimationEnd={(event: AnimationEvent<HTMLDivElement>) => {
        onAnimationEnd?.(event);
        if (event.target === event.currentTarget && !leaving) announceOpened();
      }}
      {...(leaving ? { inert: '' } : {})}
    >
      <header className={cx('ds-result-full-view__head', windowButtonsInset && 'has-window-inset')}>
        <div className="ds-result-full-view__name">
          {kind === 'document' ? (
            <h2 id={titleId} className="ds-result-full-view__title">
              <TruncationTooltip content={title} placement="bottom" watch={title}>
                <span className="ds-result-full-view__title-text">{title}</span>
              </TruncationTooltip>
            </h2>
          ) : (
            <h2 id={titleId} className="ds-result-full-view__title">
              <span className="ds-result-full-view__title-text">{title}</span>
            </h2>
          )}
          {meta ? (
            <p className="ds-result-full-view__meta">
              {working ? <StatusMark tone="working" /> : null}
              <span>{meta}</span>
            </p>
          ) : null}
        </div>
        <div className="ds-result-full-view__actions">
          {actions}
          <Tooltip content={closeLabel} shortcut={closeShortcut} placement="bottom">
            <IconButton ref={closeRef} size="sm" label={closeLabel} onClick={onClose}>
              <Icon name="close" size={16} />
            </IconButton>
          </Tooltip>
        </div>
      </header>
      <div className="ds-result-full-view__banner">{banner}</div>
      {kind === 'page' ? (
        <PageLine
          className="ds-result-full-view__page-line"
          isolated={isolated}
          newVersion={newVersion}
          updateLabel={updateLabel}
          onUpdate={() => {
            // The button goes with the old version.
            closeRef.current?.focus();
            onUpdate?.();
          }}
        />
      ) : null}
      {showMessage ? (
        <div ref={messageRef} className="ds-result-full-view__message">
          <EmptyState
            variant={message.tone === 'empty' ? 'panel' : 'error'}
            title={message.title}
            body={message.body}
            actionLabel={message.actionLabel}
            onAction={message.onAction}
          />
        </div>
      ) : kind === 'document' ? (
        <div key="document" ref={setBody} tabIndex={0} className="ds-result-full-view__scroll">
          <div className="ds-result-full-view__column">{children}</div>
        </div>
      ) : (
        <div key="page" ref={setBody} tabIndex={0} className="ds-result-full-view__page">
          {children}
        </div>
      )}
    </div>
  );
  return createPortal(tree, document.body);
});

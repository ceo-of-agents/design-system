import { forwardRef, useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Avatar } from '../Avatar/Avatar';
import type { AvatarProps } from '../Avatar/Avatar';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { ProgressBar } from '../ProgressBar/ProgressBar';
import { Tooltip } from '../Tooltip/Tooltip';
import { useFocusTrap, useInertBackground } from '../_internal/focus-trap';
import { durationMs, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import type { StreamColorName } from '../../stream-colors';
import { TagChip } from '../_internal/tag-chip';
import { useUndoSequence } from '../WaitingCard/useUndoSequence';
import type { WaitingKind, WaitingOption, WaitingSequenceAction, WaitingUrgency } from '../WaitingCard/WaitingCard';

export type FocusLinkKind = 'link' | 'pr' | 'issue' | 'file' | 'folder';

const linkIcons = { link: 'external-link', pr: 'git-pull-request', issue: 'circle-dot', file: 'file', folder: 'folder' } as const;

export interface FocusLink {
  /** "Issue #12", "PR #4". */
  label: string;
  /** Picks the icon: `pr`, `issue`, `file`, `folder`, or `link` (default, an outside page). */
  kind?: FocusLinkKind;
  url: string;
  /** Tooltip text (the URL). */
  tooltip?: string;
}

export interface FocusDecision {
  contextHeading: string;
  /** The context, as rendered content (Markdown is rendered by the host). */
  context: ReactNode;
  optionsHeading: string;
  recommendationHeading: string;
  recommendation: ReactNode;
  /** "Proposed by {who}". */
  proposedBy: string;
  /** Chip text when escalated ("Holding"). */
  escalatedLabel?: string;
  /** Said when the item has no card in the queue ("The decision card for {title} is not in the decision queue."). */
  missing?: string;
}

export interface FocusItem {
  id: string;
  kind: WaitingKind;
  title: string;
  kindLabel?: string;
  urgency?: WaitingUrgency;
  urgencyLabel?: string;
  avatar: Pick<AvatarProps, 'name' | 'kind' | 'look' | 'src' | 'initials' | 'color' | 'icon' | 'iconNode'>;
  /** A second neutral chip, after the kind chip and before the urgency, as on `WaitingCard`. */
  tagLabel?: string;
  /** The fill of the tag button, as on `WaitingCard`. */
  tagColor?: StreamColorName;
  /** With the view's `onTagClick`: the tag chip becomes a button with this accessible name. Keep the words of `tagLabel` in it. */
  tagActionLabel?: string;
  /** "Waiting since {date}, {age}" or the due text. */
  slotLabel?: string;
  /** "Part of {parent title}". */
  parentLabel?: string;
  /** Rich title (inline Markdown, links) shown instead of `title`. `title` stays the plain text for the slide's accessible name. */
  titleContent?: ReactNode;
  /** The item text; rendered content (inline Markdown, links) is drawn as given. */
  text?: ReactNode;
  /** "3 items under this one, next in this view". */
  childrenNote?: string;
  /** "Status: {status}". */
  status?: string;
  /** Shown when the item has no kind tag. */
  oldFormatHint?: string;
  links?: FocusLink[];
  options?: WaitingOption[];
  recommendedKey?: string;
  decision?: FocusDecision;
  /** Said when a decide item has no card in the queue, without a `decision` to hang it on (`decision.missing` needs the full decision). Drawn when `decision` is not set. */
  decisionMissing?: string;
  /** Accessible group name of the option rows ("Options for {title}"). */
  optionsLabel?: string;
  /** Text of the option's chip ("Recommended"). */
  recommendedLabel?: string;
}

export interface FocusViewLabels {
  /** "Waiting on you". */
  title: string;
  /** "Waiting on you, focus view". */
  dialogLabel: string;
  back: string;
  previous: string;
  next: string;
  approve: string;
  decline: string;
  done: string;
  answer: string;
  reply: string;
  undo: string;
  close: string;
  /** "Left and right arrows to move, Esc to close". */
  hint: string;
  /** "Nothing waiting on you". */
  empty: string;
  /** "{index} of {count}". */
  position: (index: number, count: number) => string;
  /** "{index} of {count}: {title}": the slide's name. */
  slideName: (index: number, count: number, title: string) => string;
  /** "{index} of {count}. {kind}, {title}, {urgency}." */
  announce: (index: number, count: number, item: FocusItem) => string;
  /** "Approving {title}…" (the strip) for each action. */
  pending: (action: WaitingSequenceAction, item: FocusItem) => string;
  /** "Approving {title}. Undo available." (the polite status). */
  pendingAnnounce: (action: WaitingSequenceAction, item: FocusItem) => string;
  /** "Sent to {cosName}" after the window. */
  sent: string;
}

export interface FocusViewProps {
  open: boolean;
  items: FocusItem[];
  /** The open item. */
  index: number;
  onIndexChange: (index: number) => void;
  labels: FocusViewLabels;
  onClose: () => void;
  /** An action started (the undo window opens). */
  onAction?: (item: FocusItem, action: WaitingSequenceAction) => void;
  /** The window ended: send it. The host removes the item. */
  onCommit?: (item: FocusItem, action: WaitingSequenceAction) => void;
  onUndo?: (item: FocusItem, action: WaitingSequenceAction) => void;
  /** Answer and Reply close the sheet and open the chat with the item as a reply chip. */
  onReply?: (item: FocusItem) => void;
  /** The Answer button alone (a decision without option rows). Falls back to `onReply` while unset. */
  onAnswer?: (item: FocusItem) => void;
  /** Draws a close button (icon, `labels.close`) at the top right of the title line; it calls `onClose`. */
  closeButton?: boolean;
  onOpenLink?: (link: FocusLink) => void;
  /** A press of an item's tag chip, for the items with a `tagActionLabel`. The view stays open: the host closes it. */
  onTagClick?: (item: FocusItem) => void;
  /** Draws the open sheet in place: no portal, no focus trap, no inert background. For documentation. */
  inline?: boolean;
  /** Where focus goes on close if the opener is gone. */
  fallbackFocus?: React.RefObject<HTMLElement | null>;
  undoWindowMs?: number;
}

function hasContent(node: ReactNode): boolean {
  if (node === null || node === undefined || typeof node === 'boolean') return false;
  if (typeof node === 'string') return node.trim() !== '';
  return true;
}

/** The "Waiting on you" focus view: a sheet with one slide per item and the item's actions in the footer. */
export const FocusView = forwardRef<HTMLDivElement, FocusViewProps>(function FocusView(
  { open, items, index, onIndexChange, labels, onClose, onAction, onCommit, onUndo, onReply, onAnswer, closeButton = false, onOpenLink, onTagClick, inline = false, fallbackFocus, undoWindowMs },
  ref,
) {
  const { mounted, leaving } = usePresence(open);
  if (!mounted) return null;
  return (
    <FocusViewSheet
      ref={ref}
      leaving={leaving}
      items={items}
      index={index}
      onIndexChange={onIndexChange}
      labels={labels}
      onClose={onClose}
      onAction={onAction}
      onCommit={onCommit}
      onUndo={onUndo}
      onReply={onReply}
      onAnswer={onAnswer}
      closeButton={closeButton}
      onOpenLink={onOpenLink}
      onTagClick={onTagClick}
      inline={inline}
      fallbackFocus={fallbackFocus}
      undoWindowMs={undoWindowMs}
    />
  );
});

interface SheetProps extends Omit<FocusViewProps, 'open'> {
  leaving: boolean;
}

const FocusViewSheet = forwardRef<HTMLDivElement, SheetProps>(function FocusViewSheet(
  { leaving, items, index, onIndexChange, labels, onClose, onAction, onCommit, onUndo, onReply, onAnswer, closeButton, onOpenLink, onTagClick, inline, fallbackFocus, undoWindowMs },
  ref,
) {
  const titleId = useId();
  const layerRef = useRef<HTMLDivElement | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const slideRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const [direction, setDirection] = useState<'next' | 'previous'>('next');
  const [announcement, setAnnouncement] = useState('');
  const count = items.length;
  const safeIndex = Math.min(Math.max(index, 0), Math.max(count - 1, 0));
  const item: FocusItem | undefined = items[safeIndex];
  const itemRef = useRef(item);
  itemRef.current = item;

  // Slide change (10.7 c): the slide that goes slides out towards the side it came from while it fades (fast, exit); the
  // next one slides in (base, appear). The outgoing copy is inert and lies over the slide area, so nothing below jumps.
  const reduced = usePrefersReducedMotion();
  const [outgoing, setOutgoing] = useState<{ item: FocusItem; direction: 'next' | 'previous' } | null>(null);
  const shown = useRef<FocusItem | undefined>(item);
  useEffect(() => {
    const before = shown.current;
    shown.current = item;
    if (!before || before.id === item?.id || reduced) return undefined;
    setOutgoing({ item: before, direction });
    const timer = setTimeout(() => setOutgoing(null), durationMs('fast'));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the open item changes
  }, [item?.id, reduced]);
  const slides = [...(outgoing ? [{ item: outgoing.item, outgoing: true as const }] : []), ...(item ? [{ item, outgoing: false as const }] : [])];

  // The item the running action belongs to: the deck moves on at once (10.7 c), so by the time the window ends or Undo is
  // pressed the open item is another one.
  const acted = useRef<FocusItem | undefined>(undefined);
  const { pending, start, undo } = useUndoSequence<WaitingSequenceAction>({
    windowMs: undoWindowMs,
    onCommit: (action) => {
      const target = acted.current ?? itemRef.current;
      if (target) onCommit?.(target, action);
    },
    onUndo: (action) => {
      const target = acted.current ?? itemRef.current;
      if (!target) return;
      setDirection('previous');
      setAnnouncement(labels.announce(safeIndex + 1, count, target));
      onUndo?.(target, action);
    },
  });

  useInertBackground(layerRef, !inline && !leaving);
  useFocusTrap(sheetRef, {
    active: !inline && !leaving,
    fallbackFocus,
    initialFocus: () => (count === 0 ? closeRef.current : slideRef.current),
  });

  // Focus lands on the slide after each move; on Close when nothing is left.
  useEffect(() => {
    if (inline) return;
    if (count === 0) closeRef.current?.focus();
    else slideRef.current?.focus({ preventScroll: true });
  }, [safeIndex, count, inline]);

  useEffect(() => {
    if (item) setAnnouncement(labels.announce(safeIndex + 1, count, item));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- announce when the open item changes
  }, [item?.id]);

  const move = (next: number) => {
    if (next < 0 || next >= count || next === safeIndex) return;
    setDirection(next > safeIndex ? 'next' : 'previous');
    onIndexChange(next);
  };

  const begin = (action: WaitingSequenceAction) => {
    if (!item) return;
    acted.current = item;
    start(action);
    setAnnouncement(labels.pendingAnnounce(action, item));
    onAction?.(item, action);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      onClose();
      return;
    }
    // Arrows move between items only from the slide itself: never while an option or a field has focus.
    if (event.target !== slideRef.current && event.target !== event.currentTarget) return;
    if (event.key === 'ArrowLeft') move(safeIndex - 1);
    else if (event.key === 'ArrowRight') move(safeIndex + 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(count - 1);
    else return;
    event.preventDefault();
  };

  const kind = item?.kind;
  const options = item?.options ?? [];
  const optionRows = kind === 'decide' && options.length >= 2;
  const stageUndo = pending?.stage === 'undo';
  const showStrip = Boolean(pending && item);

  const footerActions = item ? (
    <div className={cx('ds-focus-view__actions', pending && 'is-away')} {...(pending ? { inert: '', 'aria-hidden': true } : {})}>
      {kind === 'approve' ? (
        <>
          <Button variant="quiet" onClick={() => begin({ type: 'approve' })}>
            {labels.approve}
          </Button>
          <Button variant="quiet" onClick={() => begin({ type: 'decline' })}>
            {labels.decline}
          </Button>
        </>
      ) : null}
      {kind === 'task' ? (
        <Button variant="quiet" onClick={() => begin({ type: 'done' })}>
          {labels.done}
        </Button>
      ) : null}
      {kind === 'decide' && !optionRows ? (
        <Button variant="quiet" onClick={() => (onAnswer ?? onReply)?.(item)}>
          {labels.answer}
        </Button>
      ) : null}
      {kind !== 'group' ? (
        <Button variant={kind === 'neutral' ? 'quiet' : 'ghost'} onClick={() => onReply?.(item)}>
          {labels.reply}
        </Button>
      ) : null}
    </div>
  ) : null;

  const tree = (
    <div ref={layerRef} className={cx('ds-focus-view-layer', inline && 'ds-focus-view-layer--inline', leaving && 'is-leaving')} {...(leaving ? { inert: '' } : {})}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={mergeRefs(ref, sheetRef)}
        role="dialog"
        aria-modal={inline ? undefined : true}
        aria-label={labels.dialogLabel}
        tabIndex={-1}
        className="ds-focus-view"
        onKeyDown={handleKeyDown}
      >
        <div className="ds-focus-view__head">
          <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onClose}>
            {labels.back}
          </Button>
          <h2 id={titleId} className="ds-focus-view__title">
            {labels.title}
          </h2>
          <div className="ds-focus-view__nav">
            <IconButton size="md" label={labels.previous} disabled={safeIndex <= 0 || count === 0} onClick={() => move(safeIndex - 1)}>
              <Icon name="chevron-left" size={20} />
            </IconButton>
            {count > 0 ? (
              <span aria-hidden="true" className="ds-focus-view__count">
                {labels.position(safeIndex + 1, count)}
              </span>
            ) : null}
            <IconButton size="md" label={labels.next} disabled={safeIndex >= count - 1 || count === 0} onClick={() => move(safeIndex + 1)}>
              <Icon name="chevron-right" size={20} />
            </IconButton>
          </div>
          {closeButton ? (
            <IconButton size="md" label={labels.close} onClick={onClose} className="ds-focus-view__close">
              <Icon name="close" size={20} />
            </IconButton>
          ) : null}
        </div>

        <div className="ds-focus-view__body">
          {slides.map(({ item: slideItem, outgoing: isOut }) => {
            const item = slideItem;
            const options = item.options ?? [];
            const optionRows = item.kind === 'decide' && options.length >= 2;
            return (
            <div
              key={isOut ? `${item.id}-out` : item.id}
              ref={isOut ? undefined : slideRef}
              role="group"
              aria-roledescription="slide"
              aria-label={labels.slideName(safeIndex + 1, count, item.title)}
              tabIndex={-1}
              className={cx('ds-focus-view__slide', isOut ? `ds-focus-view__slide--out-${outgoing?.direction}` : `ds-focus-view__slide--${direction}`)}
              {...(isOut ? { inert: '', 'aria-hidden': true } : {})}
            >
              <div className={cx('ds-focus-view__meta', item.tagLabel && 'ds-focus-view__meta--tagged')}>
                <Avatar size={20} decorative kind={item.avatar.kind ?? 'cos'} name={item.avatar.name} look={item.avatar.look} src={item.avatar.src} initials={item.avatar.initials} color={item.avatar.color} icon={item.avatar.icon} iconNode={item.avatar.iconNode} />
                {item.kind !== 'neutral' && item.kindLabel ? <Chip>{item.kindLabel}</Chip> : null}
                {item.tagLabel ? <TagChip className="ds-focus-view__tag" color={item.tagColor} onClick={onTagClick && (() => onTagClick(item))} label={item.tagActionLabel}>{item.tagLabel}</TagChip> : null}
                {item.urgency === 'high' && item.urgencyLabel ? <Chip tone="warning" compact>{item.urgencyLabel}</Chip> : null}
                {item.urgency === 'low' && item.urgencyLabel ? <span className="ds-focus-view__low">{item.urgencyLabel}</span> : null}
                {item.slotLabel ? <span className="ds-focus-view__slot">{item.slotLabel}</span> : null}
              </div>
              <h3 className="ds-focus-view__item-title">{item.titleContent ?? item.title}</h3>
              {item.parentLabel ? <p className="ds-focus-view__by">{item.parentLabel}</p> : null}
              {hasContent(item.text) ? <p className="ds-focus-view__text">{item.text}</p> : null}
              {item.childrenNote ? <p className="ds-focus-view__by">{item.childrenNote}</p> : null}
              {item.status ? <p className="ds-focus-view__by">{item.status}</p> : null}
              {item.oldFormatHint ? <p className="ds-focus-view__by">{item.oldFormatHint}</p> : null}
              {item.links && item.links.length > 0 ? (
                <ul className="ds-focus-view__links">
                  {item.links.map((link) => (
                    <li key={link.url}>
                      <Tooltip content={link.tooltip ?? link.url}>
                        <button type="button" className="ds-focus-view__link" onClick={() => onOpenLink?.(link)}>
                          <Icon name={linkIcons[link.kind ?? 'link']} size={12} />
                          {link.label}
                        </button>
                      </Tooltip>
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.kind === 'decide' && item.decision ? (
                <div className="ds-focus-view__decision">
                  {hasContent(item.decision.context) ? (
                    <section className="ds-focus-view__section">
                      <h4>{item.decision.contextHeading}</h4>
                      <div className="ds-focus-view__text">{item.decision.context}</div>
                    </section>
                  ) : null}
                  <section className="ds-focus-view__section">
                    <h4>{item.decision.optionsHeading}</h4>
                    {optionRows ? (
                      <div role="group" aria-label={item.optionsLabel} className="ds-focus-view__options">
                        {options.map((option) => (
                          <Button key={option.key} variant="option" letter={option.key} block disabled={Boolean(pending)} onClick={() => begin({ type: 'option', key: option.key })}>
                            <span className="ds-focus-view__option-label">{option.label}</span>
                            {item.recommendedKey === option.key && item.recommendedLabel ? (
                              <Chip tone="outline" compact className="ds-focus-view__recommended">
                                {item.recommendedLabel}
                              </Chip>
                            ) : null}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <ul className="ds-focus-view__text">
                        {options.map((option) => (
                          <li key={option.key}>{option.label}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                  {hasContent(item.decision.recommendation) ? (
                    <section className="ds-focus-view__section">
                      <h4>{item.decision.recommendationHeading}</h4>
                      <div className="ds-focus-view__text">{item.decision.recommendation}</div>
                    </section>
                  ) : null}
                  <p className="ds-focus-view__by">
                    {item.decision.proposedBy}
                    {item.decision.escalatedLabel ? (
                      <>
                        {' '}
                        <Chip compact>{item.decision.escalatedLabel}</Chip>
                      </>
                    ) : null}
                  </p>
                </div>
              ) : null}
              {item.kind === 'decide' && item.decision?.missing ? <p className="ds-focus-view__by">{item.decision.missing}</p> : null}
              {item.kind === 'decide' && !item.decision && item.decisionMissing ? <p className="ds-focus-view__by">{item.decisionMissing}</p> : null}
            </div>
            );
          })}
          {!item ? (
            <div className="ds-focus-view__empty">
              <p className="ds-focus-view__empty-line">
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="ds-glyph ds-glyph--12 ds-focus-view__empty-check">
                  <path d="M4.5 10.5l3.5 3.5 7.5-8" pathLength="1" />
                </svg>
                <span>{labels.empty}</span>
              </p>
              <Button ref={closeRef} variant="quiet" className="ds-fade-in" onClick={onClose}>
                {labels.close}
              </Button>
            </div>
          ) : null}
        </div>

        {item ? (
          <div className="ds-focus-view__foot">
            {stageUndo ? <ProgressBar drain drainMs={undoWindowMs} value={100} label={labels.pending(pending!.action, acted.current ?? item)} aria-hidden="true" className="ds-focus-view__undo-bar" /> : null}
            <div className="ds-focus-view__foot-start">
              {showStrip ? (
                <div className="ds-focus-view__strip">
                  {pending!.stage === 'undo' ? (
                    <>
                      <span>{labels.pending(pending!.action, acted.current ?? item)}</span>
                      <Button size="sm" variant="ghost" onClick={undo}>
                        {labels.undo}
                      </Button>
                    </>
                  ) : (
                    <span>{labels.sent}</span>
                  )}
                </div>
              ) : null}
              {footerActions}
            </div>
            {!showStrip ? <p className="ds-focus-view__hint">{labels.hint}</p> : null}
          </div>
        ) : null}
        <p role="status" className="ds-visually-hidden">
          {announcement}
        </p>
      </div>
    </div>
  );
  return inline ? tree : createPortal(tree, document.body);
});

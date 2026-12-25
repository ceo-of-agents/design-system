import { Children, forwardRef, isValidElement, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { tokens } from '../../generated/tokens';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Disclosure } from '../Disclosure/Disclosure';
import { Icon } from '../Icon/Icon';
import { Spinner } from '../Spinner/Spinner';
import { Tooltip } from '../Tooltip/Tooltip';
import { MarkdownBody } from '../MarkdownBody/MarkdownBody';
import { durationMs, livePhaseValue, useLivePhase, usePrefersReducedMotion, usePresence } from '../_internal/motion';
import { cx, mergeRefs } from '../_internal/refs';
import { useIsTruncated } from '../_internal/truncation';

/* ------------------------------------------------------------ Reply quotes */

export interface ReplyQuote {
  id: string;
  /** The first line of your earlier message. Also the native `title` (the full text). */
  text: string;
  /** The accessible name ("Go to your message: {text}"). */
  label: string;
  /** The whole quoted text. Shown in the tooltip (the native `title`) instead of `text` when set. */
  fullText?: string;
  /** Scrolls to that message and flashes it. Not set: the quote is a static label, not a button. */
  onJump?: () => void;
}

export interface ReplyQuotesProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  quotes: ReplyQuote[];
  /** Up to two quotes show as buttons; more fold into one button with this text ("3 messages"). */
  foldLabel: string;
  /** Name of the fold button while closed ("Show the 3 messages this reply answers"). */
  showLabel: string;
  /** Name of the fold button while open ("Hide the 3 messages this reply answers"). */
  hideLabel: string;
}

/** Above a reply that answers earlier messages of yours: quote buttons (static labels without `onJump`) with a 1 px start edge, or one fold button. */
export const ReplyQuotes = forwardRef<HTMLDivElement, ReplyQuotesProps>(function ReplyQuotes(
  { quotes, foldLabel, showLabel, hideLabel, className, ...rest },
  ref,
) {
  const [open, setOpen] = useState(false);
  const folded = quotes.length > 2;
  const shown = folded && !open ? [] : quotes;
  return (
    <div {...rest} ref={ref} className={cx('ds-reply-quotes', className)}>
      {folded ? (
        <button type="button" className="ds-reply-quote ds-reply-quote--fold" aria-expanded={open} aria-label={open ? hideLabel : showLabel} onClick={() => setOpen(!open)}>
          <span>{foldLabel}</span>
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
        </button>
      ) : null}
      {shown.map((quote) =>
        quote.onJump ? (
          <button key={quote.id} type="button" className="ds-reply-quote" title={quote.fullText ?? quote.text} aria-label={quote.label} onClick={quote.onJump}>
            <span className="ds-reply-quote__text">{quote.text}</span>
          </button>
        ) : (
          <span key={quote.id} role="group" className="ds-reply-quote ds-reply-quote--static" title={quote.fullText ?? quote.text} aria-label={quote.label}>
            <span className="ds-reply-quote__text">{quote.text}</span>
          </span>
        ),
      )}
    </div>
  );
});

/* --------------------------------------------------------------- Streaming */

export interface StreamPace {
  /** Slowest pace, characters per second. */
  min: number;
  /** Fastest pace, characters per second. */
  max: number;
  /** About how long the buffer takes to catch up, in milliseconds. */
  drainMs: number;
}

/** Starting values from the `motion.stream.*` tokens. Engineering tunes them on real streams. */
export const defaultStreamPace: StreamPace = {
  min: parseFloat(tokens.motion.stream.min.value),
  max: parseFloat(tokens.motion.stream.max.value),
  drainMs: parseFloat(tokens.motion.stream.drain.value),
};

/**
 * One frame of the release: how many characters are shown after `dtMs` more milliseconds. The pace is the backlog over
 * the drain time, kept between `min` and `max` characters per second. Returns a fraction: floor it to slice.
 */
export function streamStep(shown: number, total: number, dtMs: number, pace: StreamPace = defaultStreamPace): number {
  const backlog = total - shown;
  if (backlog <= 0) return total;
  const perSecond = Math.min(pace.max, Math.max(pace.min, backlog / (pace.drainMs / 1000)));
  return Math.min(total, shown + (perSecond * dtMs) / 1000);
}

export interface StreamingTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** Everything received so far. It only ever grows while a reply streams. */
  text: string;
  /** False shows the whole text at once (a finished reply). */
  streaming?: boolean;
  pace?: StreamPace;
  /**
   * Streams Markdown: the app's safe renderer (https links only, no images, raw HTML as text, the same rules as `MarkdownBody`).
   * The text released so far goes through it and the result is drawn in a `MarkdownBody`. The design system ships no parser.
   * An unfinished inline marker (`*`, `**`, `_`, a backtick, `[` to `)`) is held back until it closes or the line ends, and an open code fence
   * draws as a closed code block. Without it the text streams as plain text, as before.
   */
  renderMarkdown?: (text: string) => ReactNode;
}

const keepPieces = 6;

const fenceLine = /^\s{0,3}(```|~~~)/;
const isInFence = (text: string): boolean => text.split('\n').filter((line) => fenceLine.test(line)).length % 2 === 1;

/**
 * How much of `text` can be shown while it streams as Markdown: the whole text, minus an unclosed inline run on the last line
 * (`*`, `**`, `_`, `__`, a backtick, or `[` before its `](...)` is complete), which waits for its closing marker or for the line to end.
 * Inside an open code fence everything is shown.
 */
export function releasableMarkdown(text: string): string {
  if (isInFence(text)) return text;
  const lineStart = text.lastIndexOf('\n') + 1;
  const line = text.slice(lineStart);
  let hold = line.length;
  const open = new Map<string, number>();
  const bullet = /^\s*[*_-]\s/.test(line) ? line.search(/[*_-]/) : -1;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]!;
    if (ch === '`') {
      if (open.has('`')) open.delete('`');
      else open.set('`', i);
      continue;
    }
    if (open.has('`')) continue;
    if (ch !== '*' && ch !== '_') continue;
    if (i === bullet) continue;
    let token = ch;
    while (line[i + token.length] === ch && token.length < 2) token += ch;
    const prev = line[i - 1];
    const next = line[i + token.length];
    const opens = next !== undefined && !/\s/.test(next) && (ch === '*' || !prev || !/[A-Za-z0-9]/.test(prev));
    const closes = prev !== undefined && !/\s/.test(prev) && (ch === '*' || !next || !/[A-Za-z0-9]/.test(next));
    if (open.has(token) && closes) open.delete(token);
    else if (opens) open.set(token, i);
    // A trailing marker with nothing after it yet may still open (or close) the next character: wait for it.
    else if (next === undefined && !open.has(token)) open.set(token, i);
    i += token.length - 1;
  }
  for (const index of open.values()) hold = Math.min(hold, index);
  const bracket = line.lastIndexOf('[');
  if (bracket >= 0) {
    const rest = line.slice(bracket);
    if (!rest.includes(']') || /\]\([^)]*$/.test(rest) || /^\[[^\]]*\]$/.test(rest)) hold = Math.min(hold, bracket);
  }
  return text.slice(0, lineStart + hold);
}

/** The text handed to the renderer: an open code fence is closed, so it draws as a code block while it streams. */
const closeOpenFence = (text: string): string => (isInFence(text) ? `${text}${text.endsWith('\n') ? '' : '\n'}\`\`\`` : text);

const blockTags = new Set(['P', 'LI', 'UL', 'OL', 'BLOCKQUOTE', 'PRE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH', 'DIV']);
/** The last block of rendered Markdown: the paragraph, list item, table cell or code line the caret sits at the end of. */
function lastBlock(root: HTMLElement): HTMLElement {
  let el = root;
  for (;;) {
    const last = el.lastElementChild as HTMLElement | null;
    if (last && (blockTags.has(last.tagName) || (last.tagName === 'CODE' && el.tagName === 'PRE'))) el = last;
    else return el;
  }
}

export interface StreamingCaretProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** The stream has ended: the caret fades out (fast, exit). The caller removes it afterwards. */
  leaving?: boolean;
}

/**
 * The streaming caret: a bar `border-width.ring` wide and one text line high in `color.live.fg`, pulsing on the shared live phase and
 * static (at `opacity.visible`) under reduced motion. `StreamingText` draws it; an app that renders streamed text itself puts it
 * inline after the last character while the text streams.
 */
export function StreamingCaret({ leaving = false, className, ...rest }: StreamingCaretProps) {
  const ref = useLivePhase<HTMLSpanElement>();
  return <span {...rest} ref={ref} aria-hidden="true" className={cx('ds-stream__caret', leaving && 'is-leaving', className)} />;
}


/**
 * Streamed text, buffered and released every frame, with a teal caret after the last released character while it streams
 * (it pulses on the shared live phase and is a static bar under reduced motion). In plain mode each new piece fades in and never
 * slides; with `renderMarkdown` the text is drawn as Markdown, the caret carries the live signal and there is no piece fade. Text
 * already shown never moves or re-wraps. When streaming ends the whole text shows and the caret fades out (fast, exit).
 */
export const StreamingText = forwardRef<HTMLSpanElement, StreamingTextProps>(function StreamingText(
  { text, streaming = true, pace = defaultStreamPace, renderMarkdown, className, ...rest },
  ref,
) {
  const reduced = usePrefersReducedMotion();
  const markdown = typeof renderMarkdown === 'function';
  const presence = usePresence(streaming, reduced ? 0 : durationMs('fast'));
  const [view, setView] = useState({ settled: '', pieces: [] as Array<{ id: number; text: string }> });
  const [released, setReleased] = useState('');
  const state = useRef({ shown: 0, emitted: 0, id: 0, text: '' });
  const latest = useRef(text);
  const root = useRef<HTMLSpanElement | null>(null);
  const caretEl = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    latest.current = text;
  }, [text]);

  useEffect(() => {
    if (!streaming || typeof requestAnimationFrame !== 'function') return undefined;
    const s = state.current;
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const full = latest.current;
      if (!full.startsWith(s.text)) {
        // The text was replaced, not extended: start again.
        s.shown = 0;
        s.emitted = 0;
        s.text = '';
        setView({ settled: '', pieces: [] });
        setReleased('');
      }
      const dt = last === null ? 0 : now - last;
      last = now;
      s.shown = streamStep(s.shown, full.length, dt, pace);
      const count = Math.floor(s.shown);
      if (count > s.emitted) {
        const piece = full.slice(s.emitted, count);
        s.emitted = count;
        s.text = full.slice(0, count);
        const id = s.id++;
        if (markdown) {
          // Re-rendered at most once per frame; an unfinished marker waits.
          const next = releasableMarkdown(s.text);
          setReleased((current) => (current === next ? current : next));
        } else {
          setView((v) => {
            const pieces = [...v.pieces, { id, text: piece }];
            const old = pieces.splice(0, Math.max(0, pieces.length - keepPieces));
            return { settled: v.settled + old.map((p) => p.text).join(''), pieces };
          });
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [streaming, pace, markdown]);

  // Markdown mode: the rendered tree belongs to the app's renderer, so the caret is one node moved to the end of the last block after every render.
  useLayoutEffect(() => {
    const el = root.current;
    if (!markdown || !presence.mounted || !el) {
      caretEl.current?.remove();
      return;
    }
    if (!caretEl.current) {
      const caret = document.createElement('span');
      caret.setAttribute('aria-hidden', 'true');
      caret.dataset.dsCaret = '';
      caret.style.setProperty('--ds-live-phase', livePhaseValue());
      caretEl.current = caret;
    }
    const caret = caretEl.current;
    caret.className = cx('ds-stream__caret', presence.leaving && 'is-leaving');
    caret.remove();
    lastBlock(el).appendChild(caret);
  });
  useEffect(() => () => caretEl.current?.remove(), []);

  const caret = presence.mounted && !markdown ? <StreamingCaret leaving={presence.leaving} /> : null;
  if (markdown) {
    return (
      <span {...rest} ref={mergeRefs(ref, root)} className={cx('ds-stream', 'ds-stream--markdown', className)}>
        <MarkdownBody>{renderMarkdown(closeOpenFence(streaming ? released : text))}</MarkdownBody>
      </span>
    );
  }
  if (!streaming) {
    return (
      <span {...rest} ref={ref} className={cx('ds-stream', className)}>
        {text}
        {caret}
      </span>
    );
  }
  return (
    <span {...rest} ref={ref} className={cx('ds-stream', className)}>
      {view.settled}
      {view.pieces.map((p) => (
        <span key={p.id} className={cx('ds-stream__piece', !reduced && 'ds-fade-in')}>
          {p.text}
        </span>
      ))}
      {caret}
    </span>
  );
});

/* ---------------------------------------------------------------- Topic line */

export interface TopicLineProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The period ("16 Dec", "16-18 Dec"): the same short date as the chapter marker. */
  period: string;
  /** The topic's title. */
  title: string;
  /** Visually hidden words before the line ("Topic in view: "). */
  prefix: string;
  /** The accessible name of the title button ("Go to the start of this topic: Price for the beta"). */
  jumpLabel: string;
  /**
   * Called when the title is pressed. The host scrolls the thread to the topic's chapter marker and flashes it; the line
   * stays where it is.
   */
  onJumpToTopicStart?: () => void;
  /**
   * Default true. Set it to false to take the line away: it fades out and rises by `motion.distance.sm` (fast, exit), then
   * its height folds to nothing (fold, move) and it unmounts. Set it back to true while it leaves and it fades back in. One frame under reduced motion.
   */
  open?: boolean;
  /** The line floats over the thread and takes no space: leaving then skips the fold. Default false. */
  overlaid?: boolean;
}

interface TopicText {
  period: string;
  title: string;
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * One sticky line over the top of the thread while a topic is in view: {period} / {title}, centred, `size.topicline`
 * high. The title is a link-styled button that jumps to the start of the topic. When the topic changes the text
 * crossfades; with reduced motion it changes at once. It has no role and no live region: it changes as the thread
 * scrolls, so announcing it would be noise.
 */
export const TopicLine = forwardRef<HTMLDivElement, TopicLineProps>(function TopicLine(
  { period, title, prefix, jumpLabel, onJumpToTopicStart, open = true, overlaid = false, className, ...rest },
  ref,
) {
  const reducedMotion = usePrefersReducedMotion();
  const fold = !overlaid && !reducedMotion;
  const presence = usePresence(open, reducedMotion ? durationMs('frame') : durationMs('fast') + (fold ? durationMs('fold') : 0));
  const [folding, setFolding] = useState(false);
  useEffect(() => {
    if (!presence.leaving || !fold) {
      setFolding(false);
      return undefined;
    }
    const timer = setTimeout(() => setFolding(true), durationMs('fast'));
    return () => clearTimeout(timer);
  }, [presence.leaving, fold]);
  const [leaving, setLeaving] = useState<TopicText | null>(null);
  const [shown, setShown] = useState<TopicText>({ period, title });
  const [titleNode, setTitleNode] = useState<HTMLButtonElement | null>(null);
  const truncated = useIsTruncated(titleNode, title);

  // The topic changed: the old text stays one `fast` duration on its own layer while the new text fades in over it.
  if (shown.period !== period || shown.title !== title) {
    setShown({ period, title });
    setLeaving(prefersReducedMotion() ? null : shown);
  }
  useEffect(() => {
    if (!leaving) return undefined;
    const timer = setTimeout(() => setLeaving(null), durationMs('fast'));
    return () => clearTimeout(timer);
  }, [leaving]);

  if (!presence.mounted) return null;
  return (
    <div
      {...rest}
      ref={ref}
      className={cx('ds-topic-line', presence.leaving && 'is-leaving', folding && 'is-folding', className)}
      {...(presence.leaving ? { inert: '', 'aria-hidden': true } : {})}
    >
      <span className="ds-topic-line__stage">
        <span className={cx('ds-topic-line__text', leaving && 'is-entering')}>
          <span className="ds-visually-hidden">{prefix}</span>
          <span className="ds-topic-line__period">{period}</span>
          <span className="ds-topic-line__slash" aria-hidden="true">
            /
          </span>
          <button ref={setTitleNode} type="button" aria-label={jumpLabel} title={truncated ? title : undefined} className="ds-topic-line__title" onClick={onJumpToTopicStart}>
            {title}
          </button>
        </span>
        {leaving ? (
          <span aria-hidden="true" className="ds-topic-line__text ds-topic-line__text--leaving">
            <span className="ds-topic-line__period">{leaving.period}</span>
            <span className="ds-topic-line__slash">/</span>
            <span className="ds-topic-line__title">{leaving.title}</span>
          </span>
        ) : null}
      </span>
    </div>
  );
});

/* ------------------------------------------------------------ Chapter marker */

export interface ChapterMarkerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** The period of the chapter ("16 Dec", "16-18 Dec"): the same short date as the topic line. */
  period: string;
  /** The chapter's title. */
  title: string;
  /** Flashes the row once, for the moment the thread jumps here from the topic line or the timeline. A one-frame highlight under reduced motion. */
  flash?: boolean;
}

/** A row in the thread where a chapter starts: a rule, {period} / {title}, a rule. The target of "Go to the start of this topic". */
export const ChapterMarker = forwardRef<HTMLDivElement, ChapterMarkerProps>(function ChapterMarker({ period, title, flash = false, className, ...rest }, ref) {
  return (
    <div {...rest} ref={ref} role="separator" aria-label={`${period}, ${title}`} className={cx('ds-chapter-marker', flash && 'is-flash', className)}>
      <span className="ds-chat-day__rule" aria-hidden="true" />
      <span className="ds-chapter-marker__label" aria-hidden="true">
        <span className="ds-chapter-marker__period">{period}</span>
        <span className="ds-chapter-marker__slash">/</span>
        <span className="ds-chapter-marker__title">{title}</span>
      </span>
      <span className="ds-chat-day__rule" aria-hidden="true" />
    </div>
  );
});

/* --------------------------------------------------------------- Thread head */

export interface ThreadHeadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** "Hand over to {cosName}". */
  handOverLabel: string;
  onHandOver?: () => void;
  /** Disabled until the department has done work since the chat opened or since the last handoff. */
  disabled?: boolean;
  /** Why it is disabled, in a Tooltip below the button. */
  disabledReason?: string;
  /** While it hands over, the bar shows a spinner and this text ("Handing over to {cosName}") instead. */
  handingOverLabel?: string;
  /** Sits inside another row (the tab strip's end): no bar height, gutters or fill of its own. */
  inline?: boolean;
}

/** A bar above a department thread, right aligned and 44 high: the one quiet "Hand over" button. */
export const ThreadHead = forwardRef<HTMLDivElement, ThreadHeadProps>(function ThreadHead(
  { handOverLabel, onHandOver, disabled = false, disabledReason, handingOverLabel, inline = false, className, ...rest },
  ref,
) {
  const button = (
    <Button size="sm" variant="quiet" disabled={disabled} onClick={onHandOver}>
      {handOverLabel}
    </Button>
  );
  return (
    <div {...rest} ref={ref} className={cx('ds-thread-head', inline && 'ds-thread-head--inline', className)}>
      {handingOverLabel ? (
        <span role="status" className="ds-thread-head__busy">
          <Spinner size={12} delay={0} />
          {handingOverLabel}
        </span>
      ) : disabled && disabledReason ? (
        <Tooltip content={disabledReason} placement="bottom">
          <span className="ds-thread-head__tip" tabIndex={0}>
            {button}
          </span>
        </Tooltip>
      ) : (
        button
      )}
    </div>
  );
});

/* ------------------------------------------------------------------ Banners */

export interface InboxBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** "1 handoff note waiting: {names}" or "{count} handoff notes waiting: {names}". */
  text: string;
  /** "Ask {cosName} to read them". Leave it out for the held variant. */
  actionLabel?: string;
  onAction?: () => void;
  /** Disabled while the chat works or after one press. */
  actionDisabled?: boolean;
  /** Held notes: a quiet line only ("1 handoff note on hold"), no icon in front, no filled button. */
  held?: boolean;
  /** Held only: the line becomes a button that opens a dialog with the notes. `text` is its name. */
  onOpen?: () => void;
}

/** The held line that opens. The tooltip stays in the tree and only gets its text while the line is cut, so the button is never remounted and keeps focus. */
function HeldLineButton({ text, onOpen }: { text: string; onOpen: () => void }) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const cut = useIsTruncated(node, text);
  return (
    <Tooltip content={cut ? text : null} forceOpen={cut ? undefined : false} className="ds-inbox-held__anchor">
      <button type="button" className="ds-inbox-held__button" aria-haspopup="dialog" onClick={onOpen}>
        <span ref={setNode} className="ds-inbox-held__text">{text}</span>
        <Icon name="chevron-right" size={12} className="ds-inbox-held__chevron" />
      </button>
    </Tooltip>
  );
}

/** Above the composer, chief of staff chat only: handoff notes are waiting, or on hold. */
export const InboxBanner = forwardRef<HTMLDivElement, InboxBannerProps>(function InboxBanner(
  { text, actionLabel, onAction, actionDisabled = false, held = false, onOpen, className, ...rest },
  ref,
) {
  if (held) {
    return (
      <div {...rest} ref={ref} role="status" className={cx('ds-inbox-held', onOpen && 'ds-inbox-held--action', className)}>
        {onOpen ? <HeldLineButton text={text} onOpen={onOpen} /> : text}
      </div>
    );
  }
  return (
    <div {...rest} ref={ref} role="status" className={cx('ds-banner', 'ds-banner--neutral', className)}>
      <Icon name="info" size={16} className="ds-banner__icon" />
      <span className="ds-banner__text">{text}</span>
      {actionLabel ? (
        <Button size="sm" variant="ghost" disabled={actionDisabled} onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
});

export type BackfillState = 'offer' | 'update' | 'running' | 'paused' | 'failed' | 'done';

export interface BackfillBannerProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  state: BackfillState;
  /** The line for this state. The copy for each state belongs to the chapter list spec; it comes in as text. */
  text: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Disables the action button. */
  actionDisabled?: boolean;
  /** The action is working: the button shows its spinner, stays disabled and the banner is `aria-busy`. */
  actionBusy?: boolean;
}

/** A line above the thread in the chief of staff chat for the chapter backfill: offer, update, running, paused, failed, done. */
export const BackfillBanner = forwardRef<HTMLDivElement, BackfillBannerProps>(function BackfillBanner(
  { state, text, actionLabel, onAction, actionDisabled = false, actionBusy = false, className, ...rest },
  ref,
) {
  const icon = state === 'failed' || state === 'paused' ? 'alert' : state === 'done' ? 'check' : 'info';
  return (
    <div {...rest} ref={ref} role="status" data-state={state} aria-busy={actionBusy || undefined} className={cx('ds-banner', state === 'failed' ? 'ds-banner--danger' : state === 'paused' ? 'ds-banner--warning' : 'ds-banner--neutral', className)}>
      {state === 'running' ? <Spinner size={16} delay={0} className="ds-banner__icon" /> : <Icon name={icon} size={16} className="ds-banner__icon" />}
      <span className="ds-banner__text">{text}</span>
      {actionLabel ? (
        <Button size="sm" variant="ghost" disabled={actionDisabled} loading={actionBusy} onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
});

export interface ErrorPlateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'role'> {
  /** The group's name ("Error"). */
  groupLabel: string;
  /**
   * The reason: "Claude Code stopped unexpectedly. Your next message starts it again." A `Disclosure` passed as a direct
   * child (not inside a fragment or another element) is the detail: it goes on its own row under the reason and the
   * button, across the plate. A plate with a detail narrower than `size.chat.min` also puts the button under the reason.
   */
  children: ReactNode;
  /** "Try again", "Start again" or "Ask {persona} to write it". Only the latest error carries its button. */
  actionLabel?: string;
  onAction?: () => void;
  actionBusy?: boolean;
}

/** A failure in the thread: a danger Banner with the reason, at most one button and, under them, an optional detail. */
export const ErrorPlate = forwardRef<HTMLDivElement, ErrorPlateProps>(function ErrorPlate(
  { groupLabel, children, actionLabel, onAction, actionBusy, className, ...rest },
  ref,
) {
  const message: ReactNode[] = [];
  const details: ReactNode[] = [];
  for (const child of Children.toArray(children)) {
    (isValidElement(child) && child.type === Disclosure ? details : message).push(child);
  }
  return (
    <div {...rest} ref={ref} role="group" aria-label={groupLabel} className={cx('ds-error-plate', className)}>
      <Banner tone="danger" role="alert" actionLabel={actionLabel} onAction={onAction} actionBusy={actionBusy} details={details.length ? details : undefined}>
        {message}
      </Banner>
    </div>
  );
});

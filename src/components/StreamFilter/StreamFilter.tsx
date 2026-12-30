import { forwardRef, Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { StreamColorName } from '../../stream-colors';
import { Checkbox } from '../Checkbox/Checkbox';
import { Icon } from '../Icon/Icon';
import { Popover } from '../Popover/Popover';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx, mergeRefs } from '../_internal/refs';
import { layoutStreamChips } from './layout';
import type { Layout } from './layout';
import { StreamChip, streamChipClass } from './StreamChip';

export interface StreamFilterStream {
  id: string;
  /** The stream title. */
  label: string;
  /** How many items it holds, whatever the filter. */
  count: number;
  /** Without it the chip is neutral. */
  color?: StreamColorName;
}

export interface StreamFilterNone {
  id: string;
  /** "No stream". */
  label: string;
  count: number;
}

export interface StreamFilterProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Name of the group, and title of the "+N" popover ("Filter by stream"). */
  label: string;
  /** The chip that clears the filter ("All"). */
  allLabel: string;
  /** Drawn in this order. */
  streams: readonly StreamFilterStream[];
  /** The last chip, for items without a stream. */
  none?: StreamFilterNone;
  /** Ids of the streams (and of `none`) that are on. Empty means "All". Unknown ids are ignored. */
  selected: readonly string[];
  onSelectedChange: (next: string[]) => void;
  /** Text of the "+N" chip: `hidden` streams are not shown, `on` of them are on ("+4", "+4, 1 on"). */
  moreText: (hidden: number, on: number) => string;
  /** Accessible name of the "+N" chip. When `on` is above zero it must say so too. */
  moreLabel: (hidden: number, on: number) => string;
  /**
   * Called with the ids, in order, of the streams the row would draw (not under "+N") with no chip on, whatever is on
   * now. Called only once the row is measured, then when that list changes, from a layout effect: state set here is
   * drawn before the next paint.
   */
  onUnfilteredChange?: (ids: string[]) => void;
}

interface Measured {
  width: number;
  gap: number;
  chips: Record<string, [chip: number, name: number]>;
}

/** The layout width, not scaled by a transform; 0 while it is not rendered (and without layout). */
const widthOf = (element: Element | null | undefined) => (element ? parseFloat(getComputedStyle(element).width) || 0 : 0);

function measure(root: HTMLElement): Measured {
  const width = widthOf(root.querySelector(':scope > .ds-stream-filter__probe'));
  const chips: Measured['chips'] = {};
  if (width > 0) {
    root.querySelectorAll('[data-measure]').forEach((chip) => {
      chips[chip.getAttribute('data-measure')!] = [widthOf(chip), widthOf(chip.querySelector('.ds-stream-chip__name'))];
    });
  }
  const row = root.querySelector(':scope > .ds-stream-filter__row');
  return { width, gap: row ? parseFloat(getComputedStyle(row).columnGap) || 0 : 0, chips };
}

/** A chip of the measuring layer. Its words come from CSS, so the page holds each name once. */
function Probe({ id, on, color, name, count }: { id: string; on: boolean; color?: StreamColorName; name: string; count?: number }) {
  return (
    <span data-measure={id} className={streamChipClass(on, color)}>
      {on ? <Icon name="check" size={12} /> : null}
      <span className="ds-stream-chip__name" data-text={name} />
      {count === undefined ? null : <span className="ds-stream-chip__count" data-text={count} />}
    </span>
  );
}

const words = (name: string, count: number): ReactNode => (
  <>
    <span className="ds-stream-chip__name">{name}</span> <span className="ds-stream-chip__count">{count}</span>
  </>
);

/**
 * The filter chips of a list by stream: All, the streams, "+N" for those that do not fit in two rows, then the items
 * without a stream. Controlled; several chips can be on. It does not sort and does not filter anything itself.
 */
export const StreamFilter = forwardRef<HTMLDivElement, StreamFilterProps>(function StreamFilter(
  { label, allLabel, streams, none, selected, onSelectedChange, moreText, moreLabel, onUnfilteredChange, className, onKeyDown, ...rest },
  ref,
) {
  const root = useRef<HTMLDivElement | null>(null);
  const [measured, setMeasured] = useState<Measured>({ width: 0, gap: 0, chips: {} });
  const last = useRef('');
  // The newest measurement: `measured` is behind it until the next render.
  const latest = useRef(measured);
  const reported = useRef<string | null>(null);
  const [open, setOpen] = useState(false);
  // The streams the popover lists, kept from the moment it opened so that ticking does not move them.
  const [listed, setListed] = useState<string[]>([]);
  const focused = useRef<HTMLElement | null>(null);
  const toggled = useRef<string | null>(null);
  const closing = useRef(false);
  const morePlace = useRef<{ left: number; top: number }>({ left: 0, top: 0 });

  const known = [...streams.map((stream) => stream.id), ...(none ? [none.id] : [])];
  const on = selected.filter((id) => known.includes(id));
  const isOn = (id: string) => on.includes(id);
  const allOn = on.length === 0;
  const toggle = (id: string) => onSelectedChange(isOn(id) ? on.filter((other) => other !== id) : [...on, id]);

  // Every "+N" the row could need: some of the streams that are on and some of those that are off are not shown.
  const onStreams = streams.filter((stream) => isOn(stream.id)).length;
  const moreProbes: [hidden: number, on: number][] = [];
  for (let hiddenOn = 0; hiddenOn <= onStreams; hiddenOn += 1) {
    for (let hiddenOff = 0; hiddenOff <= streams.length - onStreams; hiddenOff += 1) {
      if (hiddenOn + hiddenOff > 0) moreProbes.push([hiddenOn + hiddenOff, hiddenOn]);
    }
  }

  const widths = measured.chips;
  /**
   * The row as it would be with `chipOn` on, from the probes whose ids start with `prefix`; null until they are all
   * measured.
   */
  const arrange = (prefix: '' | 'u:', chipOn: (id: string) => boolean): Layout | null => {
    const probe = (id: string) => widths[`${prefix}${id}`];
    const all = probe('all');
    if (!(measured.width > 0) || !all || !streams.every((stream) => probe(`s:${stream.id}`) !== undefined)) return null;
    return layoutStreamChips({
      available: measured.width,
      gap: measured.gap,
      all: all[0],
      none: none ? (probe('none')?.[0] ?? 0) : undefined,
      streams: streams.map((stream) => {
        const [width, nameWidth] = probe(`s:${stream.id}`)!;
        return { width, nameWidth, on: chipOn(stream.id) };
      }),
      more: (hidden, hiddenOn) => probe(`m:${hidden}:${hiddenOn}`)?.[0] ?? 0,
    });
  };
  const layout: Layout = arrange('', isOn) ?? { shown: streams.map((_, index) => ({ index, width: 0, cut: false })), hidden: [], rowStart: null };

  const hidden = layout.hidden.length;
  const hiddenOn = layout.hidden.filter((index) => isOn(streams[index]!.id)).length;

  // Measured after every render (labels, counts and the selection change widths), and again when the width or a font does.
  const remeasure = useRef(() => {});
  remeasure.current = () => {
    if (!root.current) return;
    const next = measure(root.current);
    const key = JSON.stringify(next);
    if (key === last.current) return;
    last.current = key;
    latest.current = next;
    setMeasured(next);
  };
  useLayoutEffect(() => remeasure.current());
  // Declared after the measuring above: a render whose widths are already out of date reports nothing.
  useLayoutEffect(() => {
    if (!onUnfilteredChange || measured !== latest.current) return;
    const unfiltered = arrange('u:', () => false);
    if (!unfiltered) return;
    const ids = unfiltered.shown.map(({ index }) => streams[index]!.id);
    const key = JSON.stringify(ids);
    if (key === reported.current) return;
    reported.current = key;
    onUnfilteredChange(ids);
  });
  useLayoutEffect(() => {
    const probe = root.current?.querySelector(':scope > .ds-stream-filter__probe');
    let live = true;
    // At once, before the next paint: a closed section that opens never shows the chips uncut.
    const now = () => {
      if (live) flushSync(() => remeasure.current());
    };
    const later = () => queueMicrotask(now);
    const fonts = document.fonts;
    void fonts?.ready.then(later);
    fonts?.addEventListener?.('loadingdone', later);
    const observer = typeof ResizeObserver === 'undefined' || !probe ? null : new ResizeObserver(now);
    if (probe) observer?.observe(probe);
    return () => {
      live = false;
      fonts?.removeEventListener?.('loadingdone', later);
      observer?.disconnect();
    };
  }, []);

  // Keeps focus in the row when a new layout takes the focused chip, or the "+N" the popover came from, away.
  useLayoutEffect(() => {
    const row = root.current?.querySelector<HTMLElement>(':scope > .ds-stream-filter__row');
    if (!row) return;
    const chip = (key: string) => row.querySelector<HTMLElement>(`[data-chip="${CSS.escape(key)}"]:not([data-ghost])`);
    const more = chip('more');
    if (more) morePlace.current = { left: more.offsetLeft, top: more.offsetTop };
    const active = document.activeElement;
    const lost = !active || active === document.body;
    if (closing.current) {
      closing.current = false;
      if (lost || active.closest('.ds-popover')) ((toggled.current && chip(toggled.current)) || chip('all'))?.focus();
    } else if (focused.current && lost) {
      (focused.current.isConnected ? focused.current : (more ?? chip('all')))?.focus();
    }
  });

  const change = (next: boolean) => {
    if (next) {
      const ids = layout.hidden.map((index) => streams[index]!.id);
      setListed([...ids.filter(isOn), ...ids.filter((id) => !isOn(id))]);
      toggled.current = null;
    } else if (hidden === 0) {
      closing.current = true;
    }
    setOpen(next);
  };

  const chipProps = (key: string) => ({
    'data-chip': key,
    onFocus: (event: { currentTarget: HTMLElement }) => {
      focused.current = event.currentTarget;
    },
    onBlur: () => {
      focused.current = null;
    },
  });

  const sequence: { key: string; node: ReactNode }[] = [
    {
      key: 'all',
      node: (
        <StreamChip {...chipProps('all')} on={allOn} aria-pressed={allOn} onClick={() => onSelectedChange([])}>
          <span className="ds-stream-chip__name">{allLabel}</span>
        </StreamChip>
      ),
    },
    ...layout.shown.map(({ index, width, cut }) => {
      const stream = streams[index]!;
      return {
        key: `s:${stream.id}`,
        node: (
          // Always wrapped, so the chip keeps focus when its name starts or stops being cut.
          <Tooltip content={cut ? stream.label : ''} forceOpen={cut ? undefined : false}>
            <StreamChip
              {...chipProps(`s:${stream.id}`)}
              on={isOn(stream.id)}
              color={stream.color}
              aria-pressed={isOn(stream.id)}
              style={cut ? { width: Math.floor(width * 100) / 100 } : undefined}
              onClick={() => toggle(stream.id)}
            >
              {words(stream.label, stream.count)}
            </StreamChip>
          </Tooltip>
        ),
      };
    }),
  ];
  if (hidden > 0 || open) {
    // With nothing hidden any more the trigger stays, unseen and out of the flow, until its popover closes.
    const ghost: CSSProperties | undefined = hidden > 0 ? undefined : { position: 'absolute', visibility: 'hidden', ...morePlace.current };
    sequence.push({
      key: 'more',
      node: (
        <Popover
          label={label}
          title={label}
          open={open}
          onOpenChange={change}
          trigger={
            <StreamChip
              {...chipProps('more')}
              on={hiddenOn > 0}
              data-ghost={ghost ? '' : undefined}
              style={ghost}
              aria-label={hidden > 0 ? moreLabel(hidden, hiddenOn) : undefined}
            >
              <span className="ds-stream-chip__name">{hidden > 0 ? moreText(hidden, hiddenOn) : null}</span>
            </StreamChip>
          }
        >
          <div className="ds-stream-filter__options">
            {listed.map((id) => {
              const stream = streams.find((other) => other.id === id);
              if (!stream) return null;
              return (
                <Checkbox
                  key={id}
                  checked={isOn(id)}
                  onChange={() => {
                    toggled.current = `s:${id}`;
                    toggle(id);
                  }}
                >
                  {stream.label} <span className="ds-stream-filter__option-count">{stream.count}</span>
                </Checkbox>
              );
            })}
          </div>
        </Popover>
      ),
    });
  }
  if (none) {
    sequence.push({
      key: 'none',
      node: (
        <StreamChip {...chipProps('none')} on={isOn(none.id)} aria-pressed={isOn(none.id)} onClick={() => toggle(none.id)}>
          {words(none.label, none.count)}
        </StreamChip>
      ),
    });
  }

  return (
    <div
      {...rest}
      ref={mergeRefs(ref, root)}
      role="group"
      aria-label={label}
      className={cx('ds-stream-filter', className)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        // Escape on a chip while the popover is open closes the popover only, not what holds the row.
        if (!open || event.defaultPrevented || event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        change(false);
        root.current?.querySelector<HTMLElement>(':scope > .ds-stream-filter__row > [data-chip="more"]')?.focus();
      }}
    >
      <div className="ds-stream-filter__probe" />
      <div className="ds-stream-filter__row">
        {sequence.map(({ key, node }, position) => (
          <Fragment key={key}>
            {position === layout.rowStart ? <span className="ds-stream-filter__break" aria-hidden="true" /> : null}
            {node}
          </Fragment>
        ))}
      </div>
      <div className="ds-stream-filter__measure" aria-hidden="true">
        <div className="ds-stream-filter__ruler">
          <Probe id="all" on={allOn} name={allLabel} />
          {streams.map((stream) => (
            <Probe key={stream.id} id={`s:${stream.id}`} on={isOn(stream.id)} color={stream.color} name={stream.label} count={stream.count} />
          ))}
          {none ? <Probe id="none" on={isOn(none.id)} name={none.label} count={none.count} /> : null}
          {moreProbes.map(([h, o]) => (
            <Probe key={`${h}:${o}`} id={`m:${h}:${o}`} on={o > 0} name={moreText(h, o)} />
          ))}
          {/* The row with no chip on, for `onUnfilteredChange`: its own probes, whatever is on now. */}
          {onUnfilteredChange ? (
            <>
              <Probe id="u:all" on name={allLabel} />
              {streams.map((stream) => (
                <Probe key={stream.id} id={`u:s:${stream.id}`} on={false} color={stream.color} name={stream.label} count={stream.count} />
              ))}
              {none ? <Probe id="u:none" on={false} name={none.label} count={none.count} /> : null}
              {streams.map((stream, index) => (
                <Probe key={`m:${stream.id}`} id={`u:m:${index + 1}:0`} on={false} name={moreText(index + 1, 0)} />
              ))}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
});

/** The least a cut name keeps: about eight letters. */
export const minNameWidth = 56;
/** The most a stream chip that is off takes. */
export const maxOffWidth = 144;
/** Room kept free in a row, so that rounding in the browser never wraps a chip the calculation placed. */
const slack = 0.5;

export interface StreamChipWidth {
  /** Natural width of the chip in its current state. */
  width: number;
  /** Width of the whole name inside it. */
  nameWidth: number;
  on: boolean;
}

export interface LayoutInput {
  /** Width of the row. */
  available: number;
  /** Gap between chips of a row. */
  gap: number;
  /** Width of the "All" chip. */
  all: number;
  /** Width of the chip for items without a stream, when there is one. */
  none?: number;
  /** In the order they are drawn. */
  streams: readonly StreamChipWidth[];
  /** Width of the "+N" chip when `hidden` streams are not shown, `on` of them on. */
  more: (hidden: number, on: number) => number;
}

export interface Layout {
  /** The streams drawn, in order. `cut`: the chip is narrower than its name needs. */
  shown: { index: number; width: number; cut: boolean }[];
  /** The streams under "+N". */
  hidden: number[];
  /** Position of the first chip of the second row in [All, shown streams, "+N", none]; null with one row. */
  rowStart: number | null;
}

interface Item {
  /** Width beside the name. */
  base: number;
  min: number;
  max: number;
  on: boolean;
  index?: number;
  natural: number;
}

interface Packed {
  rowStart: number;
  onCut: number;
  cut: number;
}

const sum = (items: readonly Item[], key: 'min' | 'max') => items.reduce((total, item) => total + item[key], 0);
const fixed = (width: number): Item => ({ base: width, min: width, max: width, on: false, natural: width });

/** The best break into two rows: least cut of chips that are on, then least cut, then the fullest first row. */
function pack(items: readonly Item[], room: number, gap: number): Packed | null {
  let best: Packed | null = null;
  for (let rowStart = items.length; rowStart > 0; rowStart -= 1) {
    let onCut = 0;
    let cut = 0;
    let fits = true;
    for (const row of [items.slice(0, rowStart), items.slice(rowStart)]) {
      const space = room - gap * Math.max(0, row.length - 1);
      if (sum(row, 'min') > space) fits = false;
      const deficit = Math.max(0, sum(row, 'max') - space);
      // Chips that are off give way first.
      const offGive = row.reduce((total, item) => total + (item.on ? 0 : item.max - item.min), 0);
      cut += deficit;
      onCut += Math.max(0, deficit - offGive);
    }
    if (fits && (!best || onCut < best.onCut - 0.01 || (onCut < best.onCut + 0.01 && cut < best.cut - 0.01))) best = { rowStart, onCut, cut };
  }
  return best;
}

/** Widths of `items` within `budget`: cut names share the room evenly, none under its minimum or over its maximum. */
function share(items: readonly Item[], budget: number): number[] {
  const at = (level: number) => items.map((item) => Math.min(item.max, Math.max(item.min, item.base + level)));
  let low = 0;
  let high = Math.max(0, ...items.map((item) => item.max));
  if (at(high).reduce((a, b) => a + b, 0) <= budget) return at(high);
  for (let step = 0; step < 30; step += 1) {
    const mid = (low + high) / 2;
    if (at(mid).reduce((a, b) => a + b, 0) <= budget) low = mid;
    else high = mid;
  }
  return at(low);
}

/** The widths of one row: chips that are on take their room first, the rest share what is left. */
function rowWidths(row: readonly Item[], space: number): number[] {
  const on = row.filter((item) => item.on);
  const off = row.filter((item) => !item.on);
  const onWidths = share(on, space - sum(off, 'min'));
  const offWidths = share(off, space - onWidths.reduce((a, b) => a + b, 0));
  let i = 0;
  let j = 0;
  return row.map((item) => (item.on ? onWidths[i++]! : offWidths[j++]!));
}

/**
 * Which streams fit in two rows of chips, and how wide. "All", the chips that are on, "+N" and the chip without a stream
 * are placed first; chips that are on are cut only when those alone need more than two rows, and go under "+N" only
 * when even cut they do not fit. Then each other stream is added, in order, if it fits without cutting a chip that is on.
 */
export function layoutStreamChips({ available, gap, all, none, streams, more }: LayoutInput): Layout {
  const room = available - slack;
  const items = streams.map((stream, index): Item => {
    const base = stream.width - stream.nameWidth;
    const min = Math.min(stream.width, base + minNameWidth);
    const max = stream.on ? stream.width : Math.max(min, Math.min(stream.width, maxOffWidth));
    return { base, min, max, on: stream.on, index, natural: stream.width };
  });
  const onTotal = items.filter((item) => item.on).length;

  const sequence = (chosen: readonly Item[]): Item[] => {
    const hidden = items.length - chosen.length;
    const hiddenOn = onTotal - chosen.filter((item) => item.on).length;
    return [
      fixed(all),
      ...[...chosen].sort((a, b) => a.index! - b.index!),
      ...(hidden > 0 ? [fixed(more(hidden, hiddenOn))] : []),
      ...(none === undefined ? [] : [fixed(none)]),
    ];
  };
  const evaluate = (chosen: readonly Item[]) => pack(sequence(chosen), room, gap);

  const on = items.filter((item) => item.on);
  let chosen = on;
  let best = evaluate(chosen);
  while (!best && chosen.length > 0) {
    chosen = chosen.slice(0, -1);
    best = evaluate(chosen);
  }

  // With every stream in the row there is no "+N", which may make the room that one by one they would not find.
  const everything = evaluate(items);
  if (everything && (!best || everything.onCut <= best.onCut + 0.01)) {
    chosen = items;
    best = everything;
  } else {
    for (const item of items) {
      if (item.on) continue;
      const next = evaluate([...chosen, item]);
      // Once a chip that is on is cut, a pixel is not a further cut: "+4" can be a hair wider than "+5".
      if (next && best && next.onCut <= best.onCut + (best.onCut > 0 ? 1 : 0.01)) {
        chosen = [...chosen, item];
        best = next;
      }
    }
  }

  const row = sequence(chosen);
  // Only a row too narrow for "All", "+N" and the chip without a stream has no fit: the browser then wraps.
  const rowStart = best && best.rowStart < row.length ? best.rowStart : null;
  const rows = rowStart === null ? [row] : [row.slice(0, rowStart), row.slice(rowStart)];
  const widths = rows.flatMap((r) => rowWidths(r, room - gap * Math.max(0, r.length - 1)));
  const shown = row.flatMap((item, at) => (item.index === undefined ? [] : [{ index: item.index, width: widths[at]!, cut: widths[at]! < item.natural - 0.01 }]));
  const drawn = new Set(shown.map((chip) => chip.index));
  return { shown, hidden: streams.map((_, index) => index).filter((index) => !drawn.has(index)), rowStart };
}

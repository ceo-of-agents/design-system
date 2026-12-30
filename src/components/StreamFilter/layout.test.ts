// @vitest-environment node
import { layoutStreamChips, maxOffWidth, minNameWidth } from './layout';
import type { LayoutInput, StreamChipWidth } from './layout';

const gap = 4;
/** Padding, gap and count beside a name; the check of a chip that is on adds 16. */
const base = 28;
const chip = (nameWidth: number, on = false): StreamChipWidth => ({ width: nameWidth + base + (on ? 16 : 0), nameWidth, on });
const more = (hidden: number, on: number) => (on ? 76 : 30) + (hidden > 9 ? 7 : 0);
const run = (available: number, streams: StreamChipWidth[], rest: Partial<LayoutInput> = {}) =>
  layoutStreamChips({ available, gap, all: 32, none: 86, streams, more, ...rest });

/** The rows as widths, in the order drawn. */
function rows(input: LayoutInput) {
  const result = layoutStreamChips(input);
  const hiddenOn = result.hidden.filter((index) => input.streams[index]!.on).length;
  const all = [
    input.all,
    ...result.shown.map((shown) => shown.width),
    ...(result.hidden.length ? [input.more(result.hidden.length, hiddenOn)] : []),
    ...(input.none === undefined ? [] : [input.none]),
  ];
  return result.rowStart === null ? [all] : [all.slice(0, result.rowStart), all.slice(result.rowStart)];
}
const used = (row: number[]) => row.reduce((a, b) => a + b, 0) + gap * (row.length - 1);

describe('layoutStreamChips', () => {
  it('shows every stream, without "+N", when they fit', () => {
    const result = run(368, [chip(70), chip(40)]);
    expect(result.shown.map((s) => s.index)).toEqual([0, 1]);
    expect(result.hidden).toEqual([]);
    expect(result.shown.every((s) => !s.cut)).toBe(true);
  });

  it('adds a later stream when an earlier one does not fit what is left', () => {
    const result = run(224, [chip(72, true), chip(130), chip(34), chip(66, true)]);
    expect(result.shown.map((s) => s.index)).toContain(2);
    expect(result.hidden).toContain(1);
  });

  it('gives a chip that is off at most 144, and at least 56 of its name', () => {
    const [shown] = run(368, [chip(300)]).shown;
    expect(shown).toMatchObject({ width: maxOffWidth, cut: true });
    for (const s of run(224, [chip(300), chip(300), chip(300), chip(300)]).shown) expect(s.width - base).toBeGreaterThanOrEqual(minNameWidth);
  });

  it('never cuts a chip that is on while the fixed chips fit two rows', () => {
    const [first] = run(368, [chip(250, true), chip(60)]).shown;
    expect(first).toMatchObject({ index: 0, cut: false, width: 250 + base + 16 });
  });

  it('cuts chips that are on only as much as needed', () => {
    const input = { available: 228, gap, all: 32, none: 86, streams: [chip(70, true), chip(66, true), chip(200)], more };
    const result = layoutStreamChips(input);
    expect(result.hidden).toEqual([2]);
    const cut = result.shown.filter((s) => s.cut);
    expect(cut).toHaveLength(1);
    // Second row: that chip, "+1" and the chip without a stream fill it.
    expect(used(rows(input)[1]!)).toBeCloseTo(227.5, 1);
  });

  it('takes a short stream beside a cut chip although "+N" gets a hair wider', () => {
    const digits = (hidden: number) => (hidden === 1 ? 32.8 : 32.4);
    const result = run(228, [chip(70, true), chip(30), chip(66, true), chip(200)], { more: digits });
    expect(result.shown.map((s) => s.index)).toEqual([0, 1, 2]);
  });

  it('puts chips that are on under "+N" when even cut they do not fit', () => {
    const result = run(224, Array.from({ length: 8 }, () => chip(120, true)));
    expect(result.hidden.length).toBeGreaterThan(0);
    for (const s of result.shown) expect(s.width - base - 16).toBeGreaterThanOrEqual(minNameWidth);
  });

  it('holds for random rows', () => {
    let seed = 7;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let round = 0; round < 1500; round += 1) {
      for (const available of [224, 268, 328, 368]) {
        const length = 1 + Math.floor(random() * 25);
        const onShare = random() * random();
        const streams = Array.from({ length }, () => chip(12 + random() * 260, random() < onShare));
        const none = random() < 0.8 ? 66 + random() * 70 : undefined;
        const input: LayoutInput = { available, gap, all: 30 + random() * 25, none, streams, more };
        const result = layoutStreamChips(input);
        const context = JSON.stringify({ round, available, length });
        const drawn = rows(input);

        expect(drawn.length, context).toBeLessThanOrEqual(2);
        for (const row of drawn) expect(used(row), context).toBeLessThanOrEqual(available);
        // Every stream is either drawn or counted in "+N", once.
        expect([...result.shown.map((s) => s.index), ...result.hidden].sort((a, b) => a - b), context).toEqual(streams.map((_, i) => i));

        for (const shown of result.shown) {
          const stream = streams[shown.index]!;
          const name = shown.width - (stream.width - stream.nameWidth);
          if (!stream.on) expect(shown.width, context).toBeLessThanOrEqual(maxOffWidth + 0.01);
          expect(name, context).toBeGreaterThanOrEqual(Math.min(stream.nameWidth, minNameWidth) - 0.01);
        }

        if (result.shown.some((s) => s.cut && streams[s.index]!.on)) {
          const offs = streams.filter((s) => !s.on).length;
          const fixed = [input.all, ...streams.filter((s) => s.on).map((s) => s.width), ...(offs ? [more(offs, 0)] : []), ...(none === undefined ? [] : [none])];
          let lines = 1;
          let line = -gap;
          for (const width of fixed) {
            if (line + gap + width > available - 0.5) {
              lines += 1;
              line = width;
            } else line += gap + width;
          }
          expect(lines, context).toBeGreaterThan(2);
        }
      }
    }
  });
});

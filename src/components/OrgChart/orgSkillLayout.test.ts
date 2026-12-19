import { describe, expect, it } from 'vitest';
import { freeX, layoutSkills, pathOf, placeBand } from './orgSkillLayout';
import type { SkillLayoutInput, SkillNodeBox, SkillSlot } from './orgSkillLayout';

const base = { pillGap: 8, rowGap: 12, bandGap: 32, busAbove: 16, lane: 12, cosGap: 24, cosRowGap: 8 };
const node = (row: number, left: number, bottom: number): SkillNodeBox => ({ row, cx: left + 100, left, right: left + 200, bottom, nodeBottom: bottom - 40 });
const slot = (key: string, band: number, users: string[], w = 80): SkillSlot => ({ key, zone: 'band', band, users, w, h: 24 });

describe('placeBand', () => {
  it('centres a pill on its wanted x and pushes the next one 8 apart', () => {
    const out = placeBand([{ key: 'a', want: 200, w: 100 }, { key: 'b', want: 210, w: 100 }], 800, 8, null, 12);
    expect(out.a).toEqual({ x: 150, row: 0 });
    expect(out.b).toEqual({ x: 258, row: 0 });
  });

  it('wraps to a new row when the row is full and keeps pills inside the width', () => {
    const out = placeBand([{ key: 'a', want: 80, w: 100 }, { key: 'b', want: 90, w: 100 }, { key: 'c', want: 100, w: 100 }], 250, 8, null, 12);
    expect(out.a!.row).toBe(0);
    expect(out.b!.row).toBe(0);
    expect(out.c!.row).toBe(1);
    expect(out.a!.x).toBe(30);
    expect(out.c!.x + 100).toBeLessThanOrEqual(250);
  });

  it('keeps the lane around the trunk free', () => {
    const out = placeBand([{ key: 'a', want: 400, w: 100 }], 800, 8, 400, 12);
    const x = out.a!.x;
    expect(x + 100 <= 400 - 12 || x >= 400 + 12).toBe(true);
  });

  it('puts a pill without a wanted x last', () => {
    const out = placeBand([{ key: 'm', want: null, w: 60 }, { key: 'a', want: 100, w: 100 }], 800, 8, null, 12);
    expect(out.m!.x).toBeGreaterThan(out.a!.x);
  });
});

describe('freeX', () => {
  it('stays when free and moves to the nearest free x when blocked', () => {
    expect(freeX([[0, 10]], 50, 0, 100)).toBe(50);
    expect(freeX([[40, 60]], 50, 0, 100)).toBe(39.5);
  });
});

describe('layoutSkills', () => {
  const nodes = { a: node(0, 0, 100), b: node(0, 216, 100), c: node(1, 0, 300) };
  const input = (slots: SkillSlot[], extra: Partial<SkillLayoutInput> = {}): SkillLayoutInput => ({
    ...base,
    width: 800,
    slots,
    nodes,
    bands: [{ top: 100, trunk: 200 }, { top: 300, trunk: null }],
    ...extra,
  });

  it('centres a pill on the mean x of its users, 32 under the lowest row that holds one', () => {
    const out = layoutSkills(input([slot('s', 0, ['a', 'b'])], { bands: [{ top: 100, trunk: null }, { top: 300, trunk: null }] }));
    // users centred at 100 and 316: mean 208; the pill is 80 wide.
    expect(out.pos.s!.x).toBe(168);
    expect(out.pos.s!.y).toBe(100 + 32);
    expect(out.heights).toEqual([24, 0]);
  });

  it('moves a pill off the lane around the trunk', () => {
    const out = layoutSkills(input([slot('s', 0, ['a', 'b'])]));
    expect(out.pos.s!.x).toBe(212); // wanted 168..248 covers the trunk at 200: it moves right of the lane
  });

  it('puts a skill shared across two rows in the lower band, linked to every user with a bus 16 above it', () => {
    const out = layoutSkills(input([slot('s', 1, ['a', 'c'])]));
    expect(out.pos.s!.y).toBe(300 + 32);
    expect(out.links.map((l) => l.user).sort()).toEqual(['a', 'c']);
    const toC = out.links.find((l) => l.user === 'c')!;
    // from the pill top up to the bus (y 316), over to the node centre and up to its bottom (y 300).
    expect(toC.d.startsWith(`M${out.pos.s!.x + 40} ${out.pos.s!.y}`)).toBe(true);
    expect(toC.d).toContain('316');
    expect(toC.d.endsWith(`L${nodes.c.cx} ${nodes.c.nodeBottom}`)).toBe(true);
    const toA = out.links.find((l) => l.user === 'a')!;
    // a user in the row above is entered from below, after a clear vertical run: the last leg ends at its bottom centre.
    expect(toA.d.endsWith(`L${nodes.a.cx} ${nodes.a.nodeBottom}`)).toBe(true);
  });

  it('ends every link at the node bottom centre, climbing beside the helpers and the count label, never through them', () => {
    const out = layoutSkills(input([slot('s', 0, ['a', 'b'])], { bands: [{ top: 100, trunk: null }, { top: 300, trunk: null }] }));
    for (const [id, n] of [['a', nodes.a], ['b', nodes.b]] as const) {
      const d = out.links.find((l) => l.user === id)!.d;
      expect(d.endsWith(`L${n.cx} ${n.nodeBottom}`)).toBe(true);
      // the leg before it runs along the gap under the node, and the climb before that stays outside the node wrap.
      const pts = [...d.matchAll(/[ML]([\d.-]+) ([\d.-]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const);
      const climb = pts[pts.length - 3]!;
      expect(climb[0] < n.left || climb[0] > n.right).toBe(true);
      expect(pts[pts.length - 2]![1]).toBeGreaterThan(n.nodeBottom - 8);
    }
  });

  it('draws a link to the chief of staff node too when the skill is shared with it', () => {
    const cosNode: SkillNodeBox = { row: -1, cx: 300, left: 200, right: 400, bottom: 80, nodeBottom: 40 };
    const shared: SkillSlot = { ...slot('s', 0, ['a']), withCos: true };
    const out = layoutSkills(input([shared], { cosNode, bands: [{ top: 100, trunk: null }, { top: 300, trunk: null }] }));
    expect(out.links.map((l) => l.user).sort()).toEqual(['a', 'cos']);
    const toCos = out.links.find((l) => l.user === 'cos')!;
    expect(toCos.d.endsWith('L300 40')).toBe(true);
  });

  it('spaces the wrapped rows 12 apart and reports the band height', () => {
    const slots = Array.from({ length: 12 }, (_, i) => slot(`p${i}`, 1, ['c'], 100));
    const out = layoutSkills(input(slots, { width: 400 }));
    const ys = Array.from(new Set(Object.values(out.pos).map((p) => p.y))).sort((a, b) => a - b);
    expect(ys[1]! - ys[0]!).toBe(24 + 12);
    expect(out.heights[1]).toBe(ys.length * 24 + (ys.length - 1) * 12);
  });

  it('puts the skills only the chief of staff uses in a short row right of its node, linked to it', () => {
    const cosSlots: SkillSlot[] = [
      { key: 'x', zone: 'cos', band: 0, users: [], w: 80, h: 24 },
      { key: 'y', zone: 'cos', band: 0, users: [], w: 90, h: 24 },
    ];
    const out = layoutSkills(input(cosSlots, { cos: { right: 300, cy: 40 } }));
    expect(out.pos.x).toEqual({ x: 324, y: 28 });
    expect(out.pos.y!.x).toBe(324 + 80 + 8);
    expect(out.links.map((l) => `${l.pill}>${l.user}`)).toEqual(['x>cos', 'y>cos']);
    expect(out.links[0]!.d.startsWith('M300 40')).toBe(true);
    expect(out.links[0]!.d.endsWith('L324 40')).toBe(true);
    expect(out.heights).toEqual([0, 0]);
  });

  it('moves the chief of staff skills into the first band, unlinked, when there is no room beside it', () => {
    const cosSlots: SkillSlot[] = [{ key: 'x', zone: 'cos', band: 0, users: [], w: 80, h: 24 }];
    const out = layoutSkills(input(cosSlots, { cos: { right: 790, cy: 40 } }));
    expect(out.pos.x!.y).toBe(132);
    expect(out.links).toEqual([]);
  });
});

describe('pathOf', () => {
  it('drops repeated corners', () => {
    expect(pathOf([[0, 0], [0, 0], [10, 0]])).toBe('M0 0L10 0');
  });
});

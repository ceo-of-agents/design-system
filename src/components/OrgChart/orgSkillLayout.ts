// Where the skill pills of the org chart go and how their links run. A pure function of measured boxes: the component measures
// the nodes, the pills and the band spacers, calls `layoutSkills` and draws what it returns. All numbers are px, relative to the
// top-left of the chart stage.

/** A skill pill, "+n" pill or "more skills" pill to place. */
export interface SkillSlot {
  key: string;
  /** `cos`: the short row right of the chief of staff node. `band`: under a row of departments. */
  zone: 'cos' | 'band';
  /** Band zone: the index of the lowest row of departments that holds one of its users. */
  band: number;
  /** Department ids a link runs to (the chief of staff never has a link from a shared pill; cos-zone slots link to the chief of staff). */
  users: string[];
  /** The chief of staff uses this skill too although the pill sits under a department: draw a link to the chief of staff node as well. */
  withCos?: boolean;
  /** Measured size of the pill. */
  w: number;
  h: number;
}

export interface SkillNodeBox {
  /** Row of departments the node sits in (0 is the first). */
  row: number;
  /** Centre x of the node. */
  cx: number;
  /** Left and right edge of the node wrap (the node and its helpers and count label). */
  left: number;
  right: number;
  /** Bottom of the node wrap: the bottom edge of the count label (the helper chips and the count label sit under the node). */
  bottom: number;
  /** Bottom edge of the node itself: where a link ends, at its centre x. */
  nodeBottom: number;
}

export interface SkillLayoutInput {
  /** Width of the stage. */
  width: number;
  slots: SkillSlot[];
  /** Departments by id. */
  nodes: Record<string, SkillNodeBox>;
  /** The chief of staff node: right edge and vertical centre (the cos-zone pills sit right of it). */
  cos?: { right: number; cy: number };
  /** The chief of staff node as a link target (row -1, above the first row of departments). */
  cosNode?: SkillNodeBox;
  /** Per band: y of the bottom of the row's lowest count label, and x of the trunk to the next row (null in the last band). */
  bands: Array<{ top: number; trunk: number | null }>;
  /** Pill gap, gap between wrapped rows, band gap below the count labels, bus above the band, lane kept clear around the trunk. */
  pillGap: number;
  rowGap: number;
  bandGap: number;
  busAbove: number;
  lane: number;
  /** Gap between the chief of staff node and its row, and between rows of that block. */
  cosGap: number;
  cosRowGap: number;
}

export interface PlacedSkill {
  x: number;
  y: number;
}

export interface SkillLinkPath {
  id: string;
  pill: string;
  user: string;
  d: string;
}

export interface SkillLayoutOut {
  pos: Record<string, PlacedSkill>;
  /** Height each band needs under its row's count labels, without the band gap (0 for an empty band). */
  heights: number[];
  links: SkillLinkPath[];
}

const f = (n: number): string => String(Math.round(n * 100) / 100);

/** A path through the given corners; a repeated corner is dropped. */
export function pathOf(points: ReadonlyArray<readonly [number, number]>): string {
  const out: Array<readonly [number, number]> = [];
  for (const p of points) {
    const last = out[out.length - 1];
    if (!last || last[0] !== p[0] || last[1] !== p[1]) out.push(p);
  }
  return out.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`).join('');
}

export interface FlowItem {
  key: string;
  /** Wanted centre x; `null` goes last. */
  want: number | null;
  w: number;
}

/**
 * Pills in one band: sorted by wanted centre, each centred on it, pushed right of the one before with `gap`, and wrapped to a
 * new row when the row is full. A pill never overlaps the lane around `trunk`: it moves to the nearer side.
 */
export function placeBand(items: FlowItem[], width: number, gap: number, trunk: number | null, lane: number): Record<string, { x: number; row: number }> {
  const sorted = items.map((it, i) => ({ it, i })).sort((a, b) => (a.it.want ?? Infinity) - (b.it.want ?? Infinity) || a.i - b.i);
  const out: Record<string, { x: number; row: number }> = {};
  let row = 0;
  let cursor = 0;
  let count = 0;
  const fit = (it: FlowItem, from: number): number => {
    let x = it.want === null ? from : Math.max(Math.min(it.want - it.w / 2, width - it.w), from);
    if (trunk !== null && x < trunk + lane && x + it.w > trunk - lane) {
      const left = trunk - lane - it.w;
      const right = trunk + lane;
      x = left >= from && x - left <= right - x ? left : right;
    }
    return x;
  };
  for (const { it } of sorted) {
    let x = fit(it, cursor);
    if (count > 0 && x + it.w > width) {
      row += 1;
      cursor = 0;
      count = 0;
      x = fit(it, 0);
    }
    out[it.key] = { x, row };
    cursor = x + it.w + gap;
    count += 1;
  }
  return out;
}

/** The x nearest to `want` that no blocked interval covers, within `[lo, hi]`. */
export function freeX(blocked: Array<[number, number]>, want: number, lo: number, hi: number): number {
  const merged: Array<[number, number]> = [];
  for (const [a, b] of [...blocked].sort((p, q) => p[0] - q[0])) {
    const last = merged[merged.length - 1];
    if (last && a <= last[1]) last[1] = Math.max(last[1], b);
    else merged.push([a, b]);
  }
  let best = Infinity;
  let cursor = lo;
  const consider = (a: number, b: number): void => {
    if (b < a) return;
    const x = Math.min(b, Math.max(a, want));
    if (Math.abs(x - want) < Math.abs(best - want)) best = x;
  };
  for (const [a, b] of merged) {
    consider(cursor, a - 0.5);
    cursor = Math.max(cursor, b + 0.5);
  }
  consider(cursor, hi);
  return best === Infinity ? hi : best;
}

/** Clearance kept between a vertical run and a pill or node beside it. */
const CLEAR = 4;
/** Height above the node's bottom edge of the horizontal leg into the node: inside the gap between the node and its helpers. */
const ENTRY = 2;

/** Places every slot and routes its links. */
export function layoutSkills(input: SkillLayoutInput): SkillLayoutOut {
  const { width, nodes, bands } = input;
  const pos: Record<string, PlacedSkill> = {};
  const links: SkillLinkPath[] = [];
  const heights = bands.map(() => 0);
  const bandSlots: SkillSlot[] = input.slots.filter((s) => s.zone === 'band');
  const cosSlots = input.slots.filter((s) => s.zone === 'cos');
  const lastBand = Math.max(bands.length - 1, 0);

  // The chief of staff's own skills: a short row right of its node, wrapped when there is no more room.
  let cosPlaced = false;
  const cosBox = input.cos;
  if (cosSlots.length > 0 && cosBox) {
    const blockX = cosBox.right + input.cosGap;
    const room = width - blockX;
    if (room >= Math.min(...cosSlots.map((s) => s.w))) {
      cosPlaced = true;
      const rows: Array<{ slots: SkillSlot[]; width: number }> = [];
      for (const s of cosSlots) {
        const row = rows[rows.length - 1];
        if (row && row.width + input.pillGap + s.w <= room) {
          row.slots.push(s);
          row.width += input.pillGap + s.w;
        } else rows.push({ slots: [s], width: s.w });
      }
      const h = Math.max(...cosSlots.map((s) => s.h));
      const total = rows.length * h + (rows.length - 1) * input.cosRowGap;
      const top = cosBox.cy - total / 2;
      const startX = cosBox.right;
      const busX = blockX - input.cosGap / 3;
      rows.forEach((row, r) => {
        let x = blockX;
        const y = top + r * (h + input.cosRowGap);
        for (const s of row.slots) {
          pos[s.key] = { x, y };
          const py = y + s.h / 2;
          links.push({
            id: `${s.key}:cos`,
            pill: s.key,
            user: 'cos',
            d: pathOf([[startX, cosBox.cy], [busX, cosBox.cy], [busX, py], [x, py]]),
          });
          x += s.w + input.pillGap;
        }
      });
    }
  }
  // No room beside the chief of staff: its skills join the first band (no link).
  if (!cosPlaced) cosSlots.forEach((s) => bandSlots.push({ ...s, band: 0, users: [] }));

  const byBand = new Map<number, SkillSlot[]>();
  for (const s of bandSlots) {
    const b = Math.min(Math.max(s.band, 0), lastBand);
    byBand.set(b, [...(byBand.get(b) ?? []), s]);
  }
  const rowsOf: Record<string, number> = {};
  const bandOf: Record<string, number> = {};
  byBand.forEach((list, b) => {
    const spec = bands[b];
    if (!spec) return;
    const h = Math.max(...list.map((s) => s.h));
    const wants = list.map((s) => {
      const xs = s.users.map((u) => nodes[u]?.cx).filter((x): x is number => x !== undefined);
      return { key: s.key, w: s.w, want: xs.length > 0 ? xs.reduce((a, c) => a + c, 0) / xs.length : null };
    });
    const placed = placeBand(wants, width, input.pillGap, spec.trunk, input.lane);
    const rows = Math.max(...Object.values(placed).map((p) => p.row)) + 1;
    heights[b] = rows * h + (rows - 1) * input.rowGap;
    const top = spec.top + input.bandGap;
    list.forEach((s) => {
      const p = placed[s.key]!;
      pos[s.key] = { x: p.x, y: top + p.row * (h + input.rowGap) };
      rowsOf[s.key] = p.row;
      bandOf[s.key] = b;
    });
  });

  // Links from each pill's top up to a shared bus under the row, then up to the bottom centre of each user node.
  for (const s of bandSlots) {
    const b = bandOf[s.key];
    const at = pos[s.key];
    const spec = b === undefined ? undefined : bands[b];
    if (b === undefined || !at || !spec) continue;
    const busY = spec.top + input.bandGap - input.busAbove;
    const centre = at.x + s.w / 2;
    const above: Array<[number, number]> = bandSlots
      .filter((q) => bandOf[q.key] === b && (rowsOf[q.key] ?? 0) < (rowsOf[s.key] ?? 0))
      .map((q) => [pos[q.key]!.x - CLEAR, pos[q.key]!.x + q.w + CLEAR]);
    const climb = (rowsOf[s.key] ?? 0) === 0 ? centre : freeX(above, centre, 0, width);
    const targets: Array<[string, SkillNodeBox | undefined]> = s.users.map((id) => [id, nodes[id]]);
    if (s.withCos) targets.push(['cos', input.cosNode]);
    for (const [id, n] of targets) {
      if (!n) continue;
      const pts: Array<[number, number]> = [[centre, at.y]];
      if (climb !== centre) pts.push([centre, at.y - input.rowGap / 2], [climb, at.y - input.rowGap / 2]);
      pts.push([climb, busY]);
      // A link ends at the node's bottom centre. The helper chips and the count label hang under that point, so the link climbs
      // beside them, through a gap of the rows between, and goes in along the gap just under the node.
      const blocked: Array<[number, number]> = [];
      const others = [...Object.values(nodes), ...(input.cosNode ? [input.cosNode] : [])];
      others.forEach((o) => {
        if (o.row >= n.row && o.row <= b) blocked.push([o.left - CLEAR, o.right + CLEAR]);
      });
      for (const q of bandSlots) {
        const qb = bandOf[q.key];
        if (qb !== undefined && qb >= n.row && qb < b && pos[q.key]) blocked.push([pos[q.key]!.x - CLEAR, pos[q.key]!.x + q.w + CLEAR]);
      }
      for (let k = Math.max(n.row, 0); k <= b; k += 1) {
        const t = bands[k]?.trunk;
        if (t !== null && t !== undefined) blocked.push([t - input.lane / 2, t + input.lane / 2]);
      }
      const lane = freeX(blocked, n.cx, 0, width);
      const yh = n.nodeBottom + ENTRY;
      pts.push([lane, busY], [lane, yh], [n.cx, yh], [n.cx, n.nodeBottom]);
      links.push({ id: `${s.key}:${id}`, pill: s.key, user: id, d: pathOf(pts) });
    }
  }
  return { pos, heights, links };
}

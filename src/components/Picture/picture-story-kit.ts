/* Stories and tests only: small drawn pictures as data addresses, so no files are needed. */
import type { PictureTileProps } from './PictureTile';

const ink = '#E2E8F0';
const dim = '#64748B';
const accent = '#38BDF8';
const panel = '#1E293B';
const black = '#111111';

const address = (width: number, height: number, body: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`,
  )}`;

const fill = (colour: string) => `<rect width="100%" height="100%" fill="${colour}"/>`;

/** A bar chart with its own background. */
function chart(width: number, height: number): string {
  const bars = [0.35, 0.45, 0.4, 0.6, 0.72, 0.9];
  const step = width / (bars.length + 1);
  return address(
    width,
    height,
    fill(panel) +
      bars
        .map((value, i) => {
          const h = value * (height * 0.8);
          return `<rect x="${step * (i + 0.6)}" y="${height * 0.9 - h}" width="${step * 0.7}" height="${h}" rx="3" fill="${i === bars.length - 1 ? accent : dim}"/>`;
        })
        .join(''),
  );
}

/** A row of numbered stops, for very wide and very tall pictures. */
function stops(width: number, height: number): string {
  const across = width > height;
  const long = across ? width : height;
  const short = across ? height : width;
  const marks = Array.from({ length: 8 }, (_, i) => {
    const at = (long / 8) * (i + 0.5);
    const [x, y] = across ? [at, short / 2] : [short / 2, at];
    return `<circle cx="${x}" cy="${y}" r="${short * 0.3}" fill="${dim}"/><text x="${x}" y="${y + short * 0.1}" font-family="sans-serif" font-size="${short * 0.3}" text-anchor="middle" fill="${ink}">${i + 1}</text>`;
  });
  return address(width, height, fill(panel) + marks.join(''));
}

/** A shape with no background, in one plain colour. */
const circleMark = (size: number, colour: string) =>
  address(
    size,
    size,
    `<circle cx="${size / 2}" cy="${size / 2}" r="${size * 0.34}" fill="none" stroke="${colour}" stroke-width="${size * 0.12}" stroke-dasharray="${size * 1.7} ${size * 0.5}"/>`,
  );

export const pictureSrc = {
  chart: chart(960, 600),
  wide: stops(2000, 200),
  tall: stops(200, 1000),
  small: address(32, 32, `${fill(panel)}<circle cx="16" cy="16" r="10" fill="${accent}"/>`),
  darkMark: circleMark(400, black),
  lightMark: circleMark(400, '#F8FAFC'),
};

export const sample = (over: Partial<PictureTileProps> = {}): PictureTileProps => ({
  name: 'Orders by month',
  description: 'Orders by month, from 120 in July to 310 in December',
  src: pictureSrc.chart,
  width: 960,
  height: 600,
  scalable: true,
  openLabel: `Open ${over.name ?? 'Orders by month'}`,
  onOpen: () => undefined,
  moreLabel: `More actions for ${over.name ?? 'Orders by month'}`,
  menuItems: [
    { id: 'save', label: 'Save a copy…', icon: 'download' },
    { id: 'reveal', label: 'Show in folder', icon: 'folder-open' },
  ],
  ...over,
});

/* One drawing per name of a group, on a 400 by 300 panel with its centre at 200,150. */
const line = (d: string, colour = ink) =>
  `<path d="${d}" fill="none" stroke="${colour}" stroke-width="20" stroke-linecap="round"/>`;
const ring = (r: number, more = '') =>
  `<circle cx="200" cy="150" r="${r}" fill="none" stroke="${ink}" stroke-width="20" ${more}/>`;
const dot = (r: number, colour: string) => `<circle cx="200" cy="150" r="${r}" fill="${colour}"/>`;

const drawings: [name: string, body: string][] = [
  ['Open circle', line('M264 86A90 90 0 1 0 290 150')],
  ['Closed circle', ring(90)],
  ['Two arcs', line('M110 130A92 92 0 0 1 290 130') + line('M290 170A92 92 0 0 1 110 170', accent)],
  ['Dotted ring', ring(90, 'stroke-linecap="round" stroke-dasharray="0 47.12"')],
  ['Half moon', `<path d="M200 50A100 100 0 0 1 200 250Z" fill="${ink}"/>${ring(90)}`],
  ['Target', ring(100) + ring(55) + dot(20, accent)],
  ['Spiral', line('M200 150a15 15 0 0 1 30 0a30 30 0 0 1-60 0a45 45 0 0 1 90 0a60 60 0 0 1-120 0a75 75 0 0 1 150 0a90 90 0 0 1-180 0')],
  ['Split ring', line('M180 62A90 90 0 0 0 180 238') + line('M220 62A90 90 0 0 1 220 238', accent)],
];

/** `count` numbered pictures for a group. */
export const numbered = (count: number): (PictureTileProps & { id: string })[] =>
  Array.from({ length: count }, (_, i) => {
    const [mark, body] = drawings[i % drawings.length]!;
    const name = count > 1 ? `${i + 1}. ${mark}` : mark;
    const src = address(400, 300, fill(panel) + body);
    return { id: `p${i}`, ...sample({ name, description: `Proposal ${i + 1}: ${mark}`, src, width: 400, height: 300 }) };
  });

export const groupLabels = (count: number) => ({
  label: `${count} pictures`,
  getShowMoreLabel: (n: number) => `Show ${n} more`,
});

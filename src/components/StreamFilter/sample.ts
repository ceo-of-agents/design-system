import { streamColorNames } from '../../stream-colors';
import type { StreamFilterNone, StreamFilterStream } from './StreamFilter';

const names = ['Beta launch', 'Holiday website launch', 'Hiring', 'Office move', 'Spring newsletter', 'Customer interviews', 'Supplier contracts', 'Price list', 'Partner event', 'Support inbox'];
const counts = [2, 1, 1, 1, 1, 1, 1, 1, 1, 1];

/** Story and test data: the first six have a color, the rest are neutral. */
export const sampleStreams = (length: number, labels: readonly string[] = names): StreamFilterStream[] =>
  labels.slice(0, length).map((label, index) => ({ id: `s${index + 1}`, label, count: counts[index] ?? 1, color: streamColorNames[index] }));

export const italianNames = ['Rinnovo del contratto con i fornitori di zona', 'Lancio della versione beta', ...names.slice(2)];

export const sampleNone: StreamFilterNone = { id: 'none', label: 'No stream', count: 1 };

export const sampleWords = {
  label: 'Filter by stream',
  allLabel: 'All',
  moreText: (hidden: number, on: number) => (on ? `+${hidden}, ${on} on` : `+${hidden}`),
  moreLabel: (hidden: number, on: number) => `Show ${hidden} more streams${on ? `, ${on} on` : ''}`,
};

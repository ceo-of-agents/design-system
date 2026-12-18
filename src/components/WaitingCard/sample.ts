import type { WaitingCardLabels } from './WaitingCard';

/** Neutral sample copy for stories and tests. */
export const sampleLabels: WaitingCardLabels = {
  approve: 'Approve',
  decline: 'Decline',
  done: 'Done',
  answer: 'Answer',
  reply: 'Reply',
  undo: 'Undo',
  showMore: 'Show more',
  showLess: 'Show less',
  moreOptions: 'More options',
  fewerOptions: 'Fewer options',
  approving: 'Approving…',
  declining: 'Declining…',
  markingDone: 'Marking done…',
  sendingOption: (key) => `Sending option ${key}…`,
  sentTo: 'Sent to Sam',
  optionButton: (key) => `Option ${key}`,
  itemsBelow: (count) => (count === 1 ? '1 item below' : `${count} items below`),
  itemsUnder: (title) => `Items under ${title}`,
};

import type { FocusItem, FocusViewLabels } from './FocusView';

/** Neutral sample copy for stories and tests. */
export const sampleLabels: FocusViewLabels = {
  title: 'Waiting on you',
  dialogLabel: 'Waiting on you, focus view',
  back: 'Back to app',
  previous: 'Previous item',
  next: 'Next item',
  approve: 'Approve',
  decline: 'Decline',
  done: 'Done',
  answer: 'Answer',
  reply: 'Reply',
  undo: 'Undo',
  close: 'Close',
  hint: 'Left and right arrows to move, Esc to close',
  empty: 'Nothing waiting on you',
  position: (index, count) => `${index} of ${count}`,
  slideName: (index, count, title) => `${index} of ${count}: ${title}`,
  // Urgency is said only when it is high or low: a normal item leaves it out.
  announce: (index, count, item) =>
    `${index} of ${count}. ${[item.kindLabel, item.title, item.urgency === 'high' || item.urgency === 'low' ? item.urgencyLabel : undefined].filter(Boolean).join(', ')}.`,
  pending: (action, item) => {
    const verb = action.type === 'approve' ? 'Approving' : action.type === 'decline' ? 'Declining' : action.type === 'done' ? 'Marking done' : `Sending option ${action.key}`;
    return `${verb} ${item.title}…`;
  },
  pendingAnnounce: (action, item) => {
    const verb = action.type === 'approve' ? 'Approving' : action.type === 'decline' ? 'Declining' : action.type === 'done' ? 'Marking done' : `Sending option ${action.key}`;
    return `${verb} ${item.title}. Undo available.`;
  },
  sent: 'Sent to Sam',
};

export const sampleItems: FocusItem[] = [
  {
    id: 'a',
    kind: 'approve',
    kindLabel: 'Approve',
    title: 'Approve the launch copy',
    urgency: 'high',
    urgencyLabel: 'High',
    avatar: { name: 'Research', kind: 'department' },
    slotLabel: 'Waiting since 12 Dec, 3 d',
    text: 'The draft of the launch note is ready for a last read before it goes out.',
    status: 'Status: ready for review',
    links: [
      { label: 'PR #4', kind: 'pr', url: 'https://example.com/pull/4' },
      { label: 'Issue #12', kind: 'issue', url: 'https://example.com/issues/12' },
      { label: 'launch-note.md', kind: 'file', url: 'file:///launch-note.md' },
      { label: 'drafts', kind: 'folder', url: 'file:///drafts' },
      { label: 'Release page', url: 'https://example.com/release' },
    ],
  },
  {
    id: 'b',
    kind: 'decide',
    kindLabel: 'Decide',
    title: 'Pick a launch date',
    avatar: { name: 'Sam', kind: 'cos' },
    slotLabel: 'Due 20 Jan',
    text: 'Two dates fit the team calendar.',
    options: [
      { key: 'A', label: 'Friday 17 January' },
      { key: 'B', label: 'Monday 20 January' },
    ],
    recommendedKey: 'A',
    recommendedLabel: 'Recommended',
    optionsLabel: 'Options for Pick a launch date',
    decision: {
      contextHeading: 'Context',
      context: 'The team is back on Monday 6 January.',
      optionsHeading: 'Options',
      recommendationHeading: 'Recommendation',
      recommendation: 'Friday leaves a weekend of margin.',
      proposedBy: 'Proposed by Sam',
      escalatedLabel: 'Holding',
    },
  },
  {
    id: 'c',
    kind: 'task',
    kindLabel: 'Your task',
    title: 'Send the weekly note',
    urgency: 'low',
    urgencyLabel: 'Low',
    avatar: { name: 'Sam', kind: 'cos' },
    slotLabel: 'today',
    text: 'Reply to the partner thread.',
  },
];

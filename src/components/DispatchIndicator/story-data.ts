import type { ProcessLineItem } from '../ProcessLine/ProcessLine';
import type { DispatchItem } from './DispatchIndicator';

/** Story words; `longer` makes each about 30% longer, as a translation may be. */
export const same = (text: string) => text;
export const longer = (text: string) => {
  let out = text;
  for (const word of 'and some more words for the test of a longer text'.split(' ')) {
    if (out.length >= text.length * 1.3) break;
    out += ` ${word}`;
  }
  return out;
};

export const helper = (w: (t: string) => string, id: string, kind: 'worker' | 'reader', title: string, time: string, model = 'Sonnet'): ProcessLineItem => ({
  id,
  kind,
  kindLabel: w(kind === 'worker' ? 'Worker' : 'Reader'),
  title: w(title),
  model,
  fullModel: `${model} 5`,
  time,
  now: w('Now: running the tests'),
});

export const otherHelper = (w: (t: string) => string, id: string, title: string, time: string): ProcessLineItem => ({
  id,
  kind: 'other',
  kindLabel: 'translator',
  agentName: 'translator',
  title: w(title),
  model: 'Sonnet',
  fullModel: 'Sonnet 5',
  time,
  now: w('Now: waiting for the checks to finish'),
});

/** Four runs of one department with two helpers each. */
export const runs = (w: (t: string) => string): DispatchItem[] =>
  [
    ['Fix the images in the long answers', '20 min', 'Fix the size of the images', 'Read the rules for images'],
    ['Prepare the texts of the price page', '4 min 10 s', 'Write the new price table', 'Compare the texts of today'],
    ['Check the links of the site', '2 min 5 s', 'Follow the links of the menu', 'Read the last report'],
    ['Tidy up the frequent questions', '1 min 12 s', 'Merge the questions that repeat', 'Read the questions from customers'],
  ].map(([title, time, first, second], i) => ({
    id: `run-${i}`,
    state: 'working',
    stateLabel: w('Working'),
    description: w(title!),
    time,
    now: w('Now: reading the last report'),
    helpersLabel: w('Helpers of this task'),
    helpersCount: w('2 helpers'),
    helpers: [helper(w, `${i}a`, 'worker', first!, '26 s'), helper(w, `${i}b`, 'reader', second!, '1 min 4 s', i === 1 ? 'Haiku' : 'Sonnet')],
  }));

/** The helpers of the chief of staff: first level lines, with a mark. */
export const own = (w: (t: string) => string, count: number): DispatchItem[] =>
  (
    [
      ['reader', 'Read the notes of December', 'working', 'Working'],
      ['worker', 'Update the summary', 'working', 'Working'],
      ['worker', 'Draft the reply to the accountant', 'working', 'Working'],
      ['reader', 'Look for the signed offer', 'working', 'Working'],
    ] as const
  )
    .slice(0, count)
    .map(([kind, title, state, label], i) => ({
      id: `own-${i}`,
      state,
      stateLabel: w(label),
      description: w(title),
      kind,
      kindLabel: w(kind === 'worker' ? 'Worker' : 'Reader'),
      model: 'Sonnet',
      fullModel: 'Sonnet 5',
      time: '32 s',
    }));

export type TrialEnd = 'running' | 'passed' | 'failed' | 'stopped' | 'impossible';

const trialEnds = {
  running: ['working', 'On trial', '40 s'],
  passed: ['done', 'Trial done', '1 min 20 s'],
  failed: ['failed', 'Trial failed', undefined],
  stopped: ['stopped', 'Trial stopped', undefined],
  impossible: ['unknown', 'Could not be tried', undefined],
} as const;

/** A scheduled task on trial: a line with the clock. */
export const trial = (w: (t: string) => string, end: TrialEnd): DispatchItem => {
  const [state, label, time] = trialEnds[end];
  const title = w(end === 'running' ? 'Morning summary' : `Morning summary, ${end}`);
  return {
    id: `trial-${end}`,
    state,
    stateLabel: w(label),
    description: title,
    kind: 'scheduled',
    kindLabel: w('Scheduled task'),
    time,
    tooltip: w('Scheduled task on trial, on this computer'),
    ariaLabel: `${title}. ${w('Scheduled task on trial')}`,
  };
};

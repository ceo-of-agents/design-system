import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { Dot } from '../../src/components/Badge/Badge';
import { flat, Page } from './helpers';
import type { Flat } from './helpers';

const easings = flat(tokens.motion.easing, ['motion', 'easing']);
const durations = flat(tokens.motion.duration, ['motion', 'duration']);
const groups: { title: string; rows: Flat[] }[] = [
  { title: 'Durations', rows: durations },
  { title: 'Delay', rows: flat(tokens.motion.delay, ['motion', 'delay']) },
  { title: 'Scales', rows: flat(tokens.motion.scale, ['motion', 'scale']) },
  { title: 'Distances', rows: flat(tokens.motion.distance, ['motion', 'distance']) },
  { title: 'Halo opacity', rows: flat(tokens.opacity.halo, ['opacity', 'halo']) },
  { title: 'Stream', rows: flat(tokens.motion.stream, ['motion', 'stream']) },
  { title: 'Stagger', rows: flat(tokens.motion.stagger, ['motion', 'stagger']) },
];

function TokenRows({ rows }: { rows: Flat[] }) {
  return (
    <div>
      {rows.map(({ name, leaf }) => (
        <div key={name} className="fd-row">
          <div className="fd-code">{name}</div>
          <div className="fd-meta">{leaf.value}</div>
        </div>
      ))}
    </div>
  );
}

function Motion() {
  const [on, setOn] = useState(false);
  const [duration, setDuration] = useState('base');
  const [run, setRun] = useState(0);
  const base = durations.find((d) => d.name.endsWith(duration));
  return (
    <Page title="Motion" lede="Motion answers an action, and live work moves on one shared rhythm (motion.duration.loop). Everything else stays still.">
      <p className="fd-meta">
        Reduced motion: turn on your system's reduce-motion setting (or emulate prefers-reduced-motion in the browser dev tools); every
        transition becomes instant or a one-frame fade and every loop stops.
      </p>
      {groups.map(({ title, rows }) => (
        <section key={title}>
          <h2>{title}</h2>
          <TokenRows rows={rows} />
        </section>
      ))}
      <h2>Easings</h2>
      <p className="fd-meta">Pick a duration, then press the button to move each dot.</p>
      <div className="fd-flex">
        <select value={duration} onChange={(e) => setDuration(e.target.value)} aria-label="Duration">
          {durations.map(({ name }) => (
            <option key={name} value={name.split('.').pop()}>
              {name}
            </option>
          ))}
        </select>
        <button type="button" className="fd-button" onClick={() => setOn((v) => !v)}>
          Move
        </button>
      </div>
      {easings.map(({ name, leaf }) => (
        <div key={name} className="fd-row">
          <div>
            <div className="fd-code">{name}</div>
            <div className="fd-meta">{leaf.value}</div>
          </div>
          <div className="fd-track" data-on={on}>
            <div className="fd-dot" style={{ transitionDuration: base?.leaf.var, transitionTimingFunction: leaf.var }} />
          </div>
        </div>
      ))}
      <h2>Live samples</h2>
      <div className="fd-flex">
        <button type="button" className="fd-button" onClick={() => setRun((n) => n + 1)}>
          Replay
        </button>
        <button type="button" className="fd-button ds-pressable">
          Press me
        </button>
      </div>
      <div className="fd-row">
        <div className="fd-code">Halo dot</div>
        <Dot live label="Working" />
      </div>
      <div className="fd-row">
        <div className="fd-code">Shimmer text</div>
        <span className="ds-shimmer-text">Reading the brief</span>
      </div>
      <div className="fd-row">
        <div className="fd-code">Skeleton band</div>
        <div className="ds-skeleton-shimmer" style={{ width: '100%', height: 'var(--size-control-sm)', borderRadius: 'var(--radius-capsule)' }} />
      </div>
      <div className="fd-row">
        <div className="fd-code">Enter</div>
        <div key={`enter-${run}`} className="ds-enter fd-meta">
          A row slides in
        </div>
      </div>
      <div className="fd-row">
        <div className="fd-code">Pop</div>
        <div key={`pop-${run}`} className="ds-pop">
          <Dot label="Done" />
        </div>
      </div>
      <div className="fd-row">
        <div className="fd-code">Draw</div>
        <svg key={`draw-${run}`} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path className="ds-draw" pathLength="1" d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
    </Page>
  );
}

const meta: Meta<typeof Motion> = { title: 'Foundations/Motion', component: Motion, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Tokens: StoryObj<typeof Motion> = {};

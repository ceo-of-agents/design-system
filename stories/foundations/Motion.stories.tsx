import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

const easings = flat(tokens.motion.easing, ['motion', 'easing']);
const durations = flat(tokens.motion.duration, ['motion', 'duration']);

function Motion() {
  const [on, setOn] = useState(false);
  const [duration, setDuration] = useState('base');
  const base = durations.find((d) => d.name.endsWith(duration));
  return (
    <Page title="Motion" lede="Motion answers an action; nothing animates on its own except the spinner. With reduced motion, every transition becomes a one-frame change.">
      <h2>Durations</h2>
      <div>
        {durations.map(({ name, leaf }) => (
          <div key={name} className="fd-row">
            <div className="fd-code">{name}</div>
            <div className="fd-meta">{leaf.value}</div>
          </div>
        ))}
      </div>
      <h2>Curves</h2>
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
      <h2>Distances</h2>
      {flat(tokens.motion.distance, ['motion', 'distance']).map(({ name, leaf }) => (
        <div key={name} className="fd-row">
          <div className="fd-code">{name}</div>
          <div className="fd-meta">{leaf.value}</div>
        </div>
      ))}
    </Page>
  );
}

const meta: Meta<typeof Motion> = { title: 'Foundations/Motion', component: Motion, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Tokens: StoryObj<typeof Motion> = {};

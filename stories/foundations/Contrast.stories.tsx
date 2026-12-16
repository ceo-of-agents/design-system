import type { Meta, StoryObj } from '@storybook/react';
import { measure, requiredPairs } from '../../src';
import { Page } from './helpers';

function Contrast() {
  return (
    <Page title="Contrast" lede="WCAG 2.x contrast of the pairs the system promises, measured live from the tokens in both themes. A row below its minimum fails the build.">
      <table className="fd-table">
        <thead>
          <tr>
            <th>Foreground</th>
            <th>Background</th>
            <th>Minimum</th>
            <th>Light</th>
            <th>Dark</th>
          </tr>
        </thead>
        <tbody>
          {requiredPairs.map((p) => (
            <tr key={`${p.foreground}-${p.background}`}>
              <td className="fd-code">{p.foreground}</td>
              <td className="fd-code">{p.background}</td>
              <td className="fd-num">{p.min}:1</td>
              {(['light', 'dark'] as const).map((theme) => {
                const ratio = measure(p, theme);
                const ok = ratio >= p.min;
                return (
                  <td key={theme} className="fd-num">
                    {ratio.toFixed(2)}:1 <span className={ok ? 'fd-pass' : 'fd-fail'}>{ok ? 'Pass' : 'Fail'}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Page>
  );
}

const meta: Meta<typeof Contrast> = { title: 'Foundations/Contrast', component: Contrast, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Pairs: StoryObj<typeof Contrast> = {};

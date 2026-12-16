import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

function Spacing() {
  return (
    <Page title="Spacing" lede="A 4 px grid. Whitespace comes before lines: separate with space first, a border second.">
      {flat(tokens.space, ['space']).map(({ name, leaf }) => (
        <div key={name} className="fd-row">
          <div>
            <div className="fd-code">{name}</div>
            <div className="fd-meta">{leaf.light}</div>
          </div>
          <div className="fd-bar" style={{ width: leaf.var }} />
        </div>
      ))}
    </Page>
  );
}

const meta: Meta<typeof Spacing> = { title: 'Foundations/Spacing', component: Spacing, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Scale: StoryObj<typeof Spacing> = {};

import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

function Radii() {
  return (
    <Page title="Radii" lede="Radii follow the role and stay concentric: inner radius is outer radius minus padding.">
      <div className="fd-flex">
        {flat(tokens.radius, ['radius']).map(({ name, leaf }) => (
          <div key={name}>
            <div className="fd-tile" style={{ borderRadius: leaf.var }}>
              {leaf.light}
            </div>
            <div className="fd-swatch-label fd-code">{name}</div>
          </div>
        ))}
      </div>
    </Page>
  );
}

const meta: Meta<typeof Radii> = { title: 'Foundations/Radii', component: Radii, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Scale: StoryObj<typeof Radii> = {};

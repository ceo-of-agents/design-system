import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

function Elevation() {
  return (
    <Page title="Elevation" lede="Content casts no shadow. Only overlays do: small for tooltips, popovers and menus; large for dialogs and toasts.">
      <div className="fd-flex">
        {flat(tokens.shadow, ['shadow']).map(({ name, leaf }) => (
          <div key={name}>
            <div className="fd-surface" style={{ boxShadow: leaf.var }}>
              {name}
            </div>
          </div>
        ))}
      </div>
    </Page>
  );
}

const meta: Meta<typeof Elevation> = { title: 'Foundations/Elevation', component: Elevation, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Shadows: StoryObj<typeof Elevation> = {};

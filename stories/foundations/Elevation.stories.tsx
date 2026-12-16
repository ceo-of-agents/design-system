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
            <div className="fd-swatch-label fd-meta">light and dark values differ</div>
          </div>
        ))}
      </div>
      <div className="fd-flex" data-theme="dark" style={{ marginTop: tokens.space['24'].var, padding: tokens.space['24'].var, background: tokens.color.bg.page.var }}>
        {flat(tokens.shadow, ['shadow']).map(({ name, leaf }) => (
          <div key={name} className="fd-surface" style={{ boxShadow: leaf.var, color: tokens.color.text.primary.var }}>
            {name} (dark)
          </div>
        ))}
      </div>
    </Page>
  );
}

const meta: Meta<typeof Elevation> = { title: 'Foundations/Elevation', component: Elevation, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Shadows: StoryObj<typeof Elevation> = {};

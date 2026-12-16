import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

const groups = Object.entries(tokens.color).map(([group, node]) => ({ group, items: flat(node, ['color', group]) }));

function Colours() {
  return (
    <Page
      title="Colours"
      lede="Semantic colour tokens, each shown in the light and the dark theme. Components use these names only; primitive scales are never referenced directly."
    >
      {groups.map(({ group, items }) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="fd-grid">
            {items.map(({ name, leaf }) => (
              <div key={name} className="fd-swatch-card">
                <div className="fd-name">{name}</div>
                <div className="fd-themes">
                  {(['light', 'dark'] as const).map((theme) => (
                    <div key={theme} className="fd-pane" data-theme={theme}>
                      <div className="fd-swatch" style={{ background: leaf.var }} />
                      <div className="fd-swatch-label">{theme}</div>
                      <div className="fd-swatch-value">{leaf[theme]}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </Page>
  );
}

const meta: Meta<typeof Colours> = { title: 'Foundations/Colours', component: Colours };
export default meta;
export const Semantic: StoryObj<typeof Colours> = {};

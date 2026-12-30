import type { Meta, StoryObj } from '@storybook/react';
import { streamColorNames } from '../../src/stream-colors';
import { tokens } from '../../src/tokens';
import { flat, Page } from './helpers';

const looks = ['neutral', 'steel', 'silver', 'blue', 'navy', 'pink', 'fuchsia', 'plum', 'lime', 'moss'] as const;

const groups = Object.entries(tokens.color).map(([group, node]) => ({ group, items: flat(node, ['color', group]) }));

function Colours() {
  return (
    <Page
      title="Colours"
      lede="Semantic colour tokens, each shown with its value. Components use these names only; primitive scales are never referenced directly."
    >
      <section>
        <h2>Department looks</h2>
        <p className="fd-meta">
          Identity, not meaning. A look fills only a department tile and its glyph, always with the avatar border. Never text, dots,
          borders or backgrounds.
        </p>
        <div className="fd-grid">
          {looks.map((name) => (
            <div key={name} className="fd-swatch-card">
              <div className="fd-name">look.{name}</div>
              <div className="fd-pane">
                <div
                  className="fd-look-tile"
                  style={{ background: tokens.color.look[name].bg.var, color: tokens.color.look[name].glyph.var }}
                >
                  A
                </div>
                <div className="fd-swatch-value">
                  {tokens.color.look[name].bg.value} on {tokens.color.look[name].glyph.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      <section>
        <h2>Stream colors</h2>
        <p className="fd-meta">
          The fill of a stream label, given out in this order. Rest, hover and pressed, each with the label text. The name carries the
          meaning, not the color.
        </p>
        <div className="fd-grid">
          {streamColorNames.map((name) => {
            const { bg, fg } = tokens.color.stream[name];
            return (
              <div key={name} className="fd-swatch-card">
                <div className="fd-name">stream.{name}</div>
                {[bg.default, bg.hover, bg.pressed].map((fill) => (
                  <div key={fill.var} className="fd-pane">
                    <div className="fd-look-tile" style={{ background: fill.var, color: fg.var }}>
                      A
                    </div>
                    <div className="fd-swatch-value">
                      {fill.value} on {fg.value}
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </section>
      <section>
        <h2>Avatars</h2>
        <p className="fd-meta">The person circle is soft neutral and the chief of staff circle is ink. Violet and teal never fill an avatar.</p>
        <div className="fd-grid">
          {(['person', 'cos'] as const).map((kind) => (
            <div key={kind} className="fd-swatch-card">
              <div className="fd-name">avatar.{kind}</div>
              <div className="fd-pane">
                <div
                  className="fd-look-tile fd-look-circle"
                  style={{ background: tokens.color.avatar[kind].bg.var, color: tokens.color.avatar[kind].fg.var }}
                >
                  A
                </div>
                <div className="fd-swatch-value">
                  {tokens.color.avatar[kind].bg.value} on {tokens.color.avatar[kind].fg.value}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      {groups.map(({ group, items }) => (
        <section key={group}>
          <h2>{group}</h2>
          <div className="fd-grid">
            {items.map(({ name, leaf }) => (
              <div key={name} className="fd-swatch-card">
                <div className="fd-name">{name}</div>
                <div className="fd-pane">
                  <div className="fd-swatch" style={{ background: leaf.var }} />
                  <div className="fd-swatch-value">{leaf.value}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </Page>
  );
}

const meta: Meta<typeof Colours> = { title: 'Foundations/Colours', component: Colours, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Semantic: StoryObj<typeof Colours> = {};

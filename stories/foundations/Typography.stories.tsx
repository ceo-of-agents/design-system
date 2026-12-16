import type { Meta, StoryObj } from '@storybook/react';
import { tokens } from '../../src/tokens';
import { Page } from './helpers';

const roles = [
  ['title-l', 'Screen titles'],
  ['title', 'Card and dialog titles'],
  ['body', 'Messages and composer'],
  ['ui', 'Rows, inputs, tabs'],
  ['ui-strong', 'Buttons, names'],
  ['small', 'Meta, hints, chip text'],
  ['caption', 'Badges, counts, timestamps'],
  ['code', 'Commands and code'],
  ['wordmark', 'ceo-of-agents'],
] as const;

function Typography() {
  return (
    <Page
      title="Typography"
      lede="Albert Sans in two weights, 400 and 560, never heavier. JetBrains Mono only for commands, code and the wordmark. Sentence case everywhere."
    >
      {roles.map(([role, use]) => {
        const t = tokens.type[role];
        return (
          <div key={role} className="fd-row">
            <div>
              <div className="fd-code">{role}</div>
              <div className="fd-meta">{t.font.light}</div>
            </div>
            <div>
              <div style={{ font: t.font.var, letterSpacing: t.tracking.var }}>{role === 'wordmark' ? use : `${use}: Review the pricing page`}</div>
            </div>
          </div>
        );
      })}
    </Page>
  );
}

const meta: Meta<typeof Typography> = { title: 'Foundations/Typography', component: Typography, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Roles: StoryObj<typeof Typography> = {};

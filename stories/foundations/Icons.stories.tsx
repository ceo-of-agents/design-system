import type { Meta, StoryObj } from '@storybook/react';
import sprite from '../../src/icons/icons.svg?raw';
import { Page } from './helpers';

const ids = [...sprite.matchAll(/<symbol id="(i-[\w-]+)"/g)].map((m) => m[1] as string);

function Icons() {
  return (
    <Page title="Icons" lede="One set on a 20 px grid. Open lines, 1.5 stroke, round caps and joins, drawn in the current text colour.">
      <div hidden dangerouslySetInnerHTML={{ __html: sprite }} />
      <div className="fd-icons">
        {ids.map((id) => (
          <div key={id} className="fd-icon">
            <svg aria-hidden="true" focusable="false">
              <use href={`#${id}`} />
            </svg>
            <span>{id.slice(2)}</span>
          </div>
        ))}
      </div>
    </Page>
  );
}

const meta: Meta<typeof Icons> = { title: 'Foundations/Icons', component: Icons, parameters: { controls: { disable: true }, options: { showPanel: false } } };
export default meta;
export const Set: StoryObj<typeof Icons> = {};

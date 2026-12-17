import type { Meta, StoryObj } from '@storybook/react';
import { StateGrid, ThemeSplit } from '../_internal/controls-story-kit';
import { Button } from '../Button/Button';
import { Checkbox } from '../Checkbox/Checkbox';
import { Avatar } from '../Avatar/Avatar';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Select } from '../Select/Select';
import { Switch } from '../Switch/Switch';
import { SettingsGroup, SettingsRow } from './SettingsRow';

const meta: Meta<typeof SettingsRow> = {
  title: 'Components/Settings row',
  tags: ['autodocs'],
  component: SettingsRow,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'One setting: label and optional note on the left, one control on the right edge, a hairline between every row. The row is not interactive and does not change on hover or focus: only the control does. Settings save on change, so a row has no Save button; a change that takes effect later is announced with a polite "Saved" status. While a save is in flight the row is pending: a spinner shows, the control ignores input and the row keeps its height. Below the settings breakpoint the label and note simply wrap onto more lines and the control stays on the right edge; only the stacked variant (a radio group) puts its control under the label. A group of rows is a `role="group"`, never boxed.',
      },
    },
  },
  args: { label: 'Language', note: 'Applies to new chats.', layout: 'inline', pending: false },
  argTypes: { layout: { control: 'inline-radio', options: ['inline', 'stacked'] } },
};
export default meta;
type Story = StoryObj<typeof SettingsRow>;

export const Playground: Story = {
  render: (args) => (
    <div style={{ width: 'calc(var(--size-measure) - var(--space-24))' }}>
      <SettingsRow {...args}>
        {(c) => (
          <Select width="setting" {...c}>
            <option>English</option>
            <option>Italian</option>
          </Select>
        )}
      </SettingsRow>
    </div>
  ),
};

type Kind = 'Select' | 'Checkbox' | 'Switch' | 'Button group' | 'Read-only value' | 'Stacked radio group';
const states = ['default', 'hover', 'focus-visible', 'disabled', 'pending'] as const;
type State = (typeof states)[number];

function Cell({ kind, state }: { kind: Kind; state: State }) {
  const disabled = state === 'disabled';
  const pending = state === 'pending';
  const cls = state === 'hover' ? 'is-hover' : state === 'focus-visible' ? 'is-focus' : undefined;
  const note = disabled ? 'Set by your organisation.' : 'Applies to new chats.';
  if (kind === 'Read-only value') {
    return state === 'default' ? <SettingsRow label="Version" note="Updates arrive on their own." value="1.4.2" /> : <span>n/a</span>;
  }
  if (kind === 'Select') {
    return (
      <SettingsRow label="Language" note={note} pending={pending}>
        {(c) => (
          <Select width="setting" className={cls} disabled={disabled} {...c}>
            <option>English</option>
            <option>Italian</option>
          </Select>
        )}
      </SettingsRow>
    );
  }
  if (kind === 'Checkbox') {
    return (
      <SettingsRow label="Open links in the browser" note={note} pending={pending}>
        {(c) => <Checkbox className={cls} defaultChecked disabled={disabled} {...c} />}
      </SettingsRow>
    );
  }
  if (kind === 'Switch') {
    return (
      <SettingsRow label="Show tips in the side panel" note={note} pending={pending}>
        {(c) => <Switch className={cls} defaultChecked disabled={disabled} {...c} />}
      </SettingsRow>
    );
  }
  if (kind === 'Button group') {
    return (
      <SettingsRow label="Org icon" note={note} pending={pending}>
        <Avatar kind="org" size={40} name="Harbor Studio" />
        <Button variant="ghost" className={cls} disabled={disabled}>
          Remove
        </Button>
        <Button className={cls} disabled={disabled}>
          Choose image
        </Button>
      </SettingsRow>
    );
  }
  return (
    <SettingsRow label="Permission mode" note={note} layout="stacked" pending={pending}>
      {(c) => (
        <RadioGroup name={`mode-${state}`} defaultValue="ask" disabled={disabled} {...c}>
          <Radio value="ask" label="Ask first" className={cls} />
          <Radio value="auto" label="Auto" />
        </RadioGroup>
      )}
    </SettingsRow>
  );
}

const pairs: Kind[][] = [
  ['Select', 'Checkbox'],
  ['Switch', 'Button group'],
  ['Read-only value', 'Stacked radio group'],
];

function Grid() {
  return (
    <div className="ds-kit-stack">
      {pairs.map((pair) => (
        <StateGrid
          key={pair.join()}
          states={pair}
          rows={states.map((state) => ({
            label: state,
            render: (kind: Kind) => (
              <div style={{ width: 'calc(var(--size-popover) + var(--size-menu-min) - var(--space-24))' }}>
                <Cell kind={kind} state={state} />
              </div>
            ),
          }))}
        />
      ))}
    </div>
  );
}

export const StateGridStory: Story = { name: 'State grid', render: () => <Grid /> };

export const BothThemes: Story = {
  name: 'State grid, light and dark',
  parameters: { layout: 'fullscreen' },
  render: () => (
    <ThemeSplit>
      <Grid />
    </ThemeSplit>
  ),
};

export const Group: Story = {
  name: 'Group of rows',
  parameters: {
    docs: {
      description: {
        story: 'A hairline between every row, no box, and the controls end on the same right edge. The group is named by its title.',
      },
    },
  },
  render: () => (
    <div style={{ width: 'calc(var(--size-measure) + var(--space-24))' }}>
      <SettingsGroup title="Chats">
        <SettingsRow label="Language" note="Applies to new chats.">
          {(c) => (
            <Select width="setting" {...c}>
              <option>English</option>
              <option>Italian</option>
            </Select>
          )}
        </SettingsRow>
        <SettingsRow label="Show tips in the side panel">{(c) => <Switch defaultChecked {...c} />}</SettingsRow>
        <SettingsRow label="Open links in the browser" note="Opens the default browser.">
          {(c) => <Checkbox {...c} />}
        </SettingsRow>
        <SettingsRow label="Version" value="1.4.2" />
      </SettingsGroup>
    </div>
  ),
};

export const Narrow: Story = {
  name: 'Narrow: label wraps, control stays right',
  render: () => (
    <div style={{ width: 'var(--size-popover)' }}>
      <SettingsRow label="Show tips in the side panel and in the empty chat view" note="Applies to new chats and to chats you reopen later.">
        {(c) => <Switch defaultChecked {...c} />}
      </SettingsRow>
    </div>
  ),
};

import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Checkbox } from '../Checkbox/Checkbox';
import { Chip } from '../Chip/Chip';
import { Radio, RadioGroup } from '../Radio/Radio';
import { Select } from '../Select/Select';
import { SettingsGroup, SettingsRow } from '../SettingsRow/SettingsRow';
import { SettingsApplyBar, SettingsFacts, SettingsNote, SettingsPanel } from './SettingsPanel';
import type { SettingsPanelProps } from './SettingsPanel';

const meta: Meta<typeof SettingsPanel> = {
  title: 'Organisms/SettingsPanel',
  tags: ['autodocs'],
  component: SettingsPanel,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The full-window Settings view. A strip with Back, a left column with the org switcher and vertical tabs, and a main area that is the tab panel. Rows save on change, so there is no Save button; Apply now exists only while a change is pending and is the only filled button on General and Permissions. Esc returns to the org.',
      },
    },
  },
  args: {
    label: 'Settings',
    title: 'Settings',
    backLabel: 'Back to app',
    orgLabel: 'Organization',
    orgs: [
      { id: 'acme', name: 'Acme' },
      { id: 'northwind', name: 'Northwind' },
      { id: 'old', name: 'Harbor Studio (folder not available)', available: false },
    ],
    orgId: 'acme',
    tabsLabel: 'Settings sections',
    tabs: [
      { id: 'general', label: 'General' },
      { id: 'permissions', label: 'Permissions' },
      { id: 'connectors', label: 'Connectors' },
      { id: 'about', label: 'About' },
    ],
  },
};
export default meta;
type Story = StoryObj<typeof SettingsPanel>;

const frame = { height: '100vh' } as const;

function General() {
  return (
    <>
      <SettingsApplyBar
        note="Changes apply from the next message of each chat in Acme."
        pendingNote="Apply now restarts this org’s chats once the current reply is done."
        applyLabel="Apply now"
        applyingLabel="Restarting…"
        pending
      />
      <SettingsGroup aria-label="General settings">
        <SettingsRow label="Default effort for new chats" note="Your choice for this org. Applies from the next message of each chat.">
          {(control) => (
            <Select {...control} width="setting" defaultValue="medium">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          )}
        </SettingsRow>
        <SettingsRow label="Send to GitHub automatically" note="App default. Applies at once.">
          {(control) => <Checkbox {...control} defaultChecked />}
        </SettingsRow>
      </SettingsGroup>
    </>
  );
}

function Permissions() {
  return (
    <>
      <SettingsApplyBar note="Changes apply from the next message of each chat in Acme." pendingNote="" applyLabel="Apply now" applyingLabel="Restarting…" />
      <fieldset className="ds-settings__fieldset" style={{ border: 0, margin: 0, padding: 0 }}>
        <legend>Permission mode</legend>
        <RadioGroup name="mode" defaultValue="auto" aria-label="Permission mode">
          <Radio value="default" label="Default" hint="Ask before changes" />
          <Radio value="auto" label="Auto mode" hint="Claude Code decides what is safe and asks for the rest (recommended)" />
          <Radio value="plan" label="Plan mode" hint="Plan only, change nothing" />
        </RadioGroup>
      </fieldset>
      <h4>Allowed by this hq</h4>
      <SettingsNote>Read from .claude/settings.json in the hq. Change them there.</SettingsNote>
      <Chip>Ignored by the app: too broad</Chip>
    </>
  );
}

function Demo(args: SettingsPanelProps) {
  const [tab, setTab] = useState(args.tab || 'general');
  return (
    <div style={frame}>
      <SettingsPanel {...args} tab={tab} onTabChange={setTab}>
        {tab === 'general' ? <General /> : null}
        {tab === 'permissions' ? <Permissions /> : null}
        {tab === 'about' ? (
          <>
            <SettingsNote>Read-only. Versions come from the last check, nothing is fetched here.</SettingsNote>
            <SettingsFacts
              unknownLabel="Unknown"
              facts={[
                { id: 'app', label: 'App', value: '1.4.0' },
                { id: 'cc', label: 'Claude Code', value: '2.1.0' },
                { id: 'addon', label: 'Add-on installed' },
                { id: 'folder', label: 'hq folder', value: '/Users/sam/acme', code: true },
              ]}
            />
          </>
        ) : null}
        {tab === 'connectors' ? <SettingsNote>Granting, changing or removing a connector is a request to your chief of staff.</SettingsNote> : null}
      </SettingsPanel>
    </div>
  );
}

export const General_: Story = { name: 'General', render: (args) => <Demo {...args} />, args: { tab: 'general' } };
export const PermissionsTab: Story = { render: (args) => <Demo {...args} />, args: { tab: 'permissions' } };
export const About: Story = { render: (args) => <Demo {...args} />, args: { tab: 'about' } };
export const Loading: Story = {
  render: (args) => (
    <div style={frame}>
      <SettingsPanel {...args} onTabChange={() => undefined} />
    </div>
  ),
  args: { tab: 'permissions', loading: true, loadingLabel: 'Loading the rules…' },
};
export const LoadFailed: Story = {
  render: (args) => (
    <div style={frame}>
      <SettingsPanel {...args} onTabChange={() => undefined} />
    </div>
  ),
  args: { tab: 'permissions', error: { message: 'The rules could not be read: the settings file is missing.', retryLabel: 'Try again', onRetry: () => undefined } },
};
export const OrgPicture: Story = {
  name: 'Org with a picture',
  render: (args) => <Demo {...args} />,
  args: {
    tab: 'general',
    orgs: [{ id: 'acme', name: 'Acme', src: 'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 8 8%22><rect width=%228%22 height=%228%22 fill=%22%23888%22/></svg>' }],
    orgId: 'acme',
  },
};

import type { Meta, StoryObj } from '@storybook/react';
import { Button } from '../Button/Button';
import { CommandBox } from '../CommandBox/CommandBox';
import { Icon } from '../Icon/Icon';
import { StateGrid } from '../_internal/controls-story-kit';
import { HealthPopover } from '../HealthPopover/HealthPopover';
import { UsageChip } from '../UsageChip/UsageChip';
import { TopBar } from './TopBar';
import type { TopBarProps } from './TopBar';

const meta: Meta<typeof TopBar> = {
  title: 'Organisms/TopBar',
  tags: ['autodocs'],
  component: TopBar,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The org name on the left, then the plugin label, an update of the app or of a tool it uses (only when there is one), usage, health, the scheduled tasks toggle, the org chart toggle and the side panel toggle. At the window minimum nothing hides, with one exception: in a narrow bar (content under `size.breakpoint.topbar-compact`) with three usage chips and no room for them, each chip shows its `shortText` (the remaining time goes, and stays in the tooltip and in the accessible name). No room means that with the full chips and every status text given up the org name would still be cut: a status text gives way first, then the chips, then the name. With room the full texts stay. A long org name truncates and keeps its full name in the title. Every status text of the plugin and update slots, error or not, gives way first: it is cut with an ellipsis, down to nothing (an icon stays), before the org name loses any width. Beside an error in the other slot, the text without an error goes first. A cut text stays whole for screen readers and has a native `title`, or with `details` the opened Details panel shows it in full. A `title` needs a pointer, and a text cut to nothing with no icon has no room to point at. The usage and health slots take their own organisms.',
      },
    },
  },
};
export default meta;
type Story = StoryObj<typeof TopBar>;

const usage = (
  <UsageChip
    unknownText="Usage unknown"
    label="Plan usage: Session 62%, 2 h 5 min"
    windows={[{ id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 }]}
  />
);
const health = (
  <HealthPopover state="ok" label="hq OK" name="hq health: hq OK" lead="hq OK: connected to GitHub." syncLines={['Last synced 2 min ago']} />
);
const base: TopBarProps = {
  orgName: 'Harbor Studio',
  plugin: { text: 'ceo-of-agents v0.45.2, up to date' },
  usage,
  health,
  orgChart: { label: 'Open org chart', icon: <Icon name="org-chart" size={16} />, pressed: false },
  sidePanel: { label: 'Show side panel', icon: <Icon name="chat" size={16} />, expanded: false, waiting: 3, waitingLabel: '3 waiting on you' },
};

export const Default: Story = { render: () => <TopBar {...base} /> };

/** With `sidePanel.shortcut` the toggle has a tooltip with the label and the shortcut. */
export const SidePanelShortcut: Story = {
  parameters: { docs: { story: { inline: false, height: '160px' } } },
  render: () => <TopBar {...base} sidePanel={{ ...base.sidePanel!, shortcut: 'Cmd+Option+S' }} />,
};

const failedUpdate: NonNullable<TopBarProps['appUpdate']> = {
  state: 'error',
  label: 'Try again',
  text: 'Update failed',
  tooltip: 'The download stopped: no connection',
};

const variants: Record<string, TopBarProps> = {
  'up to date': base,
  'update available': {
    ...base,
    plugin: { text: 'ceo-of-agents, update available (add-on v0.44.0 to v0.45.2)', action: { label: 'Update', loadingLabel: 'Updating…' } },
  },
  updating: {
    ...base,
    plugin: { text: 'ceo-of-agents, update available', state: 'updating', step: 'Updating the add-on…', action: { label: 'Update', loadingLabel: 'Updating…' } },
  },
  'step replaces the label': {
    ...base,
    plugin: { text: 'ceo-of-agents, update available', state: 'updating', step: 'Updating the add-on…', stepReplacesText: true, action: { label: 'Update', loadingLabel: 'Updating…' } },
  },
  'plugin error': {
    ...base,
    plugin: { text: 'Could not update the add-on', state: 'error', details: { label: 'Details', text: 'exit code 1' }, action: { label: 'Retry' } },
  },
  'app update ready': { ...base, appUpdate: { state: 'ready', label: 'Restart to update', tooltip: 'Version 1.2.0 is ready: the app restarts to install it' } },
  'update downloading': { ...base, appUpdate: { state: 'downloading', label: 'Update', text: 'Downloading the example update…' } },
  'update failed': { ...base, appUpdate: failedUpdate },
  'side panel open': { ...base, sidePanel: { label: 'Hide side panel', icon: <Icon name="chat" size={16} />, expanded: true }, orgChart: { ...base.orgChart!, pressed: true } },
  'formatted org name': { ...base, orgName: <>Harbor <em>Studio</em></>, orgTitle: 'Harbor Studio' },
  'scheduled off': { ...base, scheduled: { label: 'Scheduled', icon: <Icon name="clock" size={16} />, pressed: false } },
  'scheduled on': { ...base, scheduled: { label: 'Scheduled', icon: <Icon name="clock" size={16} />, pressed: true } },
  'long org name': { ...base, orgName: 'Harbor Studio and the very long name of an org that does not fit in one line at all' },
};

export const States: Story = {
  render: () => (
    <StateGrid states={['top bar'] as const} rows={Object.entries(variants).map(([label, props]) => ({ label, render: () => <TopBar {...props} /> }))} />
  ),
};

const longError = [
  'exit code 1',
  '  npx example-sync --source https://example.com/workspaces/harbor-studio/reports/weekly --output ./build/reports/weekly-summary.md --include-drafts --verbose',
  '  https://example.com/workspaces/harbor-studio/reports/weekly/2026/summary/attachments/0f9c2a7b4e1d8c6a5b3f9e2d1c0a8b7f6e5d4c3b2a1908f7e6d5c4b3a2918f7e6d5c4b3a291807f6e5d4c3b2a1',
].join('\n');

export const LongErrorDetails: Story = {
  name: 'Plugin error: long details, open',
  render: () => (
    <div ref={(el) => el?.querySelector('details')?.setAttribute('open', '')}>
      <TopBar {...base} plugin={{ text: 'Could not update the add-on', state: 'error', details: { label: 'Details', text: longError }, action: { label: 'Retry' } }} />
    </div>
  ),
};

export const FailedUpdateReason: Story = {
  name: 'Update failed: reason shown',
  parameters: { docs: { story: { inline: false, height: '320px' } } },
  render: () => (
    <div ref={(el) => el?.querySelector<HTMLButtonElement>('.ds-topbar__plugin.is-error button')?.focus()}>
      <TopBar {...base} appUpdate={failedUpdate} />
    </div>
  ),
};

export const UpdatePopoverOpen: Story = {
  name: 'Update popover open',
  parameters: { docs: { story: { inline: false, height: '320px' } } },
  render: () => (
    <TopBar
      {...base}
      appUpdate={{
        state: 'available',
        label: 'Update the tool',
        popover: {
          title: 'Update the tool',
          defaultOpen: true,
          children: (
            <>
              <p>Run this command to install the example update.</p>
              <CommandBox command="example-tool update" copyLabel="Copy command" copiedLabel="Copied" copyFailedLabel="Could not copy" />
            </>
          ),
          actions: <Button size="sm" variant="quiet">Check again</Button>,
        },
      }}
    />
  ),
};

const shortError = 'The add-on is not set up for Claude Code outside this app yet. The app keeps working.';
const veryLongError =
  'The add-on could not be updated because the download stopped before it finished, and the copy that is already installed stays in place. Check that this computer is online, then press Retry. If it fails again, restart the app and try once again; your org, its files, its settings are not touched.';

const usageWindows = [
  { id: 's', text: 'Session 62%, 2 h 5 min', percent: 62 },
  { id: 'w', text: 'Week 41%, 3 d 4 h', percent: 41 },
  { id: 'o', text: 'Opus week 18%, 3 d 4 h', percent: 18 },
];

const narrow = (text: string, chips: number): TopBarProps => ({
  ...base,
  plugin: { text, state: 'error', details: { label: 'Details', text: 'exit code 1' }, action: { label: 'Retry' } },
  usage: <UsageChip unknownText="Usage unknown" label="Plan usage" windows={usageWindows.slice(0, chips)} />,
});

export const LongMessageTwoChips: Story = {
  name: 'Plugin error: long message, two usage chips',
  render: () => <TopBar {...narrow(shortError, 2)} />,
};

export const LongMessageThreeChips: Story = {
  name: 'Plugin error: long message, three usage chips',
  render: () => <TopBar {...narrow(shortError, 3)} />,
};

const shortChips = (
  <UsageChip
    unknownText="Usage unknown"
    label="Plan usage: Session 62%, 2 h 5 min; Week 41%, 3 d 4 h; Opus week 18%, 3 d 4 h"
    tooltip="Session 62%, 2 h 5 min; Week 41%, 3 d 4 h; Opus week 18%, 3 d 4 h"
    windows={usageWindows.map((window) => ({ ...window, shortText: window.text.split(',')[0] }))}
  />
);

export const NarrowShortChipsNoError: Story = {
  name: 'Narrow bar, no room: short chip texts',
  render: () => (
    <div style={{ width: 'var(--size-breakpoint-settings-compact)' }}>
      <TopBar {...base} plugin={{ text: 'ceo-of-agents, update available', action: { label: 'Update' } }} usage={shortChips} />
    </div>
  ),
};

/** With no room the chips drop the remaining time; `label` and `tooltip` keep it. */
export const NarrowShortChips: Story = {
  name: 'Plugin error: narrow bar, short chip texts',
  render: () => (
    <div style={{ width: 'var(--size-breakpoint-settings-compact)' }}>
      <TopBar {...narrow(shortError, 3)} usage={shortChips} />
    </div>
  ),
};

export const VeryLongMessage: Story = {
  name: 'Plugin error: very long message',
  render: () => <TopBar {...narrow(veryLongError, 3)} />,
};

export const CutMessageDetails: Story = {
  name: 'Plugin error: cut message, details open',
  parameters: { docs: { story: { inline: false, height: '320px' } } },
  render: () => (
    <div ref={(el) => el?.querySelector('details')?.setAttribute('open', '')}>
      <TopBar {...narrow(veryLongError, 2)} />
    </div>
  ),
};

export const NarrowStatusText: Story = {
  name: 'Status text: narrow bar, cut before the org name',
  render: () => (
    <div style={{ width: 'var(--size-breakpoint-settings-compact)' }}>
      <TopBar
        {...base}
        plugin={{ text: 'ceo-of-agents v0.45.2, up to date', state: 'updated' }}
        appUpdate={{ state: 'downloading', label: 'Update', text: 'Downloading the example update…' }}
        usage={<UsageChip unknownText="Usage unknown" label="Plan usage" windows={usageWindows.slice(0, 2)} />}
      />
    </div>
  ),
};

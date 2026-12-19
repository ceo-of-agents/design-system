import { useState } from 'react';
import type { ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { SettingsApplyBar, SettingsNote, SettingsPanel } from '../SettingsPanel/SettingsPanel';
import {
  AddAccountConnectorForm,
  AddConnectorForm,
  CatalogRow,
  ChatConnectorRow,
  ConnectorConfirmDialog,
  ConnectorsGroup,
  ConnectorsList,
  ConnectorsNote,
  DepartmentConnectors,
  LocalConnectorRow,
  PatternList,
  PermissionRuleGroup,
  RequestConnectorForm,
  TurnedOffRow,
} from './SettingsConnectors';
import type { AddConnectorFormProps } from './SettingsConnectors';

const meta: Meta = {
  title: 'Organisms/Settings connectors',
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The insides of the Connectors and Permissions tabs of Settings. Every row keeps one structure so the right edge lines up. One filled button per view: catalog and status actions are quiet, removals and cancels are ghost, and the only primary is the submit of the one form that is open. Granting or changing a connector is a request that waits for a decision.',
      },
    },
  },
};
export default meta;
type Story = StoryObj;

const panel = {
  label: 'Settings',
  title: 'Settings',
  backLabel: 'Back to app',
  onBack: () => undefined,
  orgLabel: 'Organization',
  orgs: [{ id: 'acme', name: 'Acme' }],
  orgId: 'acme',
  tabsLabel: 'Settings sections',
  tabs: [
    { id: 'general', label: 'General' },
    { id: 'permissions', label: 'Permissions' },
    { id: 'connectors', label: 'Connectors' },
    { id: 'about', label: 'About' },
  ],
  onTabChange: () => undefined,
};

function Frame({ tab = 'connectors', children }: { tab?: string; children: ReactNode }) {
  return (
    <div style={{ height: '100vh' }}>
      <SettingsPanel {...panel} tab={tab}>
        {children}
      </SettingsPanel>
    </div>
  );
}

const notes = (
  <>
    <SettingsNote>Granting, changing or removing a connector is a request to your chief of staff, who prepares a decision card. Nothing changes until you answer it.</SettingsNote>
    <SettingsNote>These settings are for this org only.</SettingsNote>
  </>
);

const catalog = [
  { name: 'GitHub', blurb: 'Read and write issues and pull requests.', connected: true },
  { name: 'Linear', blurb: 'Read and update tickets.' },
  { name: 'Notion', blurb: 'Search and edit pages.' },
];

function Catalog({ waiting }: { waiting?: string }) {
  return (
    <ConnectorsGroup title="Connect a service" note="Adds the service for this org only, then opens its sign-in page in your browser.">
      <ConnectorsList label="Services">
        {catalog.map((item) => (
          <CatalogRow
            key={item.name}
            {...item}
            connectedLabel="Connected"
            connectLabel="Connect"
            connectAriaLabel={`Connect ${item.name}`}
            waitingLabel="Waiting for sign-in…"
            waiting={waiting === item.name}
            disabled={Boolean(waiting) && waiting !== item.name}
            progress={waiting === item.name ? 'A browser window opened. Sign in there to finish.' : undefined}
            error={item.name === 'Notion' && !waiting ? 'The sign-in page did not open. Try again.' : undefined}
          />
        ))}
      </ConnectorsList>
    </ConnectorsGroup>
  );
}

const formLabels: AddConnectorFormProps['labels'] = {
  name: 'Name',
  type: 'Type',
  typeOptions: [{ value: 'command', label: 'Command on this computer' }, { value: 'http', label: 'HTTP (remote)' }, { value: 'sse', label: 'SSE (remote)' }],
  command: 'Command',
  args: 'Arguments (one per line)',
  env: 'Environment variables (NAME=value, one per line)',
  address: 'Address',
  headers: 'Headers (Name: value, one per line)',
  review: 'Review',
  cancel: 'Cancel',
};

function Local({ form, secret }: { form?: boolean; secret?: boolean }) {
  const [values, setValues] = useState({ name: 'notes-server', type: 'command', command: 'npx', args: secret ? '--token=sk-live-123' : '-y\nnotes-mcp', env: 'NOTES_DIR=/Users/sam/notes', address: '', headers: '' });
  return (
    <ConnectorsGroup title="Connectors on this computer" note="Kept in Claude Code's settings on this computer only. The editor does not change what a department may use.">
      <ConnectorsList label="Connectors on this computer">
        <LocalConnectorRow name="notes-server" typeLabel="Command on this computer" target="npx -y notes-mcp" removeLabel="Remove" removeAriaLabel="Remove the connector notes-server" />
        <LocalConnectorRow name="search" typeLabel="HTTP (remote)" target="https://search.example.com/mcp" removeLabel="Remove" removeAriaLabel="Remove the connector search" />
      </ConnectorsList>
      {form ? (
        <AddConnectorForm
          kind="command"
          labels={formLabels}
          values={values}
          onChange={(field, value) => setValues((v) => ({ ...v, [field]: value }))}
          secretWarning={secret ? 'This looks like it contains a secret (a token, key or password). Arguments are visible in process lists and logs. Put secrets in environment variables below instead.' : undefined}
        />
      ) : (
        <div className="ds-conn__buttons">
          <Button size="sm" variant="ghost">Add a connector</Button>
        </div>
      )}
    </ConnectorsGroup>
  );
}

export const TurnedOffAndAccountForm: Story = {
  name: 'Turned off row states and account connector form',
  render: () => (
    <Frame>
      <ConnectorsList label="Turned off">
        <TurnedOffRow name="drive" turnOnLabel="Turn on" turnOnAriaLabel="Turn on drive for this org" />
        <TurnedOffRow name="calendar" turnOnLabel="Turn on" turnOnAriaLabel="Turn on calendar for this org" loading turningOnLabel="Turning on…" />
        <TurnedOffRow name="mail" turnOnLabel="Turn on" turnOnAriaLabel="Turn on mail for this org" disabled />
      </ConnectorsList>
      <ConnectorsList label="Actions">
        <ChatConnectorRow name="linear" status={{ label: 'Needs sign-in', tone: 'warning' }} actions={[{ id: 'in', label: 'Sign in', ariaLabel: 'Sign in to linear' }, { id: 'rm', label: 'Remove', ariaLabel: 'Remove linear', disabled: true }]} />
      </ConnectorsList>
      <AddAccountConnectorForm
        labels={{ name: 'Name', address: 'Address', add: 'Add', adding: 'Adding…', cancel: 'Cancel' }}
        values={{ name: 'notes', address: 'https://notes.example.com/mcp' }}
        pending
        pendingNote="Waiting for sign-in…"
      />
      <AddAccountConnectorForm
        labels={{ name: 'Name', address: 'Address', add: 'Add', adding: 'Adding…', cancel: 'Cancel' }}
        values={{ name: 'notes', address: 'notes' }}
        errors={{ address: 'Enter a full address starting with https://.' }}
        error="The connector was not added."
      />
    </Frame>
  ),
};

export const ConnectorsTab: Story = {
  name: 'Connectors tab',
  render: () => (
    <Frame>
      {notes}
      <Catalog />
      <Local />
      <ConnectorsGroup title="This org's chats" note="Connectors as this org's chats loaded them.">
        <ConnectorsList label="Connectors in this org's chats">
          <ChatConnectorRow name="github" status={{ label: 'Connected', tone: 'success' }} meta="Source: Project (.mcp.json), In: Research, Legal" />
          <ChatConnectorRow name="linear" status={{ label: 'Needs sign-in', tone: 'warning' }} blocks={['Some tools blocked']} meta="Source: User, In: Engineering" rule="Deny rule: mcp__linear__delete_issue" actions={[{ id: 'in', label: 'Sign in' }]} />
          <ChatConnectorRow name="notes-server" status={{ label: 'Could not start', tone: 'danger' }} meta="Source: Local, In: Research" error="The command was not found." />
        </ConnectorsList>
        <ConnectorsGroup level={5} title="claude.ai connectors" note="Connectors from your claude.ai account that this org's chats can load.">
          <ConnectorsList label="claude.ai connectors in this org's chats">
            <ChatConnectorRow name="calendar" status={{ label: 'Connected', tone: 'success' }} meta="Source: claude.ai, In: Research" actions={[{ id: 'off', label: 'Turn off for this org' }, { id: 'rm', label: 'Remove on claude.ai' }]} />
          </ConnectorsList>
          <ConnectorsGroup level={5} title="Turned off for this org">
            <ConnectorsList label="Turned off">
              <TurnedOffRow name="drive" turnOnLabel="Turn on" turnOnAriaLabel="Turn on drive for this org" />
            </ConnectorsList>
          </ConnectorsGroup>
        </ConnectorsGroup>
      </ConnectorsGroup>
      <ConnectorsGroup title="Forbidden for this org" note="Patterns this org's chats never load.">
        <PatternList label="Forbidden patterns" patterns={['mcp__payments__*']} emptyText="None." />
      </ConnectorsGroup>
      <ConnectorsGroup title="Available in this hq" note="Servers named in .mcp.json.">
        <PatternList label="Available servers" patterns={[]} emptyText="None: this hq has no .mcp.json servers." />
      </ConnectorsGroup>
    </Frame>
  ),
};

export const CatalogWaiting: Story = { name: 'Catalog, waiting for sign-in', render: () => <Frame>{notes}<Catalog waiting="Linear" /></Frame> };
export const LocalAddForm: Story = { name: 'On this computer, add form', render: () => <Frame><Local form /></Frame> };
export const SecretWarning: Story = { name: 'On this computer, secret warning', render: () => <Frame><Local form secret /></Frame> };

export const ChatsEmpty: Story = {
  name: "This org's chats, empty",
  render: () => (
    <Frame>
      <ConnectorsGroup title="This org's chats"><ConnectorsNote>Connectors show here after the first reply of a chat in this org.</ConnectorsNote></ConnectorsGroup>
      <ConnectorsGroup title="claude.ai connectors" level={5}>
        <ConnectorsNote>No claude.ai connector is loaded in this org's chats.</ConnectorsNote>
        <ConnectorsNote>No claude.ai connector is turned off for this org.</ConnectorsNote>
      </ConnectorsGroup>
    </Frame>
  ),
};

export const ChatsSigningIn: Story = {
  name: "This org's chats, waiting for the browser",
  render: () => (
    <Frame>
      <ConnectorsGroup title="This org's chats">
        <ConnectorsList label="Connectors in this org's chats">
          <ChatConnectorRow name="linear" status={{ label: 'Needs sign-in', tone: 'warning' }} meta="Source: User, In: Engineering" actions={[{ id: 'in', label: 'Waiting for the browser…', loading: true }]} waitingNote="A browser window opens to sign in. This can take a few minutes." />
          <ChatConnectorRow name="docs" status={{ label: 'Needs sign-in', tone: 'warning' }} meta="Source: claude.ai, In: Research" actions={[{ id: 'c', label: 'Connect on claude.ai' }]} />
          <ChatConnectorRow name="chat-bridge" status={{ label: 'Starting' }} blocks={['Blocked']} meta="Source: Project (.mcp.json), In: Research" />
        </ConnectorsList>
      </ConnectorsGroup>
    </Frame>
  ),
};

export const ClaudeAiPending: Story = {
  name: 'claude.ai, add pending',
  render: () => (
    <Frame>
      <ConnectorsGroup level={5} title="claude.ai connectors">
        <ConnectorsNote role="status">Confirm on the claude.ai page that just opened, then choose Check again.</ConnectorsNote>
        <div className="ds-conn__buttons">
          <Button size="sm" variant="quiet">Check again</Button>
          <Button size="sm" variant="ghost">Open the page again</Button>
        </div>
      </ConnectorsGroup>
    </Frame>
  ),
};

export const Locked: Story = {
  name: 'Locked and read problem',
  render: () => (
    <Frame>
      {notes}
      <Banner tone="danger" role="alert">The connectors could not be read: the file is not valid.</Banner>
      <Banner tone="warning" role="status">Connectors are off in this org's chats until the forbidden lists below are fixed. Only the app's own permission server loads, so permission cards still work.</Banner>
      <ConnectorsGroup level={5} title="Kept from starting" note="Patterns that keep a connector from starting.">
        <PatternList label="Kept from starting" patterns={[]} emptyText="None." />
        <ConnectorsNote>claude.ai connectors are off for this org: a forbidden pattern or deny rule covers all of them.</ConnectorsNote>
      </ConnectorsGroup>
    </Frame>
  ),
};

function Departments({ form }: { form?: boolean }) {
  const [reason, setReason] = useState(form ? 'To read the issue tracker' : '');
  return (
    <ConnectorsGroup title="Departments" note="What each department may use.">
      <DepartmentConnectors
        name="Research"
        agentText="agent research"
        granted={[{ pattern: 'mcp__github__*', removeLabel: 'Request removal', removeAriaLabel: 'Request removal of mcp__github__* from Research' }, { pattern: 'mcp__notes__search', mismatch: 'not in agent file', removeLabel: 'Request removal', removeAriaLabel: 'Request removal of mcp__notes__search from Research' }]}
        emptyText="No connectors granted."
        requestLabel="Request a connector"
        form={form ? <RequestConnectorForm connectorLabel="Connector" connectors={['mcp__linear__*', 'mcp__notion__*']} connector="mcp__linear__*" reasonLabel="Reason" reasonPlaceholder="Why Research needs it, in one line" reason={reason} sendLabel="Send to your chief of staff" sendingLabel="Sending…" cancelLabel="Cancel" onChange={(f, v) => f === 'reason' && setReason(v)} /> : undefined}
        sent={form ? undefined : 'Sent to your chief of staff. Nothing changes until you answer the decision card.'}
      />
      <DepartmentConnectors name="Legal" agentText="agent legal" advisoryNote="Read-only tools only, named one by one." granted={[]} emptyText="No connectors granted." requestLabel="Request a connector" failed="Could not send the request: the hq folder is read-only." />
      <DepartmentConnectors name="Design" agentText="agent design" locked={{ chip: 'Connectors locked', text: 'The agent file has no tools line, so every connector is locked until it lists its tools.' }} granted={[]} emptyText="No connectors granted." requestLabel="Request a connector" />
    </ConnectorsGroup>
  );
}
export const DepartmentsGroup: Story = { name: 'Departments', render: () => <Frame><Departments /></Frame> };
export const DepartmentRequestForm: Story = { name: 'Departments, request form', render: () => <Frame><Departments form /></Frame> };

export const ConfirmAdd: Story = {
  name: 'Confirm dialog, add',
  render: () => <ConnectorConfirmDialog inline open kind="add" title="Add this connector?" facts={['Name: notes-server', 'Type: Command on this computer', 'Runs: npx -y notes-mcp', 'Environment variables (values hidden): NOTES_DIR']} note="It will be added on this computer only, for this folder." cancelLabel="Cancel" confirmLabel="Add and restart chats" busyLabel="Working…" onConfirm={() => undefined} onCancel={() => undefined} />,
};
export const ConfirmRemove: Story = {
  name: 'Confirm dialog, remove',
  render: () => <ConnectorConfirmDialog inline open kind="remove" title="Remove search?" facts={['Name: search', 'Type: HTTP (remote)', 'Connects to: https://search.example.com/mcp']} note="It will be removed from this computer's settings for this folder. Chats in this org restart." cancelLabel="Cancel" confirmLabel="Remove and restart chats" busyLabel="Working…" onConfirm={() => undefined} onCancel={() => undefined} />,
};
export const ConfirmBusy: Story = {
  name: 'Confirm dialog, working',
  render: () => <ConnectorConfirmDialog inline open busy kind="add" title="Add this connector?" facts={['Name: notes-server']} note="It will be added on this computer only, for this folder." cancelLabel="Cancel" confirmLabel="Add and restart chats" busyLabel="Working…" onConfirm={() => undefined} onCancel={() => undefined} />,
};

export const PermissionRules: Story = {
  name: 'Permissions, rule groups',
  render: () => (
    <Frame tab="permissions">
      <SettingsApplyBar note="Changes apply from the next message of each chat in Acme." pendingNote="" applyLabel="Apply now" applyingLabel="Restarting…" />
      <PermissionRuleGroup
        title="Allowed by this hq"
        note="Read from .claude/settings.json in the hq. Change them there."
        rules={[{ id: '1', rule: 'Bash(git status)' }, { id: '2', rule: 'Bash(*)', chip: 'Ignored by the app: too broad' }]}
        emptyText="No rules in this hq's settings.json."
      />
      <PermissionRuleGroup
        title="Saved with Always allow"
        note="Saved in .claude/settings.local.json in the hq. Removing one applies from the next message of each chat."
        rules={[{ id: '3', rule: 'Bash(npm test)', removeLabel: 'Remove', removeAriaLabel: 'Remove the saved rule Bash(npm test)' }]}
        emptyText="Nothing saved with Always allow yet."
      />
      <PermissionRuleGroup
        title="Denied"
        note="Always blocked, in every mode. Read from the hq's settings files and from your Claude Code settings."
        rules={[{ id: '4', rule: 'Bash(rm -rf *)', source: 'This hq' }, { id: '5', rule: 'Read(.env)', source: "Claude Code's own settings (all projects)" }]}
        emptyText="No deny rules."
      />
    </Frame>
  ),
};
export const PermissionRulesEmpty: Story = {
  name: 'Permissions, rule groups empty',
  render: () => (
    <Frame tab="permissions">
      <PermissionRuleGroup title="Allowed by this hq" note="Read from .claude/settings.json in the hq. Change them there." rules={[]} emptyText="No rules in this hq's settings.json." />
      <PermissionRuleGroup title="Saved with Always allow" note="Saved in .claude/settings.local.json in the hq." rules={[]} emptyText="Nothing saved with Always allow yet." />
      <PermissionRuleGroup title="Denied" note="Always blocked, in every mode." rules={[]} emptyText="No deny rules." />
    </Frame>
  ),
};

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  AddAccountConnectorForm,
  AddConnectorForm,
  CatalogRow,
  ChatConnectorRow,
  ConnectorConfirmDialog,
  DepartmentConnectors,
  LocalConnectorRow,
  PatternList,
  PermissionRuleGroup,
  RequestConnectorForm,
  TurnedOffRow,
} from './SettingsConnectors';
import type { AddConnectorFormProps } from './SettingsConnectors';

describe('connector row states and the account form', () => {
  it('a turned-off row can load or be disabled', () => {
    render(<ul><TurnedOffRow name="drive" turnOnLabel="Turn on" turnOnAriaLabel="Turn on drive" loading turningOnLabel="Turning on…" /><TurnedOffRow name="mail" turnOnLabel="Turn on" turnOnAriaLabel="Turn on mail" disabled /></ul>);
    expect(screen.getByRole('button', { name: /Turning on/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Turn on mail' })).toBeDisabled();
  });

  it('chat connector actions take an aria-label and a disabled state', async () => {
    const onAction = vi.fn();
    render(<ul><ChatConnectorRow name="linear" status={{ label: 'Needs sign-in' }} actions={[{ id: 'in', label: 'Sign in', ariaLabel: 'Sign in to linear', onAction }, { id: 'rm', label: 'Remove', ariaLabel: 'Remove linear', disabled: true }]} /></ul>);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in to linear' }));
    expect(onAction).toHaveBeenCalledOnce();
    expect(screen.getByRole('button', { name: 'Remove linear' })).toBeDisabled();
  });

  it('the account connector form edits, adds, and shows pending and errors', async () => {
    const onAdd = vi.fn();
    const onChange = vi.fn();
    const labels = { name: 'Name', address: 'Address', add: 'Add', adding: 'Adding…', cancel: 'Cancel' };
    const { rerender } = render(<AddAccountConnectorForm labels={labels} values={{ name: '', address: '' }} onChange={onChange} onAdd={onAdd} />);
    expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Name'), 'a');
    expect(onChange).toHaveBeenCalledWith('name', 'a');
    rerender(<AddAccountConnectorForm labels={labels} values={{ name: 'notes', address: 'https://x.example/mcp' }} onAdd={onAdd} error="Not added." errors={{ address: 'Bad address.' }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(onAdd).toHaveBeenCalledOnce();
    expect(screen.getByRole('alert')).toHaveTextContent('Not added.');
    expect(screen.getByText('Bad address.')).toBeInTheDocument();
    rerender(<AddAccountConnectorForm labels={labels} values={{ name: 'notes', address: 'https://x.example/mcp' }} pending pendingNote="Waiting for sign-in…" />);
    expect(screen.getByRole('button', { name: /Adding/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByLabelText('Name')).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Waiting for sign-in…');
  });
});

describe('catalog and local rows', () => {
  it('a catalog row shows the Connected chip or a quiet Connect named by its service', async () => {
    const onConnect = vi.fn();
    const { rerender } = render(<ul><CatalogRow name="Linear" blurb="Tickets." connectedLabel="Connected" connectLabel="Connect" connectAriaLabel="Connect Linear" waitingLabel="Waiting for sign-in…" onConnect={onConnect} /></ul>);
    await userEvent.click(screen.getByRole('button', { name: 'Connect Linear' }));
    expect(onConnect).toHaveBeenCalled();
    rerender(<ul><CatalogRow name="Linear" blurb="Tickets." connected connectedLabel="Connected" connectLabel="Connect" connectAriaLabel="Connect Linear" waitingLabel="Waiting for sign-in…" /></ul>);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Connected')).toBeInTheDocument();
    expect(screen.getByText('Connected')).toHaveClass('ds-chip--neutral');
  });

  it('a waiting row is busy and an error is an alert', () => {
    render(<ul><CatalogRow name="Linear" blurb="Tickets." connectedLabel="Connected" connectLabel="Connect" connectAriaLabel="Connect Linear" waiting waitingLabel="Waiting for sign-in…" error="It did not open." progress="A browser window opened." /></ul>);
    expect(screen.getByRole('button', { name: /Waiting for sign-in/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('It did not open.');
    expect(screen.getByRole('status')).toHaveTextContent('A browser window opened.');
  });

  it('a local row names its Remove button by the connector', () => {
    render(<ul><LocalConnectorRow name="notes" typeLabel="HTTP (remote)" target="https://x.example" removeLabel="Remove" removeAriaLabel="Remove the connector notes" /></ul>);
    expect(screen.getByRole('button', { name: 'Remove the connector notes' })).toBeInTheDocument();
    expect(screen.getByText('HTTP (remote)')).toBeInTheDocument();
  });
});

describe('chat rows and patterns', () => {
  it('a failed or sign-in chip carries words, and the note about the browser is polite', () => {
    render(<ul><ChatConnectorRow name="linear" status={{ label: 'Needs sign-in', tone: 'warning' }} blocks={['Some tools blocked']} meta="Source: User, In: Research" rule="Deny rule: x" actions={[{ id: 'a', label: 'Sign in' }]} waitingNote="A browser window opens." /></ul>);
    expect(screen.getByText('Needs sign-in')).toBeInTheDocument();
    expect(screen.getByText('Some tools blocked')).toBeInTheDocument();
    expect(screen.getByText('Deny rule: x')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('A browser window opens.');
  });

  it('an empty pattern list reads None.', () => {
    render(<PatternList label="Forbidden" patterns={[]} emptyText="None." />);
    expect(screen.getByText('None.')).toBeInTheDocument();
  });
});

const labels: AddConnectorFormProps['labels'] = {
  name: 'Name', type: 'Type', typeOptions: [{ value: 'command', label: 'Command on this computer' }], command: 'Command', args: 'Arguments (one per line)',
  env: 'Environment variables', address: 'Address', headers: 'Headers', review: 'Review', cancel: 'Cancel',
};
const values = { name: 'n', type: 'command', command: 'npx', args: '', env: '', address: '', headers: '' };

describe('forms', () => {
  it('the add form has one primary, shows command fields, and the secret warning is an alert', () => {
    const { container } = render(<AddConnectorForm kind="command" labels={labels} values={values} secretWarning="This looks like it contains a secret." />);
    expect(screen.getByLabelText('Command')).toBeInTheDocument();
    expect(screen.queryByLabelText('Address')).toBeNull();
    expect(screen.getByRole('alert')).toHaveTextContent('This looks like it contains a secret.');
    expect(container.querySelectorAll('.ds-button--primary')).toHaveLength(1);
  });

  it('the remote kind shows address and headers', () => {
    render(<AddConnectorForm kind="remote" labels={labels} values={values} errors={{ address: 'Use an https address.' }} />);
    expect(screen.getByLabelText('Address')).toBeInTheDocument();
    expect(screen.getByLabelText('Headers')).toBeInTheDocument();
    expect(screen.getByText('Use an https address.')).toBeInTheDocument();
  });

  it('Send stays disabled until a reason is written', () => {
    const props = { connectorLabel: 'Connector', connectors: ['a'], connector: 'a', reasonLabel: 'Reason', reasonPlaceholder: 'Why', sendLabel: 'Send', sendingLabel: 'Sending…', cancelLabel: 'Cancel' };
    const { rerender } = render(<RequestConnectorForm {...props} reason="" />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    rerender(<RequestConnectorForm {...props} reason="Needs it" />);
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });
});

describe('departments', () => {
  it('names the group, the locked chip, the advisory note and the removal request', () => {
    render(
      <DepartmentConnectors
        name="Legal" agentText="agent legal" locked={{ chip: 'Connectors locked', text: 'No tools line.' }} advisoryNote="Read-only tools only, named one by one."
        granted={[{ pattern: 'mcp__a__*', mismatch: 'not in agent file', removeLabel: 'Request removal', removeAriaLabel: 'Request removal of mcp__a__* from Legal' }]}
        emptyText="No connectors granted." requestLabel="Request a connector" sent="Sent." failed="Could not send."
      />,
    );
    expect(screen.getByRole('group', { name: 'Legal' })).toBeInTheDocument();
    expect(screen.getByText('Connectors locked')).toBeInTheDocument();
    expect(screen.getByText('not in agent file')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Request removal of mcp__a__* from Legal' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Sent.');
    expect(screen.getByRole('alert')).toHaveTextContent('Could not send.');
  });
});

describe('confirm dialogs and rule groups', () => {
  it('the add dialog lists facts and confirms; the remove dialog is destructive', async () => {
    const onConfirm = vi.fn();
    const base = { open: true as const, inline: true, title: 'T', facts: ['Name: x'], note: 'Note.', cancelLabel: 'Cancel', confirmLabel: 'Go', busyLabel: 'Working…', onConfirm, onCancel: () => undefined };
    const { rerender, container } = render(<ConnectorConfirmDialog {...base} kind="add" />);
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText('Name: x')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onConfirm).toHaveBeenCalled();
    rerender(<ConnectorConfirmDialog {...base} kind="remove" busy />);
    expect(screen.getByRole('button', { name: 'Working…' })).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelector('.ds-button--danger')).not.toBeNull();
  });

  it('a rule group is a section with an h4, rows in code type, a muted empty line, and a named Remove', () => {
    const { rerender } = render(<PermissionRuleGroup title="Saved with Always allow" note="Saved in settings." rules={[{ id: '1', rule: 'Bash(npm test)', removeLabel: 'Remove', removeAriaLabel: 'Remove the saved rule Bash(npm test)' }]} emptyText="Nothing saved." />);
    expect(screen.getByRole('heading', { level: 4, name: 'Saved with Always allow' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove the saved rule Bash(npm test)' })).toBeInTheDocument();
    rerender(<PermissionRuleGroup title="Saved with Always allow" note="Saved in settings." rules={[]} emptyText="Nothing saved." />);
    expect(screen.getByText('Nothing saved.')).toBeInTheDocument();
  });
});

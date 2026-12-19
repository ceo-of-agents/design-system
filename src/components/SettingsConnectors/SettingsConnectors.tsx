import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Chip } from '../Chip/Chip';
import type { ChipTone } from '../Chip/Chip';
import { ConfirmDialog } from '../Dialog/Dialog';
import { FormField } from '../FormField/FormField';
import { Icon } from '../Icon/Icon';
import { Select } from '../Select/Select';
import { TextInput } from '../TextInput/TextInput';
import { Textarea } from '../Textarea/Textarea';
import { cx } from '../_internal/refs';

/** An `<h4>` (or `<h5>` for a sub-group) section of the Settings tabs, with a muted note and its content. */
export function ConnectorsGroup({ title, level = 4, note, children, className }: { title: string; level?: 4 | 5; note?: ReactNode; children?: ReactNode; className?: string }) {
  const id = useId();
  const Heading = level === 4 ? 'h4' : 'h5';
  return (
    <section aria-labelledby={id} className={cx('ds-conn', level === 5 && 'is-sub', className)}>
      <Heading id={id} className="ds-conn__h">
        {title}
      </Heading>
      {note ? <p className="ds-conn__note">{note}</p> : null}
      {children}
    </section>
  );
}

/** A plain muted line: an empty state, a "None." or a note. */
export function ConnectorsNote({ children, role }: { children: ReactNode; role?: 'status' | 'alert' }) {
  return (
    <p role={role} className={cx('ds-conn__note', role === 'alert' && 'is-error')}>
      {role === 'alert' ? <Icon name="alert" size={12} /> : null} {children}
    </p>
  );
}

/** The list that holds rows. */
export function ConnectorsList({ label, children }: { label: string; children: ReactNode }) {
  return (
    <ul aria-label={label} className="ds-conn__list">
      {children}
    </ul>
  );
}

function Row({ children, className, ...rest }: { children: ReactNode; className?: string } & HTMLAttributes<HTMLLIElement>) {
  return (
    <li {...rest} className={cx('ds-conn-row', className)}>
      {children}
    </li>
  );
}

export interface CatalogRowProps {
  name: string;
  blurb: string;
  /** The Chip "Connected" replaces the button. */
  connected?: boolean;
  connectedLabel: string;
  /** "Connect". */
  connectLabel: string;
  /** "Connect {name}". */
  connectAriaLabel: string;
  /** While it runs: "Waiting for sign-in…". The other rows are disabled by the caller. */
  waiting?: boolean;
  waitingLabel: string;
  disabled?: boolean;
  /** A failure, `role="alert"`. */
  error?: string;
  /** Progress or result, `role="status"`. */
  progress?: string;
  onConnect?: () => void;
}

/** One service of the catalog: name, one-line blurb, then the Connected chip or a quiet Connect. */
export function CatalogRow({ name, blurb, connected, connectedLabel, connectLabel, connectAriaLabel, waiting, waitingLabel, disabled, error, progress, onConnect }: CatalogRowProps) {
  return (
    <Row>
      <div className="ds-conn-row__main">
        <span className="ds-conn-row__name">{name}</span>
        <span className="ds-conn__note">{blurb}</span>
        {progress ? <span role="status" className="ds-conn__note">{progress}</span> : null}
        {error ? <ConnectorsNote role="alert">{error}</ConnectorsNote> : null}
      </div>
      <div className="ds-conn-row__side">
        {connected ? (
          <Chip icon="check">
            {connectedLabel}
          </Chip>
        ) : (
          <Button size="sm" variant="quiet" aria-label={waiting ? undefined : connectAriaLabel} loading={waiting} disabled={disabled} onClick={onConnect}>
            {waiting ? waitingLabel : connectLabel}
          </Button>
        )}
      </div>
    </Row>
  );
}

export interface LocalConnectorRowProps {
  name: string;
  /** "Command on this computer", "HTTP (remote)" or "SSE (remote)". */
  typeLabel: string;
  /** The command or address, muted. */
  target: string;
  removeLabel: string;
  /** "Remove the connector {name}". */
  removeAriaLabel: string;
  onRemove?: () => void;
}

/** A connector kept on this computer: name in code type, a type chip, the target and a ghost Remove. */
export function LocalConnectorRow({ name, typeLabel, target, removeLabel, removeAriaLabel, onRemove }: LocalConnectorRowProps) {
  return (
    <Row>
      <div className="ds-conn-row__main">
        <span className="ds-conn-row__title">
          <code className="ds-conn-row__code">{name}</code>
          <Chip>{typeLabel}</Chip>
        </span>
        <span className="ds-conn__note ds-conn__break">{target}</span>
      </div>
      <div className="ds-conn-row__side">
        <Button size="sm" variant="ghost" aria-label={removeAriaLabel} onClick={onRemove}>
          {removeLabel}
        </Button>
      </div>
    </Row>
  );
}

export interface ChatConnectorAction {
  id: string;
  label: string;
  /** Accessible name when the visible label is not enough ("Reconnect {name}"). */
  ariaLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  onAction?: () => void;
}

export interface ChatConnectorRowProps {
  name: string;
  /** The status chip: Connected, Could not start, Needs sign-in, Starting. */
  status: { label: string; tone?: ChipTone };
  /** "Blocked", "Some tools blocked". */
  blocks?: string[];
  /** "Source: Project (.mcp.json), In: Research, Legal". */
  meta?: string;
  /** "Deny rule: {rule}". */
  rule?: string;
  /** The row's quiet actions. */
  actions?: ChatConnectorAction[];
  /** "A browser window opens to sign in. This can take a few minutes." */
  waitingNote?: string;
  error?: string;
}

/** A connector as this org's chats loaded it. */
export function ChatConnectorRow({ name, status, blocks, meta, rule, actions, waitingNote, error }: ChatConnectorRowProps) {
  const alertIcon = status.tone === 'danger' || status.tone === 'warning';
  return (
    <Row>
      <div className="ds-conn-row__main">
        <span className="ds-conn-row__title">
          <code className="ds-conn-row__code">{name}</code>
          <Chip tone={status.tone} icon={alertIcon ? 'alert' : status.tone === 'success' ? 'check' : undefined}>
            {status.label}
          </Chip>
          {blocks?.map((block) => (
            <Chip key={block} tone="warning" icon="alert">
              {block}
            </Chip>
          ))}
        </span>
        {meta ? <span className="ds-conn__note">{meta}</span> : null}
        {rule ? <span className="ds-conn__note">{rule}</span> : null}
        {waitingNote ? <span role="status" className="ds-conn__note">{waitingNote}</span> : null}
        {error ? <ConnectorsNote role="alert">{error}</ConnectorsNote> : null}
      </div>
      {actions && actions.length > 0 ? (
        <div className="ds-conn-row__side">
          {actions.map((action) => (
            <Button key={action.id} size="sm" variant="quiet" aria-label={action.loading ? undefined : action.ariaLabel} loading={action.loading} disabled={action.disabled} onClick={action.onAction}>
              {action.label}
            </Button>
          ))}
        </div>
      ) : null}
    </Row>
  );
}

export interface TurnedOffRowProps {
  name: string;
  turnOnLabel: string;
  /** "Turn on {name} for this org". */
  turnOnAriaLabel: string;
  /** Turning on runs: the button shows a spinner and `turningOnLabel`. */
  loading?: boolean;
  /** "Turning on…". Replaces the label while `loading`. */
  turningOnLabel?: string;
  disabled?: boolean;
  onTurnOn?: () => void;
}

/** A claude.ai connector turned off for this org, with a ghost Turn on. */
export function TurnedOffRow({ name, turnOnLabel, turnOnAriaLabel, loading, turningOnLabel, disabled, onTurnOn }: TurnedOffRowProps) {
  return (
    <Row>
      <div className="ds-conn-row__main">
        <code className="ds-conn-row__code">{name}</code>
      </div>
      <div className="ds-conn-row__side">
        <Button size="sm" variant="ghost" aria-label={loading ? undefined : turnOnAriaLabel} loading={loading} disabled={disabled} onClick={onTurnOn}>
          {loading && turningOnLabel ? turningOnLabel : turnOnLabel}
        </Button>
      </div>
    </Row>
  );
}

/** A list of patterns in code type, or the empty line. */
export function PatternList({ label, patterns, emptyText }: { label: string; patterns: string[]; emptyText: string }) {
  if (patterns.length === 0) return <ConnectorsNote>{emptyText}</ConnectorsNote>;
  return (
    <ConnectorsList label={label}>
      {patterns.map((pattern) => (
        <Row key={pattern}>
          <code className="ds-conn-row__code">{pattern}</code>
        </Row>
      ))}
    </ConnectorsList>
  );
}

export interface AddConnectorFormProps {
  /** Which fields the type shows. */
  kind: 'command' | 'remote';
  labels: {
    name: string;
    type: string;
    typeOptions: { value: string; label: string }[];
    command: string;
    args: string;
    env: string;
    address: string;
    headers: string;
    review: string;
    cancel: string;
  };
  values: { name: string; type: string; command: string; args: string; env: string; address: string; headers: string };
  onChange?: (field: keyof AddConnectorFormProps['values'], value: string) => void;
  /** Field errors by field. */
  errors?: Partial<Record<keyof AddConnectorFormProps['values'], string>>;
  /** The secret-looking argument warning, `role="alert"`. */
  secretWarning?: string;
  /** A form-level error, `role="alert"`. */
  error?: string;
  onReview?: () => void;
  onCancel?: () => void;
}

/** The "Add a connector" form. Review is the form's one primary. */
export function AddConnectorForm({ kind, labels, values, onChange, errors = {}, secretWarning, error, onReview, onCancel }: AddConnectorFormProps) {
  const text = (field: keyof AddConnectorFormProps['values'], label: string, code = true, multiline = false) => (
    <FormField label={label} error={errors[field]}>
      {(control) =>
        multiline ? (
          <Textarea {...control} rows={3} className="ds-conn__code-input" value={values[field]} onChange={(event) => onChange?.(field, event.target.value)} />
        ) : (
          <TextInput {...control} variant={code ? 'code' : 'text'} value={values[field]} onChange={(event) => onChange?.(field, event.target.value)} />
        )
      }
    </FormField>
  );
  return (
    <form className="ds-conn__form" onSubmit={(event) => event.preventDefault()}>
      {text('name', labels.name)}
      <FormField label={labels.type}>
        {(control) => (
          <Select {...control} value={values.type} onChange={(event) => onChange?.('type', event.target.value)}>
            {labels.typeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      {kind === 'command' ? (
        <>
          {text('command', labels.command)}
          {text('args', labels.args, true, true)}
          {secretWarning ? <Banner tone="warning" role="alert">{secretWarning}</Banner> : null}
          {text('env', labels.env, true, true)}
        </>
      ) : (
        <>
          {text('address', labels.address)}
          {text('headers', labels.headers, true, true)}
        </>
      )}
      {error ? <ConnectorsNote role="alert">{error}</ConnectorsNote> : null}
      <div className="ds-conn__buttons">
        <Button variant="primary" onClick={onReview}>
          {labels.review}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}

export interface AddAccountConnectorFormProps {
  labels: {
    name: string;
    address: string;
    /** "Add" (the form's one primary). */
    add: string;
    /** "Adding…". Replaces `add` while `pending`. */
    adding: string;
    cancel: string;
  };
  values: { name: string; address: string };
  onChange?: (field: 'name' | 'address', value: string) => void;
  errors?: Partial<Record<'name' | 'address', string>>;
  /** Adding runs: fields and Add are disabled, Add shows a spinner. */
  pending?: boolean;
  /** Progress while pending, for example "Waiting for sign-in…", `role="status"`. */
  pendingNote?: string;
  /** A form-level error, `role="alert"`. */
  error?: string;
  onAdd?: () => void;
  onCancel?: () => void;
}

/** The "Add a connector" form of account-level (claude.ai) connectors: a name and an address, then Add. */
export function AddAccountConnectorForm({ labels, values, onChange, errors = {}, pending, pendingNote, error, onAdd, onCancel }: AddAccountConnectorFormProps) {
  const field = (key: 'name' | 'address', label: string) => (
    <FormField label={label} error={errors[key]}>
      {(control) => <TextInput {...control} variant="code" disabled={pending} value={values[key]} onChange={(event) => onChange?.(key, event.target.value)} />}
    </FormField>
  );
  return (
    <form className="ds-conn__form" aria-busy={pending || undefined} onSubmit={(event) => event.preventDefault()}>
      {field('name', labels.name)}
      {field('address', labels.address)}
      {pendingNote ? <ConnectorsNote role="status">{pendingNote}</ConnectorsNote> : null}
      {error ? <ConnectorsNote role="alert">{error}</ConnectorsNote> : null}
      <div className="ds-conn__buttons">
        <Button variant="primary" loading={pending} disabled={values.name.trim() === '' || values.address.trim() === ''} onClick={onAdd}>
          {pending ? labels.adding : labels.add}
        </Button>
        <Button size="sm" variant="ghost" disabled={pending} onClick={onCancel}>
          {labels.cancel}
        </Button>
      </div>
    </form>
  );
}

export interface GrantedConnector {
  pattern: string;
  /** "not in agent file" or "not in org.yaml". */
  mismatch?: string;
  removeLabel: string;
  /** "Request removal of {pattern} from {department}". */
  removeAriaLabel: string;
  onRemove?: () => void;
}

export interface DepartmentConnectorsProps {
  name: string;
  /** "agent {agent}". */
  agentText: string;
  /** The chip "Connectors locked" and its explanation. */
  locked?: { chip: string; text: string };
  /** "Read-only tools only, named one by one." */
  advisoryNote?: string;
  granted: GrantedConnector[];
  /** "No connectors granted." */
  emptyText: string;
  requestLabel: string;
  onRequest?: () => void;
  /** The open request form (`RequestConnectorForm`). */
  form?: ReactNode;
  /** Outcome lines. */
  sent?: string;
  failed?: string;
}

/** One department's granted connectors, a ghost Request a connector, and the outcome. */
export function DepartmentConnectors({ name, agentText, locked, advisoryNote, granted, emptyText, requestLabel, onRequest, form, sent, failed }: DepartmentConnectorsProps) {
  return (
    <div role="group" aria-label={name} className="ds-conn__dept">
      <div className="ds-conn-row__title">
        <span className="ds-conn-row__name">{name}</span>
        <span className="ds-conn__note">{agentText}</span>
        {locked ? <Chip>{locked.chip}</Chip> : null}
      </div>
      {locked ? <p className="ds-conn__note">{locked.text}</p> : null}
      {advisoryNote ? <p className="ds-conn__note">{advisoryNote}</p> : null}
      {granted.length === 0 ? (
        <p className="ds-conn__note">{emptyText}</p>
      ) : (
        <ConnectorsList label={name}>
          {granted.map((item) => (
            <Row key={item.pattern}>
              <div className="ds-conn-row__main">
                <span className="ds-conn-row__title">
                  <code className="ds-conn-row__code">{item.pattern}</code>
                  {item.mismatch ? <span className="ds-conn__note">{item.mismatch}</span> : null}
                </span>
              </div>
              <div className="ds-conn-row__side">
                <Button size="sm" variant="ghost" aria-label={item.removeAriaLabel} onClick={item.onRemove}>
                  {item.removeLabel}
                </Button>
              </div>
            </Row>
          ))}
        </ConnectorsList>
      )}
      {form ?? (
        <div className="ds-conn__buttons">
          <Button size="sm" variant="ghost" onClick={onRequest}>
            {requestLabel}
          </Button>
        </div>
      )}
      {sent ? <ConnectorsNote role="status">{sent}</ConnectorsNote> : null}
      {failed ? <ConnectorsNote role="alert">{failed}</ConnectorsNote> : null}
    </div>
  );
}

export interface RequestConnectorFormProps {
  connectorLabel: string;
  connectors: string[];
  connector: string;
  reasonLabel: string;
  reasonPlaceholder: string;
  reason: string;
  /** "Send to {cosName}". Disabled until a reason; loading label "Sending…". */
  sendLabel: string;
  sendingLabel: string;
  sending?: boolean;
  cancelLabel: string;
  onChange?: (field: 'connector' | 'reason', value: string) => void;
  onSend?: () => void;
  onCancel?: () => void;
}

/** The "Request a connector" form of a department. */
export function RequestConnectorForm(p: RequestConnectorFormProps) {
  return (
    <form className="ds-conn__form" onSubmit={(event) => event.preventDefault()}>
      <FormField label={p.connectorLabel}>
        {(control) => (
          <Select {...control} className="ds-conn__code-input" value={p.connector} onChange={(event) => p.onChange?.('connector', event.target.value)}>
            {p.connectors.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField label={p.reasonLabel}>
        {(control) => <TextInput {...control} placeholder={p.reasonPlaceholder} value={p.reason} onChange={(event) => p.onChange?.('reason', event.target.value)} />}
      </FormField>
      <div className="ds-conn__buttons">
        <Button variant="primary" size="sm" disabled={p.reason.trim() === ''} loading={p.sending} onClick={p.onSend}>
          {p.sending ? p.sendingLabel : p.sendLabel}
        </Button>
        <Button size="sm" variant="ghost" onClick={p.onCancel}>
          {p.cancelLabel}
        </Button>
      </div>
    </form>
  );
}

export interface ConnectorConfirmDialogProps {
  open: boolean;
  /** `add` confirms with a primary; `remove` with the destructive solid fill. */
  kind: 'add' | 'remove';
  title: string;
  /** "Name: {name}", "Type: {type}", "Runs: {command}", "Connects to: {url}", "Environment variables (values hidden): {names}". */
  facts: string[];
  note: string;
  cancelLabel: string;
  confirmLabel: string;
  /** "Working…" replaces the confirm label while it runs. */
  busy?: boolean;
  busyLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  inline?: boolean;
}

/** The confirm dialog of the connectors editor. */
export function ConnectorConfirmDialog({ open, kind, title, facts, note, cancelLabel, confirmLabel, busy, busyLabel, onConfirm, onCancel, inline }: ConnectorConfirmDialogProps) {
  return (
    <ConfirmDialog open={open} variant={kind === 'remove' ? 'destructive' : 'command'} title={title} confirmLabel={busy ? busyLabel : confirmLabel} cancelLabel={cancelLabel} busy={busy} onConfirm={onConfirm} onCancel={onCancel} inline={inline}>
      <ul className="ds-conn__facts">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <p className="ds-conn__note">{note}</p>
    </ConfirmDialog>
  );
}

export interface PermissionRule {
  id: string;
  /** The rule, in code type. */
  rule: string;
  /** "Ignored by the app: too broad". */
  chip?: string;
  /** "This hq" or "Claude Code's own settings (all projects)". */
  source?: string;
  /** Saved rules only: the ghost Remove. */
  removeLabel?: string;
  /** "Remove the saved rule {rule}". */
  removeAriaLabel?: string;
  onRemove?: () => void;
}

/** One of the three rule groups of the Permissions tab: an `<h4>`, a muted note and rows, or a muted empty line. No fourth list. */
export function PermissionRuleGroup({ title, note, rules, emptyText }: { title: string; note: string; rules: PermissionRule[]; emptyText: string }) {
  return (
    <ConnectorsGroup title={title} note={note}>
      {rules.length === 0 ? (
        <ConnectorsNote>{emptyText}</ConnectorsNote>
      ) : (
        <ConnectorsList label={title}>
          {rules.map((rule) => (
            <Row key={rule.id}>
              <div className="ds-conn-row__main">
                <span className="ds-conn-row__title">
                  <code className="ds-conn-row__code">{rule.rule}</code>
                  {rule.chip ? <Chip>{rule.chip}</Chip> : null}
                </span>
              </div>
              <div className="ds-conn-row__side">
                {rule.source ? <span className="ds-conn__note">{rule.source}</span> : null}
                {rule.removeLabel ? (
                  <Button size="sm" variant="ghost" aria-label={rule.removeAriaLabel} onClick={rule.onRemove}>
                    {rule.removeLabel}
                  </Button>
                ) : null}
              </div>
            </Row>
          ))}
        </ConnectorsList>
      )}
    </ConnectorsGroup>
  );
}

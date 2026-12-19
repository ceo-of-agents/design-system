import type { ReactNode } from 'react';
import { Counter } from '../Badge/Badge';
import { Button } from '../Button/Button';
import { Disclosure } from '../Disclosure/Disclosure';
import { Icon } from '../Icon/Icon';
import { IconButton } from '../IconButton/IconButton';
import { Tooltip } from '../Tooltip/Tooltip';
import { cx } from '../_internal/refs';

export interface PluginStatus {
  /** The label text, composed by the caller ("ceo-of-agents v0.45.2, up to date"). */
  text: string;
  /** `error` draws the alert icon and the danger text with a `role="alert"`. `updated` draws the check. */
  state?: 'idle' | 'updating' | 'updated' | 'error';
  /** The running step, a polite status next to the button while updating. */
  step?: string;
  /** With a `step`, the step takes the place of `text` instead of showing next to it. */
  stepReplacesText?: boolean;
  /** The Update or Retry button. Absent when there is nothing to do. */
  action?: { label: string; loadingLabel?: string; onClick?: () => void };
  /** A "Details" disclosure for a failed command. */
  details?: { label: string; text: string };
}

export interface AppUpdate {
  state: 'available' | 'downloading' | 'ready' | 'error';
  /** Button label ("Update app", "Restart to update", "Try again"). */
  label?: string;
  /** Status text while downloading, or the error text. */
  text?: string;
  tooltip?: string;
  onClick?: () => void;
}

export interface TopBarProps {
  /** The org name. It truncates, and the full name is in the native `title`. Inline formatting is allowed when `orgTitle` gives the plain text. */
  orgName: ReactNode;
  /** Plain text for the native `title` when `orgName` is not a string. */
  orgTitle?: string;
  plugin?: PluginStatus;
  appUpdate?: AppUpdate;
  /** Usage chips: a `UsageChip`. */
  usage?: ReactNode;
  /** The health control: a `HealthPopover`. */
  health?: ReactNode;
  orgChart?: { label: string; icon: ReactNode; pressed: boolean; onClick?: () => void };
  sidePanel?: {
    /** "Hide side panel" or "Show side panel": the label changes with the state. */
    label: string;
    icon: ReactNode;
    expanded: boolean;
    controls?: string;
    /** Items waiting while the panel is hidden: the Badge on the corner. */
    waiting?: number;
    /** Name of the Badge ("3 waiting on you"). */
    waitingLabel?: string;
    onClick?: () => void;
  };
  /** Keep the start of the bar clear of the macOS window buttons in a frameless window (default false; leave it off on Windows). The bar is always a window drag region, with its controls excluded. */
  windowButtonsInset?: boolean;
  className?: string;
}

function Plugin({ plugin }: { plugin: PluginStatus }) {
  const state = plugin.state ?? 'idle';
  const updating = state === 'updating';
  const stepOnly = Boolean(plugin.step && plugin.stepReplacesText);
  return (
    <div className={cx('ds-topbar__plugin', state === 'error' && 'is-error')}>
      {stepOnly ? null : state === 'error' ? (
        <span role="alert" className="ds-topbar__plugin-text">
          <Icon name="alert" size={12} /> {plugin.text}
        </span>
      ) : (
        <span className="ds-topbar__plugin-text">
          {state === 'updated' ? <Icon name="check" size={12} /> : null} {plugin.text}
        </span>
      )}
      {plugin.step ? (
        <span role="status" aria-live="polite" className="ds-topbar__plugin-text">
          {plugin.step}
        </span>
      ) : null}
      {plugin.details ? (
        <Disclosure className="ds-topbar__details" label={plugin.details.label}>
          <pre>{plugin.details.text}</pre>
        </Disclosure>
      ) : null}
      {plugin.action ? (
        <Button size="sm" variant="quiet" loading={updating} onClick={plugin.action.onClick}>
          {updating && plugin.action.loadingLabel ? plugin.action.loadingLabel : plugin.action.label}
        </Button>
      ) : null}
    </div>
  );
}

function Update({ update }: { update: AppUpdate }) {
  if (update.state === 'error') {
    return (
      <div className="ds-topbar__plugin is-error">
        <span role="alert" className="ds-topbar__plugin-text">
          <Icon name="alert" size={12} /> {update.text}
        </span>
        <Button size="sm" variant="quiet" onClick={update.onClick}>
          {update.label}
        </Button>
      </div>
    );
  }
  const downloading = update.state === 'downloading';
  const button = (
    <Button size="sm" variant="quiet" loading={downloading} disabled={downloading} onClick={update.onClick}>
      {update.label}
    </Button>
  );
  return (
    <div className="ds-topbar__plugin">
      {downloading ? (
        <span role="status" aria-live="polite" className="ds-topbar__plugin-text">
          {update.text}
        </span>
      ) : null}
      {update.tooltip ? <Tooltip content={update.tooltip} placement="bottom">{button}</Tooltip> : button}
    </div>
  );
}

/** The top bar: org name on the left, status and toggles on the right. A `<header>`. */
export function TopBar({ orgName, orgTitle, plugin, appUpdate, usage, health, orgChart, sidePanel, windowButtonsInset = false, className }: TopBarProps) {
  const showBadge = sidePanel && !sidePanel.expanded && (sidePanel.waiting ?? 0) > 0;
  return (
    <header className={cx('ds-topbar', windowButtonsInset && 'has-window-inset', className)}>
      <h2 className="ds-topbar__title" title={typeof orgName === 'string' ? orgName : orgTitle}>
        {orgName}
      </h2>
      <div className="ds-topbar__right">
        {plugin ? <Plugin plugin={plugin} /> : null}
        {appUpdate ? <Update update={appUpdate} /> : null}
        {usage}
        {health}
        {orgChart ? (
          <IconButton size="sm" label={orgChart.label} toggled={orgChart.pressed} onClick={orgChart.onClick}>
            {orgChart.icon}
          </IconButton>
        ) : null}
        {sidePanel ? (
          <span className="ds-topbar__side">
            <IconButton
              size="sm"
              label={sidePanel.label}
              aria-expanded={sidePanel.expanded}
              aria-controls={sidePanel.controls ?? 'side-panel'}
              onClick={sidePanel.onClick}
            >
              {sidePanel.icon}
            </IconButton>
            {showBadge ? (
              <Counter count={sidePanel.waiting ?? 0} ring role="img" aria-hidden={undefined} aria-label={sidePanel.waitingLabel} className="ds-topbar__badge" />
            ) : null}
          </span>
        ) : null}
      </div>
    </header>
  );
}

import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Avatar } from '../Avatar/Avatar';
import { Banner } from '../Banner/Banner';
import { Button } from '../Button/Button';
import { Icon } from '../Icon/Icon';
import { LoadingView } from '../LoadingView/LoadingView';
import { Select } from '../Select/Select';
import { Tab, TabList, TabPanel, Tabs } from '../Tabs/Tabs';
import { cx } from '../_internal/refs';

export interface SettingsOrg {
  id: string;
  /** The name as written in the switcher; an org that is not available reads "{name} (folder not available)". */
  name: string;
  available?: boolean;
  /** Picture URL for the org tile beside the switcher; initials are drawn without it. */
  src?: string;
  /** One or two letters for the org tile; without it they are derived from `name`. The org rail draws two. */
  initials?: string;
}

export interface SettingsTabData {
  id: string;
  label: string;
}

export interface SettingsPanelProps {
  /** The dialog's accessible name ("Settings"). */
  label: string;
  /** The strip heading ("Settings"). */
  title: string;
  backLabel: string;
  /** Keep the strip's content clear of the macOS window buttons in a frameless window (default false; leave it off on Windows). The strip is always a window drag region. */
  windowButtonsInset?: boolean;
  /** Back and Escape both call this. */
  onBack: () => void;
  orgLabel: string;
  orgs: SettingsOrg[];
  orgId: string;
  onOrgChange?: (id: string) => void;
  tabsLabel: string;
  tabs: SettingsTabData[];
  tab: string;
  onTabChange: (id: string) => void;
  /** The active tab's content: a note, Settings groups and rows. */
  children?: ReactNode;
  /** Draws skeleton rows in place of the content while the tab loads. */
  loading?: boolean;
  loadingLabel?: string;
  /** A failed load: a danger banner with the reason and a retry. */
  error?: { message: string; retryLabel: string; onRetry: () => void };
}

/**
 * The full-window Settings view: a strip, a left column (org switcher and vertical tabs) and the main area, which is the
 * tab panel. Rows save on change, so the view has no Save button. Focus lands on the selected tab when it opens.
 */
export function SettingsPanel({
  label,
  title,
  backLabel,
  onBack,
  orgLabel,
  orgs,
  orgId,
  onOrgChange,
  tabsLabel,
  tabs,
  tab,
  onTabChange,
  children,
  loading = false,
  loadingLabel = '',
  error,
  windowButtonsInset = false,
}: SettingsPanelProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const orgSelectId = useId();
  const current = tabs.find((item) => item.id === tab);
  const org = orgs.find((item) => item.id === orgId);

  useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
  }, []);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.defaultPrevented) {
      event.stopPropagation();
      onBack();
    }
  };

  return (
    <div ref={rootRef} role="dialog" aria-modal="true" aria-label={label} className="ds-settings" onKeyDown={onKeyDown}>
      <header className={cx('ds-settings__strip', windowButtonsInset && 'has-window-inset')}>
        <Button variant="ghost" size="sm" leadingIcon={<Icon name="back" size={16} />} onClick={onBack}>
          {backLabel}
        </Button>
        <h2 className="ds-settings__heading">{title}</h2>
      </header>
      <Tabs variant="list" value={tab} onValueChange={onTabChange}>
        <div className="ds-settings__body">
          <aside className="ds-settings__column">
            <div className="ds-settings__org">
              <Avatar kind="org" size={24} name={org?.name ?? ''} src={org?.src} initials={org?.initials} decorative />
              <Select id={orgSelectId} aria-label={orgLabel} width="fill" value={orgId} onChange={(event) => onOrgChange?.(event.target.value)}>
                {orgs.map((item) => (
                  <option key={item.id} value={item.id} disabled={item.available === false}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </div>
            <TabList aria-label={tabsLabel}>
              {tabs.map((item) => (
                <Tab key={item.id} value={item.id}>
                  {item.label}
                </Tab>
              ))}
            </TabList>
          </aside>
          <main className="ds-settings__main">
            <TabPanel key={tab} value={tab} className="ds-settings__content">
              <h3 className="ds-settings__content-title">{current?.label}</h3>
              {error ? (
                <Banner tone="danger" role="alert" actionLabel={error.retryLabel} onAction={error.onRetry}>
                  {error.message}
                </Banner>
              ) : loading ? (
                <LoadingView layout="rows" label={loadingLabel} />
              ) : (
                children
              )}
            </TabPanel>
          </main>
        </div>
      </Tabs>
    </div>
  );
}

export interface SettingsApplyBarProps {
  /** The always-on line ("Changes apply from the next message of each chat in {org}."). */
  note: string;
  /** The line while a change is pending. */
  pendingNote: string;
  applyLabel: string;
  /** Label while it restarts ("Restarting…"). */
  applyingLabel: string;
  pending?: boolean;
  applying?: boolean;
  onApply?: () => void;
}

/** The top of General and Permissions. The Apply button is the only filled button there and exists only while a change is pending. */
export function SettingsApplyBar({ note, pendingNote, applyLabel, applyingLabel, pending = false, applying = false, onApply }: SettingsApplyBarProps) {
  return (
    <div className="ds-settings__apply">
      <p className="ds-settings__note">{note}</p>
      {pending ? (
        <div className="ds-settings__apply-pending">
          <p className="ds-settings__note">{pendingNote}</p>
          <Button variant="primary" size="sm" loading={applying} onClick={onApply}>
            {applying ? applyingLabel : applyLabel}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** A muted line under a heading or a control: where a value comes from and when it applies. */
export function SettingsNote({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('ds-settings__note', className)}>{children}</p>;
}

export interface SettingsFact {
  id: string;
  label: string;
  /** Absent reads as "unknown" in muted text. */
  value?: string;
  /** Draws the value in code type (a folder path). */
  code?: boolean;
}

/** The About tab's read-only list: a key column, a hairline between rows, selectable values. */
export function SettingsFacts({ facts, unknownLabel, label }: { facts: SettingsFact[]; unknownLabel: string; label?: string }) {
  return (
    <dl className="ds-settings__facts" aria-label={label}>
      {facts.map((fact) => (
        <div key={fact.id} className="ds-settings__fact">
          <dt>{fact.label}</dt>
          <dd className={cx(fact.code && 'is-code', !fact.value && 'is-unknown')}>{fact.value ?? unknownLabel}</dd>
        </div>
      ))}
    </dl>
  );
}

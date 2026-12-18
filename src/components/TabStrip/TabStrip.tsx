import { useRef } from 'react';
import { Spinner } from '../Spinner/Spinner';
import { Tab, TabList, Tabs } from '../Tabs/Tabs';
import { cx } from '../_internal/refs';

export interface TabStripItem {
  value: string;
  /** The tab text, "{name} ({role})". It truncates with an ellipsis. */
  label: string;
  /** An agent is working in this chat: the teal Dot before the name. */
  busy?: boolean;
  /** Accessible name of the busy Dot ("Working"). */
  busyLabel?: string;
  /** The chat is handing over: a Spinner replaces the Dot and the close button goes. */
  handingOver?: boolean;
  /** Accessible name of the Spinner. */
  handingOverLabel?: string;
  /** What the chat is doing now. Empty when idle. The caller cuts it to 28 characters. */
  tooltip?: string;
  /** Closes the chat. Leave it out for the chief of staff tab. */
  onClose?: () => void;
  /** Accessible name of the close button ("Close Nora's chat"). */
  closeLabel?: string;
}

export interface TabStripProps {
  /** Accessible name of the tab list. */
  label: string;
  tabs: TabStripItem[];
  /** The selected tab. */
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}

/**
 * The strip of open chats above the thread. One tab for the chief of staff (no close) and one per department chat.
 * Tabs keep their width and the strip scrolls sideways when they outgrow it. There is no overflow menu and no new-tab button.
 */
export function TabStrip({ label, tabs, value, onValueChange, className }: TabStripProps) {
  const initial = useRef(new Set(tabs.map((tab) => tab.value)));
  return (
    <div className={cx('ds-tabstrip', className)}>
      <Tabs variant="conversation" value={value} onValueChange={onValueChange}>
        <TabList aria-label={label} className="ds-tabstrip__list">
          {tabs.map((tab) => (
            <Tab
              key={tab.value}
              value={tab.value}
              busy={tab.busy && !tab.handingOver}
              busyLabel={tab.busyLabel}
              tooltip={tab.tooltip || undefined}
              onClose={tab.handingOver ? undefined : tab.onClose}
              closeLabel={tab.closeLabel}
              className={cx(!initial.current.has(tab.value) && 'ds-tabstrip__new')}
            >
              {tab.handingOver ? <Spinner size={12} delay={0} label={tab.handingOverLabel} /> : null}
              {tab.label}
            </Tab>
          ))}
        </TabList>
      </Tabs>
    </div>
  );
}

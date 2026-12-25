import { useEffect, useRef, useState } from 'react';
import { Spinner } from '../Spinner/Spinner';
import { Tab, TabList, Tabs } from '../Tabs/Tabs';
import { durationMs, usePrefersReducedMotion, useUnmountTimers } from '../_internal/motion';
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
 * Tabs shrink with an ellipsis down to a minimum width, then the strip scrolls sideways. There is no overflow menu and no new-tab button.
 * A new tab grows its width (fold, move) and a closed tab collapses (fold): only neighbouring tabs move to make room.
 */
export function TabStrip({ label, tabs, value, onValueChange, className }: TabStripProps) {
  const initial = useRef(new Set(tabs.map((tab) => tab.value)));
  const reduced = usePrefersReducedMotion();
  // A tab that leaves `tabs` stays for the fold, collapsing its width (fold), then goes. Reduced motion: it goes at once.
  const [closing, setClosing] = useState<Array<{ tab: TabStripItem; index: number }>>([]);
  const previous = useRef(tabs);
  const later = useUnmountTimers();
  useEffect(() => {
    const gone = previous.current.map((tab, index) => ({ tab, index })).filter(({ tab }) => !tabs.some((t) => t.value === tab.value));
    previous.current = tabs;
    if (gone.length === 0 || reduced) return;
    setClosing((current) => [...current.filter((c) => !gone.some((g) => g.tab.value === c.tab.value)), ...gone]);
    later(() => setClosing((current) => current.filter((c) => !gone.some((g) => g.tab.value === c.tab.value))), durationMs('fold'));
  }, [tabs, reduced, later]);

  const rows = tabs.map((tab) => ({ tab, leaving: false }));
  [...closing]
    .filter((c) => !tabs.some((t) => t.value === c.tab.value))
    .sort((a, b) => a.index - b.index)
    .forEach(({ tab, index }) => rows.splice(Math.min(index, rows.length), 0, { tab, leaving: true }));

  return (
    <div className={cx('ds-tabstrip', className)}>
      <Tabs variant="conversation" value={value} onValueChange={onValueChange}>
        <TabList aria-label={label} className="ds-tabstrip__list">
          {rows.map(({ tab, leaving }) => (
            <Tab
              key={tab.value}
              value={tab.value}
              busy={tab.busy && !tab.handingOver}
              busyLabel={tab.busyLabel}
              tooltip={tab.tooltip || undefined}
              onClose={tab.handingOver || leaving ? undefined : tab.onClose}
              closeLabel={tab.closeLabel}
              leading={tab.handingOver ? <Spinner size={12} delay={0} label={tab.handingOverLabel} /> : undefined}
              disabled={leaving || undefined}
              className={cx(!initial.current.has(tab.value) && !leaving && 'ds-tabstrip__new', leaving && 'ds-tabstrip__leaving')}
            >
              {tab.label}
            </Tab>
          ))}
        </TabList>
      </Tabs>
    </div>
  );
}

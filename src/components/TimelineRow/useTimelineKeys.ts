import { useCallback, useEffect, useRef } from 'react';
import type { FocusEvent, KeyboardEvent, RefObject } from 'react';

const ACTIONS = '.ds-timeline-topic-actions';
const WITH_ACTIONS = '.ds-timeline-topics__item--actions';
const TOPIC = '.ds-timeline-topic';
const TOGGLE = '.ds-section-head__toggle';

/** What Up and Down visit, in DOM order: period rows, topic main areas and anything else focusable in the list, never a topic's own buttons. */
function listItems(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('button, a[href], [tabindex]')).filter(
    (el) => !el.closest(`${ACTIONS}, [inert], [hidden], .ds-list-leave`),
  );
}

/** The period button above `el`: for a topic, the one of its own period; for a nested period, its month's. */
function periodAbove(el: HTMLElement): HTMLElement | null {
  const own = el.closest('section');
  const holder = el.matches(TOGGLE) ? own?.parentElement?.closest('section') : own;
  return holder?.querySelector<HTMLElement>(TOGGLE) ?? null;
}

/**
 * The keyboard of a timeline list whose topics have actions: one Tab stop (the topic last focused, else the topic in
 * view, else the first row), Up and Down between rows, Right and Left along a topic's main area, details and chat
 * buttons, Left again to the period. A list without topic actions is left as it is.
 */
export function useTimelineKeys(root: RefObject<HTMLDivElement>) {
  const active = useRef<HTMLElement | null>(null);
  const roving = useRef(false);

  const sync = useCallback(() => {
    const el = root.current;
    if (!el) return;
    roving.current ||= Boolean(el.querySelector(WITH_ACTIONS));
    if (!roving.current) return;
    const items = listItems(el);
    const stop =
      (active.current && items.includes(active.current) ? active.current : undefined) ??
      items.find((item) => item.getAttribute('aria-current') === 'location') ??
      items[0];
    el.querySelectorAll<HTMLElement>('button, a[href], [tabindex]').forEach((item) => {
      const next = item === stop ? 0 : -1;
      if (item.getAttribute('tabindex') !== String(next)) item.tabIndex = next;
    });
  }, [root]);

  // Periods fold and rows come and go without the list itself rendering, so the DOM is watched.
  useEffect(() => {
    sync();
    const el = root.current;
    if (!el || typeof MutationObserver === 'undefined') return undefined;
    const observer = new MutationObserver(sync);
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['inert', 'hidden', 'aria-current', 'class'] });
    return () => observer.disconnect();
  });

  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    active.current = target.closest(ACTIONS) ? (target.closest(WITH_ACTIONS)?.querySelector<HTMLElement>(TOPIC) ?? null) : target;
    sync();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const el = root.current;
    if (!el || !roving.current || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const { key } = event;
    if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) return;
    const target = event.target as HTMLElement;
    const inActions = Boolean(target.closest(ACTIONS));
    const row = target.closest<HTMLElement>(WITH_ACTIONS);
    const main = row?.querySelector<HTMLElement>(TOPIC);
    const go = (next: HTMLElement | null | undefined) => {
      if (!next) return;
      event.preventDefault();
      next.focus();
    };
    if (key === 'ArrowUp' || key === 'ArrowDown') {
      const items = listItems(el);
      const at = items.indexOf((inActions ? main : target) as HTMLElement);
      if (at < 0) return;
      // At either end the key goes on to the host (the search box above, the buttons under the list).
      go(items[at + (key === 'ArrowDown' ? 1 : -1)] ?? (inActions ? main : undefined));
      return;
    }
    if (row && main) {
      const line = [main, ...Array.from(row.querySelectorAll<HTMLElement>(`${ACTIONS} button`))];
      const at = line.indexOf(target);
      if (at < 0) return;
      if (key === 'ArrowRight') {
        event.preventDefault();
        line[at + 1]?.focus();
      } else go(at > 0 ? line[at - 1] : periodAbove(target));
      return;
    }
    const expanded = target.getAttribute('aria-expanded');
    if (target.matches(TOGGLE) && expanded === (key === 'ArrowRight' ? 'false' : 'true')) {
      event.preventDefault();
      target.click();
    } else if (key === 'ArrowLeft') go(periodAbove(target));
  };

  return { onFocus, onKeyDown };
}

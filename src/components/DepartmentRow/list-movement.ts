/*
 * The one movement of a line that comes or goes, on a DOM element: it sets where the movement starts, adds the class whose
 * keyframes run it (DepartmentRow.css) and cleans up when it ends.
 */
import { durationMs } from '../_internal/motion';

/** The times of the latest entrance of a list: rows added while it runs wait for its end, together. */
export type Movement = { start: number; end: number };

const VARS = ['height', 'pad-start', 'pad-end', 'margin-start', 'margin-end', 'opacity'].map((name) => `--ds-from-${name}`);
/** A row in movement: how to drop its listeners, when it ends, and its full height. */
const running = new WeakMap<HTMLElement, { stop: () => void; end: number; full: string }>();

export const rowGapOf = (list: Element): number => parseFloat(getComputedStyle(list).rowGap) || 0;

/** Changes apply at once: nothing can be seen (hidden document or list, closed section), a section is opening or closing by
    hand, or the list is inside a row that is leaving, which is the one movement of this change. */
export function isStill(list: Element): boolean {
  if (document.visibilityState === 'hidden') return true;
  if (list.closest('[hidden], .ds-fold:not(.is-open), .ds-panel-section.is-animating, .ds-list-leave')) return true;
  return typeof list.checkVisibility === 'function' && !list.checkVisibility();
}

/** How long a row added now waits: until the rows already waiting start, else until the running movement ends. */
export function movementDelay(movement: Movement, list: Element): number {
  const now = Date.now();
  const wrapper = list.closest<HTMLElement>('.ds-list-enter');
  const outer = wrapper ? (running.get(wrapper)?.end ?? now) - now : 0;
  const own = now < movement.start ? movement.start - now : movement.end - now;
  return Math.max(0, outer, own);
}

/**
 * Starts (or turns round) the movement of `row`. A row already moving starts from where it is. `gap` is the row gap of the
 * list that closes or opens with the row. `onEnd` of an exit runs once, at the end of the animation, or from a timer when the
 * end is never reported (hidden list, cancelled animation). The returned function drops this movement: its timer and
 * listeners go and `onEnd` never runs.
 */
export function moveRow(
  row: HTMLElement,
  kind: 'enter' | 'leave',
  { gap, movement, delay = 0, duration = 'base', onEnd }: { gap: number; movement: Movement; delay?: number; duration?: 'base' | 'fold'; onEnd?: () => void },
): () => void {
  const was = running.get(row);
  const now = getComputedStyle(row);
  // Where the movement starts, read before the class changes: a row that is already moving turns round from there.
  const from = [
    `${row.offsetHeight}px`,
    now.paddingTop,
    now.paddingBottom,
    now.marginTop,
    now.marginBottom,
    now.opacity || '1',
  ];
  was?.stop();
  row.classList.remove('ds-list-enter', 'ds-list-enter--fold', 'ds-list-leave');
  row.removeAttribute('inert');

  // The full height is read while no class holds the row (a row that turns round keeps the one it had).
  const full = was?.full ?? (kind === 'enter' ? `${row.offsetHeight}px` : from[0]!);
  if (kind === 'enter') {
    // A fresh row starts at nothing, with its gap closed.
    const start = was ? from : ['0px', '0px', '0px', '0px', `${-gap}px`, '0'];
    VARS.forEach((name, i) => row.style.setProperty(name, start[i]!));
    row.style.setProperty('--ds-enter-height', full);
    row.style.setProperty('--ds-list-delay', `${delay}ms`);
    row.classList.add('ds-list-enter');
    if (duration === 'fold') row.classList.add('ds-list-enter--fold');
  } else {
    VARS.forEach((name, i) => row.style.setProperty(name, from[i]!));
    row.style.setProperty('--ds-leave-gap', `${gap}px`);
    row.classList.add('ds-list-leave');
    row.setAttribute('inert', '');
  }

  const length = delay + durationMs(duration);
  const at = Date.now();
  if (kind === 'enter') {
    movement.start = at + delay;
    movement.end = at + length;
  } else if (at >= movement.start) {
    movement.start = at;
    movement.end = at + length;
  }

  const name = kind === 'enter' ? 'ds-list-enter' : 'ds-list-fold';
  const finish = (event?: Event) => {
    const animation = (event as AnimationEvent | undefined)?.animationName;
    if (event && (event.target !== row || (animation && animation !== name))) return;
    stop();
    running.delete(row);
    if (kind === 'enter') {
      row.classList.remove('ds-list-enter', 'ds-list-enter--fold');
      [...VARS, '--ds-enter-height', '--ds-list-delay'].forEach((v) => row.style.removeProperty(v));
    }
    onEnd?.();
  };
  const timer = setTimeout(finish, length + durationMs('fast'));
  const stop = () => {
    clearTimeout(timer);
    row.removeEventListener('animationend', finish);
    row.removeEventListener('animationcancel', finish);
  };
  row.addEventListener('animationend', finish);
  row.addEventListener('animationcancel', finish);
  const entry = { stop, end: at + length, full };
  running.set(row, entry);
  return () => {
    stop();
    if (running.get(row) === entry) running.delete(row);
  };
}

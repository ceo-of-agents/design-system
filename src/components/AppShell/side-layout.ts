/*
 * The width rule of a resizable side panel. One function, used by AppShell and by apps that need the same numbers (for
 * example to decide whether their timeline panel docks).
 */
import { tokens } from '../../tokens';

const px = (leaf: { value: string }): number => parseInt(leaf.value, 10);

const { size } = tokens;
const DEFAULT = px(size.panel.side);
const MIN = px(size.panel['side-min']);
const MAX = px(size.panel['side-max']);
const FLOOR = px(size.chat.floor);
const CHAT_MIN = px(size.chat.min);
const TIMELINE_RAIL = px(size.timeline.rail);
const TIMELINE_PANEL = px(size.timeline.panel);

export interface SideLayoutInput {
  /** Width of the shell body in pixels: the window minus the org rail. */
  bodyWidth: number;
  /** The width the person chose, or null for the default. A value that is not a finite number counts as null. */
  savedWidth: number | null;
  /** The person has the timeline open. */
  timelineOpen: boolean;
  /** The side panel is shown. */
  sideOpen: boolean;
}

export interface SideLayout {
  /** There is room to dock the timeline panel beside the chat. It never depends on the chosen width. */
  timelineDocks: boolean;
  /** Narrowest and widest panel of this moment. Equal when there is no choice of width. */
  min: number;
  max: number;
  /** The width the panel takes. */
  width: number;
  /** The narrowest the chat area may be. */
  chatMin: number;
}

/** The panel range and width once it is known whether the timeline is docked open. */
export function sideRange(bodyWidth: number, savedWidth: number | null, dockedOpen: boolean): Omit<SideLayout, 'timelineDocks'> {
  // The timeline rail column is always counted, so the panel keeps its width on screens that have none.
  const room = bodyWidth - TIMELINE_RAIL;
  const chatMin = dockedOpen ? CHAT_MIN : FLOOR;
  const max = Math.max(MIN, Math.floor(Math.min(MAX, room - chatMin - (dockedOpen ? TIMELINE_PANEL : 0))));
  const chosen = typeof savedWidth === 'number' && Number.isFinite(savedWidth) ? Math.round(savedWidth) : DEFAULT;
  return { min: MIN, max, width: Math.min(max, Math.max(MIN, chosen)), chatMin };
}

export function sideLayout({ bodyWidth, savedWidth, timelineOpen, sideOpen }: SideLayoutInput): SideLayout {
  const body = Number.isFinite(bodyWidth) ? bodyWidth : 0;
  // The threshold uses the default panel width, so dragging never docks or floats the timeline.
  const timelineDocks = body - TIMELINE_RAIL - TIMELINE_PANEL - CHAT_MIN >= (sideOpen ? DEFAULT : 0);
  return { timelineDocks, ...sideRange(body, savedWidth, timelineOpen && timelineDocks) };
}

/** The width a reset goes to: the default, or the nearest the range allows. */
export const defaultSideWidth = (min: number, max: number): number => Math.min(max, Math.max(min, DEFAULT));

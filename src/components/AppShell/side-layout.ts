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
const PREVIEW_MIN = px(size.preview.min);
const PREVIEW_DEFAULT_MAX = px(size.preview['default-max']);
const PREVIEW_DOCKED_MIN = px(size.preview['docked-min']);

/** What the side area holds: the usual panel, or a result preview with its own width rule. */
export type SideKind = 'panel' | 'preview';

export interface SideLayoutInput {
  /** Width of the shell body in pixels: the window minus the org rail. */
  bodyWidth: number;
  /** The width the person chose, or null for the default. A value that is not a finite number counts as null. */
  savedWidth: number | null;
  /** The person has the timeline open. */
  timelineOpen: boolean;
  /** The side panel is shown. */
  sideOpen: boolean;
  /** Default `panel`. `preview` applies the preview's range, default and docking rule; pass the preview's saved width. */
  sideKind?: SideKind;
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
export function sideRange(bodyWidth: number, savedWidth: number | null, dockedOpen: boolean, sideKind: SideKind = 'panel'): Omit<SideLayout, 'timelineDocks'> {
  // The timeline rail column is always counted, so the panel keeps its width on screens that have none.
  const room = bodyWidth - TIMELINE_RAIL;
  const chatMin = dockedOpen ? CHAT_MIN : FLOOR;
  if (sideKind === 'preview') {
    const most = Math.max(PREVIEW_MIN, Math.floor(room - chatMin - (dockedOpen ? TIMELINE_PANEL : 0)));
    const wanted =
      typeof savedWidth === 'number' && Number.isFinite(savedWidth)
        ? Math.round(savedWidth)
        : defaultPreviewWidth(bodyWidth, dockedOpen, PREVIEW_MIN, most);
    return { min: PREVIEW_MIN, max: most, width: Math.min(most, Math.max(PREVIEW_MIN, wanted)), chatMin };
  }
  const max = Math.max(MIN, Math.floor(Math.min(MAX, room - chatMin - (dockedOpen ? TIMELINE_PANEL : 0))));
  const chosen = typeof savedWidth === 'number' && Number.isFinite(savedWidth) ? Math.round(savedWidth) : DEFAULT;
  return { min: MIN, max, width: Math.min(max, Math.max(MIN, chosen)), chatMin };
}

export function sideLayout({ bodyWidth, savedWidth, timelineOpen, sideOpen, sideKind = 'panel' }: SideLayoutInput): SideLayout {
  const body = Number.isFinite(bodyWidth) ? bodyWidth : 0;
  // The threshold uses the default panel width, so dragging never docks or floats the timeline.
  const least = sideKind === 'preview' ? PREVIEW_DOCKED_MIN : DEFAULT;
  const timelineDocks = body - TIMELINE_RAIL - TIMELINE_PANEL - CHAT_MIN >= (sideOpen ? least : 0);
  return { timelineDocks, ...sideRange(body, savedWidth, timelineOpen && timelineDocks, sideKind) };
}

/** The width a reset goes to: the default, or the nearest the range allows. */
export const defaultSideWidth = (min: number, max: number): number => Math.min(max, Math.max(min, DEFAULT));

/** The preview's default, and where its reset goes: half of the chat plus side area, at most `size.preview.default-max`. */
export function defaultPreviewWidth(bodyWidth: number, dockedOpen: boolean, min: number, max: number): number {
  const area = bodyWidth - TIMELINE_RAIL - (dockedOpen ? TIMELINE_PANEL : 0);
  return Math.min(max, Math.max(min, Math.min(PREVIEW_DEFAULT_MAX, Math.floor(area / 2))));
}

import { tokens } from './generated/tokens';
import type { Theme } from './generated/tokens';
import { contrastRatio } from './utils/contrast';

type Leaf = { readonly light: string; readonly dark: string };

export interface ContrastPair {
  readonly role: string;
  readonly foreground: string;
  readonly background: string;
  readonly min: number;
  readonly fg: Leaf;
  readonly bg: Leaf;
}

type Row = readonly [foreground: string, background: string, min: number, role: string];

/** Pairs the system promises. Names are colour token paths without the leading color. */
const required: readonly Row[] = [
  ['text.primary', 'bg.page', 4.5, 'Body, titles'],
  ['text.primary', 'bg.side', 4.5, 'Body, titles'],
  ['text.primary', 'bg.raised', 4.5, 'Body, titles'],
  ['text.primary', 'bg.soft', 4.5, 'Body, titles'],
  ['text.secondary', 'bg.page', 4.5, 'Secondary text'],
  ['text.secondary', 'bg.side', 4.5, 'Secondary text'],
  ['text.secondary', 'bg.raised', 4.5, 'Secondary text'],
  ['text.secondary', 'bg.soft', 4.5, 'Secondary text'],
  ['text.muted', 'bg.page', 4.5, 'Meta, hints, ages'],
  ['text.muted', 'bg.side', 4.5, 'Meta, hints, ages'],
  ['text.muted', 'bg.raised', 4.5, 'Meta, hints, ages'],
  ['text.muted', 'bg.soft', 4.5, 'Meta, hints, ages'],
  ['text.on-primary', 'action.primary.bg', 4.5, 'Primary button label'],
  ['text.on-primary', 'action.primary.bg.hover', 4.5, 'Primary button label'],
  ['text.on-primary', 'action.primary.bg.pressed', 4.5, 'Primary button label'],
  ['action.quiet.fg', 'action.quiet.bg', 4.5, 'Quiet button label'],
  ['action.quiet.fg', 'action.quiet.bg.hover', 4.5, 'Quiet button label'],
  ['action.quiet.fg', 'action.quiet.bg.pressed', 4.5, 'Quiet button label'],
  ['action.ghost.fg', 'bg.page', 4.5, 'Ghost button label'],
  ['action.ghost.fg', 'bg.side', 4.5, 'Ghost button label'],
  ['action.ghost.fg', 'action.ghost.bg.hover', 4.5, 'Ghost button label'],
  ['action.destructive.fg', 'action.destructive.bg', 4.5, 'Destructive label'],
  ['action.destructive.fg', 'action.destructive.bg.hover', 4.5, 'Destructive label'],
  ['action.destructive.fg', 'bg.page', 4.5, 'Destructive label'],
  ['action.destructive-solid.fg', 'action.destructive-solid.bg', 4.5, 'Destructive confirm label'],
  ['action.destructive-solid.fg', 'action.destructive-solid.bg.hover', 4.5, 'Destructive confirm label'],
  ['action.destructive-solid.fg', 'action.destructive-solid.bg.pressed', 4.5, 'Destructive confirm label'],
  ['you.fg', 'bg.page', 4.5, 'Links, waiting counts'],
  ['you.fg', 'bg.side', 4.5, 'Links, waiting counts'],
  ['you.fg', 'bg.raised', 4.5, 'Links, waiting counts'],
  ['you.fg', 'bg.soft', 4.5, 'Links, waiting counts'],
  ['you.fg', 'you.bg', 4.5, 'Links, waiting counts'],
  ['text.on-you', 'you.fg', 4.5, 'Waiting badge count'],
  ['live.fg', 'bg.page', 4.5, 'Working mark'],
  ['live.fg', 'bg.side', 4.5, 'Working mark'],
  ['live.fg', 'bg.raised', 4.5, 'Working mark'],
  ['live.fg', 'bg.soft', 4.5, 'Working mark'],
  ['status.danger.fg', 'status.danger.bg', 4.5, 'Status danger'],
  ['status.danger.fg', 'bg.page', 4.5, 'Status danger'],
  ['status.danger.fg', 'bg.side', 4.5, 'Status danger'],
  ['status.danger.fg', 'bg.raised', 4.5, 'Status danger'],
  ['status.warning.fg', 'status.warning.bg', 4.5, 'Status warning'],
  ['status.warning.fg', 'bg.page', 4.5, 'Status warning'],
  ['status.warning.fg', 'bg.side', 4.5, 'Status warning'],
  ['status.warning.fg', 'bg.raised', 4.5, 'Status warning'],
  ['status.success.fg', 'status.success.bg', 4.5, 'Status success'],
  ['status.success.fg', 'bg.page', 4.5, 'Status success'],
  ['status.success.fg', 'bg.side', 4.5, 'Status success'],
  ['status.success.fg', 'bg.raised', 4.5, 'Status success'],
  ['status.neutral.fg', 'status.neutral.bg', 4.5, 'Neutral chip'],
  ['border.control', 'bg.page', 3, 'Input, checkbox, radio, switch track'],
  ['border.control', 'bg.side', 3, 'Input, checkbox, radio, switch track'],
  ['border.control', 'bg.raised', 3, 'Input, checkbox, radio, switch track'],
  ['border.control', 'bg.soft', 3, 'Input, checkbox, radio, switch track'],
  ['control.on', 'bg.page', 3, 'Checked control fill'],
  ['control.on', 'bg.side', 3, 'Checked control fill'],
  ['control.on', 'bg.raised', 3, 'Checked control fill'],
  ['control.mark', 'control.on', 3, 'Check mark, thumb on'],
  ['control.thumb', 'border.control', 3, 'Switch thumb off'],
  ['focus.ring', 'bg.page', 3, 'Focus ring (2 px offset, against the surrounding surface)'],
  ['focus.ring', 'bg.side', 3, 'Focus ring (2 px offset, against the surrounding surface)'],
  ['focus.ring', 'bg.raised', 3, 'Focus ring (2 px offset, against the surrounding surface)'],
  ['focus.ring', 'bg.soft', 3, 'Focus ring (2 px offset, against the surrounding surface)'],
  ['focus.ring', 'bg.overlay', 3, 'Focus ring (2 px offset, against the surrounding surface)'],
  ['status.danger.border', 'bg.page', 3, 'Field error border'],
  ['status.danger.border', 'bg.side', 3, 'Field error border'],
  ['look.neutral.glyph', 'look.neutral.bg', 4.5, 'Department look neutral: glyph on tile'],
  ['look.steel.glyph', 'look.steel.bg', 4.5, 'Department look steel: glyph on tile'],
  ['look.silver.glyph', 'look.silver.bg', 4.5, 'Department look silver: glyph on tile'],
  ['look.blue.glyph', 'look.blue.bg', 4.5, 'Department look blue: glyph on tile'],
  ['look.navy.glyph', 'look.navy.bg', 4.5, 'Department look navy: glyph on tile'],
  ['look.pink.glyph', 'look.pink.bg', 4.5, 'Department look pink: glyph on tile'],
  ['look.fuchsia.glyph', 'look.fuchsia.bg', 4.5, 'Department look fuchsia: glyph on tile'],
  ['look.plum.glyph', 'look.plum.bg', 4.5, 'Department look plum: glyph on tile'],
  ['look.lime.glyph', 'look.lime.bg', 4.5, 'Department look lime: glyph on tile'],
  ['look.moss.glyph', 'look.moss.bg', 4.5, 'Department look moss: glyph on tile'],
  ['avatar.person.fg', 'avatar.person.bg', 4.5, 'CEO circle initial'],
  ['avatar.cos.fg', 'avatar.cos.bg', 4.5, 'Chief of staff circle initial'],
  ['status.danger.icon', 'status.danger.bg', 3, 'Status danger icon'],
  ['status.danger.icon', 'bg.page', 3, 'Status danger icon'],
  ['status.warning.icon', 'status.warning.bg', 3, 'Status warning icon'],
  ['status.warning.icon', 'bg.page', 3, 'Status warning icon'],
  ['status.success.icon', 'status.success.bg', 3, 'Status success icon'],
  ['status.success.icon', 'bg.page', 3, 'Status success icon'],
  ['status.neutral.icon', 'status.neutral.bg', 3, 'Neutral status icon'],
  ['status.info.icon', 'status.info.bg', 3, 'Info status icon'],
  // Molecules A: tabs, option rows, panel section, timeline rows (text on the pressed and selected soft fills).
  // Muted text on bg.soft.hover is 4.29 in light, so a pressed row steps its muted text to secondary.
  ['text.primary', 'bg.soft.hover', 4.5, 'Pressed row, tab, option'],
  ['text.secondary', 'bg.soft.hover', 4.5, 'Pressed row, tab, option'],
  ['text.primary', 'bg.selected', 4.5, 'Selected row, tab'],
  ['text.secondary', 'bg.selected', 4.5, 'Selected row, tab'],
  ['text.muted', 'bg.selected', 4.5, 'Selected row, tab'],
  // Molecules (group B): menu, popover, toast, dialog and lightbox sit on the overlay surface; banners on status tints.
  ['text.primary', 'bg.overlay', 4.5, 'Menu, popover, toast, dialog title'],
  ['text.secondary', 'bg.overlay', 4.5, 'Menu icon, dialog body'],
  ['text.muted', 'bg.overlay', 4.5, 'Menu description, popover key'],
  ['status.danger.fg', 'bg.soft', 4.5, 'Danger menu item on hover'],
  ['status.danger.fg', 'bg.overlay', 4.5, 'Danger menu item'],
  ['status.danger.fg', 'bg.soft.hover', 4.5, 'Danger menu item pressed'],
  ['status.danger.icon', 'bg.overlay', 3, 'Danger menu icon, error toast mark'],
  ['status.danger.icon', 'bg.soft', 3, 'Danger menu icon on hover'],
  ['status.success.icon', 'bg.overlay', 3, 'Success toast mark'],
  ['action.ghost.fg', 'bg.overlay', 4.5, 'Ghost button on an overlay'],
  ['action.ghost.fg', 'bg.soft', 4.5, 'Cancel in the confirm bar'],
  ['action.quiet.fg', 'status.warning.bg', 4.5, 'Banner button'],
  ['text.primary', 'status.warning.bg', 4.5, 'Warning banner text'],
  ['text.primary', 'status.danger.bg', 4.5, 'Danger banner text'],
  ['text.secondary', 'bg.soft', 4.5, 'Neutral banner icon'],
];

/** Disabled labels are exempt from WCAG; the system aims for 3:1 and reports it separately. */
const disabled: readonly Row[] = [
  ['text.disabled', 'bg.page', 3, 'Disabled label'],
  ['text.disabled', 'bg.side', 3, 'Disabled label'],
  ['text.disabled', 'bg.soft', 3, 'Disabled label'],
  ['text.disabled', 'bg.overlay', 3, 'Disabled menu item'],
];

/** Resolves a token path such as action.primary.bg to its leaf, using the default segment for a group. */
function leaf(path: string): Leaf {
  let node: unknown = tokens.color;
  for (const seg of path.split('.')) node = (node as Record<string, unknown>)[seg];
  const n = node as Record<string, unknown>;
  const resolved = 'light' in n ? n : (n['default'] as Record<string, unknown> | undefined);
  if (!resolved || !('light' in resolved)) throw new Error(`Unknown colour token: ${path}`);
  return resolved as unknown as Leaf;
}

const build = (rows: readonly Row[]): readonly ContrastPair[] =>
  rows.map(([foreground, background, min, role]) => ({
    role,
    foreground,
    background,
    min,
    fg: leaf(foreground),
    bg: leaf(background),
  }));

export const requiredPairs: readonly ContrastPair[] = build(required);
export const disabledPairs: readonly ContrastPair[] = build(disabled);

export function measure(p: ContrastPair, theme: Theme): number {
  return contrastRatio(p.fg[theme], p.bg[theme]);
}

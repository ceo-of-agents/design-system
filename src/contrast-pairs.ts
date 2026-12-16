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

const c = tokens.color;

const pair = (role: string, fg: Leaf, fgName: string, bg: Leaf, bgName: string, min: number): ContrastPair => ({
  role,
  foreground: fgName,
  background: bgName,
  min,
  fg,
  bg,
});

const surfaces = [
  ['bg.page', c.bg.page],
  ['bg.side', c.bg.side],
  ['bg.soft', c.bg.soft.default],
  ['bg.raised', c.bg.raised],
] as const;

const controlSurfaces = surfaces.filter(([name]) => name !== 'bg.raised');
const ringSurfaces = [...surfaces, ['bg.overlay', c.bg.overlay] as const];

/** The pairs the system promises, with the minimum WCAG 2.x ratio each must reach. */
export const requiredPairs: readonly ContrastPair[] = [
  ...(['primary', 'secondary', 'muted'] as const).flatMap((k) =>
    surfaces.map(([name, bg]) => pair('text', c.text[k], `text.${k}`, bg, name, 4.5)),
  ),
  ...controlSurfaces.map(([name, bg]) => pair('control border', c.border.control.default, 'border.control', bg, name, 3)),
  ...ringSurfaces.map(([name, bg]) => pair('focus ring', c.you.fg, 'you.fg', bg, name, 3)),
  pair('filled button', c.text['on-primary'], 'text.on-primary', c.action.primary.bg.default, 'action.primary.bg', 4.5),
];

export function measure(p: ContrastPair, theme: Theme): number {
  return contrastRatio(p.fg[theme], p.bg[theme]);
}

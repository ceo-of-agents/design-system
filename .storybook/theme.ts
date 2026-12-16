import { create } from '@storybook/theming/create';
import { tokens } from '../src/tokens';

// Storybook themes cannot read CSS variables, so the light semantic values are read from the built tokens.
const c = tokens.color;

export const theme = create({
  base: 'light',
  brandTitle: 'CEO of Agents design system',
  brandUrl: 'https://github.com/ceo-of-agents/design-system',
  // The flat mark is for dark backgrounds only, so it sits on an ink tile (see assets/logo-tile.svg).
  brandImage: './logo-tile.svg',
  brandTarget: '_blank',

  fontBase: tokens.font.family.sans.light,
  fontCode: tokens.font.family.mono.light,

  appBg: c.bg.side.light,
  appContentBg: c.bg.page.light,
  appPreviewBg: c.bg.page.light,
  appBorderColor: c.border.edge.light,
  appBorderRadius: 8,

  textColor: c.text.primary.light,
  textInverseColor: c.text['on-primary'].light,
  textMutedColor: c.text.muted.light,

  colorPrimary: c.action.primary.bg.default.light,
  colorSecondary: c.action.primary.bg.default.light,

  barBg: c.bg.page.light,
  barTextColor: c.text.muted.light,
  barHoverColor: c.text.primary.light,
  barSelectedColor: c.text.primary.light,

  inputBg: c.bg.page.light,
  inputBorder: c.border.control.light,
  inputTextColor: c.text.primary.light,
  inputBorderRadius: 8,
});

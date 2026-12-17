import { create } from '@storybook/theming/create';
import { tokens } from '../src/tokens';

// Storybook themes cannot read CSS variables, so the light semantic values are read from the built tokens.
const c = tokens.color;

export const theme = create({
  base: 'light',
  // The tile (assets/logo-tile.svg) beside the name, set in the brand font. brandImage would hide the name,
  // so the image sits inside brandTitle. The wordmark colour is color.text.primary (light).
  brandTitle: `<span style="display:inline-flex;align-items:center;gap:8px;font-family:${tokens.font.family.sans.light};font-weight:600;font-size:14px;line-height:20px;color:${c.text.primary.light}"><img src="./logo-tile.svg" width="24" height="24" alt="" />CEO of Agents design system</span>`,
  brandUrl: 'https://github.com/ceo-of-agents/design-system',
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

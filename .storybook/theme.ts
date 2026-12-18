import { create } from '@storybook/theming/create';
import { tokens } from '../src/tokens';

// Storybook themes cannot read CSS variables, so the semantic values are read from the built tokens.
const c = tokens.color;

export const theme = create({
  base: 'dark',
  // The tile (assets/logo-tile.svg) beside the name, set in the brand font. brandImage would hide the name,
  // so the image sits inside brandTitle. The wordmark colour is color.text.primary.
  brandTitle: `<span style="display:inline-flex;align-items:center;gap:8px;font-family:${tokens.font.family.sans.value};font-weight:600;font-size:14px;line-height:20px;color:${c.text.primary.value}"><img src="./logo-tile.svg" width="24" height="24" alt="" />CEO of Agents design system</span>`,
  brandUrl: 'https://github.com/ceo-of-agents/design-system',
  brandTarget: '_blank',

  fontBase: tokens.font.family.sans.value,
  fontCode: tokens.font.family.mono.value,

  appBg: c.bg.side.value,
  appContentBg: c.bg.page.value,
  appPreviewBg: c.bg.page.value,
  appBorderColor: c.border.edge.value,
  appBorderRadius: 8,

  textColor: c.text.primary.value,
  textInverseColor: c.text['on-primary'].value,
  textMutedColor: c.text.muted.value,

  colorPrimary: c.action.primary.bg.default.value,
  colorSecondary: c.action.primary.bg.default.value,

  barBg: c.bg.page.value,
  barTextColor: c.text.muted.value,
  barHoverColor: c.text.primary.value,
  barSelectedColor: c.text.primary.value,

  inputBg: c.bg.page.value,
  inputBorder: c.border.control.value,
  inputTextColor: c.text.primary.value,
  inputBorderRadius: 8,
});

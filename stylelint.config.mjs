// The coherence rule: component CSS never holds a raw colour, size or duration.
// Every such value comes from a token (a var(--...) reference).
// 0 stays allowed because it needs no unit. Percentages, fr, vh/vw and unitless numbers are not banned.
export default {
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': [
      'rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch', 'oklab', 'oklch', 'color', 'color-mix', 'light-dark',
    ],
    'unit-disallowed-list': [
      'px', 'rem', 'em', 'pt', 'pc', 'cm', 'mm', 'in', 'ch', 'ex', 'ms', 's',
    ],
    'declaration-no-important': null,
  },
};

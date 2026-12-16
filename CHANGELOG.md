# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/) and versions follow [semver](https://semver.org/).

## [Unreleased]

### Changed

- Tokens v1 replace the first seed: no existing colour changed; `type.display` and `size.page.*` are removed (brand page only). The primitives documentation block no longer repeats semantic look tokens.

### Added

- Package scaffold: TypeScript strict, tsup build, ESLint 9, Vitest.
- W3C design tokens (`tokens/primitive.json`, `tokens/semantic.json`) with light and dark values, built with Style Dictionary 4 to `tokens.css` and a typed `tokens` object.
- Albert Sans and JetBrains Mono as woff2 with `fonts.css` (SIL OFL 1.1).
- Base layer: font, selection colour, focus ring, reduced motion.
- Coherence lint (Stylelint) that rejects raw colours, sizes and durations.
- Contrast tests (WCAG 2.x) for the required pairs in both themes.
- Storybook 8 with a Light / Dark / System toolbar and foundation stories: colours, typography, spacing, radii, elevation, motion, icons, contrast.
- Action and form-control atoms: Button, IconButton, Link, TextInput (with search), Textarea, Select (with quiet variant), Checkbox, Radio and RadioGroup, Switch. Each has a state grid and a light and dark story, and tests for roles, keyboard, states and axe.
- Display atoms: Icon, Badge, Counter, Dot, Chip, FileChip, FilterChip, Avatar, StatusMark, Spinner, Skeleton, ProgressBar, Divider, Tooltip, ShortcutHint. Each has a state grid, a playground, a light and dark story, and tests for roles, keyboard and axe.
- Tokens v1: look tokens (ten department looks, bg and glyph per theme), avatar tokens, status border and icon tokens, selection tokens, layout and breakpoint tokens, avatar radius, select width and measure tokens. Required contrast pairs now cover looks, status icons and avatars.
- CI workflow; a disabled GitHub Pages workflow for Storybook.

# ceo-of-agents design system

Design tokens, base styles and React components shared by the ceo-of-agents desktop app and website. The visual identity is called Quiet: ink on paper, with colour only where you are needed (violet) or an agent is working (teal).

Status: pre-release (0.x). The package is `private` until the first stable tag.

## What is in the box

| Part | Where | Output |
|---|---|---|
| Tokens (W3C design tokens JSON) | `tokens/primitive.json`, `tokens/semantic.json` | `dist/tokens.css`, typed `tokens` object |
| Fonts (Albert Sans, JetBrains Mono, woff2) | `fonts/`, `fonts.css` | copied as is |
| Base layer and component CSS | `src/base.css`, `src/styles.css` | `dist/styles.css` |
| React components | `src/` | `dist/index.js` + types |
| Storybook (opens on an Overview page, then Foundations and Components) | `stories/`, `.storybook/`, `assets/` | `storybook-static/` |

Storybook is published at https://ceo-of-agents.github.io/design-system/.

## Local development

Requires Node 20 or newer (`.nvmrc` pins 22).

```sh
npm ci
npm run storybook        # http://localhost:6006, opens on the Overview page
```

| Script | What it does |
|---|---|
| `npm run tokens` | Build `dist/tokens.css` and `src/generated/tokens.ts` from `tokens/` |
| `npm run lint` | ESLint and the Stylelint coherence rule |
| `npm run typecheck` | TypeScript, strict |
| `npm test` | Vitest: token build, contrast, coherence lint |
| `npm run build` | Tokens, JS and types (tsup), bundled CSS (esbuild) into `dist/` |
| `npm run build-storybook` | Static Storybook |

## Tokens

Two layers:

- **Primitive** (`tokens/primitive.json`): raw scales such as `color.neutral.925` or `dimension.16`. They have no meaning. Components never use them.
- **Semantic** (`tokens/semantic.json`): a name for a job, such as `color.bg.raised` or `color.action.primary.bg.hover`. Semantic tokens alias primitives with `{path}`.

Names follow `<category>.<role>.<variant>.<state>` (`color.text.on-primary`, `size.control.sm`). A segment named `default` is dropped from the CSS name: `color.bg.soft.default` becomes `--color-bg-soft`. Composite typography tokens become `--font-<role>` and `--tracking-<role>`.

Each token has one value, in `$value`. The system is dark only: there is no theme switch.

### Breakpoints

Regions adapt by their own width, not by the window. CSS `@container` conditions cannot read custom properties, so the four breakpoints (`size.breakpoint.centre-compact` 720, `composer-compact` 600, `settings-compact` 760, `skills-compact` 560) are exported in the typed `tokens` object (`tokens.size.breakpoint.*`) and any component CSS that needs one inlines the same value in its `@container` rule (atoms do not use them).

### Stream colors

`color.stream.<name>.bg`, `.bg.hover`, `.bg.pressed` and `.fg` (blue, pink, lime, fuchsia, navy, plum; `streamColorNames`, in the order to give them out) fill the label of a stream. The rest fill aliases the look of the same name, so the two can change apart. The name carries the meaning, never the color alone.

### Department looks and avatars

`color.look.<name>.bg` and `.glyph` (ten looks) fill only a department avatar tile, always with a 1 px `color.avatar.border`. They are identity, not meaning: never text, dots, borders or backgrounds (a stream label uses its own tokens). `color.avatar.person` and `color.avatar.cos` colour the person and chief of staff circles. Violet and teal never fill an avatar. A custom colour is drawn as given, with `color.look.custom.glyph-ink` or `.glyph-paper` chosen by contrast.

## Dark only

The system has one look, dark. `tokens.css` declares every semantic token once on `:root` and sets `color-scheme: dark`, so native controls match. There is no theme attribute and no system-preference branch.

## The coherence rule

Component CSS never contains a raw colour, a raw size or a raw duration. Every value is a token reference such as `var(--space-8)`. `npm run lint:css` fails on hex colours, `rgb()`/`hsl()` and other colour functions, named colours, and `px`, `rem`, `em`, `ms` and `s` units under `src/` and `stories/`. `0` is allowed. A test plants raw values and checks the lint rejects them. Components may use semantic tokens only, never `--p-*` primitives.

Text colours are also checked: `npm test` measures WCAG 2.x contrast for the required pairs and fails below the threshold.

## Components

| Component | States covered |
|---|---|
| `Button` (primary, quiet, ghost, destructive, danger, option; sm, md; leading icon, block) | default, hover, pressed, focus-visible, disabled, loading (shared spinner before the label) |
| `IconButton` (ghost, primary, overlay; xs, sm, md; required `label`) | default, hover, pressed, focus-visible, disabled, toggled |
| `Link`, `LinkButton` | default, hover, focus-visible; external |
| `TextInput` (text, code, search), `Textarea` (default, composer; optional autosize) | default, hover, focus, filled, disabled, error |
| `Select` (default, quiet; settings width) | default, hover, focus, disabled, error |
| `Checkbox`, `Radio` and `RadioGroup`, `Switch` | off, on, mixed (checkbox); default, hover, focus-visible, disabled |
| `Icon` (12, 16, 20; decorative or labelled) | sizes |
| `Badge`, `Counter` (99+, pops when the waiting count changes), `Dot` (live work only) | tones, sizes, ring |
| `Chip` (kind, urgency, status, hint; compact), `FileChip` (removable, openable), `FilterChip` (toggle) | default, hover, pressed, focus-visible, selected, disabled |
| `StreamFilter` (All, one chip per stream, "+N" with a popover of checkboxes, the chip without a stream; two rows at most; controlled, several on) | rest, hover, pressed, on, focus-visible, cut name with tooltip, narrow |
| `FilterStatus` (what a filter hides, then the link that clears it; a polite live region) | with text, empty |
| `Avatar` (person, cos, department, org; 20 to 96; department looks, custom colour, icon), `OrgTile` | picture, icon, initials; org tile hover, active, count, working dot |
| `StatusMark` (done, working, waiting, action, failed; health: fine, syncing) | all tones |
| `Spinner` (12, 16) | still arc under reduced motion |
| `Skeleton` (with `SkeletonGroup`), `ProgressBar` (always a value; undo-window drain), `Divider` (rule, day divider) | variants |
| `Tooltip` (top, bottom, left, right), `ShortcutHint` | hover and focus after a delay, Escape to hide |
| `Tabs`, `TabList`, `Tab`, `TabPanel` (conversation, underline, list; busy dot, close button) | default, hover, pressed, selected, focus-visible, busy, disabled |
| `FormField` (stacked, inline, read-only; label, hint, error) | default, focus, filled, error, disabled |
| `SettingsRow`, `SettingsGroup` (select, checkbox, switch, button group, read-only value, stacked) | default, hover, focus, disabled, pending |
| `OptionGroup`, `OptionRow` (single, multiple, other; letter or control mark; recommended) | default, hover, pressed, selected, focus-visible, disabled |
| `PanelSection` (soft badge or plain count, trailing actions, compact) | expanded, collapsed, hover, pressed, focus-visible, count changing |
| `Timeline`, `TimelinePeriod`, `TimelineTopic` (period, topic, here, found) | default, hover, pressed, focus-visible, here, found, expanded |
| `SelectionAction` (Reply button or a sentence; above or below a selection, kept inside its container) | default, tooltip with shortcut, all placements, two messages |
| `Menu` (plain, rich, danger item, separators; button or context trigger; start or end aligned, flips; radio items, groups, one level of submenu) | default, hover and keyboard focus, pressed, disabled (skipped by Up and Down), danger |
| `ModelPicker` (model and effort in one trigger and menu; chat or field) | open, submenus, loading, failed, outside the list, long names, disabled |
| `Popover` (title, key-value rows, actions; non-modal dialog) | default, first control focus-visible |
| `Toast` (plain, success with Undo, error with Try again, notice), `ToastStack` (region, newest three, pause on hover and focus) | default, control hover, focus-visible; errors stay until dismissed |
| `Banner` (warning, danger, neutral; alert or status) | default, action hover, pressed, focus-visible, loading |
| `ConfirmBar` (confirm primary in Settings, quiet in the composer) | default, cancel focus on open, confirm hover and pressed |
| `Dialog` (sm, lg; head close, body, actions), `ConfirmDialog` (choice, destructive, command) | open, busy, error; focus trap, inert page, focus return |
| `Lightbox` (image, previous, next, counter, close; optional name, description, zoom, backing switch and actions, `windowButtonsInset`) | first, middle, last image; control hover, focus-visible, pressed; zoomed, both backings, disabled action, beside the window buttons |
| `PictureTile`, `PictureGroup` (a picture in an answer: stage, name, `more` menu; grid of equal stages with "show more") | ready, hover, focus-visible, pressed, being made, loading, problem, open beside the chat; one to many, narrow |
| `ResultCard` (a result of an agent in the chat: thumbnail or type icon, title button over the whole card, `more` menu) | default, hover, focus-visible, open, changing, changed, not found, too large, opens outside, outside the folders |
| `ResultFullView` (a result over the whole window: header with the exit button, `actions` and the X, `banner`, a scrolling document column or a page under its page line) | document, page, new version, message, banner, long text |
| `PageLine` (the line about an isolated page: the sentence, and the new version with its button) | sentence alone, with new version, narrow |
| `TableScroll` (the box around a table: it scrolls sideways with a visible scrollbar, edge fades, a Tab stop and a name, only while the table does not fit) and `MarkdownBody` `wideTables` (the column of a document follows its widest table, up to `size.measure-wide`) | fits, scrolls at start, middle and end, focus-visible, wide document |
| `ResultPreview` (the side area with a result: Panel and Result tabs, actions, title, meta, notice line, pager, scrolling body), with `AppShell` `sideKind` and `previewResize` | ready, loading, error, empty, panel view, closed, 360 wide |
| `Card` (static, soft, compact), `InteractiveCard` (button or link) | default, hover, focus-visible, selected, disabled |
| `DepartmentList`, `DepartmentRow` (avatar, "Name (Role)", revealed actions, working Dot, truncation tooltip) | default, hover, focus-within, working, truncated, disabled |
| `SkillsList` (select or open mode), `SkillsRow` (chips, stacked org tiles, Connect button, `copies`), `SkillsCopyLine` (note, two chips, department avatars or a "Not connected" text), `SkillsRowSkeleton` | default, hover, focus-visible, selected, skeleton, copies folded and open, narrow |
| `EmptyState` (panel, icon, full, error, thread start) | each form |
| `FileAttachment` (removable, openable), `ImageAttachment` (thumbnail, message tile), `ReplyChip`, `AttachmentList` (focus after removal) | default, hover, pressed, focus-visible, uploading, error |

`danger` is a red solid fill: use it only as the primary of a destructive confirm dialog. Every component has a "State grid" story.

## Adding a component

1. Create `src/components/<Name>/<Name>.tsx` and `<Name>.css` (plain global CSS, class names prefixed `ds-`).
2. Take every visible string and every `aria-label` as a prop. Components never hardcode text.
3. Use semantic tokens only. Cover default, hover, pressed, focus-visible, disabled, and the states that apply (loading, selected, error, on/off/mixed).
4. Add `@import "./components/<Name>/<Name>.css";` to `src/styles.css` and export the component from `src/index.ts`.
5. Add `<Name>.stories.tsx` showing every state.
6. Add a test with Testing Library for keyboard operation and states.

## Using the package

See [docs/consumption.md](docs/consumption.md). In short:

```ts
import '@ceo-of-agents/design-system/fonts.css';
import '@ceo-of-agents/design-system/tokens.css';
import '@ceo-of-agents/design-system/styles.css';
import { tokens } from '@ceo-of-agents/design-system/tokens';
```

## Licence

Code: MIT, see [LICENSE](LICENSE). Fonts: SIL Open Font License 1.1, with the licence files next to them in `fonts/`.

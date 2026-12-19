# Changelog

All notable changes are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/) and versions follow [semver](https://semver.org/).

## [Unreleased]

### Added

- `StreamingCaret` (exported): the streaming caret on its own, for an app that renders streamed text itself. `SettingsOrg` `initials` (one or two letters for the org tile; derived from `name` when unset). `SkillsArea` `windowButtonsInset`, like `SettingsPanel` and `CreateOrgWizard`.
- Chat remainders, optional props and no change when unset (#31, #32, #33, #34): `useThreadHistory({ total, initial, page, onLoadOlder })` (paged history: draw the newest rows, add a page above when a sentinel comes within one viewport height, keep the reading position), `ChatThread` `loadingOlder` (aria-busy and a delayed spinner) and `topSentinelRef`, class `ds-thread-row` on messages (rows off screen are skipped with `content-visibility: auto`; the last two rows, a row with focus or the pointer and `is-live` rows are not); `StreamingText` `renderMarkdown` (the app's safe renderer inside a `MarkdownBody`, an unfinished marker held back, an open code fence drawn as a code block) and a teal caret in both modes (pulses on the shared live phase, `border-width.ring` wide, static under reduced motion, fades out when the stream ends), plus the helper `releasableMarkdown`; icons `video`, `audio` and `file-text` (adapted from Lucide) with `fileKindIcon(mimeType)` and `FileAttachment` `mimeType` (the `icon` prop still wins); `TimelineRail` is two Tab stops (a roving list of periods, then the expand button) with Up, Down, Home and End, an inset focus ring, focus returned to the button that opened the panel, and `TimelinePanel` `initialFocusId`; `TopicLine` `open` and `overlaid` (it fades out and rises, then folds, then unmounts; one frame under reduced motion) and the jump button leaves the same way, moving focus to the log when pressed; `PermissionCard` `onLeft` (after the fade, a fold of its height and gap, or down to the resolved line) and `returnFocusRef`, moving focus to the next pending card, else `returnFocusRef`, else the log.
- `UsageChip` `stale` (the last refresh failed and the previous reading stays, drawn dimmed) and token `opacity.stale` (0.6, CSS `--opacity-stale`). Refs #21.
- Chat gaps, optional props with no change when unset: `ChatThread` `scrollerRef`, `stickToBottom`, `onAtEndChange` and `compact` (follows the width below 720 px when unset); `ChatMessage` `nameTooltip`, `copiedLabel` (a check and "Copied" after a copy), `onReply` and `replyLabel`, `instant` (no enter animation); `TurnStep` `avatar`; `ReplyQuote` `fullText` and static labels without `onJump`; `FileAttachment` `size`; `BackfillBanner` `actionDisabled` and `actionBusy`; `Toast` `actionIcon` (the action as an icon button with a Tooltip); `PermissionCard` `leaving`; `MarkdownBody` styling for inline reference buttons (`ds-markdown__code`); `TimelineTopic` `dateRange` and `flash`; `TimelinePeriod` `closedSummary`; `TimelineRail` `hideWhileDocked`; the topic line lets the wheel pass through to the thread; new `ChapterMarker` row (#31-#34).
- Icons `badge-check`, `user`, `shield-check` and `shield-x` (Lucide drawings on the 20 px grid, like the other adapted icons) (#30).
- `FileAttachment`, `ImageAttachment` and `ReplyChip` `leaving` and `onLeft` (optional): set `leaving` when `onRemove` is called and drop the item in `onLeft`, and the attachment fades out (fast, exit) and then its width and the gap beside it close (fold, move); one frame under reduced motion. Without them removal is instant, as before (#18).
- Shell, connector and wizard gaps, optional props, no change when unset: `AppShell` `sideLabel` (names the side `<aside>`); `TopBar` `orgName` as a node with `orgTitle` for the native title, and `plugin.stepReplacesText` (the running step takes the label's place); `TurnedOffRow` `loading`, `turningOnLabel`, `disabled`; `ChatConnectorAction` `ariaLabel` and `disabled`; new `AddAccountConnectorForm` (name and address, Add with a pending state, field and form errors) for account-level connectors; `WizardSummary` `headingAction` (one action beside the group heading) and optional `editLabel` and `editAriaLabel` on a section (#21, #29, #35).
- `SkillsArea` `filtersHidden`, `sortSlot` (replaces the sort control), `searchRef` (focus the search from a shortcut), `detail` (a frame for the selected skill, in place of the tabs and list), and a filter option `disclosure` (a chevron button for a parent such as an org under "Connected in").
- `ConnectSkillDialog` `large` (warning plate with confirm and cancel before a large copy). `TriStateTree` role `avatar` also takes `iconNode`.
- `RoleSkillsPanel` mode `disabled` (one option) and `note` (after the hint).
- Token `size.window.buttons-inset` (72px, CSS `--size-window-buttons-inset`, TS `tokens.size.window["buttons-inset"]` via the generated tokens) for the space a frameless desktop window keeps clear for the macOS window buttons. `CreateOrgWizard` strip is now a window drag region (`-webkit-app-region: drag`, `no-drag` on its buttons, links and inputs) and takes `windowButtonsInset` (default false, no change when unset) to apply the inset. Refs #20 (AppShell, TopBar and OrgRail follow).
- `TopBar`, `OrgRail` and `SettingsPanel` support a frameless desktop window: each is now a window drag region (`-webkit-app-region: drag`, `no-drag` on buttons, links and inputs) and takes `windowButtonsInset` (default false, no change when unset): `TopBar` and `SettingsPanel` keep the start of the bar clear with `--size-window-buttons-inset`, `OrgRail` keeps its top clear by the top bar height. Leave it off on Windows (#20, #23).
- `ChangeLookModal` is interactive, all new props optional and nothing changes while they are unset: the colour wheel takes pointer drag and keys (Left/Right and Up/Down change the hue, Shift the saturation, Page Up/Down the lightness, with `aria-valuetext` in words from `labels.wheelValue`) with `onColourChange` and `wheel.onChange` (the modal keeps the wheel itself when no `wheel` is given); the crop frame pans by drag and arrow keys, zooms with plus, minus, a wheel and the Zoom slider (to `crop.maxZoom`), always covers the frame, and reports `{ zoom, x, y }` (the window's centre as a fraction of the picture) through `crop.onCropChange` (`cropRect` turns it into a source square); `icons` takes any names with `renderIcon`, `iconSearch`, `iconChunk` and `onIconChange`, and the grid draws in chunks; `LookValue.icon` is a string. New entry `@ceo-of-agents/design-system/look-icons` with `LookIcon`, `lookIconNames` (all 2,047 Lucide icons, `lucide-react` 1.74.0, no star or spark glyphs), `lookIconSuggested` and `searchLookIcons`; pure helpers `hexToHsl`, `hslToHex`, `normaliseHex`, `wheelPoint`, `clampCrop`, `cropRect`, `panBy`, `zoomTo` (#44).
- `CreateOrgWizard` `stepsReadOnly` (the step list is plain text, not buttons; each step keeps `aria-current="step"` on the current one) and `stateWords` (`done`, `current`, `upcoming`: visually hidden words after each stage and step label, so the state is not only a mark or a colour). Nothing changes while they are unset.
- `LinkButton` `variant="reference"` (an item, decision or chapter reference that shows the title only), with `handled` and `handledLabel` for an item that is no longer pending (secondary text, a check icon, hidden words, not a button).
- `TimelinePeriod` `nested` (a week row indented one step under its month); `TimelinePanel` with `overlay` now draws a scrim behind the panel (the dialog scrim fill, a fade that is one frame under reduced motion) and a click on it calls `onClose`.
- `SkillEditor` `hideBackButton` (default false) hides its own back button.
- `SkillsRow` `connectDisabledReason`: when the Connect button is disabled, the text shows in a Tooltip and describes the button.

- `OrgChart` optional props, no change when unset: `onSkillOpen(pill, owner)` (click, Enter, Space), `onSkillMenu(pill, owner, action)` with `action` `'open' | 'open-role-skills' | 'check-first'` (right click, the Menu key or Shift+F10 on a pill opens the Menu "Actions for {skill}" with "Open", "Open {role}'s skills", "Check first"; Escape returns focus to the pill) and `skillMenuLabels` for its texts, `onMoreSkillsOpen(owner | null)` (the "+n" pills become buttons in the pill keyboard group), node `onAvatarClick` and `avatarLabel`, the node menu also opens on right click and the Menu key, and `OrgNodeSkills.countLabel` and `ariaLabel` are optional (no count line without `countLabel`, or without `skills`) (#42).
- Optional props, no change when unset: `FocusView` `onAnswer` (falls back to `onReply`), `closeButton` (Close icon button top right on the title line), `titleContent` and `item.text` as rendered content, no heading for an empty context or recommendation; `MarkdownBody` `inline` (a `span` for short text inside a line: inline elements only, so a line clamp keeps working); `DepartmentRow` `onLookClick` and `lookLabel` (the avatar becomes a button "Change look: {name}" that does not click the row); `DispatchList` and `HelpersBlock` rows are one line with an ellipsis, with the full line in the row Tooltip, and `DispatchItem.time` is optional (only non-empty parts are joined with ", "); `RunningWorkSheet` `testId` (`data-testid` on the dialog, `-task`, `-now`, `-facts`, `-close`); `Avatar` `iconNode` (any icon instead of initials) and `onClick` with `label` (the avatar becomes a button) (#43).
- `OrgChart` optional props, no change when unset: `onSkillHighlight` (hover or focus on a pill, `null` on leave), `OrgNodeData.lookProblem` (a warning line under the node, also in its accessible name), `staleError` as an object with `actionLabel` and `onAction` (a fix action in the banner), and `cosBadgeOnSharedOnly` (the chief of staff badge on its own pills only when another role shares the skill) (#42).
- `FocusItem.decisionMissing` (the "card is not in the queue" line for a decide item that has no `decision`) (#43).
- `WaitingCard` optional props so an app can keep its own behaviour, no change when unset: `bodyContent` and `titleContent` (inline rich text, for example `<MarkdownBody inline>`, with the three-line clamp kept), `avatar` now optional and takes `color` and `icon`, `groupItems` on a card of any kind (children nested under it on an indented rail, with an "{count} items below" toggle), and `groupDefaultOpen` (default: closed on a card with its own actions, open on a Group card as before) (#41).
- `WaitingCard` optional props, no change when unset: `pending` (controlled undo state: an action with stage `undo` or `sent`, or `null`; the card runs no window of its own, so the app resets without a remount), `onAvatarClick` with `avatarLabel` (the avatar becomes a button), and a long title with no body takes the three-line clamp and Show more (#41).
- Wizard shell pieces: `CreateOrgWizard` `variant="stage"`, `titleHidden`, `footerHidden`, `subhead`, `help` and `animateStep` (an enter transition on a step change, a fade under reduced motion); `ChoiceCards` `error`; new `WizardSubhead`, `WizardHelp`, `WizardBody` and `WizardGateMoves` (several actions, each moved to a chosen tier); `WizardGates` and `WizardSummary` `error` (the field error look, `aria-invalid`, linked message); `WizardSummary` `heading` (a subhead above the sections, which drop one heading level); `WizardGateChanges` `gates`, `values`, `onGateChange`, `gatePlaceholder` (one Select per gate, labelled with its id and current tier, offering the stricter or looser tiers). Nothing changes while they are unset (#35, #36).
- Wizard pieces for the app port: `CreateOrgAsking` `stopLabel`, `onStop`, `stopBusy` (a quiet Stop in the footer at the bottom, where the run puts it), `children` (slot for permission cards), `details` and `detailsLabel`; `CreateOrgDone` `skills` is optional and `details` accepts a node; `LoadingView` `delayMs`; `FormField variant="readonly"` draws `error` (so `WizardFolder` shows its folder error). Nothing changes while they are unset (#36, #37, #38).
- Skills slots: optional props so an app does not need to inject its own UI. `ConnectSkillDialog` (`failures`, `note`, clash `where` and `name`; `SkillNameClashPlate` is exported), `RoleSkillsPanel` (`titleAvatar`, richer `drift`, `clash`, `large`, `error`, `footerNote`), `SkillsRow` (`aside`, `notConnectedText`, `connectDisabled`, `connectBusy`, `connectAriaLabel`), `SkillsArea` (filter option `action`, `sortHidden`), `SkillEditor` (`error`, `checksHidden`, `accountChecksHidden`) and `SettingsPanel` (org `src`) and the new `SkillSuggestions` part, the skill detail's "Suggested for" list, with its avatar on the title line (#23-#28). Nothing changes while they are unset.
- Motion v2: motion answers every action and live work moves on one shared rhythm.
  - Shared live phase, halo, shimmer, enter, pop and draw layer (`usePrefersReducedMotion`, `useLivePhase`, `livePhaseStyle`, `staggerIndex`, `staggerStyle` are exported).
  - Press scale on buttons, icon buttons and openable cards; the live `Dot` breathes.
  - Tabs fill slides; folds; checkbox and waiting-card check draw; skeleton shimmer.
  - Chat: thread enter, status shimmer, streamed pieces fade, done check pop.
  - Waiting card approve sequence: press, check draw, undo bar, undo restores, leave, gap closes, count update, empty state fades in.
  - List rows enter (stagger at most 6), leave and reorder; org chart node pop and edge draw; `Banner` `open`.
  - New props: `WaitingCard` `active`, `TurnActivity` `justDone`, `QuestionCard` `sendingLabel`, `error`, `leaving` and `onLeft`, `Dot` `live`.
  - Reduced motion stops every loop and turns transitions into instant or one-frame fades.
- Optional click hooks, no change when unset: `ChatMessage` and `HandoffCard` `onAvatarClick` and `avatarLabel` (the avatar becomes a button); `ImageAttachment` `onOpen` in the composer too and `AttachmentList` `onOpenAttachment(name, index)`; `Toast` and `ToastStack` item `onOpen` and `openLabel` (a surface button under the action and dismiss buttons).
- Org chart skills layer with several rows of departments: each row gets its own pill band space.24 below its lowest count label, links run only down to their own row's band, a skill used in several rows has one pill per row (hover or focus on a copy lights all copies and their roles; the tooltip lists every role), the chief of staff pills sit in the first band, the trunk keeps a clear lane through each band and "+n more skills" ends the last band only. The pills are one keyboard group with one tab stop (Left/Right, Up/Down between pill rows across bands, Home/End). New helper `orgSkillCount` counts distinct skills for the "Skills shown" announcement. One row of departments looks as before.

### Fixed

- Delivery ticks follow the spec: 16 px glyphs; sent is one tick in `text.muted`, read is two ticks in `text.primary` (the colour crossfades and the second tick fades in; no motion under reduced motion).
- Icons `audio` (4 bars), `file-text` (2 lines) and `video` (open lens) keep every stroke at least 1.5 px apart at 12 px.
- `TimelinePanel` `overlay` uses the overlay shadow Dialog uses (`shadow.lg`).
- `ChangeLookModal` keeps one size across its tabs (the panels share one grid cell, so the editor is as tall as the tallest tab); colour swatches are 36 px in a 40 px cell, five per row.
- `DepartmentRow` draws the working Dot before the name, never after the actions.
- `SkillsRow` description wraps to two lines before it is cut.
- `CreateOrgWizard` stage strip starts on the step list's text edge.
- `ChatMessage` delivery ticks: the second tick now overlaps the first by half its drawn width (`margin-inline-start` was one `space.4` step, now `space.8`), so the double tick reads as one mark. Size and colour unchanged.
- `TurnActivity` steps close with the same fold as they open (fold, move, with a fade), like a `Disclosure`; under reduced motion it takes one frame. The closed list is inert (#19).
- Spinner docs point to the Working mark (`StatusMark` `tone="live"`, shipped with motion v2) for a turn of the thread, not to the `Dot` (#17).
- Status marks in `GetReadyScreen`, the `CreateOrgRun` checklist and the `CreateOrgDone` checklist: the check, alert and cross use the same size as the ring and spinner of the same list, and every mark is centred on the first text line of its row (a mark box as tall as that line) (#38).
- `CreateOrgFailed`: the cross next to the title is the largest icon size and is centred on the last line of the title, so it is no longer smaller than the title (#38).
- `CreateOrgWizard` without a step list centres its content column at its usual width, like the Get ready screen; a `variant="stage"` view is centred the same way unless it brings its own width. With the step list nothing changes (#35).
- `LoadingView` logo mark shares the left edge of the skeleton bars instead of sitting centred (#38).
- `Composer` footer hint is never cut with an ellipsis: when it does not fit on its line it is hidden whole (still the text area's description). Story `At 960 px`.
- Org rail: `space.16` between the app identity button and Settings; the bottom fade of the org list is drawn only while the list overflows (`data-overflowing`). Stories `FewOrgs` and `Foot` added.
- Tab strip: the handing-over Spinner sits in the same slot as the busy Dot (new `Tab` prop `leading`), so it keeps the same gap from the label.
- Waiting card approve sequence: the action row fades out (`motion.duration.fast`, `motion.easing.exit`), then the "Approving…" row fades in (`motion.duration.fast`, `motion.easing.appear`) with the check drawing, so the two rows never show at once. The undo bar drains over `undoWindowMs` (new `ProgressBar` `drainMs`, falling back to `motion.duration.undo`) and also drains, linearly, under reduced motion.
- Org chart skills layer: the tooltip of a shared pill lists each role once on one line, the chief of staff last ("Used by Sam, Lee and Robin"), after the plugin line and the marker words; the separate "Also used by" text is gone.
- Org chart skills layer: skill links are drawn only for the lit set (hover or focus on a pill, a node or a count label), in every layout and never at rest; they fade in with `motion.duration.fast` and `motion.easing.appear` (instant under reduced motion), every pill lights on hover, and the dimmed-link state is gone. The chief of staff has no links: its badge ends every pill it uses, its own included. A band splits its two halves by width, not by count (`orgSplitByWidth`), so it centres on the trunk. A plugin skill's tooltip starts with `pluginLine` ("{skill} from {plugin}").
- `TopicLine` side padding is the thread's gutter (`space.gutter`, `space.gutter.compact` under an `is-compact` thread or line), so the hairline and the ellipsis line up with the message column. A single-problem `PrereqBanner` puts its fix and "Check again" together on the title line (fix first); several problems keep each fix in its row. `Banner` takes `secondaryBusy`. The titled banner stacking threshold is read from `size.chat.min`. Icons story: `space.24` between the intro and the first row.
- Code type no longer draws ligatures (`=>`, `!=` stay as typed) in code blocks, inline code, command boxes, the code input and the settings, connector and skill code values. Timeline search field height uses `size.search.timeline`. `Tree` org and role rows carry `aria-posinset` and `aria-setsize`. Loading view story with the mark is centred in the window.
- A titled `Toast`: the close button sits on the title line (top right, centred on it), like the mark. Storybook sidebar: the selected, hovered and focused items use the app's selection look (`color.bg.selected`, `color.bg.selected.hover`, text `color.text.primary`) and stay readable.

### Added

- `TopicLine`: one sticky line over a thread, `size.topicline` (36) high and centred, showing "period / title". The title is a link-styled button that calls `onJumpToTopicStart` (the host scrolls to the topic's chapter marker and flashes it) and is named by the new `jumpLabel` prop ("Go to the start of this topic: {title}"). Keyboard focus draws the ring inset, the text crossfades when the topic changes (`motion.duration.fast`) and changes at once with reduced motion. New Storybook page "Organisms/TopicLine".
- A titled `Banner` puts its icon and its actions on the title line, centred on it. Below `size.chat.min` (560) wide, or when the title would wrap beside the actions, the actions take their own row under the text, aligned with the start of the title. `Banner` takes a second quiet action (`secondaryLabel`, `onSecondary`: "Dismiss"). The Change look conflict banner and the prerequisite banner ("Check again") use it. Wide and narrow stories added.
- Icon alignment rule, both cases: beside one run of text that wraps (a label, a wizard step name, the Composer input) the icon sits on the last line; beside a title and a description (Toast, Banner, Prereq banner, rich Menu items) it sits on the title line. `Toast` and `Banner` take a `heading` prop for the title line.
- `Composer` and `Textarea` (composer variant) grow to eight lines of body type, then scroll.
- Seven icons adapted from Lucide: `folder`, `file`, `hourglass`, `external-link`, `shield-alert`, `circle-dot`, `git-pull-request` (see THIRD_PARTY_NOTICES.md).
- `Logo`: the flat logo mark as a component, in the four logo sizes (32, 40, 48, 64), decorative unless given a label. `WelcomeScreen` draws it at 48 by default, and `LoadingView` can show it above the shapes (`showMark`).
- `Disclosure`: a quiet show and hide on native details and summary, with a 16 px chevron that turns over the `fold` duration (one frame with reduced motion) and the focus ring. The create-org wizard uses it for its "Show details" rows.
- `Avatar` size 16, the chief of staff badge (`size.avatar.badge`): one initial or the look icon, never a picture. The org chart skills legend uses it.
- `Banner` takes a second action: a quiet button first, then one primary button (`primaryLabel`, `onPrimary`, `primaryBusy`). The single-action API is unchanged.
- `WizardGateChanges`: the "Make something stricter" and "Make something looser" selects of the approval gates step.
- Focus view link chips take a `kind` (`link`, `pr`, `issue`, `file`, `folder`) and show the matching icon.

### Changed

- `ChangeLookModal` conflict banner is a titled banner with two quiet actions ("Keep mine", "Use the new one"); its labels gain `conflictTitle`, and `conflict` is now the question under the title. `TopicLine` requires `jumpLabel`, is a button and is no longer passive. `OrgRail` draws the `Logo` component at `size.logo.mark` (32) in place of the `appMark` prop, which is removed; the mark can no longer shrink below 32 px.
- The create-org wizard summary lists the to-dos one per row, urgency word first; the stage bar stays on one line and cuts long stage names with an ellipsis. `TimelinePeriod` takes a `meta` line ("14 to 20 Dec, 3 topics"). Org chart role pills show the most urgent skill marker after the count. The Settings connectors "Connected" chip is neutral, not green. Change look: wider preview column, labelled sliders with the value beside them. Skill detail: the editor fills the view down to the checks.
- Tokens synced with the spec: `size.control.md` 36 to 28, `size.control.sm` 28 to 24, `size.chip` 24 to 20, `size.spinner.md` 16 to 20, `size.node.width` 208 to 200 (a node and its 16 px gap give the 216 px column pitch). Added `size.spinner.xs`, `size.logo.mark-md`, `size.logo.mark-welcome`, `size.search.timeline`, `size.slider.*`, `size.scrollbar.*`, `size.avatar.glyph.*`, `size.avatar.badge`, `size.dot.lg`, `size.dot.busy`, `size.dot.busy-ring`, `space.2`, `space.48`, `space.dot.busy-offset`, `space.badge.offset`, `z.view`, `color.scrollbar.*`, `color.bg.selected.hover`, `focus.offset.inset`; primitives `dimension.3` and `dimension.10`. Token descriptions follow the spec.
- Buttons show a 12 px spinner while loading, and worker chips in an org node shrink to fit the 200 px node instead of hiding the folded count.

- Org chart skills layer: under a department the order is the node, the worker chips, the count label, then the skill links, with the pill band 24 px below the lowest count label. Gate ids in the create-org wizard use the code font. Script rows in the file tree show their file name (long names end in an ellipsis with a Tooltip). The timeline overlay fills the centre column's full height and its story shows the docked rail.

### Removed

- The light theme. The system is dark only: one value per token, no `data-theme` attribute, no system-preference branch, no theme toolbar in Storybook, no light stories, and contrast is checked on the dark set only. `tokens.css` declares everything on `:root` with `color-scheme: dark`. The typed `tokens` leaves are now `{ var, value }` (was `{ var, light, dark }`) and the `Theme` type and the `measure` theme argument are gone. Dark values are unchanged. The `--p-look-*-light` and `--p-look-*-dark` primitives are now `--p-look-*-base`.

### Fixed

- Org chart skills legend: the line sample is drawn as a real 1 px line, like the edges, not a dash character.
- Vertical alignment of icons beside text in the Composer and other components.
- The focus view announcement leaves urgency out when it is normal.
- Molecule stories: all molecules sit under "Molecules" in the sidebar; the Skills row, Attachment and Tabs state grids fit a 1280 px page.
- Skills row: stacked org tiles show one legible letter each, ringed in the row fill.
- Department row: hover actions sit at the right end of the row when the row is not working.
- Settings row: the pending spinner no longer pushes a stacked control to the right.
- Underline tabs: the focus ring has room around the label.

### Added

- Added: Slider atom; Welcome screen; create org screens (summary, folder, approval gates, entry cards, asking, done, failed); Tree (files and tri-state); skill detail and editor; Connect skill dialog; Role skills panel; Settings connectors and permission rule groups; Change look colour wheel and picture crop; Timeline overlay at 960 and backfill dialog.
- Added: StatusMark `stopped` and `unknown` tones, Menu right placement, `transfer` and new icons, Org chart static skills layer and Tooltip on worker chips.
- Changed (breaking): `DispatchMark` is removed (use StatusMark); the icon `swap` is renamed `transfer`; the Org chart prop `workersMoreLabel` is now required.
- Changed: Button loading keeps its width.
- Added organisms: Departments section and tip box, Org chart (nodes, grid, skills counts and pills, legend, loading and error states), Timeline (rail, panel, search hit, chapter card), Dispatch indicator (dispatch rows, Helpers block, running work sheet).
- Added organisms: Settings panel (apply bar, About facts), Skills area, Get ready screen with command box, prereq banner, loading views, Change look modal, Create org wizard (stage bar, step list, choice cards, run milestones, discard and stop dialogs).
- Added: permission card, question card, reply quotes, streaming text, topic line, department thread head, inbox and backfill banners, error plate, Markdown body (styled container), decision record dialog.
- Added: the 32x12 "Working" mark (StatusMark tone `live`) used on the live turn line, with shimmering phase text.
- Added: motion tokens (loop, stagger and its max count, spinner delay, press/enter/pop/halo scales, halo opacity, stream pace) and `size.topicline`; the spinner delay now reads its token.
- Added: `copy` and `swap` icons; `ConfirmBar` `role` prop (`alertdialog`) used by stop and replace.
- Organisms part 1: AppShell, OrgRail, TopBar with UsageChip and HealthPopover, TabStrip, ChatThread, Composer, WaitingCard and WaitingList (approve sequence with undo), FocusView. Dark-only stories.
- Tabs molecule: conversation, underline and list tabs with tablist, tab and tabpanel ARIA, roving tabindex, a busy dot and a close button.
- Form field molecule: stacked, inline and read-only fields with label, hint and error wiring and a polite error region.
- Settings row and settings group molecules: select, checkbox, switch, button group, read-only value and stacked rows, with a pending state.
- Option row molecule: single choice (radio group, roving), multiple choice, "Other" with a text input, letter or control mark, and a "Recommended" chip.
- Panel section molecule: toggle header with chevron, soft badge or plain count, trailing actions, and an animated fold that is inert and hidden when collapsed.
- Timeline row molecules: period row, topic row, here and found (search hit) states.
- Menu: plain, rich, danger and disabled items, separators, button or context-menu trigger with full keyboard support, type-ahead, start or end alignment and flip.
- Popover: a non-modal dialog with a title, key-value rows and actions.
- Toast and ToastStack: plain, success with Undo, error with Try again and notice toasts in a labelled region (newest three, pause on hover and focus, undo duration minimum).
- Banner: warning, danger and neutral inline messages with one quiet action (alert or status).
- ConfirmBar: an in-place confirmation whose confirm button is `primary` or `quiet`.
- Dialog and ConfirmDialog: sm and lg dialogs plus the choice, destructive and command confirmations, with focus trap, inert page, focus return, busy and error states (shared helper in `_internal/focus-trap.ts`).
- Lightbox: an image viewer with previous, next, counter and close, labelled "Image n of count".
- Card molecule: `Card` (static, soft, compact) and `InteractiveCard` (whole card is one button or link, hover edge, selected ring, disabled).
- Department row molecule: `DepartmentList` and `DepartmentRow` (28 px avatar, "Name (Role)", skills icon button and quiet Chat button revealed on hover and focus-within, static working Dot, full-name tooltip while truncated). Adds an internal `TruncationTooltip` helper.
- Skills row molecule: `SkillsList`, `SkillsRow`, `SkillsRowSkeleton` (name over a one-line description, status, fork and script chips, stacked org tiles, quiet Connect button; listbox or button-row mode; skeleton of the same height). Adds contrast pairs for rows on `bg.soft.hover` and `bg.selected`.
- Empty state molecule: `EmptyState` in five forms (panel, neutral icon, full view, error, thread start with suggestions).
- File and image attachment molecules: `FileAttachment` (middle-truncated name, remove button, openable form, uploading and error states), `ImageAttachment` (48 px thumbnail with a corner remove button, message grid tile), `ReplyChip`, and `AttachmentList`, which moves focus to the next attachment or a fallback element after a removal. Adds the `reply` icon.

### Changed

- Tokens v1 replace the first seed: no existing colour changed; `type.display` and `size.page.*` are removed (brand page only). The primitives documentation block no longer repeats semantic look tokens.

- Atoms aligned to the v1 spec: Button gains `quiet` (was `secondary`), `destructive` and `option` variants and uses the shared spinner in place of the icon; IconButton gains `primary` and `overlay` (the `quiet` variant is gone); TextInput gains `code` and loses the search clear button; Textarea gains a composer variant; Select gains a settings width and a 12 px chevron in the quiet variant; Checkbox mixed uses the `indeterminate` property only; Badge and Counter are hidden from assistive technology and the violet counter pops on change; Dot is live work only; Chip drops the info tone and gains compact and openable forms; Avatar reads look, avatar and status tokens (person, chief of staff, department looks, custom colour, icon); StatusMark follows the status and health marks; Spinner is 12 or 16 and an image with a name; ProgressBar has no indeterminate form and can drain; Divider is a native `hr` or a day divider; Tooltip links to its trigger only when it adds a shortcut and stays open under the pointer.

### Fixed

- Storybook: sidebar item icons use the muted text colour (no orange or teal), and the brand shows the logo tile with the design system name.
- Avatar: the class of the 40 px department icon at size 96 is `ds-avatar__icon--96` (was `--40`).
- Link: the development-only warning no longer reads `process` unguarded, so it works in a browser or Electron renderer bundle where `process` is undefined.
- Button: the small size gaps by `space.4`, and a leading icon or spinner trims the left padding (`space.12`, `space.8` at the small size).
- Chip: a selected filter chip keeps its selected fill on hover and press.
- Avatar: every avatar carries the 1 px `color.avatar.border` (people circles too); the department icon is 40 px at size 96; initials derived from the name keep the case as typed.
- Storybook: state grids size to their content (the Button option row has its own stories, so the Button grid fits a 1280 px window), the Avatar grid is one table, the Chip compact row is labelled and the lone Badge is gone.
- Button: disabled uses the disabled tokens for every variant (ghost keeps no fill), never opacity; the dead descendant selector is gone.
- IconButton: `aria-pressed` styles only the ghost variant; primary and overlay keep their look.
- StatusMark: the health "fine" story and tests use the label "hq OK".
- OrgTile: the 40 px tile uses `radius.md` (12); avatars keep `radius.avatar.40` (8).

### Added

- Storybook identity: a manager theme (light, ink selection, Albert Sans, token colours), a logo tile for the sidebar, sentence-case section headers, light as the default theme, and no empty Controls panel on foundation pages.
- Storybook Overview page as the first entry, and a generated Docs page for every component (`autodocs`), with a description on every main prop.
- Spinner: `delay` prop (default 300 ms); hidden, with its space kept, until it elapses. Button loading shows its spinner at once.
- StatusMark fades in on mount and on a change of tone (opacity only, `motion.duration.fast`, `motion.easing.appear`; none under reduced motion).
- Link renders an anchor only for `https:`, `mailto:`, relative and `#` hrefs; other schemes render plain text with a development-only warning. `https:` links to another origin get `rel="noopener noreferrer"`.
- Badge and Counter: documented as silent (the parent control's name carries the count) with an example story.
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
- `LinkButton`, `OrgTile`, `SkeletonGroup`; exported `lookNames` and `disabledPairs`.
- CI workflow; a GitHub Pages workflow that publishes Storybook at https://ceo-of-agents.github.io/design-system/.

# Contributing

Thanks for helping. A few rules keep the system coherent.

1. **Branch** from `main`, named `feat/...`, `fix/...` or `docs/...`.
2. **Small pull requests.** One component, one token change or one fix at a time.
3. **Checks must be green** before review: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run build-storybook`. CI runs the same.
4. **No raw values.** No hex, `rgb()`, `px`, `rem` or raw durations in CSS. Use a semantic token; if none fits, propose a token in `tokens/semantic.json` (one value, in `$value`) in the same pull request and explain the job it does.
5. **Every state in Storybook.** Default, hover, pressed, focus-visible, disabled, plus loading, selected, error or on/off where they apply.
6. **No hardcoded text.** Components take visible text and `aria-label` values as props.
7. **Accessibility.** Text 4.5:1, controls and focus ring 3:1, hit targets at least 24 px (exception: a drag handle beside a scrollbar may be 12 px wide when the keyboard gives the same result), visible keyboard focus. The contrast test and the Storybook a11y panel must pass.
8. **Few dependencies.** Runtime dependencies must be MIT-compatible and justified in the pull request.
9. Add a line to `CHANGELOG.md` under Unreleased.

By contributing you agree that your code is released under the MIT licence.

Commit messages use `<type>: short message` (`feat`, `fix`, `docs`, `chore`, `test`).

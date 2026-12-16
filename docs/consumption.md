# Consuming the design system

Two consumers: the desktop app (React, bundled with esbuild) and the website (static HTML, no build step). Three ways to get the code to them.

## Options

| | (a) Versioned package on npm or GitHub Packages | (b) Git dependency on a tag | (c) Copied file |
|---|---|---|---|
| Install | `npm i @ceo-of-agents/design-system@0.1.0` | `npm i github:ceo-of-agents/design-system#v0.1.0` | copy `tokens.css`, `fonts.css`, `fonts/` into the site |
| Build step | none, `dist/` is published | `prepare` runs `npm run build` on install (needs devDependencies, slower), or commit `dist/` on the tag | none |
| Version pin | semver ranges, lockfile | exact tag, lockfile stores the commit | a note of the tag in the file header or folder name |
| Updates | `npm update`, Dependabot | change the tag | manual copy |
| Fits | stable releases | early releases, no registry account yet | sites without a bundler |
| Cost | publishing setup (scope, token, `private` removed) | none | easy to drift if not pinned |

GitHub Packages needs an auth token even to install. npm does not, for a public package.

## Recommendation

- **App:** consume a versioned package. Start with (b), a git dependency on a tag (`github:ceo-of-agents/design-system#v0.1.0`) whose built `dist/` is produced by the `prepare` script. Move to (a) on npm when the API is stable, then drop the `private` flag in `package.json`.
- **Website:** (c). It has no build step, so it vendors a pinned copy of `tokens.css`, `fonts.css` and the `fonts/` folder taken from a tagged release, and records the tag in a comment. Take `dist/tokens.css` from the release, not from `main`.

## Wiring the app

```ts
// renderer entry
import '@ceo-of-agents/design-system/fonts.css';
import '@ceo-of-agents/design-system/tokens.css';
import '@ceo-of-agents/design-system/styles.css';
```

Or `@import` the same three files from the app's `styles.css`.

- **esbuild and fonts.** `fonts.css` references woff2 files with relative `url()`. Configure esbuild with a file loader for fonts, and make sure the CSS build writes its assets next to the bundle:

  ```js
  esbuild.build({
    entryPoints: ['src/renderer/index.tsx'],
    bundle: true,
    outdir: 'out/renderer',
    loader: { '.woff2': 'file' },
    assetNames: 'assets/[name]-[hash]',
  });
  ```

  If the CSS is bundled separately, point `outdir` at the folder the HTML loads it from so the `url()` paths stay valid.
- **CSP.** With `default-src 'self'` the fonts load fine as long as they are bundled files (no `data:` URLs, no remote fonts). `loader: { '.woff2': 'file' }` gives exactly that; do not use `dataurl`.
- **Theme.** Set `data-theme="light"` or `"dark"` on `<html>` for the app's Light and Dark settings; remove the attribute for Follow system.
- **Text.** Components take all visible text and `aria-label` values as props, so the app supplies its own strings.

## Wiring the website

```html
<link rel="stylesheet" href="/vendor/design-system/fonts.css" />
<link rel="stylesheet" href="/vendor/design-system/tokens.css" />
```

Keep `fonts.css` next to its `fonts/` folder. Use semantic variables only (`var(--color-text-primary)`), never the `--p-*` primitives.

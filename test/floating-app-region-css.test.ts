import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/**
 * Stylesheet contract for Electron window dragging. `-webkit-app-region` is inherited, so a floating surface placed in
 * the DOM inside a drag area is itself a drag area, and in the top layer that blocks all mouse input to the page.
 * jsdom does not compute the property, so this reads the source CSS.
 */
const src = join(__dirname, '../src');
const sheets = readdirSync(src, { recursive: true, encoding: 'utf8' })
  .filter((path) => path.endsWith('.css'))
  .map((path) => join(src, path));

/** Classes shown with the popover API (see `_internal/position.ts`). */
const topLayer = ['ds-tooltip', 'ds-menu', 'ds-popover', 'ds-selection-action'];
/** Panels that float without `position: fixed`: inside a full-window layer, or placed over the content. */
const floating = ['.ds-dialog', '.ds-focus-view', '.ds-work-sheet', '.ds-lightbox > *', '.ds-topbar__panel'];
/** Full-window layers: they reset the inherited value and make no region of their own. */
const layers = ['ds-scrim', 'ds-focus-view-layer', 'ds-work-sheet-layer', 'ds-result-full-view'];

interface Rule {
  file: string;
  selector: string;
  body: string;
}

const rules: Rule[] = sheets.flatMap((path) => {
  const css = readFileSync(path, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((match) =>
    (match[1] ?? '')
      .split(',')
      .map((selector) => selector.trim().replace(/\s+/g, ' '))
      .map((selector) => ({ file: relative(src, path), selector, body: match[2] ?? '' })),
  );
});

const appRegion = (body: string) => /-webkit-app-region:\s*([a-z-]+)/.exec(body)?.[1];
/** The first class of the last compound selector: the element the rule styles. */
const subject = (selector: string) => /^\.([\w-]+)/.exec(selector.split(/[\s>+~]+/).pop() ?? '')?.[1];
const own = (selector: string) => rules.filter((r) => r.selector === selector).map((r) => appRegion(r.body)).filter(Boolean);

describe('floating surfaces never inherit a window drag area (stylesheet contract)', () => {
  const fixed = rules.filter((r) => /position:\s*fixed/.test(r.body));
  const surfaces = [...new Set([...fixed.map((r) => subject(r.selector)), ...topLayer])];

  it('every `position: fixed` or top-layer class sets its own app-region', () => {
    const missing = surfaces
      .filter((name) => own(`.${name}`).length === 0)
      .map((name) => `.${name} (${rules.find((r) => subject(r.selector) === name)?.file})`);
    expect(missing).toEqual([]);
  });

  it('the floating panels that are not `position: fixed` set no-drag', () => {
    const missing = floating.filter((selector) => !own(selector).includes('no-drag'));
    expect(missing).toEqual([]);
  });

  it('small surfaces are no-drag, full-window layers reset to initial', () => {
    for (const name of surfaces) {
      // `none` computes to `no-drag` in Chromium, so it would cut the window's drag strip under a full-window layer.
      for (const value of own(`.${name}`)) expect(value, `.${name}`).toBe(layers.includes(name ?? '') ? 'initial' : 'no-drag');
    }
  });

  it('no rule makes anything inside a floating surface a drag area', () => {
    const names = [...surfaces, ...floating.map((selector) => subject(selector))];
    const offending = rules
      .filter((r) => appRegion(r.body) === 'drag')
      // A drag area is one named class, never a floating one, and never reached by an element or `*` under it.
      .filter((r) => !subject(r.selector) || names.some((name) => new RegExp(`\\.${name}(?![\\w-])`).test(r.selector)))
      .map((r) => `${r.selector} (${r.file})`);
    expect(offending).toEqual([]);
  });
});

describe('a search field in a window drag area (stylesheet contract)', () => {
  it('the whole field is no-drag, icon included, not only the input', () => {
    expect(own('.ds-search')).toEqual(['no-drag']);
    expect(own('.ds-search__icon').filter((value) => value !== 'no-drag')).toEqual([]);
  });

  it('a press on the icon reaches the input under it', () => {
    const icon = rules.find((r) => r.selector === '.ds-search__icon');
    expect(icon?.body).toMatch(/pointer-events:\s*none/);
  });

  it('the rest of the strip still drags the window', () => {
    expect(own('.ds-skills-area__strip.has-window-inset')).toEqual(['drag']);
  });
});

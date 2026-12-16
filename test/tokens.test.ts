// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tokens } from '../src/tokens';

const css = readFileSync(join(__dirname, '../dist/tokens.css'), 'utf8');
const reference = JSON.parse(readFileSync(join(__dirname, 'fixtures/reference-vars.json'), 'utf8')) as Record<
  'primitives' | 'base' | 'light' | 'dark',
  Record<string, string>
>;

/** Declarations of the first block whose selector list equals `selector`. */
function declarations(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No block for ${selector}`);
  const body = source.slice(start, source.indexOf('\n}', start));
  return Object.fromEntries([...body.matchAll(/^\s*(--[\w-]+):\s*(.+?);$/gm)].map((m) => [m[1], m[2]]));
}

const base = declarations(css, ':root');
const light = declarations(css, ':root,\n[data-theme="light"]');
const dark = declarations(css, '[data-theme="dark"]');
const media = declarations(css, '  :root:not([data-theme="light"])');
const primitives = declarations(css, '.ds-primitives');

describe('token build', () => {
  it('declares light on :root and [data-theme="light"]', () => {
    expect(css).toMatch(/:root,\n\[data-theme="light"\] \{\n {2}color-scheme: light;/);
  });

  it('declares dark on [data-theme="dark"] with color-scheme', () => {
    expect(css).toMatch(/\[data-theme="dark"\] \{\n {2}color-scheme: dark;/);
  });

  it('lets a theme apply on any element, not only <html>', () => {
    // Bare attribute selectors: a nested wrapper can flip the theme for its subtree (side-by-side previews, popovers).
    expect(css).toMatch(/\n\[data-theme="dark"\] \{/);
    expect(css).toMatch(/\n:root,\n\[data-theme="light"\] \{/);
    expect(css).not.toMatch(/(?:html|:root)\[data-theme="(?:light|dark)"\]/);
    expect(css).not.toMatch(/(?:html|:root) \[data-theme/);
  });

  it('follows the system theme unless light is forced', () => {
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{\n {2}:root:not\(\[data-theme="light"\]\) \{\n {4}color-scheme: dark;/);
    expect(Object.keys(media).sort()).toEqual(Object.keys(dark).sort());
    expect(media).toEqual(dark);
  });

  it('keeps every themed token in all three theme blocks', () => {
    expect(Object.keys(light).sort()).toEqual(Object.keys(dark).sort());
    expect(Object.keys(light).length).toBeGreaterThan(50);
  });

  it('never repeats a variable inside one block', () => {
    for (const sel of ['.ds-primitives', ':root', '[data-theme="dark"]']) {
      const start = css.indexOf(`${sel} {`);
      const body = css.slice(start, css.indexOf('\n}', start));
      const names = [...body.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('keeps every primitive colour of the reference', () => {
    expect(primitives).toEqual(reference.primitives);
  });

  it('keeps every semantic variable name and light value of the reference', () => {
    const resolved = { ...base, ...light };
    for (const [name, value] of Object.entries({ ...reference.base, ...reference.light })) {
      expect(resolved[name], name).toBe(value);
    }
  });

  it('keeps every dark value of the reference', () => {
    const resolved = { ...base, ...dark };
    for (const [name, value] of Object.entries(reference.dark)) {
      expect(resolved[name], name).toBe(value);
    }
  });

  it('drops the "default" segment from names', () => {
    expect(css).not.toMatch(/--[\w-]*-default:/);
    expect(light['--color-bg-soft']).toBe('#F1F3F6');
    expect(dark['--color-bg-soft']).toBe('#1C2330');
  });
});

describe('typed tokens', () => {
  it('references variables and carries both raw values', () => {
    expect(tokens.color.bg.page.var).toBe('var(--color-bg-page)');
    expect(tokens.color.bg.page.light).toBe('#FFFFFF');
    expect(tokens.color.bg.page.dark).toBe('#0E121A');
    expect(tokens.color.bg.soft.hover.var).toBe('var(--color-bg-soft-hover)');
    expect(tokens.type.body.font.var).toBe('var(--font-body)');
    expect(tokens.type.body.tracking.var).toBe('var(--tracking-body)');
  });

  it('agrees with the CSS for every themed token', () => {
    const walk = (node: Record<string, unknown>): void => {
      for (const v of Object.values(node)) {
        const leaf = v as { var?: string; light?: string; dark?: string };
        if (typeof leaf.var === 'string') {
          const name = leaf.var.slice(4, -1);
          const l = (name in light ? light : base)[name];
          const d = (name in dark ? dark : base)[name];
          expect(l, name).toBe(leaf.light);
          expect(d, name).toBe(leaf.dark);
        } else walk(v as Record<string, unknown>);
      }
    };
    walk(tokens as unknown as Record<string, unknown>);
  });
});

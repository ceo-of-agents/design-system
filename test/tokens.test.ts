// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tokens } from '../src/tokens';

const css = readFileSync(join(__dirname, '../dist/tokens.css'), 'utf8');
const reference = JSON.parse(readFileSync(join(__dirname, 'fixtures/reference-vars.json'), 'utf8')) as Record<
  'primitives' | 'vars',
  Record<string, string>
>;

/** Declarations of the first block whose selector list equals `selector`. */
function declarations(source: string, selector: string): Record<string, string> {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`No block for ${selector}`);
  const body = source.slice(start, source.indexOf('\n}', start));
  return Object.fromEntries([...body.matchAll(/^\s*(--[\w-]+):\s*(.+?);$/gm)].map((m) => [m[1], m[2]]));
}

const vars = declarations(css, ':root');
const primitives = declarations(css, '.ds-primitives');

describe('token build', () => {
  it('declares one set on :root with a dark color-scheme', () => {
    expect(css).toMatch(/:root \{\n {2}color-scheme: dark;/);
    expect(Object.keys(vars).length).toBeGreaterThan(50);
  });

  it('has no theme switch', () => {
    expect(css).not.toMatch(/data-theme|prefers-color-scheme|color-scheme: light/);
  });

  it('never repeats a variable inside one block', () => {
    for (const sel of ['.ds-primitives', ':root']) {
      const start = css.indexOf(`${sel} {`);
      const body = css.slice(start, css.indexOf('\n}', start));
      const names = [...body.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it('keeps every primitive colour of the reference', () => {
    expect(primitives).toEqual(reference.primitives);
  });

  it('keeps every semantic variable name and value of the reference', () => {
    for (const [name, value] of Object.entries(reference.vars)) {
      expect(vars[name], name).toBe(value);
    }
  });

  it('takes a stream label rest fill from its look, and lists hover and pressed', () => {
    expect(vars['--color-stream-blue-bg']).toBe(vars['--color-look-blue-bg']);
    expect(vars['--color-stream-navy-bg-hover']).toBe('#395984');
    expect(vars['--color-stream-plum-bg-pressed']).toBe('#845365');
    expect(vars['--color-stream-lime-fg']).toBe(vars['--color-text-on-primary']);
    expect(vars['--color-stream-plum-fg']).toBe(vars['--color-text-primary']);
  });

  it('drops the "default" segment from names', () => {
    expect(css).not.toMatch(/--[\w-]*-default:/);
    expect(vars['--color-bg-soft']).toBe('#1C2330');
  });
});

describe('typed tokens', () => {
  it('references variables and carries the raw value', () => {
    expect(tokens.color.bg.page.var).toBe('var(--color-bg-page)');
    expect(tokens.color.bg.page.value).toBe('#0E121A');
    expect(tokens.color.bg.soft.hover.var).toBe('var(--color-bg-soft-hover)');
    expect(tokens.type.body.font.var).toBe('var(--font-body)');
    expect(tokens.type.body.tracking.var).toBe('var(--tracking-body)');
  });

  it('agrees with the CSS for every token', () => {
    const walk = (node: Record<string, unknown>): void => {
      for (const v of Object.values(node)) {
        const leaf = v as { var?: string; value?: string };
        if (typeof leaf.var === 'string') {
          const name = leaf.var.slice(4, -1);
          expect(vars[name], name).toBe(leaf.value);
        } else walk(v as Record<string, unknown>);
      }
    };
    walk(tokens as unknown as Record<string, unknown>);
  });
});

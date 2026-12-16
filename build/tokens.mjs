// Builds tokens/primitive.json + tokens/semantic.json into:
//   dist/tokens.css          CSS custom properties, light, dark and system
//   src/generated/tokens.ts  typed token object (var() references + raw values)
// Dark values live in $extensions.mode.dark; light is $value. Style Dictionary
// resolves the aliases once per mode.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import StyleDictionary from 'style-dictionary';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(join(root, 'tokens', f), 'utf8'));
const primitive = read('primitive.json');
const semantic = read('semantic.json');

const isToken = (n) => n && typeof n === 'object' && '$value' in n;

// Deep copy of a tree where each token takes its value for the given mode.
function forMode(node, mode) {
  if (!node || typeof node !== 'object') return node;
  if (isToken(node)) {
    const { $extensions, ...rest } = node;
    const dark = $extensions?.mode?.dark;
    return { ...rest, $value: mode === 'dark' && dark !== undefined ? dark : node.$value };
  }
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, forMode(v, mode)]));
}

// Primitive and semantic share one namespace for alias lookup. Their top-level
// groups overlap (color, font) but never collide at the leaf level.
function merge(a, b) {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    const both = k in out && out[k] && v && typeof out[k] === 'object' && typeof v === 'object';
    if (k.startsWith('$') && k in out) continue;
    out[k] = both && !isToken(out[k]) && !isToken(v) ? merge(out[k], v) : v;
  }
  return out;
}

// An alias to a group (for example {color.bg.soft}) means its "default" token.
function fixGroupAliases(tree) {
  const paths = new Set();
  collect(tree, [], paths);
  const fix = (v) => {
    if (typeof v === 'string') {
      return v.replace(/\{([^}]+)\}/g, (m, ref) => (!paths.has(ref) && paths.has(`${ref}.default`) ? `{${ref}.default}` : m));
    }
    if (Array.isArray(v)) return v.map(fix);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fix(x)]));
    return v;
  };
  return fix(tree);
}

async function resolveMode(mode) {
  const sd = new StyleDictionary({
    tokens: fixGroupAliases(merge(forMode(primitive, mode), forMode(semantic, mode))),
    usesDtcg: true,
    log: { verbosity: 'default', warnings: 'error' },
    platforms: { raw: { transforms: [], files: [] } },
  });
  const all = await sd.exportPlatform('raw');
  const sem = new Set();
  collect(semantic, [], sem);
  const flat = [];
  flatten(all, [], undefined, flat);
  return flat.filter((t) => sem.has(t.path.join('.')));
}

function collect(node, path, set) {
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$')) continue;
    if (isToken(v)) set.add([...path, k].join('.'));
    else if (v && typeof v === 'object') collect(v, [...path, k], set);
  }
}

function flatten(node, path, inheritedType, out) {
  const type = node.$type ?? inheritedType;
  for (const [k, v] of Object.entries(node)) {
    if (k.startsWith('$')) continue;
    if (isToken(v)) out.push({ path: [...path, k], value: v.$value, type: v.$type ?? type });
    else if (v && typeof v === 'object') flatten(v, [...path, k], type, out);
  }
}

async function resolvePrimitives() {
  const sd = new StyleDictionary({
    tokens: fixGroupAliases(merge(primitive, semantic)),
    usesDtcg: true,
    log: { verbosity: 'default', warnings: 'error' },
    platforms: { raw: { transforms: [], files: [] } },
  });
  const flat = [];
  flatten(await sd.exportPlatform('raw'), [], undefined, flat);
  // Only leaves that exist in the primitive file: a group (color.look) can hold both layers.
  const own = new Set();
  collect(primitive, [], own);
  return flat.filter((t) => t.path[0] === 'color' && t.type === 'color' && own.has(t.path.join('.')) && t.path[1] !== 'transparent');
}

const family = (arr) => arr.map((f) => (/\s/.test(f) && !f.startsWith('-') ? `"${f}"` : f)).join(', ');

function cssValue(type, v) {
  switch (type) {
    case 'fontFamily': return family(v);
    case 'cubicBezier': return Array.isArray(v) ? `cubic-bezier(${v.join(', ')})` : v;
    case 'shadow':
      return v === 'none' ? 'none' : v.map((s) => `${s.offsetX} ${s.offsetY} ${s.blur} ${s.spread} ${s.color}`).join(', ');
    default: return String(v);
  }
}

const cssName = (path) => '--' + path.filter((s) => s !== 'default').join('-').replace(/\./g, '_');

// One token becomes one or two declarations: typography splits into font + tracking.
function declarations(t) {
  if (t.type === 'typography') {
    const role = t.path[t.path.length - 1];
    const v = t.value;
    return [
      { name: `--font-${role}`, value: `${v.fontWeight} ${v.fontSize}/${v.lineHeight} ${family(v.fontFamily)}`, key: [...t.path, 'font'] },
      { name: `--tracking-${role}`, value: String(v.letterSpacing), key: [...t.path, 'tracking'] },
    ];
  }
  return [{ name: cssName(t.path), value: cssValue(t.type, t.value), key: t.path }];
}

const light = await resolveMode('light');
const dark = await resolveMode('dark');
const prims = await resolvePrimitives();

const rows = light.flatMap((lt, i) => {
  const dt = dark[i];
  const ld = declarations(lt);
  const dd = declarations(dt);
  return ld.map((l, j) => ({ ...l, dark: dd[j].value, modal: l.value !== dd[j].value }));
});

const block = (rs, pick, indent = '  ') => rs.map((r) => `${indent}${r.name}: ${pick(r)};`).join('\n');
const baseRows = rows.filter((r) => !r.modal);
const modalRows = rows.filter((r) => r.modal);

const css = `/* Generated by build/tokens.mjs from tokens/*.json. Do not edit by hand. */
/* Components use semantic tokens only. Primitive colours live in .ds-primitives, */
/* a documentation block that draws the scales; components never read them. */

.ds-primitives {
${prims.map((p) => `  --p-${p.path.slice(1).join('-')}: ${p.value};`).join('\n')}
}

:root {
${block(baseRows, (r) => r.value)}
}

:root,
[data-theme="light"] {
  color-scheme: light;
${block(modalRows, (r) => r.value)}
}

[data-theme="dark"] {
  color-scheme: dark;
${block(modalRows, (r) => r.dark)}
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark;
${block(modalRows, (r) => r.dark, '    ')}
  }
}
`;

// Typed object: nested by token path, each leaf { var, light, dark }.
const tree = {};
for (const r of rows) {
  let n = tree;
  r.key.forEach((seg, i) => {
    if (i === r.key.length - 1) n[seg] = { var: `var(${r.name})`, light: r.value, dark: r.dark };
    else n = n[seg] ??= {};
  });
}
const ts = `// Generated by build/tokens.mjs from tokens/*.json. Do not edit by hand.
export const tokens = ${JSON.stringify(tree, null, 2)} as const;

export type Tokens = typeof tokens;
export type TokenLeaf = { readonly var: string; readonly light: string; readonly dark: string };
export type Theme = 'light' | 'dark';
`;

mkdirSync(join(root, 'dist'), { recursive: true });
mkdirSync(join(root, 'src/generated'), { recursive: true });
writeFileSync(join(root, 'dist/tokens.css'), css);
writeFileSync(join(root, 'src/generated/tokens.ts'), ts);
console.log(`tokens: ${rows.length} semantic (${modalRows.length} themed), ${prims.length} primitive`);

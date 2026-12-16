// @vitest-environment node
import { join } from 'node:path';
import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const configFile = join(__dirname, '../stylelint.config.mjs');

const lint = (files: string) => stylelint.lint({ files: join(__dirname, 'fixtures', files), configFile });

describe('coherence lint', () => {
  it('fails on raw colours, sizes and durations', async () => {
    const { results } = await lint('raw-values.css');
    const warnings = (results[0]?.warnings ?? []).map((w) => `${w.line}:${w.rule}`);
    expect(warnings.length).toBeGreaterThanOrEqual(8);
    for (const line of [2, 3, 4, 5, 6, 7, 8, 9]) {
      expect(warnings.some((w) => w.startsWith(`${line}:`)), `line ${line}`).toBe(true);
    }
  });

  it('passes CSS that uses tokens only', async () => {
    const { results } = await lint('tokens-only.css');
    expect(results[0]?.warnings).toEqual([]);
  });

  it('keeps the shipped CSS clean', async () => {
    const { results } = await stylelint.lint({
      files: [join(__dirname, '../src/**/*.css'), join(__dirname, '../stories/**/*.css')],
      configFile,
    });
    const found = results.flatMap((r) => r.warnings.map((w) => `${r.source}:${w.line} ${w.text}`));
    expect(found).toEqual([]);
  });
});

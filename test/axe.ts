import axe from 'axe-core';

/**
 * Run axe on a rendered container and return the violations.
 * Colour contrast is skipped (jsdom has no layout or painted colours); contrast has its own token tests.
 */
export async function axeViolations(container: Element): Promise<string[]> {
  const result = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  return result.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.html).join(' | ')})`);
}

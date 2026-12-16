import axe from 'axe-core';

/** Runs axe on a rendered container. Colour contrast needs real layout, so it is checked by the contrast tests instead. */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
  const found = results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.map((n) => n.html).join(' | ')})`);
  expect(found).toEqual([]);
}

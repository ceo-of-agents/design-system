/**
 * Roving focus: given the enabled items of a group in DOM order, the focused one and a key, returns the item that
 * should take focus, or `undefined` when the key is not a move. Moves wrap at both ends; Home and End jump.
 */
export function rovingTarget(
  items: HTMLElement[],
  current: Element | null,
  key: string,
  prevKeys: readonly string[],
  nextKeys: readonly string[],
): HTMLElement | undefined {
  if (items.length === 0) return undefined;
  const index = current ? items.findIndex((item) => item === current || item.contains(current)) : -1;
  if (key === 'Home') return items[0];
  if (key === 'End') return items[items.length - 1];
  if (nextKeys.includes(key)) return items[(index + 1) % items.length];
  if (prevKeys.includes(key)) return items[(index <= 0 ? items.length : index) - 1];
  return undefined;
}

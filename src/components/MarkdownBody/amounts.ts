/**
 * Amounts in table cells: a number with its symbol or unit ("€ 18,00", "1 200", "25 %", "12 kg") must not break at its
 * space, or a column as narrow as its longest word puts the symbol on one line and the number on the next.
 */

// Italian and English digit grouping (space, apostrophe, dot or comma), with decimals. Spaces include the no-break ones.
const NUMBER = String.raw`(?:[1-9]\d{0,2}(?:[\s'’]\d{3})+(?:[.,]\d+)?|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)`;
const CURRENCY = String.raw`(?:(?:US|CA|AU|NZ|HK)?\$|[€£¥₹₩₽₺]|CHF|EUR|USD|GBP|JPY)`;
// Symbols and abbreviations only: whole words ("people", "marzo") are text and wrap as usual.
const UNIT = String.raw`(?:%|‰|°[CF]?|[kMGT]B|B|kg|mg|g|t|lb|oz|km|cm|mm|m[²³]|m|mq|mi|ft|in|ml|cl|dl|l|kWh|Wh|kW|MW|W|V|A|kHz|MHz|GHz|Hz|ms|sec|s|min|hr|h|px|pt|pz|pcs|k|K|M|mln|mld|bn)`;
const SIGN = String.raw`(?:[+\-−±]\s?)?`;
/** One measure, or dimensions such as "10 x 15 cm". */
const QUANTITY = String.raw`${NUMBER}(?:\s?${UNIT})?(?:\s?[x×]\s?${NUMBER}(?:\s?${UNIT})?){0,2}`;
const PER = String.raw`(?:\s?\/\s?\p{L}{1,8}[²³]?)?`;
const AMOUNT = new RegExp(String.raw`^(?:[~≈]\s?)?${SIGN}(?:${CURRENCY}\s?${SIGN})?${QUANTITY}(?:\s?${CURRENCY})?${PER}$`, 'u');
/** A "+" and groups of digits with nothing else is a phone number. */
const PHONE = /^\+[\d\s]+$/;
/** Longer values are left to wrap. */
const AMOUNT_MAX = 32;

/** True when the whole text is one short amount. Ranges, dates, versions and sentences are not. */
export function isAmount(text: string): boolean {
  const t = text.trim();
  return t.length <= AMOUNT_MAX && !PHONE.test(t) && AMOUNT.test(t);
}

/**
 * Marks the table cells under `root` whose text is an amount with `data-amount`, and keeps the marks up to date while the
 * content changes (a re-render, a streaming message). Only an attribute is set: the text and its elements stay as they
 * are, so copying gives the original characters. Returns the function that stops watching.
 */
export function markAmounts(root: Element): () => void {
  const mark = () => {
    for (const cell of root.querySelectorAll('td')) cell.toggleAttribute('data-amount', isAmount(cell.textContent ?? ''));
  };
  mark();
  // Changes of attributes are not observed, so marking never calls itself. The callback runs before the next paint.
  const observer = new MutationObserver(mark);
  observer.observe(root, { childList: true, characterData: true, subtree: true });
  return () => observer.disconnect();
}

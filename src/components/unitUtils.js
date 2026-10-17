// Shared helpers for items sold in m / ft (everything else has unit "any")
export const FT_PER_M = 3.28;

export const hasUnit = (unit) => unit === 'm' || unit === 'ft';

// m and ft items move in steps of 0.25, everything else in steps of 1
export const stepOf = (unit) => hasUnit(unit) ? 0.25 : 1;

// the unit currently chosen in the bill (falls back to the item's own unit)
export const shownUnit = (item) => hasUnit(item.unit) ? (item.sunit ?? item.unit) : item.unit;

export function convert(amount, from, to) {
  if (from === to || !hasUnit(from) || !hasUnit(to)) return amount;
  return from === 'm' ? amount * FT_PER_M : amount / FT_PER_M;
}

// quantity expressed in the item's own (stored) unit - used for totals, stock and sales
export const baseQty = (item, sqty = item.sqty) => convert(sqty, shownUnit(item), item.unit);

// stock expressed in the unit shown in the bill
export const maxInShown = (item) => convert(item.qty, item.unit, shownUnit(item));

// rounds for display only
export const fmt = (n) => Number(Number(n).toFixed(2));

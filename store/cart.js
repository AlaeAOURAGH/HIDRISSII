// Cart state. Pure functions over a plain array of { id, qty, color } lines so
// the logic is testable; persistence is a thin wrapper that tolerates
// private-mode storage failures.

export const MAX_QTY = 3;     // per model — matches the order API limit
export const MAX_LINES = 5;   // models per order — matches the order API limit
const KEY = 'hidrissi-cart-v1';

const lineKey = l => l.id + '|' + (l.color || '');

export function add(lines, id, qty = 1, color = '') {
  const next = lines.map(l => ({ ...l }));
  const hit = next.find(l => lineKey(l) === lineKey({ id, color }));
  if (hit) { hit.qty = Math.min(MAX_QTY, hit.qty + qty); return { lines: next, ok: true, capped: hit.qty === MAX_QTY }; }
  if (next.length >= MAX_LINES) return { lines, ok: false, reason: 'max_lines' };
  next.push({ id, qty: Math.min(MAX_QTY, Math.max(1, qty)), color: color || '' });
  return { lines: next, ok: true };
}

export function setQty(lines, key, qty) {
  return lines.map(l => lineKey(l) === key ? { ...l, qty: Math.min(MAX_QTY, Math.max(1, Math.floor(qty) || 1)) } : l);
}

export function remove(lines, key) { return lines.filter(l => lineKey(l) !== key); }

// Reconcile with the live catalogue: drop deleted models, flag sold-out ones.
export function validate(lines, productsById) {
  const valid = [], unavailable = [];
  for (const l of lines) {
    const p = productsById.get(l.id);
    if (!p) continue;
    if (!p.inStock) unavailable.push({ ...l, product: p });
    else valid.push({ ...l, product: p, key: lineKey(l), lineTotal: p.price * l.qty });
  }
  const count = valid.reduce((n, l) => n + l.qty, 0);
  const total = valid.reduce((n, l) => n + l.lineTotal, 0);
  return { valid, unavailable, count, total };
}

export function load(storage) {
  try {
    const raw = JSON.parse(storage.getItem(KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(l => l && typeof l.id === 'string' && Number.isInteger(l.qty)).slice(0, MAX_LINES)
      .map(l => ({ id: l.id, qty: Math.min(MAX_QTY, Math.max(1, l.qty)), color: typeof l.color === 'string' ? l.color : '' }));
  } catch { return []; }
}

export function save(storage, lines) {
  try { storage.setItem(KEY, JSON.stringify(lines)); } catch { /* private mode: cart lives for this visit */ }
}

export { lineKey };

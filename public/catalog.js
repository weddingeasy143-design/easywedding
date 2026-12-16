/* Easy Wedding (easywedding.in) — original design & code © 2026 Chandan Kumar Mahato. All rights reserved. Origin fingerprint: EW-ORIGIN-2026-369eafc22a98. Unauthorised copying is prohibited. */
/* Catalogue homepage prices + design order. The HTML ships with the launch
   prices and the default order (no-JS and search engines see them); this
   refreshes every card, the Pass and the offer strip from /api/pricing so
   an admin price edit shows here too, and re-orders the cards to the order
   the owner saved in /boss (Designs & prices). Any failure keeps the
   printed prices and the default order. */

/* paise → "₹1,199" (Indian digit grouping: ₹1,00,000). */
export const rupees = (paise) => '₹' + Math.round(paise / 100).toLocaleString('en-IN');

/* Whole-number discount, 0 when there is none. */
export const percentOff = (regular, current) =>
  regular > current && current > 0 ? Math.round((regular - current) / regular * 100) : 0;

/* Move the catalogue cards into the owner's saved order. Cards the order
   does not name keep their printed place after the named ones. The search
   script listens for this event so its restore/suggestions follow too. */
export function applyDesignOrder(doc, order) {
  if (!Array.isArray(order) || !order.length) return false;
  const grid = doc.querySelector('.cat-grid');
  if (!grid) return false;
  const cards = [...grid.querySelectorAll('.cat-card[data-design]')];
  if (!cards.length) return false;
  const rank = new Map(order.map((id, i) => [id, i]));
  cards
    .map((card, i) => ({ card, i }))
    .sort((a, b) => (rank.get(a.card.dataset.design) ?? order.length + a.i) - (rank.get(b.card.dataset.design) ?? order.length + b.i))
    .forEach(({ card }) => grid.appendChild(card));
  if (typeof window !== 'undefined') {
    window.__ewDesignOrder = order.slice();
    doc.dispatchEvent(new CustomEvent('ew-design-order', { detail: order.slice() }));
  }
  return true;
}

export function applyPricing(doc, pricing) {
  if (!pricing || !Array.isArray(pricing.designs)) return false;
  applyDesignOrder(doc, pricing.order);
  let lowest = 0;
  let anyLaunch = false;
  pricing.designs.forEach((row) => {
    if (!row || typeof row.id !== 'string') return;
    const card = doc.querySelector('[data-design="' + row.id.replace(/["\\]/g, '') + '"]');
    /* The owner's "Show on site" switch (Designs & prices in /boss): a hidden
       design's card leaves the catalogue and the offer maths. The
       data-owner-hidden marker lets the catalogue search honour the same
       switch — it must never bring a hidden card back. */
    if (row.visible === false) {
      if (card) { card.hidden = true; card.setAttribute('data-owner-hidden', '1'); }
      return;
    }
    if (card && card.hasAttribute('data-owner-hidden')) { card.hidden = false; card.removeAttribute('data-owner-hidden'); }
    if (!(row.current > 0)) return;
    if (row.id !== 'ALL') {
      if (!lowest || row.current < lowest) lowest = row.current;
      if (row.launchActive) anyLaunch = true;
    }
    if (!card) return;
    const off = percentOff(row.regular, row.current);
    const set = (selector, text, show = true) => card.querySelectorAll(selector).forEach((el) => {
      el.textContent = text;
      el.hidden = !show;
    });
    set('[data-price-now]', rupees(row.current));
    set('[data-buy-price]', rupees(row.current));
    set('[data-price-was]', rupees(row.regular), off > 0);
    set('[data-off]', off + '% off', off > 0);
  });
  if (lowest) {
    doc.querySelectorAll('[data-offer-from]').forEach((el) => { el.textContent = rupees(lowest); });
    /* The strip always carries the plain price line (no offer wording). */
    doc.querySelectorAll('[data-offer-label]').forEach((el) => {
      el.textContent = 'Every design from';
    });
    doc.querySelectorAll('[data-offer-note]').forEach((el) => { el.hidden = !anyLaunch; });
    /* The strip exists only to announce the offer. With no launch price on
       it leaves the homepage entirely — no price line appears in its place. */
    doc.querySelectorAll('#cat-offer').forEach((el) => { el.hidden = !anyLaunch; });
  }
  return true;
}

if (typeof document !== 'undefined' && document.querySelector('[data-design]')) {
  fetch('/api/pricing')
    .then((r) => (r.ok ? r.json() : null))
    .then((pricing) => applyPricing(document, pricing))
    .catch(() => {});
}

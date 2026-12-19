/* Easy Wedding (easywedding.in) — original design & code © 2026 Chandan Kumar Mahato. All rights reserved. Origin fingerprint: EW-ORIGIN-2026-369eafc22a98. Unauthorised copying is prohibited. */
/* Catalogue homepage prices + design order + NEW badges. The HTML ships
   with the launch prices, the default order and the default NEW badge
   (no-JS and search engines see them); this refreshes every card, the
   Pass and the offer strip from /api/pricing so an admin price edit shows
   here too, re-orders the cards to the order the owner saved in /boss
   (Designs & prices), and shows the NEW badge only on the designs the
   owner ticked there. Any failure keeps the printed prices, the default
   order and the printed badge. */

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

/* NEW badges follow the owner's tick-boxes in /boss (Designs & prices),
   served as pricing.badges {designId: true/false}. The PREMIUM badge is
   printed in the HTML and is never touched here. */
export function applyBadges(doc, badges) {
  if (!badges || typeof badges !== 'object') return false;
  doc.querySelectorAll('.cat-card[data-design]').forEach((card) => {
    const id = card.dataset.design;
    if (!Object.prototype.hasOwnProperty.call(badges, id)) return;
    const thumb = card.querySelector('.cat-thumb') || card;
    let badge = [...thumb.querySelectorAll('.cat-badge')].find((b) => b.textContent.trim() === 'NEW');
    if (badges[id]) {
      if (!badge) {
        badge = doc.createElement('span');
        badge.className = 'cat-badge';
        badge.textContent = 'NEW';
        const off = thumb.querySelector('[data-off]');
        if (off) thumb.insertBefore(badge, off); else thumb.appendChild(badge);
      }
      badge.hidden = false;
    } else if (badge) {
      badge.remove();
    }
  });
  return true;
}

export function applyPricing(doc, pricing) {
  if (!pricing || !Array.isArray(pricing.designs)) return false;
  applyDesignOrder(doc, pricing.order);
  applyBadges(doc, pricing.badges);
  let lowest = 0;
  let anyLaunch = false;
  pricing.designs.forEach((row) => {
    if (!row || typeof row.id !== 'string') return;
    /* Every surface carrying this design: the catalogue card, a design
       page's own price line and its "more designs" cards. All of them
       follow the API row — current is launch-aware on the server
       (launch price only while launchActive, else regular). */
    const cards = [...doc.querySelectorAll('[data-design="' + row.id.replace(/["\\]/g, '') + '"]')];
    /* The owner's "Show on site" switch (Designs & prices in /boss): a hidden
       design's card leaves the catalogue and the offer maths. The
       data-owner-hidden marker lets the catalogue search honour the same
       switch — it must never bring a hidden card back. */
    if (row.visible === false) {
      cards.forEach((card) => { card.hidden = true; card.setAttribute('data-owner-hidden', '1'); });
      return;
    }
    cards.forEach((card) => {
      if (card.hasAttribute('data-owner-hidden')) { card.hidden = false; card.removeAttribute('data-owner-hidden'); }
    });
    if (!(row.current > 0)) return;
    if (row.id !== 'ALL') {
      if (!lowest || row.current < lowest) lowest = row.current;
      if (row.launchActive) anyLaunch = true;
    }
    const off = percentOff(row.regular, row.current);
    cards.forEach((card) => {
      const set = (selector, text, show = true) => card.querySelectorAll(selector).forEach((el) => {
        el.textContent = text;
        el.hidden = !show;
      });
      set('[data-price-now]', rupees(row.current));
      set('[data-buy-price]', rupees(row.current));
      set('[data-price-was]', rupees(row.regular), off > 0);
      set('[data-off]', off + '% off', off > 0);
    });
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

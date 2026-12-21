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


/* Offer copy: the printed page announces the launch prices. When the
   offer timer has run out (/api/pricing says offerLive:false), swap the
   launch wording for plain regular-price wording so nothing on the page
   still promises ₹11. Exact printed strings only — anything else is
   left untouched. */
const OFFER_COPY_SWAPS = [
  ['Create Your Card FREE First — Most Designs Just ₹11, Pay Only If You Love It',
   'Create Your Card FREE First — Pay Only If You Love It'],
  ['Love it? Get it for ₹11 and share on WhatsApp',
   'Love it? Get it and share on WhatsApp'],
  ['right now 13 designs are ₹11 each and Premium Original is ₹699 (regular prices ₹499–₹699), and the All-Designs Pass is ₹1,199 (regular ₹1,499)',
   'designs are ₹499–₹699 each, and the All-Designs Pass is ₹1,499'],
  ['designs from ₹11', 'designs from ₹499'],
  ['unlocks all 14 designs for ₹1,199', 'unlocks all 14 designs for ₹1,499'],
  ['14 designs from ₹11', '14 designs from ₹499'],
  ['Under the current launch offer, designs start at ₹11', 'Designs start at ₹499'],
  ['Under the current launch offer, ', ''],
  ['designs start at ₹11', 'designs start at ₹499'],
];
export function applyOfferCopy(doc, pricing) {
  if (!pricing || pricing.offerLive !== false) return false;
  const walk = (node) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === 3) {
        let t = child.textContent;
        OFFER_COPY_SWAPS.forEach(([from, to]) => { t = t.split(from).join(to); });
        if (t !== child.textContent) child.textContent = t;
      } else if (child.nodeType === 1 && child.tagName !== 'SCRIPT' && child.tagName !== 'STYLE') walk(child);
    });
  };
  if (doc.body) walk(doc.body);
  doc.querySelectorAll('meta[content]').forEach((m) => {
    let t = m.getAttribute('content');
    OFFER_COPY_SWAPS.forEach(([from, to]) => { t = t.split(from).join(to); });
    m.setAttribute('content', t);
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

/* Live offer countdown (owner order, 20 Dec 2026: "Website me timer v
   chalna chahiye"). The homepage offer strip becomes the countdown —
   "Offer sirf 25 Dec tak · khatm hone me 5 din 14 ghante 32 minute 10
   second" — ticking every second, no price in the strip. Design pages
   get one small line under the price. The end moment comes from
   /api/pricing (offerEndsAt, set by the owner in /boss); no timer or an
   ended offer means no countdown anywhere. At zero the strip and line
   vanish and prices/copy refresh from the API, so regular prices take
   over on the open page too. */
const COUNTDOWN_CSS = `
.cat-offer .ew-cd{display:inline-flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:center}
.cat-offer .ew-cd-title{font-weight:700;color:#f3d58f}
.cat-offer .ew-cd-chip{display:inline-flex;flex-direction:column;align-items:center;min-width:52px;padding:4px 8px;border:1px solid rgba(243,213,143,.55);border-radius:10px;background:rgba(0,0,0,.18);line-height:1.15}
.cat-offer .ew-cd-num{font-size:19px;font-weight:800;color:#fff6e6;font-variant-numeric:tabular-nums}
.cat-offer .ew-cd-unit{font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#f3d58f}
.ew-cd-line{margin:8px 0 0;font:600 14px/1.4 system-ui,sans-serif;color:#75152e}
.ew-cd-line b{font-variant-numeric:tabular-nums}`;
export function countdownParts(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    din: Math.floor(s / 86400),
    ghante: Math.floor(s % 86400 / 3600),
    minute: Math.floor(s % 3600 / 60),
    second: s % 60,
  };
}
const pad2 = (n) => String(n).padStart(2, '0');
export function startCountdown(doc, pricing, nowFn = () => Date.now()) {
  const endsAt = pricing && pricing.offerEndsAt ? Date.parse(pricing.offerEndsAt) : NaN;
  const strip = doc.querySelector('#cat-offer');
  const priceLine = doc.querySelector('.dz-price');
  const anyLaunch = !!(pricing && Array.isArray(pricing.designs)
    && pricing.designs.some((r) => r && r.launchActive));
  if (!anyLaunch || !Number.isFinite(endsAt) || pricing.offerLive === false || endsAt <= nowFn()) {
    if (strip && pricing && pricing.offerLive === false) strip.hidden = true;
    return null;
  }
  if (!doc.querySelector('#ew-countdown-css')) {
    const style = doc.createElement('style');
    style.id = 'ew-countdown-css';
    style.textContent = COUNTDOWN_CSS;
    doc.head.appendChild(style);
  }
  const dateText = new Date(endsAt).toLocaleDateString('en-IN',
    { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
  let chips = null;
  if (strip) {
    strip.hidden = false;
    strip.innerHTML = '<span class="ew-cd"><span class="ew-cd-title">⏳ Offer sirf '
      + dateText + ' tak — khatm hone me</span>'
      + ['din', 'ghante', 'minute', 'second'].map((u) =>
        '<span class="ew-cd-chip"><span class="ew-cd-num" data-cd="' + u + '">–</span>'
        + '<span class="ew-cd-unit">' + u + '</span></span>').join('')
      + '</span>';
    chips = {};
    strip.querySelectorAll('[data-cd]').forEach((el) => { chips[el.dataset.cd] = el; });
  }
  let line = null;
  if (priceLine && !strip) {
    line = doc.createElement('p');
    line.className = 'ew-cd-line';
    line.innerHTML = '⏳ Offer sirf ' + dateText + ' tak — khatm hone me <b data-cd-line>–</b>';
    priceLine.after(line);
  }
  if (!chips && !line) return null;
  const tick = () => {
    const left = endsAt - nowFn();
    if (left <= 0) {
      clearInterval(timer);
      if (strip) strip.hidden = true;
      if (line) line.remove();
      /* Regular prices + plain copy take over on this open page too. */
      fetch('/api/pricing').then((r) => (r.ok ? r.json() : null))
        .then((fresh) => { applyPricing(doc, fresh); applyOfferCopy(doc, fresh); })
        .catch(() => {});
      return;
    }
    const p = countdownParts(left);
    if (chips) {
      chips.din.textContent = p.din;
      chips.ghante.textContent = pad2(p.ghante);
      chips.minute.textContent = pad2(p.minute);
      chips.second.textContent = pad2(p.second);
    }
    if (line) {
      line.querySelector('[data-cd-line]').textContent =
        p.din + ' din ' + pad2(p.ghante) + ':' + pad2(p.minute) + ':' + pad2(p.second);
    }
  };
  const timer = setInterval(tick, 1000);
  tick();
  return timer;
}

if (typeof document !== 'undefined' && document.querySelector('[data-design], [data-offer-copy]')) {
  fetch('/api/pricing')
    .then((r) => (r.ok ? r.json() : null))
    .then((pricing) => {
      applyPricing(document, pricing);
      applyOfferCopy(document, pricing);
      startCountdown(document, pricing);
    })
    .catch(() => {});
}

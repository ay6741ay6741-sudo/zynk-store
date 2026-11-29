// Zynk pricing: the ONE implementation of the rules in docs/expansion/store-1129/DEALS_CONTRACT.md.
// Pure ES module, no DOM. Used by the store (store.js), the checkout function (functions/api/checkout.js) and HQ's
// Zynk page. Every function takes an optional `src = { products, deals, tones }` (or, for priceBag, the same keys in
// its options) so tests can run on fixtures. Times are milliseconds (or a Date); `ends` values are milliseconds.
import { PRODUCTS, TONES } from './products.js';
import { DEALS } from './deals.js';

const DEF = { products: PRODUCTS, deals: DEALS, tones: TONES };
export const r2 = (x) => Math.round(x * 100) / 100;           // contract: round to cents after every step
const mod = (n, m) => ((n % m) + m) % m;
const T = (now) => (now == null ? Date.now() : +now);
const usd = (n) => '$' + n.toFixed(2);
const okPct = (x) => x > 0 && x < 100;
const index = new WeakMap();
const S = (src) => {
  const s = { ...DEF, ...src };
  let by = index.get(s.products);
  if (!by) index.set(s.products, by = new Map(s.products.map((p) => [p.id, p])));
  return { products: s.products, deals: s.deals, tones: s.tones, by };
};

// ---------- time: calendar days in the deals' time zone ----------
const fmts = new Map();
function wall(t, tz) {
  let f = fmts.get(tz);
  if (!f) fmts.set(tz, f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }));
  const o = {};
  for (const { type, value } of f.formatToParts(t)) o[type] = Number(value);
  return o;
}
const dayOf = (t, tz) => { const w = wall(t, tz); return Date.UTC(w.year, w.month - 1, w.day) / 864e5; };
const dayNum = (ymd) => { const [y, m, d] = String(ymd).split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
// the instant local calendar day n (days since 1970-01-01) begins in zone tz
function startOfDay(n, tz) {
  const guess = n * 864e5;
  let t = guess;
  for (let i = 0; i < 2; i++) { const w = wall(t, tz); t = guess - (Date.UTC(w.year, w.month - 1, w.day, w.hour % 24, w.minute, w.second) - Math.floor(t / 1000) * 1000); }
  return t;
}
export function calendar(now, src) {
  const s = S(src), tz = s.deals.timezone || 'America/New_York', today = dayOf(T(now), tz), anchor = dayNum(s.deals.anchor);
  const dayIndex = today - anchor, weekIndex = Math.floor(dayIndex / 7);
  return { tz, dayIndex, weekIndex, dayEnds: startOfDay(today + 1, tz) - 1, weekEnds: startOfDay(anchor + weekIndex * 7 + 7, tz) - 1 };
}

// ---------- prices and deals ----------
export function regularPrice(id, src) {
  const s = S(src), p = s.by.get(id);
  if (!p) return null;
  const o = Number(s.deals.prices?.[id]);
  return o > 0 ? r2(o) : p.price;
}

export function todaysDeal(now, src) {
  const s = S(src), d = s.deals.daily, days = d?.days || [];
  if (!days.length || !okPct(d.percent)) return null;
  const c = calendar(now, s), id = days[mod(c.dayIndex, days.length)];
  return s.by.has(id) ? { id, percent: d.percent, kind: 'daily', label: "Today's deal", ends: c.dayEnds } : null;
}

export function weeksDeals(now, src) {
  const s = S(src), w = s.deals.weekly, weeks = w?.weeks || [];
  if (!weeks.length || !okPct(w.percent)) return null;
  const c = calendar(now, s);
  return { ids: (weeks[mod(c.weekIndex, weeks.length)] || []).filter((id) => s.by.has(id)), percent: w.percent, kind: 'weekly', label: "This week's deal", ends: c.weekEnds };
}

export function activeSales(now, src) {
  const s = S(src), t = T(now);
  return (s.deals.sales || []).filter((x) => x.ends && okPct(x.percent) && (!x.starts || Date.parse(x.starts) <= t) && t < Date.parse(x.ends))
    .map((x) => ({ ...x, kind: 'sale', label: x.label || 'Sale', ends: Date.parse(x.ends), ids: s.products.filter((p) => (x.products || []).includes(p.id) || (x.depts || []).includes(p.dept)).map((p) => p.id) }));
}

// the best single deal running for a product right now (largest percent), or null
export function activeDeal(id, now, src) {
  const s = S(src), t = T(now);
  if (!s.by.has(id)) return null;
  const all = [];
  const d = todaysDeal(t, s); if (d && d.id === id) all.push(d);
  const w = weeksDeals(t, s); if (w && w.ids.includes(id)) all.push({ percent: w.percent, kind: w.kind, label: w.label, ends: w.ends });
  for (const x of activeSales(t, s)) if (x.ids.includes(id)) all.push({ percent: x.percent, kind: 'sale', label: x.label, ends: x.ends });
  if (!all.length) return null;
  const best = all.reduce((a, b) => (b.percent > a.percent ? b : a));
  return { percent: best.percent, kind: best.kind, label: best.label, ends: best.ends };
}

// what a product costs right now: { regular, unit, deal }
export function productPrice(id, now, src) {
  const s = S(src), regular = regularPrice(id, s);
  if (regular == null) return null;
  const deal = activeDeal(id, now, s);
  return { regular, unit: deal ? r2(regular * (1 - deal.percent / 100)) : regular, deal };
}

// stock the owner entered: left = null when not tracked; low only when 0 < left <= lowStockAt
export function stockOf(id, src) {
  const s = S(src), n = s.deals.stock?.[id];
  if (!Number.isInteger(n) || n < 0) return { left: null, out: false, low: false };
  return { left: n, out: n === 0, low: n > 0 && n <= (s.deals.lowStockAt || 0) };
}

export function bundleInfo(id, src) {
  const s = S(src), b = (s.deals.bundles || []).find((x) => x.id === id);
  if (!b) return null;
  const regular = r2(b.items.reduce((n, i) => n + (regularPrice(i, s) || 0), 0));
  return { ...b, regular, save: r2(regular - b.price), soldOut: b.items.some((i) => stockOf(i, s).out) };
}
export const bundlesWith = (id, src) => (S(src).deals.bundles || []).filter((b) => b.items.includes(id)).map((b) => bundleInfo(b.id, src));
export const combosWith = (id, src) => (S(src).deals.combos || []).filter((c) => c.pool.includes(id));
// public codes that are inside their window now (their text is meant to be shown)
export const publicCodes = (now, src) => { const t = T(now); return (S(src).deals.codes || []).filter((c) => c.public && (!c.starts || Date.parse(c.starts) <= t) && (!c.ends || t < Date.parse(c.ends))); };

// the next moment any price can change (a day, a week, a sale or a code starts or ends): re-price then
export function nextChange(now, src) {
  const s = S(src), t = T(now), c = calendar(t, s), at = [c.dayEnds + 1, c.weekEnds + 1];
  for (const x of [...(s.deals.sales || []), ...(s.deals.codes || [])]) for (const k of [x.starts, x.ends]) { const v = k ? Date.parse(k) : NaN; if (v > t) at.push(v); }
  return Math.min(...at);
}

// ---------- codes ----------
const enc = new TextEncoder(), memo = new Map();
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (str) => Uint8Array.from(atob(str), (ch) => ch.charCodeAt(0));
function derive(text, salt, iter) {
  const k = `${iter}|${salt}|${text}`;
  if (!memo.has(k)) {
    if (memo.size > 100) memo.clear();
    memo.set(k, (async () => {
      const subtle = globalThis.crypto.subtle, key = await subtle.importKey('raw', enc.encode(text), 'PBKDF2', false, ['deriveBits']);
      return b64(await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(salt), iterations: iter }, key, 256));
    })());
  }
  return memo.get(k);
}
export const CODE_UNKNOWN = 'That code is not known. Check the spelling.';
// -> { code: entry } when the text matches a code inside its window, else { reason }
export async function checkCode(text, now, src) {
  const s = S(src), t = T(now), input = String(text ?? '').trim().toUpperCase();
  if (!input) return { reason: 'Type a code first.' };
  if (input.length > 40) return { reason: CODE_UNKNOWN };
  for (const c of s.deals.codes || []) {
    if (!c.salt || !c.hash || !(c.iter > 0)) continue;
    if ((await derive(input, c.salt, c.iter)) !== c.hash) continue;
    if (c.starts && t < Date.parse(c.starts)) return { reason: 'This code has not started yet.' };
    if (c.ends && t >= Date.parse(c.ends)) return { reason: 'This code has ended.' };
    return { code: c };
  }
  return { reason: CODE_UNKNOWN };
}

// ---------- the bag ----------
// lines: { id, tone, model, qty } or { bundle, qty }. Options: { code, now, products, deals, tones }.
// Returns every line with its unit price and label, the savings lines, the code result, the totals and `charges`
// (Stripe-ready { name, cents, qty }) whose sum is exactly the merchandise total after every discount.
export async function priceBag(lines, opts = {}) {
  const s = S(opts), t = T(opts.now), D = s.deals, out = [], savings = [], groups = [];
  for (const l of lines || []) {
    const qty = Math.max(1, Math.floor(Number(l.qty)) || 1);
    if (l.bundle != null) {
      const b = bundleInfo(l.bundle, s);
      if (!b) { out.push({ ...l, kind: 'bundle', qty, missing: true, total: 0 }); continue; }
      const line = { ...l, kind: 'bundle', qty, name: b.name, items: b.items, regular: b.regular, unit: b.price, label: 'Bundle', soldOut: b.soldOut, total: b.soldOut ? 0 : r2(b.price * qty), comboQty: 0, codeOff: 0 };
      out.push(line);
      if (!b.soldOut && b.regular > b.price) savings.push({ kind: 'bundle', label: `Bundle: ${b.name}`, amount: r2(r2(b.regular - b.price) * qty) });
      continue;
    }
    const p = s.by.get(l.id);
    if (!p) { out.push({ ...l, kind: 'product', qty, missing: true, total: 0 }); continue; }
    const pr = productPrice(l.id, t, s), soldOut = stockOf(l.id, s).out, tone = s.tones?.[l.tone]?.name || l.tone || '';
    const detail = [tone, l.model].filter(Boolean).join(', ');
    const line = { ...l, kind: 'product', qty, name: p.name, detail, regular: pr.regular, unit: pr.unit, deal: pr.deal, label: pr.deal ? pr.deal.label : '', soldOut, total: soldOut ? 0 : r2(pr.unit * qty), comboQty: 0, codeOff: 0 };
    out.push(line);
    if (pr.deal && !soldOut) savings.push({ kind: pr.deal.kind, label: `${pr.deal.label}: ${p.name}`, amount: r2(r2(pr.regular - pr.unit) * qty) });
  }
  const live = (ln) => !ln.missing && !ln.soldOut;

  // combos: regular-priced units of the pool, most expensive first, in full groups that come out cheaper
  for (const c of D.combos || []) {
    if (!(c.count >= 1) || !(c.price > 0)) continue;
    const units = [];
    out.forEach((ln, i) => { if (ln.kind === 'product' && live(ln) && !ln.deal && c.pool.includes(ln.id)) for (let k = ln.comboQty; k < ln.qty; k++) units.push(i); });
    units.sort((a, b) => out[b].regular - out[a].regular);
    let saved = 0;
    for (let g = 0; g + c.count <= units.length; g += c.count) {
      const take = units.slice(g, g + c.count), sum = r2(take.reduce((n, i) => n + out[i].regular, 0));
      if (!(c.price < sum)) continue;
      take.forEach((i) => { out[i].comboQty++; });
      groups.push({ combo: c.id, name: c.name, lines: take, regular: sum, price: c.price });
      saved = r2(saved + r2(sum - c.price));
    }
    if (saved) savings.push({ kind: 'combo', label: c.name, amount: saved });
  }
  out.forEach((ln) => { if (ln.comboQty) ln.label = `In ${groups.find((g) => g.lines.includes(out.indexOf(ln))).name}`; });

  const comboSaved = r2(savings.filter((x) => x.kind === 'combo').reduce((n, x) => n + x.amount, 0));
  const beforeCode = r2(r2(out.reduce((n, ln) => n + (live(ln) ? ln.total : 0), 0)) - comboSaved);

  // the code: one at a time, only on units at their regular price that are not bundled or in a combo
  let code = null;
  const typed = String(opts.code ?? '').trim().toUpperCase();
  if (typed) {
    const r = await checkCode(typed, t, s);
    code = { text: typed, ok: false };
    if (r.reason) code.reason = r.reason;
    else {
      const c = r.code, sc = c.scope;
      const inScope = (ln) => !sc || (sc.products || []).includes(ln.id) || (sc.depts || []).includes(s.by.get(ln.id).dept);
      const base = (ln) => r2(ln.regular * (ln.qty - ln.comboQty));
      const elig = out.filter((ln) => ln.kind === 'product' && live(ln) && !ln.deal && ln.qty > ln.comboQty && inScope(ln));
      Object.assign(code, { label: c.label || '', public: c.public || null });
      if (c.min > 0 && beforeCode < c.min) code.reason = `This code needs ${usd(c.min)} or more in the bag before the code. Add ${usd(r2(c.min - beforeCode))} more.`;
      else if (!elig.length) code.reason = 'This code does not apply to anything in your bag. Codes work on items at their regular price, not on deals, bundles or combos' + (sc ? ', and only on the products the code names.' : '.');
      else {
        if (c.kind === 'amount') {
          const tot = r2(elig.reduce((n, ln) => n + base(ln), 0)), off = Math.min(r2(Number(c.value) || 0), tot);
          elig.forEach((ln) => { ln.codeOff = r2(off * base(ln) / tot); });
          const big = elig.reduce((a, b) => (base(b) > base(a) ? b : a));
          big.codeOff = Math.max(0, Math.min(base(big), r2(big.codeOff + r2(off - elig.reduce((n, ln) => n + ln.codeOff, 0)))));
        } else elig.forEach((ln) => { ln.codeOff = Math.min(base(ln), r2(base(ln) * (Number(c.value) || 0) / 100)); });
        code.ok = true;
        code.off = r2(elig.reduce((n, ln) => n + ln.codeOff, 0));
        if (code.off > 0) savings.push({ kind: 'code', label: `Code ${typed}`, amount: code.off });
      }
    }
  }
  const codeOff = code?.ok ? code.off : 0;
  const subtotal = r2(beforeCode - codeOff);
  const items = out.reduce((n, ln) => n + (live(ln) ? ln.qty : 0), 0);
  const regularTotal = r2(out.reduce((n, ln) => n + (live(ln) ? r2(ln.regular * ln.qty) : 0), 0));
  const sh = D.shipping || {}, flat = r2(Number(sh.flat) || 0), freeOver = sh.freeOver ?? null;
  const shipping = !items || (freeOver != null && subtotal >= freeOver) ? 0 : flat;
  const toFree = items && flat > 0 && freeOver != null && subtotal < freeOver ? r2(freeOver - subtotal) : 0;

  // charges for Stripe: plain units at their price (a line the code split unevenly becomes two charges), bundles, combo groups
  const charges = [];
  const spread = (name, cents, qty) => { if (qty < 1) return; const b = Math.floor(cents / qty), rem = cents - b * qty; if (rem) charges.push({ name, cents: b + 1, qty: rem }); if (qty > rem) charges.push({ name, cents: b, qty: qty - rem }); };
  for (const ln of out) {
    if (!live(ln)) continue;
    if (ln.kind === 'bundle') { charges.push({ name: `${ln.name} (bundle: ${ln.items.map((i) => s.by.get(i)?.name || i).join(', ')})`.slice(0, 250), cents: Math.round(ln.unit * 100), qty: ln.qty }); continue; }
    const n = ln.qty - ln.comboQty, tag = [ln.deal ? `${ln.deal.label}, ${ln.deal.percent}% off` : '', ln.codeOff ? `code ${typed}` : ''].filter(Boolean).join(', ');
    spread(`${ln.name}${ln.detail ? ` (${ln.detail})` : ''}${tag ? ` - ${tag}` : ''}`, Math.round(r2(r2(ln.unit * n) - ln.codeOff) * 100), n);
  }
  for (const g of groups) charges.push({ name: `${g.name}: ${g.lines.map((i) => out[i].name + (out[i].detail ? ` (${out[i].detail})` : '')).join(', ')}`.slice(0, 250), cents: Math.round(g.price * 100), qty: 1 });

  return { lines: out, groups, savings, code, regularTotal, beforeCode, codeOff, subtotal, saved: r2(regularTotal - subtotal), items, shipping, freeOver, toFree, total: r2(subtotal + shipping), charges, blocked: out.filter((ln) => !live(ln)) };
}

// Zynk store: renders the catalogue from products.js, keeps the bag, routes between the home page and a product
// page, and adds the motion (GSAP + Lenis). With reduced motion on, or if GSAP is missing, the page still works plain.
import { STORE, DEPTS, TONES, PRODUCTS, DAY, HELP, INFO } from './products.js';
import { DEALS } from './deals.js';
import * as PR from './pricing.js';   // every price on the page comes from here (the same rules the checkout uses)

const ART = {};
for (const f of ['./art-power.js', './art-carry.js']) {
  try { Object.assign(ART, (await import(f)).ART); } catch (e) { console.warn('Product art did not load:', f, e.message); }
}

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const money = (n) => new Intl.NumberFormat('en-US', { style: 'currency', currency: STORE.currency }).format(n);
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const byId = Object.fromEntries(PRODUCTS.map((p) => [p.id, p]));
const dept = Object.fromEntries(DEPTS.map((d) => [d.id, d]));
const inDept = (id) => PRODUCTS.filter((p) => p.dept === id);
const gsap = window.gsap;
// add ?plain to the address to see the page exactly as someone with reduced motion gets it
const MOTION = !!(gsap && window.ScrollTrigger) && !matchMedia('(prefers-reduced-motion: reduce)').matches && !new URLSearchParams(location.search).has('plain');
const MOUSE = matchMedia('(hover: hover) and (pointer: fine)').matches;
if (!MOTION) document.documentElement.classList.add('plain');

let uid = 0;
const blank = (t, u) => `<svg class="art" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><ellipse class="art-shadow" cx="200" cy="338" rx="110" ry="14" fill="#000" opacity=".4"/><g class="art-obj"><rect x="112" y="84" width="176" height="236" rx="36" fill="${t.a}" stroke="${t.c}" stroke-opacity=".5"/></g></svg>`;
const art = (key, tone) => (ART[key] || blank)({ ...(TONES[tone] || TONES.black), glow: '#6f93ff' }, `a${uid++}_`);
// a product's picture: its photograph when it has one (small = the 512 px copy, with the full one for sharp screens), else its drawing
const pic = (p, tone, small) => { if (!p.img) return art(p.art, tone); const img = tone && tone !== p.tones[0] && p.tones.includes(tone) ? p.img.replace(/\.webp$/, `-${tone}.webp`) : p.img, s = img.replace(/\.webp$/, '-s.webp'); return `<img class="art ph" src="${esc(small ? s : img)}"${small ? ` srcset="${esc(s)} 1x, ${esc(img)} 2x"` : ''} width="${small ? 512 : 1024}" height="${small ? 512 : 1024}" alt="" loading="lazy" decoding="async">`; };
const sw = (tone) => `<i class="sw" style="background:${TONES[tone].sw}"></i>`;

// ---------- prices, deals and countdowns (all from pricing.js and deals.js; nothing here is made up) ----------
let skew = 0;   // stays 0 for shoppers; on this PC a test can move the store's clock with zynkSkew(ms). deals.js is never touched.
const now = () => Date.now() + skew;
const priceOf = (id) => PR.productPrice(id, now());
const money0 = (n) => (Number.isInteger(n) ? '$' + n : money(n));
const left = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`; };
const cd = (ends) => `<time class="cd" data-ends="${ends}" datetime="${new Date(ends).toISOString()}">${left(ends - now())}</time>`;
const reg = (n) => `<span class="reg">Regular <s>${money(n)}</s></span>`;
// a product price that re-paints itself when a deal starts or ends: deal price + the real regular price, or the price
const ppInner = (id, kind) => { const x = priceOf(id); return kind === 'plain' || !x.deal ? money(x.unit) : `<b>${money(x.unit)}</b>${reg(x.regular)}`; };
const pp = (id, kind = '') => `<span class="pp" data-pp="${id}" data-k="${kind}">${ppInner(id, kind)}</span>`;
const tagInner = (id) => { const d = priceOf(id).deal; return d ? `<span class="tag">${d.percent}% off</span>` : ''; };
const stockLine = (id) => { const st = PR.stockOf(id); return st.out ? '<p class="stock">Sold out</p>' : st.low ? `<p class="stock">Only ${st.left} left</p>` : ''; };
const maxQty = (id) => { const st = PR.stockOf(id); return st.left == null ? 10 : clamp(st.left, 0, 10); };

// countdowns tick about once a second, only while on screen and the tab is visible; at a real end time the page re-prices
const onScreen = new Set();
const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target))));
const watch = (root = document) => $$('time.cd', root).forEach((el) => io.observe(el));
let nextAt = PR.nextChange(now());
function tick() {
  if (document.hidden) return;
  if (now() >= nextAt) { reprice(); return; }
  for (const el of onScreen) { if (!el.isConnected) { onScreen.delete(el); io.unobserve(el); continue; } el.textContent = left(Number(el.dataset.ends) - now()); }
}
setInterval(tick, 1000);
document.addEventListener('visibilitychange', tick);
function reprice() {
  nextAt = PR.nextChange(now());
  paintAnn(); paintBag();
  $$('[data-pp]').forEach((el) => { el.innerHTML = ppInner(el.dataset.pp, el.dataset.k); });
  $$('[data-tag]').forEach((el) => { el.innerHTML = tagInner(el.dataset.tag); });
  if (view === 'pdp' && page.kind === 'deals') { pdpCtx?.revert(); pdpCtx = null; $('#pdp').innerHTML = dealsHtml(); roll($('#pdp')); }
  if (view === 'pdp' && page.kind === 'p' && $('#pdPrice')) { $('#pdPrice').innerHTML = pdPriceHtml(byId[page.arg]); $('#pdSave').outerHTML = saveWithHtml(byId[page.arg]); roll($('#pdp')); }
  watch();
}
if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.zynkSkew = (ms) => { skew = Number(ms) || 0; reprice(); return new Date(now()).toISOString(); };

// the strip above the menu: free shipping, the public code, and today's deal with its real end time
function paintAnn() {
  const sh = DEALS.shipping || {}, t = now(), d = PR.todaysDeal(t), code = PR.publicCodes(t)[0], bits = [];
  if (sh.flat === 0) bits.push('<a href="#/deals">Free shipping on every order</a>'); else if (sh.freeOver != null) bits.push(`<a href="#/deals">Free shipping over ${money0(sh.freeOver)}</a>`);
  if (code) bits.push(`<a class="ann-code" href="#/deals">Code ${esc(code.public)}: ${esc(code.label)}</a>`);
  if (d) bits.push(`<a href="#/deals">Today's deal ends in ${cd(d.ends)}</a>`);
  $('#ann').innerHTML = bits.join('');
}

// ---------- bag ----------
// saved as { lines, code }: lines are { id, tone, model, qty } or { bundle, qty }; code is the text the shopper applied
const KEY = 'zynk.bag';
try { const old = localStorage.getItem('perigee.bag'); if (old && !localStorage.getItem(KEY)) localStorage.setItem(KEY, old); localStorage.removeItem('perigee.bag'); } catch { /* no storage */ }
let bag = [], bagCode = '', codeMsg = '', priced = null;
try {
  const raw = JSON.parse(localStorage.getItem(KEY));
  bagCode = typeof raw?.code === 'string' ? raw.code.slice(0, 40) : '';
  bag = (Array.isArray(raw) ? raw : raw?.lines || []).map((l) => {
    const qty = clamp(Math.round(Number(l?.qty)) || 1, 1, 10);
    if (l?.bundle != null) return PR.bundleInfo(l.bundle) ? { bundle: l.bundle, qty } : null;
    return l && byId[l.id] && byId[l.id].tones.includes(l.tone) ? { id: l.id, tone: l.tone, model: (byId[l.id].models || []).includes(l.model) ? l.model : '', qty } : null;
  }).filter(Boolean);
} catch { bag = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ lines: bag, code: bagCode })); } catch { /* private mode: the bag lives for this visit only */ } };
const bagCount = () => bag.reduce((n, l) => n + l.qty, 0);

function addToBag(id, tone, model, qty, from) {
  const max = maxQty(id);
  if (!max) { toast(`${byId[id].name} is sold out`); return; }
  const line = bag.find((l) => l.id === id && l.tone === tone && l.model === model);
  if (line) line.qty = clamp(line.qty + qty, 1, max); else bag.push({ id, tone, model, qty: clamp(qty, 1, max) });
  save(); paintBag(); fly(from, byId[id], tone); toast(`${byId[id].name} is in your bag`);
}
function addBundle(id, from) {
  const b = PR.bundleInfo(id);
  if (!b || b.soldOut) { toast(`${b ? b.name : 'That bundle'} is sold out`); return; }
  const line = bag.find((l) => l.bundle === id);
  if (line) line.qty = clamp(line.qty + 1, 1, 10); else bag.push({ bundle: id, qty: 1 });
  save(); paintBag(); fly(from, byId[b.items[0]], byId[b.items[0]].tones[0]); toast(`${b.name} is in your bag`);
}

function checkoutHtml(r) {
  if (!bag.length) return '';
  const fo = r.freeOver, ship = DEALS.shipping?.flat === 0 ? '<p class="ship-line">Free shipping on every order</p>'
    : r.toFree ? `<p class="ship-line">Add ${money(r.toFree)} more for free shipping<i style="--p:${clamp(r.subtotal / fo, 0, 1).toFixed(3)}"></i></p>`
    : fo != null && r.items ? '<p class="ship-line done">Free shipping on this order<i style="--p:1"></i></p>' : '';
  const sum = `${ship}<div class="bag-sums">${r.saved > 0 ? `<p class="bag-save"><span>You save</span><b>${money(r.saved)}</b></p>` : ''}<p><span>Subtotal</span><b>${money(r.subtotal)}</b></p><p><span>Shipping</span><b>${r.items ? (r.shipping ? money(r.shipping) : 'Free') : money(0)}</b></p></div><p class="bag-sum"><span>Total</span><b>${money(r.total)}</b></p>`;
  if (r.blocked.length) return `${sum}<button class="btn solid wide" type="button" disabled><span>Remove the sold-out item first</span></button>`;
  if (STORE.checkout === 'email' && STORE.email) {
    const body = r.lines.map((l) => `${l.qty} x ${l.name}${l.kind === 'bundle' ? ' (bundle)' : l.detail ? ` (${l.detail})` : ''}${l.label ? `, ${l.label}` : ''}: ${money(l.kind === 'product' && !l.deal ? PR.r2(l.regular * l.qty) : l.total)}`).join('\n')
      + (r.savings.length ? '\n\nSavings:\n' + r.savings.map((x) => `${x.label}: -${money(x.amount)}`).join('\n') : '')
      + `\n\nSubtotal: ${money(r.subtotal)}\nShipping: ${r.shipping ? money(r.shipping) : 'Free'}\nTotal: ${money(r.total)}${r.code?.ok ? `\nCode: ${r.code.text}` : ''}\n\nDeliver to:\n`;
    return `${sum}<a class="btn solid wide" href="mailto:${encodeURIComponent(STORE.email)}?subject=${encodeURIComponent('Order from ' + STORE.name)}&body=${encodeURIComponent(body)}"><span>Send order by email</span></a><p class="bag-note">This opens your mail app with the order written out. We reply with payment and delivery details. Nothing is charged here.</p>`;
  }
  if (STORE.checkout === 'stripe') return `${sum}<button class="btn solid wide" type="button" id="pay"><span>Checkout</span></button><p class="bag-note">You pay on Stripe's secure page. Card details never touch this site.</p>`;
  if (STORE.checkout === 'links') return `${sum}<p class="bag-note">Each item is paid for on our payment provider's page. Use Pay next to an item above.</p>`;
  return `${sum}<button class="btn solid wide" type="button" disabled><span>Ordering opens soon</span></button><p class="bag-note">Your bag is saved on this device. Nothing is charged.</p>`;
}

const qtyHtml = (i, name, qty) => `<div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One fewer ${esc(name)}">&minus;</button><output>${qty}</output><button type="button" data-q="${i}" data-d="1" aria-label="One more ${esc(name)}">+</button></div>`;
function lineHtml(l, i) {
  const rm = `<button type="button" class="rm" data-rm="${i}">Remove</button>`;
  if (l.kind === 'bundle') {
    return `<li><i class="trio">${l.items.map((id) => pic(byId[id], byId[id].tones[0], 1)).join('')}</i><h3><a href="#/deals/${l.bundle}">${esc(l.name)}</a><small>${l.items.map((id) => esc(byId[id].name)).join(', ')}</small><em class="lab">${l.soldOut ? 'Sold out. Remove it to check out.' : 'Bundle'}</em></h3>
      <b class="lp">${money(PR.r2(l.unit * l.qty))}${reg(PR.r2(l.regular * l.qty))}</b>${qtyHtml(i, l.name, l.qty)}<span>${rm}</span></li>`;
  }
  const p = byId[l.id], pay = STORE.checkout === 'links' && p.pay ? `<a class="rm" href="${esc(p.pay)}" target="_blank" rel="noopener">Pay</a>` : '';
  const lab = l.soldOut ? 'Sold out. Remove it to check out.' : l.deal ? `${l.deal.label}, ${l.deal.percent}% off` : l.comboQty ? `${l.comboQty < l.qty ? `${l.comboQty} of ${l.qty} ` : ''}${l.label.replace(/^In /, 'in ')}, saving below` : '';
  return `<li><i>${pic(p, l.tone, 1)}</i><h3><a href="#/p/${p.id}">${esc(p.name)}</a><small>${esc(l.detail)}</small>${lab ? `<em class="lab">${esc(lab.charAt(0).toUpperCase() + lab.slice(1))}</em>` : ''}</h3>
    <b class="lp">${l.deal ? `${money(l.total)}${reg(PR.r2(l.regular * l.qty))}` : money(PR.r2(l.regular * l.qty))}</b>${qtyHtml(i, p.name, l.qty)}<span>${pay} ${rm}</span></li>`;
}
function codeHtml(r) {
  const c = r.code;
  const form = bagCode
    ? `<div class="code-on"><span>Code <b>${esc(bagCode)}</b>${c?.ok ? `: ${esc(c.label)}` : ''}</span><button type="button" class="rm" data-code-rm>Remove</button></div>`
    : `<form class="code-form" id="codeForm"><label class="sr" for="codeIn">Discount code</label><input id="codeIn" name="code" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="Discount code"><button class="btn ghost" type="submit"><span>Apply</span></button></form>`;
  const msg = bagCode ? (c && !c.ok ? c.reason : '') : codeMsg;
  return `${form}<p class="code-msg" role="status">${esc(msg || '')}</p>`;
}

let paintN = 0;
async function paintBag() {
  const n = ++paintN, r = await PR.priceBag(bag, { code: bagCode, now: now() });
  if (n !== paintN) return;   // a newer paint has started
  priced = r;
  const c = bagCount();
  $('#bagCount').textContent = c;
  $('#bagbarText').textContent = `${c} ${c === 1 ? 'item' : 'items'}, ${money(r.subtotal)}`; $('#bagbar').classList.toggle('show', c > 0);
  $('#bagBtn').setAttribute('aria-label', `Bag, ${c} ${c === 1 ? 'item' : 'items'}`);
  const typing = document.activeElement?.id === 'codeIn' ? $('#codeIn').value : null;
  $('#bagLines').innerHTML = bag.length ? r.lines.map(lineHtml).join('')
    + `<li class="bag-deals">${r.savings.length ? `<dl class="saves">${r.savings.map((x) => `<div><dt>${esc(x.label)}</dt><dd>&minus;${money(x.amount)}</dd></div>`).join('')}</dl>` : ''}${codeHtml(r)}</li>`
    : '<li class="bag-empty"><p>Your bag is empty.</p><a class="btn ghost" href="#/shop" data-close-bag><span>See everything</span></a></li>';
  if (typing != null) { const inp = $('#codeIn'); if (inp) { inp.value = typing; inp.focus(); } }
  if (bag.length) {   // one or two small things that go with what is in the bag, added in one tap
    const has = new Set(bag.map((l) => l.id)), want = bag.some((l) => ['power', 'charging'].includes(byId[l.id]?.dept)) ? ['braided-cable', 'short-cable', 'a-to-c-cable'] : ['braided-cable', 'cable-clips', 'phone-stand'];
    const picks = want.filter((k) => !has.has(k) && maxQty(k)).slice(0, 2).map((k) => byId[k]);
    if (picks.length) $('#bagLines').insertAdjacentHTML('beforeend', `<li class="bag-more"><p>Goes with it</p>${picks.map((x) => `<button type="button" data-add="${x.id}"><i>${pic(x, x.tones[0], 1)}</i><span>${esc(x.name)}<em>${pp(x.id, 'plain')}</em></span><b>Add</b></button>`).join('')}</li>`);
  }
  $('#bagFoot').innerHTML = checkoutHtml(r);
  $('#bagFoot').hidden = !bag.length; roll($('#bag'));
  const sumEl = $('.bag-sum b'), total = r.total;
  if (MOTION && sumEl && dlg.open && shownTotal !== total) { const o = { v: shownTotal }; gsap.to(o, { v: total, duration: .5, ease: 'power2.out', onUpdate: () => { sumEl.textContent = money(o.v); } }); }
  shownTotal = total;
}

async function applyCode(text) {
  const t = String(text || '').trim().toUpperCase();
  if (!t) { codeMsg = 'Type a code first.'; return paintBag(); }
  const r = await PR.checkCode(t, now());
  if (r.reason) { codeMsg = r.reason; return paintBag(); }
  bagCode = t; codeMsg = ''; save(); await paintBag();
  if (priced?.code?.ok) toast(`Code ${t} is on`);
}

async function pay(btn) {
  btn.disabled = true; btn.firstElementChild.textContent = btn.firstElementChild.dataset.t = 'Opening the payment page';
  try {
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lines: bag, code: bagCode }) }), data = await res.json();
    if (!res.ok || !data.url) throw new Error(data.error || 'The payment page could not be opened.');
    location.href = data.url;
  } catch (e) { btn.disabled = false; btn.firstElementChild.textContent = btn.firstElementChild.dataset.t = 'Checkout'; toast(e.message.length < 90 ? e.message : 'The payment page could not be opened.'); }
}

const dlg = $('#bag');
let shownTotal = 0;
const roll = (root) => $$('.btn > span', root).forEach((sp) => { sp.dataset.t = sp.textContent; });
function openBag() {
  if (dlg.open) return;
  dlg.showModal(); lenis?.stop();
  if (MOTION) {
    gsap.fromTo('.bag-sheet', { xPercent: 100 }, { xPercent: 0, duration: .6, ease: 'expo.out' });
    gsap.from('#bagLines li, #bagFoot > *', { x: 40, opacity: 0, duration: .5, stagger: .05, delay: .12, ease: 'power3.out', clearProps: 'all' });
  }
}
function closeBag() {
  if (!dlg.open) return;
  const done = () => { dlg.close(); lenis?.start(); };
  if (MOTION) gsap.to('.bag-sheet', { xPercent: 100, duration: .35, ease: 'power3.in', onComplete: done }); else done();
}
dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeBag(); });
dlg.addEventListener('click', (e) => { if (e.target === dlg) closeBag(); });

function fly(from, p, tone) {
  if (!MOTION || !from) { bump(); return; }
  const a = from.getBoundingClientRect(), b = $('#bagBtn').getBoundingClientRect(), size = clamp(a.width, 60, 170);
  const el = document.createElement('div');
  el.className = 'flyer'; el.style.width = el.style.height = size + 'px'; el.innerHTML = pic(p, tone, 1);
  document.body.appendChild(el);
  gsap.fromTo(el, { x: a.left + a.width / 2 - size / 2, y: a.top + a.height / 2 - size / 2, scale: 1, rotation: 0 },
    { x: b.left + b.width / 2 - size / 2, y: b.top + b.height / 2 - size / 2, scale: .14, rotation: 24, duration: .85, ease: 'power3.inOut', onComplete: () => { el.remove(); bump(); } });
  gsap.to(el, { opacity: 0, duration: .2, delay: .65 });
}
const bump = () => MOTION && gsap.fromTo('#bagCount', { scale: 1.7 }, { scale: 1, duration: .6, ease: 'elastic.out(1,.45)' });

let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; clearTimeout(toastT);
  if (MOTION) { gsap.to(t, { y: 0, opacity: 1, duration: .5, ease: 'expo.out', overwrite: true }); toastT = setTimeout(() => gsap.to(t, { y: 120, opacity: 0, duration: .4, ease: 'power3.in' }), 2200); }
  else { t.style.transform = 'none'; t.style.opacity = 1; toastT = setTimeout(() => { t.style.transform = t.style.opacity = ''; }, 2200); }
}

// ---------- pieces ----------
// A product tile: picture, name, price, the colours as dots you can tap, and a button that adds it in one tap.
// A deal shows its percent on the picture and the real regular price under the deal price; stock words only from deals.js.
const card = (p) => { const out = PR.stockOf(p.id).out; return `<article class="card" data-id="${p.id}" data-tone="${p.tones[0]}">
  <a class="card-stage" href="#/p/${p.id}" aria-label="${esc(p.name)}"><div class="card-art">${pic(p, p.tones[0], 1)}</div><span class="tags" data-tag="${p.id}">${tagInner(p.id)}</span></a>
  <div class="card-info"><h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3>${pp(p.id)}
  <small>${esc(dept[p.dept].name)}${p.tones.length > 1 ? `<span class="sws">${p.tones.map((t, i) => `<button type="button" class="sw${i ? '' : ' on'}" data-sw="${t}" style="background:${TONES[t].sw}" aria-label="${esc(TONES[t].name)}" aria-pressed="${!i}"></button>`).join('')}</span>` : ''}</small>${stockLine(p.id)}</div>
  <button class="card-buy" type="button" data-add="${p.id}"${out ? ' disabled' : ''}><span>${out ? 'Sold out' : p.models ? 'Choose model' : 'Add to bag'}</span></button></article>`; };

const PORTS = {
  c: ['USB-C', '<rect x="8" y="7" width="40" height="16" rx="8"/><path d="M18 15h20"/>', [18, 12]],
  a: ['USB-A', '<rect x="8" y="4" width="40" height="22" rx="2"/><path d="M14 12h28v8H14z"/>', [22, 28]],
  l: ['Lightning', '<rect x="15" y="10" width="26" height="10" rx="5"/><path d="M20 13v4m4-4v4m4-4v4m4-4v4m4-4v4"/>', [16, 9]],
  m: ['Micro-USB', '<path d="M11 7h34v8l-6 8H17l-6-8z"/>', [16, 14]],
};
const portBtn = (side, k) => `<button class="port" type="button" data-port="${side}:${k}" aria-pressed="false"><svg viewBox="0 0 56 30" aria-hidden="true">${PORTS[k][1]}</svg>${PORTS[k][0]}</button>`;

function renderHome() {
  $('#navLinks').innerHTML = '<a href="#/deals">Deals</a>' + DEPTS.slice(0, 6).map((d) => `<a href="#/shop/${d.id}">${esc(d.short)}</a>`).join('');
  paintAnn();
  $('#heroArt').innerHTML = pic(byId['snap-bank'], 'gunmetal').replace('loading="lazy"', 'fetchpriority="high"');
  $('#sats').innerHTML = ['braided-cable', 'four-port', 'mini-speaker'].map((id) => `<div class="sat">${pic(byId[id], byId[id].tones[0], 1)}</div>`).join('');
  const words = [...DEPTS.map((d) => d.name), 'Chargers', 'Stands', 'Hubs', 'Earbuds'];
  $('#tape').innerHTML = [...words, ...words].map((w) => `<span>${esc(w)}</span>`).join('');

  $('#dayArts').innerHTML = DAY.map((s) => `<a class="day-art" href="#/p/${s.id}" tabindex="-1" aria-hidden="true">${pic(byId[s.id], byId[s.id].tones[0])}</a>`).join('');
  $('#dayList').innerHTML = DAY.map((s) => `<li><time>${s.at}</time><h3>${esc(s.where)}</h3><p>${esc(s.say)}</p><a href="#/p/${s.id}">${esc(byId[s.id].name)}, ${pp(s.id, 'plain')}</a></li>`).join('');
  $('#dayDots').innerHTML = DAY.map(() => '<i><b></b></i>').join('');
  $('#dialTicks').innerHTML = Array.from({ length: 48 }, (_, i) => `<line x1="300" y1="${i % 2 ? 36 : 30}" x2="300" y2="${i % 4 ? 42 : 52}" transform="rotate(${i * 7.5} 300 300)"/>`).join('');

  $('#portDev').innerHTML = ['c', 'l', 'm'].map((k) => portBtn('dev', k)).join('');
  $('#portSrc').innerHTML = ['c', 'a'].map((k) => portBtn('src', k)).join('');

  $('#chips').innerHTML = `<button class="chip" type="button" data-dept="all" aria-pressed="true">Everything<sup>${PRODUCTS.length}</sup></button>` +
    DEPTS.map((d) => `<button class="chip" type="button" data-dept="${d.id}" aria-pressed="false">${esc(d.name)}<sup>${inDept(d.id).length}</sup></button>`).join('');
  $('#grid').innerHTML = PRODUCTS.map(card).join('');
  $('#faq').innerHTML = HELP.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
  $('#footShop').innerHTML = `<a href="#/shop">Everything</a>` + DEPTS.map((d) => `<a href="#/shop/${d.id}">${esc(d.name)}</a>`).join('');
  $('#footLegal').textContent = `© ${new Date().getFullYear()} ${STORE.name}. Prices in ${STORE.currency}.`;
}

// ---------- cable finder ----------
const pick = { dev: '', src: '' };
function finder() {
  $$('.port').forEach((b) => { const [side, k] = b.dataset.port.split(':'); b.setAttribute('aria-pressed', String(pick[side] === k)); });
  const out = $('#findResult'), both = pick.dev && pick.src, ok = both && pick.dev === 'c';
  const tip = (el, k, left) => { const [w, h] = k ? PORTS[k][2] : [18, 28]; const at = { width: w, height: h, y: 80 - h / 2, x: left ? 84 : 436 - w }; MOTION ? gsap.to(el, { attr: at, duration: .4, ease: 'power3.out' }) : Object.entries(at).forEach(([a, v]) => el.setAttribute(a, v)); };
  tip($('#tipL'), pick.dev, true); tip($('#tipR'), pick.src, false);
  $('#linkLed').style.fill = ok ? '#6f93ff' : '';
  if (MOTION) gsap.to('#linkLive', { drawSVG: ok ? '0% 100%' : '0% 0%', duration: ok ? .9 : .3, ease: 'power2.inOut' }); else $('#linkLive').style.opacity = ok ? 1 : 0;
  if (!both) { out.innerHTML = `<p class="muted">${pick.dev || pick.src ? 'Now the other side.' : 'Pick one socket on each side.'}</p>`; return; }
  if (!ok) { out.innerHTML = `<h3>We do not stock a ${PORTS[pick.dev][0]} cable yet.</h3><p class="muted">Every cable here ends in USB-C on the device side.</p>`; }
  else {
    const ids = pick.src === 'c' ? ['braided-cable', 'short-cable'] : ['a-to-c-cable'];
    out.innerHTML = `<h3>${pick.src === 'c' ? 'USB-C to USB-C.' : 'USB-A to USB-C.'}</h3>` + ids.map((id) => `<a class="find-hit" href="#/p/${id}"><i>${pic(byId[id], byId[id].tones[0], 1)}</i><span><b>${esc(byId[id].name)}</b><em>${pp(id, 'plain')}</em></span></a>`).join('');
  }
  if (MOTION) gsap.from(out.children, { y: 18, opacity: 0, duration: .5, stagger: .08, ease: 'power3.out' });
}

const markNav = (id) => $$('#navLinks a, .deals-tool').forEach((a) => a.getAttribute('href') === (id === 'deals' ? '#/deals' : `#/shop/${id}`) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));

// ---------- grid: filter, sort, search ----------
const F = { dept: 'all', q: '', sort: 'featured' };
function applyFilter(animate) {
  const grid = $('#grid'), cards = $$('.card', grid), q = F.q.trim().toLowerCase();
  const rank = { featured: (a, b) => (a.featured || 99) - (b.featured || 99) || PRODUCTS.indexOf(a) - PRODUCTS.indexOf(b), low: (a, b) => priceOf(a.id).unit - priceOf(b.id).unit, high: (a, b) => priceOf(b.id).unit - priceOf(a.id).unit, name: (a, b) => a.name.localeCompare(b.name) }[F.sort];
  const order = [...PRODUCTS].sort(rank);
  const show = (p) => (F.dept === 'all' || p.dept === F.dept) && (!q || `${p.name} ${dept[p.dept].name}`.toLowerCase().includes(q));
  const state = animate && MOTION && window.Flip && cards.length <= 80 ? Flip.getState(cards) : null;   // a re-flow animation of hundreds of tiles would stutter
  let n = 0;
  // every product sits under its category heading; sorting and searching work inside each category
  $$('.grid-head', grid).forEach((h) => h.remove());
  DEPTS.forEach((d) => {
    const list = order.filter((p) => p.dept === d.id), vis = list.filter(show);
    if (vis.length) { const h = document.createElement('h3'); h.className = 'grid-head'; h.id = `cat-${d.id}`; h.innerHTML = `${esc(d.name)} <span>${vis.length}</span>`; grid.appendChild(h); }
    list.forEach((p) => { const el = cards.find((c) => c.dataset.id === p.id), on = vis.includes(p); el.classList.toggle('off', !on); grid.appendChild(el); n += on; });
  });
  $('#shopCount').textContent = n; $('#empty').hidden = n > 0;
  $$('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.dept === F.dept)));
  markNav(F.dept);
  const after = () => { lenis?.resize(); window.ScrollTrigger?.refresh(); };
  if (state) Flip.from(state, { duration: .7, ease: 'power3.inOut', stagger: .012, absolute: true, onComplete: after,
    onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: .86 }, { opacity: 1, scale: 1, duration: .5, ease: 'power3.out' }),
    onLeave: (els) => gsap.to(els, { opacity: 0, scale: .86, duration: .3 }) });
  else after();
}

// ---------- product page ----------
let pdpCtx = null;
function pdPriceHtml(p) {
  const x = priceOf(p.id);
  return `<p class="pd-price">${x.deal ? `<b>${money(x.unit)}</b>${reg(x.regular)}<span class="tag">${x.deal.percent}% off</span>` : money(x.unit)}</p>
    ${x.deal ? `<p class="pd-deal">${esc(x.deal.label)}, ends in ${cd(x.deal.ends)}</p>` : ''}${stockLine(p.id)}`;
}
// the bundles and mix-and-match combos this product is part of, with what they save
function saveWithHtml(p) {
  const bs = PR.bundlesWith(p.id), cs = PR.combosWith(p.id), onDeal = !!priceOf(p.id).deal;
  if (!bs.length && !cs.length) return '<div id="pdSave"></div>';
  return `<div class="pd-save" id="pdSave"><b>Save with it</b>${bs.map((b) => `<div class="save-row"><span><strong>${esc(b.name)}</strong>${b.items.map((i) => esc(byId[i].name)).join(', ')}<em>${money(b.price)} ${reg(b.regular)} <span class="tag">Save ${money(b.save)}</span></em></span>
    <button class="btn ghost" type="button" data-bundle="${b.id}"${b.soldOut ? ' disabled' : ''}><span>${b.soldOut ? 'Sold out' : 'Add bundle'}</span></button></div>`).join('')}
    ${cs.map((c) => `<a class="save-row" href="#/deals/${c.id}"><span><strong>${esc(c.name)} for ${money(c.price)}</strong>${onDeal ? 'This one is on a deal right now, so it does not count toward the group until the deal ends.' : `Put ${c.count} from this group in the bag, this one included, and the price drops by itself.`}</span><b class="linkish">See the group</b></a>`).join('')}</div>`;
}
function pdpHtml(p) {
  const d = dept[p.dept], more = inDept(p.dept).filter((x) => x.id !== p.id).slice(0, 4), out = PR.stockOf(p.id).out;
  const others = more.length ? more : PRODUCTS.filter((x) => x.featured && x.id !== p.id).slice(0, 4);
  const notes = [STORE.shippingNote, STORE.returnsNote].filter(Boolean).map((n) => `<span>${esc(n)}</span>`).join('');
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Shop</a><span>/</span><a href="#/shop/${d.id}">${esc(d.name)}</a><span>/</span><span>${esc(p.name)}</span></nav>
  <div class="pd">
    <div class="pd-stage" id="pdStage"><div class="pd-art" id="pdArt">${pic(p, p.tones[0])}</div></div>
    <div class="pd-info">
      <a class="pd-dept" href="#/shop/${d.id}">${esc(d.name)}</a>
      <h1 id="pdName">${esc(p.name)}</h1>
      <div id="pdPrice" class="pd-pricebox">${pdPriceHtml(p)}</div>
      <p class="pd-line">${esc(p.line)}</p>
      <div class="pd-opt"><span>Colour: <b id="toneName">${esc(TONES[p.tones[0]].name)}</b></span>${p.tones.length > 1 ? `<div class="tones">${p.tones.map((t, i) => `<button class="tone" type="button" data-tone="${t}" aria-pressed="${!i}" aria-label="${esc(TONES[t].name)}"><i style="background:${TONES[t].sw}"></i></button>`).join('')}</div>` : ''}</div>
      ${p.models ? `<label class="pd-opt field"><span>Phone model</span><select id="pdModel"><option value="">Choose your model</option>${p.models.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>` : ''}
      <div class="pd-buy"><div class="qty"><button type="button" data-step="-1" aria-label="One fewer">&minus;</button><output id="pdQty">1</output><button type="button" data-step="1" aria-label="One more">+</button></div>
        <button class="btn solid wide magnet" type="button" id="pdAdd"${out ? ' disabled' : ''}><span>${out ? 'Sold out' : 'Add to bag'}</span></button></div>
      ${STORE.checkout === 'links' && p.pay ? `<a class="btn ghost wide" href="${esc(p.pay)}" target="_blank" rel="noopener"><span>Buy now</span></a>` : ''}
      ${saveWithHtml(p)}
      ${notes ? `<p class="pd-notes">${notes}</p>` : ''}
      <ul class="pd-good">${p.good.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
      <div class="pd-check"><b>Before you buy</b><p>${esc(p.check)}</p></div>
      ${p.specs ? `<dl class="pd-specs">${p.specs.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>` : ''}
    </div>
  </div>
  <section class="more"><div class="more-head"><h2>${more.length ? 'More in ' + esc(d.name) : 'Goes well with it'}</h2><a class="linkish" href="#/shop/${more.length ? d.id : ''}">See all</a></div><div class="grid">${others.map(card).join('')}</div></section>`;
}

function showPdp(p) {
  const el = $('#pdp'); let tone = p.tones[0], qty = 1;
  $('#home').hidden = true; document.body.classList.add('sub'); el.hidden = false; el.innerHTML = pdpHtml(p);
  document.title = `${p.name} | ${STORE.name}`; markNav(p.dept);
  el.onclick = (e) => {
    const t = e.target.closest('[data-tone]'), s = e.target.closest('[data-step]');
    if (t && t.dataset.tone !== tone) {
      tone = t.dataset.tone; $$('.tone', el).forEach((b) => b.setAttribute('aria-pressed', String(b === t))); $('#toneName').textContent = TONES[tone].name;
      const box = $('#pdArt'), swap = () => { box.innerHTML = pic(p, tone); };
      if (MOTION) gsap.timeline().to(box, { scale: .86, opacity: 0, rotation: -6, duration: .22, ease: 'power2.in' }).add(swap).to(box, { scale: 1, opacity: 1, rotation: 0, duration: .6, ease: 'expo.out' }); else swap();
    }
    if (s) { qty = clamp(qty + Number(s.dataset.step), 1, Math.max(1, maxQty(p.id))); $('#pdQty').textContent = qty; }
    if (e.target.closest('#pdAdd')) {
      const model = $('#pdModel');
      if (model && !model.value) { toast('Pick your phone model first'); model.focus(); return; }
      addToBag(p.id, tone, model ? model.value : '', qty, $('#pdArt'));
    }
  };
  const bar = $('#buybar');
  bar.innerHTML = `<span><b>${esc(p.name)}</b><em>${pp(p.id, 'plain')}</em></span><button class="btn solid" type="button"${PR.stockOf(p.id).out ? ' disabled' : ''}><span>${PR.stockOf(p.id).out ? 'Sold out' : 'Add to bag'}</span></button>`;
  bar.hidden = false; bar.onclick = (e) => { if (e.target.closest('button')) $('#pdAdd').click(); };
  const seen = new IntersectionObserver(([e]) => bar.classList.toggle('show', !e.isIntersecting && e.boundingClientRect.top < 0));
  seen.observe($('#pdAdd')); pdpOff = () => { seen.disconnect(); bar.classList.remove('show'); bar.hidden = true; bar.onclick = null; };
  roll(el); roll(bar);
  if (!MOTION) return;
  pdpCtx = gsap.context(() => {
    const split = SplitText.create('#pdName', { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.timeline({ delay: .25 })
      .from('#pdArt', { scale: .55, rotation: -16, opacity: 0, duration: 1.2, ease: 'expo.out' }, 0)
      .from(split.lines, { yPercent: 110, duration: .9, stagger: .08, ease: 'expo.out' }, .1)
      .from('.pd-info > *:not(h1)', { y: 26, opacity: 0, duration: .7, stagger: .05, ease: 'power3.out', clearProps: 'transform,opacity' }, .2);
    gsap.to('#pdArt .art-obj, #pdArt .ph', { y: -10, duration: 2.8, ease: 'sine.inOut', yoyo: true, repeat: -1 });
    gsap.from('.more .card', { y: 50, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: '.more', start: 'top 85%' } });
    if (MOUSE) {
      const stage = $('#pdStage'), rx = gsap.quickTo('#pdArt', 'x', { duration: .8, ease: 'power3' }), ry = gsap.quickTo('#pdArt', 'y', { duration: .8, ease: 'power3' }), rr = gsap.quickTo('#pdArt', 'rotation', { duration: .8, ease: 'power3' });
      let zoomed = false; stage.dataset.cur = 'Zoom';
      stage.addEventListener('pointermove', (e) => { const r = stage.getBoundingClientRect(), nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5; stage.style.setProperty('--mx', `${(nx + .5) * 100}%`); stage.style.setProperty('--my', `${(ny + .5) * 100}%`); if (zoomed) { rx(-nx * r.width * .75); ry(-ny * r.height * .75); rr(0); } else { rx(nx * 26); ry(ny * 20); rr(nx * 5); } });
      stage.addEventListener('pointerleave', () => { if (!zoomed) { rx(0); ry(0); rr(0); } });
      stage.addEventListener('click', () => { zoomed = !zoomed; stage.dataset.cur = zoomed ? 'Close' : 'Zoom'; $('#curText').textContent = stage.dataset.cur; gsap.to('#pdArt', { scale: zoomed ? 2 : 1, duration: .7, ease: 'power3.out' }); if (!zoomed) { rx(0); ry(0); } });
    }
    magnets(el);
  }, el);
}

// ---------- routing ----------
let lenis = null, view = '', homeY = 0, busy = false;
const parse = () => { const [kind = '', arg = ''] = location.hash.replace(/^#\/?/, '').split('/'); let a = arg; try { a = decodeURIComponent(arg); } catch { /* keep raw */ } return { kind, arg: a }; };
function jump(to, immediate) {
  const y = typeof to === 'number' ? to : Math.max(0, to.getBoundingClientRect().top + scrollY - 4);
  if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate, duration: 1.3, force: true }); } else scrollTo({ top: y, behavior: immediate || !MOTION ? 'auto' : 'smooth' });
}
function wipe(fn, skip) {
  if (!MOTION || skip) { fn(); return Promise.resolve(); }
  return new Promise((done) => {
    busy = true; lenis?.stop();
    gsap.timeline({ onComplete: () => { busy = false; lenis?.start(); done(); } })
      .set('.curtain', { transformOrigin: '50% 100%' }).set('.curtain i', { scaleY: 0, transformOrigin: '50% 100%' })
      .to('.curtain', { scaleY: 1, duration: .5, ease: 'power4.inOut' })
      .to('.curtain i', { scaleY: 1, duration: .45, ease: 'power4.inOut' }, .12)
      .add(() => { fn(); lenis?.start(); })
      .set('.curtain', { transformOrigin: '50% 0%' })
      .to('.curtain', { scaleY: 0, duration: .6, ease: 'power4.inOut' }, '+=.05');
  });
}
function showInfo(id) {
  const [title, lines] = INFO[id], el = $('#pdp');
  $('#home').hidden = true; document.body.classList.add('sub'); el.hidden = false; document.title = `${title} | ${STORE.name}`; markNav('');
  el.innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><span>${esc(title)}</span></nav>
    <article class="info"><h1 id="pdName">${esc(title)}</h1><div class="info-body">${lines().map((l) => `<p>${esc(l)}</p>`).join('')}</div>
    <nav class="info-more" aria-label="More pages">${Object.entries(INFO).filter(([k]) => k !== id).map(([k, v]) => `<a class="chip" href="#/info/${k}">${esc(v[0])}</a>`).join('')}</nav></article>`;
  if (!MOTION) return;
  pdpCtx = gsap.context(() => {
    const split = SplitText.create('#pdName', { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.timeline({ delay: .2 }).from(split.lines, { yPercent: 110, duration: .9, ease: 'expo.out' }).from('.info-body p, .info-more a', { y: 22, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' }, .15);
  }, el);
}
// ---------- deals page: every price and end time comes from pricing.js + deals.js ----------
function bundleHtml(id) {
  const b = PR.bundleInfo(id);
  return `<article class="bundle" id="deal-${b.id}"><div class="bundle-pics">${b.items.map((i) => `<a href="#/p/${i}" aria-label="${esc(byId[i].name)}">${pic(byId[i], byId[i].tones[0], 1)}</a>`).join('')}</div>
    <h3>${esc(b.name)}</h3>${b.note ? `<p class="muted">${esc(b.note)}</p>` : ''}
    <ul class="bundle-items">${b.items.map((i) => `<li><a href="#/p/${i}">${esc(byId[i].name)}</a><span>${money(PR.regularPrice(i))}</span></li>`).join('')}</ul>
    <p class="bundle-price"><b>${money(b.price)}</b>${reg(b.regular)}<span class="tag">Save ${money(b.save)}</span></p>
    <button class="btn solid wide" type="button" data-bundle="${b.id}"${b.soldOut ? ' disabled' : ''}><span>${b.soldOut ? 'Sold out' : 'Add bundle'}</span></button></article>`;
}
function comboHtml(c) {
  const regs = c.pool.map((i) => PR.regularPrice(i)).sort((a, b) => a - b), cheap = regs.slice(0, c.count).reduce((n, x) => n + x, 0);
  return `<article class="combo" id="deal-${c.id}"><div class="combo-head"><h3>${esc(c.name)} for ${money(c.price)}</h3>
    <p class="muted">Put any ${c.count} of these in your bag and those ${c.count} cost ${money(c.price)} together; the price drops by itself. With more, the most expensive are grouped first. Items on a deal today are not counted.${c.price >= cheap ? ` If the ${c.count} you pick cost less than that at their regular price, you pay the regular price.` : ''}</p></div>
    <div class="combo-pool">${c.pool.map((i) => { const p = byId[i], out = PR.stockOf(i).out; return `<div class="mini"><a href="#/p/${i}"><i>${pic(p, p.tones[0], 1)}</i><span>${esc(p.name)}<em>${pp(i)}</em></span></a><button class="mini-add" type="button" data-add="${i}"${out ? ' disabled' : ''}>${out ? 'Sold out' : p.models ? 'Choose' : 'Add'}</button></div>`; }).join('')}</div></article>`;
}
function dealsHtml() {
  const t = now(), d = PR.todaysDeal(t), w = PR.weeksDeals(t), sales = PR.activeSales(t), codes = PR.publicCodes(t);
  const dp = d && byId[d.id], dx = d && priceOf(d.id), out = d && PR.stockOf(d.id).out;
  const sec = (id, title, sub, body) => `<section class="dsec" id="deal-${id}"><div class="dsec-head"><h2>${title}</h2>${sub ? `<p>${sub}</p>` : ''}</div>${body}</section>`;
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><span>Deals</span></nav>
  <header class="deals-head"><h1 id="pdName">Deals</h1><p>Each deal ends at the time shown, and then the price goes back to regular. A struck-through price is the product's regular price.</p></header>
  ${d ? `<section class="today" aria-labelledby="todayH"><a class="today-stage" href="#/p/${dp.id}" aria-label="${esc(dp.name)}">${pic(dp, dp.tones[0])}<span class="tags"><span class="tag">${d.percent}% off</span></span></a>
    <div class="today-info"><p class="kicker">Today's deal</p><h2 id="todayH"><a href="#/p/${dp.id}">${esc(dp.name)}</a></h2><p class="muted">${esc(dp.line)}</p>
      <p class="pd-price"><b>${money(dx.unit)}</b>${reg(dx.regular)}</p>
      <p class="today-cd">Ends in ${cd(d.ends)}</p>${stockLine(dp.id)}
      <div class="today-buy"><button class="btn solid magnet" type="button" data-add="${dp.id}"${out ? ' disabled' : ''}><span>${out ? 'Sold out' : dp.models ? 'Choose model' : 'Add to bag'}</span></button><a class="btn ghost" href="#/p/${dp.id}"><span>See details</span></a></div></div></section>` : ''}
  ${w && w.ids.length ? sec('week', "This week's deals", `${w.percent}% off until the end of Sunday. Ends in ${cd(w.ends)}`, `<div class="grid">${w.ids.map((id) => card(byId[id])).join('')}</div>`) : ''}
  ${sales.map((s) => sec(`sale-${esc(s.id)}`, esc(s.label), `${s.percent}% off. Ends in ${cd(s.ends)}`, `<div class="grid">${s.ids.map((id) => card(byId[id])).join('')}</div>`)).join('')}
  ${(DEALS.bundles || []).length ? sec('bundles', 'Bundles', 'Things that go together, for less than buying them one by one at their regular price.', `<div class="bundles">${DEALS.bundles.map((b) => bundleHtml(b.id)).join('')}</div>`) : ''}
  ${(DEALS.combos || []).length ? sec('combos', 'Mix and match', 'Pick from a group, and the group price is applied in the bag by itself.', DEALS.combos.map(comboHtml).join('')) : ''}
  ${codes.map((c) => sec(`code-${esc(c.public)}`, 'Code', '', `<div class="code-card"><b>${esc(c.public)}</b><p>${esc(c.label)}. Type it in the bag. It works on items at their regular price, not on deals, bundles or combos, and one code per order.</p></div>`)).join('')}`;
}
function showDeals(arg) {
  const el = $('#pdp');
  $('#home').hidden = true; document.body.classList.add('sub'); el.hidden = false; document.title = `Deals | ${STORE.name}`; markNav('deals');
  el.innerHTML = dealsHtml(); roll(el); watch(el);
  if (MOTION) pdpCtx = gsap.context(() => {
    const split = SplitText.create('#pdName', { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.timeline({ delay: .2 }).from(split.lines, { yPercent: 110, duration: .9, ease: 'expo.out' })
      .from('.deals-head p, .today-stage, .today-info > *', { y: 26, opacity: 0, duration: .7, stagger: .06, ease: 'power3.out', clearProps: 'transform,opacity' }, .15);
    ScrollTrigger.batch('.dsec .card, .bundle, .combo', { start: 'top 94%', once: true, onEnter: (els) => gsap.from(els, { y: 40, opacity: 0, duration: .7, stagger: .06, ease: 'power3.out', clearProps: 'transform,opacity' }) });
    magnets(el);
  }, el);
  dealsJump(arg, true);
}
const dealsJump = (arg, first) => { const to = arg && document.getElementById(`deal-${arg}`); if (to) setTimeout(() => jump(to, false), first ? 350 : 0); };

let page = { kind: '', arg: '' };
let pdpOff = null;
function leavePdp() { pdpOff?.(); pdpOff = null; pdpCtx?.revert(); pdpCtx = null; const el = $('#pdp'); el.onclick = null; el.innerHTML = ''; el.hidden = true; $('#home').hidden = false; document.body.classList.remove('sub'); document.title = `${STORE.name}: ${STORE.line.toLowerCase()}`; markNav(F.dept); }

async function route(first) {
  if (busy) return;
  const { kind, arg } = parse();
  if (dlg.open) closeBag();
  if (kind === 'deals' && view === 'pdp' && page.kind === 'deals') { page = { kind, arg }; dealsJump(arg); return; }   // already there: just scroll
  if ((kind === 'p' && byId[arg]) || (kind === 'info' && INFO[arg]) || kind === 'deals') {
    if (view === 'home') homeY = scrollY;
    page = { kind, arg };
    await wipe(() => { if (view === 'pdp') { pdpOff?.(); pdpOff = null; pdpCtx?.revert(); pdpCtx = null; } if (kind === 'p') showPdp(byId[arg]); else if (kind === 'info') showInfo(arg); view = 'pdp'; jump(0, true); if (kind === 'deals') showDeals(arg); window.ScrollTrigger?.refresh(); watch(); }, first);
    return;
  }
  page = { kind, arg };
  if (kind === 'thanks') { bag = []; bagCode = ''; save(); paintBag(); history.replaceState(null, '', '#/'); setTimeout(() => toast('Thank you. Your order is in.'), 600); }
  const back = view === 'pdp';
  const settle = () => {
    if (back) { leavePdp(); window.ScrollTrigger?.refresh(); }
    view = 'home';
    if (kind === 'shop' || kind === 'search') {
      const want = kind === 'shop' && dept[arg] ? arg : 'all';
      if (want !== F.dept || kind === 'search') { F.dept = want; applyFilter(!back && !first); }
      jump($('#shop'), back || first);
      if (kind === 'search') setTimeout(() => $('#q').focus({ preventScroll: true }), back ? 700 : 900);
    } else if (kind === 'find' || kind === 'help') jump($('#' + kind), back || first);
    else if (back) { jump(homeY, true); requestAnimationFrame(() => { window.ScrollTrigger?.refresh(); jump(homeY, true); }); }
    else if (!first) jump(0);
  };
  if (back) await wipe(settle); else settle();
}

// ---------- motion ----------
function magnets(root) {
  if (!MOUSE) return;
  $$('.magnet', root).forEach((b) => {
    const x = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' });
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * .28); y((e.clientY - r.top - r.height / 2) * .4); });
    b.addEventListener('pointerleave', () => { gsap.to(b, { x: 0, y: 0, duration: .9, ease: 'elastic.out(1,.4)' }); });
  });
}

function motion() {
  gsap.registerPlugin(ScrollTrigger, SplitText, Flip, DrawSVGPlugin);
  if (window.Lenis) {
    lenis = new Lenis({ autoRaf: false });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const home = $('#home');

  // first paint: the headline rises, the rings draw, the battery lands
  const title = SplitText.create('#heroTitle', { type: 'lines,chars', mask: 'lines', linesClass: 'ln' });
  const intro = gsap.timeline({ paused: true })
    .from('.ring ellipse', { drawSVG: '50% 50%', duration: 1.9, ease: 'power3.inOut', stagger: .08 }, 0)
    .from('#heroArt', { scale: .4, rotation: -26, opacity: 0, duration: 1.5, ease: 'expo.out' }, .25)
    .from('.hero-glow', { scale: .3, opacity: 0, duration: 1.6, ease: 'power2.out' }, .2)
    .from(title.chars, { yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: .028 }, .3)
    .from('.hero-sub, .cta > *, .quick', { y: 26, opacity: 0, duration: .8, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' }, .85)
    .from('.sat', { opacity: 0, duration: 1 }, 1)
    .from('#nav', { yPercent: -100, duration: .9, ease: 'expo.out' }, .5);
  gsap.to('#heroArt .art-obj, #heroArt .ph', { y: -12, rotation: 1.2, duration: 3.2, ease: 'sine.inOut', yoyo: true, repeat: -1 });

  // three small products orbit the battery on the middle ring, in front of it and behind it
  const sats = $$('.sat'), stage = $('#heroStage'), tilt = -18 * Math.PI / 180, cosT = Math.cos(tilt), sinT = Math.sin(tilt);
  let angle = 0, speed = .32, heroOn = true;
  ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { heroOn = s.isActive; } });
  gsap.ticker.add((t, dt) => {
    if (!heroOn || home.hidden) return;
    speed += (.32 - speed) * .04; angle += speed * dt / 1000;
    const w = stage.offsetWidth, rx = w * .465, ry = w * .1426;
    sats.forEach((el, i) => {
      const a = angle + i * (Math.PI * 2 / sats.length), ex = Math.cos(a) * rx, ey = Math.sin(a) * ry, depth = (Math.sin(a) + 1) / 2;
      el.style.transform = `translate(${ex * cosT - ey * sinT}px, ${ex * sinT + ey * cosT}px) scale(${.6 + depth * .45})`;
      el.style.zIndex = Math.sin(a) > 0 ? 4 : 1; el.style.opacity = el.style.opacity === '0' ? '0' : String(.55 + depth * .45);
    });
  });
  gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => { speed = clamp(.32 + Math.abs(s.getVelocity()) / 600, .32, 5); } } })
    .to('#heroStage', { yPercent: 16, scale: .86, ease: 'none' }, 0)
    .to('.hero-copy', { yPercent: -18, opacity: .15, ease: 'none' }, 0)
    .to('#heroFoot', { opacity: 0, ease: 'none', duration: .4 }, 0);
  if (MOUSE) {
    const gx = gsap.quickTo('.ring-back, .ring-front, .hero-glow', 'x', { duration: 1.1, ease: 'power3' }), gy = gsap.quickTo('.ring-back, .ring-front, .hero-glow', 'y', { duration: 1.1, ease: 'power3' });
    const ax = gsap.quickTo('#heroArt', 'x', { duration: .9, ease: 'power3' }), ay = gsap.quickTo('#heroArt', 'y', { duration: .9, ease: 'power3' });
    gsap.set('#heroArt', { transformPerspective: 900 });
    const tx = gsap.quickTo('#heroArt', 'rotationY', { duration: .9, ease: 'power3' }), ty = gsap.quickTo('#heroArt', 'rotationX', { duration: .9, ease: 'power3' });
    $('#hero').addEventListener('pointermove', (e) => { const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5; gx(nx * -18); gy(ny * -12); ax(nx * 34); ay(ny * 24); tx(nx * 22); ty(ny * -16);
      letters.forEach((c) => { const dx = c.cx - e.clientX, d = Math.hypot(dx, c.cy - (e.clientY + scrollY)), f = d < 240 ? 1 - d / 240 : 0; c.x(Math.sign(dx) * f * 20); c.r(Math.sign(dx) * f * 5); }); });
    const letters = title.chars.map((el) => ({ el, x: gsap.quickTo(el, 'x', { duration: .5, ease: 'power3' }), r: gsap.quickTo(el, 'rotation', { duration: .5, ease: 'power3' }), cx: 0, cy: 0 }));
    const measure = () => letters.forEach((c) => { const box = c.el.getBoundingClientRect(); c.cx = box.left + box.width / 2 - (Number(gsap.getProperty(c.el, 'x')) || 0); c.cy = box.top + box.height / 2 + scrollY; });
    intro.eventCallback('onComplete', measure); addEventListener('resize', measure);
    $('#hero').addEventListener('pointerleave', () => letters.forEach((c) => { c.x(0); c.r(0); }));
  }

  // tape: runs on its own, runs harder (and backwards) with the scroll
  const tape = gsap.to('#tape', { xPercent: -50, duration: 36, ease: 'none', repeat: -1 });
  ScrollTrigger.create({ trigger: '.tape', start: 'top bottom', end: 'bottom top', onUpdate: (s) => { const v = clamp(s.getVelocity() / 260, -7, 7); gsap.to(tape, { timeScale: Math.abs(v) < 1 ? (v < 0 ? -1 : 1) : v, duration: .3, overwrite: true }); } });

  // big headings rise out of their own line
  $$('.rise').forEach((h) => { const s = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'ln' }); gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .08, scrollTrigger: { trigger: h, start: 'top 88%' } }); });
  $$('.head p').forEach((el) => gsap.from(el, { y: 20, opacity: 0, duration: .8, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%' } }));

  // a day in orbit: pinned, scrubbed through five scenes; the clock and the dial follow
  home.classList.add('is-cinema');
  const mins = DAY.map((s) => { const [h, m] = s.at.split(':').map(Number); return h * 60 + m; }), lis = $$('#dayList li'), arts = $$('.day-art'), dots = $$('#dayDots b'), n = DAY.length, clock = $('#dayClock');
  const day = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '#day', pin: '.day-pin', start: 'top top', end: () => '+=' + innerHeight * (n - .4), scrub: .5, invalidateOnRefresh: true,
    onUpdate: (s) => {
      const t = Math.min(s.progress * n, n - .0001), i = Math.floor(t), f = clamp((t - i - .7) / .3, 0, 1), m = Math.round(mins[i] + ((mins[i + 1] ?? mins[i]) - mins[i]) * f);
      clock.textContent = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      gsap.set('#dialHand', { rotation: m / 1440 * 360, svgOrigin: '300 300' });
    } } });
  lis.forEach((li, i) => {
    if (i) {
      day.fromTo(li, { autoAlpha: 0, yPercent: 22 }, { autoAlpha: 1, yPercent: 0, duration: .32, ease: 'power2.out' }, i)
        .fromTo(arts[i], { autoAlpha: 0, yPercent: 34, rotation: 12, scale: .72 }, { autoAlpha: 1, yPercent: 0, rotation: 0, scale: 1, duration: .42, ease: 'power3.out' }, i - .04);
    }
    if (i < n - 1) {
      day.to(li, { autoAlpha: 0, yPercent: -22, duration: .26, ease: 'power2.in' }, i + .72)
        .to(arts[i], { autoAlpha: 0, yPercent: -34, rotation: -12, scale: .72, duration: .3, ease: 'power3.in' }, i + .68);
    }
    day.fromTo(dots[i], { scaleX: 0 }, { scaleX: 1, duration: 1 }, i);
  });
  day.to('.dial', { rotation: 30, duration: n, transformOrigin: '50% 50%' }, 0);
  gsap.set('#dialHand', { rotation: mins[0] / 1440 * 360, svgOrigin: '300 300' });

  // cable finder, shop grid, help
  gsap.set('#linkLive', { drawSVG: '0% 0%' });
  gsap.from('.find-body', { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.find-body', start: 'top 85%' } });
  gsap.from('.port', { y: 24, opacity: 0, duration: .6, stagger: .06, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: '.find-pick', start: 'top 80%' } });
  ScrollTrigger.batch('#grid .card', { start: 'top 94%', once: true, onEnter: (els) => gsap.from(els, { y: 50, opacity: 0, duration: .8, stagger: .06, ease: 'power3.out', clearProps: 'transform,opacity' }) });
  gsap.from('.faq details', { y: 24, opacity: 0, duration: .7, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: '.faq', start: 'top 85%' } });

  // the cable in the footer draws itself in and plugs into the socket at the very end of the page
  const foot = $('#foot');
  gsap.fromTo('#cord', { drawSVG: '0% 0%' }, { drawSVG: '0% 100%', ease: 'none', scrollTrigger: { trigger: foot, start: 'top 92%', end: 'bottom bottom', scrub: .4, onUpdate: (s) => foot.classList.toggle('live', s.progress > .985) } });
  gsap.from(SplitText.create('#footWord', { type: 'chars' }).chars, { yPercent: 70, opacity: 0, stagger: .07, ease: 'none', scrollTrigger: { trigger: foot, start: 'top 85%', end: 'bottom bottom', scrub: .6 } });

  // nav: the charge meter is how far down you are; the bar steps aside while you scroll down
  const fill = gsap.quickSetter('#chargeFill', 'scaleX'), num = $('#chargeNum'), nav = $('#nav');
  let hidden = false;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => {
    fill(s.progress); num.textContent = s.progress > .005 ? Math.round(s.progress * 100) + '%' : '';
    const hide = s.direction > 0 && s.scroll() > 240 && !dlg.open;
    if (hide !== hidden) { hidden = hide; document.documentElement.classList.toggle('nav-off', hide); gsap.to(nav, { yPercent: hide ? -110 : 0, duration: .5, ease: 'power3.out', overwrite: true }); }
  } });

  if (MOUSE) document.addEventListener('pointermove', (e) => { const s = e.target.closest?.('.card-stage'); if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty('--mx', `${(e.clientX - r.left) / r.width * 100}%`); s.style.setProperty('--my', `${(e.clientY - r.top) / r.height * 100}%`); }, { passive: true });
  magnets(document);

  intro.play();

  // stars drift behind everything, a little slower than the page
  const cv = $('#stars'), cx = cv.getContext('2d'); let sw = 0, sh = 0, sd = 1, starList = [], frame = 0, shoot = null, nextShoot = 4, lastW = innerWidth;
  const ptr = { x: -9999, y: -9999, on: 0, nx: 0, ny: 0 };
  const sizeStars = () => { sd = Math.min(devicePixelRatio || 1, 1.5); sw = cv.width = Math.round(innerWidth * sd); sh = cv.height = Math.round(innerHeight * sd); starList = Array.from({ length: Math.round(innerWidth * innerHeight / 7000) }, () => ({ x: Math.random() * sw, y: Math.random() * sh, z: .2 + Math.random() * .8, p: Math.random() * 6.28 })); };
  sizeStars(); addEventListener('resize', () => { if (innerWidth !== lastW) { lastW = innerWidth; sizeStars(); } });
  gsap.ticker.add((t) => {
    if (document.hidden || (++frame % 2 && !ptr.on)) return;
    const y = scrollY, px = ptr.x * sd, py = ptr.y * sd, reach = 170 * sd; cx.clearRect(0, 0, sw, sh);
    ptr.on = Math.max(0, ptr.on - .012);
    for (const st of starList) {
      const xx = ((st.x - ptr.nx * st.z * 26 * sd) % sw + sw) % sw, yy = ((st.y - y * st.z * .22 - ptr.ny * st.z * 18 * sd) % sh + sh) % sh, r = st.z * 1.5 * sd;
      cx.globalAlpha = (.2 + .7 * st.z) * (.62 + .38 * Math.sin(t * 1.2 + st.p)); cx.fillStyle = st.z > .86 ? '#9db4ff' : '#f3f2ee'; cx.fillRect(xx, yy, r, r);
      if (ptr.on) { const dx = xx - px, dy = yy - py, dd = dx * dx + dy * dy; if (dd < reach * reach) { cx.globalAlpha = (1 - Math.sqrt(dd) / reach) * .55 * ptr.on; cx.strokeStyle = '#9db4ff'; cx.lineWidth = sd * .7; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(xx, yy); cx.stroke(); } }
    }
    if (!shoot && t > nextShoot) shoot = { x: Math.random() * sw * .8, y: Math.random() * sh * .4, v: (9 + Math.random() * 6) * sd, life: 1 };
    if (shoot) {
      const len = 130 * sd * shoot.life, g = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - len, shoot.y - len * .45);
      g.addColorStop(0, 'rgba(243,242,238,.9)'); g.addColorStop(1, 'rgba(243,242,238,0)');
      cx.globalAlpha = shoot.life; cx.strokeStyle = g; cx.lineWidth = sd * 1.3; cx.beginPath(); cx.moveTo(shoot.x, shoot.y); cx.lineTo(shoot.x - len, shoot.y - len * .45); cx.stroke();
      shoot.x += shoot.v; shoot.y += shoot.v * .45; shoot.life -= .022; if (shoot.life <= 0) { shoot = null; nextShoot = t + 5 + Math.random() * 7; }
    }
  });

  // pointer or finger: the stars lean away, the nearest ones join up to it, a soft light follows underneath, and a
  // press sends out a ring. Buttons fill from the point where they were entered.
  const spot = $('#spot'), spx = gsap.quickTo(spot, 'x', { duration: .6, ease: 'power3' }), spy = gsap.quickTo(spot, 'y', { duration: .6, ease: 'power3' }); let spotOff;
  const track = (x, y, touch) => { ptr.x = x; ptr.y = y; ptr.on = 1; ptr.nx = x / innerWidth - .5; ptr.ny = y / innerHeight - .5; spx(x); spy(y); spot.classList.add('on'); clearTimeout(spotOff); if (touch) spotOff = setTimeout(() => spot.classList.remove('on'), 1400); };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') track(e.clientX, e.clientY); }, { passive: true });
  addEventListener('touchstart', (e) => track(e.touches[0].clientX, e.touches[0].clientY, 1), { passive: true });
  addEventListener('touchmove', (e) => track(e.touches[0].clientX, e.touches[0].clientY, 1), { passive: true });
  addEventListener('pointerdown', (e) => {
    const btn = e.target.closest?.('.btn'); if (btn) { const r = btn.getBoundingClientRect(); btn.style.setProperty('--bx', `${e.clientX - r.left}px`); btn.style.setProperty('--by', `${e.clientY - r.top}px`); }
    if (dlg.open) return;
    const ring = document.createElement('div'); ring.className = 'rip'; document.body.appendChild(ring);
    gsap.fromTo(ring, { x: e.clientX, y: e.clientY, scale: .1, opacity: .9 }, { scale: 1, opacity: 0, duration: .7, ease: 'power2.out', onComplete: () => ring.remove() });
  }, { passive: true });
  document.addEventListener('pointerover', (e) => { const btn = e.target.closest?.('.btn'); if (!btn || btn.contains(e.relatedTarget)) return; const r = btn.getBoundingClientRect(); btn.style.setProperty('--bx', `${e.clientX - r.left}px`); btn.style.setProperty('--by', `${e.clientY - r.top}px`); }, { passive: true });

  // pointer: a dot that follows, opens up over links, and names what a click does on a product
  if (MOUSE) {
    const cur = $('#cur'), label = $('#curText'), mx = gsap.quickTo(cur, 'x', { duration: .22, ease: 'power3' }), my = gsap.quickTo(cur, 'y', { duration: .22, ease: 'power3' });
    addEventListener('pointermove', (e) => { cur.classList.toggle('on', !dlg.open); mx(e.clientX); my(e.clientY); }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const view = e.target.closest?.('.card-stage, .stack-stage, .shelf, .day-art, .find-hit, .quick, .pd-stage'), link = !view && e.target.closest?.('a, button, summary, select, input, label');
      cur.classList.toggle('is-view', !!view); cur.classList.toggle('is-link', !!link); if (view) label.textContent = view.dataset.cur || 'View';
    }, { passive: true });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    document.addEventListener('pointermove', (e) => { const st = e.target.closest?.('.card-stage'); if (!st) return; const r = st.getBoundingClientRect(); st.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 16}deg`); st.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - .5) * -14}deg`); }, { passive: true });
  }
}

// ---------- start ----------
renderHome(); applyFilter(false); paintBag(); finder();
roll(document);
if (MOTION) motion(); else $('#foot').classList.add('live');

document.addEventListener('click', (e) => {
  const t = e.target;
  const a = t.closest('a[href^="#/"]');
  if (a) { if (t.closest('[data-close-bag]')) closeBag(); if (a.getAttribute('href') === (location.hash || '#/')) { e.preventDefault(); route(); } return; }
  const add = t.closest('[data-add]');
  const dot = t.closest('[data-sw]');
  if (dot) { const host = dot.closest('.card'), p = byId[host.dataset.id]; host.dataset.tone = dot.dataset.sw; $$('.sw', host).forEach((b) => { b.classList.toggle('on', b === dot); b.setAttribute('aria-pressed', String(b === dot)); }); $('.card-art', host).innerHTML = pic(p, dot.dataset.sw, 1); return; }
  if (add) {
    const p = byId[add.dataset.add], host = add.closest('.card');
    if (p.models) { location.hash = `#/p/${p.id}`; return; }
    addToBag(p.id, host?.dataset.tone || p.tones[0], '', 1, host ? $('.card-art', host) : add);
    if (host) { const label = add.firstElementChild; add.classList.add('ok'); label.textContent = 'Added'; setTimeout(() => { add.classList.remove('ok'); label.textContent = 'Add to bag'; }, 1300); }
    return;
  }
  const bun = t.closest('[data-bundle]');
  if (bun) return addBundle(bun.dataset.bundle, bun.closest('.bundle')?.querySelector('.bundle-pics') || bun);
  if (t.closest('[data-code-rm]')) { bagCode = ''; codeMsg = ''; save(); return paintBag(); }
  if (t.closest('#bagBtn, [data-open-bag]')) return openBag();
  if (t.closest('#bagClose')) return closeBag();
  if (t.closest('#pay')) return pay(t.closest('#pay'));
  const q = t.closest('[data-q]'), rm = t.closest('[data-rm]');
  if (q) { const l = bag[q.dataset.q]; l.qty = clamp(l.qty + Number(q.dataset.d), 1, l.id ? Math.max(1, maxQty(l.id)) : 10); save(); return paintBag(); }
  if (rm) { bag.splice(rm.dataset.rm, 1); save(); return paintBag(); }
  const port = t.closest('[data-port]');
  if (port) { const [side, k] = port.dataset.port.split(':'); pick[side] = pick[side] === k ? '' : k; return finder(); }
  const chip = t.closest('.chip');
  if (chip) { F.dept = chip.dataset.dept; history.replaceState(null, '', F.dept === 'all' ? '#/shop' : `#/shop/${F.dept}`); return applyFilter(true); }
  if (t.closest('#clear')) { F.dept = 'all'; F.q = ''; $('#q').value = ''; applyFilter(true); }
});
document.addEventListener('submit', (e) => { if (e.target.id !== 'codeForm') return; e.preventDefault(); applyCode(e.target.elements.code.value); });
$('#q').addEventListener('input', (e) => { F.q = e.target.value; applyFilter(true); });
$('#sort').addEventListener('change', (e) => { F.sort = e.target.value; applyFilter(true); });
history.scrollRestoration = 'manual';
addEventListener('hashchange', () => route());
route(true);

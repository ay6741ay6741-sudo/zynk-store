// Perigee store: renders the catalogue from products.js, keeps the bag, routes between the home page and a product
// page, and adds the motion (GSAP + Lenis). With reduced motion on, or if GSAP is missing, the page still works plain.
import { STORE, DEPTS, TONES, PRODUCTS, DAY, HELP, INFO } from './products.js';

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

// ---------- bag ----------
const KEY = 'perigee.bag';
let bag = [];
try {
  bag = (JSON.parse(localStorage.getItem(KEY)) || [])
    .filter((l) => l && byId[l.id] && byId[l.id].tones.includes(l.tone))
    .map((l) => ({ id: l.id, tone: l.tone, model: (byId[l.id].models || []).includes(l.model) ? l.model : '', qty: clamp(Math.round(Number(l.qty)) || 1, 1, 10) }));
} catch { bag = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(bag)); } catch { /* private mode: the bag lives for this visit only */ } };
const bagCount = () => bag.reduce((n, l) => n + l.qty, 0);
const bagTotal = () => bag.reduce((n, l) => n + l.qty * byId[l.id].price, 0);

function addToBag(id, tone, model, qty, from) {
  const line = bag.find((l) => l.id === id && l.tone === tone && l.model === model);
  if (line) line.qty = clamp(line.qty + qty, 1, 10); else bag.push({ id, tone, model, qty: clamp(qty, 1, 10) });
  save(); paintBag(); fly(from, byId[id], tone); toast(`${byId[id].name} is in your bag`);
}

function checkoutHtml() {
  if (!bag.length) return '';
  const sum = `<p class="bag-sum"><span>Subtotal</span><b>${money(bagTotal())}</b></p>`;
  if (STORE.checkout === 'email' && STORE.email) {
    const body = bag.map((l) => `${l.qty} x ${byId[l.id].name} (${TONES[l.tone].name}${l.model ? ', ' + l.model : ''}) ${money(byId[l.id].price * l.qty)}`).join('\n') + `\n\nSubtotal: ${money(bagTotal())}\n\nDeliver to:\n`;
    return `${sum}<a class="btn solid wide" href="mailto:${encodeURIComponent(STORE.email)}?subject=${encodeURIComponent('Order from ' + STORE.name)}&body=${encodeURIComponent(body)}"><span>Send order by email</span></a><p class="bag-note">This opens your mail app with the order written out. We reply with payment and delivery details. Nothing is charged here.</p>`;
  }
  if (STORE.checkout === 'stripe') return `${sum}<button class="btn solid wide" type="button" id="pay"><span>Checkout</span></button><p class="bag-note">You pay on Stripe's secure page. Card details never touch this site.</p>`;
  if (STORE.checkout === 'links') return `${sum}<p class="bag-note">Each item is paid for on our payment provider's page. Use Pay next to an item above.</p>`;
  return `${sum}<button class="btn solid wide" type="button" disabled><span>Ordering opens soon</span></button><p class="bag-note">Your bag is saved on this device. Nothing is charged.</p>`;
}

function paintBag() {
  const n = bagCount();
  $('#bagCount').textContent = n;
  $('#bagBtn').setAttribute('aria-label', `Bag, ${n} ${n === 1 ? 'item' : 'items'}`);
  $('#bagLines').innerHTML = bag.length ? bag.map((l, i) => {
    const p = byId[l.id];
    const pay = STORE.checkout === 'links' && p.pay ? `<a class="rm" href="${esc(p.pay)}" target="_blank" rel="noopener">Pay</a>` : '';
    return `<li><i>${pic(p, l.tone, 1)}</i><h3><a href="#/p/${p.id}">${esc(p.name)}</a><small>${esc(TONES[l.tone].name)}${l.model ? ', ' + esc(l.model) : ''}</small></h3><b>${money(p.price * l.qty)}</b>
      <div class="qty"><button type="button" data-q="${i}" data-d="-1" aria-label="One fewer ${esc(p.name)}">&minus;</button><output>${l.qty}</output><button type="button" data-q="${i}" data-d="1" aria-label="One more ${esc(p.name)}">+</button></div>
      <span>${pay} <button type="button" class="rm" data-rm="${i}">Remove</button></span></li>`;
  }).join('') : '<li class="bag-empty"><p>Your bag is empty.</p><a class="btn ghost" href="#/shop" data-close-bag><span>See everything</span></a></li>';
  $('#bagFoot').innerHTML = checkoutHtml();
  $('#bagFoot').hidden = !bag.length; roll($('#bag'));
  const sumEl = $('.bag-sum b'), now = bagTotal();
  if (MOTION && sumEl && dlg.open && shownTotal !== now) { const o = { v: shownTotal }; gsap.to(o, { v: now, duration: .5, ease: 'power2.out', onUpdate: () => { sumEl.textContent = money(o.v); } }); }
  shownTotal = now;
}

async function pay(btn) {
  btn.disabled = true; btn.firstElementChild.textContent = btn.firstElementChild.dataset.t = 'Opening the payment page';
  try {
    const res = await fetch('/api/checkout', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lines: bag }) }), data = await res.json();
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
const card = (p) => `<article class="card" data-id="${p.id}">
  <div class="card-top"><a class="card-stage" href="#/p/${p.id}" aria-label="${esc(p.name)}, ${money(p.price)}"><div class="card-art">${pic(p, p.tones[0], 1)}</div></a>
  <button class="card-add" type="button" data-add="${p.id}" aria-label="Add ${esc(p.name)} to bag">+</button></div>
  <div class="card-info"><h3><a href="#/p/${p.id}">${esc(p.name)}</a></h3><b>${money(p.price)}</b>
  <small>${esc(dept[p.dept].name)} ${p.tones.length > 1 ? `<span class="sws" aria-label="${p.tones.length} colours">${p.tones.map(sw).join('')}</span>` : ''}</small></div></article>`;

const PORTS = {
  c: ['USB-C', '<rect x="8" y="7" width="40" height="16" rx="8"/><path d="M18 15h20"/>', [18, 12]],
  a: ['USB-A', '<rect x="8" y="4" width="40" height="22" rx="2"/><path d="M14 12h28v8H14z"/>', [22, 28]],
  l: ['Lightning', '<rect x="15" y="10" width="26" height="10" rx="5"/><path d="M20 13v4m4-4v4m4-4v4m4-4v4m4-4v4"/>', [16, 9]],
  m: ['Micro-USB', '<path d="M11 7h34v8l-6 8H17l-6-8z"/>', [16, 14]],
};
const portBtn = (side, k) => `<button class="port" type="button" data-port="${side}:${k}" aria-pressed="false"><svg viewBox="0 0 56 30" aria-hidden="true">${PORTS[k][1]}</svg>${PORTS[k][0]}</button>`;

function renderHome() {
  $('#navLinks').innerHTML = DEPTS.map((d) => `<a href="#/shop/${d.id}">${esc(d.short)}</a>`).join('');
  $('#heroArt').innerHTML = pic(byId['snap-bank'], 'gunmetal').replace('loading="lazy"', 'fetchpriority="high"');
  $('#sats').innerHTML = ['braided-cable', 'four-port', 'mini-speaker'].map((id) => `<div class="sat">${pic(byId[id], byId[id].tones[0], 1)}</div>`).join('');
  $('#heroFoot').innerHTML = PRODUCTS.filter((p) => p.featured).sort((a, b) => a.featured - b.featured).slice(0, 3)
    .map((p) => `<a class="quick" href="#/p/${p.id}"><i>${pic(p, p.tones[0], 1)}</i><span>${esc(p.name)}</span><em>${money(p.price)}</em></a>`).join('');
  const words = [...DEPTS.map((d) => d.name), 'Chargers', 'Stands', 'Hubs', 'Earbuds'];
  $('#tape').innerHTML = [...words, ...words].map((w) => `<span>${esc(w)}</span>`).join('');

  $('#dayArts').innerHTML = DAY.map((s) => `<a class="day-art" href="#/p/${s.id}" tabindex="-1" aria-hidden="true">${pic(byId[s.id], byId[s.id].tones[0])}</a>`).join('');
  $('#dayList').innerHTML = DAY.map((s) => `<li><time>${s.at}</time><h3>${esc(s.where)}</h3><p>${esc(s.say)}</p><a href="#/p/${s.id}">${esc(byId[s.id].name)}, ${money(byId[s.id].price)}</a></li>`).join('');
  $('#dayDots').innerHTML = DAY.map(() => '<i><b></b></i>').join('');
  $('#dialTicks').innerHTML = Array.from({ length: 48 }, (_, i) => `<line x1="300" y1="${i % 2 ? 36 : 30}" x2="300" y2="${i % 4 ? 42 : 52}" transform="rotate(${i * 7.5} 300 300)"/>`).join('');

  $('#stackList').innerHTML = PRODUCTS.filter((p) => p.featured).sort((a, b) => a.featured - b.featured).slice(0, 4).map((p, i) => `<article class="stack-card" style="--i:${i}">
    <a class="stack-stage" href="#/p/${p.id}" aria-label="${esc(p.name)}"><div class="stack-art">${pic(p, p.tones[0])}</div></a>
    <div class="stack-info"><b>${esc(dept[p.dept].name)}</b><h3>${esc(p.name)}</h3><p>${esc(p.line)}</p>
    <div class="stack-buy"><span>${money(p.price)}</span><button class="btn solid" type="button" data-add="${p.id}"><span>Add to bag</span></button><a class="btn ghost" href="#/p/${p.id}"><span>Details</span></a></div></div></article>`).join('');

  $('#reel').innerHTML = DEPTS.map((d) => `<a class="shelf" href="#/shop/${d.id}"><div class="shelf-art">${pic(PRODUCTS.find((p) => p.art === d.art) || { art: d.art }, d.tone)}</div><b>${inDept(d.id).length} ${inDept(d.id).length === 1 ? 'product' : 'products'}</b><div><h3>${esc(d.name)}</h3><p>${esc(d.blurb)}</p></div></a>`).join('');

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
    out.innerHTML = `<h3>${pick.src === 'c' ? 'USB-C to USB-C.' : 'USB-A to USB-C.'}</h3>` + ids.map((id) => `<a class="find-hit" href="#/p/${id}"><i>${pic(byId[id], byId[id].tones[0], 1)}</i><span><b>${esc(byId[id].name)}</b><em>${money(byId[id].price)}</em></span></a>`).join('');
  }
  if (MOTION) gsap.from(out.children, { y: 18, opacity: 0, duration: .5, stagger: .08, ease: 'power3.out' });
}

const markNav = (id) => $$('#navLinks a').forEach((a) => a.getAttribute('href') === `#/shop/${id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));

// ---------- grid: filter, sort, search ----------
const F = { dept: 'all', q: '', sort: 'featured' };
function applyFilter(animate) {
  const grid = $('#grid'), cards = $$('.card', grid), q = F.q.trim().toLowerCase();
  const rank = { featured: (a, b) => (a.featured || 99) - (b.featured || 99) || PRODUCTS.indexOf(a) - PRODUCTS.indexOf(b), low: (a, b) => a.price - b.price, high: (a, b) => b.price - a.price, name: (a, b) => a.name.localeCompare(b.name) }[F.sort];
  const order = [...PRODUCTS].sort(rank);
  const show = (p) => (F.dept === 'all' || p.dept === F.dept) && (!q || `${p.name} ${dept[p.dept].name}`.toLowerCase().includes(q));
  const state = animate && MOTION && window.Flip ? Flip.getState(cards) : null;
  let n = 0;
  order.forEach((p) => { const el = cards.find((c) => c.dataset.id === p.id), on = show(p); el.classList.toggle('off', !on); grid.appendChild(el); n += on; });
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
function pdpHtml(p) {
  const d = dept[p.dept], more = inDept(p.dept).filter((x) => x.id !== p.id).slice(0, 4);
  const others = more.length ? more : PRODUCTS.filter((x) => x.featured && x.id !== p.id).slice(0, 4);
  const notes = [STORE.shippingNote, STORE.returnsNote].filter(Boolean).map((n) => `<span>${esc(n)}</span>`).join('');
  return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/shop">Shop</a><span>/</span><a href="#/shop/${d.id}">${esc(d.name)}</a><span>/</span><span>${esc(p.name)}</span></nav>
  <div class="pd">
    <div class="pd-stage" id="pdStage"><div class="pd-art" id="pdArt">${pic(p, p.tones[0])}</div></div>
    <div class="pd-info">
      <a class="pd-dept" href="#/shop/${d.id}">${esc(d.name)}</a>
      <h1 id="pdName">${esc(p.name)}</h1>
      <p class="pd-price">${money(p.price)}</p>
      <p class="pd-line">${esc(p.line)}</p>
      <div class="pd-opt"><span>Colour: <b id="toneName">${esc(TONES[p.tones[0]].name)}</b></span>${p.tones.length > 1 ? `<div class="tones">${p.tones.map((t, i) => `<button class="tone" type="button" data-tone="${t}" aria-pressed="${!i}" aria-label="${esc(TONES[t].name)}"><i style="background:${TONES[t].sw}"></i></button>`).join('')}</div>` : ''}</div>
      ${p.models ? `<label class="pd-opt field"><span>Phone model</span><select id="pdModel"><option value="">Choose your model</option>${p.models.map((m) => `<option>${esc(m)}</option>`).join('')}</select></label>` : ''}
      <div class="pd-buy"><div class="qty"><button type="button" data-step="-1" aria-label="One fewer">&minus;</button><output id="pdQty">1</output><button type="button" data-step="1" aria-label="One more">+</button></div>
        <button class="btn solid wide magnet" type="button" id="pdAdd"><span>Add to bag</span></button></div>
      ${STORE.checkout === 'links' && p.pay ? `<a class="btn ghost wide" href="${esc(p.pay)}" target="_blank" rel="noopener"><span>Buy now</span></a>` : ''}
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
  $('#home').hidden = true; el.hidden = false; el.innerHTML = pdpHtml(p);
  document.title = `${p.name} | ${STORE.name}`; markNav(p.dept);
  el.onclick = (e) => {
    const t = e.target.closest('[data-tone]'), s = e.target.closest('[data-step]');
    if (t && t.dataset.tone !== tone) {
      tone = t.dataset.tone; $$('.tone', el).forEach((b) => b.setAttribute('aria-pressed', String(b === t))); $('#toneName').textContent = TONES[tone].name;
      const box = $('#pdArt'), swap = () => { box.innerHTML = pic(p, tone); };
      if (MOTION) gsap.timeline().to(box, { scale: .86, opacity: 0, rotation: -6, duration: .22, ease: 'power2.in' }).add(swap).to(box, { scale: 1, opacity: 1, rotation: 0, duration: .6, ease: 'expo.out' }); else swap();
    }
    if (s) { qty = clamp(qty + Number(s.dataset.step), 1, 10); $('#pdQty').textContent = qty; }
    if (e.target.closest('#pdAdd')) {
      const model = $('#pdModel');
      if (model && !model.value) { toast('Pick your phone model first'); model.focus(); return; }
      addToBag(p.id, tone, model ? model.value : '', qty, $('#pdArt'));
    }
  };
  const bar = $('#buybar');
  bar.innerHTML = `<span><b>${esc(p.name)}</b><em>${money(p.price)}</em></span><button class="btn solid" type="button"><span>Add to bag</span></button>`;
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
  $('#home').hidden = true; el.hidden = false; document.title = `${title} | ${STORE.name}`; markNav('');
  el.innerHTML = `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/">Home</a><span>/</span><span>${esc(title)}</span></nav>
    <article class="info"><h1 id="pdName">${esc(title)}</h1><div class="info-body">${lines().map((l) => `<p>${esc(l)}</p>`).join('')}</div>
    <nav class="info-more" aria-label="More pages">${Object.entries(INFO).filter(([k]) => k !== id).map(([k, v]) => `<a class="chip" href="#/info/${k}">${esc(v[0])}</a>`).join('')}</nav></article>`;
  if (!MOTION) return;
  pdpCtx = gsap.context(() => {
    const split = SplitText.create('#pdName', { type: 'lines', mask: 'lines', linesClass: 'ln' });
    gsap.timeline({ delay: .2 }).from(split.lines, { yPercent: 110, duration: .9, ease: 'expo.out' }).from('.info-body p, .info-more a', { y: 22, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', clearProps: 'transform,opacity' }, .15);
  }, el);
}
let pdpOff = null;
function leavePdp() { pdpOff?.(); pdpOff = null; pdpCtx?.revert(); pdpCtx = null; const el = $('#pdp'); el.onclick = null; el.innerHTML = ''; el.hidden = true; $('#home').hidden = false; document.title = `${STORE.name}: ${STORE.line.toLowerCase()}`; markNav(F.dept); }

async function route(first) {
  if (busy) return;
  const { kind, arg } = parse();
  if (dlg.open) closeBag();
  if ((kind === 'p' && byId[arg]) || (kind === 'info' && INFO[arg])) {
    if (view === 'home') homeY = scrollY;
    await wipe(() => { if (view === 'pdp') { pdpOff?.(); pdpOff = null; pdpCtx?.revert(); pdpCtx = null; } kind === 'p' ? showPdp(byId[arg]) : showInfo(arg); view = 'pdp'; jump(0, true); window.ScrollTrigger?.refresh(); }, first);
    return;
  }
  if (kind === 'thanks') { bag = []; save(); paintBag(); history.replaceState(null, '', '#/'); setTimeout(() => toast('Thank you. Your order is in.'), 600); }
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

  // shelves: the row is pinned and slides sideways as you scroll down (phones too)
  gsap.matchMedia().add('(min-width: 1px)', () => {
    home.classList.add('reel-on');
    const reel = $('#reel'), far = () => -(reel.scrollWidth - innerWidth);
    const slide = gsap.to(reel, { x: far, ease: 'none', scrollTrigger: { trigger: '#depts', pin: '.depts-pin', start: 'top top', end: () => '+=' + Math.abs(far()), scrub: .6, invalidateOnRefresh: true } });
    $$('.shelf-art').forEach((a) => gsap.fromTo(a, { xPercent: 16 }, { xPercent: -16, ease: 'none', scrollTrigger: { trigger: a.parentElement, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true } }));
    return () => { home.classList.remove('reel-on'); gsap.set(reel, { clearProps: 'all' }); };
  });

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
    if (hide !== hidden) { hidden = hide; gsap.to(nav, { yPercent: hide ? -110 : 0, duration: .5, ease: 'power3.out', overwrite: true }); }
  } });

  if (MOUSE) document.addEventListener('pointermove', (e) => { const s = e.target.closest?.('.card-stage'); if (!s) return; const r = s.getBoundingClientRect(); s.style.setProperty('--mx', `${(e.clientX - r.left) / r.width * 100}%`); s.style.setProperty('--my', `${(e.clientY - r.top) / r.height * 100}%`); }, { passive: true });
  magnets(document);

  // loader: the planet draws, the count runs to 100, the sheet lifts, then the hero plays
  const count = { v: 0 }, loadNum = $('#loadNum');
  gsap.timeline({ onComplete: () => $('#loader').remove() })
    .from('#loader ellipse', { drawSVG: '0%', duration: 1.1, ease: 'power2.inOut' }, 0)
    .from('#loader circle', { scale: 0, transformOrigin: '50% 50%', duration: .8, ease: 'back.out(2)' }, 0)
    .to(count, { v: 100, duration: 1.2, ease: 'power2.inOut', onUpdate: () => { loadNum.textContent = Math.round(count.v); } }, 0)
    .to('#loader svg, #loadNum', { yPercent: -40, opacity: 0, duration: .45, ease: 'power2.in' }, 1.25)
    .to('#loader', { yPercent: -100, duration: .8, ease: 'power4.inOut' }, 1.4)
    .add(() => intro.play(), 1.65);

  // the statement lights up word by word as it is read
  gsap.fromTo(SplitText.create('#sayText', { type: 'words' }).words, { opacity: .13 }, { opacity: 1, stagger: .12, ease: 'none', scrollTrigger: { trigger: '#say', start: 'top 78%', end: 'bottom 62%', scrub: .4 } });

  // start here: each card sticks, and sinks back a little as the next one slides over it
  const stack = $$('.stack-card');
  stack.forEach((c, i) => {
    gsap.from(c.querySelector('.stack-art'), { scale: 1.25, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 30%', scrub: .5 } });
    if (stack[i + 1]) gsap.to(c, { scale: .93, '--dim': .6, ease: 'none', scrollTrigger: { trigger: stack[i + 1], start: 'top 90%', end: 'top 20%', scrub: true } });
  });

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
if (MOTION) motion(); else { $('#foot').classList.add('live'); $('#loader').remove(); }

document.addEventListener('click', (e) => {
  const t = e.target;
  const a = t.closest('a[href^="#/"]');
  if (a) { if (t.closest('[data-close-bag]')) closeBag(); if (a.getAttribute('href') === (location.hash || '#/')) { e.preventDefault(); route(); } return; }
  const add = t.closest('[data-add]');
  if (add) { const p = byId[add.dataset.add]; if (p.models) location.hash = `#/p/${p.id}`; else addToBag(p.id, p.tones[0], '', 1, add.closest('.card, .stack-card').querySelector('.card-art, .stack-art')); return; }
  if (t.closest('#bagBtn, [data-open-bag]')) return openBag();
  if (t.closest('#bagClose')) return closeBag();
  if (t.closest('#pay')) return pay(t.closest('#pay'));
  const q = t.closest('[data-q]'), rm = t.closest('[data-rm]');
  if (q) { const l = bag[q.dataset.q]; l.qty = clamp(l.qty + Number(q.dataset.d), 1, 10); save(); return paintBag(); }
  if (rm) { bag.splice(rm.dataset.rm, 1); save(); return paintBag(); }
  const port = t.closest('[data-port]');
  if (port) { const [side, k] = port.dataset.port.split(':'); pick[side] = pick[side] === k ? '' : k; return finder(); }
  const chip = t.closest('.chip');
  if (chip) { F.dept = chip.dataset.dept; history.replaceState(null, '', F.dept === 'all' ? '#/shop' : `#/shop/${F.dept}`); return applyFilter(true); }
  if (t.closest('#clear')) { F.dept = 'all'; F.q = ''; $('#q').value = ''; applyFilter(true); }
});
$('#q').addEventListener('input', (e) => { F.q = e.target.value; applyFilter(true); });
$('#sort').addEventListener('change', (e) => { F.sort = e.target.value; applyFilter(true); });
history.scrollRestoration = 'manual';
addEventListener('hashchange', () => route());
route(true);

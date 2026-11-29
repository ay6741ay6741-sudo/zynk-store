// Cloudflare Pages Function: POST /api/checkout  { lines: [{ id, tone, model, qty } | { bundle, qty }], code }  ->  { url }
// Opens a Stripe Checkout page for the bag. The bag is re-priced here with pricing.js and deals.js (deals, bundles,
// combos, the code, shipping), never with prices from the browser.
// Needs the secret STRIPE_SECRET_KEY set in the Pages project (Settings, Variables and Secrets). Optional:
//   SHIP_TO        comma list of country codes Stripe may ship to (default "US")
//   SHIPPING_RATE  a Stripe shipping rate id (shr_...). deals.js decides WHETHER shipping is charged (free over
//                  `freeOver`); when it is charged, SHIPPING_RATE wins over the flat amount in deals.js. Keep the two equal,
//                  or the bag shows one shipping price and Stripe charges another.
import { PRODUCTS, STORE } from '../../products.js';
import { DEALS } from '../../deals.js';
import { priceBag } from '../../pricing.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// the bag as sent, checked line by line; null when anything in it is wrong
export function readLines(input) {
  if (!Array.isArray(input) || !input.length || input.length > 30) return null;
  const out = [];
  for (const l of input) {
    if (!l || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 10) return null;
    if (l.bundle != null) {
      if (!(DEALS.bundles || []).some((b) => b.id === l.bundle)) return null;
      out.push({ bundle: l.bundle, qty: l.qty });
      continue;
    }
    const p = PRODUCTS.find((x) => x.id === l.id);
    if (!p || !p.tones.includes(l.tone)) return null;
    if (p.models ? !p.models.includes(l.model) : l.model) return null;
    out.push({ id: p.id, tone: l.tone, model: l.model || '', qty: l.qty });
  }
  return out;
}

export async function onRequestPost({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return json({ error: 'Not allowed.' }, 403);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Checkout is not connected yet.' }, 503);
  let lines = null, code = '';
  try { const body = await request.json(); lines = readLines(body.lines); code = typeof body.code === 'string' ? body.code.slice(0, 40) : ''; } catch { /* not JSON */ }
  if (!lines) return json({ error: 'That bag could not be read. Reload the page and try again.' }, 400);

  const bag = await priceBag(lines, { code });
  if (bag.blocked.length) return json({ error: `${bag.blocked[0].name || 'Something in the bag'} is sold out. Remove it from the bag and try again.` }, 409);
  const charges = bag.charges.filter((c) => c.cents > 0);
  if (!charges.length) return json({ error: 'That bag could not be read. Reload the page and try again.' }, 400);

  const cur = STORE.currency.toLowerCase(), form = new URLSearchParams({ mode: 'payment', success_url: `${origin}/#/thanks`, cancel_url: `${origin}/#/shop` });
  charges.forEach((c, i) => {
    form.set(`line_items[${i}][quantity]`, c.qty);
    form.set(`line_items[${i}][price_data][currency]`, cur);
    form.set(`line_items[${i}][price_data][unit_amount]`, c.cents);
    form.set(`line_items[${i}][price_data][product_data][name]`, c.name);
  });
  String(env.SHIP_TO || 'US').split(',').map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c))
    .forEach((c, i) => form.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  if (bag.shipping > 0) {
    if (env.SHIPPING_RATE) form.set('shipping_options[0][shipping_rate]', env.SHIPPING_RATE);
    else {
      form.set('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
      form.set('shipping_options[0][shipping_rate_data][display_name]', 'Shipping');
      form.set('shipping_options[0][shipping_rate_data][fixed_amount][amount]', Math.round(bag.shipping * 100));
      form.set('shipping_options[0][shipping_rate_data][fixed_amount][currency]', cur);
    }
  }

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' }, body: form });
  if (!res.ok) { console.log('Stripe refused the session:', res.status); return json({ error: 'The payment page could not be opened. Try again in a minute.' }, 502); }
  return json({ url: (await res.json()).url });
}

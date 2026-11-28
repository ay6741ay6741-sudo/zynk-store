// Cloudflare Pages Function: POST /api/checkout  { lines: [{ id, tone, model, qty }] }  ->  { url }
// Opens a Stripe Checkout page for the bag. Prices are read from products.js on the server, never from the browser.
// Needs the secret STRIPE_SECRET_KEY set in the Pages project (Settings, Variables and Secrets). Optional:
//   SHIP_TO        comma list of country codes Stripe may ship to (default "US")
//   SHIPPING_RATE  a Stripe shipping rate id (shr_...) to charge for delivery
import { PRODUCTS, STORE, TONES } from '../../products.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export function readLines(input) {
  if (!Array.isArray(input) || !input.length || input.length > 30) return null;
  const out = [];
  for (const l of input) {
    const p = l && PRODUCTS.find((x) => x.id === l.id);
    if (!p || !p.tones.includes(l.tone) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 10) return null;
    if (p.models ? !p.models.includes(l.model) : l.model) return null;
    out.push({ name: `${p.name} (${TONES[l.tone].name}${l.model ? ', ' + l.model : ''})`, cents: Math.round(p.price * 100), qty: l.qty });
  }
  return out;
}

export async function onRequestPost({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.headers.get('origin') !== origin) return json({ error: 'Not allowed.' }, 403);
  if (!env.STRIPE_SECRET_KEY) return json({ error: 'Checkout is not connected yet.' }, 503);
  let lines = null;
  try { lines = readLines((await request.json()).lines); } catch { /* not JSON */ }
  if (!lines) return json({ error: 'That bag could not be read. Reload the page and try again.' }, 400);

  const form = new URLSearchParams({ mode: 'payment', success_url: `${origin}/#/thanks`, cancel_url: `${origin}/#/shop` });
  lines.forEach((l, i) => {
    form.set(`line_items[${i}][quantity]`, l.qty);
    form.set(`line_items[${i}][price_data][currency]`, STORE.currency.toLowerCase());
    form.set(`line_items[${i}][price_data][unit_amount]`, l.cents);
    form.set(`line_items[${i}][price_data][product_data][name]`, l.name);
  });
  String(env.SHIP_TO || 'US').split(',').map((c) => c.trim().toUpperCase()).filter((c) => /^[A-Z]{2}$/.test(c))
    .forEach((c, i) => form.set(`shipping_address_collection[allowed_countries][${i}]`, c));
  if (env.SHIPPING_RATE) form.set('shipping_options[0][shipping_rate]', env.SHIPPING_RATE);

  const res = await fetch('https://api.stripe.com/v1/checkout/sessions', { method: 'POST', headers: { authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'content-type': 'application/x-www-form-urlencoded' }, body: form });
  if (!res.ok) { console.log('Stripe refused the session:', res.status); return json({ error: 'The payment page could not be opened. Try again in a minute.' }, 502); }
  return json({ url: (await res.json()).url });
}

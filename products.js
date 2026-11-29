import { MORE_DEPTS, MORE } from './products-more.js';
import { SHOTS } from './shots.js';
// The whole catalogue and the store settings live in this one file. Change words, prices and colours here.
// Nothing in here is a measured spec: capacities, wattages and cable lengths are left out until the supplier's
// sheet is in hand. Add them per product as  specs: [['Capacity', '10,000 mAh'], ...]  and the product page shows them.
// A real photo replaces a drawing the same way:  img: 'img/pocket-bank.webp'  (square, transparent or dark background).

export const STORE = {
  name: 'Zynk',
  line: 'Power, kept close.',
  currency: 'USD',
  // Checkout. 'closed' = the bag works and saves, the button says ordering is not open yet.
  // 'email'  = the button opens the shopper's mail app with the order written out, addressed to `email`.
  // 'links'  = each product with a `pay` link gets a Buy now button that opens the payment provider's own page.
  // 'stripe' = the Checkout button sends the bag to /api/checkout (functions/api/checkout.js), which opens Stripe Checkout.
  checkout: 'closed',
  email: '',
  shippingNote: '',   // for example 'Ships in 3 to 5 business days'. Shown next to the buy button when filled in.
  returnsNote: '',    // for example '30-day returns'. Shown next to the buy button when filled in.
};

// The small pages linked in the footer. Each line is one paragraph. They say only what is true today; the lines that
// depend on the settings above change by themselves when those are filled in.
export const INFO = {
  shipping: ['Shipping', () => [
    STORE.shippingNote || 'Ordering is not open yet. Delivery times and delivery costs will be listed here when it opens.',
    'Every product page says what to check before you buy, so the right thing arrives the first time.',
  ]],
  returns: ['Returns', () => [
    STORE.returnsNote || 'Ordering is not open yet. The return window and how to send something back will be listed here when it opens.',
  ]],
  contact: ['Contact', () => [
    STORE.email ? `Write to ${STORE.email}. Include your order number if you have one.` : 'Ordering is not open yet, so there is no order desk to write to. Questions about choosing a product are answered under Buying help on the home page.',
  ]],
  privacy: ['Privacy', () => [
    'Your bag is kept on your own device, in this browser, so it is still there when you come back. Empty the bag and it is gone.',
    'This site sets no advertising cookies and loads nothing from other companies: no trackers, no analytics, no fonts or scripts from elsewhere.',
    STORE.checkout === 'stripe' ? 'When you pay, you do it on Stripe\'s page. Your card details go to Stripe and never to this site. Stripe passes on your name, email and delivery address so the order can be sent.' : 'No payment is taken on this site at the moment, and it asks for no personal details.',
  ]],
  terms: ['Terms', () => [
    `Prices are shown in ${STORE.currency}.`,
    'The pictures are studio illustrations of the type of product, not photographs of the delivered item. The product page text says what to check against your own device before you buy.',
    STORE.checkout === 'closed' ? 'Ordering is not open yet. The terms of sale will be listed here when it opens.' : 'The full terms of sale are sent with your order confirmation.',
  ]],
};

export const DEPTS = [
  { id: 'power', name: 'Power banks', short: 'Power', blurb: 'A second battery for the day that runs long.', art: 'bank', tone: 'black' },
  { id: 'charging', name: 'Charging', short: 'Charging', blurb: 'Wall, car, desk and wireless.', art: 'travelcharger', tone: 'white' },
  { id: 'cables', name: 'Cables', short: 'Cables', blurb: 'The right ends, the right length.', art: 'cable', tone: 'black' },
  { id: 'audio', name: 'Audio', short: 'Audio', blurb: 'Small speakers and earbuds.', art: 'minispeaker', tone: 'gunmetal' },
  { id: 'desk', name: 'Desk & travel', short: 'Desk', blurb: 'Stands, hubs and mounts.', art: 'phonestand', tone: 'white' },
  { id: 'cases', name: 'Phone cases', short: 'Cases', blurb: 'Clear protection, nothing hidden.', art: 'clearcase', tone: 'clear' },
];

// Tones the drawings are painted with. `sw` is the swatch shown on the colour picker.
export const TONES = {
  black: { name: 'Black', sw: '#1d1f23', a: '#2b2e34', b: '#0e0f11', c: '#7b818d', d: '#050506' },
  white: { name: 'White', sw: '#e7e7e3', a: '#e7e7e3', b: '#b4b4ae', c: '#ffffff', d: '#6f716f' },
  gunmetal: { name: 'Gunmetal', sw: '#5b6068', a: '#5b6068', b: '#2b2e33', c: '#979da6', d: '#131417' },
  silver: { name: 'Silver', sw: '#c3c6cb', a: '#c3c6cb', b: '#878b92', c: '#f4f5f7', d: '#4b4e54' },
  blue: { name: 'Blue', sw: '#6f8fe8', a: '#6f8fe8', b: '#3a55b0', c: '#b9caff', d: '#1b2a66' },
  blush: { name: 'Blush', sw: '#e6aabd', a: '#e6aabd', b: '#b77189', c: '#ffdbe6', d: '#6d3247' },
  sage: { name: 'Sage', sw: '#9db3a2', a: '#9db3a2', b: '#64796a', c: '#d3e2d6', d: '#2f3b33' },
  dusk: { name: 'Blue to blush', sw: 'linear-gradient(135deg,#6f8fe8,#e6aabd)', a: '#9a97e0', b: '#b77189', c: '#b9caff', d: '#2a2a5e' },
  clear: { name: 'Clear', sw: 'linear-gradient(135deg,rgba(255,255,255,.55),rgba(255,255,255,.12))', a: '#dfe3ea', b: '#9aa0aa', c: '#ffffff', d: '#30333a' },
};

// Every product has a studio picture in img/ (<id>.webp at 1024 px and <id>-s.webp at 512 px), generated in Google Flow
// on 2026-11-28 from img/PROMPTS.md. The first colour uses <id>.webp; every further colour needs its own pair,
// <id>-<colour>.webp and <id>-<colour>-s.webp (made by recolouring the first picture, so the shape stays the same).
// Without `img` a product falls back to its drawing.
const p = (id, dept, name, price, art, tones, line, good, check, extra = {}) => ({ id, dept, name, price, art, tones, img: `img/${id}.webp`, line, good, check, ...extra });

export const PRODUCTS = [
  p('pocket-bank', 'power', 'Pocket power bank', 24.99, 'bank', ['black'],
    'A slim second battery that rides in a pocket without printing through it.',
    ['Flat enough to hold behind a phone while it charges', 'USB-C and USB-A outputs', 'Charge lights show what is left'],
    'Check the USB-C output and the capacity against your device.', { featured: 1 }),
  p('snap-bank', 'power', 'Magnetic snap-on bank', 29.99, 'magbank', ['gunmetal'],
    'Snaps to the back of a magnetic phone and charges with no cable in the way.',
    ['Holds on by magnet, comes off with one hand', 'Also charges by cable', 'One light, no screen to scratch'],
    'Needs a phone or case with a magnetic ring. Check yours before ordering.', { featured: 4 }),
  p('travel-bank', 'power', 'Travel power bank', 37.99, 'travelbank', ['black', 'white'],
    'The big one. For flights, long weekends and anyone who shares their battery.',
    ['A screen that shows the charge left', 'Two outputs so two devices charge together', 'Built for bags, not pockets'],
    'Airlines limit battery size in carry-on bags. Check the capacity against your airline before you fly.'),
  p('tether-bank', 'power', 'Built-in cable bank', 24.99, 'cablebank', ['black'],
    'The cable is part of it, so the cable cannot be the thing you forgot.',
    ['USB-C cable folds into the side', 'One less thing in the bag', 'A spare port for a second device'],
    'The built-in cable is USB-C. Check that your device charges by USB-C.'),
  p('tube-bank', 'power', 'Mini tube bank', 17.99, 'tubebank', ['dusk'],
    'Lipstick-sized emergency power for the smallest bag you own.',
    ['Fits a coin pocket', 'Loop for a key ring', 'Enough to get you home'],
    'This is a top-up battery, not an all-day one. Check the capacity if you need a full charge.'),
  p('mirror-bank', 'power', 'Mirror compact bank', 22.99, 'mirrorbank', ['blush'],
    'A compact mirror that also charges your phone. Two jobs, one pocket.',
    ['Opens like a compact', 'Mirror inside the lid', 'Charges by USB-C'],
    'Check the capacity against how much charge you need.'),

  p('wall-charger', 'charging', 'USB-C wall charger', 14.99, 'wallcharger', ['black'],
    'The small cube that replaces the one your phone did not come with.',
    ['One USB-C port', 'Small enough to leave in every room', 'Plain, quiet, done'],
    'Check the wattage against your device. Phones and laptops need very different chargers.', { featured: 2 }),
  p('four-port', 'charging', 'Four-port wall charger', 18.99, 'multicharger', ['white'],
    'One wall socket, four devices. The end of the charger queue.',
    ['Four ports on one plug', 'USB-C and USB-A together', 'Prongs fold flat'],
    'Total power is shared between ports. Check the per-port output for your largest device.'),
  p('travel-charger', 'charging', 'USB-C travel charger', 33.99, 'travelcharger', ['white'],
    'A laptop-class charger that does not take half the bag.',
    ['Two ports', 'Folding prongs', 'One charger for laptop and phone'],
    'Check the wattage your laptop asks for. It is printed on the charger it came with.'),
  p('car-charger', 'charging', 'USB-C car charger', 12.99, 'carcharger', ['black'],
    'Turns the socket you never use into the one you always use.',
    ['Two ports', 'Sits nearly flush', 'A soft ring light so you can find it at night'],
    'Fits the standard 12 V socket. Check the output against your phone.'),
  p('charge-pad', 'charging', 'Wireless charging pad', 16.99, 'pad', ['black', 'white'],
    'Put the phone down. That is the whole instruction manual.',
    ['No cable to find in the dark', 'Low and flat on a nightstand', 'One small status light'],
    'Your phone must support wireless charging. Thick or metal cases can block it.', { featured: 5 }),
  p('charge-stand', 'charging', 'Wireless charging stand', 24.99, 'chargestand', ['black'],
    'Charges the phone upright, so it stays a clock, a screen and a phone.',
    ['Works in portrait or landscape', 'Weighted base', 'Good for a desk or a bedside'],
    'Your phone must support wireless charging. Thick or metal cases can block it.'),
  p('fold-station', 'charging', 'Folding charging station', 39.99, 'station', ['black', 'white'],
    'Phone, earbuds and watch on one cable, and it folds flat for travel.',
    ['Three charging spots', 'Folds flat', 'One plug instead of three'],
    'Watch charging is brand-specific. Check which watches the supplier lists before ordering.'),
  p('travel-adapter', 'charging', 'Travel adapter with USB ports', 25.99, 'adapter', ['black'],
    'One block for the sockets of most countries, with USB ports built in.',
    ['Slide-out pins for different regions', 'USB ports on the front', 'One piece, nothing to lose'],
    'An adapter changes the plug shape, not the voltage. Check your device accepts the local voltage.'),
  p('desk-charger', 'charging', 'Desktop USB charger', 27.99, 'deskcharger', ['white'],
    'A charging tower for the desk where everything ends up anyway.',
    ['Many ports, one power cord', 'Stands upright to save space', 'For a shared desk or a family counter'],
    'Total power is shared between ports. Check the per-port output for your largest device.'),

  p('braided-cable', 'cables', 'Braided USB-C cable', 7.99, 'cable', ['black'],
    'USB-C to USB-C, wrapped in braid so it survives bags, chairs and pets.',
    ['USB-C on both ends', 'Braided jacket', 'Comes with a tie'],
    'Both your device and your charger need a USB-C port.', { featured: 3 }),
  p('short-cable', 'cables', 'Short USB-C cable', 5.99, 'shortcable', ['black'],
    'A short one for power banks, so the cable is not longer than the problem.',
    ['USB-C on both ends', 'Made for a power bank in the same hand', 'Nothing to coil'],
    'Both ends are USB-C. It is short on purpose.'),
  p('a-to-c-cable', 'cables', 'USB-A to USB-C cable', 6.99, 'cableac', ['black', 'white'],
    'For the older chargers, car ports and laptops that still have the wide socket.',
    ['Wide USB-A on one end', 'USB-C on the other', 'Keeps old chargers useful'],
    'USB-A chargers are usually slower than USB-C ones.'),

  p('loop-speaker', 'audio', 'Portable loop speaker', 22.99, 'loopspeaker', ['black'],
    'A speaker with a strap. Hang it on a bag, a tap or a branch.',
    ['Carry loop', 'Fits a palm', 'Pairs by Bluetooth'],
    'Check the battery life and water rating in the supplier sheet if you need either.'),
  p('mini-speaker', 'audio', 'Mini Bluetooth speaker', 25.99, 'minispeaker', ['gunmetal'],
    'Small enough for a jacket pocket, loud enough for a kitchen.',
    ['Sound all the way round', 'Two buttons, no app', 'A light ring at the base'],
    'Check the battery life in the supplier sheet if you need a full day.', { featured: 6 }),
  p('desk-speaker', 'audio', 'Desktop speaker', 35.99, 'deskspeaker', ['black'],
    'Sits under a monitor and makes laptop speakers feel like a mistake.',
    ['Two drivers', 'A real volume knob', 'Low and wide to fit under a screen'],
    'Check how it connects (Bluetooth, USB or both) against your computer.'),
  p('earbuds', 'audio', 'Wireless earbuds', 24.99, 'earbuds', ['black'],
    'Everyday earbuds with a case that charges them in your pocket.',
    ['Charging case', 'Pairs by Bluetooth', 'A status light on the case'],
    'Check the battery life and fit options in the supplier sheet.'),

  p('desk-hub', 'desk', 'USB-C desk hub', 30.99, 'hub', ['gunmetal', 'silver'],
    'Gives back the ports your laptop left out.',
    ['One cable to the laptop', 'USB-C, USB-A and a card slot', 'Flat enough to travel'],
    'Check the list of ports against what you plug in, and that your laptop has USB-C.'),
  p('cable-clips', 'desk', 'Desk cable clips', 5.99, 'clips', ['black', 'white'],
    'Keeps the cable on the desk, where you left it.',
    ['Stick-on', 'Hold a cable end at the desk edge', 'Sold as a set'],
    'They stick best to clean, smooth surfaces.'),
  p('phone-stand', 'desk', 'Folding phone stand', 9.99, 'phonestand', ['black', 'white', 'sage', 'blush'],
    'Props the phone at eye level and folds to the size of a card.',
    ['Two hinges, any angle', 'Folds flat', 'Works with a case on'],
    'Fits phones and small tablets. Large tablets are too heavy for it.'),
  p('laptop-stand', 'desk', 'Folding laptop stand', 25.99, 'laptopstand', ['silver', 'gunmetal'],
    'Lifts the screen toward eye level and lets the laptop breathe.',
    ['Folds down to a bar', 'Rubber pads hold the laptop', 'Adjustable height'],
    'Check the laptop sizes the supplier lists against yours.'),
  p('vent-mount', 'desk', 'Car vent phone mount', 14.99, 'ventmount', ['black', 'gunmetal'],
    'Holds the phone on the air vent where the map is easy to see.',
    ['Clamps by the sides', 'Ball joint for any angle', 'One-hand release'],
    'Fits horizontal and vertical slat vents. Round vents usually do not work.'),

  p('clear-case', 'cases', 'Clear phone case', 9.99, 'clearcase', ['clear'],
    'Protects the phone and hides nothing. The colour you paid for stays visible.',
    ['Clear back', 'Raised edge around the camera', 'Buttons covered'],
    'Cases are made for one exact model. Pick your phone model before you add it.',
    { models: ['Galaxy S24', 'Galaxy S24+', 'Galaxy S24 Ultra', 'Galaxy A55'] }),
];

// Scenes of the "day in orbit" scroll story on the home page: time, where, which product.
export const DAY = [
  { at: '07:40', where: 'Out the door', say: 'A flat battery in the pocket, before the day asks for it.', id: 'pocket-bank' },
  { at: '09:15', where: 'At the desk', say: 'One hub, every port the laptop forgot.', id: 'desk-hub' },
  { at: '13:30', where: 'In the car', say: 'Map up on the vent, phone charging underneath.', id: 'vent-mount' },
  { at: '18:05', where: 'On the road', say: 'One block for the wall sockets of most countries.', id: 'travel-adapter' },
  { at: '23:10', where: 'Lights out', say: 'Put the phone down. It charges. Good night.', id: 'charge-pad' },
];

export const HELP = [
  ['How do I choose the right phone case?', 'A case fits one exact phone model. Find your model name in Settings, then About phone, and pick that model on the case page. If your model is not listed, we do not stock a case for it yet.'],
  ['Which cable fits my device?', 'Look at the two sockets the cable has to join: the one on your device and the one on your charger or power bank. Small oval sockets are USB-C. Wide rectangular ones are USB-A. The cable finder on this page picks the cable for you.'],
  ['Will a charger or power bank work with my device?', 'Check two things on the product page against your device: the socket type and the power. Phones, tablets and laptops ask for very different amounts of power, and a charger that is too small will charge slowly or not at all.'],
  ['Does my bag stay saved?', 'Yes. The bag is saved on this device, in this browser, until you empty it.'],
];

// The rest of the catalogue (products-more.js): 12 more categories and 245 more products, one colour each. A product
// shows its studio picture once its id is listed in shots.js (written when the pictures are saved); until then it shows
// the drawing named in its row.
DEPTS.push(...MORE_DEPTS);
const shot = new Set(SHOTS);
PRODUCTS.push(...MORE.map(([id, dept, name, price, art, tone, line, good, check]) => ({ id, dept, name, price, art, tones: [tone], ...(shot.has(id) ? { img: `img/${id}.webp` } : {}), line, good, check })));

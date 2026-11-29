// Zynk deals. Written by HQ's Zynk page when you press Publish; hand edits are replaced on the next publish.
// Read by the store (store.js through pricing.js) and by the checkout function, which re-checks every price.
// Rules: a product gets ONE price, the best of: regular, daily deal, weekly deal, sale. Bundles and mix-and-match combos
// use regular prices. Codes apply only to items at their regular price and never stack with a deal, bundle or combo.
// Codes are stored as PBKDF2-SHA256 hashes, so the code text is not in this file unless the code is marked public.
export const DEALS = {
  "version": 1,
  "updated": "2026-11-29T03:01:53.473Z",
  "timezone": "America/New_York",
  "anchor": "2026-11-30",
  "shipping": {
    "flat": 3.99,
    "freeOver": 35
  },
  "lowStockAt": 5,
  "stock": {},
  "prices": {},
  "daily": {
    "percent": 25,
    "days": [
      "laptop-bank",
      "laptop-charger",
      "over-ear-headphones",
      "docking-station",
      "strap-case",
      "laptop-privacy-filter",
      "charging-car-mount",
      "smart-remote",
      "capture-card",
      "packing-cubes",
      "phone-watch-stand",
      "wireless-mic",
      "compact-keyboard",
      "flash-drive-pack"
    ]
  },
  "weekly": {
    "percent": 20,
    "weeks": [
      [
        "solar-bank",
        "fold-station",
        "c-to-hdmi-cable",
        "desk-speaker",
        "desk-hub",
        "rugged-case",
        "paper-feel-film",
        "motorbike-mount"
      ],
      [
        "travel-bank",
        "world-charger",
        "cable-set",
        "sport-earbuds",
        "laptop-stand",
        "wallet-case",
        "tablet-glass",
        "cupholder-mount"
      ],
      [
        "ring-mag-bank",
        "charge-clock",
        "multi-tip-cable",
        "mini-speaker",
        "phone-arm",
        "vegan-leather-case",
        "protector-twin-pack",
        "bike-frame-bag"
      ],
      [
        "wireless-bank",
        "trio-pad",
        "magnetic-tip-cable",
        "earbuds",
        "vertical-laptop-stand",
        "clear-mag-case",
        "framed-protector",
        "headrest-mount"
      ]
    ]
  },
  "sales": [],
  "bundles": [
    {
      "id": "desk-power-kit",
      "name": "Desk power kit",
      "items": [
        "desk-charger",
        "braided-cable",
        "cable-clips"
      ],
      "price": 34.99,
      "note": "One charger for the desk, a cable, and clips that keep it in place."
    },
    {
      "id": "travel-charging-kit",
      "name": "Travel charging kit",
      "items": [
        "travel-charger",
        "long-braided-cable",
        "cable-roll"
      ],
      "price": 50.99,
      "note": "A small fast charger, a long cable and a roll to carry both."
    },
    {
      "id": "phone-protection-set",
      "name": "Phone protection set",
      "items": [
        "clear-mag-case",
        "glass-protector",
        "lens-protector"
      ],
      "price": 29.99,
      "note": "Case, screen glass and camera lens cover in one go."
    },
    {
      "id": "car-charging-kit",
      "name": "Car charging kit",
      "items": [
        "mag-vent-mount",
        "car-charger",
        "short-cable"
      ],
      "price": 27.99,
      "note": "Mount, charger and a short cable for the car."
    },
    {
      "id": "creator-starter-kit",
      "name": "Creator starter kit",
      "items": [
        "selfie-tripod",
        "selfie-light",
        "lapel-mic"
      ],
      "price": 46.99,
      "note": "Something to hold the phone, light the face and catch the voice."
    },
    {
      "id": "work-anywhere-kit",
      "name": "Work-anywhere kit",
      "items": [
        "laptop-stand",
        "wireless-mouse",
        "compact-hub"
      ],
      "price": 46.99,
      "note": "Raise the laptop, add a mouse and the ports it is missing."
    },
    {
      "id": "smart-home-starter",
      "name": "Smart home starter",
      "items": [
        "smart-plug",
        "colour-bulb",
        "door-sensor"
      ],
      "price": 38.99,
      "note": "Three first steps for a smarter room."
    },
    {
      "id": "gamer-kit",
      "name": "Gamer kit",
      "items": [
        "controller-dock",
        "thumb-grips",
        "controller-cable"
      ],
      "price": 37.99,
      "note": "Charge the controllers, grip the sticks, play wired when needed."
    },
    {
      "id": "travel-organiser-set",
      "name": "Travel organiser set",
      "items": [
        "tech-pouch",
        "passport-wallet",
        "luggage-tag"
      ],
      "price": 37.99,
      "note": "Everything small, in its place, from bag to gate."
    },
    {
      "id": "watch-refresh-set",
      "name": "Watch refresh set",
      "items": [
        "silicone-band",
        "watch-protector",
        "watch-cable"
      ],
      "price": 25.99,
      "note": "A new band, a screen guard and a spare charger."
    },
    {
      "id": "tablet-setup",
      "name": "Tablet setup",
      "items": [
        "tablet-stand",
        "stylus",
        "paper-feel-film"
      ],
      "price": 51.99,
      "note": "Stand it up, write on it, and make the glass feel like paper."
    },
    {
      "id": "clean-up-kit",
      "name": "Clean-up kit",
      "items": [
        "screen-spray",
        "microfibre-cloths",
        "earbud-pen"
      ],
      "price": 19.99,
      "note": "Screens, cloths and earbuds, cleaned properly."
    }
  ],
  "combos": [
    {
      "id": "any-3-cables",
      "name": "Any 3 cables",
      "pool": [
        "braided-cable",
        "short-cable",
        "a-to-c-cable",
        "right-angle-cable",
        "aux-cable",
        "retract-cable"
      ],
      "count": 3,
      "price": 19.99
    },
    {
      "id": "any-2-cases",
      "name": "Any 2 phone cases",
      "pool": [
        "clear-case",
        "silicone-case",
        "tinted-case",
        "ring-case",
        "clear-mag-case"
      ],
      "count": 2,
      "price": 21.99
    },
    {
      "id": "any-3-protectors",
      "name": "Any 3 screen protectors",
      "pool": [
        "glass-protector",
        "privacy-protector",
        "matte-protector",
        "film-protector",
        "lens-protector",
        "full-cover-glass"
      ],
      "count": 3,
      "price": 24.99
    },
    {
      "id": "any-2-bands",
      "name": "Any 2 watch bands",
      "pool": [
        "silicone-band",
        "woven-loop-band",
        "slim-band",
        "nylon-strap",
        "mesh-band",
        "leather-band"
      ],
      "count": 2,
      "price": 21.99
    }
  ],
  "codes": [
    {
      "salt": "hdODzFWCThmZhpHapAFlDw==",
      "iter": 20000,
      "hash": "/0FRasDDQ+Zr4bOwW69qviJ6RXDZUkwIhG3cAWlnfNg=",
      "kind": "percent",
      "value": 10,
      "min": 25,
      "starts": null,
      "ends": null,
      "scope": null,
      "label": "10% off orders over $25",
      "public": "WELCOME10"
    }
  ]
};

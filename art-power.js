// Power and charging product art: original generic studio renders (see ART_RULES.md).
// Camera is the same for every drawing: slightly above, turned so the right side shows.
// Upright bodies extrude up-right (dx>0, dy<0); bodies lying flat extrude straight down.

const f1 = (v) => Math.round(v * 10) / 10;

function kit(t, u) {
  const B = `url(#${u}b)`, E = `url(#${u}e)`, T = `url(#${u}t)`, Y = `url(#${u}y)`, Hc = `url(#${u}h)`, M = `url(#${u}m)`;
  const ln = (d, c, o, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
  const rim = (d, o = 0.2) => ln(d, '#fff', o, 1.5);
  const edge = (d) => ln(d, '#000', 0.5, 1);
  const rimR = (x, y, w, h, r) => `M${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}H${x + w - r}`;
  const edgeR = (x, y, w, h, r) => `M${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}`;
  const arc = (cx, cy, rx, ry, a0, a1) => {
    const p = (a) => `${f1(cx + rx * Math.cos(a * Math.PI / 180))} ${f1(cy + ry * Math.sin(a * Math.PI / 180))}`;
    return `M${p(a0)}A${rx} ${ry} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
  };
  const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${f1(x)}" y="${f1(y)}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${more}/>`;
  const ell = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="${rx}" ry="${ry}" fill="${fill}"${more}/>`;
  // Extrusion: stacked copies from the far offset to the near one (1.5 px steps).
  const ext = (dx, dy, f) => {
    const n = Math.ceil(Math.hypot(dx, dy) / 1.5);
    let s = '';
    for (let i = n; i > 0; i--) s += f(f1(dx * i / n), f1(dy * i / n));
    return s;
  };
  const face = (x, y, w, h, r, fill = B) => rect(x, y, w, h, r, fill) + rim(rimR(x, y, w, h, r)) + edge(edgeR(x, y, w, h, r));
  // Solid rounded block, depth going up-right (dx > 0, dy < 0): top face and side face are exact hull
  // polygons that share their edges with the rounded front face (no stacked copies, no offset slabs).
  const box = (x, y, w, h, r, dx, dy) => {
    const L = Math.hypot(dx, dy), a1 = Math.atan2(-dx / L, dy / L), a2 = a1 + Math.PI, q = -Math.PI / 4;
    const p = (cx, cy, a, o = 0) => `${f1(cx + r * Math.cos(a) + o * dx)} ${f1(cy + r * Math.sin(a) + o * dy)}`;
    const TL = [x + r, y + r], TR = [x + w - r, y + r], BR = [x + w - r, y + h - r], ar = `A${r} ${r} 0 0`;
    const top = `M${p(...TL, a1)}${ar} 1 ${x + r} ${y}H${x + w - r}${ar} 1 ${p(...TR, q)}L${p(...TR, q, 1)}${ar} 0 ${x + w - r + dx} ${y + dy}H${x + r + dx}${ar} 0 ${p(...TL, a1, 1)}Z`;
    const side = `M${p(...TR, q)}${ar} 1 ${x + w} ${y + r}V${y + h - r}${ar} 1 ${p(...BR, a2)}L${p(...BR, a2, 1)}${ar} 0 ${x + w + dx} ${y + h - r + dy}V${y + r + dy}${ar} 0 ${p(...TR, q, 1)}Z`;
    return `<path d="${top}" fill="${T}"/><path d="${side}" fill="${E}"/>` +
      rim(`M${p(...TL, a1)}L${p(...TL, a1, 1)}${ar} 1 ${x + r + dx} ${y + dy}H${x + w - r + dx}`) +
      edge(`M${x + w + dx} ${y + r + dy}V${y + h - r + dy}${ar} 1 ${p(...BR, a2, 1)}L${p(...BR, a2)}`) + face(x, y, w, h, r);
  };
  // Disc with thickness along (dx, dy): one side band (two tangent lines + far half ellipse) under the face.
  const disc = (cx, cy, rx, ry, dx, dy, top = B) => {
    const th = Math.atan2(-ry * dx, rx * dy), h = th + Math.PI / 2;
    const q = (a, o = 0) => `${f1(cx + rx * Math.cos(a) + o * dx)} ${f1(cy + ry * Math.sin(a) + o * dy)}`;
    const s = rx * Math.cos(h) * dx + ry * Math.sin(h) * dy > 0 ? 1 : 0, far = `M${q(th, 1)}A${rx} ${ry} 0 0 ${s} ${q(th + Math.PI, 1)}`;
    return `<path d="M${q(th)}L${far.slice(1)}L${q(th + Math.PI)}Z" fill="${E}"/>` + edge(far) + ell(cx, cy, rx, ry, top) +
      rim(arc(cx, cy, rx, ry, 165, 300)) + edge(arc(cx, cy, rx, ry, 345, 480));
  };
  const tf = (x, y, m) => `transform="translate(${x} ${y})${m ? ' ' + m : ''}"`;
  const C = (x, y, m = '') => `<g ${tf(x, y, m)}><rect x="-11" y="-4" width="22" height="8" rx="4" fill="${t.d}"/><rect x="-7" y="-1" width="14" height="2" rx="1" fill="${t.c}" opacity=".6"/>${ln('M-8 4.6H8', '#fff', 0.14, 1)}</g>`;
  const A = (x, y, m = '') => `<g ${tf(x, y, m)}><rect x="-13" y="-5.5" width="26" height="11" rx="1.5" fill="${t.d}"/><rect x="-10" y="-3.5" width="20" height="3.5" rx=".8" fill="${t.c}" opacity=".55"/>${ln('M-12 6.2H12', '#fff', 0.14, 1)}</g>`;
  const led = (x, y, r = 2.6) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 2.6)}" fill="${t.glow}" opacity=".75" filter="url(#${u}g)"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" fill="${t.glow}"/>`;
  const bar = (x, y, w, h, o = 1, r = Math.min(w, h) / 2) =>
    rect(x, y, w, h, r, t.glow, ` opacity="${f1(o * 0.8)}" filter="url(#${u}g)"`) + rect(x, y, w, h, r, t.glow, o < 1 ? ` opacity="${o}"` : '');
  const cable = (d, w = 10) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#000" stroke-opacity=".35" stroke-width="${w + 2}" transform="translate(1 2)"/><path d="${d}" stroke="${t.a}" stroke-width="${w}"/><path d="${d}" stroke="${t.b}" stroke-width="${f1(w * 0.45)}" transform="translate(${f1(w * 0.1)} ${f1(w * 0.2)})"/><path d="${d}" stroke="#fff" stroke-opacity=".22" stroke-width="1.6" transform="translate(${f1(w * -0.15)} ${f1(w * -0.22)})"/></g>`;
  const sp = (x1, y1, x2, y2, w = 14, o = 0.08) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
  const lg = (id, x2, y2, stops) => `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const cyl = [[0, t.a], [0.28, t.c], [0.6, t.a], [1, t.b]];
  const defs = lg('b', 1, 1, [[0, t.c], [0.35, t.a], [1, t.b]]) + lg('e', 1, 0, [[0, t.a], [0.7, t.b]]) +
    lg('t', 1, 1, [[0, t.c], [1, t.a]]) + lg('y', 1, 0, cyl) + lg('h', 0, 1, cyl) +
    lg('m', 1, 1, [[0, '#f1f2f4'], [1, '#8d9199']]) +
    `<filter id="${u}f" filterUnits="userSpaceOnUse" x="0" y="250" width="400" height="150"><feGaussianBlur stdDeviation="10"/></filter>` +
    `<filter id="${u}g" filterUnits="userSpaceOnUse" x="-50" y="-50" width="500" height="500"><feGaussianBlur stdDeviation="3"/></filter>`;
  const svg = (body, sh = [200, 334, 120, 15], extra = '') =>
    `<svg class="art" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${defs}${extra}</defs>` +
    `<ellipse class="art-shadow" cx="${sh[0]}" cy="${sh[1]}" rx="${sh[2]}" ry="${sh[3]}" fill="#000" opacity=".55" filter="url(#${u}f)"/>` +
    `<g class="art-obj">${body}</g></svg>`;
  return { B, E, T, Y, Hc, M, ln, rim, edge, rimR, edgeR, arc, rect, ell, ext, face, box, disc, C, A, led, bar, cable, sp, svg };
}

// Small USB-C plug at the end of a cable: boot plus metal shell, pointing along +x after rotation.
const plug = (k, x, y, deg) => `<g transform="translate(${x} ${y}) rotate(${deg})">${k.rect(-2, -7, 22, 14, 5, k.B)}${k.rect(18, -5, 15, 10, 3.5, k.M)}${k.ln('M22 0H30', '#000', 0.5, 2)}</g>`;

export const ART = {
  bank(t, u) {
    // Lies flat: local rounded rect rotated 34 deg, squashed to .6, thickness 30 px straight down in screen space.
    const k = kit(t, u), G = 'translate(200 224) scale(1 .6) rotate(34)';
    const R = 'x="-128" y="-68" width="256" height="136" rx="24"';
    const c = Math.cos(0.5934), s = Math.sin(0.5934), P = (x, y) => [200 + x * c - y * s, 224 + 0.6 * (x * s + y * c)];
    let grip = '', leds = '';
    for (let x = -106; x <= -64; x += 6) grip += `M${x} -54V54`;
    for (let i = 0; i < 4; i++) leds += k.led(...P(70 + i * 11, 48), 2.2);
    return k.svg(
      k.ext(0, 30, (ox, oy) => `<rect ${R} fill="${k.E}" transform="translate(0 ${oy}) ${G}"/>`) +
      `<g transform="${G}"><rect ${R} fill="${k.B}"/>${k.rim(k.rimR(-128, -68, 256, 136, 24))}${k.edge(k.edgeR(-128, -68, 256, 136, 24))}` +
      `<rect x="-112" y="-58" width="54" height="116" rx="10" fill="${t.b}" opacity=".35"/>${k.ln(grip, t.d, 0.45, 1.2)}` +
      `<rect x="-40" y="-58" width="150" height="10" rx="5" fill="#fff" opacity=".08"/></g>` +
      `<g transform="translate(306.1 282) matrix(.747 -.665 0 1 0 0) scale(.78)">${k.C(-19, 0)}${k.A(17, 0)}</g>` + leds,
      [200, 330, 138, 17]);
  },

  magbank(t, u) {
    const k = kit(t, u), cx = 196, cy = 192;
    return k.svg(k.box(108, 84, 176, 236, 38, 20, -12) + k.sp(126, 262, 262, 112, 22, 0.07) +
      `<circle cx="${cx}" cy="${cy}" r="60" fill="none" stroke="${t.b}" stroke-width="10" opacity=".5"/>` +
      k.rim(k.arc(cx, cy, 65, 65, 160, 300)) + k.edge(k.arc(cx, cy, 55, 55, 160, 300)) +
      k.rim(k.arc(cx, cy, 55, 55, 340, 480), 0.12) + k.edge(k.arc(cx, cy, 65, 65, 340, 480)) +
      k.rect(cx - 3, cy + 70, 6, 12, 3, t.d, ' opacity=".5"') + k.led(cx, 298, 2.6), [206, 334, 112, 15]);
  },

  travelbank(t, u) {
    const k = kit(t, u), D = 'matrix(1 0 .857 -.514 0 0)';
    let seg = '';
    for (let i = 0; i < 5; i++) seg += k.bar(136 + i * 22, 156, 16, 22, i < 4 ? 1 : 0.22, 3);
    return k.svg(k.box(96, 102, 184, 212, 28, 50, -30) + k.sp(108, 134, 108, 292, 6, 0.07) +
      k.rect(118, 140, 140, 56, 12, t.d) + k.edge(k.rimR(118, 140, 140, 56, 12)) + k.rim(k.edgeR(118, 140, 140, 56, 12), 0.14) +
      `<path d="M130 141H246A11 11 0 0 1 257 152V160H119V152A11 11 0 0 1 130 141Z" fill="#fff" opacity=".04"/>` + seg +
      k.C(185, 87, D) + k.C(243, 87, D), [210, 334, 124, 16]);
  },

  cablebank(t, u) {
    const k = kit(t, u);
    return k.svg(k.box(146, 80, 136, 240, 30, 18, -11) + k.sp(200, 296, 268, 122, 18, 0.07) +
      k.rect(156, 116, 16, 182, 8, t.d, ' opacity=".6"') + k.rim(k.edgeR(156, 116, 16, 182, 8), 0.12) +
      k.cable('M164 290V198C164 152 102 170 100 124V108', 10) +
      k.rect(90, 82, 20, 28, 6, k.B) + k.rim(k.rimR(90, 82, 20, 28, 6)) + k.edge(k.edgeR(90, 82, 20, 28, 6)) +
      k.rect(93, 62, 14, 22, 3.5, k.M) + k.ln('M100 66V78', '#000', 0.5, 2) + k.led(262, 298, 2.4), [204, 334, 106, 15]);
  },

  tubebank(t, u) {
    const k = kit(t, u);
    return k.svg(`<g transform="translate(-10 14) rotate(-10 200 300)">` +
      `<path d="M156 92V296A44 16 0 0 0 244 296V92Z" fill="${k.Y}"/>` + k.rim('M156 296V92') +
      k.edge(`M244 92V296${k.arc(200, 296, 44, 16, 0, 180)}`) +
      k.ln(k.arc(200, 128, 44, 16, 0, 180), t.d, 0.55, 1) + k.ln(k.arc(200, 130, 44, 16, 0, 180), '#fff', 0.1, 1) +
      k.sp(178, 152, 178, 282, 7, 0.1) +
      k.ell(200, 92, 44, 16, k.T) + k.rim(k.arc(200, 92, 44, 16, 165, 300)) + k.edge(k.arc(200, 92, 44, 16, 345, 480)) +
      k.C(200, 92, 'scale(1.1 .55)') +
      k.cable('M254 104C292 62 326 92 308 128C296 150 266 140 254 116', 6) +
      `<circle cx="250" cy="108" r="6" fill="none" stroke="${k.M}" stroke-width="3"/></g>`, [194, 332, 80, 13]);
  },

  mirrorbank(t, u) {
    const k = kit(t, u);
    const extra = `<linearGradient id="${u}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6f8fb"/><stop offset=".45" stop-color="#c3c9d2"/><stop offset=".72" stop-color="#8a929e"/><stop offset="1" stop-color="#d9dde3"/></linearGradient>` +
      `<clipPath id="${u}k"><ellipse cx="200" cy="148" rx="97" ry="74"/></clipPath>`;
    return k.svg(
      k.disc(200, 148, 112, 88, 7, -5) +
      k.ell(200, 148, 97, 74, `url(#${u}r)`) +
      `<g clip-path="url(#${u}k)" fill="#fff"><path d="M118 240H166L292 56H244Z" opacity=".45"/><path d="M178 240H192L318 56H304Z" opacity=".3"/></g>` +
      k.ell(200, 148, 97, 74, 'none', ' stroke="#000" stroke-opacity=".35" stroke-width="1.5"') +
      k.disc(200, 270, 116, 40, 0, 20) + k.ell(200, 270, 100, 33, 'none', ` stroke="${t.d}" stroke-opacity=".35"`) +
      k.sp(124, 262, 176, 246, 8) + k.rect(172, 222, 56, 13, 6.5, k.M) + k.C(200, 320), [200, 334, 128, 16], extra);
  },

  wallcharger(t, u) {
    const k = kit(t, u);
    const blade = (bx, by) => `<path d="M${bx - 3} ${by - 12}l62 -42v24l-62 42z" fill="#8d9199"/><path d="M${bx} ${by - 12}l62 -42v24l-62 42z" fill="${k.M}"/>`;
    return k.svg(blade(196, 134) + blade(242, 134) + k.box(104, 150, 140, 136, 24, 50, -34) +
      k.sp(120, 262, 206, 176, 14) + k.rect(114, 160, 120, 116, 16, 'none', ` stroke="${t.d}" stroke-opacity=".5"`) +
      k.C(174, 228), [204, 332, 112, 15]);
  },

  multicharger(t, u) {
    const k = kit(t, u), P = (x, f) => `${f1(x + 44 * f)} ${f1(156 - 28 * f)}`;
    const slot = (a) => `<path d="M${P(a - 3, 0.3)}L${P(a + 49, 0.3)}L${P(a + 49, 0.7)}L${P(a - 3, 0.7)}Z" fill="${t.d}" opacity=".7"/>` +
      `<path d="M${P(a, 0.4)}L${P(a + 46, 0.4)}L${P(a + 46, 0.6)}L${P(a, 0.6)}Z" fill="${k.M}"/>`;
    return k.svg(k.box(70, 156, 222, 126, 22, 44, -28) + slot(120) + slot(186) + k.sp(84, 262, 150, 176, 12) +
      k.ln('M84 262H278', t.d, 0.5, 1) +
      k.C(121, 216, 'rotate(90)') + k.C(159, 216, 'rotate(90)') + k.C(197, 216, 'rotate(90)') + k.A(241, 216, 'rotate(90)'),
      [204, 334, 136, 15]);
  },

  travelcharger(t, u) {
    const k = kit(t, u);
    const blade = (x) => {
      const bx = x + 25, by = 110;
      return k.ln(`M${bx} ${by}l22 -14`, t.d, 0.8, 5) +
        `<path d="M${bx - 3} ${by}l8 -5l18 -50l-8 5z" fill="#8d9199"/><path d="M${bx} ${by}l8 -5l18 -50l-8 5z" fill="${k.M}"/>`;
    };
    return k.svg(k.box(92, 126, 186, 180, 30, 56, -36) + blade(160) + blade(212) + k.sp(180, 280, 228, 160, 16) +
      k.C(130, 244) + k.A(132, 272) + k.bar(254, 152, 3.5, 124), [212, 334, 128, 16]);
  },

  carcharger(t, u) {
    const k = kit(t, u);
    return k.svg(`<g transform="translate(4 16) rotate(16 190 200)">` +
      k.rect(62, 184, 26, 32, 12, k.M) + k.rect(118, 154, 34, 12, 6, k.M) + k.rect(118, 234, 34, 12, 6, k.M) +
      k.rect(80, 164, 142, 72, 10, k.Hc) + k.rim('M86 164H222') + k.edge('M86 236H222') + k.ln('M100 166V234', t.d, 0.5, 1) +
      `<path d="M216 164L264 122V278L216 236Z" fill="${k.Hc}"/>` + k.rim('M216 164L264 122') + k.edge('M216 236L264 278') +
      k.ell(264, 200, 46, 78, k.B) + k.rim(k.arc(264, 200, 46, 78, 165, 300)) + k.edge(k.arc(264, 200, 46, 78, 345, 480)) +
      k.ell(264, 200, 39, 68, 'none', ` stroke="${t.glow}" stroke-width="6" opacity=".7" filter="url(#${u}g)"`) +
      k.ell(264, 200, 39, 68, 'none', ` stroke="${t.glow}" stroke-width="2.5"`) +
      k.C(264, 172, 'scale(.62 1) rotate(90)') + k.A(264, 230, 'scale(.62 1) rotate(90)') + '</g>', [196, 334, 128, 15]);
  },

  pad(t, u) {
    const k = kit(t, u);
    return k.svg(k.cable('M214 204C214 150 272 168 300 128', 9) + plug(k, 300, 128, -55) + k.disc(200, 252, 132, 54, 0, 14) +
      k.ell(200, 254, 104, 42, t.b, ' opacity=".4"') + k.rim(k.arc(200, 254, 104, 42, 345, 480), 0.1) + k.edge(k.arc(200, 254, 104, 42, 165, 300)) +
      k.ell(200, 254, 64, 25, 'none', ` stroke="${t.d}" stroke-opacity=".5" stroke-width="2"`) +
      k.ell(200, 255.5, 64, 25, 'none', ' stroke="#fff" stroke-opacity=".08"') +
      k.sp(110, 236, 164, 216, 9) + k.led(200, 299, 2.4), [200, 334, 140, 16]);
  },

  chargestand(t, u) {
    const k = kit(t, u);
    return k.svg(k.disc(200, 292, 104, 26, 0, 12) + `<g transform="matrix(1 0 -.12 1 24 0)">` +
      k.box(140, 76, 120, 208, 22, 14, -8) + k.sp(152, 250, 236, 100, 14, 0.07) +
      k.ell(200, 150, 34, 34, 'none', ` stroke="${t.d}" stroke-opacity=".45" stroke-width="2"`) +
      k.rect(126, 54, 148, 226, 26, '#fff', ' fill-opacity=".03" stroke="#fff" stroke-opacity=".22" stroke-width="2"') +
      k.ln('M186 68H214', '#fff', 0.2, 3) + k.box(128, 278, 144, 16, 8, 14, -8) + '</g>' + k.led(200, 287, 2.2),
      [200, 334, 120, 15]);
  },

  station(t, u) {
    const k = kit(t, u);
    return k.svg(
      k.rect(70, 252, 260, 76, 38, k.E) + k.rect(70, 274, 260, 16, 0, k.E) + k.face(70, 236, 260, 76, 38) + k.sp(100, 262, 150, 250, 8) +
      `<g transform="translate(212 250) rotate(186)">${k.rect(-12, 0, 24, 142, 12, k.E)}${k.rim('M12 12V130', 0.18)}</g>` +
      k.rect(190, 240, 44, 14, 7, k.M) +
      k.disc(227, 110, 58, 56, 10, -5) + k.ell(227, 110, 40, 39, 'none', ` stroke="${t.b}" stroke-width="7" opacity=".5"`) +
      k.rim(k.arc(227, 110, 44, 43, 160, 300), 0.16) + k.edge(k.arc(227, 110, 36, 35, 160, 300)) +
      k.disc(128, 272, 40, 16, 0, 7) + k.ell(128, 272, 25, 9.5, 'none', ` stroke="${t.d}" stroke-opacity=".45" stroke-width="2"`) +
      k.disc(286, 262, 22, 9, 0, 14, k.T) + k.ell(286, 262, 13, 5, t.b, ' opacity=".5"') + k.led(200, 302, 2.2),
      [200, 334, 142, 16]);
  },

  adapter(t, u) {
    const k = kit(t, u);
    const pin = (x, y) => k.ell(x, y, 9, 4, t.d, ' opacity=".7"') + k.rect(x - 5, y - 40, 10, 40, 2, k.M) + k.ell(x, y - 40, 5, 2, '#f1f2f4');
    const S = (f, y) => `${f1(260 + 48 * f)} ${f1(y - 32 * f)}`;
    const slide = (y, f) => k.ln(`M${S(0.18, y)}L${S(0.82, y)}`, t.d, 0.85, 7) +
      `<g transform="translate(${S(f, y)}) matrix(1 -.667 0 1 0 0)">${k.rect(-6, -7, 12, 14, 3, k.T)}${k.edge('M6 -4V5')}</g>`;
    return k.svg(k.box(100, 128, 160, 170, 26, 48, -32) + slide(176, 0.3) + slide(214, 0.62) + slide(252, 0.42) +
      k.sp(116, 222, 176, 150, 16) + k.rect(114, 142, 132, 142, 18, 'none', ` stroke="${t.d}" stroke-opacity=".5"`) +
      pin(179, 112) + pin(229, 112) + k.A(132, 250) + k.A(166, 250) + k.C(199, 250) + k.C(226, 250), [206, 334, 122, 16]);
  },

  deskcharger(t, u) {
    const k = kit(t, u);
    return k.svg(k.cable('M283 196C324 196 338 240 334 300', 9) +
      k.box(112, 292, 152, 16, 8, 52, -31) + k.box(149, 78, 104, 206, 22, 40, -24) + k.sp(163, 268, 239, 100, 14, 0.07) +
      [120, 160, 200].map((y) => k.A(179, y) + k.C(225, y)).join('') + k.led(201, 250, 2.4), [210, 334, 124, 15]);
  },
};

// Carry, connect and mount products: cables, speakers, earbuds, hub, clips, stands, vent mount, clear case.
// Original generic shapes drawn to ART_RULES.md (tone t = {a,b,c,d,glow}, id prefix u).

const f = n => +n.toFixed(1);

// Shared defs: body gradient (b), horizontal cylinder gradient (h), metal (m), one blur filter (f).
function svg(t, u, [rx, ry, cy = 336, op = .55], body) {
  const g = (id, x2, y2) => `<linearGradient id="${u}${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${t.c}"/><stop offset=".35" stop-color="${t.a}"/><stop offset="1" stop-color="${t.b}"/></linearGradient>`;
  return `<svg class="art" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><defs>${g('b', 1, 1)}${g('h', 1, 0)}<linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f2f4"/><stop offset="1" stop-color="#8d9199"/></linearGradient><filter id="${u}f" filterUnits="userSpaceOnUse" x="0" y="0" width="400" height="400"><feGaussianBlur stdDeviation="10"/></filter></defs><ellipse class="art-shadow" cx="200" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${op}" filter="url(#${u}f)"/><g class="art-obj">${body}</g></svg>`;
}

const p = (d, fill, x = '') => `<path d="${d}" fill="${fill}"${x}/>`;
const rim = (d, o = .2, w = 1.5) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const edge = d => `<path d="${d}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="1" stroke-linecap="round"/>`;
const spec = (d, o = .08) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
const rr = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const ring = (cx, cy, r, stroke, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${stroke}"${x}/>`;
const dot = (cx, cy, r, fill, x = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${x}/>`;

// Cable: dark underside, body, light top edge, optional braid.
function cord(t, d, w = 10, braid, [lo, hi] = [t.b, t.a]) {
  const s = (c, sw, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  return s(lo, w) + s(hi, w - 3, ' transform="translate(-.8 -1.2)"')
    + s('#fff', 1.6, ` stroke-opacity=".22" transform="translate(${f(-w * .2)} ${f(-w * .26)})"`)
    + (braid ? s('#fff', w - 4, ' stroke-opacity=".2" stroke-dasharray="2 5"') : '');
}

// Connectors: origin at the cable joint, tip points to local -y; rotate 0 = tip up.
const plug = (x, y, r, s, inner) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${inner}</g>`;
const usbc = (t, u, x, y, r, s = 1) => plug(x, y, r, s,
  p(rr(-6, -8, 12, 12, 3), t.b) + p(rr(-11, -40, 22, 34, 7), `url(#${u}b)`) + rim('M-10.2 -12V-33A6.2 6.2 0 0 1 -4 -39.2')
  + p(rr(-8, -63, 16, 26, 5), `url(#${u}m)`) + p('M-8 -45H8', 'none', ' stroke="#000" stroke-opacity=".25"'));
const usba = (t, u, x, y, r, s = 1) => plug(x, y, r, s,
  p(rr(-7, -8, 14, 12, 3), t.b) + p(rr(-16, -40, 32, 34, 7), `url(#${u}b)`) + rim('M-15.2 -12V-33A6.2 6.2 0 0 1 -9 -39.2')
  + p(rr(-14, -76, 28, 38, 2), `url(#${u}m)`) + p(rr(-8, -66, 5, 5, 1), t.d) + p(rr(3, -66, 5, 5, 1), t.d)
  + p('M-14 -44H14', 'none', ' stroke="#000" stroke-opacity=".25"'));

// Dot grille as one path.
function dots(x0, y0, x1, y1, st, r, keep = () => true) {
  let d = '';
  for (let y = y0; y <= y1; y += st) for (let x = x0; x <= x1; x += st)
    if (keep(x, y)) d += `M${f(x - r)} ${y}a${r} ${r} 0 1 0 ${f(2 * r)} 0a${r} ${r} 0 1 0 ${f(-2 * r)} 0`;
  return d;
}

const led = (t, u, x, y, r = 3) => dot(x, y, r * 4, t.glow, ` filter="url(#${u}f)"`) + dot(x, y, r, t.glow)
  + dot(f(x - r * .3), f(y - r * .3), f(r * .35), '#fff', ' opacity=".7"');

export const ART = {
  cable(t, u) {
    const loop = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
    return svg(t, u, [140, 16],
      cord(t, loop(190, 196, 100, 58), 10, 1) + cord(t, loop(204, 211, 112, 64), 10, 1) + cord(t, loop(214, 226, 104, 58), 10, 1)
      + cord(t, 'M214 284C180 298 142 302 124 300', 10, 1) + cord(t, 'M316 211C322 176 318 144 300 120', 10, 1)
      + usbc(t, u, 124, 300, -90) + usbc(t, u, 300, 120, -39)
      + `<g transform="rotate(-12 100 212)">${p(rr(86, 186, 28, 54, 9), `url(#${u}b)`)}${p(rr(91, 207, 18, 5, 2.5), t.d, ' opacity=".7"')}`
      + `${rim('M86.8 228V195A8.2 8.2 0 0 1 95 186.8')}${edge('M113.5 200V231A8.5 8.5 0 0 1 105 239.5')}</g>`);
  },

  shortcable(t, u) {
    // Nearly straight, one gentle bend, large connectors (x 74..318).
    return svg(t, u, [135, 14, 334], '<g transform="translate(0 40)">'
      + cord(t, 'M160 238Q200 252 240 228', 12) + usbc(t, u, 160, 238, -70.7, 1.45) + usbc(t, u, 240, 228, 59, 1.45) + '</g>');
  },

  cableac(t, u) {
    // One open C loop, no crossing: wide USB-A top end, small USB-C bottom end, both pointing left.
    return svg(t, u, [135, 16],
      cord(t, 'M146 110C250 70 330 150 310 210C292 268 220 300 150 292', 10)
      + usba(t, u, 146, 110, -110, 1.1) + usbc(t, u, 150, 292, -84, .9));
  },

  loopspeaker(t, u) {
    const grille = dots(119, 133, 281, 295, 9, 2.3, (x, y) => (x - 200) ** 2 + (y - 214) ** 2 < 76 * 76);
    return svg(t, u, [112, 15],
      cord(t, 'M183 116C170 42 230 42 217 116', 13)
      + p('M183 112C172 50 228 50 217 112', 'none', ' stroke="#fff" stroke-opacity=".22" stroke-dasharray="3 4"')
      + dot(208, 222, 104, t.b) + dot(200, 214, 104, `url(#${u}b)`)
      + rim('M106 258A104 104 0 0 1 258 128') + edge('M300 190A104 104 0 0 1 176 315')
      + dot(200, 214, 84, t.b) + ring(200, 214, 84, '#000', ' stroke-opacity=".4" stroke-width="3"')
      + p(grille, t.d) + rim('M262 262A84 84 0 0 1 150 282', .12)
      + spec('M128 150Q186 104 262 128Q198 124 140 168Z', .09)
      + p(rr(180, 103, 40, 18, 8), `url(#${u}m)`) + p(rr(188, 109.5, 24, 5, 2.5), t.d));
  },

  minispeaker(t, u) {
    let g = '';
    for (let a = -80; a <= 80; a += 10) g += `M${f(200 + 54 * Math.sin(a * Math.PI / 180))} 130V262`;
    const bar = (x, op) => `<path d="${g}" fill="none" stroke="${x}" stroke-width="2.4" stroke-linecap="round" opacity="${op}"`;
    return svg(t, u, [86, 14],
      p('M140 96V296A60 16 0 0 0 260 296V96Z', `url(#${u}h)`)
      + bar('#fff', .07) + ' transform="translate(1 0)"/>' + bar(t.d, .75) + '/>'
      + spec(rr(156, 112, 9, 170, 4.5))
      + p('M140 288A60 16 0 0 0 260 288V298A60 16 0 0 1 140 298Z', t.d)
      + `<path d="M142 286A58 15 0 0 0 258 286" fill="none" stroke="${t.glow}" stroke-width="8" filter="url(#${u}f)"/>`
      + `<path d="M142 286A58 15 0 0 0 258 286" fill="none" stroke="${t.glow}" stroke-width="2.5"/>`
      + rim('M140.8 286V98', .18) + edge('M259.5 104V296') + edge('M200 312A60 16 0 0 0 259.5 300')
      + `<ellipse cx="200" cy="96" rx="60" ry="16" fill="url(#${u}b)"/>` + rim('M140.8 96A59.2 15.2 0 0 1 259.2 96', .22)
      + `<ellipse cx="184" cy="96" rx="9" ry="3.6" fill="${t.d}"/><ellipse cx="216" cy="96" rx="9" ry="3.6" fill="${t.d}"/>`
      + rim('M178 94.6H190M210 94.6H222', .25, 1.2));
  },

  deskspeaker(t, u) {
    // One solid extruded bar: front rr(66,170,236,130,22) pushed back by D = (24,-22); hull tangents at corners.
    const grille = dots(92, 194, 236, 274, 8, 1.9);
    const top = 'M73.1 175.8A22 22 0 0 1 88 170H280A22 22 0 0 1 295.6 176.4L319.6 154.4A22 22 0 0 0 304 148H112A22 22 0 0 0 97.1 153.8Z';
    return svg(t, u, [150, 14],
      '<g transform="translate(0 18)">'
      + p(rr(92, 294, 40, 12, 5), t.d) + p(rr(236, 294, 40, 12, 5), t.d)
      + p(rr(90, 148, 236, 130, 22), t.b) + p('M73.1 175.8L97.1 153.8L318.9 272.2L294.9 294.2Z', t.b)
      + p(top, `url(#${u}b)`) + p(top, '#fff', ' opacity=".07"')
      + rim('M73.6 175.4L97.1 153.8A22 22 0 0 1 112 148.8H304', .18)
      + edge('M325.5 170V256A22 22 0 0 1 318.9 272.2L294.9 294.2')
      + p(rr(66, 170, 236, 130, 22), `url(#${u}b)`)
      + rim('M66.8 278V192A21.2 21.2 0 0 1 88 170.8H280') + edge('M301.5 192V278A21.5 21.5 0 0 1 280 299.5H88')
      + spec(rr(92, 176, 184, 5, 2.5))
      + p(rr(84, 186, 160, 98, 16), t.b)
      + dot(124, 235, 36, '#000', ' opacity=".2"') + dot(204, 235, 36, '#000', ' opacity=".2"')
      + ring(124, 235, 36, '#fff', ' stroke-opacity=".07" stroke-width="2"') + ring(204, 235, 36, '#fff', ' stroke-opacity=".07" stroke-width="2"')
      + ring(124, 235, 14, '#fff', ' stroke-opacity=".06"') + ring(204, 235, 14, '#fff', ' stroke-opacity=".06"')
      + p(grille, t.d)
      + p('M85 270V202A15 15 0 0 1 100 187H228', 'none', ' stroke="#000" stroke-opacity=".45" stroke-width="1.5"')
      + rim('M243.2 202V268A15 15 0 0 1 228 283.2H100', .12)
      + dot(275.5, 236.5, 20, t.d, ' opacity=".6"') + dot(274, 235, 17, `url(#${u}m)`)
      + ring(274, 235, 11, '#000', ' stroke-opacity=".18"')
      + p('M274 221V228', 'none', ` stroke="${t.d}" stroke-width="2.6" stroke-linecap="round"`)
      + '</g>');
  },

  earbuds(t, u) {
    const line = ' stroke="#fff" stroke-opacity=".3" stroke-width="1.5"';
    const bud = (hx, s) => `<ellipse cx="${hx + 3}" cy="199" rx="26" ry="22" fill="${t.d}" opacity=".45"/>`
      + `<g transform="rotate(${-24 * s} ${hx} 200)">${p(rr(hx - 7, 196, 14, 46, 7), `url(#${u}b)`, line)}</g>`
      + `<ellipse cx="${hx}" cy="194" rx="25" ry="22" fill="url(#${u}b)"${line}/>`
      + edge(`M${hx + 24.6} 198A25 22 0 0 1 ${hx - 4.3} 215.7`)
      + `<ellipse cx="${hx + 9 * s}" cy="190" rx="7" ry="5" fill="${t.d}" opacity=".8"/>`
      + `<ellipse cx="${hx - 9}" cy="184" rx="7" ry="3.5" fill="#fff" opacity=".3" transform="rotate(-25 ${hx - 9} 184)"/>`
      + rim(`M${hx - 24.1} 199.7A25 22 0 0 1 ${hx + 4.3} 172.3`, .22);
    return svg(t, u, [112, 15],
      p('M110 204C110 132 148 88 200 88C252 88 290 132 290 204Z', `url(#${u}b)`)
      + p('M122 204C122 142 156 102 200 102C244 102 278 142 278 204Z', t.b)
      + rim('M111 196C112 134 150 89 200 89C230 89 254 102 268 120')
      + `<ellipse cx="200" cy="204" rx="98" ry="24" fill="${t.b}" stroke="${t.a}" stroke-width="3"/>`
      + `<ellipse cx="200" cy="204" rx="96" ry="22" fill="${t.c}" opacity=".3"/>`
      + `<ellipse cx="200" cy="204" rx="98" ry="24" fill="none"${line}/>`
      + bud(160, 1) + bud(240, -1)
      + p('M102 204A98 24 0 0 0 298 204C298 284 254 318 200 318C146 318 102 284 102 204Z', `url(#${u}b)`)
      + rim('M104 206A97 23 0 0 0 296 206', .3) + edge('M297 214C296 284 254 317 200 317')
      + spec('M128 236Q160 262 214 266Q166 270 124 248Z')
      + led(t, u, 200, 288, 2.6));
  },

  hub(t, u) {
    const port = (x, w, h, r) => p(rr(x, 218 - h / 2, w, h, r), t.d) + p(rr(x + 4, 218 - 1.2, w - 8, 2.4, 1.2), '#fff', ' opacity=".28"');
    return svg(t, u, [150, 14, 334],
      '<g transform="translate(0 46)">'
      + cord(t, 'M74 222C44 224 44 272 100 274', 9) + usbc(t, u, 100, 274, 90, .95)
      + p('M306 199L334 166Q336 165 336 170V204Q336 207 333 210L306 236Z', t.b)
      + p('M70 198L94 168Q98 164 104 164H330Q338 164 334 170L308 198Z', `url(#${u}b)`)
      + p('M70 198L94 168Q98 164 104 164H330Q338 164 334 170L308 198Z', '#fff', ' opacity=".06"')
      + spec('M116 198L142 166H158L132 198Z')
      + p(rr(66, 198, 242, 40, 10), `url(#${u}h)`)
      + rim('M70 198L94 168Q98 164 104 164H330') + rim('M76 198.6H300', .14) + rim('M66.8 228V206', .18)
      + edge('M76 237.5H298A9.5 9.5 0 0 0 307.5 228') + edge('M335.5 172V204Q335.5 207 333 210L308 234')
      + port(84, 22, 8, 4) + port(114, 22, 8, 4) + port(146, 26, 11, 2) + port(180, 26, 11, 2)
      + p(rr(222, 216, 40, 4, 2), t.d) + p(rr(270, 216.5, 20, 3, 1.5), t.d)
      + '</g>');
  },

  clips(t, u) {
    // Low blocks, depth D = (18,-24); an open groove runs left-right across each top (depth .25..75), U notch on the side.
    let back = '', front = '';
    const round = fill => ` stroke="${fill}" stroke-width="6" stroke-linejoin="round"`;
    for (const cx of [96, 192, 288]) {
      const L = cx - 32, R = cx + 32, top = `M${L} 262L${L + 18} 238H${R + 18}L${R} 262Z`;
      back += p(`M${R} 262L${R + 18} 238V282Q${R + 18} 288 ${R + 14} 292L${R} 304Z`, t.b, round(t.b))
        + p(top, `url(#${u}b)`, round(`url(#${u}b)`)) + p(top, '#fff', ' opacity=".06"')
        + p(`M${R + 4.5} 256V266C${R + 4.5} 272 ${R + 13.5} 260 ${R + 13.5} 254V244Z`, t.d)
        + p(`M${L + 4.5} 256H${R + 4.5}L${R + 13.5} 244H${L + 13.5}Z`, t.d)
        + rim(`M${L + .6} 261L${L + 18} 238.8H${R + 16}`)
        + edge(`M${R + 17.5} 240V282Q${R + 17.5} 288 ${R + 14} 292L${R} 303.5`);
      front += p(`M${L} 262H${R}L${R + 4.5} 256H${L + 4.5}Z`, `url(#${u}b)`) + rim(`M${L + 5} 256.6H${R + 3}`, .14)
        + p(`M${L} 262H${R}V292Q${R} 304 ${R - 12} 304H${L + 12}Q${L} 304 ${L} 292Z`, `url(#${u}b)`)
        + rim(`M${L + .8} 292V262.8H${R - 2}`, .16) + edge(`M${R - .5} 264V292Q${R - .5} 303.5 ${R - 12} 303.5H${L + 12}`)
        + spec(`M${L + 8} 266H${L + 18}L${L + 12} 300H${L + 2}Z`);
    }
    return svg(t, u, [158, 14, 338],
      '<g transform="translate(0 22)">' + back
      + cord(t, 'M60 300C58 272 62 253 72 253H141Q154 259 167 253H237Q250 259 263 253H330C338 253 340 274 334 298', 9, 0, [t.a, t.c])
      + front + '</g>');
  },

  phonestand(t, u) {
    const D = [40, -24], pt = ([x, y], k) => `${f(x + k * D[0])} ${f(y + k * D[1])}`;
    const B0 = [112, 286], T0 = [222, 90], R = [262, 292], H = [188, 150], L = [92.8, 275.2];
    const C = (s, k) => pt([B0[0] + s * (T0[0] - B0[0]), B0[1] + s * (T0[1] - B0[1])], k);
    const quad = (a, b, c, d) => `M${a}L${b}L${c}L${d}Z`;
    const plate = (d, fill) => p(d, t.b, ` transform="translate(4 3)" stroke="${t.b}" stroke-width="4" stroke-linejoin="round"`)
      + p(d, fill, ` stroke="${fill}" stroke-width="4" stroke-linejoin="round"`);
    const pin = c => `<circle cx="${c.split(' ')[0]}" cy="${c.split(' ')[1]}" r="7" fill="url(#${u}m)"/>${dot(...c.split(' '), 2.2, t.d)}`;
    return svg(t, u, [140, 15],
      p('M280 300L320 276V288L280 312Z', t.b) + p('M80 300H280V312H80Z', t.a)
      + p('M80 300L120 276H320L280 300Z', `url(#${u}b)`) + rim('M80 300L120 276H320') + edge('M80 312H280L320 288')
      + plate(quad(pt(R, .25), pt(H, .25), pt(H, .75), pt(R, .75)), `url(#${u}b)`)
      + `<path d="M${pt(R, .12)}L${pt(R, .88)}" stroke="url(#${u}m)" stroke-width="13" stroke-linecap="round"/>` + pin(pt(R, .12))
      + plate(quad(C(0, 0), C(1, 0), C(1, 1), C(0, 1)), `url(#${u}b)`)
      + p(quad(C(.12, .18), C(.78, .18), C(.78, .82), C(.12, .82)), t.d, ' opacity=".35"')
      + spec(quad(C(.5, 0), C(.62, 0), C(.5, 1), C(.38, 1)))
      + rim(`M${C(0, 0)}L${C(1, 0)}L${C(1, 1)}`) + edge(`M${C(1, 1)}L${C(0, 1)}`)
      + plate(quad(pt(B0, 0), pt(L, 0), pt(L, 1), pt(B0, 1)), `url(#${u}b)`) + rim(`M${pt(B0, 0)}L${pt(L, 0)}L${pt(L, 1)}`)
      + pin(pt(H, -.04)));
  },

  laptopstand(t, u) {
    // Two solid side rails (front foot 80,304 rising to 152,172), back legs, cross-bars, rubber pads; side 2 = +160 px.
    const side = dx => p(rr(140 + dx, 176, 13, 78, 5), `url(#${u}h)`)
      + p(`M${80 + dx} 292L${152 + dx} 172V188L${86 + dx} 304H${80 + dx}Z`, `url(#${u}b)`, ' stroke-linejoin="round"')
      + rim(`M${80.8 + dx} 291.5L${152 + dx} 173`, .22) + edge(`M${86 + dx} 303.5L${152 + dx} 188.5`)
      + p(rr(68 + dx, 302, 28, 8, 4), t.d) + p(rr(134 + dx, 251, 24, 8, 4), t.d)
      + [[101.6, 256], [134, 202]].map(([x, y]) => `<g transform="translate(${x + dx} ${y}) rotate(-59)">${p(rr(-10, -4.5, 20, 8, 4), t.d)}${rim('M-7 -4H7', .18, 1)}</g>`).join('');
    return svg(t, u, [140, 14, 334],
      cord(t, 'M146 246H306', 9) + cord(t, 'M146 192H306', 10) + cord(t, 'M90 282H250', 10)
      + side(0) + side(160)
      + p('M66 286L256 286L330 162L140 162ZM140 162L150 60H340L330 162', 'none',
        ' stroke="#fff" stroke-opacity=".2" stroke-width="1.6" stroke-linejoin="round"'));
  },

  ventmount(t, u) {
    return svg(t, u, [130, 14, 334],
      // Behind: vent clip prongs, clip block, ball joint. Middle: head, arms, foot. Front: phone outline, then grip lips over it.
      cord(t, 'M282 120L330 72', 10) + cord(t, 'M294 130L334 92', 10)
      + `<g transform="rotate(-42 296 104)">${p(rr(276, 92, 40, 24, 8), `url(#${u}b)`)}${rim('M276.8 110V100A7.2 7.2 0 0 1 284 92.8H308')}</g>`
      + cord(t, 'M222 165L276 124', 16) + dot(276, 124, 17, `url(#${u}m)`) + dot(270, 118, 4, '#fff', ' opacity=".5"')
      + p(rr(110, 178, 40, 22, 9), `url(#${u}b)`) + p(rr(234, 178, 40, 22, 9), `url(#${u}b)`)
      + p(rr(104, 140, 22, 100, 11), `url(#${u}b)`) + rim('M104.8 228V151A10.2 10.2 0 0 1 115 140.8')
      + p(rr(258, 140, 22, 100, 11), `url(#${u}b)`) + edge('M279.5 151V229A10.5 10.5 0 0 1 269 239.5')
      + p(rr(180, 240, 24, 56, 8), `url(#${u}b)`)
      + dot(198, 196, 58, t.b) + dot(192, 190, 58, `url(#${u}b)`)
      + rim('M137.5 209.8A58 58 0 0 1 211.8 135.5') + edge('M249.1 179.9A58 58 0 0 1 181.9 247.1')
      + ring(192, 190, 44, t.d, ' stroke-opacity=".5"') + dot(192, 190, 30, t.d, ' opacity=".55"')
      + ring(192, 190, 20, '#fff', ' stroke-opacity=".08" stroke-width="1.2"')
      + spec('M146 170Q174 136 220 138Q180 146 152 184Z', .09)
      + p(rr(127, 56, 130, 236, 22), '#fff', ' fill-opacity=".05" stroke="#fff" stroke-opacity=".32" stroke-width="2"')
      + p(rr(133, 62, 118, 224, 17), 'none', ' stroke="#fff" stroke-opacity=".12"')
      + p(rr(118, 148, 14, 84, 7), `url(#${u}b)`) + p(rr(127, 156, 4, 68, 2), t.d) + rim('M118.8 222V156A6.2 6.2 0 0 1 125 148.8')
      + p(rr(252, 148, 14, 84, 7), `url(#${u}b)`) + p(rr(253, 156, 4, 68, 2), t.d) + edge('M265.5 156V225A6.5 6.5 0 0 1 259 231.5')
      + p(rr(136, 278, 18, 32, 9), `url(#${u}b)`) + p(rr(230, 278, 18, 32, 9), `url(#${u}b)`)
      + p(rr(136, 292, 112, 18, 9), `url(#${u}b)`) + p(rr(152, 292, 80, 4, 2), t.d, ' opacity=".6"')
      + rim('M136.8 300V287A8.2 8.2 0 0 1 145 278.8') + edge('M247.5 286V301A9 9 0 0 1 239 309.5H145'));
  },

  clearcase(t, u) {
    const out = rr(130, 72, 140, 250, 30), cam = rr(146, 90, 62, 66, 18);
    const bump = (x, y, h) => p(rr(x, y, 8, h, 4), '#fff', ' fill-opacity=".1" stroke="#fff" stroke-opacity=".45"');
    const lens = (cx, cy) => ring(cx, cy, 10.5, '#fff', ' stroke-opacity=".3" stroke-width="1.5"');
    return svg(t, u, [95, 13, 336, .5],
      '<g transform="rotate(-9 200 197)">'
      + p(rr(138, 77, 140, 250, 30), '#fff', ' fill-opacity=".04" stroke="#fff" stroke-opacity=".2" stroke-width="1.5"')
      + bump(124, 118, 28) + bump(124, 154, 28) + bump(274, 132, 44)
      + p(out + cam, '#fff', ' fill-rule="evenodd" fill-opacity=".08"')
      + p(rr(137, 79, 126, 236, 24), 'none', ' stroke="#fff" stroke-opacity=".14"')
      + p(out, 'none', ' stroke="#fff" stroke-opacity=".32" stroke-width="2"')
      + rim('M130.8 292V102A29.2 29.2 0 0 1 160 72.8H240', .8, 2.4)
      + p('M269.5 110V292A29.5 29.5 0 0 1 240 321.5H180', 'none', ` stroke="${t.glow}" stroke-opacity=".4" stroke-width="1.6" stroke-linecap="round"`)
      + p(cam, 'none', ' stroke="#fff" stroke-opacity=".7" stroke-width="2"')
      + lens(163, 107) + lens(163, 139) + lens(191, 123)
      + spec('M164 312L246 80H258L184 312Z')
      + '</g>');
  },
};

// Twinlight Atelier — six hand-drawn procedural paintings.
// Each scene draws itself twice: once plain (the original) and once with a
// set of active difference ids (the twin). A difference is a small, honest
// change to one object: a colour, a missing bird, an open lid. The marker
// coordinates live beside the drawing code so they can never drift apart.

export const W = 800;
export const H = 600;

// ---- tiny drawing vocabulary -------------------------------------------
function circ(c, x, y, r, fill) { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
function ell(c, x, y, rx, ry, fill, rot = 0) {
  c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
}
function rect(c, x, y, w, h, fill) { c.fillStyle = fill; c.fillRect(x, y, w, h); }
function rrect(c, x, y, w, h, r, fill) {
  c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
}
function poly(c, pts, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); c.fill();
}
function line(c, x1, y1, x2, y2, stroke, w = 3) {
  c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
}
function ring(c, x, y, r, stroke, w = 3) {
  c.strokeStyle = stroke; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
function sky(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [at, col] of stops) g.addColorStop(at, col);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
function cloud(c, x, y, s, fill) {
  ell(c, x, y, 46 * s, 20 * s, fill);
  ell(c, x - 34 * s, y + 6 * s, 32 * s, 15 * s, fill);
  ell(c, x + 36 * s, y + 6 * s, 34 * s, 16 * s, fill);
  ell(c, x + 4 * s, y - 13 * s, 30 * s, 18 * s, fill);
}
function bird(c, x, y, s, stroke) {
  c.strokeStyle = stroke; c.lineWidth = 3 * s; c.lineCap = 'round';
  c.beginPath(); c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
  c.beginPath(); c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
}
function pine(c, x, y, s, dark, light) {
  rect(c, x - 5 * s, y - 26 * s, 10 * s, 28 * s, '#6b4a2f');
  for (let i = 0; i < 3; i++) {
    const w = (58 - i * 13) * s, top = y - (118 - i * 34) * s, bot = y - (34 - i * 30) * s;
    poly(c, [[x - w / 2, bot], [x + w / 2, bot], [x, top]], i % 2 ? light : dark);
  }
}
function star(c, x, y, r, fill) {
  c.fillStyle = fill; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fill();
}
function heart(c, x, y, s, fill) {
  c.fillStyle = fill; c.beginPath();
  c.moveTo(x, y + 10 * s);
  c.bezierCurveTo(x - 16 * s, y - 4 * s, x - 9 * s, y - 16 * s, x, y - 6 * s);
  c.bezierCurveTo(x + 9 * s, y - 16 * s, x + 16 * s, y - 4 * s, x, y + 10 * s);
  c.fill();
}
function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ell(c, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.72, r * 0.5, petal, a);
  }
  circ(c, x, y, r * 0.55, centre);
}
function cat(c, x, y, s, fur, opts = {}) {
  ell(c, x, y, 30 * s, 20 * s, fur);                       // body
  circ(c, x - 26 * s, y - 16 * s, 16 * s, fur);            // head
  poly(c, [[x - 40 * s, y - 26 * s], [x - 34 * s, y - 42 * s], [x - 26 * s, y - 28 * s]], fur);
  poly(c, [[x - 22 * s, y - 30 * s], [x - 14 * s, y - 44 * s], [x - 10 * s, y - 26 * s]], fur);
  c.strokeStyle = fur; c.lineWidth = 7 * s; c.lineCap = 'round';   // tail
  c.beginPath(); c.moveTo(x + 26 * s, y - 4 * s);
  c.quadraticCurveTo(x + 48 * s, y - 26 * s, x + 40 * s, y - 48 * s); c.stroke();
  if (opts.stripes) for (let i = 0; i < 3; i++)
    line(c, x + (34 + i * 4) * s, y - (30 + i * 7) * s, x + (44 + i * 2) * s, y - (26 + i * 7) * s, opts.stripes, 3.4 * s);
  circ(c, x - 31 * s, y - 18 * s, 2.4 * s, '#26203a');
  circ(c, x - 20 * s, y - 18 * s, 2.4 * s, '#26203a');
  ell(c, x - 25.5 * s, y - 11 * s, 2.6 * s, 1.8 * s, '#e58aa5');
  if (opts.bow) {                                          // bow on the ear
    poly(c, [[x - 14 * s, y - 40 * s], [x - 2 * s, y - 47 * s], [x - 3 * s, y - 33 * s]], '#e4572e');
    poly(c, [[x - 14 * s, y - 40 * s], [x - 24 * s, y - 48 * s], [x - 25 * s, y - 34 * s]], '#e4572e');
    circ(c, x - 14 * s, y - 40 * s, 3.4 * s, '#b23a1d');
  }
}

// =====================================================================
// 1 · HARBOR DAWN
// =====================================================================
function drawHarbor(c, D, t) {
  sky(c, [[0, '#8ec9e8'], [0.45, '#f7d9a8'], [0.72, '#f9b98a'], [1, '#f2a56b']]);
  // sun + its possible cloud hat
  circ(c, 648, 118, 52, '#ffd66e'); circ(c, 648, 118, 42, '#ffe49a');
  if (D.has('sun-hat')) cloud(c, 648, 84, 0.95, '#fff3e0');
  cloud(c, 300, 84, 1, 'rgba(255,246,230,0.95)');
  cloud(c, 500, 150, 0.7, 'rgba(255,240,220,0.9)');
  cloud(c, 96, 150, 0.65, 'rgba(255,240,220,0.85)');
  bird(c, 420, 96, 1, '#4a4a6a'); bird(c, 468, 122, 0.8, '#4a4a6a');
  if (!D.has('bird')) bird(c, 528, 82, 1.1, '#4a4a6a');
  bird(c, 372, 140, 0.65, '#5a5a7a');

  // distant headland + shore houses
  poly(c, [[210, 372], [330, 300], [470, 322], [560, 372]], '#7d9b8a');
  const houses = [[262, '#f4e3c2', '#c65b3f'], [322, '#fbeed3', '#7a9e7e'], [386, '#f6dcc0', '#b5524a'], [448, '#f4e3c2', '#5d7fa3']];
  houses.forEach(([x, wall, roof], i) => {
    rect(c, x, 330, 46, 42, wall);
    poly(c, [[x - 5, 332], [x + 51, 332], [x + 23, 306]], roof);
    rect(c, x + 17, 348, 12, 24, '#6b4a2f');
    const lit = i === 1 ? !D.has('window') : i % 2 === 0;
    rect(c, x + 6, 340, 10, 10, lit ? '#ffd66e' : '#8fa8b8');
    rect(c, x + 30, 340, 10, 10, i === 2 ? '#ffd66e' : '#8fa8b8');
  });

  // sea
  const sea = c.createLinearGradient(0, 372, 0, 600);
  sea.addColorStop(0, '#3f8ea6'); sea.addColorStop(1, '#256a84');
  c.fillStyle = sea; c.fillRect(0, 372, W, 228);
  c.strokeStyle = 'rgba(255,230,180,0.55)'; c.lineWidth = 3; c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const y = 392 + (i % 7) * 28, x = ((i * 173 + Math.sin(t * 0.7 + i) * 8) % 780) + 8;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + 34 + (i % 3) * 12, y); c.stroke();
  }
  ell(c, 648, 430, 66, 9, 'rgba(255,214,110,0.5)');
  ell(c, 648, 468, 46, 7, 'rgba(255,214,110,0.4)');
  ell(c, 648, 502, 30, 6, 'rgba(255,214,110,0.3)');

  // lighthouse on its rocks
  poly(c, [[38, 470], [96, 408], [196, 408], [238, 470], [210, 520], [66, 520]], '#6e6a7d');
  poly(c, [[70, 470], [120, 424], [180, 424], [204, 470]], '#847f96');
  const stripe = D.has('stripe') ? '#1b8a7a' : '#d84a35';
  poly(c, [[112, 416], [168, 416], [160, 210], [120, 210]], '#fdf6e9');
  poly(c, [[117, 352], [163, 352], [161, 306], [119, 306]], stripe);
  poly(c, [[120, 262], [160, 262], [158, 222], [122, 222]], stripe);
  rect(c, 132, 376, 16, 40, '#4a3a2f'); circ(c, 144, 398, 2.6, '#ffd66e');
  rect(c, 110, 196, 60, 14, '#4a4a5e');
  rect(c, 122, 162, 36, 34, '#ffe9a8'); ring(c, 140, 179, 11, '#f2b33d', 4);
  line(c, 122, 162, 122, 196, '#4a4a5e', 4); line(c, 158, 162, 158, 196, '#4a4a5e', 4);
  poly(c, [[112, 162], [168, 162], [140, 128]], '#d84a35');
  line(c, 140, 128, 140, 100, '#4a4a5e', 3.4);
  if (!D.has('flag')) poly(c, [[140, 100], [172, 108], [140, 117]], '#e4572e');
  else poly(c, [[140, 100], [172, 108], [140, 117]], '#1b8a7a');
  // light beam at dawn
  c.fillStyle = 'rgba(255,233,168,0.20)';
  poly(c, [[162, 172], [430, 128], [430, 216], [162, 190]], 'rgba(255,233,168,0.20)');

  // sailboat (sail colour is a difference)
  const bob = Math.sin(t * 1.1) * 3;
  line(c, 452, 452 + bob, 452, 352 + bob, '#5a4030', 5);
  poly(c, [[458, 358 + bob], [458, 446 + bob], [516, 446 + bob]], D.has('sail') ? '#f28c28' : '#fdf6e9');
  poly(c, [[446, 368 + bob], [446, 446 + bob], [402, 446 + bob]], '#f6dcc0');
  poly(c, [[392, 452 + bob], [528, 452 + bob], [504, 482 + bob], [414, 482 + bob]], '#a5523a');
  rect(c, 392, 446 + bob, 136, 8, '#7c3f2c');
  circ(c, 436, 466 + bob, 6, '#ffd66e'); circ(c, 466, 466 + bob, 6, '#ffd66e'); circ(c, 496, 466 + bob, 6, '#ffd66e');
  // little rowboat + buoy
  poly(c, [[596, 512], [692, 512], [672, 534], [614, 534]], '#5d7fa3');
  line(c, 640, 512, 676, 486, '#6b4a2f', 4);
  circ(c, 724, 470 + Math.sin(t * 1.4) * 3, 15, '#d84a35');
  rect(c, 709, 464 + Math.sin(t * 1.4) * 3, 30, 9, '#fdf6e9');
  circ(c, 724, 452 + Math.sin(t * 1.4) * 3, 5, '#f2b33d');

  // dock foreground, crates, cat
  rect(c, 0, 540, 470, 16, '#8a6544');
  for (let x = 8; x < 470; x += 44) rect(c, x, 540, 3, 16, '#75543a');
  rect(c, 30, 556, 14, 44, '#6b4a2f'); rect(c, 250, 556, 14, 44, '#6b4a2f'); rect(c, 430, 556, 14, 44, '#6b4a2f');
  rrect(c, 292, 492, 52, 48, 4, '#b98a5a'); line(c, 292, 516, 344, 516, '#96703f', 4);
  rrect(c, 300, 452, 44, 42, 4, D.has('crate') ? '#7a9e7e' : '#c99a68'); line(c, 300, 473, 344, 473, '#96703f', 4);
  ell(c, 322, 448, 20, 8, '#d8d3c3'); circ(c, 308, 442, 7, '#e8e2d2'); circ(c, 322, 438, 8, '#f2ecdc'); circ(c, 336, 442, 7, '#e8e2d2');
  // barrels + rope coil + lantern post
  rrect(c, 368, 494, 36, 46, 9, '#96683f'); line(c, 368, 508, 404, 508, '#6b4a2f', 4); line(c, 368, 526, 404, 526, '#6b4a2f', 4);
  ring(c, 150, 528, 17, '#d8c9a3', 6); ring(c, 150, 528, 9, '#c4b28a', 5);
  line(c, 196, 540, 196, 452, '#4a4a5e', 6); line(c, 196, 452, 226, 452, '#4a4a5e', 5);
  rrect(c, 214, 452, 24, 30, 4, '#4a4a5e'); rect(c, 219, 457, 14, 20, '#ffd66e');
  cat(c, 96, 522, 0.9, '#4a4258', { stripes: '#d8c9a3' });
}

// =====================================================================
// 2 · COZY KITCHEN
// =====================================================================
function drawKitchen(c, D, t) {
  sky(c, [[0, '#f3dfC0'], [1, '#e8cfa5']]);
  rect(c, 0, 470, W, 130, '#b98a5a');
  for (let x = 0; x < W; x += 92) line(c, x, 470, x - 30, 600, '#a1764c', 3);
  rect(c, 0, 462, W, 10, '#96703f');
  ell(c, 400, 548, 260, 34, '#c65b3f'); ell(c, 400, 548, 210, 25, '#d97a52'); ell(c, 400, 548, 150, 17, '#e8a87c');

  // window with morning view + curtains
  rrect(c, 70, 60, 250, 280, 10, '#fdf6e9');
  const wg = c.createLinearGradient(0, 76, 0, 324);
  wg.addColorStop(0, '#a8d8ea'); wg.addColorStop(1, '#f7d9a8');
  c.fillStyle = wg; c.fillRect(86, 76, 218, 248);
  circ(c, 252, 128, 30, '#ffd66e');
  cloud(c, 150, 120, 0.6, 'rgba(255,250,240,0.95)');
  poly(c, [[86, 324], [150, 252], [230, 286], [304, 240], [304, 324]], '#7a9e7e');
  pine(c, 128, 322, 0.75, '#3f6b4f', '#4f8262'); pine(c, 272, 324, 0.6, '#3f6b4f', '#4f8262');
  line(c, 195, 76, 195, 324, '#fdf6e9', 10); line(c, 86, 200, 304, 200, '#fdf6e9', 10);
  const curtain = D.has('curtain') ? '#1b8a7a' : '#d84a35';
  poly(c, [[70, 52], [128, 52], [112, 220], [78, 300], [70, 300]], curtain);
  poly(c, [[320, 52], [262, 52], [278, 220], [312, 300], [320, 300]], curtain);
  for (let i = 0; i < 4; i++) { circ(c, 94, 96 + i * 52, 6, 'rgba(255,246,230,0.65)'); circ(c, 296, 96 + i * 52, 6, 'rgba(255,246,230,0.65)'); }
  rect(c, 58, 336, 274, 14, '#c99a68');
  // plant on the sill (flower colour differs)
  poly(c, [[150, 336], [186, 336], [180, 306], [156, 306]], '#c65b3f');
  line(c, 168, 306, 168, 272, '#3f6b4f', 4);
  ell(c, 152, 288, 13, 7, '#4f8262', -0.6); ell(c, 184, 288, 13, 7, '#4f8262', 0.6);
  flower(c, 168, 262, 11, D.has('flower') ? '#8a6fc9' : '#e4572e', '#ffd66e');
  flower(c, 140, 282, 8, '#f2b33d', '#c65b3f'); flower(c, 196, 282, 8, '#e58aa5', '#fdf6e9');

  // wall clock (the time differs)
  circ(c, 470, 128, 56, '#fdf6e9'); ring(c, 470, 128, 56, '#6b4a2f', 8);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(c, 470 + Math.sin(a) * 44, 128 - Math.cos(a) * 44, i % 3 ? 2.4 : 4, '#6b4a2f');
  }
  const hourA = (D.has('clock') ? 10.15 : 7.15) / 12 * Math.PI * 2;
  const minA = (D.has('clock') ? 3 : 9) / 60 * Math.PI * 2;
  line(c, 470, 128, 470 + Math.sin(hourA) * 28, 128 - Math.cos(hourA) * 28, '#26203a', 7);
  line(c, 470, 128, 470 + Math.sin(minA) * 40, 128 - Math.cos(minA) * 40, '#26203a', 5);
  circ(c, 470, 128, 5, '#e4572e');

  // framed picture: sun vs moon
  rrect(c, 596, 66, 140, 110, 6, '#6b4a2f'); rect(c, 608, 78, 116, 86, D.has('picture') ? '#2e3a5e' : '#a8d8ea');
  if (D.has('picture')) {
    circ(c, 688, 108, 17, '#f6ecd2'); circ(c, 698, 102, 14, '#2e3a5e');
    star(c, 634, 98, 6, '#ffd66e'); star(c, 652, 128, 5, '#fdf6e9'); star(c, 716, 140, 5, '#ffd66e');
  } else {
    circ(c, 688, 108, 17, '#ffd66e'); cloud(c, 640, 116, 0.45, '#fffaf0');
  }
  poly(c, [[608, 164], [652, 126], [692, 148], [724, 130], [724, 164]], '#7a9e7e');

  // shelf with jars
  rect(c, 392, 238, 344, 12, '#96703f');
  const jars = [[420, '#e8a87c'], [472, '#bfe3da'], [524, '#f6dcc0'], [576, '#e58aa5'], [628, '#f2d492'], [680, '#c9d8b8']];
  jars.forEach(([x, col], i) => {
    rrect(c, x, 192 - (i % 2) * 12, 38, 46 + (i % 2) * 12, 7, col);
    rect(c, x + 4, 184 - (i % 2) * 12, 30, 10, '#6b4a2f');
    ell(c, x + 19, 218 - (i % 2) * 6, 11, 13, 'rgba(255,250,240,0.55)');
  });
  // hanging pans
  line(c, 420, 262, 420, 292, '#6b4a2f', 4); circ(c, 420, 322, 30, '#8a8a96'); circ(c, 420, 322, 22, '#a8a8b4');
  line(c, 500, 262, 500, 288, '#6b4a2f', 4); circ(c, 500, 314, 26, '#b5524a'); circ(c, 500, 314, 18, '#c96a5e');

  // counter + stove + kettle (kettle colour differs)
  rect(c, 470, 400, 330, 16, '#c99a68'); rect(c, 486, 416, 298, 58, '#7a9e7e');
  rect(c, 506, 428, 70, 36, '#6b8a6f'); rect(c, 596, 428, 70, 36, '#6b8a6f'); rect(c, 686, 428, 70, 36, '#6b8a6f');
  circ(c, 541, 446, 4, '#ffd66e'); circ(c, 631, 446, 4, '#ffd66e'); circ(c, 721, 446, 4, '#ffd66e');
  ell(c, 570, 398, 42, 7, '#4a4a5e'); ell(c, 690, 398, 42, 7, '#4a4a5e');
  const kettle = D.has('kettle') ? '#8a6fc9' : '#d84a35';
  poly(c, [[536, 398], [546, 352], [594, 352], [604, 398]], kettle);
  poly(c, [[604, 366], [632, 348], [636, 360], [606, 382]], kettle);
  c.strokeStyle = '#4a3a2f'; c.lineWidth = 6; c.beginPath(); c.arc(570, 350, 24, Math.PI, 0); c.stroke();
  circ(c, 570, 346, 7, '#4a3a2f');
  const steam = Math.sin(t * 2.2) * 3;
  c.strokeStyle = 'rgba(255,250,240,0.85)'; c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(634, 342); c.quadraticCurveTo(628 + steam, 322, 638, 304); c.stroke();
  // pot with lid ajar
  rrect(c, 648, 356, 84, 42, 8, '#5d7fa3'); ell(c, 690, 356, 42, 9, '#7a9ec0');
  circ(c, 690, 348, 7, '#4a3a2f');

  // table, fruit bowl (one apple goes missing), mug (stripes differ), cat
  rect(c, 90, 430, 330, 16, '#96703f');
  rect(c, 116, 446, 14, 78, '#7c5a36'); rect(c, 380, 446, 14, 78, '#7c5a36');
  rect(c, 90, 430, 330, 6, '#b98a5a');
  ell(c, 215, 424, 74, 16, '#1b8a7a'); ell(c, 215, 418, 74, 14, '#23a894');
  circ(c, 172, 402, 19, '#f28c28'); circ(c, 208, 392, 20, '#d84a35'); circ(c, 244, 402, 19, '#f2b33d');
  circ(c, 190, 380, 17, '#e4572e');
  if (!D.has('apple')) circ(c, 228, 378, 17, '#7a9e7e');
  line(c, 208, 374, 212, 362, '#6b4a2f', 3.4); ell(c, 220, 362, 8, 4.4, '#4f8262', 0.5);
  // mug
  rrect(c, 322, 388, 46, 42, 7, '#fdf6e9');
  if (!D.has('mug')) { rect(c, 322, 398, 46, 7, '#e4572e'); rect(c, 322, 414, 46, 7, '#1b8a7a'); }
  else { rect(c, 322, 398, 46, 7, '#8a6fc9'); rect(c, 322, 414, 46, 7, '#f2b33d'); }
  c.strokeStyle = '#fdf6e9'; c.lineWidth = 7; c.beginPath(); c.arc(376, 409, 14, -1.2, 1.2); c.stroke();
  ell(c, 345, 390, 21, 5, '#6b4a2f');
  // teapot + croissant plate
  ell(c, 120, 408, 30, 22, '#f2b33d'); poly(c, [[92, 402], [70, 390], [74, 404], [94, 416]], '#f2b33d');
  circ(c, 120, 384, 6, '#c65b3f');
  ell(c, 282, 426, 34, 8, '#fdf6e9');
  c.strokeStyle = '#d89a4e'; c.lineWidth = 11; c.beginPath(); c.arc(282, 420, 18, Math.PI * 0.15, Math.PI * 0.85, true); c.stroke();
  // chair + cat with (or without) her bow
  rect(c, 596, 452, 86, 12, '#96703f'); rect(c, 604, 464, 12, 60, '#7c5a36'); rect(c, 662, 464, 12, 60, '#7c5a36');
  rect(c, 596, 372, 12, 84, '#96703f'); rect(c, 596, 386, 74, 10, '#b98a5a'); rect(c, 596, 414, 74, 10, '#b98a5a');
  cat(c, 648, 436, 1, '#e8a87c', { bow: !D.has('bow'), stripes: '#c65b3f' });
}

// =====================================================================
// 3 · FOREST CAMP
// =====================================================================
function drawCamp(c, D, t) {
  sky(c, [[0, '#1d2440'], [0.55, '#33406e'], [1, '#4a5a8a']]);
  // stars (one extra in the twin)
  const stars = [[60, 60], [150, 110], [240, 48], [330, 92], [430, 56], [520, 120], [610, 44], [700, 96], [756, 160], [110, 180], [660, 190], [380, 150]];
  stars.forEach(([x, y], i) => star(c, x, y, i % 3 ? 4 : 6, i % 2 ? '#fdf6e9' : '#ffd66e'));
  if (D.has('star')) star(c, 472, 196, 9, '#ffd66e');
  // moon (phase differs)
  circ(c, 688, 92, 40, '#f6ecd2');
  if (D.has('moon')) circ(c, 706, 80, 34, '#232c4e');
  else { circ(c, 676, 82, 6, '#e3d5b8'); circ(c, 698, 104, 8, '#e3d5b8'); circ(c, 686, 96, 4, '#e3d5b8'); }
  cloud(c, 200, 130, 0.8, 'rgba(90,104,150,0.75)');
  cloud(c, 560, 160, 0.6, 'rgba(90,104,150,0.65)');

  // far treeline + ground
  for (let x = -10; x < 820; x += 54) pine(c, x + (x % 3) * 7, 392, 1.25, '#26355c', '#2e4068');
  rect(c, 0, 386, W, 214, '#2f4a3a');
  ell(c, 400, 470, 430, 92, '#37563f');
  ell(c, 400, 520, 330, 70, '#3f6347');
  for (let i = 0; i < 40; i++) {
    const x = (i * 197) % 790 + 6, y = 430 + ((i * 89) % 150);
    line(c, x, y, x - 3, y - 11, '#4f8262', 2.6); line(c, x + 5, y, x + 8, y - 9, '#4f8262', 2.6);
  }
  pine(c, 66, 470, 1.9, '#1f3a2c', '#2a4d38');
  pine(c, 742, 478, 2.05, '#1f3a2c', '#2a4d38');
  pine(c, 150, 440, 1.35, '#24422f', '#2f563d');

  // owl on a branch (eyes shut in the twin)
  line(c, 648, 330, 782, 306, '#4a3524', 11);
  ell(c, 706, 282, 27, 34, '#8a6a4a'); ell(c, 706, 292, 18, 24, '#d8c3a3');
  circ(c, 706, 252, 22, '#9a7a56');
  poly(c, [[688, 238], [692, 220], [700, 236]], '#8a6a4a');
  poly(c, [[724, 238], [720, 220], [712, 236]], '#8a6a4a');
  circ(c, 697, 252, 9, '#fdf6e9'); circ(c, 715, 252, 9, '#fdf6e9');
  if (D.has('owl')) { line(c, 690, 252, 704, 252, '#26203a', 3.4); line(c, 708, 252, 722, 252, '#26203a', 3.4); }
  else { circ(c, 697, 252, 4.4, '#26203a'); circ(c, 715, 252, 4.4, '#26203a'); }
  poly(c, [[701, 260], [711, 260], [706, 268]], '#f2b33d');
  line(c, 694, 314, 694, 324, '#f2b33d', 4); line(c, 718, 314, 718, 324, '#f2b33d', 4);

  // tent (door flap colour differs)
  poly(c, [[120, 500], [268, 352], [416, 500]], '#e07840');
  poly(c, [[268, 352], [416, 500], [330, 500]], '#c65f2e');
  poly(c, [[216, 500], [268, 408], [320, 500]], D.has('tent') ? '#1b8a7a' : '#7c3f2c');
  poly(c, [[268, 408], [320, 500], [286, 500]], D.has('tent') ? '#14685c' : '#5f2f20');
  line(c, 268, 352, 268, 330, '#6b4a2f', 5);
  poly(c, [[268, 330], [300, 338], [268, 347]], '#ffd66e');
  line(c, 120, 500, 84, 528, '#d8c9a3', 3); line(c, 416, 500, 452, 528, '#d8c9a3', 3);
  circ(c, 84, 530, 5, '#d8c9a3'); circ(c, 452, 530, 5, '#d8c9a3');
  // string of pennants tent -> pine
  c.strokeStyle = 'rgba(253,246,233,0.7)'; c.lineWidth = 2.4;
  c.beginPath(); c.moveTo(150, 420); c.quadraticCurveTo(90, 448, 58, 402); c.stroke();
  ['#e4572e', '#ffd66e', '#1b8a7a', '#e58aa5'].forEach((col, i) => {
    const x = 132 - i * 22, y = 430 - i * 6;
    poly(c, [[x, y], [x + 15, y + 3], [x + 6, y + 17]], col);
  });

  // campfire (marshmallow stick appears in the twin)
  ell(c, 540, 516, 88, 20, '#5a4a3a');
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI; circ(c, 540 + Math.cos(a) * 76, 516 - Math.sin(a) * 13, 11, i % 2 ? '#7d7a8a' : '#948fa3'); }
  line(c, 492, 516, 588, 500, '#6b4a2f', 13); line(c, 588, 516, 492, 500, '#7c5a36', 13);
  const fl = 1 + Math.sin(t * 6) * 0.05;
  poly(c, [[540, 402 * fl + 60], [576, 500], [504, 500]], '#e4572e');
  poly(c, [[540, 436 * fl + 36], [564, 500], [516, 500]], '#f28c28');
  poly(c, [[540, 466], [554, 500], [526, 500]], '#ffd66e');
  circ(c, 512, 448 + Math.sin(t * 3) * 5, 3.4, '#ffd66e');
  circ(c, 566, 428 + Math.cos(t * 2.6) * 5, 3, '#f2b33d');
  circ(c, 540, 404 + Math.sin(t * 3.7) * 6, 2.6, '#ffe49a');
  if (D.has('mallow')) {
    line(c, 636, 540, 566, 462, '#d8c9a3', 4);
    rrect(c, 548, 440, 26, 22, 8, '#fdf6e9');
  }
  // log seats, backpack (colour differs), lantern (lit or dark)
  rrect(c, 408, 522, 96, 26, 12, '#7c5a36'); ell(c, 504, 535, 12, 13, '#c99a68'); ell(c, 504, 535, 6, 7, '#a1764c');
  rrect(c, 636, 500, 52, 62, 14, D.has('pack') ? '#8a6fc9' : '#b5524a');
  rrect(c, 646, 522, 32, 30, 8, D.has('pack') ? '#6f56a8' : '#96423c');
  rrect(c, 646, 490, 32, 18, 8, '#6b4a2f');
  line(c, 452, 522, 452, 478, '#4a3524', 5);
  rrect(c, 438, 446, 28, 34, 5, '#4a4a5e');
  rect(c, 443, 452, 18, 22, D.has('lantern') ? '#5a5a72' : '#ffd66e');
  if (!D.has('lantern')) ell(c, 452, 463, 42, 34, 'rgba(255,214,110,0.18)');
  // mushrooms (spots differ), fireflies, guitar against log
  const shroom = (x, y, s, spots) => {
    rect(c, x - 6 * s, y - 20 * s, 12 * s, 20 * s, '#f2e6d2');
    c.fillStyle = '#d84a35'; c.beginPath(); c.arc(x, y - 18 * s, 22 * s, Math.PI, 0); c.fill();
    for (let i = 0; i < spots; i++) circ(c, x - 12 * s + i * 11 * s, y - (28 - (i % 2) * 7) * s, 3.6 * s, '#fdf6e9');
  };
  shroom(196, 566, 1, D.has('shroom') ? 1 : 4);
  shroom(240, 576, 0.7, 3); shroom(706, 572, 0.85, 3);
  [[300, 300], [360, 352], [620, 380], [250, 250]].forEach(([x, y], i) =>
    circ(c, x + Math.sin(t * 1.3 + i * 2) * 7, y + Math.cos(t * 1.7 + i) * 5, 3.2, 'rgba(255,230,150,0.9)'));
  ell(c, 344, 540, 26, 30, '#c98a4e', 0.4); circ(c, 338, 532, 11, '#6b4a2f');
  line(c, 356, 518, 392, 472, '#8a5a30', 9); rect(c, 386, 458, 16, 20, '#6b4a2f');
}

// =====================================================================
// 4 · ROOFTOP GARDEN
// =====================================================================
function drawRoof(c, D, t) {
  sky(c, [[0, '#7ec3e8'], [0.6, '#bfe6f2'], [1, '#f7e3bc']]);
  circ(c, 96, 88, 40, '#ffd66e'); circ(c, 96, 88, 31, '#ffe49a');
  cloud(c, 300, 82, 0.9, 'rgba(255,252,246,0.95)');
  cloud(c, 620, 118, 0.75, 'rgba(255,252,246,0.92)');
  bird(c, 470, 70, 0.9, '#4a5a7a'); bird(c, 516, 96, 0.7, '#4a5a7a');

  // skyline (one lit window differs)
  const towers = [[-10, 190, 96, '#8fa3bd'], [92, 140, 78, '#7d92b0'], [176, 216, 88, '#9db1c8'],
    [520, 168, 84, '#8fa3bd'], [610, 126, 76, '#7d92b0'], [692, 198, 118, '#9db1c8']];
  towers.forEach(([x, y, w, col], ti) => {
    rect(c, x, y, w, 420 - y, col);
    for (let wy = y + 18; wy < 402; wy += 34)
      for (let wx = x + 12; wx < x + w - 16; wx += 26) {
        let lit = (wx * 7 + wy * 3 + ti) % 5 === 0;
        if (ti === 4 && wx === 622 && wy === 178) lit = !D.has('window');
        rect(c, wx, wy, 15, 20, lit ? '#ffd66e' : 'rgba(240,248,255,0.75)');
      }
  });
  rect(c, 628, 104, 8, 24, '#5a6a82'); circ(c, 632, 100, 5, '#d84a35');
  // water tower
  poly(c, [[330, 250], [402, 250], [390, 330], [342, 330]], '#a5764e');
  poly(c, [[322, 252], [410, 252], [366, 214]], '#7c5a36');
  line(c, 346, 330, 338, 392, '#6b4a2f', 6); line(c, 386, 330, 394, 392, '#6b4a2f', 6);

  // rooftop deck
  rect(c, 0, 420, W, 180, '#c98a68');
  for (let y = 448; y < 600; y += 30) line(c, 0, y, W, y, '#b57655', 3);
  for (let x = 40; x < W; x += 120) line(c, x, 420, x - 16, 600, '#b57655', 2.4);
  rect(c, 0, 408, W, 14, '#8a6544');
  // railing
  for (let x = 14; x < W; x += 46) rect(c, x, 356, 6, 54, '#4a5a6a');
  rect(c, 0, 350, W, 8, '#5a6a7a');

  // string lights (one bulb goes dark)
  const bulbCols = ['#ffd66e', '#e58aa5', '#7fd8c9', '#f2b33d', '#e4572e'];
  c.strokeStyle = 'rgba(38,32,58,0.75)'; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(20, 196); c.quadraticCurveTo(400, 292, 780, 196); c.stroke();
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, x = 20 + u * 760;
    const y = (1 - u) * (1 - u) * 196 + 2 * (1 - u) * u * 292 + u * u * 196;
    line(c, x, y, x, y + 12, '#26203a', 2.4);
    const dark = D.has('bulb') && i === 8;
    circ(c, x, y + 21, 9, dark ? '#8a8a96' : bulbCols[i % 5]);
    if (!dark) circ(c, x - 3, y + 18, 3, 'rgba(255,255,255,0.75)');
  }
  line(c, 20, 420, 20, 196, '#6b4a2f', 7); line(c, 780, 420, 780, 196, '#6b4a2f', 7);

  // planters: tomatoes (count differs), herbs, sunflowers (face differs)
  const planter = (x, w) => { rrect(c, x, 486, w, 56, 8, '#a5523a'); rect(c, x, 486, w, 12, '#8a4230'); };
  planter(56, 210);
  for (let i = 0; i < 5; i++) {
    const x = 86 + i * 42;
    line(c, x, 492, x + (i % 2 ? 8 : -8), 420, '#3f6b4f', 5);
    ell(c, x - 14, 448, 16, 8, '#4f8262', -0.6); ell(c, x + 14, 436, 16, 8, '#5d926e', 0.6);
    ell(c, x, 466, 15, 8, '#4f8262', 0.2);
  }
  circ(c, 94, 452, 13, '#d84a35'); circ(c, 140, 430, 13, '#e4572e'); circ(c, 226, 446, 13, '#d84a35');
  if (!D.has('tomato')) circ(c, 182, 458, 13, '#e4572e');
  circ(c, 118, 476, 11, '#f28c28');
  planter(534, 210);
  for (let i = 0; i < 6; i++) {
    const x = 562 + i * 34;
    line(c, x, 492, x, 448, '#3f6b4f', 4);
    ell(c, x - 10, 462, 12, 6.4, '#5d926e', -0.7); ell(c, x + 10, 456, 12, 6.4, '#4f8262', 0.7);
    flower(c, x, 440, 8, ['#e58aa5', '#f2b33d', '#8a6fc9'][i % 3], '#fdf6e9');
  }
  // sunflower pair
  const sunflower = (x, face) => {
    line(c, x, 500, x, 372, '#3f6b4f', 7);
    ell(c, x - 22, 448, 20, 9, '#4f8262', -0.6); ell(c, x + 22, 424, 20, 9, '#5d926e', 0.6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ell(c, x + Math.cos(a) * 34, 340 + Math.sin(a) * 34, 17, 9, '#f2b33d', a);
    }
    circ(c, x, 340, 27, '#7c4a21');
    for (let i = 0; i < 14; i++) circ(c, x - 16 + (i % 5) * 8, 326 + Math.floor(i / 5) * 13, 2.4, '#5f3717');
    if (face) {
      circ(c, x - 9, 334, 3.6, '#fdf6e9'); circ(c, x + 9, 334, 3.6, '#fdf6e9');
      c.strokeStyle = '#fdf6e9'; c.lineWidth = 3.4;
      c.beginPath(); c.arc(x, 342, 11, 0.25, Math.PI - 0.25); c.stroke();
    }
  };
  sunflower(330, false);
  sunflower(470, D.has('sunflower'));

  // watering can (colour differs), bench, pigeon with (or without) a hat
  const can = D.has('can') ? '#e4572e' : '#1b8a7a';
  rrect(c, 356, 512, 66, 48, 10, can);
  poly(c, [[422, 524], [466, 500], [474, 512], [424, 544]], can);
  ell(c, 476, 504, 12, 8, can, 0.7);
  c.strokeStyle = can; c.lineWidth = 8; c.beginPath(); c.arc(389, 512, 26, Math.PI, 0); c.stroke();
  ell(c, 389, 514, 26, 6, 'rgba(38,32,58,0.25)');
  rect(c, 96, 560, 190, 12, '#7c5a36'); rect(c, 110, 572, 12, 26, '#6b4a2f'); rect(c, 260, 572, 12, 26, '#6b4a2f');
  rect(c, 96, 522, 190, 10, '#8a6544'); rect(c, 96, 540, 190, 10, '#8a6544');
  // pigeon
  const px = 640, py = 580;
  ell(c, px, py, 30, 20, '#9aa5b8'); ell(c, px - 6, py + 4, 20, 13, '#b8c2d4');
  circ(c, px + 26, py - 18, 14, '#7d92b0');
  poly(c, [[px + 38, py - 20], [px + 52, py - 15], [px + 38, py - 11]], '#f2b33d');
  circ(c, px + 29, py - 21, 3, '#26203a');
  poly(c, [[px - 28, py - 6], [px - 56, py - 20], [px - 50, py + 4]], '#7d92b0');
  line(c, px - 4, py + 19, px - 4, py + 30, '#e4572e', 3.4); line(c, px + 10, py + 19, px + 10, py + 30, '#e4572e', 3.4);
  if (!D.has('hat')) {
    ell(c, px + 26, py - 31, 17, 5, '#26203a'); rect(c, px + 15, py - 48, 22, 18, '#26203a');
    rect(c, px + 15, py - 36, 22, 6, '#e4572e');
  }
  // bee (a second bee joins in the twin) + butterfly
  const bee = (x, y) => {
    ell(c, x, y, 13, 9, '#f2b33d');
    rect(c, x - 4, y - 8, 5, 16, '#26203a'); rect(c, x + 4, y - 7, 4, 14, '#26203a');
    ell(c, x - 2, y - 13, 9, 5, 'rgba(255,255,255,0.8)', -0.5);
    ell(c, x + 7, y - 12, 8, 4.6, 'rgba(255,255,255,0.65)', 0.5);
  };
  bee(560 + Math.sin(t * 2) * 6, 398 + Math.cos(t * 2.7) * 5);
  if (D.has('bee')) bee(238, 398);
  const bx = 150 + Math.sin(t * 1.4) * 8, by = 330 + Math.cos(t * 1.9) * 6;
  ell(c, bx - 13, by, 14, 9, '#8a6fc9', -0.5); ell(c, bx + 13, by, 14, 9, '#a58ad8', 0.5);
  ell(c, bx, by + 2, 4, 12, '#4a3a5e');
}

// =====================================================================
// 5 · CORAL REEF
// =====================================================================
function drawReef(c, D, t) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#3fb6c9'); g.addColorStop(0.55, '#1e7fa8'); g.addColorStop(1, '#14597e');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,230,0.13)';
  poly(c, [[120, 0], [220, 0], [330, 470], [190, 470]], 'rgba(255,255,230,0.13)');
  poly(c, [[470, 0], [540, 0], [620, 470], [520, 470]], 'rgba(255,255,230,0.10)');
  ell(c, 400, 596, 470, 96, '#e8d9ae'); ell(c, 400, 600, 380, 76, '#f2e4bc');
  for (let i = 0; i < 26; i++) circ(c, (i * 173) % 790 + 6, 528 + ((i * 61) % 58), 3 + (i % 3), 'rgba(190,165,110,0.7)');

  const fish = (x, y, s, body, stripeCol, flip = 1) => {
    ell(c, x, y, 34 * s, 19 * s, body);
    poly(c, [[x - 30 * s * flip, y], [x - 56 * s * flip, y - 20 * s], [x - 56 * s * flip, y + 20 * s]], body);
    poly(c, [[x - 4 * s, y - 16 * s], [x + 12 * s, y - 30 * s], [x + 16 * s, y - 13 * s]], stripeCol);
    ell(c, x + 8 * s * flip, y, 8 * s, 17 * s, stripeCol);
    ell(c, x - 12 * s * flip, y, 6 * s, 15 * s, stripeCol);
    circ(c, x + 22 * s * flip, y - 4 * s, 4 * s, '#173a4d');
    ell(c, x + 2 * s, y + 9 * s, 11 * s, 6 * s, stripeCol, 0.5 * flip);
  };
  // hero clownfish: its stripes turn purple in the twin
  fish(250 + Math.sin(t * 0.9) * 5, 210, 1.25, '#f28c28', D.has('fish') ? '#8a6fc9' : '#fdf6e9');
  fish(560, 150, 0.85, '#f2b33d', '#e4572e', -1);
  fish(640, 250, 0.7, '#e58aa5', '#fdf6e9', -1);
  fish(120, 330, 0.75, '#7fd8c9', '#1b8a7a');
  fish(430, 320, 0.6, '#a58ad8', '#fdf6e9');
  // school of minnows
  for (let i = 0; i < 7; i++)
    fish(330 + (i % 4) * 44 + Math.sin(t + i) * 3, 96 + Math.floor(i / 4) * 36, 0.34, '#cfe8f2', '#8fc3d8');

  // turtle (shell spots differ)
  const tx = 610 + Math.sin(t * 0.6) * 6, ty = 392;
  ell(c, tx - 62, ty + 22, 26, 12, '#5d926e', 0.7);
  ell(c, tx + 58, ty + 26, 26, 12, '#5d926e', -0.7);
  ell(c, tx + 66, ty - 24, 22, 10, '#6fa37e', -0.6);
  circ(c, tx + 92, ty - 8, 19, '#7ab088');
  circ(c, tx + 98, ty - 13, 3.6, '#173a4d');
  c.strokeStyle = '#3f6b4f'; c.lineWidth = 3;
  c.beginPath(); c.arc(tx + 96, ty - 2, 7, 0.3, 1.7); c.stroke();
  ell(c, tx, ty, 76, 48, '#4f8262');
  ell(c, tx, ty - 6, 62, 38, '#5d926e');
  const spots = D.has('turtle') ? 2 : 6;
  [[-34, -16], [0, -26], [34, -14], [-20, 8], [18, 6], [0, -4]].slice(0, spots)
    .forEach(([dx, dy]) => ell(c, tx + dx, ty + dy, 13, 10, '#3f6b4f'));
  ring(c, tx, ty - 6, 40, 'rgba(38,80,55,0.55)', 3);

  // seahorse (colour differs)
  const sh = D.has('seahorse') ? '#e4572e' : '#f2b33d';
  const sx = 112, sy = 452;
  c.strokeStyle = sh; c.lineWidth = 17; c.lineCap = 'round';
  c.beginPath(); c.moveTo(sx, sy - 66);
  c.quadraticCurveTo(sx + 30, sy - 30, sx + 12, sy + 6);
  c.quadraticCurveTo(sx - 4, sy + 34, sx + 18, sy + 44); c.stroke();
  circ(c, sx + 4, sy - 74, 16, sh);
  poly(c, [[sx + 16, sy - 80], [sx + 42, sy - 72], [sx + 16, sy - 64]], sh);
  circ(c, sx + 8, sy - 78, 3.4, '#173a4d');
  poly(c, [[sx - 8, sy - 88], [sx - 2, sy - 106], [sx + 6, sy - 88]], sh);
  ell(c, sx - 14, sy - 34, 15, 8, 'rgba(255,255,255,0.55)', -0.7);
  ell(c, sx + 8, sy + 2, 13, 17, 'rgba(255,246,230,0.5)');

  // corals + anemone (one coral branch changes colour)
  const coral = (x, y, s, col) => {
    c.strokeStyle = col; c.lineCap = 'round';
    const branch = (bx, by, a, len, w) => {
      if (len < 12) { circ(c, bx, by, w * 0.9, col); return; }
      const ex = bx + Math.cos(a) * len, ey = by + Math.sin(a) * len;
      c.lineWidth = w; c.beginPath(); c.moveTo(bx, by); c.lineTo(ex, ey); c.stroke();
      branch(ex, ey, a - 0.42, len * 0.72, w * 0.72);
      branch(ex, ey, a + 0.38, len * 0.72, w * 0.72);
    };
    branch(x, y, -Math.PI / 2, 44 * s, 11 * s);
  };
  coral(196, 548, 1.15, '#e58aa5');
  coral(700, 552, 1, D.has('coral') ? '#7fd8c9' : '#f28c28');
  coral(330, 562, 0.8, '#a58ad8');
  for (let i = 0; i < 9; i++) {
    const x = 452 + (i - 4) * 13;
    c.strokeStyle = '#e4572e'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 548); c.quadraticCurveTo(x + Math.sin(t * 2 + i) * 6, 516, x + Math.sin(t * 2 + i) * 10, 498); c.stroke();
    circ(c, x + Math.sin(t * 2 + i) * 10, 496, 5, '#f2b33d');
  }
  ell(c, 452, 552, 62, 14, '#c65b3f');
  // seaweed
  for (const [x, hgt] of [[52, 170], [76, 130], [748, 190], [388, 120]]) {
    c.strokeStyle = '#2e7d5b'; c.lineWidth = 11; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, 566);
    c.quadraticCurveTo(x + 22, 566 - hgt * 0.5, x + Math.sin(t * 1.2 + x) * 12, 566 - hgt); c.stroke();
    c.strokeStyle = '#3f9e72'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(x + 14, 566);
    c.quadraticCurveTo(x - 6, 566 - hgt * 0.4, x + 8 + Math.cos(t * 1.4 + x) * 9, 566 - hgt * 0.78); c.stroke();
  }

  // treasure chest (lid open with gems in the twin)
  rrect(c, 238, 500, 104, 58, 8, '#7c4a21');
  rect(c, 238, 522, 104, 9, '#5f3717');
  rect(c, 282, 500, 16, 58, '#f2b33d');
  if (D.has('chest')) {
    poly(c, [[238, 500], [246, 452], [340, 446], [342, 500]], '#8a5a30');
    circ(c, 262, 492, 11, '#ffd66e'); circ(c, 290, 486, 12, '#ffe49a'); circ(c, 318, 492, 11, '#ffd66e');
    star(c, 276, 478, 9, '#e58aa5'); star(c, 306, 474, 8, '#7fd8c9');
  } else {
    c.fillStyle = '#8a5a30'; c.beginPath(); c.arc(290, 502, 52, Math.PI, 0); c.fill();
    rect(c, 282, 452, 16, 50, '#f2b33d');
  }
  rrect(c, 278, 514, 24, 26, 5, '#ffd66e'); circ(c, 290, 526, 5, '#7c4a21');
  circ(c, 222, 552, 10, '#ffd66e'); circ(c, 356, 556, 9, '#ffe49a'); circ(c, 368, 544, 7, '#ffd66e');

  // clam with pearl (pearl appears in the twin), starfish (arm count), crab
  ell(c, 560, 548, 46, 20, '#c9a8d8');
  c.fillStyle = '#b28fc4'; c.beginPath(); c.ellipse(560, 540, 46, 24, 0, Math.PI, 0); c.fill();
  for (let i = -2; i <= 2; i++) line(c, 560, 540, 560 + i * 20, 520, 'rgba(120,90,150,0.6)', 3);
  if (D.has('pearl')) { circ(c, 560, 534, 13, '#fdf6e9'); circ(c, 555, 529, 4.4, '#ffffff'); }
  const starfish = (x, y, arms) => {
    for (let i = 0; i < arms; i++) {
      const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
      ell(c, x + Math.cos(a) * 20, y + Math.sin(a) * 15, 17, 8.4, '#f28c28', a);
    }
    circ(c, x, y, 12, '#f6a04e');
    circ(c, x - 4, y - 3, 2.2, '#c65b3f'); circ(c, x + 5, y + 2, 2.2, '#c65b3f');
  };
  starfish(150, 540, D.has('starfish') ? 4 : 5);
  // crab
  const cx = 664, cy = 520;
  ell(c, cx, cy, 30, 19, '#d84a35');
  circ(c, cx - 10, cy - 20, 6, '#fdf6e9'); circ(c, cx + 10, cy - 20, 6, '#fdf6e9');
  circ(c, cx - 10, cy - 21, 3, '#173a4d'); circ(c, cx + 10, cy - 21, 3, '#173a4d');
  circ(c, cx - 42, cy - 14, 14, '#e4572e'); circ(c, cx + 42, cy - 14, 14, '#e4572e');
  poly(c, [[cx - 52, cy - 24], [cx - 38, cy - 16], [cx - 54, cy - 8]], '#fdf6e9');
  poly(c, [[cx + 52, cy - 24], [cx + 38, cy - 16], [cx + 54, cy - 8]], '#fdf6e9');
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    line(c, cx + s * 26, cy + 8 + i * 5, cx + s * 48, cy + 20 + i * 6, '#b23a1d', 5);

  // bubbles (a cluster grows in the twin)
  const bubble = (x, y, r) => { ring(c, x, y, r, 'rgba(240,252,255,0.85)', 2.4); circ(c, x - r * 0.35, y - r * 0.35, r * 0.28, 'rgba(255,255,255,0.9)'); };
  const rise = (t * 26) % 90;
  bubble(322, 300 - rise * 0.4, 9); bubble(342, 262 - rise * 0.4, 7); bubble(330, 226 - rise * 0.4, 11);
  bubble(688, 330 - rise * 0.3, 8); bubble(706, 296 - rise * 0.3, 6);
  if (D.has('bubbles')) { bubble(150, 196, 12); bubble(176, 168, 9); bubble(146, 140, 14); bubble(180, 118, 8); }
  else bubble(150, 196, 7);
}

// =====================================================================
// 6 · WINTER MARKET
// =====================================================================
function drawMarket(c, D, t) {
  sky(c, [[0, '#2e3a5e'], [0.5, '#5a6a9a'], [1, '#a8b8d8']]);
  [[70, 60], [190, 110], [330, 52], [470, 96], [600, 48], [720, 120], [140, 170], [540, 160]]
    .forEach(([x, y], i) => star(c, x, y, i % 2 ? 4 : 6, '#fdf6e9'));
  circ(c, 716, 76, 34, '#f6ecd2'); circ(c, 704, 66, 6, '#e3d5b8'); circ(c, 726, 88, 7, '#e3d5b8');
  // rooftops behind
  const roofs = [[-20, 300, 170], [150, 262, 150], [520, 276, 160], [668, 306, 160]];
  roofs.forEach(([x, y, w]) => {
    rect(c, x, y, w, 200, '#46587e');
    poly(c, [[x - 8, y], [x + w + 8, y], [x + w / 2, y - 62]], '#39496c');
    poly(c, [[x - 8, y], [x + w + 8, y], [x + w / 2, y - 62]], 'rgba(255,255,255,0.0)');
    c.strokeStyle = '#eef3fb'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 4, y - 2); c.lineTo(x + w / 2, y - 60); c.lineTo(x + w + 4, y - 2); c.stroke();
    for (let wy = y + 26; wy < y + 130; wy += 44)
      for (let wx = x + 20; wx < x + w - 24; wx += 42)
        rect(c, wx, wy, 20, 26, (wx + wy) % 3 ? '#ffd66e' : '#8fa8c8');
  });
  rect(c, 0, 462, W, 138, '#eef3fb');
  ell(c, 180, 540, 240, 44, '#ffffff'); ell(c, 640, 556, 260, 40, '#f6f9fd');
  for (let i = 0; i < 34; i++) circ(c, (i * 149 + Math.sin(t + i) * 4) % 800, ((i * 97 + t * 22) % 560) + 8, 2.6 + (i % 3), 'rgba(255,255,255,0.9)');

  // big tree (ornament colour + star differ)
  pine(c, 400, 486, 3.1, '#24503a', '#2e6347');
  ell(c, 400, 486, 66, 14, '#ffffff');
  const orn = D.has('ornament') ? '#8a6fc9' : '#e4572e';
  [[368, 300], [428, 316], [392, 356], [442, 386], [356, 396], [404, 428], [452, 440], [348, 448]]
    .forEach(([x, y], i) => { circ(c, x, y, 10, i === 0 ? orn : ['#ffd66e', '#7fd8c9', '#e58aa5'][i % 3]); circ(c, x - 3, y - 3, 3, 'rgba(255,255,255,0.8)'); });
  c.strokeStyle = 'rgba(255,214,110,0.9)'; c.lineWidth = 3.4;
  c.beginPath(); c.moveTo(352, 330); c.quadraticCurveTo(400, 362, 450, 332); c.stroke();
  c.beginPath(); c.moveTo(340, 404); c.quadraticCurveTo(400, 442, 462, 406); c.stroke();
  if (!D.has('treestar')) star(c, 400, 168, 24, '#ffd66e');
  else heart(c, 400, 172, 1.7, '#e58aa5');
  // gifts under the tree (ribbon colour differs)
  const gift = (x, y, w, h, box, ribbon) => {
    rrect(c, x, y, w, h, 4, box); rect(c, x + w / 2 - 5, y, 10, h, ribbon);
    rect(c, x, y + h / 2 - 5, w, 10, ribbon);
    ell(c, x + w / 2 - 11, y - 4, 11, 6, ribbon, -0.6); ell(c, x + w / 2 + 11, y - 4, 11, 6, ribbon, 0.6);
  };
  gift(306, 500, 58, 46, '#b5524a', D.has('ribbon') ? '#1b8a7a' : '#ffd66e');
  gift(438, 508, 50, 40, '#5d7fa3', '#e58aa5');
  gift(372, 524, 44, 36, '#7a9e7e', '#ffd66e');

  // market stall left (awning stripes differ)
  rect(c, 66, 356, 12, 150, '#6b4a2f'); rect(c, 252, 356, 12, 150, '#6b4a2f');
  rect(c, 52, 448, 226, 58, '#8a6544'); rect(c, 52, 448, 226, 12, '#a1764c');
  for (let i = 0; i < 6; i++) {
    const col = D.has('awning')
      ? (i % 2 ? '#1b8a7a' : '#fdf6e9')
      : (i % 2 ? '#d84a35' : '#fdf6e9');
    poly(c, [[44 + i * 41, 356], [85 + i * 41, 356], [72 + i * 41, 302], [58 + i * 41, 302]], col);
    ell(c, 64 + i * 41, 356, 20, 9, col);
  }
  ell(c, 165, 302, 128, 12, '#ffffff');
  // jars, mugs with steam, gingerbread
  [[84, '#e58aa5'], [124, '#f2b33d'], [164, '#7fd8c9']].forEach(([x, col]) => {
    rrect(c, x, 404, 32, 44, 7, col); rect(c, x + 3, 396, 26, 10, '#6b4a2f');
  });
  rrect(c, 212, 412, 36, 34, 7, '#d84a35');
  c.strokeStyle = '#d84a35'; c.lineWidth = 6; c.beginPath(); c.arc(254, 429, 11, -1.2, 1.2); c.stroke();
  if (!D.has('steam')) {
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(224, 404); c.quadraticCurveTo(218, 386, 226, 370); c.stroke();
    c.beginPath(); c.moveTo(238, 404); c.quadraticCurveTo(244, 388, 236, 372); c.stroke();
  }
  // hanging lanterns over stall (one colour differs)
  [[92, '#e4572e'], [165, '#ffd66e'], [238, '#1b8a7a']].forEach(([x, col], i) => {
    line(c, x, 356, x, 378, '#4a3a2f', 3);
    ell(c, x, 396, 15, 19, i === 1 && D.has('lantern') ? '#8a6fc9' : col);
    line(c, x - 15, 396, x + 15, 396, 'rgba(38,32,58,0.35)', 2.4);
  });

  // stall right: toys + sign (sign emblem differs)
  rect(c, 548, 366, 12, 140, '#6b4a2f'); rect(c, 726, 366, 12, 140, '#6b4a2f');
  rect(c, 534, 452, 220, 54, '#8a6544'); rect(c, 534, 452, 220, 12, '#a1764c');
  for (let i = 0; i < 6; i++) {
    const col = i % 2 ? '#5d7fa3' : '#fdf6e9';
    poly(c, [[526 + i * 40, 366], [566 + i * 40, 366], [554 + i * 40, 314], [540 + i * 40, 314]], col);
    ell(c, 546 + i * 40, 366, 20, 9, col);
  }
  ell(c, 644, 314, 124, 12, '#ffffff');
  rrect(c, 596, 238, 96, 58, 9, '#6b4a2f'); rrect(c, 604, 246, 80, 42, 6, '#fdf6e9');
  if (D.has('sign')) heart(c, 644, 268, 1.5, '#e4572e');
  else star(c, 644, 266, 19, '#f2b33d');
  line(c, 612, 296, 596, 320, '#4a3a2f', 3.4); line(c, 676, 296, 692, 320, '#4a3a2f', 3.4);
  // toy train + teddy + drum
  rrect(c, 556, 416, 58, 30, 6, '#b5524a'); rect(c, 592, 392, 24, 26, '#8a4230');
  rect(c, 562, 398, 12, 20, '#4a4a5e');
  circ(c, 570, 450, 10, '#4a4a5e'); circ(c, 600, 450, 10, '#4a4a5e');
  ell(c, 656, 428, 22, 24, '#b98a5a'); circ(c, 656, 398, 17, '#c99a68');
  circ(c, 642, 386, 8, '#b98a5a'); circ(c, 670, 386, 8, '#b98a5a');
  circ(c, 650, 396, 2.8, '#26203a'); circ(c, 662, 396, 2.8, '#26203a');
  ell(c, 656, 404, 6, 4.4, '#e8d9ae');
  ell(c, 714, 430, 26, 22, '#5d7fa3'); ell(c, 714, 410, 26, 9, '#fdf6e9');
  line(c, 700, 410, 688, 386, '#d8c9a3', 4.4); line(c, 728, 410, 742, 388, '#d8c9a3', 4.4);
  circ(c, 686, 384, 6, '#e4572e'); circ(c, 744, 386, 6, '#e4572e');

  // snowman (scarf + nose differ), child with pompom hat (pompom differs)
  circ(c, 128, 548, 40, '#ffffff'); circ(c, 128, 486, 29, '#ffffff'); circ(c, 128, 438, 21, '#ffffff');
  circ(c, 121, 434, 3, '#26203a'); circ(c, 135, 434, 3, '#26203a');
  poly(c, [[128, 440], [128, 448], [D.has('nose') ? 146 : 162, 444]], '#f28c28');
  c.strokeStyle = '#26203a'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(128, 448, 9, 0.3, Math.PI - 0.3); c.stroke();
  const scarf = D.has('scarf') ? '#8a6fc9' : '#d84a35';
  rrect(c, 104, 454, 48, 13, 6, scarf);
  rrect(c, 138, 464, 15, 40, 6, scarf);
  line(c, 138, 492, 153, 492, '#fdf6e9', 4);
  circ(c, 128, 484, 4, '#26203a'); circ(c, 128, 502, 4, '#26203a');
  line(c, 98, 482, 58, 448, '#6b4a2f', 5); line(c, 158, 482, 196, 452, '#6b4a2f', 5);
  line(c, 72, 460, 58, 442, '#6b4a2f', 3.6); line(c, 184, 462, 198, 444, '#6b4a2f', 3.6);
  // child
  const kx = 688, ky = 540;
  rrect(c, kx - 24, ky - 58, 48, 62, 16, '#1b8a7a');
  circ(c, kx, ky - 78, 21, '#f2c49b');
  c.fillStyle = '#e4572e'; c.beginPath(); c.arc(kx, ky - 84, 22, Math.PI, 0); c.fill();
  rect(c, kx - 23, ky - 88, 46, 9, '#c65b3f');
  if (!D.has('pompom')) circ(c, kx, ky - 108, 10, '#fdf6e9');
  circ(c, kx - 7, ky - 78, 2.8, '#26203a'); circ(c, kx + 7, ky - 78, 2.8, '#26203a');
  ell(c, kx - 13, ky - 70, 5, 3.4, '#e58aa5'); ell(c, kx + 13, ky - 70, 5, 3.4, '#e58aa5');
  c.strokeStyle = '#26203a'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(kx, ky - 72, 7, 0.3, Math.PI - 0.3); c.stroke();
  rrect(c, kx - 20, ky - 64, 40, 11, 5, '#ffd66e');
  line(c, kx - 22, ky - 44, kx - 44, ky - 18, '#14685c', 11);
  line(c, kx + 22, ky - 44, kx + 42, ky - 66, '#14685c', 11);
  circ(c, kx + 44, ky - 68, 8, '#f2c49b');
  rect(c, kx - 20, ky + 2, 15, 30, '#4a5a7a'); rect(c, kx + 6, ky + 2, 15, 30, '#4a5a7a');
  rrect(c, kx - 24, ky + 28, 22, 11, 5, '#6b4a2f'); rrect(c, kx + 4, ky + 28, 22, 11, 5, '#6b4a2f');
  // icicles on the right stall (count differs)
  const icicles = D.has('icicle') ? 3 : 6;
  for (let i = 0; i < icicles; i++) {
    const x = 548 + i * 38;
    poly(c, [[x, 372], [x + 13, 372], [x + 6, 372 + 22 + (i % 3) * 8]], 'rgba(220,238,252,0.95)');
  }
}

// =====================================================================
// Registry: order, difficulty curve, marker coordinates, labels.
// =====================================================================
export const SCENES = [
  {
    id: 'harbor', title: 'Harbor Dawn', time: 150,
    sub: 'The lighthouse keeper swears nothing changed overnight.',
    draw: drawHarbor,
    diffs: [
      { id: 'sun-hat', x: 648, y: 84, r: 52, label: 'the sun is wearing a cloud hat' },
      { id: 'bird', x: 528, y: 82, r: 34, label: 'a gull has flown off' },
      { id: 'flag', x: 156, y: 108, r: 34, label: 'the lighthouse flag changed colour' },
      { id: 'stripe', x: 140, y: 330, r: 44, alt: [{ x: 140, y: 242, r: 40 }], label: 'the lighthouse stripes turned teal' },
      { id: 'window', x: 345, y: 345, r: 34, label: 'a cottage window went dark' },
      { id: 'sail', x: 486, y: 402, r: 48, label: 'the big sail turned orange' },
      { id: 'crate', x: 322, y: 472, r: 40, label: 'the top fish crate turned green' },
    ],
  },
  {
    id: 'kitchen', title: 'Cozy Kitchen', time: 150,
    sub: 'Breakfast is ready. Something in here is not as you left it.',
    draw: drawKitchen,
    diffs: [
      { id: 'curtain', x: 96, y: 160, r: 52, alt: [{ x: 296, y: 160, r: 52 }], label: 'the curtains changed colour' },
      { id: 'flower', x: 168, y: 262, r: 34, label: 'the sill flower turned purple' },
      { id: 'clock', x: 470, y: 128, r: 58, label: 'the clock tells a different time' },
      { id: 'picture', x: 666, y: 118, r: 54, label: 'the picture swapped day for night' },
      { id: 'kettle', x: 570, y: 374, r: 46, label: 'the kettle turned purple' },
      { id: 'apple', x: 228, y: 378, r: 34, label: 'a green apple is missing' },
      { id: 'mug', x: 345, y: 409, r: 38, label: 'the mug stripes changed' },
      { id: 'bow', x: 634, y: 396, r: 38, label: 'the cat lost her bow' },
    ],
  },
  {
    id: 'camp', title: 'Forest Camp', time: 165,
    sub: 'Night in the pines. The owl saw everything — almost.',
    draw: drawCamp,
    diffs: [
      { id: 'moon', x: 688, y: 92, r: 48, label: 'the moon changed phase' },
      { id: 'star', x: 472, y: 196, r: 34, label: 'a new star appeared' },
      { id: 'owl', x: 706, y: 262, r: 46, label: 'the owl closed its eyes' },
      { id: 'tent', x: 268, y: 458, r: 52, label: 'the tent door changed colour' },
      { id: 'lantern', x: 452, y: 463, r: 38, label: 'the lantern went out' },
      { id: 'mallow', x: 572, y: 466, r: 44, label: 'a marshmallow joined the fire' },
      { id: 'pack', x: 662, y: 526, r: 46, label: 'the backpack turned purple' },
      { id: 'shroom', x: 196, y: 544, r: 40, label: 'the toadstool lost its spots' },
    ],
  },
  {
    id: 'roof', title: 'Rooftop Garden', time: 165,
    sub: 'Above the city, the tomatoes ripen and the pigeon dresses up.',
    draw: drawRoof,
    diffs: [
      { id: 'window', x: 630, y: 188, r: 36, label: 'a tower window changed' },
      { id: 'bulb', x: 527, y: 262, r: 36, label: 'one string bulb went dark' },
      { id: 'tomato', x: 182, y: 458, r: 36, label: 'a tomato is missing' },
      { id: 'sunflower', x: 470, y: 340, r: 54, label: 'the sunflower grew a face' },
      { id: 'can', x: 398, y: 526, r: 50, label: 'the watering can turned red' },
      { id: 'hat', x: 666, y: 540, r: 44, label: 'the pigeon lost its top hat' },
      { id: 'bee', x: 238, y: 398, r: 38, label: 'a second bee arrived' },
    ],
  },
  {
    id: 'reef', title: 'Coral Reef', time: 180,
    sub: 'Down where the light bends, even the treasure is restless.',
    draw: drawReef,
    diffs: [
      { id: 'bubbles', x: 162, y: 156, r: 52, label: 'a bubble cluster grew' },
      { id: 'fish', x: 258, y: 210, r: 56, label: 'the clownfish stripes turned purple' },
      { id: 'turtle', x: 610, y: 386, r: 66, label: 'the turtle lost shell spots' },
      { id: 'seahorse', x: 116, y: 420, r: 52, label: 'the seahorse turned red' },
      { id: 'chest', x: 290, y: 478, r: 58, label: 'the treasure chest opened' },
      { id: 'coral', x: 700, y: 500, r: 52, label: 'the orange coral turned teal' },
      { id: 'pearl', x: 560, y: 534, r: 42, label: 'the clam revealed a pearl' },
      { id: 'starfish', x: 150, y: 540, r: 44, label: 'the starfish lost an arm' },
    ],
  },
  {
    id: 'market', title: 'Winter Market', time: 195,
    sub: 'Snow, lanterns and hot cocoa. Count carefully — it is the finale.',
    draw: drawMarket,
    diffs: [
      { id: 'treestar', x: 400, y: 170, r: 42, label: 'the tree topper became a heart' },
      { id: 'ornament', x: 368, y: 300, r: 38, label: 'some ornaments turned purple' },
      { id: 'sign', x: 644, y: 266, r: 46, label: 'the stall sign changed emblem' },
      { id: 'awning', x: 120, y: 330, r: 56, alt: [{ x: 220, y: 330, r: 56 }], label: 'the left awning turned teal' },
      { id: 'lantern', x: 165, y: 396, r: 38, label: 'the middle lantern turned purple' },
      { id: 'steam', x: 230, y: 388, r: 38, label: 'the cocoa stopped steaming' },
      { id: 'ribbon', x: 335, y: 522, r: 44, label: 'a gift ribbon changed colour' },
      { id: 'nose', x: 146, y: 444, r: 36, label: "the snowman's carrot shrank" },
      { id: 'scarf', x: 128, y: 472, r: 42, label: "the snowman's scarf turned purple" },
      { id: 'pompom', x: 688, y: 432, r: 38, label: 'the hat lost its pompom' },
      { id: 'icicle', x: 664, y: 386, r: 48, label: 'some icicles melted away' },
    ],
  },
];

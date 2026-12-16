// Pasar Apung Bulan Purnama — the full-moon floating market scene.
// One scene-graph renders both panels; the right panel applies registered
// mutations, so every difference is fair, clickable and countable.
import { GOOD_DRAWERS, PALETTES } from './goods.js';
import { makeRng, pick, shuffled } from './rng.js';

export const PANEL_W = 608;
export const PANEL_H = 560;

export const NIGHTS = [
  { name: 'MANGO BOATS', goods: ['fruit', 'lantern', 'basket', 'sign'], pal: 'mango', weather: 'clear' },
  { name: 'CHILI RAFTS', goods: ['chili', 'sack', 'lantern', 'sign'], pal: 'chili', weather: 'breeze' },
  { name: 'FLOWER CANOES', goods: ['flowers', 'jar', 'umbrella', 'sign'], pal: 'berry', weather: 'mist' },
  { name: 'FESTIVAL OF LAMPS', goods: ['lantern', 'cake', 'drum', 'kite'], pal: 'gold', weather: 'clear', festival: true },
  { name: 'FISH DOCK', goods: ['fish', 'basket', 'sack', 'sign'], pal: 'teal', weather: 'rain' },
  { name: 'SPICE BARGES', goods: ['sack', 'jar', 'chili', 'sign'], pal: 'clay', weather: 'clear' },
  { name: 'GRAPE GONDOLAS', goods: ['fruit', 'jar', 'flowers', 'lantern'], pal: 'grape', weather: 'mist' },
  { name: 'MOON CAKE NIGHT', goods: ['cake', 'lantern', 'drum', 'sign'], pal: 'gold', weather: 'clear', festival: true },
  { name: 'LIME & HERB ROW', goods: ['fruit', 'sack', 'basket', 'umbrella'], pal: 'lime', weather: 'breeze' },
  { name: 'KITE SELLERS', goods: ['kite', 'drum', 'umbrella', 'lantern'], pal: 'berry', weather: 'breeze' },
  { name: 'THE QUIET CHANNEL', goods: ['jar', 'fish', 'flowers', 'sign'], pal: 'teal', weather: 'mist' },
  { name: 'RAJA TIKUS HIMSELF', goods: ['lantern', 'chili', 'fruit', 'sign', 'cake'], pal: 'chili', weather: 'storm', boss: true },
];

export const WEATHER_RULES = {
  clear: 'MOONBRIGHT +3s/sec bonus',
  breeze: 'BREEZE loupe x2.2',
  mist: 'MIST hints -15 pts',
  rain: 'RAIN wrong click -8s',
  storm: 'STORM wrong click -8s',
};

// Goods slots on the two big market boats + foreground boat. Coordinates are
// panel-local; s is the half-size of the good.
const SLOTS = [
  // left boat shelves
  { x: 86, y: 300, s: 34 }, { x: 158, y: 292, s: 38 }, { x: 232, y: 300, s: 34 },
  { x: 92, y: 392, s: 40 }, { x: 176, y: 400, s: 44 }, { x: 258, y: 392, s: 40 },
  // right boat shelves
  { x: 372, y: 300, s: 34 }, { x: 446, y: 292, s: 38 }, { x: 520, y: 300, s: 34 },
  { x: 366, y: 392, s: 40 }, { x: 448, y: 400, s: 44 }, { x: 530, y: 392, s: 40 },
  // hanging lanterns / signs under canopies
  { x: 120, y: 196, s: 26 }, { x: 304, y: 182, s: 28 }, { x: 488, y: 196, s: 26 },
  { x: 212, y: 210, s: 24 }, { x: 396, y: 210, s: 24 },
  // foreground boat counter
  { x: 150, y: 508, s: 36 }, { x: 458, y: 508, s: 36 }, { x: 304, y: 522, s: 30 },
  // sky / water accents
  { x: 70, y: 96, s: 26 }, { x: 540, y: 84, s: 26 }, { x: 304, y: 70, s: 22 },
];

const PAL_NAMES = Object.keys(PALETTES);
const MUTATION_KINDS = ['vanish', 'recolor', 'resize', 'shift', 'relabel', 'extra'];

export function diffCountFor(nightIndex) {
  return NIGHTS[nightIndex].boss ? 12 : 8;
}

export function totalDiffs() {
  return NIGHTS.reduce((sum, _n, i) => sum + diffCountFor(i), 0);
}

// Build one night: items for both panels plus the registered differences.
export function buildNight(nightIndex, seedText) {
  const night = NIGHTS[nightIndex];
  const rng = makeRng(`${seedText}-night-${nightIndex + 1}`);
  const items = SLOTS.map((slot, i) => {
    const kind = night.goods[i % night.goods.length];
    const pal = i % 3 === 0 ? night.pal : pick(rng, PAL_NAMES);
    return {
      id: i,
      kind,
      pal,
      x: slot.x,
      y: slot.y,
      s: slot.s,
      label: `${2 + Math.floor(rng() * 8)}K`,
    };
  });
  // Hanging slots always carry lanterns so the market glows the same way.
  [12, 13, 14].forEach((i) => { items[i].kind = 'lantern'; items[i].pal = 'gold'; });
  items[15].kind = 'sign';
  items[16].kind = 'chili';
  items[17].kind = 'fruit';
  items[18].kind = 'basket';
  items[19].kind = 'lantern';
  items[19].pal = 'gold';
  items[20].kind = 'kite';
  items[21].kind = 'kite';
  items[22].kind = 'lantern';
  items[22].pal = 'berry';

  const want = diffCountFor(nightIndex);
  const order = shuffled(rng, items.map((it) => it.id));
  const diffs = [];
  const goldenAt = Math.floor(rng() * want);
  for (let k = 0; k < want; k++) {
    const item = items[order[k]];
    let kind = MUTATION_KINDS[k % MUTATION_KINDS.length];
    if (kind === 'relabel' && item.kind !== 'sign') kind = 'recolor';
    if (item.kind === 'sign' && k % 2 === 0) kind = 'relabel';
    const diff = { itemId: item.id, kind, golden: k === goldenAt, found: false };
    if (kind === 'recolor') {
      diff.newPal = pick(rng, PAL_NAMES.filter((p) => p !== item.pal));
    }
    if (kind === 'resize') diff.factor = rng() > 0.5 ? 1.45 : 0.58;
    if (kind === 'shift') {
      diff.dx = (rng() > 0.5 ? 1 : -1) * (26 + rng() * 14);
      diff.dy = (rng() - 0.5) * 22;
    }
    if (kind === 'relabel') {
      const base = parseInt(item.label, 10);
      diff.newLabel = `${base + 3 + Math.floor(rng() * 4)}K`;
    }
    if (kind === 'extra') {
      diff.extraKind = pick(rng, night.goods);
      diff.extraPal = pick(rng, PAL_NAMES);
      diff.dx = (item.x > 430 ? -1 : item.x < 180 ? 1 : rng() > 0.5 ? 1 : -1) * 44;
      diff.dy = -18;
    }
    diffs.push(diff);
  }
  return { night, items, diffs, seedText };
}

// The mutated copy of an item as it appears in the right panel.
export function mutatedItem(item, diff) {
  if (!diff) return item;
  const copy = { ...item };
  if (diff.kind === 'vanish') copy.hidden = true;
  if (diff.kind === 'recolor') copy.pal = diff.newPal;
  if (diff.kind === 'resize') copy.s = item.s * diff.factor;
  if (diff.kind === 'shift') { copy.x += diff.dx; copy.y += diff.dy; }
  if (diff.kind === 'relabel') copy.label = diff.newLabel;
  return copy;
}

export function diffCenter(item, diff) {
  if (diff.kind === 'extra') return { x: item.x + diff.dx, y: item.y + diff.dy, r: item.s * 1.05 };
  const m = mutatedItem(item, diff);
  return { x: (item.x + m.x) / 2, y: (item.y + m.y) / 2, r: Math.max(item.s, m.s) * 1.15 };
}

function drawSky(ctx, night, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, PANEL_H);
  grad.addColorStop(0, night.boss ? '#1b1035' : '#1d2a5e');
  grad.addColorStop(0.45, '#2c3a7d');
  grad.addColorStop(0.72, '#4a4a8f');
  grad.addColorStop(1, '#173a5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // stars
  const rng = makeRng('stars-fixed');
  ctx.fillStyle = 'rgba(255,244,214,0.9)';
  for (let i = 0; i < 70; i++) {
    const x = rng() * PANEL_W;
    const y = rng() * 240;
    const r = 0.8 + rng() * 1.6;
    const tw = 0.55 + 0.45 * Math.sin(t * 2 + i * 1.7);
    ctx.globalAlpha = tw;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // full moon with halo, top center-left so both panels read "bulan purnama"
  const mx = 304;
  const my = 74;
  const halo = ctx.createRadialGradient(mx, my, 30, mx, my, 150);
  halo.addColorStop(0, 'rgba(255,240,200,0.55)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 150, my - 150, 300, 300);
  ctx.beginPath();
  ctx.arc(mx, my, 46, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3d6';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e8cf9a';
  ctx.stroke();
  ctx.fillStyle = 'rgba(232,207,154,0.7)';
  [[-14, -8, 9], [16, 10, 7], [4, -22, 5], [-24, 16, 6]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(mx + x, my + y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  // distant treeline hills
  ctx.beginPath();
  ctx.moveTo(0, 268);
  for (let x = 0; x <= PANEL_W; x += 38) {
    ctx.quadraticCurveTo(x + 19, 268 - 26 - 18 * Math.sin(x * 0.021), x + 38, 268);
  }
  ctx.lineTo(PANEL_W, 300);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fillStyle = '#16224d';
  ctx.fill();
}

function drawWater(ctx, t) {
  const grad = ctx.createLinearGradient(0, 428, 0, PANEL_H);
  grad.addColorStop(0, '#1d4e6e');
  grad.addColorStop(1, '#0f2c4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 428, PANEL_W, PANEL_H - 428);
  // moon glitter path
  const rng = makeRng('glitter-fixed');
  for (let i = 0; i < 46; i++) {
    const y = 436 + rng() * 112;
    const spread = 26 + (y - 428) * 0.9;
    const x = 304 + (rng() - 0.5) * 2 * spread + Math.sin(t * 2.4 + i) * 4;
    const w = 8 + rng() * 26;
    ctx.fillStyle = `rgba(255,240,200,${0.14 + rng() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // lantern reflections
  [120, 304, 488].forEach((x, i) => {
    for (let k = 0; k < 5; k++) {
      const y = 452 + k * 20;
      const w = 16 + k * 7 + Math.sin(t * 3 + i * 2 + k) * 4;
      ctx.fillStyle = `rgba(255,178,84,${0.34 - k * 0.055})`;
      ctx.beginPath();
      ctx.ellipse(x, y, w, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // gentle wave lines
  ctx.strokeStyle = 'rgba(160,220,255,0.25)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_W; x += 16) {
      const y = 452 + row * 28 + Math.sin(x * 0.03 + t * 2 + row) * 2.4;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawBoat(ctx, cx, baseY, w, canopy, pal) {
  // hull
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, baseY);
  ctx.quadraticCurveTo(cx - w / 2 + 14, baseY + 44, cx - w / 3, baseY + 52);
  ctx.lineTo(cx + w / 3, baseY + 52);
  ctx.quadraticCurveTo(cx + w / 2 - 14, baseY + 44, cx + w / 2, baseY);
  ctx.quadraticCurveTo(cx, baseY + 20, cx - w / 2, baseY);
  ctx.closePath();
  ctx.fillStyle = '#7a4a26';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(36,26,51,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 18, baseY + 22);
  ctx.quadraticCurveTo(cx, baseY + 38, cx + w / 2 - 18, baseY + 22);
  ctx.stroke();
  // prow curls
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.arc(cx + dir * (w / 2 - 2), baseY - 8, 11, 0, Math.PI * 2);
    ctx.fillStyle = pal[0];
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#241a33';
    ctx.stroke();
  });
  // posts
  ctx.fillStyle = '#5e3a1e';
  [-w / 2 + 26, w / 2 - 26].forEach((dx) => ctx.fillRect(cx + dx - 4, baseY - 168, 8, 168));
  // shelf boards
  ctx.fillStyle = '#96622f';
  [baseY - 62, baseY - 152].forEach((y) => {
    ctx.beginPath();
    ctx.roundRect(cx - w / 2 + 14, y, w - 28, 10, 4);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#241a33';
    ctx.stroke();
  });
  // striped canopy
  const topY = baseY - 212;
  for (let i = 0; i < 8; i++) {
    const x0 = cx - w / 2 + 6 + (i * (w - 12)) / 8;
    ctx.beginPath();
    ctx.moveTo(x0, baseY - 164);
    ctx.quadraticCurveTo(x0 + (w - 12) / 16, topY, x0 + (w - 12) / 8, baseY - 164);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? canopy : '#fff3d6';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(36,26,51,0.55)';
    ctx.stroke();
  }
  // scallop trim
  ctx.fillStyle = canopy;
  for (let i = 0; i < 10; i++) {
    const x = cx - w / 2 + 16 + i * ((w - 32) / 9);
    ctx.beginPath();
    ctx.arc(x, baseY - 162, 8, 0, Math.PI);
    ctx.fill();
  }
}

export function drawMimi(ctx, x, y, s, mood) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // tail
  ctx.beginPath();
  ctx.moveTo(34, 34);
  ctx.quadraticCurveTo(74, 30, 70, -16);
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#f28c3c';
  ctx.stroke();
  ctx.strokeStyle = '#c96a24';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(71, -4);
  ctx.quadraticCurveTo(70, -16, 66, -22);
  ctx.stroke();
  // body
  ctx.beginPath();
  ctx.ellipse(0, 26, 36, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#f6a24b';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 38, 20, 20, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#ffe3c2';
  ctx.fill();
  // teal scarf with chili pin (signature)
  ctx.beginPath();
  ctx.ellipse(0, -2, 30, 13, 0, 0, Math.PI);
  ctx.fillStyle = '#2a9d8f';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(16, 6);
  ctx.quadraticCurveTo(30, 22, 24, 40);
  ctx.lineTo(8, 34);
  ctx.quadraticCurveTo(10, 18, 6, 8);
  ctx.closePath();
  ctx.fillStyle = '#238276';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(14, 12, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#e63946';
  ctx.fill();
  ctx.stroke();
  // head
  ctx.beginPath();
  ctx.arc(0, -34, 34, 0, Math.PI * 2);
  ctx.fillStyle = '#f6a24b';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.stroke();
  // ears
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    ctx.moveTo(dir * 28, -56);
    ctx.lineTo(dir * 34, -88);
    ctx.lineTo(dir * 6, -66);
    ctx.closePath();
    ctx.fillStyle = '#f6a24b';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dir * 24, -60);
    ctx.lineTo(dir * 28, -78);
    ctx.lineTo(dir * 13, -64);
    ctx.closePath();
    ctx.fillStyle = '#ffb3a0';
    ctx.fill();
  });
  // stripes
  ctx.strokeStyle = '#c96a24';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  [-12, 0, 12].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(dx, -66);
    ctx.lineTo(dx, -56);
    ctx.stroke();
  });
  // face
  const eyeY = mood === 'worried' ? -36 : -38;
  [-13, 13].forEach((dx) => {
    ctx.beginPath();
    ctx.ellipse(dx, eyeY, 5.5, mood === 'happy' ? 3 : 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#241a33';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx - 1.6, eyeY - 2.4, 1.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
  ctx.beginPath();
  ctx.moveTo(-4, -26);
  ctx.lineTo(4, -26);
  ctx.lineTo(0, -21);
  ctx.closePath();
  ctx.fillStyle = '#e5637a';
  ctx.fill();
  ctx.strokeStyle = '#241a33';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (mood === 'worried') ctx.arc(0, -8, 7, Math.PI * 1.15, Math.PI * 1.85);
  else ctx.arc(0, -22, 8, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // rosy cheeks + whiskers
  ctx.fillStyle = 'rgba(255,120,130,0.5)';
  [-24, 24].forEach((dx) => {
    ctx.beginPath();
    ctx.ellipse(dx, -24, 7, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.strokeStyle = 'rgba(36,26,51,0.6)';
  ctx.lineWidth = 1.8;
  [-1, 1].forEach((dir) => {
    [-2, 4].forEach((dy) => {
      ctx.beginPath();
      ctx.moveTo(dir * 20, -24 + dy);
      ctx.lineTo(dir * 40, -27 + dy * 1.6);
      ctx.stroke();
    });
  });
  // paw pointing at the goods
  ctx.beginPath();
  ctx.ellipse(-40, 6, 11, 15, 0.7, 0, Math.PI * 2);
  ctx.fillStyle = '#f6a24b';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.restore();
}

export function drawRaja(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // purple cloak silhouette
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(34, -30, 30, 44);
  ctx.quadraticCurveTo(0, 56, -30, 44);
  ctx.quadraticCurveTo(-34, -30, 0, -52);
  ctx.fillStyle = '#3a2a63';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#17102b';
  ctx.stroke();
  // rat head
  ctx.beginPath();
  ctx.ellipse(0, -38, 20, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8d8fa8';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-8, -30);
  ctx.quadraticCurveTo(0, -16, 8, -30);
  ctx.closePath();
  ctx.fillStyle = '#a9abc0';
  ctx.fill();
  ctx.stroke();
  [-15, 15].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(dx, -54, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#8d8fa8';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(dx, -54, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb3a0';
    ctx.fill();
  });
  [-7, 7].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(dx, -40, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#e63946';
    ctx.fill();
  });
  ctx.beginPath();
  ctx.arc(0, -22, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#e5637a';
  ctx.fill();
  // crown with gems + sparkle
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.lineTo(-17, -76);
  ctx.lineTo(-8, -64);
  ctx.lineTo(0, -80);
  ctx.lineTo(8, -64);
  ctx.lineTo(17, -76);
  ctx.lineTo(17, -58);
  ctx.closePath();
  ctx.fillStyle = '#f4c542';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  [['#e63946', -9], ['#2a9d8f', 0], ['#7b5ea7', 9]].forEach(([c, dx]) => {
    ctx.beginPath();
    ctx.arc(dx, -63, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = c;
    ctx.fill();
  });
  ctx.fillStyle = '#ffe08a';
  ctx.font = '900 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 24, -78);
  // long tail
  ctx.beginPath();
  ctx.moveTo(26, 44);
  ctx.quadraticCurveTo(58, 52, 62, 26);
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#c9a0a8';
  ctx.stroke();
  ctx.restore();
}

function drawWeather(ctx, night, t) {
  if (night.weather === 'rain' || night.weather === 'storm') {
    ctx.strokeStyle = 'rgba(180,220,255,0.55)';
    ctx.lineWidth = 2;
    const rng = makeRng('rain-fixed');
    for (let i = 0; i < 60; i++) {
      const x = (rng() * PANEL_W + t * 130) % PANEL_W;
      const y = (rng() * PANEL_H + t * 420) % PANEL_H;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 16);
      ctx.stroke();
    }
    if (night.weather === 'storm' && Math.sin(t * 0.9) > 0.93) {
      ctx.fillStyle = 'rgba(255,255,230,0.28)';
      ctx.fillRect(0, 0, PANEL_W, PANEL_H);
    }
  }
  if (night.weather === 'mist') {
    for (let i = 0; i < 4; i++) {
      const y = 250 + i * 62 + Math.sin(t * 0.7 + i) * 6;
      const grad = ctx.createLinearGradient(0, y - 26, 0, y + 26);
      grad.addColorStop(0, 'rgba(220,232,255,0)');
      grad.addColorStop(0.5, 'rgba(220,232,255,0.22)');
      grad.addColorStop(1, 'rgba(220,232,255,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 26, PANEL_W, 52);
    }
  }
  if (night.weather === 'breeze') {
    ctx.fillStyle = 'rgba(198,226,101,0.85)';
    const rng = makeRng('leaves-fixed');
    for (let i = 0; i < 14; i++) {
      const x = (rng() * PANEL_W + t * 70) % PANEL_W;
      const y = 120 + rng() * 300 + Math.sin(t * 2 + i) * 12;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 2 + i);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

// Draw one panel. side 0 = original, side 1 = mutated. Returns nothing;
// markers/hints are drawn by the caller in panel-local space.
export function drawPanel(ctx, built, side, t, mood) {
  const { night, items, diffs } = built;
  const diffByItem = new Map(diffs.map((d) => [d.itemId, d]));
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, PANEL_W, PANEL_H, 18);
  ctx.clip();
  drawSky(ctx, night, t);
  drawWater(ctx, t);
  const bob = Math.sin(t * 1.6) * 2.4;
  const pal = PALETTES[night.pal];
  // far boat silhouette
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.translate(0, bob * 0.5);
  drawBoat(ctx, 304, 318, 300, '#4a4a8f', pal);
  ctx.restore();
  // two market boats
  ctx.save();
  ctx.translate(0, bob);
  drawBoat(ctx, 172, 452, 300, pal[1], pal);
  ctx.restore();
  ctx.save();
  ctx.translate(0, -bob);
  drawBoat(ctx, 448, 452, 300, pal[0], pal);
  ctx.restore();
  // goods
  for (const item of items) {
    const diff = side === 1 ? diffByItem.get(item.id) : null;
    const shown = mutatedItem(item, diff);
    if (shown.hidden) continue;
    const drawer = GOOD_DRAWERS[shown.kind];
    ctx.save();
    ctx.translate(shown.x, shown.y + Math.sin(t * 1.6 + item.id) * 1.2);
    drawer(ctx, shown.s, PALETTES[shown.pal], shown.label);
    ctx.restore();
    if (diff && diff.kind === 'extra') {
      ctx.save();
      ctx.translate(item.x + diff.dx, item.y + diff.dy);
      GOOD_DRAWERS[diff.extraKind](ctx, item.s * 0.82, PALETTES[diff.extraPal], '9K');
      ctx.restore();
    }
  }
  // foreground boat with Mimi (and Raja lurking on boss / steal nights)
  ctx.save();
  ctx.translate(0, Math.sin(t * 1.6 + 2) * 2);
  ctx.beginPath();
  ctx.moveTo(28, 540);
  ctx.quadraticCurveTo(304, 586, 580, 540);
  ctx.lineTo(560, 560);
  ctx.lineTo(48, 560);
  ctx.closePath();
  ctx.fillStyle = '#5e3a1e';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.restore();
  drawMimi(ctx, 304, 486, 0.92, mood);
  if (night.boss) drawRaja(ctx, 84, 486, 0.95);
  drawWeather(ctx, night, t);
  ctx.restore();
  // panel frame
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, PANEL_W - 3, PANEL_H - 3, 18);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,240,200,0.85)';
  ctx.stroke();
}

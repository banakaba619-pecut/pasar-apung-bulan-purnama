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
  // left boat shelves (v2: goods ~15% bigger so objects read at 768x480)
  { x: 84, y: 298, s: 39 }, { x: 158, y: 290, s: 44 }, { x: 234, y: 298, s: 39 },
  { x: 90, y: 390, s: 46 }, { x: 176, y: 398, s: 50 }, { x: 260, y: 390, s: 46 },
  // right boat shelves
  { x: 370, y: 298, s: 39 }, { x: 446, y: 290, s: 44 }, { x: 522, y: 298, s: 39 },
  { x: 364, y: 390, s: 46 }, { x: 448, y: 398, s: 50 }, { x: 532, y: 390, s: 46 },
  // hanging lanterns / signs under canopies
  { x: 118, y: 194, s: 30 }, { x: 304, y: 180, s: 32 }, { x: 490, y: 194, s: 30 },
  { x: 210, y: 208, s: 27 }, { x: 398, y: 208, s: 27 },
  // foreground boat counter (v4 hero: bigger, drawn in front of the hull)
  { x: 152, y: 502, s: 45 }, { x: 456, y: 502, s: 45 }, { x: 304, y: 524, s: 36 },
  // sky / water accents
  { x: 68, y: 94, s: 29 }, { x: 542, y: 82, s: 29 }, { x: 304, y: 68, s: 24 },
];

const PAL_NAMES = Object.keys(PALETTES);
const MUTATION_KINDS = ['vanish', 'recolor', 'resize', 'shift', 'relabel', 'extra'];

export function diffCountFor(nightIndex) {
  return NIGHTS[nightIndex].boss ? 18 : 13;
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
  // painterly cloud bands drifting across the indigo
  for (let i = 0; i < 5; i++) {
    const cy = 52 + i * 44 + Math.sin(t * 0.3 + i * 2.1) * 4;
    const cx = 90 + i * 112 + Math.sin(t * 0.22 + i) * 14;
    const cloud = ctx.createRadialGradient(cx, cy, 6, cx, cy, 92);
    cloud.addColorStop(0, 'rgba(148,164,232,0.20)');
    cloud.addColorStop(1, 'rgba(148,164,232,0)');
    ctx.fillStyle = cloud;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 104, 21, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // full moon with halo, top center so both panels read "bulan purnama"
  const mx = 304;
  const my = 74;
  const halo = ctx.createRadialGradient(mx, my, 34, mx, my, 178);
  halo.addColorStop(0, 'rgba(255,240,200,0.62)');
  halo.addColorStop(0.55, 'rgba(255,240,200,0.22)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(mx - 178, my - 178, 356, 356);
  ctx.beginPath();
  ctx.arc(mx, my, 68, 0, Math.PI * 2);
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
  // moon glitter path: dense broken sparkles widening toward the viewer
  const rng = makeRng('glitter-fixed');
  for (let i = 0; i < 96; i++) {
    const y = 434 + rng() * 118;
    const spread = 24 + (y - 428) * 1.05;
    const x = 304 + (rng() - 0.5) * 2 * spread + Math.sin(t * 2.6 + i * 1.3) * 5;
    const w = 7 + rng() * 30;
    const twinkle = 0.6 + 0.4 * Math.sin(t * 3.4 + i * 2.7);
    ctx.fillStyle = `rgba(255,242,205,${(0.16 + rng() * 0.38) * twinkle})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (i % 7 === 0) {
      ctx.fillStyle = `rgba(255,255,240,${0.75 * twinkle})`;
      ctx.fillRect(x - 1, y - 5, 2, 10);
      ctx.fillRect(x - 5, y - 1, 10, 2);
    }
  }
  // lantern reflections: longer shimmering columns under each hanging lamp
  [118, 304, 490].forEach((x, i) => {
    for (let k = 0; k < 7; k++) {
      const y = 446 + k * 16;
      const w = 15 + k * 6.5 + Math.sin(t * 3.2 + i * 2 + k * 1.4) * 5;
      ctx.fillStyle = `rgba(255,178,84,${0.4 - k * 0.05})`;
      ctx.beginPath();
      ctx.ellipse(x + Math.sin(t * 2.2 + k + i) * 3, y, w, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // concentric ripples spreading from the boat hulls and foreground boat
  [[168, 512], [440, 512], [304, 552]].forEach(([cx, cy], i) => {
    for (let k = 0; k < 3; k++) {
      const phase = (t * 0.55 + i * 0.33 + k / 3) % 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52 + phase * 96, 7 + phase * 13, 0, 0, Math.PI * 2);
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = `rgba(168,224,255,${0.34 * (1 - phase)})`;
      ctx.stroke();
    }
  });
  // gentle wave lines
  ctx.strokeStyle = 'rgba(160,220,255,0.28)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    ctx.beginPath();
    for (let x = 0; x <= PANEL_W; x += 16) {
      const y = 448 + row * 24 + Math.sin(x * 0.03 + t * 2 + row) * 2.4;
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
  const hullGrad = ctx.createLinearGradient(0, baseY, 0, baseY + 56);
  hullGrad.addColorStop(0, '#a06a34');
  hullGrad.addColorStop(0.45, '#7a4a26');
  hullGrad.addColorStop(1, '#4c2c15');
  ctx.fillStyle = hullGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  // plank seams + warm rim light along the gunwale
  ctx.strokeStyle = 'rgba(36,26,51,0.42)';
  ctx.lineWidth = 2;
  [16, 30, 42].forEach((dy) => {
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 + 20, baseY + dy);
    ctx.quadraticCurveTo(cx, baseY + dy + 15, cx + w / 2 - 20, baseY + dy);
    ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(255,196,110,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2 + 8, baseY + 3);
  ctx.quadraticCurveTo(cx, baseY + 21, cx + w / 2 - 8, baseY + 3);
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
    // painterly highlight down the middle of each stripe, shade at the seam
    ctx.beginPath();
    ctx.moveTo(x0 + (w - 12) / 16, topY + 7);
    ctx.quadraticCurveTo(x0 + (w - 12) / 16 + 3, baseY - 188, x0 + (w - 12) / 16, baseY - 166);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();
  }
  // soft shadow the canopy throws over the top shelf
  const shade = ctx.createLinearGradient(0, baseY - 166, 0, baseY - 118);
  shade.addColorStop(0, 'rgba(20,14,44,0.34)');
  shade.addColorStop(1, 'rgba(20,14,44,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - w / 2 + 10, baseY - 166, w - 20, 48);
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
  // scarf stripes + fringe so the signature reads even shrunk
  ctx.strokeStyle = 'rgba(255,243,214,0.85)';
  ctx.lineWidth = 2.6;
  [-16, 0, 16].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(dx, 2);
    ctx.quadraticCurveTo(dx + 3, 8, dx + 6, 11);
    ctx.stroke();
  });
  ctx.strokeStyle = '#1d7268';
  ctx.lineWidth = 2.4;
  [12, 18, 24].forEach((dx) => {
    ctx.beginPath();
    ctx.moveTo(dx, 38);
    ctx.lineTo(dx - 2, 46);
    ctx.stroke();
  });
  // golden chili pin, bigger
  ctx.beginPath();
  ctx.ellipse(15, 13, 5.5, 8, 0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#e63946';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(11, 6, 3.4, 0, Math.PI * 2);
  ctx.fillStyle = '#f4c542';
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
  // face: big sparkle eyes + determined brows (worried lifts them instead)
  const eyeY = mood === 'worried' ? -36 : -38;
  ctx.strokeStyle = '#8a4d16';
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  [-1, 1].forEach((dir) => {
    ctx.beginPath();
    if (mood === 'worried') {
      ctx.moveTo(dir * 20, eyeY - 13);
      ctx.lineTo(dir * 7, eyeY - 17);
    } else {
      ctx.moveTo(dir * 20, eyeY - 15);
      ctx.lineTo(dir * 7, eyeY - 11);
    }
    ctx.stroke();
  });
  [-13, 13].forEach((dx) => {
    ctx.beginPath();
    ctx.ellipse(dx, eyeY, 6.4, mood === 'happy' ? 3.4 : 8.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#241a33';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx - 2, eyeY - 3, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(dx + 2.2, eyeY + 2.6, 1.3, 0, Math.PI * 2);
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
  // v4 painterly finish: brush-stroke fur shading, warm lantern rim on the
  // left, cool moon rim on the right, soft top light on the head.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(201,106,36,0.35)';
  ctx.lineWidth = 3.2;
  [[-26, 18, -14, 30], [-30, 34, -18, 44], [24, 40, 14, 50], [-22, -52, -12, -60]].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo((x1 + x2) / 2 + 3, (y1 + y2) / 2, x2, y2);
    ctx.stroke();
  });
  ctx.strokeStyle = 'rgba(255,196,110,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, -34, 32.5, Math.PI * 0.72, Math.PI * 1.28);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 26, 34.5, 32.5, 0, Math.PI * 0.78, Math.PI * 1.22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(196,214,255,0.8)';
  ctx.beginPath();
  ctx.arc(0, -34, 32.5, -Math.PI * 0.32, Math.PI * 0.3);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 26, 34.5, 32.5, 0, -Math.PI * 0.22, Math.PI * 0.24);
  ctx.stroke();
  const topLight = ctx.createRadialGradient(-10, -58, 4, -10, -58, 40);
  topLight.addColorStop(0, 'rgba(255,240,200,0.4)');
  topLight.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = topLight;
  ctx.beginPath();
  ctx.arc(0, -34, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRaja(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // purple cloak silhouette with moonlit rim and tattered hem
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(36, -30, 32, 40);
  ctx.lineTo(20, 50);
  ctx.lineTo(10, 42);
  ctx.lineTo(0, 54);
  ctx.lineTo(-10, 42);
  ctx.lineTo(-20, 50);
  ctx.lineTo(-32, 40);
  ctx.quadraticCurveTo(-36, -30, 0, -52);
  const cloakGrad = ctx.createLinearGradient(-34, -52, 34, 54);
  cloakGrad.addColorStop(0, '#4b3780');
  cloakGrad.addColorStop(0.55, '#33245c');
  cloakGrad.addColorStop(1, '#1d1438');
  ctx.fillStyle = cloakGrad;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#17102b';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-6, -50);
  ctx.quadraticCurveTo(-32, -28, -29, 36);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(196,214,255,0.65)';
  ctx.stroke();
  // clawed paw reaching out of the cloak
  ctx.beginPath();
  ctx.ellipse(34, 6, 9, 13, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = '#8d8fa8';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#17102b';
  ctx.stroke();
  ctx.lineWidth = 2.2;
  [-5, 0, 5].forEach((dy) => {
    ctx.beginPath();
    ctx.moveTo(41, 12 + dy);
    ctx.lineTo(49, 16 + dy);
    ctx.stroke();
  });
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
    ctx.save();
    ctx.shadowColor = 'rgba(255,60,80,0.95)';
    ctx.shadowBlur = 9;
    ctx.beginPath();
    ctx.arc(dx, -40, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ff3355';
    ctx.fill();
    ctx.restore();
  });
  // sly grin with one fang
  ctx.beginPath();
  ctx.arc(1, -27, 8, Math.PI * 0.1, Math.PI * 0.75);
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#3c3e55';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(7, -22);
  ctx.lineTo(9.5, -15);
  ctx.lineTo(4, -20);
  ctx.closePath();
  ctx.fillStyle = '#ffffff';
  ctx.fill();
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
  ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦', 27, -80);
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.fillText('✦', -26, -70);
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
  ctx.globalAlpha = 0.72;
  ctx.translate(0, bob * 0.5);
  drawBoat(ctx, 304, 322, 348, '#4a4a8f', pal);
  ctx.restore();
  // two market boats, wider so the scene fills the panel edge to edge
  ctx.save();
  ctx.translate(0, bob);
  drawBoat(ctx, 168, 456, 336, pal[1], pal);
  ctx.restore();
  ctx.save();
  ctx.translate(0, -bob);
  drawBoat(ctx, 440, 456, 336, pal[0], pal);
  ctx.restore();
  // goods (foreground counter ids 17-19 are drawn later, in front of the
  // hero hull, so their differences stay fully readable)
  const drawGood = (item) => {
    const diff = side === 1 ? diffByItem.get(item.id) : null;
    const shown = mutatedItem(item, diff);
    if (!shown.hidden) {
      ctx.save();
      ctx.translate(shown.x, shown.y + Math.sin(t * 1.6 + item.id) * 1.2);
      GOOD_DRAWERS[shown.kind](ctx, shown.s, PALETTES[shown.pal], shown.label);
      ctx.restore();
    }
    if (diff && diff.kind === 'extra') {
      ctx.save();
      ctx.translate(item.x + diff.dx, item.y + diff.dy);
      GOOD_DRAWERS[diff.extraKind](ctx, item.s * 0.82, PALETTES[diff.extraPal], '9K');
      ctx.restore();
    }
  };
  for (const item of items) {
    if (item.id >= 17 && item.id <= 19) continue;
    drawGood(item);
  }
  // v4 depth: a cool indigo wash + vignette pushes the market boats and
  // their goods one layer back so the foreground hero carries the panel.
  // Light enough that every recolor/vanish stays plainly visible.
  const depth = ctx.createLinearGradient(0, 120, 0, 470);
  depth.addColorStop(0, 'rgba(18,20,58,0.20)');
  depth.addColorStop(0.7, 'rgba(18,20,58,0.12)');
  depth.addColorStop(1, 'rgba(18,20,58,0.02)');
  ctx.fillStyle = depth;
  ctx.fillRect(0, 120, PANEL_W, 350);
  const vig = ctx.createRadialGradient(304, 300, 190, 304, 300, 430);
  vig.addColorStop(0, 'rgba(10,10,40,0)');
  vig.addColorStop(1, 'rgba(10,10,40,0.30)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, PANEL_W, PANEL_H);
  // v4 HERO: giant foreground boat + Mimi dominating the lower panel.
  const heroBob = Math.sin(t * 1.6 + 2) * 2;
  // warm lantern spotlight behind Mimi, cool moon glow above her
  const spot = ctx.createRadialGradient(304, 452, 30, 304, 452, 235);
  spot.addColorStop(0, 'rgba(255,190,100,0.42)');
  spot.addColorStop(0.55, 'rgba(255,170,90,0.16)');
  spot.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(60, 210, 488, 350);
  // soft shadow the hero boat throws on the water
  ctx.beginPath();
  ctx.ellipse(304, 550, 282, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6,16,38,0.5)';
  ctx.fill();
  ctx.save();
  ctx.translate(0, heroBob);
  // hull: high prow ends, deep painterly belly, front lip over Mimi's base
  ctx.beginPath();
  ctx.moveTo(4, 446);
  ctx.quadraticCurveTo(304, 566, 604, 446);
  ctx.lineTo(584, 550);
  ctx.quadraticCurveTo(304, 574, 24, 550);
  ctx.closePath();
  const fgGrad = ctx.createLinearGradient(0, 442, 0, 562);
  fgGrad.addColorStop(0, '#a8743a');
  fgGrad.addColorStop(0.4, '#7d4f24');
  fgGrad.addColorStop(1, '#3f2410');
  ctx.fillStyle = fgGrad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#241a33';
  ctx.stroke();
  // plank seams following the hull curve
  ctx.strokeStyle = 'rgba(36,26,51,0.45)';
  ctx.lineWidth = 2.4;
  [26, 52, 78].forEach((dy) => {
    ctx.beginPath();
    ctx.moveTo(28, 446 + dy);
    ctx.quadraticCurveTo(304, 566 + dy * 0.55, 580, 446 + dy);
    ctx.stroke();
  });
  // painterly brush strokes + grain across the planks (fixed seed: both
  // panels identical, strokes never masquerade as a difference)
  const brush = makeRng('hero-hull-brush');
  for (let i = 0; i < 90; i++) {
    const x = 30 + brush() * 548;
    const topEdge = 446 + Math.pow(Math.abs(x - 304) / 304, 2) * -58 + 58;
    const y = topEdge + 8 + brush() * 62;
    if (y > 552) continue;
    const len = 16 + brush() * 42;
    ctx.strokeStyle = brush() > 0.5
      ? `rgba(255,196,110,${0.10 + brush() * 0.16})`
      : `rgba(40,22,10,${0.12 + brush() * 0.18})`;
    ctx.lineWidth = 2 + brush() * 3.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y + (brush() - 0.5) * 7, x + len, y + (brush() - 0.5) * 5);
    ctx.stroke();
  }
  // double rim light along the gunwale: warm lantern gold over moon silver
  ctx.beginPath();
  ctx.moveTo(10, 450);
  ctx.quadraticCurveTo(304, 568, 598, 450);
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,205,120,0.9)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 457);
  ctx.quadraticCurveTo(304, 573, 594, 457);
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(220,232,255,0.55)';
  ctx.stroke();
  // giant prow spirals framing the hero boat
  [-1, 1].forEach((dir) => {
    const px = dir < 0 ? 26 : 582;
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      ctx.arc(px, 438, 24 - ring * 7, dir < 0 ? Math.PI * 0.4 : Math.PI * 0.6, dir < 0 ? Math.PI * 2.15 : Math.PI * 2.35);
      ctx.lineWidth = 6.5 - ring * 1.4;
      ctx.strokeStyle = ring % 2 === 0 ? pal[0] : '#f4c542';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(px, 438, 25, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(36,26,51,0.7)';
    ctx.stroke();
  });
  ctx.restore();
  // Mimi herself, ~40% larger, seated in the hero boat; soft contact shadow
  ctx.beginPath();
  ctx.ellipse(304, 548, 92, 12, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,12,6,0.42)';
  ctx.fill();
  drawMimi(ctx, 304, 484, 1.42, mood);
  // Raja Tikus lurks in the foreground every night; on the boss night he
  // steps fully into the moonlight, bigger.
  if (night.boss) drawRaja(ctx, 88, 474, 1.16);
  else {
    ctx.save();
    ctx.globalAlpha = 0.95;
    drawRaja(ctx, 74, 490, 0.9);
    ctx.restore();
  }
  // foreground counter goods in front of hull + Mimi (lantern id 19 now
  // reads as the lamp Mimi holds instead of hiding behind her)
  [17, 18, 19].forEach((id) => drawGood(items[id]));
  // hero reflections shimmering in the water strip below the hull
  const refl = makeRng('hero-reflection');
  for (let i = 0; i < 26; i++) {
    const y = 548 + refl() * 11;
    const x = 304 + (refl() - 0.5) * 380 + Math.sin(t * 2.8 + i * 1.6) * 4;
    ctx.fillStyle = i % 3 === 0
      ? `rgba(42,157,143,${0.18 + refl() * 0.2})`
      : `rgba(255,178,84,${0.2 + refl() * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(x, y, 12 + refl() * 30, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawWeather(ctx, night, t);
  ctx.restore();
  // panel frame
  ctx.beginPath();
  ctx.roundRect(1.5, 1.5, PANEL_W - 3, PANEL_H - 3, 18);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255,240,200,0.85)';
  ctx.stroke();
}

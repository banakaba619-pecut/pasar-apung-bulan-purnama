// Pasar Apung Bulan Purnama — spot the difference on a full-moon floating
// market. The tide repaints the market: 12 nights x 5 tide-almanac pages
// = 60 scenes, 13 differences a night (18 boss) = 805 differences.
// Sambal streak x5, twin loupe, blink-compare,
// quadrant hints, coin shop, daily quest, chapter cards, exact forecast.
import { NIGHTS, PANEL_W, PANEL_H, WEATHER_RULES, buildNight, diffCenter, diffCountFor, totalDiffs, drawPanel, drawMimi, drawRaja } from './scene.js';
import { clamp } from './rng.js';
import * as sfx from './audio.js';

const W = 1280;
const H = 800;
const PANEL_Y = 68;
const LEFT_X = 16;
const RIGHT_X = 656;
const BOTTOM_Y = 640;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = params.get('seed') || 'pasar-apung';
const shot = params.get('shot');

const state = {
  screen: 'play', // play | shop | ledger | over
  night: 0,
  tide: 0, // tide-almanac page 0..4 — each page repaints every night
  built: null,
  found: 0,
  score: 0,
  coins: 40,
  streak: 0,
  bestStreak: 0,
  timer: 90,
  hints: 3,
  hintQuadrant: -1,
  hintUntil: 0,
  wrongFlash: 0,
  popups: [],
  stars: new Array(12).fill(0),
  hearts: new Array(12).fill(0),
  upgrades: { hint: 0, lens: 0, time: 0 },
  quest: { text: 'Find 10 differences', goal: 10, done: 0, reward: 30, claimed: false },
  badges: [],
  mouse: { x: -999, y: -999, panel: -1 },
  loupe: false,
  blink: false,
  reticle: { panel: 0, x: 304, y: 300 },
  difficulty: 1,
  stealAt: 0,
  stealMsgUntil: 0,
  startedAt: performance.now(),
  frozen: false,
  message: '',
};

function nightTimer() {
  const base = NIGHTS[state.night].boss ? 60 : 90;
  const scale = [1.35, 1, 0.72][state.difficulty];
  return Math.round(base * scale) + state.upgrades.time * 10;
}

function startNight(index) {
  state.night = index;
  state.built = buildNight(index, `${seed}-tide${state.tide}`);
  state.found = 0;
  state.streak = 0;
  state.timer = nightTimer();
  state.hints = (NIGHTS[index].boss ? 2 : 3) + state.upgrades.hint;
  state.hintQuadrant = -1;
  state.screen = 'play';
  state.stealAt = state.timer - 25;
  announce(`Night ${index + 1}: ${NIGHTS[index].name}, tide page ${state.tide + 1}/5. Raja swapped ${diffCountFor(index)} cargoes.`);
}

function announce(text) {
  state.message = text;
  if (statusEl) statusEl.textContent = text;
}

function leftCount() {
  return diffCountFor(state.night) - state.found;
}

function streakMult() {
  return 1 + Math.min(4, state.streak);
}

function basePoints() {
  return NIGHTS[state.night].boss ? 80 : 40;
}

function hintCost() {
  return NIGHTS[state.night].weather === 'mist' ? 15 : 30;
}

function wrongPenalty() {
  const w = NIGHTS[state.night].weather;
  return w === 'rain' || w === 'storm' ? 8 : 5;
}

function awardBadge(name) {
  if (!state.badges.includes(name)) state.badges.push(name);
}

function tryMark(panel, px, py) {
  if (state.screen !== 'play' || state.frozen) return;
  const { items, diffs } = state.built;
  let hit = null;
  for (const diff of diffs) {
    if (diff.found) continue;
    const item = items[diff.itemId];
    const c = diffCenter(item, diff);
    const dist = Math.hypot(px - c.x, py - c.y);
    if (dist <= Math.max(34, c.r)) { hit = diff; break; }
  }
  if (hit) {
    hit.found = true;
    state.found += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    let pts = basePoints() * streakMult();
    if (hit.golden) pts += 100;
    state.score += pts;
    state.coins += NIGHTS[state.night].festival ? 14 : 8;
    const item = items[hit.itemId];
    const c = diffCenter(item, hit);
    state.popups.push({ x: c.x, y: c.y - 30, text: hit.golden ? `+${pts} GOLDEN!` : `+${pts}`, born: performance.now() });
    sfx.chime(state.streak);
    if (state.streak >= 5) awardBadge('SAMBAL x5');
    state.quest.done = Math.min(state.quest.goal, state.quest.done + 1);
    if (state.quest.done >= state.quest.goal && !state.quest.claimed) {
      state.quest.claimed = true;
      state.coins += state.quest.reward;
      awardBadge('QUEST DONE');
    }
    announce(`Found! ${leftCount()} left.`);
    if (leftCount() === 0) clearNight();
  } else {
    state.streak = 0;
    state.timer = Math.max(0, state.timer - wrongPenalty());
    state.wrongFlash = performance.now() + 650;
    state.popups.push({ x: px, y: py - 24, text: `WRONG -${wrongPenalty()}s`, born: performance.now(), bad: true });
    sfx.thud();
    sfx.splash();
    announce(`Wrong. Minus ${wrongPenalty()} seconds.`);
  }
}

function clearNight() {
  const clearBonus = Math.round(state.timer) * (NIGHTS[state.night].weather === 'clear' ? 3 : 2);
  state.score += clearBonus;
  const ratio = state.timer / nightTimer();
  state.stars[state.night] = ratio > 0.45 ? 3 : ratio > 0.22 ? 2 : 1;
  state.hearts[state.night] = state.stars[state.night];
  if (state.night === 11) awardBadge('RAJA BEATEN');
  sfx.fanfare();
  sfx.bell();
  announce(`Night clear! Bonus +${clearBonus}.`);
  state.screen = state.night >= 11 ? 'ledger' : 'shop';
}

function useHint() {
  if (state.screen !== 'play' || state.hints <= 0 || state.frozen) return;
  const open = state.built.diffs.filter((d) => !d.found);
  if (!open.length) return;
  const diff = open[0];
  const c = diffCenter(state.built.items[diff.itemId], diff);
  state.hintQuadrant = (c.x >= PANEL_W / 2 ? 1 : 0) + (c.y >= PANEL_H / 2 ? 2 : 0);
  state.hintUntil = performance.now() + 2600;
  state.hints -= 1;
  state.score = Math.max(0, state.score - hintCost());
  sfx.plip();
  announce('Hint: check the glowing quadrant.');
}

function buy(kind) {
  const prices = { hint: 60, lens: 80, time: 70 };
  if (state.coins < prices[kind]) { sfx.thud(); return; }
  state.coins -= prices[kind];
  state.upgrades[kind] += 1;
  sfx.chime(3);
  announce(`Bought ${kind} upgrade.`);
}

// ---------- drawing helpers ----------
function pill(x, y, w, h, fill, strokeColor) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (strokeColor) {
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = strokeColor;
    ctx.stroke();
  }
}

function text(str, x, y, size, color, align = 'center', weight = 900) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawTopStrip(t) {
  const night = NIGHTS[state.night];
  pill(16, 8, 430, 52, 'rgba(23,16,48,0.92)', 'rgba(255,240,200,0.5)');
  text(`🌕 PASAR APUNG`, 36, 26, 24, '#ffe8b0', 'left');
  text(`NIGHT ${state.night + 1}/12 · TIDE ${state.tide + 1}/5 · ${night.name}`, 36, 48, 15, '#bcd2ff', 'left', 800);
  // giant LEFT counter, center
  const left = leftCount();
  pill(470, 4, 340, 58, left <= 2 ? '#c1121f' : '#e63946', '#ffe8b0');
  text(`${left} LEFT`, 640, 34, 46, '#ffffff');
  // score / timer / coins
  pill(834, 8, 430, 52, 'rgba(23,16,48,0.92)', 'rgba(255,240,200,0.5)');
  const secs = Math.max(0, Math.ceil(state.timer));
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  text(`★ ${state.score}`, 1010, 25, 23, '#ffd166');
  text(`⏱ ${clock}${secs <= 15 && state.screen === 'play' ? ' !' : ''}`, 1130, 25, 23, secs <= 15 ? '#ff8fab' : '#ffffff');
  text(`🪙 ${state.coins}   💡 ${state.hints}   ${WEATHER_RULES[night.weather]}`, 1049, 48, 14, '#bcd2ff', 'center', 800);
  void t;
}

function drawMarkers(panelX, now) {
  const { items, diffs } = state.built;
  for (const diff of diffs) {
    if (!diff.found) continue;
    const c = diffCenter(items[diff.itemId], diff);
    const pulse = 1 + Math.sin(now / 240 + diff.itemId) * 0.05;
    ctx.save();
    ctx.translate(panelX + c.x, PANEL_Y + c.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = 'rgba(80,255,160,0.9)';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(24, c.r * 0.72), 0, Math.PI * 2);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = diff.golden ? '#ffd166' : '#3ddc84';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.arc(Math.max(24, c.r * 0.72) * 0.72, -Math.max(24, c.r * 0.72) * 0.72, 13, 0, Math.PI * 2);
    ctx.fillStyle = diff.golden ? '#ffd166' : '#3ddc84';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#173a2a';
    ctx.stroke();
    text('✓', Math.max(24, c.r * 0.72) * 0.72, -Math.max(24, c.r * 0.72) * 0.72 + 1, 16, '#173a2a');
    ctx.restore();
  }
}

function drawHintQuadrant(panelX) {
  if (state.hintQuadrant < 0 || performance.now() > state.hintUntil) return;
  const qx = (state.hintQuadrant % 2) * (PANEL_W / 2);
  const qy = Math.floor(state.hintQuadrant / 2) * (PANEL_H / 2);
  ctx.save();
  ctx.setLineDash([12, 9]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffd166';
  ctx.strokeRect(panelX + qx + 8, PANEL_Y + qy + 8, PANEL_W / 2 - 16, PANEL_H / 2 - 16);
  ctx.restore();
}

function drawLoupe(now) {
  if (!state.loupe || state.mouse.panel < 0) return;
  const zoom = (NIGHTS[state.night].weather === 'breeze' ? 2.2 : 1.8) + state.upgrades.lens * 0.25;
  const R = 66;
  [LEFT_X, RIGHT_X].forEach((panelX, side) => {
    const cx = panelX + state.mouse.x;
    const cy = PANEL_Y + state.mouse.y;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(cx, cy);
    ctx.scale(zoom, zoom);
    ctx.translate(-state.mouse.x, -state.mouse.y);
    drawPanel(ctx, state.built, side, now / 1000, 'happy');
    ctx.restore();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = '#f4c542';
    ctx.stroke();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#241a33';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.7, cy + R * 0.7);
    ctx.lineTo(cx + R * 1.18, cy + R * 1.18);
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8a5a2b';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - R * 0.38, cy - R * 0.42, R * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fill();
  });
}

function drawBottomStrip(now) {
  const night = NIGHTS[state.night];
  pill(16, BOTTOM_Y, 1248, 148, 'rgba(23,16,48,0.94)', 'rgba(255,240,200,0.5)');
  // story banner + exact forecast
  const banner = night.boss ? 'RAJA TIKUS HIMSELF!' : `TIDE ${state.tide + 1}/5 · RAJA SWAPPED ${diffCountFor(state.night)}`;
  text(banner, 40, BOTTOM_Y + 30, 27, '#ffd166', 'left');
  const mult = streakMult();
  text(`NEXT FIND ${basePoints() * mult} = ${basePoints()} BASE x${mult} · FIND ${leftCount()} MORE`, 40, BOTTOM_Y + 64, 19, '#ffffff', 'left', 800);
  // sambal streak chilies + flame
  const fx = 640;
  const fy = BOTTOM_Y + 42;
  if (state.streak > 0) {
    const fh = 26 + mult * 11 + Math.sin(now / 90) * 4;
    const grad = ctx.createRadialGradient(fx, fy, 4, fx, fy, fh);
    grad.addColorStop(0, 'rgba(255,220,120,0.95)');
    grad.addColorStop(0.55, 'rgba(255,122,40,0.8)');
    grad.addColorStop(1, 'rgba(230,57,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(fx, fy - fh * 0.25, fh * 0.55, fh * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  text(`🌶 x${mult}`, fx, fy, 30, '#ffffff');
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = i < mult ? 1 : 0.25;
    text('🌶', fx + 74 + i * 30, fy, 22, '#ffffff');
  }
  ctx.globalAlpha = 1;
  // quest + controls
  text(`QUEST ${state.quest.text} ${state.quest.done}/${state.quest.goal}${state.quest.claimed ? ' ✓' : ` → +${state.quest.reward}c`}`, 1240, BOTTOM_Y + 28, 17, '#bcd2ff', 'right', 800);
  text('A tide page · H hint · M loupe · B blink', 1240, BOTTOM_Y + 56, 15, 'rgba(188,210,255,0.8)', 'right', 700);
  // chapter cards: 12 nights, active card glows gold, boss card is royal
  // purple, cleared cards teal with their stars, upcoming cards dim indigo
  for (let i = 0; i < 12; i++) {
    const x = 40 + i * 100;
    const y = BOTTOM_Y + 86;
    const active = i === state.night;
    const done = state.stars[i] > 0;
    const boss = i === 11;
    ctx.save();
    if (active) {
      ctx.shadowColor = 'rgba(244,197,66,0.9)';
      ctx.shadowBlur = 14 + Math.sin(now / 260) * 4;
    }
    pill(
      x, y, 88, 34,
      active ? '#f4c542' : boss ? '#7b2d8b' : done ? '#2a9d8f' : 'rgba(120,134,214,0.28)',
      active ? '#ffffff' : boss ? '#e8b4f0' : done ? 'rgba(167,243,201,0.7)' : 'rgba(188,210,255,0.35)',
    );
    ctx.restore();
    const label = boss ? '👑 BOSS' : done ? `${i + 1} ${'★'.repeat(state.stars[i])}` : `NIGHT ${i + 1}`;
    text(label, x + 44, y + 18, 15, active ? '#241a33' : '#ffffff', 'center', 900);
    if (active) text('▾', x + 44, y - 9, 16, '#f4c542');
  }
  if (performance.now() < state.stealMsgUntil) {
    pill(430, BOTTOM_Y - 46, 420, 40, '#c1121f', '#ffe8b0');
    text('🐀 RAJA STOLE 5 SECONDS!', 640, BOTTOM_Y - 25, 21, '#ffffff');
  }
  if (performance.now() < state.wrongFlash) {
    pill(560, 96, 160, 38, '#c1121f', '#ffffff');
    text(`WRONG -${wrongPenalty()}s`, 640, 116, 19, '#ffffff');
  }
}

function drawPopups(now) {
  state.popups = state.popups.filter((p) => now - p.born < 1100);
  for (const p of state.popups) {
    const age = (now - p.born) / 1100;
    ctx.globalAlpha = 1 - age;
    [LEFT_X, RIGHT_X].forEach((panelX) => {
      text(p.text, panelX + p.x, PANEL_Y + p.y - age * 44, 24, p.bad ? '#ff8fab' : '#a7f3c9');
    });
    ctx.globalAlpha = 1;
  }
}

function drawShop(now) {
  ctx.fillStyle = 'rgba(13,10,34,0.88)';
  ctx.fillRect(0, 0, W, H);
  pill(240, 90, 800, 620, '#241a4d', '#f4c542');
  text('🛶 NIGHT CLEAR!', 640, 150, 46, '#ffd166');
  const stars = state.stars[state.night];
  text('★'.repeat(stars) + '☆'.repeat(3 - stars), 640, 205, 44, '#ffd166');
  text(`Score ${state.score} · Coins 🪙 ${state.coins} · Best streak x${1 + Math.min(4, state.bestStreak)}`, 640, 252, 22, '#ffffff', 'center', 800);
  drawMimi(ctx, 400, 360, 1.15, 'happy');
  const next = NIGHTS[state.night + 1];
  text(`NEXT ▸ NIGHT ${state.night + 2} ${next.name} · ${next.weather.toUpperCase()} · ${diffCountFor(state.night + 1)} DIFFS`, 640, 300, 20, '#bcd2ff', 'center', 800);
  const offers = [
    { kind: 'hint', label: '💡 +1 HINT / NIGHT', price: 60, owned: state.upgrades.hint },
    { kind: 'lens', label: '🔍 STRONGER LOUPE', price: 80, owned: state.upgrades.lens },
    { kind: 'time', label: '⏱ +10s / NIGHT', price: 70, owned: state.upgrades.time },
  ];
  offers.forEach((offer, i) => {
    const y = 430 + i * 74;
    const afford = state.coins >= offer.price;
    pill(500, y - 30, 480, 60, afford ? '#2a9d8f' : 'rgba(255,255,255,0.14)', afford ? '#a7f3c9' : null);
    text(`${offer.label}  ·  🪙 ${offer.price}${offer.owned ? `  (x${offer.owned})` : ''}`, 740, y + 1, 21, '#ffffff');
    offer.box = { x: 500, y: y - 30, w: 480, h: 60 };
  });
  state.shopOffers = offers;
  pill(500, 652 - 30, 480, 60, '#e63946', '#ffe8b0');
  text(`▶ SAIL TO NIGHT ${state.night + 2}`, 740, 653, 24, '#ffffff');
  state.shopSail = { x: 500, y: 622, w: 480, h: 60 };
  text('Click an upgrade, then sail on. Keys 4/5/6 buy, Enter sails.', 640, 692 - 8, 16, 'rgba(188,210,255,0.85)', 'center', 700);
  void now;
}

function drawLedger(now) {
  ctx.fillStyle = 'rgba(13,10,34,0.9)';
  ctx.fillRect(0, 0, W, H);
  pill(190, 70, 900, 660, '#241a4d', '#f4c542');
  text('🌕 FULL-MOON LEDGER', 640, 130, 44, '#ffd166');
  const totalStars = state.stars.reduce((a, b) => a + b, 0);
  text(`${totalDiffs() * 5} differences · 60 tide scenes · ★ ${totalStars}/36 · score ${state.score}`, 640, 178, 23, '#ffffff', 'center', 800);
  drawMimi(ctx, 330, 330, 1.3, 'happy');
  drawRaja(ctx, 950, 330, 1.15);
  for (let i = 0; i < 12; i++) {
    const col = i % 6;
    const row = Math.floor(i / 6);
    const x = 300 + col * 118;
    const y = 470 + row * 86;
    pill(x - 52, y - 34, 104, 68, i === 11 ? '#7b2d8b' : 'rgba(255,255,255,0.12)', null);
    text(i === 11 ? '👑 BOSS' : `NIGHT ${i + 1}`, x, y - 14, 15, '#bcd2ff', 'center', 800);
    text(state.stars[i] ? '★'.repeat(state.stars[i]) : '—', x, y + 14, 20, '#ffd166');
  }
  if (state.badges.length) {
    text(`BADGES: ${state.badges.join(' · ')}`, 640, 660, 18, '#a7f3c9', 'center', 800);
  }
  text('Press R to sail the river again', 640, 700, 18, 'rgba(188,210,255,0.9)', 'center', 700);
  // confetti
  for (let i = 0; i < 60; i++) {
    const x = (i * 173 + now * 0.06 * (1 + (i % 5))) % W;
    const y = (i * 97 + now * 0.11 * (1 + (i % 3))) % H;
    ctx.fillStyle = ['#ffd166', '#ef476f', '#2a9d8f', '#bcd2ff'][i % 4];
    ctx.fillRect(x, y, 7, 11);
  }
}

function drawOver() {
  ctx.fillStyle = 'rgba(13,10,34,0.88)';
  ctx.fillRect(0, 0, W, H);
  pill(340, 230, 600, 330, '#241a4d', '#e63946');
  text('🔔 THE BELL RANG!', 640, 300, 42, '#ff8fab');
  drawMimi(ctx, 640, 420, 1.1, 'worried');
  text(`Night ${state.night + 1} · ${state.found}/${diffCountFor(state.night)} found · score ${state.score}`, 640, 510, 21, '#ffffff', 'center', 800);
  text('Press R to retry this night', 640, 545, 18, '#bcd2ff', 'center', 700);
}

function render(now) {
  const t = state.frozen ? 12.5 : now / 1000;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#141038');
  grad.addColorStop(1, '#0d2c4a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const mood = state.streak >= 3 ? 'happy' : state.timer <= 15 ? 'worried' : 'calm';
  // blink-compare: hold B and the right panel flashes the original
  const blinkSide = state.blink && Math.floor(now / 450) % 2 === 0 ? 0 : 1;
  ctx.save();
  ctx.translate(LEFT_X, PANEL_Y);
  drawPanel(ctx, state.built, 0, t, mood);
  ctx.restore();
  ctx.save();
  ctx.translate(RIGHT_X, PANEL_Y);
  drawPanel(ctx, state.built, blinkSide, t, mood);
  ctx.restore();
  if (state.blink) {
    pill(560, PANEL_Y + 10, 160, 36, '#f4c542', '#241a33');
    text(blinkSide === 0 ? '◐ ORIGINAL' : '◑ CHANGED', 640, PANEL_Y + 29, 17, '#241a33');
  }
  drawMarkers(LEFT_X, now);
  drawMarkers(RIGHT_X, now);
  drawHintQuadrant(LEFT_X);
  drawHintQuadrant(RIGHT_X);
  // keyboard reticle
  if (state.screen === 'play') {
    const rx = (state.reticle.panel === 0 ? LEFT_X : RIGHT_X) + state.reticle.x;
    const ry = PANEL_Y + state.reticle.y;
    ctx.strokeStyle = 'rgba(255,232,176,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(rx, ry, 20, 0, Math.PI * 2);
    ctx.moveTo(rx - 28, ry); ctx.lineTo(rx - 10, ry);
    ctx.moveTo(rx + 10, ry); ctx.lineTo(rx + 28, ry);
    ctx.moveTo(rx, ry - 28); ctx.lineTo(rx, ry - 10);
    ctx.moveTo(rx, ry + 10); ctx.lineTo(rx, ry + 28);
    ctx.stroke();
  }
  drawLoupe(now);
  drawTopStrip(t);
  drawBottomStrip(now);
  drawPopups(now);
  if (state.screen === 'shop') drawShop(now);
  if (state.screen === 'ledger') drawLedger(now);
  if (state.screen === 'over') drawOver();
}

let lastTick = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTick) / 1000);
  lastTick = now;
  if (state.screen === 'play' && !state.frozen) {
    state.timer -= dt;
    if (state.stealAt > 0 && state.timer <= state.stealAt && state.timer > 8) {
      state.stealAt = 0;
      state.timer = Math.max(0, state.timer - 5);
      state.stealMsgUntil = now + 2400;
      sfx.splash();
      announce('Raja Tikus stole 5 seconds!');
    }
    if (state.timer <= 0) {
      state.timer = 0;
      state.screen = 'over';
      sfx.bell();
      announce('The bell rang. Press R to retry.');
    }
  }
  render(now);
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
  canvas.style.margin = `${Math.max(0, (window.innerHeight - H * scale) / 2)}px auto`;
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

function panelAt(x, y) {
  if (y < PANEL_Y || y > PANEL_Y + PANEL_H) return null;
  if (x >= LEFT_X && x <= LEFT_X + PANEL_W) return { panel: 0, px: x - LEFT_X, py: y - PANEL_Y };
  if (x >= RIGHT_X && x <= RIGHT_X + PANEL_W) return { panel: 1, px: x - RIGHT_X, py: y - PANEL_Y };
  return null;
}

canvas.addEventListener('pointermove', (event) => {
  const p = toLogical(event);
  const hit = panelAt(p.x, p.y);
  if (hit) {
    state.mouse = { x: hit.px, y: hit.py, panel: hit.panel };
    state.reticle = { panel: hit.panel, x: hit.px, y: hit.py };
  } else {
    state.mouse.panel = -1;
  }
});

canvas.addEventListener('pointerdown', (event) => {
  const p = toLogical(event);
  if (state.screen === 'shop') {
    for (const offer of state.shopOffers || []) {
      const b = offer.box;
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) buy(offer.kind);
    }
    const s = state.shopSail;
    if (s && p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) startNight(state.night + 1);
    return;
  }
  const hit = panelAt(p.x, p.y);
  if (hit) tryMark(hit.panel, hit.px, hit.py);
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'h') useHint();
  else if (key === 'm') state.loupe = !state.loupe;
  else if (key === 'b') state.blink = !state.blink;
  else if (key === 'a' && state.screen === 'play') { state.tide = (state.tide + 1) % 5; startNight(state.night); }
  else if (key === '0') sfx.setMuted(!sfx.isMuted());
  else if (key === 'r') {
    if (state.screen === 'ledger') {
      state.score = 0; state.coins = 40; state.stars.fill(0); state.badges = [];
      state.upgrades = { hint: 0, lens: 0, time: 0 };
      state.quest = { text: 'Find 10 differences', goal: 10, done: 0, reward: 30, claimed: false };
      startNight(0);
    } else if (state.screen === 'over' || state.screen === 'play') startNight(state.night);
  } else if (key === '1' || key === '2' || key === '3') {
    state.difficulty = Number(key) - 1;
    if (state.screen === 'play') state.timer = nightTimer();
  } else if (state.screen === 'shop' && (key === '4' || key === '5' || key === '6')) {
    buy(['hint', 'lens', 'time'][Number(key) - 4]);
  } else if (state.screen === 'shop' && key === 'enter') {
    startNight(state.night + 1);
  } else if (key.startsWith('arrow')) {
    event.preventDefault();
    const step = event.shiftKey ? 42 : 18;
    if (key === 'arrowleft') state.reticle.x = clamp(state.reticle.x - step, 10, PANEL_W - 10);
    if (key === 'arrowright') state.reticle.x = clamp(state.reticle.x + step, 10, PANEL_W - 10);
    if (key === 'arrowup') state.reticle.y = clamp(state.reticle.y - step, 10, PANEL_H - 10);
    if (key === 'arrowdown') state.reticle.y = clamp(state.reticle.y + step, 10, PANEL_H - 10);
    if (key === 'arrowleft' && state.reticle.x <= 12) state.reticle.panel = 0;
    if (key === 'arrowright' && state.reticle.x >= PANEL_W - 12) state.reticle.panel = 1;
  } else if (key === 'enter' && state.screen === 'play') {
    tryMark(state.reticle.panel, state.reticle.x, state.reticle.y);
  } else if (key === 'tab') {
    event.preventDefault();
    state.reticle.panel = state.reticle.panel === 0 ? 1 : 0;
  }
});

window.addEventListener('resize', fitCanvas);
fitCanvas();

// Screenshot staging: deterministic frozen scenes for the dossier cover.
function stageShot(name) {
  state.frozen = true;
  if (name === 'cover') {
    startNight(3);
    state.score = 1240;
    state.coins = 96;
    state.streak = 3;
    state.bestStreak = 3;
    state.timer = 47;
    state.quest.done = 7;
    state.stars = [3, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    state.built.diffs.slice(0, 10).forEach((d) => { d.found = true; });
    state.found = 10;
    state.loupe = true;
    const open = state.built.diffs[10];
    const c = diffCenter(state.built.items[open.itemId], open);
    state.mouse = { x: c.x, y: c.y, panel: 1 };
    state.reticle = { panel: 1, x: c.x, y: c.y };
  } else if (name === 'shop') {
    startNight(3);
    state.score = 1680;
    state.coins = 132;
    state.stars = [3, 2, 3, 3, 0, 0, 0, 0, 0, 0, 0, 0];
    state.bestStreak = 5;
    state.quest.done = 10;
    state.quest.claimed = true;
    state.screen = 'shop';
  } else if (name === 'boss') {
    startNight(11);
    state.score = 4860;
    state.coins = 210;
    state.streak = 4;
    state.timer = 38;
    state.stars = [3, 2, 3, 3, 2, 3, 2, 3, 2, 3, 2, 0];
    state.built.diffs.slice(0, 12).forEach((d) => { d.found = true; });
    state.found = 12;
    state.loupe = true;
    const open = state.built.diffs[12];
    const c = diffCenter(state.built.items[open.itemId], open);
    state.mouse = { x: c.x, y: c.y, panel: 0 };
  } else if (name === 'ledger') {
    startNight(11);
    state.score = 6240;
    state.stars = [3, 2, 3, 3, 2, 3, 2, 3, 3, 3, 2, 3];
    state.badges = ['SAMBAL x5', 'QUEST DONE', 'RAJA BEATEN'];
    state.screen = 'ledger';
  }
}

// Read-only snapshot hook for automated play-tests and screenshot staging.
window.__pasar = {
  snapshot() {
    return {
      screen: state.screen,
      night: state.night + 1,
      found: state.found,
      left: leftCount(),
      score: state.score,
      coins: state.coins,
      hints: state.hints,
      streak: state.streak,
      timer: Math.round(state.timer),
      differences: state.built.diffs.map((d) => {
        const c = diffCenter(state.built.items[d.itemId], d);
        return { x: Math.round(c.x), y: Math.round(c.y), kind: d.kind, found: d.found, golden: d.golden };
      }),
    };
  },
};

if (shot) stageShot(shot);
else startNight(0);
requestAnimationFrame(frame);

// Market goods painted with canvas paths. Each good is drawn centered on
// (0,0) inside a box of half-size s, in a warm lantern-lit palette with a
// thick dark outline so it stays readable when the cover is shrunk.

export const PALETTES = {
  mango: ['#ffb340', '#ff8a3d', '#ffd166'],
  chili: ['#e63946', '#c1121f', '#ff6b5e'],
  lime: ['#8ac926', '#5a9e2f', '#c6e265'],
  grape: ['#7b5ea7', '#5e4785', '#a98fd0'],
  berry: ['#ef476f', '#c9184a', '#ff8fab'],
  teal: ['#2a9d8f', '#1d7268', '#57c4b8'],
  gold: ['#f4c542', '#d9a521', '#ffe08a'],
  clay: ['#c97b4a', '#a85f33', '#e8a87c'],
};

const OUTLINE = '#241a33';

function stroke(ctx, width) {
  ctx.lineWidth = width;
  ctx.strokeStyle = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.stroke();
}

function circle(ctx, x, y, r, fill, width = 3) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  stroke(ctx, width);
}

function ellipse(ctx, x, y, rx, ry, fill, width = 3) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  stroke(ctx, width);
}

function rrect(ctx, x, y, w, h, r, fill, width = 3) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  stroke(ctx, width);
}

function shine(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill();
}

export function drawLantern(ctx, s, pal) {
  // painterly layered glow: wide warm halo + bright core
  const glow = ctx.createRadialGradient(0, 0, s * 0.15, 0, 0, s * 2.55);
  glow.addColorStop(0, 'rgba(255,214,120,0.72)');
  glow.addColorStop(0.42, 'rgba(255,178,84,0.34)');
  glow.addColorStop(1, 'rgba(255,178,84,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, s * 2.55, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(0, 0, 1, 0, 0, s * 0.95);
  core.addColorStop(0, 'rgba(255,246,214,0.85)');
  core.addColorStop(1, 'rgba(255,246,214,0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, s * 0.95, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.25);
  ctx.lineTo(0, -s * 0.78);
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ellipse(ctx, 0, 0, s * 0.72, s * 0.85, pal[0], 3.5);
  ctx.strokeStyle = 'rgba(36,26,51,0.45)';
  ctx.lineWidth = 2;
  for (const k of [-0.45, 0, 0.45]) {
    ctx.beginPath();
    ctx.ellipse(0, 0, Math.abs(k) * s + s * 0.12, s * 0.85, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  rrect(ctx, -s * 0.34, -s * 0.98, s * 0.68, s * 0.24, 4, '#8a5a2b');
  rrect(ctx, -s * 0.34, s * 0.74, s * 0.68, s * 0.24, 4, '#8a5a2b');
  ctx.beginPath();
  ctx.moveTo(0, s * 0.98);
  ctx.lineTo(0, s * 1.3);
  ctx.lineWidth = 3;
  ctx.strokeStyle = pal[1];
  ctx.stroke();
  shine(ctx, -s * 0.3, -s * 0.35, s * 0.16);
}

export function drawFruitPile(ctx, s, pal) {
  ellipse(ctx, 0, s * 0.62, s * 0.95, s * 0.34, '#8a5a2b', 3.5);
  const spots = [[-0.55, 0.28], [0, 0.34], [0.55, 0.28], [-0.28, -0.05], [0.28, -0.05], [0, -0.42]];
  spots.forEach(([x, y], i) => {
    circle(ctx, x * s, y * s, s * 0.34, pal[i % 3], 3);
    shine(ctx, x * s - s * 0.11, y * s - s * 0.12, s * 0.09);
  });
  ctx.beginPath();
  ctx.ellipse(s * 0.14, -s * 0.82, s * 0.24, s * 0.11, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = '#5a9e2f';
  ctx.fill();
  stroke(ctx, 2.5);
}

export function drawJar(ctx, s, pal) {
  rrect(ctx, -s * 0.52, -s * 0.55, s * 1.04, s * 1.35, s * 0.3, pal[2], 3.5);
  rrect(ctx, -s * 0.52, -s * 0.05, s * 1.04, s * 0.85, s * 0.28, pal[0], 0);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-s * 0.52, -s * 0.55, s * 1.04, s * 1.35, s * 0.3);
  ctx.clip();
  ctx.fillStyle = pal[0];
  ctx.fillRect(-s * 0.52, s * 0.02, s * 1.04, s * 0.8);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-s * 0.38, -s * 0.45, s * 0.18, s * 1.1);
  ctx.restore();
  rrect(ctx, -s * 0.4, -s * 0.85, s * 0.8, s * 0.34, 5, '#8a5a2b', 3);
  circle(ctx, 0, -s * 0.95, s * 0.14, pal[1], 2.5);
}

export function drawFish(ctx, s, pal) {
  ctx.save();
  ctx.rotate(-0.18);
  ctx.beginPath();
  ctx.moveTo(-s * 0.95, 0);
  ctx.quadraticCurveTo(-s * 0.2, -s * 0.62, s * 0.55, -s * 0.3);
  ctx.quadraticCurveTo(s * 0.95, 0, s * 0.55, s * 0.3);
  ctx.quadraticCurveTo(-s * 0.2, s * 0.62, -s * 0.95, 0);
  ctx.fillStyle = pal[0];
  ctx.fill();
  stroke(ctx, 3.5);
  ctx.beginPath();
  ctx.moveTo(s * 0.55, 0);
  ctx.lineTo(s * 1.05, -s * 0.45);
  ctx.lineTo(s * 1.05, s * 0.45);
  ctx.closePath();
  ctx.fillStyle = pal[1];
  ctx.fill();
  stroke(ctx, 3);
  ctx.strokeStyle = 'rgba(36,26,51,0.4)';
  ctx.lineWidth = 2;
  for (const x of [-0.45, -0.1, 0.25]) {
    ctx.beginPath();
    ctx.arc(x * s, 0, s * 0.34, -1.1, 1.1);
    ctx.stroke();
  }
  circle(ctx, -s * 0.62, -s * 0.12, s * 0.11, '#ffffff', 2);
  circle(ctx, -s * 0.62, -s * 0.12, s * 0.055, OUTLINE, 0);
  ctx.restore();
}

export function drawFlowers(ctx, s, pal) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.1);
  ctx.lineTo(s * 0.42, s * 0.1);
  ctx.lineTo(s * 0.26, s * 0.95);
  ctx.lineTo(-s * 0.26, s * 0.95);
  ctx.closePath();
  ctx.fillStyle = '#2a9d8f';
  ctx.fill();
  stroke(ctx, 3.5);
  const blooms = [[-0.5, -0.35], [0, -0.62], [0.5, -0.35], [-0.25, -0.05], [0.25, -0.05]];
  blooms.forEach(([x, y], i) => {
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      circle(ctx, x * s + Math.cos(a) * s * 0.17, y * s + Math.sin(a) * s * 0.17, s * 0.16, pal[i % 3], 2);
    }
    circle(ctx, x * s, y * s, s * 0.13, '#ffd166', 2);
  });
}

export function drawSack(ctx, s, pal) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.3, -s * 0.55);
  ctx.quadraticCurveTo(-s * 0.95, -s * 0.1, -s * 0.8, s * 0.55);
  ctx.quadraticCurveTo(-s * 0.6, s * 0.95, 0, s * 0.95);
  ctx.quadraticCurveTo(s * 0.6, s * 0.95, s * 0.8, s * 0.55);
  ctx.quadraticCurveTo(s * 0.95, -s * 0.1, s * 0.3, -s * 0.55);
  ctx.closePath();
  ctx.fillStyle = '#d9b380';
  ctx.fill();
  stroke(ctx, 3.5);
  ellipse(ctx, 0, -s * 0.55, s * 0.42, s * 0.2, pal[0], 3);
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, -s * 0.38);
  ctx.quadraticCurveTo(0, -s * 0.2, s * 0.42, -s * 0.38);
  ctx.lineWidth = 4;
  ctx.strokeStyle = pal[1];
  ctx.stroke();
  circle(ctx, -s * 0.25, s * 0.35, s * 0.1, pal[1], 0);
  circle(ctx, s * 0.2, s * 0.55, s * 0.1, pal[0], 0);
  circle(ctx, s * 0.35, s * 0.2, s * 0.08, pal[2], 0);
}

export function drawBasket(ctx, s, pal) {
  const eggs = [[-0.45, -0.18], [0, -0.3], [0.45, -0.18], [-0.22, -0.5], [0.22, -0.5]];
  eggs.forEach(([x, y]) => ellipse(ctx, x * s, y * s, s * 0.24, s * 0.3, pal[2], 2.5));
  ctx.beginPath();
  ctx.moveTo(-s * 0.9, -s * 0.05);
  ctx.lineTo(s * 0.9, -s * 0.05);
  ctx.lineTo(s * 0.62, s * 0.85);
  ctx.lineTo(-s * 0.62, s * 0.85);
  ctx.closePath();
  ctx.fillStyle = '#b07a3f';
  ctx.fill();
  stroke(ctx, 3.5);
  ctx.strokeStyle = 'rgba(36,26,51,0.45)';
  ctx.lineWidth = 2.5;
  for (const y of [0.2, 0.45, 0.68]) {
    ctx.beginPath();
    ctx.moveTo(-s * (0.9 - y * 0.3), s * y);
    ctx.lineTo(s * (0.9 - y * 0.3), s * y);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, -s * 0.05, s * 0.72, Math.PI, 0);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5a2b';
  ctx.stroke();
}

export function drawSign(ctx, s, pal, label) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-s * 0.07, s * 0.2, s * 0.14, s * 0.85);
  stroke(ctx, 0);
  rrect(ctx, -s * 0.95, -s * 0.8, s * 1.9, s * 1.05, 8, '#fff3d6', 4);
  rrect(ctx, -s * 0.95, -s * 0.8, s * 1.9, s * 0.34, 8, pal[0], 0);
  ctx.fillStyle = OUTLINE;
  ctx.font = `900 ${Math.round(s * 0.62)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label || '5K', 0, s * 0.02);
}

export function drawChiliString(ctx, s, pal) {
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.1);
  ctx.lineTo(0, s * 1.0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#5a9e2f';
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const y = -s * 0.75 + i * s * 0.42;
    const dir = i % 2 === 0 ? 1 : -1;
    ctx.save();
    ctx.translate(dir * s * 0.28, y);
    ctx.rotate(dir * 0.7);
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.3);
    ctx.quadraticCurveTo(s * 0.3, 0, 0, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.16, 0, 0, -s * 0.3);
    ctx.fillStyle = pal[i % 3];
    ctx.fill();
    stroke(ctx, 2.5);
    ctx.restore();
  }
}

export function drawCake(ctx, s, pal) {
  ellipse(ctx, 0, s * 0.78, s * 0.95, s * 0.2, '#e8e3f5', 3);
  rrect(ctx, -s * 0.78, s * 0.05, s * 1.56, s * 0.68, 8, pal[2], 3.5);
  rrect(ctx, -s * 0.58, -s * 0.48, s * 1.16, s * 0.55, 8, pal[0], 3.5);
  ctx.fillStyle = '#fff7ea';
  ctx.beginPath();
  ctx.roundRect(-s * 0.58, -s * 0.48, s * 1.16, s * 0.24, 8);
  ctx.fill();
  [-0.35, 0, 0.35].forEach((x) => {
    circle(ctx, x * s, -s * 0.62, s * 0.15, '#e63946', 2.5);
    shine(ctx, x * s - s * 0.05, -s * 0.68, s * 0.045);
  });
}

export function drawUmbrella(ctx, s, pal) {
  ctx.beginPath();
  ctx.moveTo(0, s * 0.1);
  ctx.lineTo(0, s * 0.95);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#8a5a2b';
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a0 = Math.PI + (i / 6) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 6) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.12);
    ctx.arc(0, s * 0.12, s * 1.0, a0, a1);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? pal[0] : '#fff3d6';
    ctx.fill();
    stroke(ctx, 2.5);
  }
  circle(ctx, 0, -s * 0.95, s * 0.1, pal[1], 2);
}

export function drawDrum(ctx, s, pal) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, -s * 0.55);
  ctx.quadraticCurveTo(-s * 0.95, 0, -s * 0.72, s * 0.6);
  ctx.lineTo(s * 0.72, s * 0.6);
  ctx.quadraticCurveTo(s * 0.95, 0, s * 0.72, -s * 0.55);
  ctx.closePath();
  ctx.fillStyle = pal[0];
  ctx.fill();
  stroke(ctx, 3.5);
  ellipse(ctx, 0, -s * 0.55, s * 0.72, s * 0.24, '#fff3d6', 3);
  ctx.strokeStyle = 'rgba(36,26,51,0.55)';
  ctx.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * s * 0.3, -s * 0.45);
    ctx.lineTo(i * s * 0.36, s * 0.5);
    ctx.stroke();
  }
}

export function drawKite(ctx, s, pal) {
  ctx.save();
  ctx.rotate(0.35);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.0);
  ctx.lineTo(s * 0.68, 0);
  ctx.lineTo(0, s * 1.0);
  ctx.lineTo(-s * 0.68, 0);
  ctx.closePath();
  ctx.fillStyle = pal[0];
  ctx.fill();
  stroke(ctx, 3.5);
  ctx.beginPath();
  ctx.moveTo(0, -s * 1.0);
  ctx.lineTo(0, s * 1.0);
  ctx.moveTo(-s * 0.68, 0);
  ctx.lineTo(s * 0.68, 0);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(36,26,51,0.5)';
  ctx.stroke();
  circle(ctx, 0, 0, s * 0.18, pal[2], 2.5);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(s * 0.3, s * 0.85);
  ctx.quadraticCurveTo(s * 0.7, s * 1.15, s * 0.35, s * 1.45);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = pal[1];
  ctx.stroke();
}

export const GOOD_DRAWERS = {
  lantern: drawLantern,
  fruit: drawFruitPile,
  jar: drawJar,
  fish: drawFish,
  flowers: drawFlowers,
  sack: drawSack,
  basket: drawBasket,
  sign: drawSign,
  chili: drawChiliString,
  cake: drawCake,
  umbrella: drawUmbrella,
  drum: drawDrum,
  kite: drawKite,
};

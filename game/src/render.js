// Canvas painter for Fogharbor: sea, island, roads, landmarks, people, vehicles,
// fog and the day-night tint. All art is drawn in code; there are no image files.

import { WORLD, LAND, DECKS, HILL, LANDMARKS, ROADS, SHELLS, seeded, isLand } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;

function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function blob(ctx, x, y, r, fill) {
  ellipse(ctx, x, y, r, r * 0.82, fill);
}

function label(ctx, text, x, y, size = 17, fg = '#fff8e7') {
  ctx.font = `700 ${size}px Georgia, serif`;
  const w = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(24,42,52,0.78)';
  ctx.beginPath();
  ctx.roundRect(x - w / 2, y - size - 7, w, size + 14, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,232,180,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

// Fixed decoration points, scattered once from a seed.
const decor = (() => {
  const rand = seeded(4451);
  const waves = [];
  const grass = [];
  const flowers = [];
  let guard = 0;
  while (waves.length < 260 && guard++ < 8000) {
    const x = rand() * WORLD.w;
    const y = rand() * WORLD.h;
    if (!isLand(x, y)) waves.push({ x, y, r: 14 + rand() * 30, p: rand() * 6.28 });
  }
  guard = 0;
  while (grass.length < 900 && guard++ < 20000) {
    const x = rand() * WORLD.w;
    const y = rand() * WORLD.h;
    if (isLand(x, y)) grass.push({ x, y, r: 5 + rand() * 13, tone: rand() });
  }
  guard = 0;
  while (flowers.length < 220 && guard++ < 12000) {
    const x = rand() * WORLD.w;
    const y = rand() * WORLD.h;
    if (isLand(x, y)) flowers.push({ x, y, c: ['#f6d365', '#f2a7bb', '#ffffff', '#c9a7eb'][(rand() * 4) | 0] });
  }
  return { waves, grass, flowers };
})();

export function darkness(dayT) {
  // 0 at noon, 1 deep night. dayT: 0 dawn, 0.5 noon, 0.78 dusk, 0.92 night.
  const stops = [[0, 0.35], [0.18, 0.05], [0.5, 0], [0.72, 0.18], [0.82, 0.55], [0.92, 0.85], [1, 0.35]];
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, va] = stops[i];
    const [b, vb] = stops[i + 1];
    if (dayT >= a && dayT <= b) return va + (vb - va) * ((dayT - a) / (b - a));
  }
  return 0;
}

function drawSea(ctx, s, t) {
  const g = ctx.createLinearGradient(0, s.cam.y - 400, 0, s.cam.y + 900);
  g.addColorStop(0, '#5ea8c4');
  g.addColorStop(0.55, '#3f8fb4');
  g.addColorStop(1, '#2c739c');
  ctx.fillStyle = g;
  ctx.fillRect(s.cam.x - 720, s.cam.y - 460, 1440 / s.cam.zoom + 400, 1000 / s.cam.zoom + 400);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2.4;
  for (const w of decor.waves) {
    const sway = Math.sin(t * 0.9 + w.p) * 7;
    ctx.beginPath();
    ctx.arc(w.x + sway, w.y, w.r, Math.PI * 1.08, Math.PI * 1.62);
    ctx.stroke();
  }
  // Foam ring where sea meets sand.
  for (const e of LAND) {
    ctx.beginPath();
    ctx.ellipse(e.x, e.y, e.rx * 1.015, e.ry * 1.03, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 7;
    ctx.stroke();
  }
}

function drawIsland(ctx) {
  for (const e of LAND) ellipse(ctx, e.x, e.y, e.rx, e.ry, '#eed9a4'); // sand rim
  for (const e of LAND) ellipse(ctx, e.x, e.y, e.rx * 0.955, e.ry * 0.94, '#79b264'); // grass
  ellipse(ctx, HILL.x, HILL.y, HILL.rx, HILL.ry, 'rgba(96,150,84,0.85)');
  ellipse(ctx, HILL.x, HILL.y - 24, HILL.rx * 0.66, HILL.ry * 0.62, 'rgba(126,178,96,0.9)');
  for (const p of decor.grass) {
    blob(ctx, p.x, p.y, p.r, p.tone > 0.5 ? 'rgba(90,158,78,0.5)' : 'rgba(140,196,108,0.45)');
  }
  for (const f of decor.flowers) blob(ctx, f.x, f.y, 3.4, f.c);
  // Town plaza and market square.
  ellipse(ctx, 1180, 820, 150, 104, '#d9c49a');
  ellipse(ctx, 1180, 820, 118, 80, '#e3d0a8');
  ellipse(ctx, 470, 1015, 168, 112, '#d9c49a');
  ellipse(ctx, 1930, 860, 128, 86, '#d9c49a');
}

function drawRoads(ctx) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of ROADS) {
    for (const [width, color] of [[44, '#c8ab7c'], [34, '#dec79c']]) {
      ctx.beginPath();
      road.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  // Shrine steps.
  ctx.strokeStyle = '#b9b3a4';
  ctx.lineWidth = 5;
  for (let i = 0; i < 7; i++) {
    const y = 500 - i * 17;
    ctx.beginPath();
    ctx.moveTo(612 - i * 2, y);
    ctx.lineTo(692 + i * 2, y - 8);
    ctx.stroke();
  }
}

function drawDecks(ctx) {
  for (const d of DECKS) {
    ctx.fillStyle = d.kind === 'bridge' ? '#9a6b44' : '#8a5f3d';
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.strokeStyle = 'rgba(60,38,20,0.45)';
    ctx.lineWidth = 2;
    const horizontal = d.w > d.h;
    for (let p = 12; p < (horizontal ? d.w : d.h); p += 24) {
      ctx.beginPath();
      if (horizontal) { ctx.moveTo(d.x + p, d.y); ctx.lineTo(d.x + p, d.y + d.h); }
      else { ctx.moveTo(d.x, d.y + p); ctx.lineTo(d.x + d.w, d.y + p); }
      ctx.stroke();
    }
    ctx.fillStyle = '#6e4a2c';
    const posts = Math.floor((horizontal ? d.w : d.h) / 56);
    for (let i = 0; i <= posts; i++) {
      const t = posts ? i / posts : 0;
      if (horizontal) {
        blob(ctx, d.x + t * d.w, d.y + 3, 6, '#6e4a2c');
        blob(ctx, d.x + t * d.w, d.y + d.h - 3, 6, '#6e4a2c');
      } else {
        blob(ctx, d.x + 3, d.y + t * d.h, 6, '#6e4a2c');
        blob(ctx, d.x + d.w - 3, d.y + t * d.h, 6, '#6e4a2c');
      }
    }
  }
}

function drawHouse(ctx, h, dark) {
  ellipse(ctx, h.x + 8, h.y + h.h * 0.52, h.w * 0.62, 13, 'rgba(40,70,40,0.28)');
  ctx.fillStyle = h.wall;
  ctx.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(h.x - h.w / 2 - 9, h.y - h.h / 2 + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 - 30);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y - h.h / 2 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - h.h / 2 - 30);
  ctx.lineTo(h.x + h.w / 2 + 9, h.y - h.h / 2 + 4);
  ctx.lineTo(h.x, h.y - h.h / 2 + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(h.x - 8, h.y + h.h / 2 - 26, 16, 26);
  const win = dark > 0.25 ? '#ffd97a' : '#9fc6d8';
  ctx.fillStyle = win;
  ctx.fillRect(h.x - h.w / 2 + 9, h.y - 8, 13, 13);
  ctx.fillRect(h.x + h.w / 2 - 22, h.y - 8, 13, 13);
  if (dark > 0.25) {
    ellipse(ctx, h.x, h.y + 4, h.w * 0.75, 30, `rgba(255,190,90,${0.10 * dark})`);
  }
}

function drawTree(ctx, tr) {
  ellipse(ctx, tr.x + 7, tr.y + tr.r * 0.75, tr.r * 0.95, tr.r * 0.34, 'rgba(40,70,40,0.30)');
  ctx.fillStyle = '#6e4a2c';
  ctx.fillRect(tr.x - 4, tr.y - 4, 8, tr.r * 0.85);
  if (tr.pine) {
    const greens = ['#2f6b4f', '#35785a', '#2a5f46'];
    for (let i = 0; i < 3; i++) {
      const w = tr.r * (1.25 - i * 0.3);
      const top = tr.y - tr.r * (0.7 + i * 0.75);
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(tr.x - w, top + tr.r * 0.95);
      ctx.lineTo(tr.x, top);
      ctx.lineTo(tr.x + w, top + tr.r * 0.95);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const base = tr.tone > 0.5 ? '#4e9a52' : '#5da85c';
    blob(ctx, tr.x, tr.y - tr.r * 0.75, tr.r, base);
    blob(ctx, tr.x - tr.r * 0.55, tr.y - tr.r * 0.4, tr.r * 0.66, '#67b468');
    blob(ctx, tr.x + tr.r * 0.5, tr.y - tr.r * 0.45, tr.r * 0.6, '#478f4e');
    blob(ctx, tr.x - tr.r * 0.25, tr.y - tr.r * 1.0, tr.r * 0.42, 'rgba(255,255,220,0.35)');
  }
}

function drawMarket(ctx, dark, row) {
  const allStalls = [[395, 955], [470, 940], [548, 958], [408, 1078], [540, 1082]];
  const stalls = row === 'back' ? allStalls.slice(0, 3) : allStalls.slice(3);
  const awnings = ['#c94f4f', '#2e7d6b', '#e0a32e', '#4f83c2', '#8e5ea2'];
  stalls.forEach(([x, y], i) => {
    i = row === 'back' ? i : i + 3;
    ellipse(ctx, x + 6, y + 30, 52, 12, 'rgba(40,70,40,0.28)');
    ctx.fillStyle = '#8a5f3d';
    ctx.fillRect(x - 42, y, 84, 30);
    for (let sIdx = 0; sIdx < 6; sIdx++) {
      ctx.fillStyle = sIdx % 2 ? '#fff6e0' : awnings[i];
      ctx.beginPath();
      ctx.moveTo(x - 50 + sIdx * 17, y - 6);
      ctx.lineTo(x - 42 + sIdx * 17, y - 34);
      ctx.lineTo(x - 25 + sIdx * 17, y - 34);
      ctx.lineTo(x - 33 + sIdx * 17, y - 6);
      ctx.closePath();
      ctx.fill();
    }
    for (let f = 0; f < 4; f++) {
      ellipse(ctx, x - 28 + f * 19, y + 13, 8, 4.5, '#b9d9e8');
      ctx.beginPath();
      ctx.moveTo(x - 20 + f * 19, y + 13);
      ctx.lineTo(x - 14 + f * 19, y + 8);
      ctx.lineTo(x - 14 + f * 19, y + 18);
      ctx.closePath();
      ctx.fillStyle = '#8fc3d9';
      ctx.fill();
    }
    if (dark > 0.25) ellipse(ctx, x, y + 6, 58, 34, `rgba(255,190,90,${0.13 * dark})`);
  });
  if (row !== 'back') return;
  // Moored fishing boats in the water west of the market.
  for (const [x, y, c, a] of [[128, 1105, '#c94f4f', 0.4], [150, 905, '#2e7d6b', -0.3], [92, 990, '#e0a32e', 0.9]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ellipse(ctx, 0, 10, 50, 13, 'rgba(20,60,80,0.35)');
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-48, 0);
    ctx.quadraticCurveTo(-26, -19, 30, -16);
    ctx.lineTo(54, 0);
    ctx.lineTo(30, 16);
    ctx.quadraticCurveTo(-26, 19, -48, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e4c8';
    ctx.beginPath();
    ctx.moveTo(-38, 0);
    ctx.quadraticCurveTo(-20, -11, 26, -9);
    ctx.lineTo(42, 0);
    ctx.lineTo(26, 9);
    ctx.quadraticCurveTo(-20, 11, -38, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d4a3a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(2, -46);
    ctx.stroke();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.moveTo(4, -44);
    ctx.lineTo(4, -6);
    ctx.lineTo(30, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawClockTower(ctx, dayT, dark) {
  const x = 1180;
  const y = 800;
  ellipse(ctx, x + 16, y + 58, 74, 18, 'rgba(40,70,40,0.30)');
  ctx.fillStyle = '#cfc4ae';
  ctx.fillRect(x - 34, y - 128, 68, 186);
  ctx.fillStyle = '#bdb096';
  ctx.fillRect(x + 8, y - 128, 26, 186);
  ctx.strokeStyle = 'rgba(90,80,60,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 96 + i * 30);
    ctx.lineTo(x + 34, y - 96 + i * 30);
    ctx.stroke();
  }
  ctx.fillStyle = '#4f6d8e';
  ctx.beginPath();
  ctx.moveTo(x - 46, y - 126);
  ctx.lineTo(x, y - 196);
  ctx.lineTo(x + 46, y - 126);
  ctx.closePath();
  ctx.fill();
  blob(ctx, x, y - 200, 7, '#e0a32e');
  blob(ctx, x, y - 88, 27, '#fff8e7');
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y - 88, 27, 0, Math.PI * 2);
  ctx.stroke();
  // Same piecewise dayT->hours mapping as the HUD clock (hud.js clockLabel),
  // so the tower dial and the HUD never disagree.
  const stops = [[0, 6], [0.5, 12.5], [0.78, 18.67], [0.92, 22], [1, 30]];
  let hours = 6;
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, ha0] = stops[i];
    const [b, hb0] = stops[i + 1];
    if (dayT >= a && dayT <= b) hours = ha0 + (hb0 - ha0) * ((dayT - a) / (b - a));
  }
  const ha = ((hours % 12) / 12) * Math.PI * 2 - Math.PI / 2;
  const ma = ((hours % 1) * 60) / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y - 88);
  ctx.lineTo(x + Math.cos(ha) * 15, y - 88 + Math.sin(ha) * 15);
  ctx.stroke();
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(x, y - 88);
  ctx.lineTo(x + Math.cos(ma) * 22, y - 88 + Math.sin(ma) * 22);
  ctx.stroke();
  ctx.fillStyle = '#6e4a2c';
  ctx.beginPath();
  ctx.roundRect(x - 15, y + 14, 30, 44, [14, 14, 0, 0]);
  ctx.fill();
  // Festival bunting from the tower to the plaza lamps.
  const cols = ['#c94f4f', '#e0a32e', '#2e7d6b', '#4f83c2', '#f2a7bb'];
  for (const [tx, ty] of [[1035, 745], [1325, 745], [1055, 905], [1310, 905]]) {
    ctx.strokeStyle = 'rgba(70,60,50,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 118);
    ctx.quadraticCurveTo((x + tx) / 2, Math.max(y, ty) - 60, tx, ty);
    ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * ((x + tx) / 2) + t * t * tx;
      const py = (1 - t) * (1 - t) * (y - 118) + 2 * (1 - t) * t * (Math.max(y, ty) - 60) + t * t * ty;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(px - 7, py);
      ctx.lineTo(px + 7, py);
      ctx.lineTo(px, py + 13);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (dark > 0.2) ellipse(ctx, x, y - 88, 60, 60, `rgba(255,210,110,${0.16 * dark})`);
}

function drawShrine(ctx, dark) {
  const x = 640;
  const y = 370;
  // Torii gate.
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 58, y + 38, 12, 74);
  ctx.fillRect(x + 46, y + 38, 12, 74);
  ctx.beginPath();
  ctx.moveTo(x - 84, y + 30);
  ctx.quadraticCurveTo(x, y + 12, x + 84, y + 30);
  ctx.lineTo(x + 84, y + 44);
  ctx.quadraticCurveTo(x, y + 27, x - 84, y + 44);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(x - 66, y + 62, 132, 10);
  // Shrine hall.
  ellipse(ctx, x + 8, y + 26, 86, 16, 'rgba(40,70,40,0.30)');
  ctx.fillStyle = '#f5ecd7';
  ctx.fillRect(x - 58, y - 52, 116, 76);
  ctx.fillStyle = '#5d4a3a';
  ctx.beginPath();
  ctx.moveTo(x - 78, y - 48);
  ctx.lineTo(x, y - 104);
  ctx.lineTo(x + 78, y - 48);
  ctx.lineTo(x + 58, y - 40);
  ctx.lineTo(x - 58, y - 40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark > 0.25 ? '#ffd97a' : '#7a4a3a';
  ctx.fillRect(x - 20, y - 34, 40, 58);
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 20, y - 34, 40, 58);
  // Stone lanterns and prayer ribbons on the fence.
  for (const lx of [x - 104, x + 104]) {
    ctx.fillStyle = '#a9a294';
    ctx.fillRect(lx - 6, y + 34, 12, 42);
    ctx.fillRect(lx - 15, y + 16, 30, 20);
    ctx.fillStyle = dark > 0.2 ? '#ffd97a' : '#8d8778';
    ctx.fillRect(lx - 8, y + 20, 16, 12);
    if (dark > 0.2) ellipse(ctx, lx, y + 26, 44, 30, `rgba(255,190,90,${0.18 * dark})`);
  }
  const cols = ['#f2a7bb', '#ffffff', '#c94f4f', '#f6d365'];
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = cols[i % 4];
    const rx = x - 118 + i * 21;
    ctx.fillRect(rx, y + 84 + Math.sin(i * 1.7) * 3, 7, 22);
  }
}

function drawDock(ctx, t, dark) {
  // Crates and barrels.
  for (const [x, y] of [[1865, 800], [1895, 792], [1880, 772], [2010, 925], [2042, 918]]) {
    ctx.fillStyle = '#b0834f';
    ctx.fillRect(x - 17, y - 17, 34, 34);
    ctx.strokeStyle = '#7a5a34';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x - 17, y - 17, 34, 34);
    ctx.beginPath();
    ctx.moveTo(x - 17, y - 17);
    ctx.lineTo(x + 17, y + 17);
    ctx.moveTo(x + 17, y - 17);
    ctx.lineTo(x - 17, y + 17);
    ctx.stroke();
  }
  for (const [x, y] of [[1835, 915], [1868, 928], [2065, 800]]) {
    blob(ctx, x, y, 16, '#8a5f3d');
    blob(ctx, x, y, 11, '#a87448');
  }
  // The moored ferry, bobbing south of the pier.
  const bob = Math.sin(t * 1.1) * 4;
  ctx.save();
  ctx.translate(2075, 975 + bob);
  ctx.rotate(-0.06);
  ellipse(ctx, 0, 26, 118, 20, 'rgba(20,60,80,0.35)');
  ctx.fillStyle = '#7a4a3a';
  ctx.beginPath();
  ctx.moveTo(-112, -6);
  ctx.lineTo(112, -6);
  ctx.lineTo(84, 30);
  ctx.lineTo(-84, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2e4c8';
  ctx.fillRect(-70, -44, 140, 40);
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(-82, -42);
  ctx.lineTo(0, -72);
  ctx.lineTo(82, -42);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark > 0.25 ? '#ffd97a' : '#9fc6d8';
  for (let i = 0; i < 5; i++) ctx.fillRect(-58 + i * 27, -34, 17, 20);
  ctx.strokeStyle = '#5d4a3a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -70);
  ctx.lineTo(0, -118);
  ctx.stroke();
  ctx.fillStyle = '#e0a32e';
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.lineTo(38, -106 + Math.sin(t * 3) * 3);
  ctx.lineTo(0, -94);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawLighthouse(ctx, t, dark, fog) {
  const x = 2080;
  const y = 330;
  ellipse(ctx, x + 12, y + 74, 66, 16, 'rgba(40,70,40,0.30)');
  // Keeper's cottage.
  ctx.fillStyle = '#f2e4c8';
  ctx.fillRect(x + 52, y + 26, 74, 50);
  ctx.fillStyle = '#b5523c';
  ctx.beginPath();
  ctx.moveTo(x + 42, y + 28);
  ctx.lineTo(x + 89, y - 4);
  ctx.lineTo(x + 136, y + 28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = dark > 0.2 ? '#ffd97a' : '#9fc6d8';
  ctx.fillRect(x + 66, y + 42, 16, 16);
  ctx.fillRect(x + 98, y + 42, 16, 16);
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const wTop = 30 - i * 2.4;
    const wBot = 30 - (i - 1) * 2.4;
    const ty = y + 70 - i * 42;
    ctx.fillStyle = i % 2 ? '#f5f0e2' : '#c94f4f';
    ctx.beginPath();
    ctx.moveTo(x - wBot, ty);
    ctx.lineTo(x - wTop, ty - 42);
    ctx.lineTo(x + wTop, ty - 42);
    ctx.lineTo(x + wBot, ty);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#33424e';
  ctx.fillRect(x - 30, y - 152, 60, 12);
  const lampGlow = 0.35 + dark * 0.65 + fog * 0.3;
  ctx.fillStyle = '#ffe9a8';
  ctx.fillRect(x - 17, y - 182, 34, 32);
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 4;
  ctx.strokeRect(x - 17, y - 182, 34, 32);
  ctx.fillStyle = '#33424e';
  ctx.beginPath();
  ctx.moveTo(x - 26, y - 182);
  ctx.lineTo(x, y - 212);
  ctx.lineTo(x + 26, y - 182);
  ctx.closePath();
  ctx.fill();
  ellipse(ctx, x, y - 166, 58, 58, `rgba(255,225,140,${0.28 * lampGlow})`);
  // Rotating beam, strongest at dusk and in fog.
  const beamA = t * 0.45;
  const beamAlpha = 0.07 + dark * 0.30 + fog * 0.14;
  for (const flip of [0, Math.PI]) {
    const a = beamA + flip;
    const grad = ctx.createRadialGradient(x, y - 166, 10, x, y - 166, 560);
    grad.addColorStop(0, `rgba(255,238,170,${beamAlpha})`);
    grad.addColorStop(1, 'rgba(255,238,170,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 166);
    ctx.arc(x, y - 166, 560, a - 0.13, a + 0.13);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPerson(ctx, x, y, opts) {
  const { coat, hair, phase = 0, moving = false, dir = 1, labelText = null, marker = null, satchel = false } = opts;
  const bob = moving ? Math.abs(Math.sin(phase)) * 3.4 : Math.sin(phase * 0.4) * 0.8;
  ellipse(ctx, x, y + 17, 17, 6, 'rgba(30,50,40,0.35)');
  const legSwing = moving ? Math.sin(phase) * 8 : 0;
  ctx.strokeStyle = '#3c4652';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y + 2 - bob);
  ctx.lineTo(x + legSwing, y + 16);
  ctx.moveTo(x, y + 2 - bob);
  ctx.lineTo(x - legSwing, y + 16);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 24 - bob, 24, 30, 9);
  ctx.fill();
  const armSwing = moving ? Math.sin(phase) * 7 : 0;
  ctx.strokeStyle = coat;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 11, y - 18 - bob);
  ctx.lineTo(x - 15, y - 2 - bob + armSwing * 0.5);
  ctx.moveTo(x + 11, y - 18 - bob);
  ctx.lineTo(x + 15, y - 2 - bob - armSwing * 0.5);
  ctx.stroke();
  if (satchel) {
    ctx.fillStyle = '#e07b2e';
    ctx.beginPath();
    ctx.roundRect(x + (dir > 0 ? 6 : -20), y - 12 - bob, 15, 17, 4);
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(x + (dir > 0 ? 9 : -17), y - 16 - bob, 9, 7);
  }
  blob(ctx, x, y - 34 - bob, 11, '#f2c49b');
  ctx.fillStyle = hair;
  ctx.beginPath();
  ctx.arc(x, y - 37 - bob, 11, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(x - 11, y - 40 - bob, 22, 5);
  if (labelText) label(ctx, labelText, x, y - 62 - bob, 14.5, '#ffffff');
  if (marker) {
    const my = y - 86 - bob + Math.sin(phase * 1.6) * 4;
    blob(ctx, x, my, 15, marker === '!' ? '#e0a32e' : '#2e7d6b');
    ctx.fillStyle = '#fff';
    ctx.font = '900 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(marker, x, my + 1);
  }
}

function drawBike(ctx, x, y, angle, phase, rider) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ellipse(ctx, 0, 14, 40, 9, 'rgba(30,50,40,0.35)');
  ctx.strokeStyle = '#2c3844';
  ctx.lineWidth = 4;
  for (const wx of [-30, 30]) {
    ctx.beginPath();
    ctx.arc(wx, 6, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = phase + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(wx - Math.cos(a) * 14, 6 - Math.sin(a) * 14);
      ctx.lineTo(wx + Math.cos(a) * 14, 6 + Math.sin(a) * 14);
      ctx.stroke();
    }
    ctx.lineWidth = 4;
  }
  ctx.strokeStyle = '#c94f4f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-30, 6);
  ctx.lineTo(-6, -14);
  ctx.lineTo(24, -12);
  ctx.lineTo(30, 6);
  ctx.moveTo(-6, -14);
  ctx.lineTo(2, 6);
  ctx.lineTo(30, 6);
  ctx.moveTo(24, -12);
  ctx.lineTo(30, -22);
  ctx.stroke();
  ctx.fillStyle = '#5d4a3a';
  ctx.fillRect(-16, -20, 17, 6);
  // Delivery crate on the back rack.
  ctx.fillStyle = '#b0834f';
  ctx.fillRect(-46, -22, 24, 20);
  ctx.strokeStyle = '#7a5a34';
  ctx.lineWidth = 2;
  ctx.strokeRect(-46, -22, 24, 20);
  if (rider) {
    const pedal = Math.sin(phase * 2) * 7;
    ctx.strokeStyle = '#3c4652';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -20);
    ctx.lineTo(4 + pedal, 2);
    ctx.moveTo(-4, -20);
    ctx.lineTo(4 - pedal, 2);
    ctx.stroke();
    ctx.fillStyle = '#1f7a72';
    ctx.beginPath();
    ctx.roundRect(-15, -52, 25, 34, 9);
    ctx.fill();
    ctx.strokeStyle = '#1f7a72';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(4, -44);
    ctx.lineTo(28, -22);
    ctx.stroke();
    ctx.fillStyle = '#e07b2e';
    ctx.beginPath();
    ctx.roundRect(-24, -42, 15, 18, 4);
    ctx.fill();
    blob(ctx, 0, -63, 11, '#f2c49b');
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.arc(0, -66, 11.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(2, -68, 16, 4.5);
  }
  ctx.restore();
}

function drawBoat(ctx, x, y, angle, phase, rider) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ellipse(ctx, 0, 16, 58, 16, 'rgba(20,60,80,0.35)');
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-52, 0, 20 + Math.sin(phase * 2) * 4, Math.PI * 0.6, Math.PI * 1.4);
  ctx.stroke();
  ctx.fillStyle = '#8a5f3d';
  ctx.beginPath();
  ctx.moveTo(-52, 0);
  ctx.quadraticCurveTo(-30, -22, 34, -19);
  ctx.lineTo(58, 0);
  ctx.lineTo(34, 19);
  ctx.quadraticCurveTo(-30, 22, -52, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c9a06b';
  ctx.beginPath();
  ctx.moveTo(-42, 0);
  ctx.quadraticCurveTo(-24, -14, 30, -12);
  ctx.lineTo(46, 0);
  ctx.lineTo(30, 12);
  ctx.quadraticCurveTo(-24, 14, -42, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.fillRect(-8, -13, 9, 26);
  ctx.fillRect(22, -11, 8, 22);
  // Lamp at the bow, parcel crate astern.
  ctx.fillStyle = '#b0834f';
  ctx.fillRect(-40, -11, 20, 20);
  blob(ctx, 50, 0, 6, '#ffe9a8');
  ellipse(ctx, 50, 0, 20, 20, 'rgba(255,225,140,0.25)');
  if (rider) {
    const row = Math.sin(phase * 1.8) * 0.35;
    ctx.strokeStyle = '#6e4a2c';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(2, side * 8);
      ctx.lineTo(-16 + row * 22, side * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#1f7a72';
    ctx.beginPath();
    ctx.roundRect(-10, -13, 22, 27, 9);
    ctx.fill();
    blob(ctx, 1, -24, 11, '#f2c49b');
    ctx.fillStyle = '#c94f4f';
    ctx.beginPath();
    ctx.arc(1, -27, 11.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(3, -29, 16, 4.5);
  }
  ctx.restore();
}

function drawRoute(ctx, s, t) {
  if (!s.objective) return;
  const p = s.player;
  const o = s.objective;
  ctx.save();
  // Dark underlay first so the golden route reads on bright grass and sand.
  ctx.strokeStyle = 'rgba(90,55,0,0.55)';
  ctx.lineWidth = 10;
  ctx.setLineDash([]);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 6);
  ctx.quadraticCurveTo((p.x + o.x) / 2, (p.y + o.y) / 2 - 60, o.x, o.y - 10);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,214,90,0.98)';
  ctx.lineWidth = 6.5;
  ctx.setLineDash([4, 16]);
  ctx.lineCap = 'round';
  ctx.lineDashOffset = -t * 46;
  ctx.shadowColor = 'rgba(120,70,0,0.55)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 6);
  const mx = (p.x + o.x) / 2;
  const my = (p.y + o.y) / 2 - 60;
  ctx.quadraticCurveTo(mx, my, o.x, o.y - 10);
  ctx.stroke();
  ctx.restore();
  // Beacon pillar and bouncing pin at the objective.
  const grad = ctx.createLinearGradient(0, o.y - 190, 0, o.y);
  grad.addColorStop(0, 'rgba(255,220,110,0)');
  grad.addColorStop(1, 'rgba(255,220,110,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(o.x - 19, o.y - 210, 38, 210);
  // Pulsing ground ring: the exact spot to stand and press E.
  const ringR = 44 + Math.sin(t * 3.4) * 7;
  ctx.strokeStyle = 'rgba(255,190,40,0.95)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 8, ringR, ringR * 0.42, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,240,190,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(o.x, o.y + 8, ringR * 0.72, ringR * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
  const pinY = o.y - 128 + Math.sin(t * 3.2) * 9;
  ctx.fillStyle = '#e0a32e';
  ctx.beginPath();
  ctx.arc(o.x, pinY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(o.x - 13, pinY + 14);
  ctx.lineTo(o.x + 13, pinY + 14);
  ctx.lineTo(o.x, pinY + 38);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = '900 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s.carrying ? '✓' : '!', o.x, pinY + 1);
  if (s.waypoint) {
    const w = s.waypoint;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([3, 11]);
    ctx.lineCap = 'round';
    ctx.lineDashOffset = -t * 34;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 4);
    ctx.lineTo(w.x, w.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Expanding ripple from the tap, then a steady pulse while walking.
    const age = w.at ? Math.max(0, performance.now() / 1000 - w.at) : 1;
    for (let i = 0; i < 3; i++) {
      const phase = ((age * 1.4 + i / 3) % 1);
      ctx.strokeStyle = `rgba(120,200,255,${0.85 * (1 - phase)})`;
      ctx.lineWidth = 4 - phase * 2;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, 12 + phase * 46, (12 + phase * 46) * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    blob(ctx, w.x, w.y, 11, 'rgba(255,255,255,0.95)');
    blob(ctx, w.x, w.y, 6, '#2c7fd4');
    ctx.restore();
  }
}

function drawFogAndTint(ctx, s, t, dark) {
  // Drifting fog banks.
  if (s.fog > 0.03) {
    const rand = seeded(99);
    for (let i = 0; i < 26; i++) {
      const baseX = rand() * WORLD.w;
      const baseY = rand() * WORLD.h;
      const drift = ((t * (9 + i % 5 * 2.4) + i * 173) % (WORLD.w + 700)) - 350;
      const x = ((baseX + drift) % (WORLD.w + 400)) - 200;
      const y = baseY + Math.sin(t * 0.24 + i) * 26;
      const r = 150 + (i % 4) * 70;
      const g = ctx.createRadialGradient(x, y, 10, x, y, r);
      g.addColorStop(0, `rgba(238,246,248,${0.34 * s.fog})`);
      g.addColorStop(1, 'rgba(238,246,248,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.5, r * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Dusk warmth, then night.
  const dusk = Math.max(0, 1 - Math.abs(s.dayT - 0.78) / 0.13);
  if (dusk > 0) {
    ctx.fillStyle = `rgba(255,140,70,${0.17 * dusk})`;
    ctx.fillRect(s.cam.x - 760, s.cam.y - 500, 1520 / s.cam.zoom + 500, 1100 / s.cam.zoom + 500);
  }
  if (dark > 0.02) {
    ctx.fillStyle = `rgba(18,30,66,${0.52 * dark})`;
    ctx.fillRect(s.cam.x - 760, s.cam.y - 500, 1520 / s.cam.zoom + 500, 1100 / s.cam.zoom + 500);
  }
}

export function drawWorld(ctx, s, t) {
  const dark = darkness(s.dayT);
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(s.cam.zoom, s.cam.zoom);
  ctx.translate(-s.cam.x, -s.cam.y);

  drawSea(ctx, s, t);
  drawIsland(ctx);
  drawRoads(ctx);
  drawDecks(ctx);

  // Collectible shells sparkle on the beaches.
  SHELLS.forEach(([x, y], i) => {
    if (s.shellsTaken.has(i)) return;
    const pulse = 1 + Math.sin(t * 3 + i * 1.7) * 0.18;
    blob(ctx, x, y, 13 * pulse, 'rgba(255,240,200,0.55)');
    ctx.fillStyle = '#f6c9d4';
    ctx.beginPath();
    ctx.arc(x, y + 3, 8, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d98aa5';
    ctx.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(x, y + 3);
      ctx.lineTo(x + k * 3.6, y - 4);
      ctx.stroke();
    }
  });

  // Everything with a base line, painted back to front.
  const drawables = [];
  for (const h of s.houses) drawables.push({ y: h.y + h.h / 2, fn: () => drawHouse(ctx, h, dark) });
  for (const tr of s.trees) drawables.push({ y: tr.y + 8, fn: () => drawTree(ctx, tr) });
  for (const lamp of s.lamps) {
    drawables.push({
      y: lamp.y + 6,
      fn: () => {
        ctx.strokeStyle = '#33424e';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(lamp.x, lamp.y + 8);
        ctx.lineTo(lamp.x, lamp.y - 30);
        ctx.stroke();
        blob(ctx, lamp.x, lamp.y - 36, 7, dark > 0.15 ? '#ffd97a' : '#e8eef0');
        if (dark > 0.15) ellipse(ctx, lamp.x, lamp.y - 36, 42, 42, `rgba(255,200,100,${0.20 * dark})`);
      },
    });
  }
  drawables.push({ y: 990, fn: () => drawMarket(ctx, dark, 'back') });
  drawables.push({ y: 1112, fn: () => drawMarket(ctx, dark, 'front') });
  drawables.push({ y: 862, fn: () => drawClockTower(ctx, s.dayT, dark) });
  drawables.push({ y: 482, fn: () => drawShrine(ctx, dark) });
  drawables.push({ y: 1010, fn: () => drawDock(ctx, t, dark) });
  drawables.push({ y: 408, fn: () => drawLighthouse(ctx, t, dark, s.fog) });

  for (const person of s.people) {
    const isObjective = s.objective && s.objective.personId === person.id;
    drawables.push({
      y: person.y + 16,
      fn: () => drawPerson(ctx, person.x, person.y, {
        coat: person.coat,
        hair: person.hair,
        phase: person.phase,
        moving: person.moving,
        dir: person.dir,
        labelText: isObjective || person.nearPlayer ? person.name.split(' ')[0] : null,
        marker: isObjective ? (s.carrying ? '✓' : '!') : null,
      }),
    });
  }

  if (s.player.mode !== 'bike') {
    drawables.push({ y: s.bike.y + 12, fn: () => drawBike(ctx, s.bike.x, s.bike.y, s.bike.angle, 0, false) });
  }
  if (s.player.mode !== 'boat') {
    drawables.push({ y: s.boat.y + 14, fn: () => drawBoat(ctx, s.boat.x, s.boat.y, s.boat.angle, t, false) });
  }
  const p = s.player;
  drawables.push({
    y: p.y + 18,
    fn: () => {
      if (p.mode === 'bike') drawBike(ctx, p.x, p.y, p.angle, p.phase, true);
      else if (p.mode === 'boat') drawBoat(ctx, p.x, p.y, p.angle, p.phase, true);
      else {
        drawPerson(ctx, p.x, p.y, {
          coat: '#1f7a72', hair: '#c94f4f', phase: p.phase, moving: p.moving,
          dir: p.dir, labelText: 'You · courier', satchel: true,
        });
      }
    },
  });

  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.fn();

  // Landmark name boards, always readable.
  for (const lm of LANDMARKS) {
    const lift = lm.id === 'lighthouse' ? 252 : lm.id === 'clock' ? 238 : lm.id === 'shrine' ? 148 : 92;
    label(ctx, lm.name, lm.x, lm.y - lift, 19);
  }

  drawRoute(ctx, s, t);
  drawFogAndTint(ctx, s, t, dark);
  ctx.restore();

  // Drifting pollen / fireflies: cheap atmosphere, brighter at dusk.
  {
    const rand = seeded(4242);
    ctx.save();
    for (let i = 0; i < 42; i++) {
      const bx = rand() * VIEW_W;
      const by = rand() * VIEW_H;
      const x = (bx + Math.sin(t * 0.35 + i * 1.7) * 26 + t * 7) % VIEW_W;
      const y = by + Math.cos(t * 0.5 + i * 2.3) * 16;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.3 + i));
      ctx.fillStyle = `rgba(255,236,170,${(0.10 + dark * 0.4) * tw})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.8 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Big edge arrow when the objective is off-screen: never wonder which way.
  if (s.objective && s.started && !s.mapOpen) {
    const sx = VIEW_W / 2 + (s.objective.x - s.cam.x) * s.cam.zoom;
    const sy = VIEW_H / 2 + (s.objective.y - s.cam.y) * s.cam.zoom;
    if (sx < 30 || sx > VIEW_W - 30 || sy < 30 || sy > VIEW_H - 30) {
      const cx = VIEW_W / 2;
      const cy = VIEW_H / 2;
      const ang = Math.atan2(sy - cy, sx - cx);
      const ex = Math.max(64, Math.min(VIEW_W - 64, sx));
      const ey = Math.max(120, Math.min(VIEW_H - 84, sy));
      const bob = Math.sin(t * 4) * 5;
      ctx.save();
      ctx.translate(ex + Math.cos(ang) * bob, ey + Math.sin(ang) * bob);
      ctx.rotate(ang);
      ctx.fillStyle = '#e0a32e';
      ctx.strokeStyle = 'rgba(90,55,0,0.8)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(30, 0);
      ctx.lineTo(-16, -20);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-16, 20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      const dist = Math.round(Math.hypot(s.objective.x - s.player.x, s.objective.y - s.player.y) / 10);
      ctx.font = '700 15px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(18,36,46,0.8)';
      const label = `${s.carrying ? '✓' : '!'} ${dist}m`;
      const lw = ctx.measureText(label).width + 20;
      ctx.beginPath();
      ctx.roundRect(ex - lw / 2, ey + 26, lw, 26, 8);
      ctx.fill();
      ctx.fillStyle = '#ffe2aa';
      ctx.fillText(label, ex, ey + 40);
    }
  }

  // Soft vignette.
  const v = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  v.addColorStop(0, 'rgba(10,25,35,0)');
  v.addColorStop(1, 'rgba(10,25,35,0.30)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// Heads-up display: quest tracker, minimap, big map, dialogue and panels.
// The HUD always answers three questions: where am I, what is my task,
// and which way is the route?

import { WORLD, LAND, DECKS, ROADS, LANDMARKS, HILL, SHELLS } from './world.js';

const W = 1280;
const H = 720;

function panel(ctx, x, y, w, h, fill = 'rgba(18,36,46,0.82)') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,226,170,0.5)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = '#fff6e0', weight = 700, align = 'left') {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, maxWidth, size, weight = 400) {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawIslandShape(ctx, ox, oy, scale) {
  ctx.fillStyle = '#2c739c';
  ctx.beginPath();
  ctx.roundRect(ox, oy, WORLD.w * scale, WORLD.h * scale, 12);
  ctx.fill();
  for (const e of LAND) {
    ctx.beginPath();
    ctx.ellipse(ox + e.x * scale, oy + e.y * scale, e.rx * scale, e.ry * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#eed9a4';
    ctx.fill();
  }
  for (const e of LAND) {
    ctx.beginPath();
    ctx.ellipse(ox + e.x * scale, oy + e.y * scale, e.rx * scale * 0.94, e.ry * scale * 0.92, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#79b264';
    ctx.fill();
  }
  // Shrine hill shading and town plaza, so the map matches the world.
  ctx.beginPath();
  ctx.ellipse(ox + HILL.x * scale, oy + HILL.y * scale, HILL.rx * scale, HILL.ry * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(70,130,66,0.55)';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(ox + 1180 * scale, oy + 820 * scale, 130 * scale, 92 * scale, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(222,199,156,0.8)';
  ctx.fill();
  ctx.strokeStyle = '#dec79c';
  ctx.lineCap = 'round';
  for (const road of ROADS) {
    ctx.beginPath();
    road.forEach(([x, y], i) => {
      const px = ox + x * scale;
      const py = oy + y * scale;
      if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
    });
    ctx.lineWidth = Math.max(2, 30 * scale);
    ctx.stroke();
  }
  ctx.fillStyle = '#9a6b44';
  for (const d of DECKS) ctx.fillRect(ox + d.x * scale, oy + d.y * scale, d.w * scale, d.h * scale);
}

function drawMinimap(ctx, s, t) {
  const mw = 252;
  const scale = mw / WORLD.w;
  const mh = WORLD.h * scale;
  const x = W - mw - 18;
  const y = 18;
  panel(ctx, x - 8, y - 8, mw + 16, mh + 56);
  text(ctx, 'FOGHARBOR ISLAND', x + mw / 2, y + 8, 14.5, '#ffe2aa', 700, 'center');
  drawIslandShape(ctx, x, y + 22, scale);
  const mx = (wx) => x + wx * scale;
  const my = (wy) => y + 22 + wy * scale;
  if (s.objective) {
    ctx.strokeStyle = '#ffd65a';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.lineDashOffset = -t * 26;
    ctx.beginPath();
    ctx.moveTo(mx(s.player.x), my(s.player.y));
    ctx.lineTo(mx(s.objective.x), my(s.objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.arc(mx(lm.x), my(lm.y), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  if (s.objective) {
    const pulse = 8 + Math.sin(t * 4) * 2.4;
    ctx.fillStyle = '#e0a32e';
    ctx.beginPath();
    ctx.arc(mx(s.objective.x), my(s.objective.y), pulse, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, s.carrying ? '✓' : '!', mx(s.objective.x), my(s.objective.y) + 1, 13, '#fff', 900, 'center');
  }
  // Bike and boat markers: red dot for the bicycle, blue triangle for the boat.
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.arc(mx(s.bike.x), my(s.bike.y), 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#2c5f8a';
  ctx.beginPath();
  ctx.moveTo(mx(s.boat.x), my(s.boat.y) - 7);
  ctx.lineTo(mx(s.boat.x) + 6, my(s.boat.y) + 5);
  ctx.lineTo(mx(s.boat.x) - 6, my(s.boat.y) + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Player arrow.
  ctx.save();
  ctx.translate(mx(s.player.x), my(s.player.y));
  ctx.rotate(s.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(7, 8);
  ctx.lineTo(0, 3);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'M · big map', x + mw / 2, y + mh + 40, 12.5, '#b9d4de', 400, 'center');
}

function clockLabel(dayT) {
  // dayT 0 = 06:00 dawn, 0.5 = 12:30 noon, 0.78 = 18:40 dusk, 0.92 = 22:00 night.
  const stops = [[0, 6], [0.5, 12.5], [0.78, 18.67], [0.92, 22], [1, 30]];
  let hours = 6;
  for (let i = 0; i + 1 < stops.length; i++) {
    const [a, ha] = stops[i];
    const [b, hb] = stops[i + 1];
    if (dayT >= a && dayT <= b) hours = ha + (hb - ha) * ((dayT - a) / (b - a));
  }
  const mins = Math.floor((hours % 24) * 60);
  const hh = String(Math.floor(mins / 60)).padStart(2, '0');
  const mm = String(mins % 60).padStart(2, '0');
  const phase = dayT < 0.16 ? 'dawn' : dayT < 0.62 ? 'daytime' : dayT < 0.84 ? 'dusk' : 'night';
  return `${hh}:${mm} · ${phase}`;
}

const PERSON_ZH = { mara: '玛拉', tomas: '托马斯', aiko: '爱子', bram: '布拉姆', wren: '伦恩' };
const PLACE_ZH = { market: '鱼市', clock: '钟楼', shrine: '山丘神社', dock: '渡船码头', lighthouse: '雾港灯塔' };
const HOME_OF = { mara: 'market', tomas: 'clock', aiko: 'shrine', bram: 'dock', wren: 'lighthouse' };
const ITEM_ZH = {
  'a crate of smoked fish': '一箱熏鱼', 'the mended festival bells': '修好的祭典铃',
  'a bundle of prayer ribbons': '一束祈愿丝带', 'a roll of new sailcloth': '一卷新帆布',
  'a can of lighthouse lamp oil': '一罐灯塔油', 'the letter with no name': '无名信',
};

function questZh(s) {
  if (!s.quest) return '六单送完，自由逛岛找贝壳吧';
  const who = s.carrying ? s.quest.to : s.quest.from;
  const item = ITEM_ZH[s.quest.item] || s.quest.item;
  const boatFirst = s.objective && s.objective.placeName.includes('boat at the pier');
  if (boatFirst) return `第${s.questIdx + 1}/6单 · 先去码头按F上船，再找${PERSON_ZH[who] || who}`;
  return s.carrying
    ? `第${s.questIdx + 1}/6单 · 把${item}送给${PERSON_ZH[who]}（${PLACE_ZH[HOME_OF[who]]}），到跟前按E`
    : `第${s.questIdx + 1}/6单 · 去${PLACE_ZH[HOME_OF[who]]}找${PERSON_ZH[who]}接${item}，到跟前按E`;
}

const TUTORIAL_STEPS = [
  ['① Move: tap the ground, or WASD / arrow keys', '点地面走过去，或用方向键移动'],
  ['② Walk to the glowing ! marker, press E to pick up', '走到发光的 ! 标记处，按 E 接单'],
  ['③ Follow the golden dashed route, press E to deliver', '跟金色虚线走到收件人跟前，按 E 交付'],
  ['④ Press F by your bicycle / boat to ride (see map M)', '在自行车或船边按 F 骑乘（按 M 看地图找车）'],
];

function drawTutorial(ctx, s) {
  if (!s.started || s.tutorialDone || s.mapOpen) return;
  const step = Math.min(s.tutorialStep || 0, 3);
  const [en, zh] = TUTORIAL_STEPS[step];
  panel(ctx, 400, 16, 480, 82, 'rgba(46,90,60,0.92)');
  text(ctx, `Tutorial ${step + 1}/4 · 新手引导`, 640, 36, 13.5, '#ffe2aa', 700, 'center');
  text(ctx, en, 640, 58, 16.5, '#ffffff', 700, 'center');
  text(ctx, zh, 640, 80, 15.5, '#d8f2dc', 700, 'center');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i <= step ? '#ffd65a' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(640 - 33 + i * 22, 93, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTracker(ctx, s) {
  panel(ctx, 18, 18, 404, s.quest ? (s.carrying && s.timeLeft !== null ? 208 : 178) : 142);
  text(ctx, 'Fogharbor Courier · 雾港送信人', 38, 44, 21, '#ffe2aa');
  text(ctx, clockLabel(s.dayT) + (s.fog > 0.45 ? ' · thick fog' : s.fog > 0.2 ? ' · light fog' : ' · clear'), 38, 70, 14.5, '#b9d4de', 400);
  if (s.quest) {
    const target = s.objective ? s.objective.placeName : '';
    const verb = s.carrying ? `Deliver ${s.quest.item}` : `Pick up ${s.quest.item}`;
    text(ctx, `Delivery ${s.questIdx + 1} of 6 · ${s.quest.kind} parcel`, 38, 98, 14, '#ffd65a');
    const lines = wrap(ctx, `${verb} → ${target}`, 368, 17.5, 700);
    lines.slice(0, 2).forEach((line, i) => text(ctx, line, 38, 122 + i * 22, 17.5, '#ffffff'));
    text(ctx, questZh(s), 38, 122 + Math.min(lines.length, 2) * 22 + 2, 14.5, '#ffe2aa', 700);
    if (s.carrying && s.timeLeft !== null) {
      const urgent = s.timeLeft < 25;
      text(ctx, urgent ? `⏳ ${Math.ceil(s.timeLeft)}s — hurry for the bonus!` : `⏳ bonus window ${Math.ceil(s.timeLeft)}s`,
        38, 122 + Math.min(lines.length, 2) * 22 + 26, 14, urgent ? '#ff9d8a' : '#b9d4de', 400);
    }
  } else {
    text(ctx, 'All six deliveries done. The island is yours —', 38, 98, 16.5, '#ffffff');
    text(ctx, 'find the 12 lost shells, or just wander.', 38, 122, 16.5, '#ffffff');
    text(ctx, questZh(s), 38, 146, 14.5, '#ffe2aa', 700);
  }
}

function drawStatus(ctx, s) {
  panel(ctx, 18, H - 92, 392, 74);
  text(ctx, `🪙 ${s.coins}`, 40, H - 66, 19, '#ffd65a');
  text(ctx, `♥ ${s.hearts} kindness`, 128, H - 66, 16.5, '#f2a7bb');
  text(ctx, `🐚 ${s.shellsTaken.size} / 12 shells`, 262, H - 66, 16.5, '#b9d4de');
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(40, H - 44, 220, 12, 6);
  ctx.fill();
  ctx.fillStyle = s.stamina > 25 ? '#7ed491' : '#ff9d8a';
  ctx.beginPath();
  ctx.roundRect(40, H - 44, 220 * Math.max(0, s.stamina) / 100, 12, 6);
  ctx.fill();
  const modeLabel = s.player.mode === 'bike' ? 'riding bicycle' : s.player.mode === 'boat' ? 'rowing boat' : 'on foot';
  text(ctx, modeLabel, 282, H - 38, 15.5, '#ffffff');
}

function drawControls(ctx, s) {
  const labelText = s.dialogue
    ? 'E / click · next line 下一句'
    : 'WASD/点地面 move移动 · E talk对话/交付 · F bike&boat载具 · M map地图 · N sound声音 · T skip tutorial跳过引导';
  ctx.font = '600 14.5px Georgia, serif';
  const w = ctx.measureText(labelText).width + 36;
  panel(ctx, W - w - 18, H - 46, w, 32, 'rgba(18,36,46,0.66)');
  text(ctx, labelText, W - w / 2 - 18, H - 29, 14.5, '#e8f2f5', 600, 'center');
}

function drawDialogue(ctx, s) {
  if (!s.dialogue) return;
  const { lines, idx } = s.dialogue;
  panel(ctx, 250, H - 216, 860, 112, 'rgba(24,40,50,0.92)');
  const line = lines[Math.min(idx, lines.length - 1)];
  const wrapped = wrap(ctx, line, 790, 21, 400);
  wrapped.slice(0, 3).forEach((l, i) => text(ctx, l, 286, H - 182 + i * 30, 21, '#fff6e0', 400));
  text(ctx, idx + 1 < lines.length ? 'E ▸' : 'E ✓', 1066, H - 128, 17, '#ffd65a', 900, 'center');
}

function drawToast(ctx, s, now) {
  if (!s.toast || now > s.toast.until) return;
  ctx.font = '700 19px Georgia, serif';
  const w = ctx.measureText(s.toast.text).width + 48;
  const ty = s.started && !s.tutorialDone ? 108 : 96;
  panel(ctx, (W - w) / 2, ty, w, 44, 'rgba(46,90,60,0.9)');
  text(ctx, s.toast.text, W / 2, ty + 23, 19, '#ffffff', 700, 'center');
}

function drawBigMap(ctx, s, t) {
  ctx.fillStyle = 'rgba(10,24,34,0.62)';
  ctx.fillRect(0, 0, W, H);
  const pw = 1060;
  const ph = 620;
  const px = (W - pw) / 2;
  const py = (H - ph) / 2;
  panel(ctx, px, py, pw, ph, 'rgba(20,42,54,0.96)');
  text(ctx, 'Map of Fogharbor Island', px + 36, py + 40, 27, '#ffe2aa');
  text(ctx, 'M / Esc · close', px + pw - 36, py + 40, 15, '#b9d4de', 400, 'right');
  const scale = 760 / WORLD.w;
  const ox = px + 36;
  const oy = py + 66;
  drawIslandShape(ctx, ox, oy, scale);
  const mx = (wx) => ox + wx * scale;
  const my = (wy) => oy + wy * scale;
  if (s.objective) {
    ctx.strokeStyle = '#ffd65a';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 34;
    ctx.beginPath();
    ctx.moveTo(mx(s.player.x), my(s.player.y));
    ctx.quadraticCurveTo(mx((s.player.x + s.objective.x) / 2), my((s.player.y + s.objective.y) / 2) - 26,
      mx(s.objective.x), my(s.objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Sea lane from the ferry pier to the lighthouse islet.
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 8]);
  ctx.beginPath();
  ctx.moveTo(mx(2190), my(862));
  ctx.quadraticCurveTo(mx(2330), my(700), mx(2085), my(585));
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, 'boat lane', mx(2248), my(715), 14.5, '#dff2fa', 700, 'center');
  text(ctx, 'shrine hill · no bicycles', mx(HILL.x), my(HILL.y + 235), 14.5, '#eaffea', 700, 'center');
  // Shells still waiting on the beaches.
  SHELLS.forEach(([sx, sy], i) => {
    if (s.shellsTaken.has(i)) return;
    ctx.fillStyle = '#f6c9d4';
    ctx.beginPath();
    ctx.arc(mx(sx), my(sy), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d98aa5';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  });
  for (const lm of LANDMARKS) {
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath();
    ctx.arc(mx(lm.x), my(lm.y), 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2.6;
    ctx.stroke();
    text(ctx, lm.name, mx(lm.x), my(lm.y) - 22, 17.5, '#ffffff', 700, 'center');
  }
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.arc(mx(s.bike.x), my(s.bike.y), 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'your bicycle', mx(s.bike.x) + 12, my(s.bike.y) + 18, 15, '#ffe2aa', 700, 'left');
  ctx.fillStyle = '#2c5f8a';
  ctx.beginPath();
  ctx.moveTo(mx(s.boat.x), my(s.boat.y) - 8);
  ctx.lineTo(mx(s.boat.x) + 7, my(s.boat.y) + 6);
  ctx.lineTo(mx(s.boat.x) - 7, my(s.boat.y) + 6);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'rowing boat', mx(s.boat.x) - 12, my(s.boat.y) + 24, 15, '#ffe2aa', 700, 'right');
  if (s.objective) {
    const pulse = 13 + Math.sin(t * 4) * 3;
    ctx.fillStyle = '#e0a32e';
    ctx.beginPath();
    ctx.arc(mx(s.objective.x), my(s.objective.y), pulse, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, s.carrying ? '✓' : '!', mx(s.objective.x), my(s.objective.y) + 1, 18, '#fff', 900, 'center');
  }
  ctx.save();
  ctx.translate(mx(s.player.x), my(s.player.y));
  ctx.rotate(s.player.angle + Math.PI / 2);
  ctx.fillStyle = '#ff5d47';
  ctx.beginPath();
  ctx.moveTo(0, -15);
  ctx.lineTo(10, 12);
  ctx.lineTo(0, 5);
  ctx.lineTo(-10, 12);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  text(ctx, 'You', mx(s.player.x), my(s.player.y) + 26, 16, '#ffb3a3', 700, 'center');
  // Side notes: the task and how to travel.
  const nx = px + 832;
  text(ctx, 'Current delivery', nx, py + 92, 19, '#ffd65a');
  if (s.quest) {
    const verb = s.carrying ? `Deliver ${s.quest.item}` : `Pick up ${s.quest.item}`;
    wrap(ctx, `${verb} → ${s.objective ? s.objective.placeName : ''}`, 196, 16.5, 400)
      .forEach((l, i) => text(ctx, l, nx, py + 122 + i * 23, 16.5, '#ffffff', 400));
  } else {
    text(ctx, 'All done — free roam!', nx, py + 122, 16.5, '#ffffff', 400);
  }
  text(ctx, 'Ways to travel', nx, py + 252, 19, '#ffd65a');
  ['Walk anywhere,', '   even up the shrine steps', 'Bicycle: fast on roads,', '   too steep for the hill', 'Boat: cross the channel', '   to the lighthouse islet']
    .forEach((l, i) => text(ctx, l, nx, py + 282 + i * 24, 15.5, '#e8f2f5', 400));
  text(ctx, `🐚 Shells ${s.shellsTaken.size} / 12`, nx, py + 470, 17, '#b9d4de');
  text(ctx, `🪙 ${s.coins}   ♥ ${s.hearts}`, nx, py + 502, 17, '#ffd65a');
}

function drawStart(ctx, s) {
  if (s.started) return;
  ctx.fillStyle = 'rgba(10,24,34,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 104, 700, 486, 'rgba(20,42,54,0.94)');
  text(ctx, 'Fogharbor Courier', W / 2, 178, 52, '#ffe2aa', 700, 'center');
  text(ctx, '雾 港 送 信 人', W / 2, 226, 24, '#b9d4de', 400, 'center');
  const lines = [
    'One small island, five landmarks, six deliveries.',
    'Walk the shore roads, ride your bicycle through town,',
    'and row across the foggy channel to the lighthouse.',
    '',
    'WASD / arrows · move      Shift · sprint',
    'E · talk, pick up, deliver      F · bicycle & boat',
    'M · map      N · sound on/off      Click · waypoint',
    '点地面移动 · 走到发光标记按E接单 · 跟金色虚线交付',
    '📱 On phones, rotate to landscape 横屏游玩画面更大',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 292 + i * 29, 18.5, '#ffffff', 400, 'center'));
  ctx.fillStyle = '#e0a32e';
  ctx.beginPath();
  ctx.roundRect(W / 2 - 160, 524, 320, 54, 14);
  ctx.fill();
  text(ctx, '▶  Start delivering 开始送信', W / 2, 552, 22, '#2c2118', 900, 'center');
}

function drawFinished(ctx, s) {
  if (!s.finished || s.dialogue) return;
  panel(ctx, 340, 150, 600, 300, 'rgba(24,48,44,0.94)');
  text(ctx, '✉  The letter found its home', W / 2, 212, 31, '#ffe2aa', 700, 'center');
  const lines = [
    'Six deliveries, one island, every road learned by heart.',
    `🪙 ${s.coins} coins earned   ♥ ${s.hearts} kindness   🐚 ${s.shellsTaken.size} / 12 shells`,
    '',
    'Keep wandering Fogharbor, courier —',
    'the fog always lifts for you.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 268 + i * 32, 18.5, '#ffffff', 400, 'center'));
  text(ctx, 'Press E to keep exploring', W / 2, 416, 16, '#ffd65a', 700, 'center');
}

export function drawHud(ctx, s, t, now) {
  drawTracker(ctx, s);
  drawMinimap(ctx, s, t);
  drawStatus(ctx, s);
  drawControls(ctx, s);
  drawToast(ctx, s, now);
  drawTutorial(ctx, s);
  drawDialogue(ctx, s);
  if (s.mapOpen) drawBigMap(ctx, s, t);
  drawFinished(ctx, s);
  drawStart(ctx, s);
}

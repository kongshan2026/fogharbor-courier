// Fogharbor Courier — game state, input, movement, vehicles and the delivery
// quest chain. Rendering lives in render.js, the HUD in hud.js, the island
// itself in world.js. No network, no assets: open index.html and play.

import {
  WORLD, LANDMARKS, PEOPLE, QUESTS, SHELLS,
  isLand, isHill, onDeck, buildHouses, buildTrees, buildLamps,
} from './world.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { sfx, setMuted, isMuted, startBgm, updateBgm } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const SAVE_KEY = 'fogharbor-courier-v1';
const shotMatch = location.hash.match(/shot([1-4])/);
const shot = shotMatch ? Number(shotMatch[1]) : 0;

const houses = buildHouses();
const state = {
  started: false,
  finished: false,
  mapOpen: false,
  frozen: shot > 0,
  dayT: 0.27,
  fog: 0.35,
  fogOverride: null,
  player: { x: 545, y: 1045, angle: -0.4, dir: 1, mode: 'foot', phase: 0, moving: false },
  bike: { x: 612, y: 1092, angle: 0.3 },
  boat: { x: 2245, y: 862, angle: Math.PI },
  people: PEOPLE.map((p) => ({ ...p, homeX: p.x, homeY: p.y, phase: Math.random() * 6, moving: false, dir: 1, nearPlayer: false, tx: p.x, ty: p.y, wait: Math.random() * 3 })),
  houses,
  trees: buildTrees(houses),
  lamps: buildLamps(),
  questIdx: 0,
  quest: QUESTS[0],
  carrying: false,
  timeLeft: null,
  objective: null,
  coins: 0,
  hearts: 0,
  shellsTaken: new Set(),
  stamina: 100,
  sprinting: false,
  dialogue: null,
  pendingAction: null,
  toast: null,
  waypoint: null,
  tutorialStep: 0,
  tutorialDone: false,
  tutorialStart: null,
  usedVehicle: false,
  cam: { x: 545, y: 1045, zoom: 0.92 },
};

function startGame() {
  if (!state.started) { state.started = true; startBgm(); }
}

const SMALL_TALK = {
  pip: ['Pip: I counted forty-one gulls today. A new record!'],
  sana: ['Sana: The market smells of smoke and salt. Best place on the island.'],
  jo: ['Old Jo: Fog means the lighthouse earns its keep. Row slow, courier.'],
  mei: ['Mei: The shrine steps are steep, but the view pays you back.'],
  finn: ['Finn: Shells wash up on every beach. Twelve kinds, they say!'],
};

function personById(id) {
  return state.people.find((p) => p.id === id);
}

function placeName(person) {
  const lm = LANDMARKS.find((l) => l.id === person.home);
  return `${person.name.split(' ')[0]} · ${lm ? lm.name : ''}`;
}

function refreshObjective() {
  state.quest = state.questIdx < QUESTS.length ? QUESTS[state.questIdx] : null;
  if (!state.quest) {
    state.objective = null;
    return;
  }
  const person = personById(state.carrying ? state.quest.to : state.quest.from);
  // Quests 5/6 cross the channel: until the player is actually rowing (or has
  // already landed on the far shore), guide to the boat at the pier instead
  // of drawing the golden route straight across the water.
  const onLighthouseIslet = state.player.x > 1900 && state.player.y < 620;
  const needsBoatOut = state.questIdx === 4 && state.carrying && state.player.mode !== 'boat' && !onLighthouseIslet;
  const needsBoatBack = state.questIdx === 5 && state.carrying && state.player.mode !== 'boat' && onLighthouseIslet;
  if (needsBoatOut || needsBoatBack) {
    state.objective = {
      x: state.boat.x, y: state.boat.y, personId: person.id,
      placeName: `the boat at the pier (F to board) → ${placeName(person)}`,
    };
    return;
  }
  state.objective = { x: person.x, y: person.y, personId: person.id, placeName: placeName(person) };
}

function toast(text, seconds = 3.2) {
  state.toast = { text, until: performance.now() / 1000 + seconds };
}

function save() {
  if (shot) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      questIdx: state.questIdx,
      carrying: state.carrying,
      coins: state.coins,
      hearts: state.hearts,
      shells: [...state.shellsTaken],
      player: { x: state.player.x, y: state.player.y, mode: state.player.mode },
      bike: state.bike,
      boat: state.boat,
      finished: state.finished,
      tutorialDone: state.tutorialDone,
      usedVehicle: state.usedVehicle,
    }));
  } catch { /* private mode: play without saving */ }
}

function load() {
  if (shot) return;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    state.questIdx = Math.min(data.questIdx || 0, QUESTS.length);
    state.carrying = Boolean(data.carrying) && state.questIdx < QUESTS.length;
    state.coins = data.coins || 0;
    state.hearts = data.hearts || 0;
    state.shellsTaken = new Set(data.shells || []);
    state.finished = Boolean(data.finished);
    state.usedVehicle = Boolean(data.usedVehicle);
    // Returning players with progress skip the tutorial; fresh saves see it.
    state.tutorialDone = Boolean(data.tutorialDone) || state.questIdx > 0 || state.carrying || state.finished;
    if (data.player && isLand(data.player.x, data.player.y)) {
      state.player.x = data.player.x;
      state.player.y = data.player.y;
    }
    if (data.bike) state.bike = data.bike;
    if (data.boat) state.boat = data.boat;
    if (state.carrying) state.timeLeft = QUESTS[state.questIdx].minutes;
  } catch { /* corrupted save: start fresh */ }
}

function startDialogue(lines, action) {
  state.dialogue = { lines, idx: 0 };
  state.pendingAction = action;
  sfx('talk');
}

function advanceDialogue() {
  if (!state.dialogue) return;
  state.dialogue.idx++;
  if (state.dialogue.idx < state.dialogue.lines.length) {
    sfx('talk');
    return;
  }
  state.dialogue = null;
  const action = state.pendingAction;
  state.pendingAction = null;
  if (action === 'pickup') {
    state.carrying = true;
    state.timeLeft = state.quest.minutes;
    toast(`Picked up ${state.quest.item}. Follow the golden route!`);
    sfx('pickup');
  } else if (action === 'deliver') {
    const bonus = state.timeLeft > 0 ? Math.ceil(state.timeLeft / 12) : 0;
    const pay = 14 + bonus;
    state.coins += pay;
    state.hearts += 1;
    state.carrying = false;
    state.timeLeft = null;
    state.questIdx++;
    if (state.questIdx >= QUESTS.length) {
      state.finished = true;
      toast('✉ The last letter is home. Thank you, courier!', 6);
      sfx('fanfare');
    } else {
      toast(`Delivered! +${pay} coins${bonus ? ` (incl. ${bonus} speed bonus)` : ''} · ♥ +1`, 4.5);
      sfx('deliver');
    }
  }
  refreshObjective();
  save();
}

function skipTutorial() {
  if (state.tutorialDone) return;
  state.tutorialDone = true;
  toast('Tutorial skipped — follow the golden route! 已跳过引导，跟金色虚线走。', 3.5);
  save();
}

function updateTutorial() {
  const skipEl = document.getElementById('tutorial-skip');
  if (skipEl) skipEl.style.display = state.started && !state.tutorialDone && !shot ? 'block' : 'none';
  if (state.tutorialDone || !state.started || shot) return;
  if (!state.tutorialStart) state.tutorialStart = { x: state.player.x, y: state.player.y };
  // Cascade: a player who already did a later step (e.g. rode the bike to
  // deliver) advances through it immediately instead of being sent back.
  let advanced = true;
  while (advanced && !state.tutorialDone) {
    advanced = false;
    const step = state.tutorialStep;
    const moved = Math.hypot(state.player.x - state.tutorialStart.x, state.player.y - state.tutorialStart.y);
    if (step === 0 && moved > 70) { state.tutorialStep = 1; advanced = true; }
    else if (step === 1 && state.carrying) { state.tutorialStep = 2; advanced = true; }
    else if (step === 2 && state.questIdx >= 1) { state.tutorialStep = 3; advanced = true; }
    else if (step === 3 && (state.usedVehicle || state.player.mode !== 'foot')) {
      state.tutorialDone = true;
      toast('🎉 Tutorial complete! You know the island now. 引导完成，开始送信吧！', 4.5);
      sfx('deliver');
      save();
    }
    if (advanced && !state.tutorialDone) sfx('talk');
  }
}

function interact() {
  if (!state.started) {
    state.started = true;
    return;
  }
  if (state.finished && !state.dialogue) {
    state.finished = false;
    save();
    return;
  }
  if (state.dialogue) {
    advanceDialogue();
    return;
  }
  if (state.player.mode !== 'foot') {
    toast(state.player.mode === 'bike' ? 'Press F to hop off the bicycle first.' : 'Press F to step ashore first.');
    return;
  }
  const p = state.player;
  if (state.quest && state.objective) {
    const target = personById(state.objective.personId);
    if (Math.hypot(target.x - p.x, target.y - p.y) < 105) {
      startDialogue(state.carrying ? state.quest.deliver : state.quest.pickup, state.carrying ? 'deliver' : 'pickup');
      return;
    }
  }
  const near = state.people
    .filter((person) => Math.hypot(person.x - p.x, person.y - p.y) < 95)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
  if (near) {
    const lines = SMALL_TALK[near.id] || [`${near.name.split(' ')[0]}: Fine day for a delivery, courier.`];
    startDialogue(lines, null);
    return;
  }
  toast(state.quest ? `Your task: ${state.objective.placeName}. Follow the golden route.` : 'Free roam: shells, shores and sunsets await.');
}

// Nearest spot around (x, y) where `mode` can legally stand, ring-searching
// outward. Used so parking/mounting/landing never drops anyone inside a
// house or landmark collider, where every step would be blocked (soft-lock).
function findStandSpot(x, y, mode, maxR = 150) {
  if (canStand(x, y, mode)) return { x, y };
  for (let r = 14; r <= maxR; r += 12) {
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const sx = x + Math.cos(a) * r;
      const sy = y + Math.sin(a) * r;
      if (canStand(sx, sy, mode)) return { x: sx, y: sy };
    }
  }
  return null;
}

function tryVehicle() {
  const p = state.player;
  if (p.mode === 'bike') {
    const spot = findStandSpot(p.x, p.y + 26, 'foot') || { x: p.x, y: p.y };
    state.bike = { x: spot.x, y: spot.y, angle: p.angle };
    p.mode = 'foot';
    toast('Bicycle parked. It will wait right here.');
    save();
    return;
  }
  if (p.mode === 'boat') {
    // Step ashore at the nearest landing, preferring a pier deck over open beach.
    let best = null;
    for (let r = 54; r <= 132; r += 13) {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        const x = p.x + Math.cos(a) * r;
        const y = p.y + Math.sin(a) * r;
        if (!canStand(x, y, 'foot')) continue;
        const score = r - (onDeck(x, y) ? 46 : 0);
        if (!best || score < best.score) best = { x, y, score };
      }
    }
    if (best) {
      state.boat = { x: p.x, y: p.y, angle: p.angle };
      p.x = best.x;
      p.y = best.y;
      p.mode = 'foot';
      toast('Ashore! The boat bobs where you left it.');
      sfx('splash');
      save();
      return;
    }
    toast('No shore in reach — row closer to a pier or beach, then press F.');
    sfx('blocked');
    return;
  }
  // Both vehicles in reach (bike parked by the pier): take the nearer one,
  // so F can always board the boat instead of re-mounting the bicycle.
  const bikeDist = Math.hypot(state.bike.x - p.x, state.bike.y - p.y);
  const boatDist = Math.hypot(state.boat.x - p.x, state.boat.y - p.y);
  const candidates = [];
  if (bikeDist < 88) candidates.push({ kind: 'bike', dist: bikeDist });
  if (boatDist < 125) candidates.push({ kind: 'boat', dist: boatDist });
  candidates.sort((a, b) => a.dist - b.dist);
  if (candidates.length && candidates[0].kind === 'bike') {
    const spot = findStandSpot(state.bike.x, state.bike.y, 'bike');
    if (!spot) { toast('The bicycle is wedged in — walk closer and try again.'); return; }
    state.bike = { x: spot.x, y: spot.y, angle: state.bike.angle };
    p.mode = 'bike';
    p.x = spot.x;
    p.y = spot.y;
    p.angle = state.bike.angle;
    state.usedVehicle = true;
    toast('🚲 Riding! Fast on roads — but the shrine hill is too steep.');
    save();
    return;
  }
  if (candidates.length && candidates[0].kind === 'boat') {
    const spot = findStandSpot(state.boat.x, state.boat.y, 'boat');
    if (!spot) { toast('The boat is beached — walk closer and try again.'); return; }
    state.boat = { x: spot.x, y: spot.y, angle: state.boat.angle };
    p.mode = 'boat';
    p.x = spot.x;
    p.y = spot.y;
    p.angle = state.boat.angle;
    state.usedVehicle = true;
    toast('⛵ Rowing! Cross the channel north to the lighthouse islet.');
    sfx('splash');
    save();
    return;
  }
  toast('Nothing to ride here. Your bicycle and boat are marked on the map (M).');
}

const keys = new Set();
let hillToastAt = 0;
let waypointCheck = null; // {x, y, t} last stuck-check sample

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (event.repeat) return;
  keys.add(key);
  if (!state.started && key !== 'm') {
    startGame();
    return;
  }
  if (key === 'e' || key === ' ') interact();
  else if (key === 'f') tryVehicle();
  else if (key === 'm') state.mapOpen = !state.mapOpen;
  else if (key === 't') skipTutorial();
  else if (key === 'escape') state.mapOpen = false;
  else if (key === 'n') {
    setMuted(!isMuted());
    toast(isMuted() ? 'Sound off 静音 (N to unmute).' : 'Sound on 声音开.');
  } else if (key === 'r' && event.shiftKey) {
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignore */ }
    toast('Save cleared. Reload the page for a fresh island run.', 5);
  }
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
    state.waypoint = null;
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('click', (event) => {
  if (!state.started) {
    startGame();
    return;
  }
  if (state.dialogue) {
    advanceDialogue();
    return;
  }
  if (state.mapOpen) return;
  const rect = canvas.getBoundingClientRect();
  const sx = (event.clientX - rect.left) * (1280 / rect.width);
  const sy = (event.clientY - rect.top) * (720 / rect.height);
  const wx = state.cam.x + (sx - 640) / state.cam.zoom;
  const wy = state.cam.y + (sy - 360) / state.cam.zoom;
  state.waypoint = { x: Math.max(30, Math.min(WORLD.w - 30, wx)), y: Math.max(30, Math.min(WORLD.h - 30, wy)), at: performance.now() / 1000 };
  waypointCheck = null;
  toast('📍 Walking there — tap again to change. 正在走过去，点别处改方向。', 2.2);
});

// Touch controls (shown on coarse pointers via CSS): E talk, F vehicle, M map.
// Tap-to-walk already works through the canvas click handler.
for (const [id, action] of [
  ['btn-e', () => { if (!state.started) { startGame(); return; } interact(); }],
  ['btn-f', () => { if (!state.started) { startGame(); return; } tryVehicle(); }],
  ['btn-m', () => { if (state.started) state.mapOpen = !state.mapOpen; }],
]) {
  const el = document.getElementById(id);
  if (el) el.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); action(); });
}

const skipBtn = document.getElementById('tutorial-skip');
if (skipBtn) skipBtn.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); skipTutorial(); skipBtn.style.display = 'none'; });

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.cam.zoom = Math.max(0.62, Math.min(1.45, state.cam.zoom * (event.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

const COLLIDERS = [
  { x: 1180, y: 800, r: 48 },
  { x: 2080, y: 330, r: 42 },
  { x: 640, y: 345, r: 62 },
];

function canStand(x, y, mode) {
  if (x < 26 || y < 26 || x > WORLD.w - 26 || y > WORLD.h - 26) return false;
  if (mode === 'boat') return !isLand(x, y);
  if (!isLand(x, y)) return false;
  if (mode === 'bike' && isHill(x, y)) return false;
  for (const c of COLLIDERS) if (Math.hypot(c.x - x, c.y - y) < c.r) return false;
  for (const h of state.houses) if (Math.hypot(h.x - x, h.y - y) < h.w * 0.44) return false;
  return true;
}

function updatePlayer(dt) {
  const p = state.player;
  let dx = 0;
  let dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx === 0 && dy === 0 && state.waypoint && !state.dialogue && !state.mapOpen) {
    const wx = state.waypoint.x - p.x;
    const wy = state.waypoint.y - p.y;
    if (Math.hypot(wx, wy) < 24) state.waypoint = null;
    else { dx = wx; dy = wy; }
  }
  const len = Math.hypot(dx, dy);
  p.moving = len > 0 && !state.dialogue && !state.mapOpen && state.started;
  if (!p.moving) { state.sprinting = false; waypointCheck = null; return; }
  dx /= len;
  dy /= len;
  // Hysteresis: once exhausted, sprint stays locked until stamina recovers
  // past 20, so holding Shift at 0 actually refills instead of sputtering.
  if (state.stamina <= 1) state.sprintLocked = true;
  if (state.stamina > 20) state.sprintLocked = false;
  const sprinting = (keys.has('shift')) && p.mode === 'foot' && !state.sprintLocked;
  state.sprinting = sprinting;
  let speed = p.mode === 'bike' ? 430 : p.mode === 'boat' ? 365 : sprinting ? 305 : 195;
  if (p.mode === 'foot' && isHill(p.x, p.y)) speed *= 0.78;
  if (sprinting) state.stamina = Math.max(0, state.stamina - dt * 26);
  p.angle = Math.atan2(dy, dx);
  if (Math.abs(dx) > 0.1) p.dir = dx > 0 ? 1 : -1;
  const nx = p.x + dx * speed * dt;
  const ny = p.y + dy * speed * dt;
  const movedX = canStand(nx, p.y, p.mode);
  const movedY = canStand(p.x, ny, p.mode);
  if (movedX) p.x = nx;
  if (movedY) p.y = ny;
  if (!movedX && !movedY && p.mode === 'bike' && isHill(nx, ny)) {
    const now = performance.now() / 1000;
    if (now - hillToastAt > 4) {
      hillToastAt = now;
      toast('Too steep for the bicycle — press F and walk the shrine steps.');
      sfx('blocked');
    }
  }
  // Waypoint stuck detection: straight-line walking into a wall/shore would
  // otherwise march in place forever. If actual progress over ~0.6s is less
  // than half the expected distance, give up and tell the player.
  if (state.waypoint && dx !== 0 || state.waypoint && dy !== 0) {
    if (!waypointCheck) waypointCheck = { x: p.x, y: p.y, t: 0 };
    waypointCheck.t += dt;
    if (waypointCheck.t >= 0.6) {
      const progressed = Math.hypot(p.x - waypointCheck.x, p.y - waypointCheck.y);
      if (progressed < speed * waypointCheck.t * 0.5) {
        state.waypoint = null;
        toast('The way is blocked — steer around it with WASD, then click again.');
        sfx('blocked');
      }
      waypointCheck = null;
    }
  } else {
    waypointCheck = null;
  }
  p.phase += dt * (p.mode === 'foot' ? (sprinting ? 13 : 9.5) : 7);
  if (p.mode === 'bike') state.bike = { x: p.x, y: p.y, angle: p.angle };
  if (p.mode === 'boat') state.boat = { x: p.x, y: p.y, angle: p.angle };

  if (p.mode !== 'boat') {
    SHELLS.forEach(([sx, sy], i) => {
      if (!state.shellsTaken.has(i) && Math.hypot(sx - p.x, sy - p.y) < 44) {
        state.shellsTaken.add(i);
        state.coins += 5;
        if (state.shellsTaken.size % 4 === 0) {
          state.hearts += 1;
          toast(`🐚 Shell ${state.shellsTaken.size} of 12! The island thanks you · ♥ +1`, 4.2);
        } else {
          toast(`🐚 Shell ${state.shellsTaken.size} of 12 found! +5 coins`);
        }
        sfx('shell');
        save();
      }
    });
  }
}

function updatePeople(dt) {
  for (const person of state.people) {
    person.nearPlayer = Math.hypot(person.x - state.player.x, person.y - state.player.y) < 165;
    const isObjective = state.objective && state.objective.personId === person.id;
    if (isObjective || state.dialogue) {
      person.moving = false;
      person.phase += dt * 1.6;
      continue;
    }
    if (person.wait > 0) {
      person.wait -= dt;
      person.moving = false;
      person.phase += dt * 1.6;
      continue;
    }
    const dx = person.tx - person.x;
    const dy = person.ty - person.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 8) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * person.wander;
      const tx = person.homeX + Math.cos(a) * r;
      const ty = person.homeY + Math.sin(a) * r * 0.75;
      if (canStand(tx, ty, 'foot')) { person.tx = tx; person.ty = ty; }
      person.wait = 1 + Math.random() * 3.4;
      person.moving = false;
    } else {
      person.moving = true;
      person.dir = dx > 0 ? 1 : -1;
      const nx = person.x + (dx / dist) * 52 * dt;
      const ny = person.y + (dy / dist) * 52 * dt;
      if (canStand(nx, ny, 'foot')) { person.x = nx; person.y = ny; }
      else { person.tx = person.x; person.ty = person.y; person.wait = 0.6; person.moving = false; }
      person.phase += dt * 7;
    }
  }
  refreshObjective();
}

function update(dt) {
  if (state.frozen) return;
  state.dayT = (state.dayT + dt / 380) % 1;
  if (state.started) updateBgm(state.dayT);
  const dawnFog = Math.max(0, 1 - Math.abs(state.dayT - 0.06) / 0.17);
  const duskFog = Math.max(0, 1 - Math.abs(state.dayT - 0.8) / 0.12);
  state.fog = state.fogOverride !== null
    ? state.fogOverride
    : Math.min(0.85, 0.16 + dawnFog * 0.55 + duskFog * 0.34);
  if (state.started && !state.mapOpen && !state.dialogue && state.carrying && state.timeLeft !== null) {
    state.timeLeft = Math.max(0, state.timeLeft - dt);
  }
  if (!state.sprinting) {
    state.stamina = Math.min(100, state.stamina + dt * 15);
  }
  updatePlayer(dt);
  updatePeople(dt);
  updateTutorial();
  const viewW = 1280 / state.cam.zoom;
  const viewH = 720 / state.cam.zoom;
  const targetX = Math.max(viewW / 2 - 160, Math.min(WORLD.w - viewW / 2 + 160, state.player.x));
  const targetY = Math.max(viewH / 2 - 120, Math.min(WORLD.h - viewH / 2 + 120, state.player.y));
  state.cam.x += (targetX - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (targetY - state.cam.y) * Math.min(1, dt * 4.2);
}

// Screenshot staging: ?shot=1..4 (or #shot1) poses real gameplay moments so
// screenshots/ are honest renders of this code at its best.
function stageShot(n) {
  state.started = true;
  state.tutorialDone = true;
  state.coins = 38;
  state.hearts = 2;
  state.shellsTaken = new Set([0, 4, 9]);
  if (n === 1) {
    state.questIdx = 0;
    state.carrying = true;
    state.timeLeft = 96;
    state.dayT = 0.3;
    state.fogOverride = 0.34;
    state.fog = 0.34;
    state.player = { x: 912, y: 902, angle: -0.32, dir: 1, mode: 'bike', phase: 2.2, moving: true };
    state.bike = { x: 912, y: 902, angle: -0.32 };
    state.cam = { x: 1048, y: 848, zoom: 0.84 };
  } else if (n === 2) {
    state.questIdx = 1;
    state.carrying = false;
    state.dayT = 0.34;
    state.fogOverride = 0.22;
    state.fog = 0.22;
    state.mapOpen = true;
    state.player = { x: 545, y: 1045, angle: -0.4, dir: 1, mode: 'foot', phase: 1, moving: false };
    state.cam = { x: 700, y: 950, zoom: 0.8 };
  } else if (n === 3) {
    state.questIdx = 0;
    state.carrying = false;
    state.dayT = 0.26;
    state.fogOverride = 0.3;
    state.fog = 0.3;
    state.player = { x: 562, y: 1022, angle: Math.PI, dir: -1, mode: 'foot', phase: 1, moving: false };
    state.cam = { x: 505, y: 985, zoom: 1.02 };
    state.dialogue = { lines: QUESTS[0].pickup, idx: 0 };
  } else if (n === 4) {
    state.questIdx = 4;
    state.carrying = true;
    state.timeLeft = 140;
    state.coins = 96;
    state.hearts = 4;
    state.shellsTaken = new Set([0, 3, 4, 5, 6, 9]);
    state.dayT = 0.79;
    state.fogOverride = 0.55;
    state.fog = 0.55;
    state.player = { x: 2072, y: 452, angle: -1.2, dir: 1, mode: 'foot', phase: 1, moving: false };
    state.boat = { x: 2152, y: 562, angle: -2.25 };
    state.cam = { x: 2062, y: 438, zoom: 0.92 };
    state.dialogue = { lines: QUESTS[4].deliver, idx: 0 };
  }
  refreshObjective();
}

load();
if (shot) stageShot(shot);
refreshObjective();
state.cam.x = state.player.x;
state.cam.y = state.player.y;
if (shot) stageShot(shot); // restore staged camera after the snap above

let last = performance.now();
function frame(nowMs) {
  const dt = Math.min(0.05, (nowMs - last) / 1000);
  last = nowMs;
  update(dt);
  const t = state.frozen ? 12.34 : nowMs / 1000;
  drawWorld(ctx, state, t);
  drawHud(ctx, state, t, nowMs / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__fogharbor = state;

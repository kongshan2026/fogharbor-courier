// Fogharbor island data: terrain shapes, landmarks, roads, people, delivery quests.
// Everything here is original and generated from a fixed seed, so the island is
// identical on every load and the game needs no asset files at all.

export const WORLD = { w: 2400, h: 1650 };

// Land is a union of ellipses: the main island, the lighthouse islet to the
// north-east, and the shell sandbar in the south.
export const LAND = [
  { x: 1200, y: 820, rx: 950, ry: 470 },
  { x: 700, y: 680, rx: 500, ry: 400 },
  { x: 1680, y: 880, rx: 460, ry: 400 },
  { x: 640, y: 400, rx: 430, ry: 300 },
  { x: 420, y: 1020, rx: 330, ry: 240 },
  { x: 2080, y: 330, rx: 250, ry: 185 },
  { x: 1250, y: 1460, rx: 420, ry: 150 },
];

// Walkable rectangles that are not ellipses: the south bridge and the piers.
export const DECKS = [
  { x: 1215, y: 1230, w: 70, h: 160, kind: 'bridge' },
  { x: 1930, y: 838, w: 250, h: 44, kind: 'pier' },
  { x: 2052, y: 470, w: 56, h: 110, kind: 'pier' },
  { x: 150, y: 990, w: 190, h: 40, kind: 'pier' },
];

// The shrine hill: too steep for the bicycle, fine on foot.
export const HILL = { x: 640, y: 370, rx: 310, ry: 205 };

export const LANDMARKS = [
  { id: 'market', name: 'Fish Market', x: 470, y: 1010, icon: 'market' },
  { id: 'clock', name: 'Clock Tower', x: 1180, y: 800, icon: 'clock' },
  { id: 'shrine', name: 'Hill Shrine', x: 640, y: 370, icon: 'shrine' },
  { id: 'dock', name: 'Ferry Dock', x: 1930, y: 860, icon: 'dock' },
  { id: 'lighthouse', name: 'Fog Lighthouse', x: 2080, y: 330, icon: 'lighthouse' },
];

export const ROADS = [
  [[470, 1010], [700, 945], [940, 880], [1180, 815]],
  [[1180, 800], [985, 645], [805, 505], [655, 395]],
  [[1180, 815], [1450, 830], [1700, 855], [1930, 860]],
  [[470, 1010], [435, 765], [505, 545], [640, 395]],
  [[1180, 830], [1215, 1010], [1250, 1240], [1250, 1420]],
  [[1930, 860], [2080, 860]],
  [[470, 1010], [330, 1010]],
];

export const PEOPLE = [
  { id: 'mara', name: 'Mara the fishmonger', x: 505, y: 985, home: 'market', coat: '#c94f4f', hair: '#3a2a20', wander: 26 },
  { id: 'tomas', name: 'Tomas the clockkeeper', x: 1235, y: 845, home: 'clock', coat: '#3f6d8e', hair: '#d8d3c8', wander: 30 },
  { id: 'aiko', name: 'Aiko of the shrine', x: 685, y: 405, home: 'shrine', coat: '#e8e3d5', hair: '#22202a', wander: 24 },
  { id: 'bram', name: 'Bram the ferryman', x: 1985, y: 815, home: 'dock', coat: '#2e7d6b', hair: '#6b4a2f', wander: 34 },
  { id: 'wren', name: 'Wren the lightkeeper', x: 2110, y: 430, home: 'lighthouse', coat: '#e0a32e', hair: '#8a3b2e', wander: 26 },
  { id: 'pip', name: 'Pip', x: 1080, y: 905, home: 'clock', coat: '#7a9e43', hair: '#2c2118', wander: 90 },
  { id: 'sana', name: 'Sana', x: 395, y: 1085, home: 'market', coat: '#8e5ea2', hair: '#191921', wander: 80 },
  { id: 'jo', name: 'Old Jo', x: 1770, y: 790, home: 'dock', coat: '#6d6d6d', hair: '#cfcfcf', wander: 70 },
  { id: 'mei', name: 'Mei', x: 880, y: 610, home: 'clock', coat: '#d97742', hair: '#241a12', wander: 110 },
  { id: 'finn', name: 'Finn', x: 1265, y: 1445, home: 'dock', coat: '#4f83c2', hair: '#b5722f', wander: 60 },
];

// Six deliveries that walk the player across the whole island: market, tower,
// shrine, dock, then out by boat to the lighthouse, and one last unnamed letter.
export const QUESTS = [
  {
    from: 'mara', to: 'tomas', item: 'a crate of smoked fish', kind: 'standard', minutes: 150,
    pickup: ['Mara: Morning, courier! Tomas has been asking after this smoked fish since dawn.',
      'Mara: Take the market road east to the Clock Tower. Your bicycle is by the stalls — F to ride.'],
    deliver: ['Tomas: Smoked fish, still warm from the smokehouse. You are a marvel.',
      'Tomas: While you are here — the shrine festival bells are mended. Could you carry them up the hill?'],
  },
  {
    from: 'tomas', to: 'aiko', item: 'the mended festival bells', kind: 'fragile', minutes: 170,
    pickup: ['Tomas: Careful, they ring if you run. Aiko waits at the Hill Shrine, north-west.',
      'Tomas: The last stretch is steps, mind. No bicycle up the shrine hill.'],
    deliver: ['Aiko: The bells sing again. The whole island will hear the festival now.',
      'Aiko: Take these prayer ribbons down to Bram at the Ferry Dock. The wind is fair today.'],
  },
  {
    from: 'aiko', to: 'bram', item: 'a bundle of prayer ribbons', kind: 'standard', minutes: 200,
    pickup: ['Aiko: Tie one ribbon to the bridge rail on your way, for luck. Bram will know the rest.'],
    deliver: ['Bram: Ribbons for the ferry mast — she will look proper festive.',
      'Bram: Mara ordered new sailcloth. It is stacked by my crates; run it back to the Fish Market?'],
  },
  {
    from: 'bram', to: 'mara', item: 'a roll of new sailcloth', kind: 'heavy', minutes: 200,
    pickup: ['Bram: Straight west along the shore road, or cut through town. Your choice, courier.'],
    deliver: ['Mara: Sailcloth! My brother can finally patch the little boat.',
      'Mara: One more, and it is a long one: lamp oil for Wren at the Fog Lighthouse.'],
  },
  {
    from: 'mara', to: 'wren', item: 'a can of lighthouse lamp oil', kind: 'urgent', minutes: 300,
    pickup: ['Mara: The lighthouse stands on its own islet, north-east. Ride to the Ferry Dock first.',
      'Mara: Bram keeps a rowing boat at the pier — F to board, then row north across the channel.'],
    deliver: ['Wren: Lamp oil, just as the fog thickens. You rowed well, courier.',
      'Wren: Before you go… a letter washed up in a bottle this morning. No name on it at all.'],
  },
  {
    from: 'wren', to: 'aiko', item: 'the letter with no name', kind: 'special', minutes: 320,
    pickup: ['Wren: It only says: "For whoever keeps the island kind." That sounds like Aiko to me.',
      'Wren: Row back to the dock, then take the long road home. I will keep the light on for you.'],
    deliver: ['Aiko: "For whoever keeps the island kind…" Then it belongs to everyone who carried it.',
      'Aiko: That means you, courier. Fogharbor is yours now — every road, every shore.'],
  },
];

export const SHELLS = [
  [300, 1150], [760, 1180], [1250, 1520], [1420, 1470], [1080, 1455],
  [2050, 480], [2240, 300], [1960, 250], [420, 300], [1560, 1180],
  [1800, 560], [650, 1170],
];

export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function inEllipse(x, y, e, shrink = 1) {
  const dx = (x - e.x) / (e.rx * shrink);
  const dy = (y - e.y) / (e.ry * shrink);
  return dx * dx + dy * dy <= 1;
}

export function onDeck(x, y) {
  return DECKS.some((d) => x >= d.x && x <= d.x + d.w && y >= d.y && y <= d.y + d.h);
}

export function isLand(x, y) {
  return onDeck(x, y) || LAND.some((e) => inEllipse(x, y, e, 0.985));
}

export function isHill(x, y) {
  return inEllipse(x, y, HILL);
}

function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

export function distToRoads(x, y) {
  let best = Infinity;
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      best = Math.min(best, distToSegment(x, y, road[i][0], road[i][1], road[i + 1][0], road[i + 1][1]));
    }
  }
  return best;
}

// Houses cluster around the town square, the market and the dock.
export function buildHouses() {
  const rand = seeded(20261224);
  const clusters = [
    { x: 1180, y: 820, r: 300, n: 16 },
    { x: 470, y: 1030, r: 210, n: 8 },
    { x: 1850, y: 880, r: 190, n: 7 },
    { x: 760, y: 560, r: 170, n: 5 },
  ];
  const roofs = ['#b5523c', '#8e4a5a', '#4f6d8e', '#c47b3a', '#5d7a4a', '#7a4a6d'];
  const walls = ['#f2e4c8', '#ecd9b8', '#e6d3ae', '#f5ecd7'];
  const houses = [];
  for (const c of clusters) {
    let placed = 0;
    let guard = 0;
    while (placed < c.n && guard++ < 400) {
      const a = rand() * Math.PI * 2;
      const d = 90 + rand() * c.r;
      const x = c.x + Math.cos(a) * d;
      const y = c.y + Math.sin(a) * d * 0.72;
      if (!isLand(x, y) || distToRoads(x, y) < 62) continue;
      if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 130)) continue;
      if (houses.some((h) => Math.hypot(h.x - x, h.y - y) < 96)) continue;
      houses.push({
        x, y, w: 56 + rand() * 30, h: 44 + rand() * 22,
        roof: roofs[(rand() * roofs.length) | 0],
        wall: walls[(rand() * walls.length) | 0],
        flip: rand() > 0.5,
      });
      placed++;
    }
  }
  return houses;
}

export function buildTrees(houses) {
  const rand = seeded(7311);
  const trees = [];
  let guard = 0;
  while (trees.length < 170 && guard++ < 6000) {
    const x = 120 + rand() * (WORLD.w - 240);
    const y = 110 + rand() * (WORLD.h - 220);
    if (!isLand(x, y) || onDeck(x, y)) continue;
    if (distToRoads(x, y) < 46) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 105)) continue;
    if (houses.some((h) => Math.hypot(h.x - x, h.y - y) < 62)) continue;
    if (trees.some((t) => Math.hypot(t.x - x, t.y - y) < 44)) continue;
    const pine = isHill(x, y) || rand() > 0.62;
    trees.push({ x, y, r: 17 + rand() * 15, pine, tone: rand() });
  }
  return trees;
}

export function buildLamps() {
  const lamps = [];
  for (const road of ROADS) {
    for (let i = 0; i + 1 < road.length; i++) {
      const [ax, ay] = road[i];
      const [bx, by] = road[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.floor(len / 230);
      for (let s = 1; s <= steps; s++) {
        const t = s / (steps + 1);
        lamps.push({ x: ax + (bx - ax) * t + 26, y: ay + (by - ay) * t - 20 });
      }
    }
  }
  return lamps;
}

// Fogharbor Courier · 雾港送信人 — entry program (Node 22, standard library only).
//
// The game is the static site in game/: a top-down open-world island you cross
// on foot, by bicycle and by rowing boat, delivering six parcels between five
// landmarks. It plays offline in a desktop browser with keyboard and mouse and
// makes no network requests; every picture and sound is drawn or synthesized
// in code, so there are no asset files.
//
// This program hands the entry in: it copies game/ and screenshots/ next to
// this file into /output (MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with buildDossier from the vendored make.fun library.
// Run it twice and the dossier is byte for byte the same.
//
// Play-test locally:  node serve.ts   then open http://localhost:8080
// Hand in locally:    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps: 4 screenshots of at most 256 KiB, game/ within 993
// entries and 48 MiB, paths within 1000 bytes, dossier text within 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Fogharbor Courier: dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Fogharbor Courier: buildDossier refused this entry: ${err.message}`);
    console.error('Check screenshots/ (3-4 PNG/JPEG, each at most 256 KiB) and game/ limits, then run again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}

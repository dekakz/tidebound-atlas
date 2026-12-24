// TIDEBOUND ATLAS — hand-in entrypoint.
// Copies game/ and screenshots/ into the output directory (MAKEFUN_OUTPUT_DIR
// or /output) and writes dossier.json via the kit's buildDossier, so the
// scorer sees exactly the game and screenshots in this repository.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

writeFileSync(join(out, 'dossier.json'), buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
}));
console.log('tidebound-atlas (1,440 km2, 36 landmarks, 240 beacons): wrote game/, screenshots/, dossier.json to ' + out);

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { DOW4_UNITS } from '../src/data/dow4Units';
import { DEFAULT_SETTINGS, computeRawDuelRows } from '../src/sim/dow4Sim';
import {
  DUELS_PRESETS_VERSION,
  type DuelsPresetsFile,
  makeRawDuelPresetKey,
  packRawDuelRows,
} from '../src/sim/duelsPresetsKey';
import type { SimSettings } from '../src/types/dow4';

interface DuelPresetSpec {
  label: string;
  popCap: 200 | 180;
  veterancyLevel: number;
  useFactionTechs: boolean;
  includeReinforce?: boolean;
}

const PRESETS: DuelPresetSpec[] = [
  // Plafond 200 pop (1v1/2v2) · XP 0 / 3 / 6 / 10 × Aucune / Techs max
  { label: 'Unifié 200 pop · XP 0 · Aucune techno', popCap: 200, veterancyLevel: 0, useFactionTechs: false },
  { label: 'Unifié 200 pop · XP 0 · Techs max', popCap: 200, veterancyLevel: 0, useFactionTechs: true },
  { label: 'Unifié 200 pop · XP 3 · Aucune techno', popCap: 200, veterancyLevel: 3, useFactionTechs: false },
  { label: 'Unifié 200 pop · XP 3 · Techs max', popCap: 200, veterancyLevel: 3, useFactionTechs: true },
  { label: 'Unifié 200 pop · XP 6 · Aucune techno', popCap: 200, veterancyLevel: 6, useFactionTechs: false },
  { label: 'Unifié 200 pop · XP 6 · Techs max', popCap: 200, veterancyLevel: 6, useFactionTechs: true },
  { label: 'Unifié 200 pop · XP 10 · Aucune techno', popCap: 200, veterancyLevel: 10, useFactionTechs: false },
  { label: 'Unifié 200 pop · XP 10 · Techs max', popCap: 200, veterancyLevel: 10, useFactionTechs: true },

  // Plafond 200 pop · Renforcement en combat actif · XP 0 × Aucune / Techs max
  {
    label: 'Unifié 200 pop · Renfort · XP 0 · Aucune techno',
    popCap: 200,
    veterancyLevel: 0,
    useFactionTechs: false,
    includeReinforce: true,
  },
  {
    label: 'Unifié 200 pop · Renfort · XP 0 · Techs max',
    popCap: 200,
    veterancyLevel: 0,
    useFactionTechs: true,
    includeReinforce: true,
  },

  // Plafond 180 pop (3v3) · XP 0 × Aucune / Techs max
  { label: 'Unifié 180 pop (3v3) · XP 0 · Aucune techno', popCap: 180, veterancyLevel: 0, useFactionTechs: false },
  { label: 'Unifié 180 pop (3v3) · XP 0 · Techs max', popCap: 180, veterancyLevel: 0, useFactionTechs: true },
];

function main() {
  const t0 = Date.now();
  const out: DuelsPresetsFile = {
    version: DUELS_PRESETS_VERSION,
    generatedAt: new Date().toISOString(),
    unitCount: DOW4_UNITS.length,
    presets: {},
  };

  for (const spec of PRESETS) {
    const pStart = Date.now();
    const settings: SimSettings = {
      ...DEFAULT_SETTINGS,
      popCap: spec.popCap,
      veterancyLevel: spec.veterancyLevel,
      useFactionTechs: spec.useFactionTechs,
      includeReinforce: spec.includeReinforce ?? false,
      disabledTechIds: [],
    };
    const key = makeRawDuelPresetKey(settings);
    const rawRows = computeRawDuelRows(DOW4_UNITS, settings, true);
    out.presets[key] = packRawDuelRows(rawRows, DOW4_UNITS);
    const ms = Date.now() - pStart;
    console.log(`[${spec.label}] ${rawRows.length} variantes en ${ms} ms`);
  }

  const here = dirname(fileURLToPath(import.meta.url));
  const outPath = resolve(here, '../src/data/duelsPresets.json');
  mkdirSync(dirname(outPath), { recursive: true });
  const json = JSON.stringify(out);
  writeFileSync(outPath, json, 'utf8');

  const rawKb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  const gzKb = (gzipSync(json).length / 1024).toFixed(1);
  const totalSec = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(
    `\nGénéré ${outPath} (${PRESETS.length} presets bruts = ${PRESETS.length * 6} variantes UI, ${rawKb} Ko brut / ${gzKb} Ko gzip) en ${totalSec}s.`
  );
}

main();

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOW4_UNITS } from '../src/data/dow4Units';
import { DEFAULT_ARMY_FRAME } from '../src/sim/armySim';
import { runFactionCompOptimization } from '../src/sim/compOptimizer';
import {
  COMPS_POOL_VERSION,
  type CompsPoolFile,
  makeCompsPoolKey,
  serializeCompSnapshot,
} from '../src/sim/compsPoolKey';
import { DEFAULT_SETTINGS, computeAllDuels } from '../src/sim/dow4Sim';
import type { ArmyConstraints, ArmyFrame, SimSettings } from '../src/types/dow4';

interface PresetSpec {
  label: string;
  frame: ArmyFrame;
  popCap: 200 | 180;
  budget?: number;
  includeCommander: boolean;
  useBestWargear: boolean;
  useFactionTechs?: boolean;
  veterancyLevel?: number;
}

const GENERATIONS = Number(process.env.COMPS_POOL_GENS || 25);

const PRESETS: PresetSpec[] = [
  {
    label: 'Escarmouche 200 pop · 1 Cmd · Meilleur WG (défaut)',
    frame: DEFAULT_ARMY_FRAME,
    popCap: 200,
    includeCommander: true,
    useBestWargear: true,
  },
  {
    label: 'Escarmouche 200 pop · 1 Cmd · Unités de base',
    frame: 'pop',
    popCap: 200,
    includeCommander: true,
    useBestWargear: false,
  },
  {
    label: 'Escarmouche 200 pop · Sans Cmd · Meilleur WG',
    frame: 'pop',
    popCap: 200,
    includeCommander: false,
    useBestWargear: true,
  },
  {
    label: 'Escarmouche 180 pop (3v3) · 1 Cmd · Meilleur WG',
    frame: 'pop',
    popCap: 180,
    includeCommander: true,
    useBestWargear: true,
  },
  {
    label: 'Escarmouche 200 pop · 1 Cmd · Meilleur WG + Techs max',
    frame: 'pop',
    popCap: 200,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
  },
  {
    label: 'Escarmouche 180 pop (3v3) · 1 Cmd · Meilleur WG + Techs max',
    frame: 'pop',
    popCap: 180,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
  },
  {
    label: 'Budget 4 000 · 1 Cmd · Meilleur WG',
    frame: 'budget',
    popCap: 200,
    budget: 4000,
    includeCommander: true,
    useBestWargear: true,
  },
  {
    label: 'Budget 4 000 · 1 Cmd · Meilleur WG + Techs max',
    frame: 'budget',
    popCap: 200,
    budget: 4000,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
  },
  {
    label: 'Budget 6 000 · 1 Cmd · Meilleur WG',
    frame: 'budget',
    popCap: 200,
    budget: 6000,
    includeCommander: true,
    useBestWargear: true,
  },
  {
    label: 'Escarmouche 200 pop · 1 Cmd · Meilleur WG · XP 10',
    frame: 'pop',
    popCap: 200,
    includeCommander: true,
    useBestWargear: true,
    veterancyLevel: 10,
  },
  {
    label: 'Escarmouche 200 pop · 1 Cmd · Meilleur WG + Techs max · XP 10',
    frame: 'pop',
    popCap: 200,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
    veterancyLevel: 10,
  },
  {
    label: 'Escarmouche 180 pop (3v3) · 1 Cmd · Meilleur WG · XP 10',
    frame: 'pop',
    popCap: 180,
    includeCommander: true,
    useBestWargear: true,
    veterancyLevel: 10,
  },
  {
    label: 'Escarmouche 180 pop (3v3) · 1 Cmd · Meilleur WG + Techs max · XP 10',
    frame: 'pop',
    popCap: 180,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
    veterancyLevel: 10,
  },
  {
    label: 'Budget 4 000 · 1 Cmd · Meilleur WG · XP 10',
    frame: 'budget',
    popCap: 200,
    budget: 4000,
    includeCommander: true,
    useBestWargear: true,
    veterancyLevel: 10,
  },
  {
    label: 'Budget 4 000 · 1 Cmd · Meilleur WG + Techs max · XP 10',
    frame: 'budget',
    popCap: 200,
    budget: 4000,
    includeCommander: true,
    useBestWargear: true,
    useFactionTechs: true,
    veterancyLevel: 10,
  },
];

function main() {
  const t0 = Date.now();
  const out: CompsPoolFile = {
    version: COMPS_POOL_VERSION,
    generatedAt: new Date().toISOString(),
    generationsPerPreset: GENERATIONS,
    presets: {},
  };

  for (const preset of PRESETS) {
    const pStart = Date.now();
    const settings: SimSettings = {
      ...DEFAULT_SETTINGS,
      wargearMode: preset.useBestWargear ? 'best' : 'base',
      popCap: preset.popCap,
      useFactionTechs: preset.useFactionTechs ?? false,
      veterancyLevel: preset.veterancyLevel ?? 0,
    };

    const constraints: ArmyConstraints = {
      frame: preset.frame,
      maxBudget: preset.frame === 'budget' ? (preset.budget ?? 4000) : Number.POSITIVE_INFINITY,
      popCap: preset.popCap,
      maxCommanders: preset.includeCommander ? 1 : 0,
    };

    const duels = computeAllDuels(DOW4_UNITS, settings);
    const snapshot = runFactionCompOptimization(
      DOW4_UNITS,
      duels.summaries,
      duels.bestVariantByUnit,
      settings,
      {
        constraints,
        includeCommander: preset.includeCommander,
        useBestWargear: preset.useBestWargear,
        generations: GENERATIONS,
      },
      null
    );

    const key = makeCompsPoolKey(settings, constraints, preset.includeCommander, preset.useBestWargear);
    out.presets[key] = serializeCompSnapshot(snapshot);

    const elapsed = Date.now() - pStart;
    const topStr = snapshot.factions.map((f) => `${f.faction}:${f.elo}`).join(', ');
    console.log(
      `[pool] ${preset.label} -> ${snapshot.generationsRun} gén., ${snapshot.totalBattlesSimulated} batailles (${elapsed} ms) | ${topStr}`
    );
  }

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const outPath = resolve(__dirname, '../src/data/compsPool.json');
  mkdirSync(dirname(outPath), { recursive: true });
  const json = JSON.stringify(out);
  writeFileSync(outPath, `${json}\n`, 'utf8');

  const sizeKb = (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1);
  console.log(
    `[pool] Écrit ${outPath} (${Object.keys(out.presets).length} presets, ${sizeKb} Ko) en ${Date.now() - t0} ms.`
  );
}

main();

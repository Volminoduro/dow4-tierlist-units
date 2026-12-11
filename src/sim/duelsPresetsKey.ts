import type { ArmourType, Dow4Unit, DuelOpponentResult, SimSettings } from '../types/dow4';
import type { RawDuelRowData } from './dow4Sim';

export const DUELS_PRESETS_VERSION = 1;

const ARMOUR_ORDER: readonly ArmourType[] = ['Infantry', 'Heavy infantry', 'Vehicle', 'Monster'];

/** Tuple compact : [unitIdx, margin, countA, countB] */
export type PackedOpponentTuple = [number, number, number, number];

/** Ligne brute compacte d'une variante de duel (indépendante de wargearMode & scope) */
export type PackedRawDuelRow = [
  number, // 0: unitIdx
  number, // 1: wargearIdx
  number, // 2: cost
  number, // 3: ehp
  number, // 4: popSlots
  number, // 5: wr
  number, // 6: avgMargin
  [number | null, number | null, number | null, number | null], // 7: vsArmour
  [number, number, number, number], // 8: dpsPer100Cost
  number, // 9: frontlineRaw
  number, // 10: rangedRaw
  number, // 11: mobilityRaw
  PackedOpponentTuple[], // 12: best (top 5)
  PackedOpponentTuple[], // 13: worst (bottom 5)
];

export interface DuelsPresetsFile {
  version: number;
  generatedAt: string;
  unitCount: number;
  presets: Record<string, PackedRawDuelRow[]>;
}

/**
 * Clé canonique d'un preset brut de duels.
 * Exclut volontairement `wargearMode` et `scope`, qui sont dérivés en < 0,5 ms par finalizeDuelComputation.
 */
export function makeRawDuelPresetKey(s: SimSettings): string {
  const disabled = s.useFactionTechs ? [...(s.disabledTechIds || [])].sort().join(',') : '';
  return [
    `v${DUELS_PRESETS_VERSION}`,
    `m=${s.mode}`,
    `p=${s.popCap}`,
    `nf=${s.necronPopFallback ? 1 : 0}`,
    `t=${s.useFactionTechs ? 1 : 0}:${disabled}`,
    `vet=${s.veterancyLevel}`,
    `pw=${s.powerWeight}`,
    `dw=${s.dominionWeight}`,
    `up=${s.upkeepMinutes}`,
    `rf=${s.includeReinforce ? 1 : 0}`,
    `cov=${s.useCover ? 1 : 0}`,
    `pas=${s.useFactionPassives ? 1 : 0}`,
    `d=${s.startDistance}`,
  ].join('|');
}

export function packRawDuelRows(rows: RawDuelRowData[], units: Dow4Unit[]): PackedRawDuelRow[] {
  const idxById = new Map<string, number>();
  units.forEach((u, idx) => idxById.set(u.id, idx));

  const packOpp = (list: DuelOpponentResult[]): PackedOpponentTuple[] =>
    list.map((o) => [idxById.get(o.id) ?? 0, o.margin, o.countA, o.countB]);

  return rows.map((r) => [
    r.unitIdx,
    r.wargearIdx,
    r.cost,
    r.ehp,
    r.popSlots,
    r.wr,
    r.avgMargin,
    [
      r.vsArmour[ARMOUR_ORDER[0]],
      r.vsArmour[ARMOUR_ORDER[1]],
      r.vsArmour[ARMOUR_ORDER[2]],
      r.vsArmour[ARMOUR_ORDER[3]],
    ],
    [
      r.dpsPer100Cost[ARMOUR_ORDER[0]],
      r.dpsPer100Cost[ARMOUR_ORDER[1]],
      r.dpsPer100Cost[ARMOUR_ORDER[2]],
      r.dpsPer100Cost[ARMOUR_ORDER[3]],
    ],
    r.frontlineRaw,
    r.rangedRaw,
    r.mobilityRaw,
    packOpp(r.best),
    packOpp(r.worst),
  ]);
}

export function unpackRawDuelRows(packed: PackedRawDuelRow[], units: Dow4Unit[]): RawDuelRowData[] {
  const unpackOpp = (list: PackedOpponentTuple[]): DuelOpponentResult[] =>
    list.map(([idx, margin, countA, countB]) => ({
      id: units[idx]?.id ?? '',
      margin,
      countA,
      countB,
    }));

  return packed.map((p) => ({
    unitIdx: p[0],
    wargearIdx: p[1],
    cost: p[2],
    ehp: p[3],
    popSlots: p[4],
    wr: p[5],
    avgMargin: p[6],
    vsArmour: {
      Infantry: p[7][0],
      'Heavy infantry': p[7][1],
      Vehicle: p[7][2],
      Monster: p[7][3],
    },
    dpsPer100Cost: {
      Infantry: p[8][0],
      'Heavy infantry': p[8][1],
      Vehicle: p[8][2],
      Monster: p[8][3],
    },
    frontlineRaw: p[9],
    rangedRaw: p[10],
    mobilityRaw: p[11],
    best: unpackOpp(p[12]),
    worst: unpackOpp(p[13]),
  }));
}

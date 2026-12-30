import { FACTION_ORDER } from '../data/dow4Metadata';
import {
  canonicalArmyKey,
  computeArmyRoleBreakdown,
  indexUnitsById,
  normalizeArmySlots,
  simulateArmyBattle,
  updateElo,
  validateArmy,
} from './armySim';
import {
  computeEffectiveCost,
  computeEffectiveHp,
  getEffectiveUnitProfile,
  getSimulatableWargearIndices,
  isCommander,
  isUniqueLimitedUnit,
  makeVariantId,
  parseVariantId,
} from './dow4Sim';
import type {
  ArmyComposition,
  ArmyConstraints,
  ArmyRoleBreakdown,
  ArmySlot,
  Dow4Unit,
  FactionId,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';

export interface CompSearchOptions {
  constraints: ArmyConstraints;
  includeCommander: boolean;
  useBestWargear: boolean;
  generations?: number;
  seed?: number;
}

export interface RankedArmyComp {
  id: string;
  key: string;
  faction: FactionId;
  slots: ArmySlot[];
  elo: number;
  winRate: number;
  avgMargin: number;
  totalCost: number;
  /** Coût moyen des renforts par bataille du tournoi final (Réq. éq.), 0 sans renforcement en combat */
  avgReinforceCost: number;
  totalPop: number;
  commanderCount: number;
  squadCount: number;
  breakdown: ArmyRoleBreakdown;
  /** Pire matchup moyen contre les autres factions (point faible, façon TWW3) */
  weakestVs: { faction: FactionId; margin: number } | null;
  /** Meilleur matchup moyen contre les autres factions */
  strongestVs: { faction: FactionId; margin: number } | null;
}

export interface FactionCompReport {
  faction: FactionId;
  elo: number;
  winRate: number;
  avgMargin: number;
  topComps: RankedArmyComp[];
  /** Présence moyenne de chaque unité (% des top compositions) */
  unitPresence: Array<{ unitId: string; wargearIdx: number; avgCount: number; presencePct: number }>;
  /** Moyenne des grandes lignes (part du coût par armure & tir/mêlée) */
  avgBreakdown: ArmyRoleBreakdown;
  bestVs: Array<{ faction: FactionId; margin: number }>;
  worstVs: Array<{ faction: FactionId; margin: number }>;
}

export interface CompMetaSnapshot {
  constraints: ArmyConstraints;
  generationsRun: number;
  totalBattlesSimulated: number;
  /** Toutes les compositions classées globalement par Elo décroissant (toutes factions confondues) */
  allComps: RankedArmyComp[];
  factions: FactionCompReport[];
  /** Matrice inter-factions : champion de la ligne vs champion de la colonne (marge nette) */
  factionMatrix: Record<FactionId, Record<FactionId, number>>;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface WargearVariant {
  wargearIdx: number;
  cost: number;
  wr: number;
  isRanged: boolean;
  rangedDps: number;
  meleeDps: number;
  antiVehicleScore: number;
  antiHeavyScore: number;
}

interface CandidateUnit {
  unit: Dow4Unit;
  /** Équipement par défaut sélectionné selon le cadre actif (pop vs budget) */
  wargearIdx: number;
  cost: number;
  pop: number;
  wr: number;
  isCmd: boolean;
  isUniqueLimit: boolean;
  isRanged: boolean;
  isHeavy: boolean;
  /** Pool d'équipements viables (triés par score adapté au cadre) pour la mutation en combat d'armées */
  wargearPool: WargearVariant[];
  wargearByIdx: Map<number, WargearVariant>;
}

function buildUnitWargearPool(
  u: Dow4Unit,
  summaries: Record<string, UnitDuelSummary>,
  bestVariantByUnit: Record<string, string>,
  settings: SimSettings,
  constraints: ArmyConstraints,
  useBestWargear: boolean
): WargearVariant[] {
  const baseEff = getEffectiveUnitProfile(u, settings, -1);
  const baseEhp = Math.max(1, computeEffectiveHp(u, settings, -1));
  const baseDps = Math.max(1, Math.max(baseEff.rangedDps, baseEff.meleeDps) + 0.35 * Math.min(baseEff.rangedDps, baseEff.meleeDps));
  const baseRawPower = Math.sqrt(baseEhp * baseDps);
  const baseDuelWr = Math.max(0.08, summaries[u.id]?.winRate ?? 0.35);

  const makeVariant = (wgIdx: number): WargearVariant => {
    const vid = makeVariantId(u.id, wgIdx);
    const eff = wgIdx < 0 ? baseEff : getEffectiveUnitProfile(u, settings, wgIdx);
    const ehp = wgIdx < 0 ? baseEhp : Math.max(1, computeEffectiveHp(u, settings, wgIdx));
    const dps = Math.max(1, Math.max(eff.rangedDps, eff.meleeDps) + 0.35 * Math.min(eff.rangedDps, eff.meleeDps));
    const rawPower = Math.sqrt(ehp * dps);
    const cost = computeEffectiveCost(u, settings, wgIdx);
    const sum = summaries[vid];
    const duelWr = Math.max(0.08, sum?.winRate ?? baseDuelWr);

    // En cadre Limite de pop, les ressources ne limitent pas l'armée : la puissance brute par pop prime sur le ratio coût.
    // En cadre Budget, le taux de victoire à coût comparable (duels) reflète directement la rentabilité ressources.
    const powerRatio = rawPower / Math.max(1, baseRawPower);
    const frameWr =
      constraints.frame === 'pop'
        ? Math.max(0.08, duelWr * Math.pow(powerRatio, 0.75))
        : duelWr;

    return {
      wargearIdx: wgIdx,
      cost,
      wr: frameWr,
      isRanged: eff.rangedDps > eff.meleeDps && eff.range >= 35,
      rangedDps: eff.rangedDps,
      meleeDps: eff.meleeDps,
      antiVehicleScore: (sum?.vsArmour.Vehicle ?? 0.35) + (sum?.dpsPer100Cost.Vehicle ?? 0) * 0.02,
      antiHeavyScore: (sum?.vsArmour['Heavy infantry'] ?? 0.35) + (sum?.dpsPer100Cost['Heavy infantry'] ?? 0) * 0.02,
    };
  };

  if (!useBestWargear) {
    return [makeVariant(-1)];
  }

  const allIndices = [-1, ...getSimulatableWargearIndices(u)];
  const allVariants = allIndices.map(makeVariant);
  allVariants.sort((a, b) => b.wr - a.wr);

  if (allVariants.length <= 6) return allVariants;

  // Garde un sous-ensemble compact et diversifié (top cadre, meilleur duel, meilleur antichar/anti-lourd, meilleur tir/mêlée, base)
  const kept = new Map<number, WargearVariant>();
  const add = (v: WargearVariant | undefined) => {
    if (v && !kept.has(v.wargearIdx)) kept.set(v.wargearIdx, v);
  };

  for (const v of allVariants.slice(0, 3)) add(v);
  const duelBestIdx = parseVariantId(bestVariantByUnit[u.id] || u.id).wargearIdx;
  add(allVariants.find((v) => v.wargearIdx === duelBestIdx));
  add([...allVariants].sort((a, b) => b.antiVehicleScore - a.antiVehicleScore)[0]);
  add([...allVariants].sort((a, b) => b.antiHeavyScore - a.antiHeavyScore)[0]);
  add([...allVariants].sort((a, b) => b.rangedDps - a.rangedDps)[0]);
  add([...allVariants].sort((a, b) => b.meleeDps - a.meleeDps)[0]);
  if (constraints.frame === 'budget') {
    add(allVariants.find((v) => v.wargearIdx === -1));
  }

  return [...kept.values()].sort((a, b) => b.wr - a.wr);
}

function buildCandidates(
  units: Dow4Unit[],
  faction: FactionId,
  summaries: Record<string, UnitDuelSummary>,
  bestVariantByUnit: Record<string, string>,
  settings: SimSettings,
  constraints: ArmyConstraints,
  useBestWargear: boolean
): CandidateUnit[] {
  return units
    .filter((u) => u.faction === faction && u.hp > 0)
    .map((u) => {
      const wargearPool = buildUnitWargearPool(
        u,
        summaries,
        bestVariantByUnit,
        settings,
        constraints,
        useBestWargear
      );
      const primary = wargearPool[0];
      const wargearByIdx = new Map(wargearPool.map((v) => [v.wargearIdx, v]));
      return {
        unit: u,
        wargearIdx: primary.wargearIdx,
        cost: primary.cost,
        pop: u.pop,
        wr: primary.wr,
        isCmd: isCommander(u),
        isUniqueLimit: isUniqueLimitedUnit(u),
        isRanged: primary.isRanged,
        isHeavy: u.armourType === 'Vehicle' || u.armourType === 'Monster' || u.armourType === 'Heavy infantry',
        wargearPool,
        wargearByIdx,
      };
    });
}

function pickWeighted<T>(items: T[], weights: number[], rnd: () => number): T {
  let total = 0;
  for (const w of weights) total += Math.max(0.0001, w);
  let r = rnd() * total;
  for (let i = 0; i < items.length; i++) {
    r -= Math.max(0.0001, weights[i]);
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function pickWargearForCandidate(
  c: CandidateUnit,
  rnd: () => number,
  remainingBudget: number,
  exploreProb = 0.25,
  preferRanged?: boolean
): WargearVariant | null {
  const affordable = c.wargearPool.filter((v) => v.cost <= remainingBudget);
  if (affordable.length === 0) return null;
  if (affordable.length === 1) return affordable[0];

  if (preferRanged !== undefined) {
    const matching = affordable.filter((v) => v.isRanged === preferRanged);
    if (matching.length > 0 && rnd() < 0.75) {
      return matching[0];
    }
  }

  if (rnd() >= exploreProb) return affordable[0];
  return pickWeighted(
    affordable,
    affordable.map((v) => Math.pow(v.wr, 2)),
    rnd
  );
}

/** Remplit une composition dans les limites de pop, budget et plafond de Commandant (inspiré de fill() de TWW3). */
function fillArmy(
  baseSlots: ArmySlot[],
  candidates: CandidateUnit[],
  constraints: ArmyConstraints,
  includeCommander: boolean,
  rnd: () => number,
  exponent = 3,
  filterFn?: (c: CandidateUnit) => boolean,
  exploreWargearProb = 0.22
): ArmySlot[] {
  const byId = new Map(candidates.map((c) => [c.unit.id, c]));
  const slotCounts = new Map<string, { unitId: string; wargearIdx: number; count: number }>();
  const unitCounts = new Map<string, number>();

  let usedPop = 0;
  let usedCost = 0;
  let cmdCount = 0;

  for (const s of normalizeArmySlots(baseSlots)) {
    const c = byId.get(s.unitId);
    if (!c) continue;
    if (c.isCmd && (!includeCommander || cmdCount >= constraints.maxCommanders)) continue;
    const wgIdx = s.wargearIdx ?? c.wargearIdx;
    const wgVar = c.wargearByIdx.get(wgIdx) ?? c.wargearPool[0];
    const alreadyUnit = unitCounts.get(c.unit.id) ?? 0;
    const maxAllowed = c.isCmd
      ? Math.max(0, Math.min(1, constraints.maxCommanders - cmdCount) - alreadyUnit)
      : c.isUniqueLimit
        ? Math.max(0, 1 - alreadyUnit)
        : s.count;
    let added = 0;
    for (let k = 0; k < maxAllowed; k++) {
      if (usedPop + c.pop > constraints.popCap) break;
      if (constraints.frame === 'budget' && usedCost + wgVar.cost > constraints.maxBudget) break;
      usedPop += c.pop;
      usedCost += wgVar.cost;
      if (c.isCmd) cmdCount += 1;
      added += 1;
    }
    if (added > 0) {
      const sk = `${c.unit.id}:${wgVar.wargearIdx}`;
      const prev = slotCounts.get(sk);
      if (prev) prev.count += added;
      else slotCounts.set(sk, { unitId: c.unit.id, wargearIdx: wgVar.wargearIdx, count: added });
      unitCounts.set(c.unit.id, alreadyUnit + added);
    }
  }

  // Optionnellement ajoute 1 Commandant performant si souhaité et manquant
  if (includeCommander && cmdCount < constraints.maxCommanders && rnd() < 0.85) {
    const remBudget = constraints.frame === 'budget' ? constraints.maxBudget - usedCost : Number.POSITIVE_INFINITY;
    const cmds = candidates.filter(
      (c) =>
        c.isCmd &&
        usedPop + c.pop <= constraints.popCap &&
        c.wargearPool.some((v) => v.cost <= remBudget)
    );
    if (cmds.length > 0) {
      const picked = pickWeighted(
        cmds,
        cmds.map((c) => Math.pow(c.wr, exponent)),
        rnd
      );
      const wgVar = pickWargearForCandidate(picked, rnd, remBudget, exploreWargearProb);
      if (wgVar) {
        slotCounts.set(`${picked.unit.id}:${wgVar.wargearIdx}`, {
          unitId: picked.unit.id,
          wargearIdx: wgVar.wargearIdx,
          count: 1,
        });
        unitCounts.set(picked.unit.id, 1);
        usedPop += picked.pop;
        usedCost += wgVar.cost;
        cmdCount += 1;
      }
    }
  }

  const regulars = candidates.filter((c) => !c.isCmd);
  const preferred = filterFn ? regulars.filter(filterFn) : regulars;
  const maxCopy = constraints.maxCopiesPerUnit ?? Number.POSITIVE_INFINITY;

  for (let guard = 0; guard < 80; guard++) {
    const remBudget = constraints.frame === 'budget' ? constraints.maxBudget - usedCost : Number.POSITIVE_INFINITY;
    const pool = (preferred.length > 0 && rnd() < 0.82 ? preferred : regulars).filter((c) => {
      const cur = unitCounts.get(c.unit.id) ?? 0;
      const unitCap = c.isUniqueLimit ? 1 : maxCopy;
      if (cur >= unitCap) return false;
      if (usedPop + c.pop > constraints.popCap) return false;
      if (constraints.frame === 'budget' && !c.wargearPool.some((v) => v.cost <= remBudget)) return false;
      return true;
    });
    if (pool.length === 0) break;

    const picked = pickWeighted(
      pool,
      pool.map((c) => Math.pow(c.wr, exponent)),
      rnd
    );
    const wgVar = pickWargearForCandidate(picked, rnd, remBudget, exploreWargearProb);
    if (!wgVar) break;

    const sk = `${picked.unit.id}:${wgVar.wargearIdx}`;
    const prev = slotCounts.get(sk);
    if (prev) prev.count += 1;
    else slotCounts.set(sk, { unitId: picked.unit.id, wargearIdx: wgVar.wargearIdx, count: 1 });
    unitCounts.set(picked.unit.id, (unitCounts.get(picked.unit.id) ?? 0) + 1);
    usedPop += picked.pop;
    usedCost += wgVar.cost;
  }

  return normalizeArmySlots([...slotCounts.values()]);
}

function mutateSlotWargear(
  copy: ArmySlot[],
  byId: Map<string, CandidateUnit>,
  rnd: () => number
): boolean {
  const mutableIndices: number[] = [];
  for (let i = 0; i < copy.length; i++) {
    const c = byId.get(copy[i].unitId);
    if (c && c.wargearPool.length > 1) mutableIndices.push(i);
  }
  if (mutableIndices.length === 0) return false;

  const slotIdx = mutableIndices[Math.floor(rnd() * mutableIndices.length)];
  const slot = copy[slotIdx];
  const c = byId.get(slot.unitId)!;
  const curWg = slot.wargearIdx ?? c.wargearIdx;
  const alternatives = c.wargearPool.filter((v) => v.wargearIdx !== curWg);
  if (alternatives.length === 0) return false;

  const nextWg =
    rnd() < 0.35
      ? alternatives[Math.floor(rnd() * alternatives.length)]
      : pickWeighted(
          alternatives,
          alternatives.map((v) => Math.pow(v.wr, 2)),
          rnd
        );

  // Possibilité de scinder un groupe multi-escouades (ex: 4× -> 2× loadout A + 2× loadout B)
  if (slot.count >= 2 && rnd() < 0.25) {
    const split = Math.max(1, Math.floor(slot.count / 2));
    slot.count -= split;
    copy.push({ unitId: slot.unitId, count: split, wargearIdx: nextWg.wargearIdx });
  } else {
    slot.wargearIdx = nextWg.wargearIdx;
  }
  return true;
}

function mutateArmy(
  slots: ArmySlot[],
  candidates: CandidateUnit[],
  constraints: ArmyConstraints,
  includeCommander: boolean,
  useBestWargear: boolean,
  rnd: () => number
): ArmySlot[] {
  const copy = normalizeArmySlots(slots).map((s) => ({ ...s }));
  if (copy.length === 0) return fillArmy([], candidates, constraints, includeCommander, rnd, 3);

  const byId = new Map(candidates.map((c) => [c.unit.id, c]));

  // 1. Mutation dédiée d'équipement (~35% des mutations quand l'équipement est actif) :
  //    fait évoluer directement le loadout des unités face aux armées adverses.
  if (useBestWargear && rnd() < 0.35) {
    const changed = mutateSlotWargear(copy, byId, rnd);
    if (changed) {
      // Un 2e slot peut aussi muter dans 30% des cas
      if (rnd() < 0.3) mutateSlotWargear(copy, byId, rnd);
      // Repasse par fillArmy pour garantir le respect strict du budget/pop et combler un éventuel reliquat
      return fillArmy(copy, candidates, constraints, includeCommander, rnd, 2.5, undefined, 0.25);
    }
  }

  // 2. Mutation d'unités : retire 1 à 2 emplacements ou réduit leurs effectifs pour libérer pop/budget
  const drops = 1 + (rnd() < 0.45 ? 1 : 0);
  for (let d = 0; d < drops && copy.length > 0; d++) {
    const idx = Math.floor(rnd() * copy.length);
    if (copy[idx].count > 1 && rnd() < 0.55) {
      copy[idx].count -= Math.max(1, Math.ceil(copy[idx].count * (0.3 + rnd() * 0.5)));
    } else {
      copy.splice(idx, 1);
    }
  }

  // Mutation combinée optionnelle d'un équipement survivant
  if (useBestWargear && copy.length > 0 && rnd() < 0.35) {
    mutateSlotWargear(copy, byId, rnd);
  }

  const exponent = rnd() < 0.65 ? 3 : 1.5;
  return fillArmy(copy, candidates, constraints, includeCommander, rnd, exponent, undefined, 0.28);
}

function createSeedArmies(
  faction: FactionId,
  candidates: CandidateUnit[],
  constraints: ArmyConstraints,
  includeCommander: boolean,
  rnd: () => number
): ArmySlot[][] {
  const seeds: ArmySlot[][] = [];
  const seen = new Set<string>();
  const add = (slots: ArmySlot[]) => {
    const norm = normalizeArmySlots(slots);
    if (norm.length === 0) return;
    const key = canonicalArmyKey(faction, norm);
    if (!seen.has(key)) {
      seen.add(key);
      seeds.push(norm);
    }
  };

  // 1. Graine pure performance (équipements optimaux pour le cadre pop/budget)
  add(fillArmy([], candidates, constraints, includeCommander, rnd, 4, undefined, 0));
  // 2. Graine équilibrée combinée (frontline + tir)
  const frontHalf = fillArmy(
    [],
    candidates,
    {
      ...constraints,
      popCap: Math.floor(constraints.popCap * 0.5) as 200 | 180,
      maxBudget: constraints.frame === 'budget' ? constraints.maxBudget * 0.5 : Infinity,
    },
    includeCommander,
    rnd,
    3,
    (c) => !c.isRanged,
    0.15
  );
  add(fillArmy(frontHalf, candidates, constraints, includeCommander, rnd, 3, (c) => c.isRanged, 0.15));
  // 3. Fer de lance lourd / véhicules
  add(fillArmy([], candidates, constraints, includeCommander, rnd, 3, (c) => c.isHeavy, 0.25));
  // 4. Appui feu dominant
  add(fillArmy([], candidates, constraints, includeCommander, rnd, 3, (c) => c.isRanged, 0.25));
  // 5. Assaut mêlée
  add(fillArmy([], candidates, constraints, includeCommander, rnd, 3, (c) => !c.isRanged, 0.25));
  // 6. Graines exploratoires pondérées (avec exploration d'équipements alternatifs)
  for (let i = 0; i < 4; i++) {
    add(fillArmy([], candidates, constraints, includeCommander, rnd, 2, undefined, 0.45));
  }

  return seeds;
}

/**
 * Exécute la recherche évolutionnaire de compositions d'armée DoW4 pour les 4 factions,
 * calcule les notes Elo, le top 3 par faction, les grandes lignes et la matrice inter-factions 4×4.
 */
export function runFactionCompOptimization(
  units: Dow4Unit[],
  summaries: Record<string, UnitDuelSummary>,
  bestVariantByUnit: Record<string, string>,
  settings: SimSettings,
  options: CompSearchOptions,
  previousSnapshot?: CompMetaSnapshot | null
): CompMetaSnapshot {
  const { constraints, includeCommander, useBestWargear } = options;
  const generations = Math.max(1, options.generations ?? 2);
  const baseSeed = options.seed ?? 40000;
  const rnd = mulberry32(baseSeed + (previousSnapshot?.generationsRun ?? 0) * 7919);
  const unitById = indexUnitsById(units);

  const candsByFaction = {} as Record<FactionId, CandidateUnit[]>;
  const pools = {} as Record<FactionId, Map<string, ArmySlot[]>>;

  for (const f of FACTION_ORDER) {
    candsByFaction[f] = buildCandidates(
      units,
      f,
      summaries,
      bestVariantByUnit,
      settings,
      constraints,
      useBestWargear
    );
    pools[f] = new Map<string, ArmySlot[]>();

    // Repartir du snapshot précédent si fourni (pour "Approfondir la recherche")
    if (previousSnapshot) {
      const prevFac = previousSnapshot.factions.find((pf) => pf.faction === f);
      if (prevFac) {
        for (const comp of prevFac.topComps) {
          const norm = normalizeArmySlots(comp.slots);
          const check = validateArmy({ id: comp.id, faction: f, slots: norm }, unitById, settings, constraints);
          if (check.valid) pools[f].set(canonicalArmyKey(f, norm), norm);
        }
      }
    }

    for (const s of createSeedArmies(f, candsByFaction[f], constraints, includeCommander, rnd)) {
      pools[f].set(canonicalArmyKey(f, s), s);
    }
  }

  const battleCache = new Map<string, { margin: number; rfA: number; rfB: number }>();
  let totalBattlesSimulated = previousSnapshot?.totalBattlesSimulated ?? 0;

  const evalPair = (fA: FactionId, slotsA: ArmySlot[], fB: FactionId, slotsB: ArmySlot[]) => {
    const kA = canonicalArmyKey(fA, slotsA);
    const kB = canonicalArmyKey(fB, slotsB);
    const forward = `${kA}>>${kB}`;
    const hit = battleCache.get(forward);
    if (hit !== undefined) return hit;

    const res = simulateArmyBattle(
      { id: kA, faction: fA, slots: slotsA },
      { id: kB, faction: fB, slots: slotsB },
      unitById,
      settings,
      { recordTrace: false }
    );
    totalBattlesSimulated += 1;
    const entry = { margin: res.margin, rfA: res.reinforceCostA, rfB: res.reinforceCostB };
    battleCache.set(forward, entry);
    battleCache.set(`${kB}>>${kA}`, { margin: -res.margin, rfA: entry.rfB, rfB: entry.rfA });
    return entry;
  };

  // Initial champions (premier seed de chaque faction)
  const champions = {} as Record<FactionId, ArmySlot[][]>;
  for (const f of FACTION_ORDER) {
    champions[f] = [...pools[f].values()].slice(0, 2);
  }

  // Boucle évolutionnaire en meilleure réponse itérée
  for (let gen = 0; gen < generations; gen++) {
    for (const f of FACTION_ORDER) {
      // Ajouter des mutants autour des meilleures armées courantes de la faction
      const currentTop = champions[f];
      for (const parent of currentTop) {
        for (let m = 0; m < 3; m++) {
          const mut = mutateArmy(parent, candsByFaction[f], constraints, includeCommander, useBestWargear, rnd);
          if (mut.length > 0) pools[f].set(canonicalArmyKey(f, mut), mut);
        }
      }

      // Évaluer tout le pool de la faction contre les champions des 3 autres factions
      const scored: Array<{ key: string; slots: ArmySlot[]; score: number }> = [];
      for (const [key, slots] of pools[f]) {
        let sum = 0;
        let cnt = 0;
        for (const oppF of FACTION_ORDER) {
          if (oppF === f) continue;
          for (const oppSlots of champions[oppF]) {
            const m = evalPair(f, slots, oppF, oppSlots).margin;
            const win = m > 0.01 ? 1 : m < -0.01 ? 0 : 0.5;
            sum += win + m * 0.25;
            cnt += 1;
          }
        }
        scored.push({ key, slots, score: cnt > 0 ? sum / cnt : 0 });
      }

      scored.sort((a, b) => b.score - a.score);
      // Conserver les 8 meilleures compositions distinctes dans le pool
      const kept = scored.slice(0, 8);
      pools[f] = new Map(kept.map((x) => [x.key, x.slots]));
      champions[f] = kept.slice(0, 2).map((x) => x.slots);
    }
  }

  // Tournoi final inter-factions sur le Top 5 de chaque faction (20 compos au total) + calcul Elo
  interface FinalEntry {
    id: string;
    key: string;
    faction: FactionId;
    slots: ArmySlot[];
    elo: number;
    wins: number;
    games: number;
    marginSum: number;
    reinforceSum: number;
    vsFactionSum: Partial<Record<FactionId, number>>;
    vsFactionCnt: Partial<Record<FactionId, number>>;
  }

  const finalEntries: FinalEntry[] = [];
  for (const f of FACTION_ORDER) {
    let rank = 1;
    for (const [key, slots] of [...pools[f].entries()].slice(0, 5)) {
      finalEntries.push({
        id: `${f}_comp_${rank}`,
        key,
        faction: f,
        slots,
        elo: 1500,
        wins: 0,
        games: 0,
        marginSum: 0,
        reinforceSum: 0,
        vsFactionSum: {},
        vsFactionCnt: {},
      });
      rank += 1;
    }
  }

  const pairMargins: Array<{ i: number; j: number; margin: number }> = [];
  for (let i = 0; i < finalEntries.length; i++) {
    for (let j = i + 1; j < finalEntries.length; j++) {
      if (finalEntries[i].faction === finalEntries[j].faction) continue;
      const { margin: m, rfA, rfB } = evalPair(
        finalEntries[i].faction,
        finalEntries[i].slots,
        finalEntries[j].faction,
        finalEntries[j].slots
      );
      finalEntries[i].reinforceSum += rfA;
      finalEntries[j].reinforceSum += rfB;
      pairMargins.push({ i, j, margin: m });

      const fI = finalEntries[i].faction;
      const fJ = finalEntries[j].faction;
      const sA = m > 0.01 ? 1 : m < -0.01 ? 0 : 0.5;
      finalEntries[i].wins += sA;
      finalEntries[i].games += 1;
      finalEntries[i].marginSum += m;
      finalEntries[i].vsFactionSum[fJ] = (finalEntries[i].vsFactionSum[fJ] ?? 0) + m;
      finalEntries[i].vsFactionCnt[fJ] = (finalEntries[i].vsFactionCnt[fJ] ?? 0) + 1;

      finalEntries[j].wins += 1 - sA;
      finalEntries[j].games += 1;
      finalEntries[j].marginSum -= m;
      finalEntries[j].vsFactionSum[fI] = (finalEntries[j].vsFactionSum[fI] ?? 0) - m;
      finalEntries[j].vsFactionCnt[fI] = (finalEntries[j].vsFactionCnt[fI] ?? 0) + 1;
    }
  }

  // 4 passes Elo symétriques pour convergence stable
  for (let pass = 0; pass < 4; pass++) {
    for (const { i, j, margin } of pairMargins) {
      const [newA, newB] = updateElo(finalEntries[i].elo, finalEntries[j].elo, margin, 20);
      finalEntries[i].elo = newA;
      finalEntries[j].elo = newB;
    }
  }

  // Construire les rapports par faction
  const champByFaction = {} as Record<FactionId, RankedArmyComp>;
  const reports: FactionCompReport[] = FACTION_ORDER.map((f) => {
    const mine = finalEntries
      .filter((e) => e.faction === f)
      .sort((a, b) => b.elo - a.elo || b.marginSum - a.marginSum);

    const topComps: RankedArmyComp[] = mine.map((e, idx) => {
      const val = validateArmy({ id: e.id, faction: f, slots: e.slots }, unitById, settings, constraints);
      const breakdown = computeArmyRoleBreakdown({ id: e.id, faction: f, slots: e.slots }, unitById, settings);
      const oppAvgs = FACTION_ORDER.filter((o) => o !== f && (e.vsFactionCnt[o] ?? 0) > 0)
        .map((o) => ({
          faction: o,
          margin: Math.round(((e.vsFactionSum[o] ?? 0) / (e.vsFactionCnt[o] ?? 1)) * 1000) / 1000,
        }))
        .sort((a, b) => a.margin - b.margin);
      const weakestVs = oppAvgs.length > 0 ? oppAvgs[0] : null;
      const strongestVs = oppAvgs.length > 0 ? oppAvgs[oppAvgs.length - 1] : null;
      return {
        id: `${f}_top_${idx + 1}`,
        key: e.key,
        faction: f,
        slots: e.slots,
        elo: Math.round(e.elo),
        winRate: e.games > 0 ? Math.round((e.wins / e.games) * 1000) / 1000 : 0,
        avgMargin: e.games > 0 ? Math.round((e.marginSum / e.games) * 1000) / 1000 : 0,
        totalCost: val.totalCost,
        avgReinforceCost: e.games > 0 ? Math.round(e.reinforceSum / e.games) : 0,
        totalPop: val.totalPop,
        commanderCount: val.commanderCount,
        squadCount: val.squadCount,
        breakdown,
        weakestVs,
        strongestVs,
      };
    });

    champByFaction[f] = topComps[0];

    // Présence des unités dans les top compositions
    const presenceMap = new Map<string, { unitId: string; wargearIdx: number; totalCount: number; compsWith: number }>();
    for (const tc of topComps) {
      for (const s of tc.slots) {
        const k = `${s.unitId}:${s.wargearIdx ?? -1}`;
        const prev = presenceMap.get(k);
        if (prev) {
          prev.totalCount += s.count;
          prev.compsWith += 1;
        } else {
          presenceMap.set(k, { unitId: s.unitId, wargearIdx: s.wargearIdx ?? -1, totalCount: s.count, compsWith: 1 });
        }
      }
    }

    const nTop = Math.max(1, topComps.length);
    const unitPresence = [...presenceMap.values()]
      .map((p) => ({
        unitId: p.unitId,
        wargearIdx: p.wargearIdx,
        avgCount: Math.round((p.totalCount / nTop) * 10) / 10,
        presencePct: Math.round((p.compsWith / nTop) * 100),
      }))
      .sort((a, b) => b.presencePct - a.presencePct || b.avgCount - a.avgCount);

    const avgBreakdown: ArmyRoleBreakdown = {
      armourCostShare: {
        Infantry: Math.round((topComps.reduce((s, c) => s + c.breakdown.armourCostShare.Infantry, 0) / nTop) * 1000) / 1000,
        'Heavy infantry':
          Math.round((topComps.reduce((s, c) => s + c.breakdown.armourCostShare['Heavy infantry'], 0) / nTop) * 1000) /
          1000,
        Vehicle: Math.round((topComps.reduce((s, c) => s + c.breakdown.armourCostShare.Vehicle, 0) / nTop) * 1000) / 1000,
        Monster: Math.round((topComps.reduce((s, c) => s + c.breakdown.armourCostShare.Monster, 0) / nTop) * 1000) / 1000,
      },
      rangedCostShare: Math.round((topComps.reduce((s, c) => s + c.breakdown.rangedCostShare, 0) / nTop) * 1000) / 1000,
      meleeCostShare: Math.round((topComps.reduce((s, c) => s + c.breakdown.meleeCostShare, 0) / nTop) * 1000) / 1000,
      totalEhp: Math.round(topComps.reduce((s, c) => s + c.breakdown.totalEhp, 0) / nTop),
      totalRangedDps: Math.round(topComps.reduce((s, c) => s + c.breakdown.totalRangedDps, 0) / nTop),
      totalMeleeDps: Math.round(topComps.reduce((s, c) => s + c.breakdown.totalMeleeDps, 0) / nTop),
    };

    return {
      faction: f,
      elo: topComps[0]?.elo ?? 1500,
      winRate: topComps[0]?.winRate ?? 0,
      avgMargin: topComps[0]?.avgMargin ?? 0,
      topComps,
      unitPresence,
      avgBreakdown,
      bestVs: [],
      worstVs: [],
    };
  });

  // Matrice 4×4 des championnes
  const factionMatrix = {} as Record<FactionId, Record<FactionId, number>>;
  for (const fA of FACTION_ORDER) {
    factionMatrix[fA] = {} as Record<FactionId, number>;
    for (const fB of FACTION_ORDER) {
      if (fA === fB) {
        factionMatrix[fA][fB] = 0;
      } else {
        const cA = champByFaction[fA];
        const cB = champByFaction[fB];
        factionMatrix[fA][fB] =
          cA && cB ? Math.round(evalPair(fA, cA.slots, fB, cB.slots).margin * 1000) / 1000 : 0;
      }
    }
  }

  for (const rep of reports) {
    const foes = FACTION_ORDER.filter((o) => o !== rep.faction)
      .map((o) => ({ faction: o, margin: factionMatrix[rep.faction][o] }))
      .sort((a, b) => b.margin - a.margin);
    rep.bestVs = foes.filter((x) => x.margin > 0.01);
    rep.worstVs = foes
      .filter((x) => x.margin < -0.01)
      .slice()
      .reverse();
  }

  reports.sort((a, b) => b.elo - a.elo || b.avgMargin - a.avgMargin);

  const allComps: RankedArmyComp[] = reports
    .flatMap((r) => r.topComps)
    .sort((a, b) => b.elo - a.elo || b.avgMargin - a.avgMargin || b.winRate - a.winRate);

  return {
    constraints,
    generationsRun: (previousSnapshot?.generationsRun ?? 0) + generations,
    totalBattlesSimulated,
    allComps,
    factions: reports,
    factionMatrix,
  };
}

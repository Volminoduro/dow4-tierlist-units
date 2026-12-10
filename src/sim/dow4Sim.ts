import { ARMOUR_TYPES, TIER_ORDER, USAGE_KEYS } from '../data/dow4Metadata';
import type {
  ArmourType,
  DetailedDuelResult,
  Dow4Unit,
  DuelOpponentResult,
  DuelTracePoint,
  SimSettings,
  TierGrade,
  UnitDuelSummary,
  UsageKey,
} from '../types/dow4';

export const DEFAULT_SETTINGS: SimSettings = {
  mode: 'pop',
  necronPopFallback: true,
  powerWeight: 15,
  dominionWeight: 20,
  upkeepMinutes: 0,
  includeReinforce: false,
  popCap: 200,
  useCover: true,
  useFactionPassives: true,
  startDistance: 80,
  scope: 'all',
};

export const MELEE_RANGE = 6;
const MIN_FRAC = 0.1;
const TARGET_BUDGET = 1600;
const MAX_SQ_MULT = 16;

export function isCommander(u: Dow4Unit): boolean {
  return u.kind === 'commander' || u.pop === 0;
}

/** Vrai si le duel oppose une faction Dominion (Nécrons) à une faction Réquisition/Énergie. */
export function isCrossEconomyDuel(a: Dow4Unit, b: Dow4Unit): boolean {
  return (a.faction === 'necrons') !== (b.faction === 'necrons');
}

/** Indique si une option de wargear modifie des stats de combat simulables (et non une pure capacité/aura). */
export function hasSimulatableWargearStats(wg: Dow4Unit['wargear'][number]): boolean {
  return Boolean(wg.rangedByArmour || wg.meleeByArmour || wg.hpBonus > 0 || wg.armBonus > 0);
}

/** Retourne les index d'équipements simulables d'une unité (hors capacités actives sans profil de dégâts). */
export function getSimulatableWargearIndices(u: Dow4Unit): number[] {
  const out: number[] = [];
  for (let i = 0; i < u.wargear.length; i++) {
    if (hasSimulatableWargearStats(u.wargear[i])) out.push(i);
  }
  return out;
}

export function computeBaseCost(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  const wg = wargearIdx >= 0 ? u.wargear[wargearIdx] : null;
  const req = u.req + (wg ? wg.req : 0);
  const pow = u.pow + (wg ? wg.pow : 0);
  const dom = u.dom + (wg ? wg.dom : 0);
  return req + pow * s.powerWeight + dom * s.dominionWeight;
}

export function computeEffectiveCost(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  let cost = computeBaseCost(u, s, wargearIdx);
  if (s.upkeepMinutes > 0 && u.upkeep > 0) {
    const upkeepPerMin = u.faction === 'necrons' ? u.upkeep * s.dominionWeight : u.upkeep;
    cost += upkeepPerMin * s.upkeepMinutes;
  }
  if (s.includeReinforce && u.reinforceCost > 0 && u.models > 1) {
    const perMember =
      u.reinforceRes === 'Dominion'
        ? u.reinforceCost * s.dominionWeight
        : u.reinforceRes === 'Power'
          ? u.reinforceCost * s.powerWeight
          : u.reinforceCost;
    cost += perMember * (u.models - 1);
  }
  return Math.max(1, Math.round(cost));
}

export function computeEffectiveHp(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  const wg = wargearIdx >= 0 ? u.wargear[wargearIdx] : null;
  const hp = u.hp + (wg ? wg.hpBonus : 0);
  const arm = Math.min(10, u.armour + (wg ? wg.armBonus : 0));
  const aocBonus = s.useFactionPassives && u.aoc > 0 ? u.aoc * 0.65 : 0;
  const regenBonus = s.useFactionPassives && u.regenModelSec && u.models > 1 ? (hp / u.models) * 1.5 : 0;
  const invFactor = 1 / Math.max(0.15, Math.min(1 - u.invSave, 1 - arm * 0.055));
  const meleeMult = u.meleeSpecialist ? 1.15 : 1;
  return Math.round((hp + aocBonus + regenBonus) * invFactor * meleeMult);
}

/**
 * Computes sustained DPS of a single full-strength squad against target at given distance & state.
 * Follows Dawn of War IV combat rules:
 * - Armour multiplier: max(0.10, 1 - max(0, armour - pen) * 0.08)
 * - Invulnerable save: sustained factor = max(0.10, meleeMod * min(armourMult, 1 - invSave))
 * - Melee specialist: 0.7x melee damage taken
 * - Moving penalty & shooting into melee penalty
 * - Cover: 0.65x average ranged/blast damage taken while stationary in cover
 */
export function squadDpsVs(
  atk: Dow4Unit,
  def: Dow4Unit,
  dist: number,
  atkMoving: boolean,
  inMelee: boolean,
  defInCover: boolean,
  atkWargearIdx: number,
  defWargearIdx: number,
  aliveEnemyModels = def.models,
  defArmourDebuff = 0
): number {
  const defWg = defWargearIdx >= 0 ? def.wargear[defWargearIdx] : null;
  const defArmour = Math.max(0, Math.min(10, def.armour + (defWg ? defWg.armBonus : 0) - defArmourDebuff));
  const atkWg = atkWargearIdx >= 0 ? atk.wargear[atkWargearIdx] : null;

  let total = 0;

  // Si un équipement remplace les grilles de DPS, utiliser directement ces valeurs
  if (atkWg && (atkWg.rangedByArmour || atkWg.meleeByArmour)) {
    const rGrid = atkWg.rangedByArmour || atk.rangedByArmour;
    const mGrid = atkWg.meleeByArmour || atk.meleeByArmour;
    if (!inMelee && rGrid && dist <= Math.max(MELEE_RANGE, atk.range)) {
      let base = rGrid[defArmour] ?? 0;
      if (atkMoving) base *= 0.7;
      if (def.invSave > 0) {
        const approxSaveFactor = Math.min(1, (1 - def.invSave) / Math.max(0.1, 1 - Math.max(0, defArmour - 3) * 0.08));
        base *= Math.min(1, approxSaveFactor);
      }
      if (defInCover) base *= 0.65;
      total += base;
    }
    if (inMelee && mGrid) {
      let base = mGrid[defArmour] ?? 0;
      if (def.meleeSpecialist) base *= 0.7;
      if (def.invSave > 0) {
        const approxSaveFactor = Math.min(1, (1 - def.invSave) / Math.max(0.1, 1 - Math.max(0, defArmour - 4) * 0.08));
        base *= Math.min(1, approxSaveFactor);
      }
      total += base;
    }
    return total;
  }

  // Détecte les armes à modes de tir alternatifs (même nom, portée ou PA distinctes — ex. Heat Ray du Triarch Stalker)
  const altModeBest = new Map<string, number>();
  const altModeNames = new Set<string>();
  const rangedSigByName = new Map<string, string>();
  for (const w of atk.weapons) {
    if (w.dps <= 0 || w.isAbility || w.kind === 'melee' || w.range <= MELEE_RANGE) continue;
    const sig = `${w.range}:${w.pen}`;
    const prev = rangedSigByName.get(w.name);
    if (prev && prev !== sig) altModeNames.add(w.name);
    else rangedSigByName.set(w.name, sig);
  }

  for (const w of atk.weapons) {
    if (w.dps <= 0 || w.isAbility) continue;
    const isMeleeWep = w.kind === 'melee' || w.range <= MELEE_RANGE;
    if (isMeleeWep && !inMelee) continue;
    if (!isMeleeWep && dist > Math.max(MELEE_RANGE, w.range)) continue;

    const armourMult = Math.max(0, 1 - Math.max(0, defArmour - Math.max(0, w.pen)) * 0.08);
    const meleeMod = isMeleeWep && def.meleeSpecialist ? 0.7 : 1;
    const sustainedFactor = Math.max(0.1, meleeMod * Math.min(armourMult, 1 - def.invSave));
    const targetEff = w.mults[def.armourType] ?? 1;
    const hitChance = w.hitChance ? w.hitChance[def.size] : 1;
    const movMult = atkMoving ? w.movingMult : 1;
    const meleeShootMult = !isMeleeWep && inMelee ? w.shootIntoMeleeMult : 1;
    const coverMult = !isMeleeWep && defInCover && !inMelee ? (w.hasBlast ? 0.5 : 0.65) : 1;

    // Mise à l'échelle zone / explosion contre escouades multi-figurines
    let splashMult = 1;
    if (w.perModelHit && aliveEnemyModels > 1) {
      const cov = Math.min(0.65, Math.max(0.2, w.splashRadius / 40));
      splashMult = Math.min(7, 1 + (aliveEnemyModels - 1) * cov);
    } else if (w.hasBlast && aliveEnemyModels > 1) {
      const blastCov = Math.min(1, Math.max(0.25, w.splashRadius / 10));
      splashMult = 1 + Math.min(1.6, (aliveEnemyModels - 1) * 0.18 * blastCov);
    }

    const wepDps = w.dps * sustainedFactor * targetEff * hitChance * movMult * meleeShootMult * coverMult * splashMult;
    if (!isMeleeWep && altModeNames.has(w.name)) {
      const cur = altModeBest.get(w.name) ?? 0;
      if (wepDps > cur) altModeBest.set(w.name, wepDps);
    } else {
      total += wepDps;
    }
  }

  for (const bestModeDps of altModeBest.values()) {
    total += bestModeDps;
  }

  // Fallback si aucune arme standard n'est parsée (ex. Bomb Squig Horde)
  if (total === 0 && atk.weapons.length === 0 && inMelee && atk.name.includes('Bomb Squig')) {
    return 95;
  }

  return total;
}

export interface DuelPlan {
  countA: number;
  countB: number;
  hpFactorA: number;
  hpFactorB: number;
  budget: number;
  usedPopFallback?: boolean;
}

export function planDuel(a: Dow4Unit, b: Dow4Unit, s: SimSettings, costA: number, costB: number): DuelPlan | null {
  const capA = isCommander(a) ? 1 : MAX_SQ_MULT;
  const capB = isCommander(b) ? 1 : MAX_SQ_MULT;

  const fallbackToPop = s.mode === 'cost' && s.necronPopFallback && isCrossEconomyDuel(a, b);
  if (s.mode === 'pop' || fallbackToPop) {
    const popA = isCommander(a) ? 1 : Math.max(1, Math.floor(s.popCap / Math.max(1, a.pop)));
    const popB = isCommander(b) ? 1 : Math.max(1, Math.floor(s.popCap / Math.max(1, b.pop)));
    return { countA: popA, countB: popB, hpFactorA: 1, hpFactorB: 1, budget: 0, usedPopFallback: fallbackToPop };
  }

  // Mode ressources égales : budget normalisé en équivalent Réquisition
  const lo = Math.max(costA, costB);
  const hi = Math.min(capA * costA, capB * costB);
  const budget = lo <= hi ? Math.max(lo, Math.min(TARGET_BUDGET, hi)) : hi;

  const side = (cost: number, models: number) => {
    const n = budget / cost;
    if (n >= 1) return { n, h: 1 };
    if (n < MIN_FRAC) return null;
    // Multi-model squads scale count; single-entity units keep full DPS and scale HP
    return models > 1 ? { n, h: 1 } : { n: 1, h: n };
  };

  const pA = side(costA, a.models);
  const pB = side(costB, b.models);
  if (!pA || !pB) return null;

  return {
    countA: pA.n,
    countB: pB.n,
    hpFactorA: pA.h,
    hpFactorB: pB.h,
    budget,
  };
}

export function chooseDefaultStrategy(u: Dow4Unit, foe: Dow4Unit): 'hold' | 'charge' | 'kite' {
  const rangedRatio = u.rangedDps / Math.max(1, u.rangedDps + u.meleeDps);
  if (rangedRatio >= 0.62 && u.range > Math.max(15, foe.range)) {
    return u.speed >= foe.speed ? 'kite' : 'hold';
  }
  if (rangedRatio >= 0.68 && u.range >= 35) return 'hold';
  return 'charge';
}

export function simulateDuel(
  a: Dow4Unit,
  b: Dow4Unit,
  plan: DuelPlan,
  s: SimSettings,
  options?: {
    recordTrace?: boolean;
    strategyA?: 'auto' | 'hold' | 'charge' | 'kite';
    strategyB?: 'auto' | 'hold' | 'charge' | 'kite';
    wargearA?: number;
    wargearB?: number;
    coverA?: boolean;
    coverB?: boolean;
  }
): DetailedDuelResult {
  const wgIdxA = options?.wargearA ?? -1;
  const wgIdxB = options?.wargearB ?? -1;
  const wgA = wgIdxA >= 0 ? a.wargear[wgIdxA] : null;
  const wgB = wgIdxB >= 0 ? b.wargear[wgIdxB] : null;

  const stratA =
    options?.strategyA && options.strategyA !== 'auto'
      ? options.strategyA
      : chooseDefaultStrategy(a, b);
  const stratB =
    options?.strategyB && options.strategyB !== 'auto'
      ? options.strategyB
      : chooseDefaultStrategy(b, a);

  const aocA = s.useFactionPassives && a.aoc > 0 ? a.aoc * 0.65 * plan.countA * plan.hpFactorA : 0;
  const aocB = s.useFactionPassives && b.aoc > 0 ? b.aoc * 0.65 * plan.countB * plan.hpFactorB : 0;

  const baseHpA = (a.hp + (wgA ? wgA.hpBonus : 0)) * plan.countA * plan.hpFactorA + aocA;
  const baseHpB = (b.hp + (wgB ? wgB.hpBonus : 0)) * plan.countB * plan.hpFactorB + aocB;

  const hpPerModelA = (a.hp + (wgA ? wgA.hpBonus : 0)) / Math.max(1, a.models);
  const hpPerModelB = (b.hp + (wgB ? wgB.hpBonus : 0)) / Math.max(1, b.models);

  const initModelsA = Math.max(1, Math.round(a.models * plan.countA));
  const initModelsB = Math.max(1, Math.round(b.models * plan.countB));

  let hpA = baseHpA;
  let hpB = baseHpB;
  let dist = s.startDistance;

  let regenTimerA = 0;
  let regenTimerB = 0;
  let reanimatedA = 0;
  let reanimatedB = 0;
  let dmgDealtA = 0;
  let dmgDealtB = 0;

  const dt = 0.5;
  const maxT = 160;
  const trace: DuelTracePoint[] = [];
  const record = !!options?.recordTrace;

  const coverA = options?.coverA ?? (s.useCover && a.canCover);
  const coverB = options?.coverB ?? (s.useCover && b.canCover);

  // Frontline melee saturation limit (prevents 40 squads from stacking 400 models in zero radius)
  const MELEE_SATURATION_CAP = 12;

  let t = 0;
  for (; t <= maxT; t += dt) {
    const aliveModelsA = hpA > 0 ? Math.min(initModelsA, Math.max(1, Math.ceil((hpA / baseHpA) * initModelsA))) : 0;
    const aliveModelsB = hpB > 0 ? Math.min(initModelsB, Math.max(1, Math.ceil((hpB / baseHpB) * initModelsB))) : 0;

    if (record && (Math.round(t * 2) % 2 === 0 || hpA <= 0 || hpB <= 0)) {
      trace.push({
        t,
        hpA: Math.max(0, hpA),
        hpB: Math.max(0, hpB),
        modelsA: aliveModelsA,
        modelsB: aliveModelsB,
        dist: Math.round(dist),
      });
    }

    if (hpA <= 0 || hpB <= 0) break;

    const inMelee = dist <= MELEE_RANGE;

    // Movement step
    let vA = 0;
    let vB = 0;
    if (!inMelee) {
      if (stratA === 'charge') vA = a.chargeSpeed;
      else if (stratA === 'kite' && dist < Math.max(MELEE_RANGE + 5, a.range * 0.9)) vA = -a.speed * 0.85;
      else if (stratA === 'hold' && dist > Math.max(MELEE_RANGE, a.range)) vA = a.speed;

      if (stratB === 'charge') vB = b.chargeSpeed;
      else if (stratB === 'kite' && dist < Math.max(MELEE_RANGE + 5, b.range * 0.9)) vB = -b.speed * 0.85;
      else if (stratB === 'hold' && dist > Math.max(MELEE_RANGE, b.range)) vB = b.speed;

      // Prevent infinite kite stalemate: force engagement if both kite
      if (vA <= 0 && vB <= 0 && dist > Math.max(a.range, b.range)) {
        vA = a.speed;
        vB = b.speed;
      }

      dist = Math.max(MELEE_RANGE, Math.min(140, dist - (vA + vB) * dt));
    }

    const movingA = !inMelee && Math.abs(vA) > 0.1;
    const movingB = !inMelee && Math.abs(vB) > 0.1;
    const activeCoverA = coverA && !movingA && !inMelee;
    const activeCoverB = coverB && !movingB && !inMelee;

    const scaleA = a.models > 1 ? (aliveModelsA / initModelsA) * plan.countA : plan.countA;
    const scaleB = b.models > 1 ? (aliveModelsB / initModelsB) * plan.countB : plan.countB;

    // Apply melee frontline contact cap
    const meleeCapA = inMelee ? Math.min(scaleA, MELEE_SATURATION_CAP) : scaleA;
    const meleeCapB = inMelee ? Math.min(scaleB, MELEE_SATURATION_CAP) : scaleB;

    const shredOnB = a.weapons.some((w) => (w.armourShred || 0) > 0) ? 1 : 0;
    const shredOnA = b.weapons.some((w) => (w.armourShred || 0) > 0) ? 1 : 0;

    const dpsPerSqA = squadDpsVs(a, b, dist, movingA, inMelee, activeCoverB, wgIdxA, wgIdxB, aliveModelsB, shredOnB);
    const dpsPerSqB = squadDpsVs(b, a, dist, movingB, inMelee, activeCoverA, wgIdxB, wgIdxA, aliveModelsA, shredOnA);

    const dmgA = dpsPerSqA * meleeCapA * dt;
    const dmgB = dpsPerSqB * meleeCapB * dt;

    // Bomb Squig one-shot detonation check
    if (a.name.includes('Bomb Squig') && inMelee) {
      const burst = 1400 * plan.countA;
      hpB -= burst;
      dmgDealtA += burst;
      hpA = 0;
      break;
    }
    if (b.name.includes('Bomb Squig') && inMelee) {
      const burst = 1400 * plan.countB;
      hpA -= burst;
      dmgDealtB += burst;
      hpB = 0;
      break;
    }

    hpB -= dmgA;
    hpA -= dmgB;
    dmgDealtA += dmgA;
    dmgDealtB += dmgB;

    // Necron Reanimation (Members return) & passive HP regen
    if (s.useFactionPassives) {
      if (a.regenModelSec && hpA > 0 && hpA < baseHpA) {
        regenTimerA += dt;
        if (regenTimerA >= a.regenModelSec) {
          regenTimerA -= a.regenModelSec;
          const heal = Math.min(baseHpA - hpA, hpPerModelA * Math.max(1, Math.min(4, Math.round(plan.countA))));
          hpA += heal;
          reanimatedA += 1;
        }
      }
      if (b.regenModelSec && hpB > 0 && hpB < baseHpB) {
        regenTimerB += dt;
        if (regenTimerB >= b.regenModelSec) {
          regenTimerB -= b.regenModelSec;
          const heal = Math.min(baseHpB - hpB, hpPerModelB * Math.max(1, Math.min(4, Math.round(plan.countB))));
          hpB += heal;
          reanimatedB += 1;
        }
      }
      if (a.regenHpSec > 0 && hpA > 0) hpA = Math.min(baseHpA, hpA + a.regenHpSec * plan.countA * dt);
      if (b.regenHpSec > 0 && hpB > 0) hpB = Math.min(baseHpB, hpB + b.regenHpSec * plan.countB * dt);
    }
  }

  const pctA = Math.max(0, hpA) / baseHpA;
  const pctB = Math.max(0, hpB) / baseHpB;
  const margin = pctA - pctB;

  return {
    margin,
    winner: margin > 0.01 ? 'A' : margin < -0.01 ? 'B' : 'draw',
    duration: Math.round(t * 10) / 10,
    survivingHpPctA: Math.round(pctA * 1000) / 10,
    survivingHpPctB: Math.round(pctB * 1000) / 10,
    countA: Math.round(plan.countA * 10) / 10,
    countB: Math.round(plan.countB * 10) / 10,
    strategyA: stratA,
    strategyB: stratB,
    damageDealtA: Math.round(dmgDealtA),
    damageDealtB: Math.round(dmgDealtB),
    reanimatedA,
    reanimatedB,
    usedPopFallback: !!plan.usedPopFallback,
    trace,
  };
}

function makePercentiles(values: number[]): (v: number) => number {
  const sorted = values.slice().sort((a, b) => a - b);
  return (v: number) => {
    if (sorted.length < 2) return 100;
    let lo = 0;
    let hi = sorted.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    return Math.round((lo / (sorted.length - 1)) * 100);
  };
}

function gradeFromPercentile(pct: number): TierGrade {
  if (pct >= 88) return 'S';
  if (pct >= 68) return 'A';
  if (pct >= 45) return 'B';
  if (pct >= 25) return 'C';
  if (pct >= 10) return 'D';
  return 'F';
}

export function computeAllDuels(units: Dow4Unit[], settings: SimSettings): Record<string, UnitDuelSummary> {
  const n = units.length;
  const costs = units.map((u) => computeEffectiveCost(u, settings));
  const ehps = units.map((u) => computeEffectiveHp(u, settings));
  const pops = units.map((u) => (isCommander(u) ? 1 : Math.max(1, Math.floor(settings.popCap / Math.max(1, u.pop)))));

  // Reference target profiles per ArmourType (median armour & size)
  const refTargets: Record<ArmourType, Dow4Unit> = {} as Record<ArmourType, Dow4Unit>;
  for (const at of ARMOUR_TYPES) {
    const group = units.filter((u) => u.armourType === at);
    const avgArm = group.length ? Math.round(group.reduce((s, u) => s + u.armour, 0) / group.length) : 4;
    const sample = group[0] || units[0];
    refTargets[at] = {
      ...sample,
      armourType: at,
      armour: avgArm,
      invSave: 0,
      meleeSpecialist: false,
      size: at === 'Vehicle' || at === 'Monster' ? 'Big' : 'Regular',
    };
  }

  // Pairwise duel matrix (M[i*n + j] = margin of i vs j)
  const M = new Float64Array(n * n).fill(NaN);
  const plans: (DuelPlan | null)[] = new Array(n * n).fill(null);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const p = planDuel(units[i], units[j], settings, costs[i], costs[j]);
      if (!p) continue;
      plans[i * n + j] = p;
      plans[j * n + i] = {
        countA: p.countB,
        countB: p.countA,
        hpFactorA: p.hpFactorB,
        hpFactorB: p.hpFactorA,
        budget: p.budget,
        usedPopFallback: p.usedPopFallback,
      };
      const res = simulateDuel(units[i], units[j], p, settings);
      M[i * n + j] = res.margin;
      M[j * n + i] = -res.margin;
    }
  }

  // Compute raw metrics per unit
  interface RawRow {
    idx: number;
    wr: number;
    avgMargin: number;
    vsArmour: Record<ArmourType, number | null>;
    dpsPer100Cost: Record<ArmourType, number>;
    opp: Array<{ j: number; margin: number; countA: number; countB: number }>;
    frontlineRaw: number;
    rangedRaw: number;
    mobilityRaw: number;
  }

  const rows: RawRow[] = units.map((u, i) => {
    let wins = 0;
    let marginSum = 0;
    let duels = 0;
    const armWins: Record<ArmourType, number> = { Infantry: 0, 'Heavy infantry': 0, Vehicle: 0, Monster: 0 };
    const armCnt: Record<ArmourType, number> = { Infantry: 0, 'Heavy infantry': 0, Vehicle: 0, Monster: 0 };
    const opp: Array<{ j: number; margin: number; countA: number; countB: number }> = [];

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const m = M[i * n + j];
      if (Number.isNaN(m)) continue;
      const s = m > 0.01 ? 1 : m < -0.01 ? 0 : 0.5;
      wins += s;
      marginSum += m;
      duels++;
      const at = units[j].armourType;
      armWins[at] += s;
      armCnt[at] += 1;
      const p = plans[i * n + j]!;
      opp.push({
        j,
        margin: m,
        countA: Math.round(p.countA * 10) / 10,
        countB: Math.round(p.countB * 10) / 10,
      });
    }

    opp.sort((x, y) => y.margin - x.margin);

    const vsArmour = {} as Record<ArmourType, number | null>;
    const dpsPer100Cost = {} as Record<ArmourType, number>;
    const denom = settings.mode === 'pop' ? Math.max(1, u.pop || 5) * 20 : costs[i];

    for (const at of ARMOUR_TYPES) {
      vsArmour[at] = armCnt[at] > 0 ? Math.round((armWins[at] / armCnt[at]) * 1000) / 1000 : null;
      const rawDps = Math.max(
        squadDpsVs(u, refTargets[at], Math.min(35, u.range || 35), false, false, false, -1, -1),
        squadDpsVs(u, refTargets[at], MELEE_RANGE, false, true, false, -1, -1)
      );
      dpsPer100Cost[at] = Math.round(((rawDps / Math.max(1, denom)) * 100) * 10) / 10;
    }

    const isRangedPrimary = u.rangedDps > u.meleeDps && u.range >= 35;
    const frontlineRaw = ehps[i] / Math.max(1, denom);
    let rangedRaw = 0;
    if (isRangedPrimary) {
      const testDist = Math.min(45, u.range);
      const rInf = squadDpsVs(u, refTargets.Infantry, testDist, false, false, false, -1, -1);
      const rHeavy = squadDpsVs(u, refTargets['Heavy infantry'], testDist, false, false, false, -1, -1);
      const rVeh = squadDpsVs(u, refTargets.Vehicle, testDist, false, false, false, -1, -1);
      // Valorise autant l'appui feu anti-infanterie que l'appui feu antichar à distance
      const blendedRangedDps = Math.max(rInf, rHeavy, rVeh) * 0.65 + ((rInf + rHeavy + rVeh) / 3) * 0.35;
      rangedRaw = (blendedRangedDps * (1 + u.range / 90)) / Math.max(1, denom);
    }
    const mobilityRaw =
      ((u.speed + u.chargeSpeed * 0.6) * (u.meleeDps + u.rangedDps * 0.5)) / Math.max(1, denom);

    return {
      idx: i,
      wr: duels > 0 ? wins / duels : 0,
      avgMargin: duels > 0 ? marginSum / duels : 0,
      vsArmour,
      dpsPer100Cost,
      opp,
      frontlineRaw,
      rangedRaw,
      mobilityRaw,
    };
  });

  // Calcul des centiles par typologie d'usage DoW4
  const pctFns: Record<UsageKey, (r: RawRow) => number> = {
    antiInfantry: (() => {
      const fn = makePercentiles(rows.map((r) => (r.vsArmour.Infantry ?? 0) * 0.6 + r.dpsPer100Cost.Infantry * 0.04));
      return (r) => fn((r.vsArmour.Infantry ?? 0) * 0.6 + r.dpsPer100Cost.Infantry * 0.04);
    })(),
    antiHeavy: (() => {
      const fn = makePercentiles(
        rows.map((r) => (r.vsArmour['Heavy infantry'] ?? 0) * 0.6 + r.dpsPer100Cost['Heavy infantry'] * 0.05)
      );
      return (r) => fn((r.vsArmour['Heavy infantry'] ?? 0) * 0.6 + r.dpsPer100Cost['Heavy infantry'] * 0.05);
    })(),
    antiVehicle: (() => {
      const fn = makePercentiles(rows.map((r) => (r.vsArmour.Vehicle ?? 0) * 0.55 + r.dpsPer100Cost.Vehicle * 0.06));
      return (r) => fn((r.vsArmour.Vehicle ?? 0) * 0.55 + r.dpsPer100Cost.Vehicle * 0.06);
    })(),
    frontline: (() => {
      const fn = makePercentiles(rows.map((r) => r.frontlineRaw));
      return (r) => fn(r.frontlineRaw);
    })(),
    ranged: (() => {
      const fn = makePercentiles(rows.map((r) => r.rangedRaw));
      return (r) => (r.rangedRaw > 0 ? fn(r.rangedRaw) : 0);
    })(),
    mobility: (() => {
      const fn = makePercentiles(rows.map((r) => r.mobilityRaw));
      return (r) => fn(r.mobilityRaw);
    })(),
  };

  // Tier percentiles (global or per ArmourType)
  const globalWrPct = makePercentiles(rows.map((r) => r.wr + r.avgMargin * 0.15));
  const byArmourPct: Partial<Record<ArmourType, (v: number) => number>> = {};
  for (const at of ARMOUR_TYPES) {
    const grp = rows.filter((r) => units[r.idx].armourType === at);
    if (grp.length >= 2) {
      byArmourPct[at] = makePercentiles(grp.map((r) => r.wr + r.avgMargin * 0.15));
    }
  }

  const out: Record<string, UnitDuelSummary> = {};
  for (const r of rows) {
    const u = units[r.idx];
    const scoreVal = r.wr + r.avgMargin * 0.15;
    const tierPct = settings.scope === 'armour' && byArmourPct[u.armourType] ? byArmourPct[u.armourType]!(scoreVal) : globalWrPct(scoreVal);

    const usagePct = {} as Record<UsageKey, number>;
    for (const k of USAGE_KEYS) {
      usagePct[k] = pctFns[k](r);
    }
    const anti = USAGE_KEYS.map((k) => ({ key: k, pct: usagePct[k] }))
      .filter((x) => x.pct >= 70)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);

    const best: DuelOpponentResult[] = r.opp.slice(0, 5).map((o) => ({
      id: units[o.j].id,
      margin: Math.round(o.margin * 1000) / 1000,
      countA: o.countA,
      countB: o.countB,
    }));

    const worst: DuelOpponentResult[] = r.opp
      .slice(-5)
      .reverse()
      .map((o) => ({
        id: units[o.j].id,
        margin: Math.round(o.margin * 1000) / 1000,
        countA: o.countA,
        countB: o.countB,
      }));

    out[u.id] = {
      unitId: u.id,
      effectiveCost: costs[r.idx],
      popSlots: pops[r.idx],
      winRate: Math.round(r.wr * 1000) / 1000,
      avgMargin: Math.round(r.avgMargin * 1000) / 1000,
      tier: gradeFromPercentile(tierPct),
      vsArmour: r.vsArmour,
      dpsPer100Cost: r.dpsPer100Cost,
      anti,
      usagePct,
      best,
      worst,
      ehp: ehps[r.idx],
    };
  }

  return out;
}

export { TIER_ORDER };

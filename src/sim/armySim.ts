import {
  type ActiveAbilitySpec,
  getUnitActiveAbilities,
  getWargearRegenModelSec,
} from '../data/dow4Abilities';
import { getFactionTechs } from '../data/dow4Techs';
import {
  MELEE_RANGE,
  computeAbilityBurstDamage,
  computeEffectiveCost,
  computeEffectiveHp,
  getEffectiveUnitProfile,
  isCommander,
  isUniqueLimitedUnit,
  squadDpsVs,
} from './dow4Sim';
import type {
  ArmourType,
  ArmyBattleResult,
  ArmyBattleSlotReport,
  ArmyBattleTracePoint,
  ArmyComposition,
  ArmyConstraints,
  ArmyFrame,
  ArmyRoleBreakdown,
  ArmySlot,
  ArmyValidation,
  Dow4Unit,
  FactionId,
  ResolvedTechMods,
  SimSettings,
} from '../types/dow4';

export const ARMY_COMP_POOL_VERSION = 1;

/** Cadre par défaut pour les compositions inter-factions : la population est la seule devise commune (Dominion ≠ Réq./Énergie). */
export const DEFAULT_ARMY_FRAME: ArmyFrame = 'pop';

export const DEFAULT_ARMY_CONSTRAINTS: Record<ArmyFrame, ArmyConstraints> = {
  budget: {
    frame: 'budget',
    maxBudget: 4000,
    popCap: 200,
    maxCommanders: 1,
  },
  pop: {
    frame: 'pop',
    maxBudget: Number.POSITIVE_INFINITY,
    popCap: 200,
    maxCommanders: 1,
  },
};

export function indexUnitsById(units: Dow4Unit[]): Record<string, Dow4Unit> {
  const map: Record<string, Dow4Unit> = {};
  for (const u of units) {
    map[u.id] = u;
  }
  return map;
}

/** Résout les paramètres de simulation (XP + technologies combinatoires) pour un emplacement d'armée donné. */
export function resolveSlotSimSettings(
  baseSettings: SimSettings,
  comp: Pick<ArmyComposition, 'faction' | 'veterancyLevel' | 'enabledTechIds'>,
  slot?: Pick<ArmySlot, 'veterancyLevel' | 'enabledTechIds'>
): SimSettings {
  const vet = slot?.veterancyLevel ?? comp.veterancyLevel ?? baseSettings.veterancyLevel;
  const explicitTechs =
    slot?.enabledTechIds !== undefined
      ? slot.enabledTechIds
      : comp.enabledTechIds !== undefined
        ? comp.enabledTechIds
        : undefined;

  if (vet === baseSettings.veterancyLevel && explicitTechs === undefined) {
    return baseSettings;
  }

  if (explicitTechs === undefined) {
    return {
      ...baseSettings,
      veterancyLevel: vet,
    };
  }

  const enabledSet = new Set(explicitTechs);
  const factionTechIds = getFactionTechs(comp.faction).map((t) => t.id);
  const disabledTechIds = factionTechIds.filter((id) => !enabledSet.has(id));
  return {
    ...baseSettings,
    veterancyLevel: vet,
    useFactionTechs: enabledSet.size > 0,
    disabledTechIds,
  };
}

function slotIdentityKey(s: ArmySlot): string {
  const wg = s.wargearIdx ?? -1;
  const vet = s.veterancyLevel !== undefined ? `:v${s.veterancyLevel}` : '';
  const techs =
    s.enabledTechIds !== undefined ? `:t${[...new Set(s.enabledTechIds)].sort().join('+')}` : '';
  return `${s.unitId}:${wg}${vet}${techs}`;
}

/** Normalise et fusionne les emplacements identiques (même unité, équipement, XP et techs) pour déduplication / cache. */
export function normalizeArmySlots(slots: ArmySlot[]): ArmySlot[] {
  const merged = new Map<string, ArmySlot>();
  for (const s of slots) {
    const count = Math.floor(s.count);
    if (count <= 0) continue;
    const wg = s.wargearIdx ?? -1;
    const key = slotIdentityKey(s);
    const prev = merged.get(key);
    if (prev) {
      prev.count += count;
    } else {
      const nextSlot: ArmySlot = { unitId: s.unitId, count, wargearIdx: wg };
      if (s.veterancyLevel !== undefined) nextSlot.veterancyLevel = s.veterancyLevel;
      if (s.enabledTechIds !== undefined) {
        nextSlot.enabledTechIds = [...new Set(s.enabledTechIds)].sort();
      }
      merged.set(key, nextSlot);
    }
  }
  return [...merged.values()].sort((a, b) => {
    if (a.unitId !== b.unitId) return a.unitId.localeCompare(b.unitId);
    const wgDiff = (a.wargearIdx ?? -1) - (b.wargearIdx ?? -1);
    if (wgDiff !== 0) return wgDiff;
    const vetDiff = (a.veterancyLevel ?? -1) - (b.veterancyLevel ?? -1);
    if (vetDiff !== 0) return vetDiff;
    return slotIdentityKey(a).localeCompare(slotIdentityKey(b));
  });
}

/** Clé canonique unique d'une composition (utilisée pour le pool Elo et le cache de combats). */
export function canonicalArmyKey(faction: FactionId, slots: ArmySlot[]): string {
  const norm = normalizeArmySlots(slots);
  return `${faction}|${norm.map((s) => `${slotIdentityKey(s)}x${s.count}`).join(',')}`;
}

/** Valide une composition selon les règles DoW4 (faction, limite de pop, budget ressources, plafond de Commandant). */
export function validateArmy(
  comp: ArmyComposition,
  unitById: Record<string, Dow4Unit>,
  settings: SimSettings,
  constraints: ArmyConstraints
): ArmyValidation {
  const errors: string[] = [];
  const norm = normalizeArmySlots(comp.slots);

  let totalCost = 0;
  let totalPop = 0;
  let totalReq = 0;
  let totalPow = 0;
  let totalDom = 0;
  let maxWaaaghReq = 0;
  let commanderCount = 0;
  let squadCount = 0;

  if (norm.length === 0) {
    errors.push('La composition est vide.');
  }

  for (const slot of norm) {
    const u = unitById[slot.unitId];
    if (!u) {
      errors.push(`Unité inconnue : ${slot.unitId}`);
      continue;
    }
    if (u.faction !== comp.faction) {
      errors.push(`${u.name} n'appartient pas à la faction ${comp.faction}.`);
    }
    const wgIdx = slot.wargearIdx ?? -1;
    if (wgIdx < -1 || wgIdx >= u.wargear.length) {
      errors.push(`Équipement invalide (#${wgIdx}) pour ${u.name}.`);
    }
    const wg = wgIdx >= 0 && wgIdx < u.wargear.length ? u.wargear[wgIdx] : null;

    const slotSettings = resolveSlotSimSettings(settings, comp, slot);
    const unitCost = computeEffectiveCost(u, slotSettings, wg ? wgIdx : -1);
    totalCost += unitCost * slot.count;
    totalPop += u.pop * slot.count;
    totalReq += (u.req + (wg ? wg.req : 0)) * slot.count;
    totalPow += (u.pow + (wg ? wg.pow : 0)) * slot.count;
    totalDom += (u.dom + (wg ? wg.dom : 0)) * slot.count;
    if (u.waaaghReq > maxWaaaghReq) maxWaaaghReq = u.waaaghReq;

    if (isCommander(u)) {
      commanderCount += slot.count;
    } else if (isUniqueLimitedUnit(u) && slot.count > 1) {
      errors.push(`${u.name} est limitée à 1 exemplaire en mode Escarmouche.`);
    }
    squadCount += slot.count;

    if (constraints.maxCopiesPerUnit && slot.count > constraints.maxCopiesPerUnit) {
      errors.push(`${u.name} dépasse la limite de ${constraints.maxCopiesPerUnit} exemplaires.`);
    }
  }

  if (commanderCount > constraints.maxCommanders) {
    errors.push(`Trop de Commandants (${commanderCount} / max ${constraints.maxCommanders}).`);
  }
  if (totalPop > constraints.popCap) {
    errors.push(`Limite de population dépassée (${totalPop} / ${constraints.popCap}).`);
  }
  if (constraints.frame === 'budget' && totalCost > constraints.maxBudget) {
    errors.push(`Budget dépassé (${totalCost} / ${constraints.maxBudget} Réq. éq.).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    totalCost,
    totalPop,
    totalReq,
    totalPow,
    totalDom,
    maxWaaaghReq,
    commanderCount,
    squadCount,
  };
}

/** Calcule les grandes lignes d'une composition : répartition du coût par catégorie d'armure et tir/mêlée. */
export function computeArmyRoleBreakdown(
  comp: ArmyComposition,
  unitById: Record<string, Dow4Unit>,
  settings: SimSettings
): ArmyRoleBreakdown {
  const armourCost: Record<ArmourType, number> = {
    Infantry: 0,
    'Heavy infantry': 0,
    Vehicle: 0,
    Monster: 0,
  };

  let totalCost = 0;
  let rangedCost = 0;
  let meleeCost = 0;
  let totalEhp = 0;
  let totalRangedDps = 0;
  let totalMeleeDps = 0;

  for (const slot of normalizeArmySlots(comp.slots)) {
    const u = unitById[slot.unitId];
    if (!u) continue;
    const wgIdx = slot.wargearIdx ?? -1;
    const slotSettings = resolveSlotSimSettings(settings, comp, slot);
    const slotCost = computeEffectiveCost(u, slotSettings, wgIdx) * slot.count;
    totalCost += slotCost;
    armourCost[u.armourType] += slotCost;

    const eff = getEffectiveUnitProfile(u, slotSettings, wgIdx);
    if (eff.rangedDps >= eff.meleeDps && eff.range >= 30) {
      rangedCost += slotCost;
    } else {
      meleeCost += slotCost;
    }

    totalEhp += computeEffectiveHp(u, slotSettings, wgIdx) * slot.count;
    totalRangedDps += eff.rangedDps * slot.count;
    totalMeleeDps += eff.meleeDps * slot.count;
  }

  const normShare = (v: number) => (totalCost > 0 ? Math.round((v / totalCost) * 1000) / 1000 : 0);

  return {
    armourCostShare: {
      Infantry: normShare(armourCost.Infantry),
      'Heavy infantry': normShare(armourCost['Heavy infantry']),
      Vehicle: normShare(armourCost.Vehicle),
      Monster: normShare(armourCost.Monster),
    },
    rangedCostShare: normShare(rangedCost),
    meleeCostShare: normShare(meleeCost),
    totalEhp: Math.round(totalEhp),
    totalRangedDps: Math.round(totalRangedDps),
    totalMeleeDps: Math.round(totalMeleeDps),
  };
}

/** Mise à jour Elo standard à partir de la marge d'une bataille d'armées. */
export function updateElo(eloA: number, eloB: number, margin: number, kFactor = 24): [number, number] {
  const expA = 1 / (1 + Math.pow(10, (eloB - eloA) / 400));
  const scoreA = margin > 0.01 ? 1 : margin < -0.01 ? 0 : 0.5;
  const delta = kFactor * (scoreA - expA);
  return [Math.round((eloA + delta) * 10) / 10, Math.round((eloB - delta) * 10) / 10];
}

interface SimFormation {
  unit: Dow4Unit;
  wargearIdx: number;
  count: number;
  unitCost: number;
  slotCost: number;
  baseHp: number;
  hp: number;
  hpPerModel: number;
  effModels: number;
  initModels: number;
  isBackline: boolean;
  /** Position sur l'axe 1D du champ de bataille (Camp A part à -dist/2, Camp B à +dist/2) */
  pos: number;
  regenTimer: number;
  wgRegenModelSec: number | null;
  wgRegenTimer: number;
  abilities: ActiveAbilitySpec[];
  cdRem: number[];
  activeRem: number[];
  abilityCasts: number;
  debuffDpsMult: number;
  debuffArmShred: number;
  debuffTimer: number;
  damageDealt: number;
  eliminatedAt: number | null;
  hasShred: boolean;
  canCover: boolean;
  effRange: number;
  regenHpSec: number;
  techMods: ResolvedTechMods;
  veterancyLevel: number;
}

function buildFormations(
  comp: ArmyComposition,
  unitById: Record<string, Dow4Unit>,
  settings: SimSettings,
  sideSign: -1 | 1,
  halfDist: number
): SimFormation[] {
  const out: SimFormation[] = [];
  for (const slot of normalizeArmySlots(comp.slots)) {
    const u = unitById[slot.unitId];
    if (!u) continue;
    const wgIdx = slot.wargearIdx ?? -1;
    const validWgIdx = wgIdx >= 0 && wgIdx < u.wargear.length ? wgIdx : -1;
    const slotSettings = resolveSlotSimSettings(settings, comp, slot);
    const eff = getEffectiveUnitProfile(u, slotSettings, validWgIdx);
    const unitCost = computeEffectiveCost(u, slotSettings, validWgIdx);
    const aoc = slotSettings.useFactionPassives && u.aoc > 0 ? u.aoc * 0.65 * eff.techMods.aocMult * slot.count : 0;
    const baseHp = eff.hp * slot.count + aoc;
    const hpPerModel = eff.hp / Math.max(1, eff.models);
    const isBackline = eff.rangedDps > eff.meleeDps * 1.15 && eff.range >= 35;
    const wgName = validWgIdx >= 0 ? u.wargear[validWgIdx].name : null;
    const abilities = slotSettings.useActiveAbilities ? getUnitActiveAbilities(u, validWgIdx) : [];
    const wgMinVet = validWgIdx >= 0 ? (u.wargear[validWgIdx].minVetLevel ?? 0) : 0;
    const effectiveVet = Math.max(slotSettings.veterancyLevel, eff.techMods.minVetLevel, wgMinVet);

    out.push({
      unit: u,
      wargearIdx: validWgIdx,
      count: slot.count,
      unitCost,
      slotCost: unitCost * slot.count,
      baseHp,
      hp: baseHp,
      hpPerModel,
      effModels: eff.models,
      initModels: Math.max(1, eff.models * slot.count),
      isBackline,
      // Les tireurs démarrent légèrement en retrait de la ligne de front
      pos: sideSign * (halfDist + (isBackline ? 12 : 0)),
      regenTimer: 0,
      wgRegenModelSec: getWargearRegenModelSec(wgName),
      wgRegenTimer: 0,
      abilities,
      cdRem: abilities.map((ab) => ab.initialCooldownSec),
      activeRem: abilities.map(() => 0),
      abilityCasts: 0,
      debuffDpsMult: 1,
      debuffArmShred: 0,
      debuffTimer: 0,
      damageDealt: 0,
      eliminatedAt: null,
      hasShred: u.weapons.some((w) => (w.armourShred || 0) > 0),
      canCover: slotSettings.useCover && u.canCover,
      effRange: eff.range,
      regenHpSec: eff.regenHpSec,
      techMods: eff.techMods,
      veterancyLevel: effectiveVet,
    });
  }
  return out;
}

function pickTarget(attacker: SimFormation, enemies: SimFormation[]): SimFormation | null {
  const alive = enemies.filter((e) => e.hp > 0);
  if (alive.length === 0) return null;

  // Les unités de mêlée/ligne de front engagent en priorité la ligne de front adverse tant qu'elle tient
  const frontlineAlive = alive.filter((e) => !e.isBackline);
  const candidates = !attacker.isBackline && frontlineAlive.length > 0 ? frontlineAlive : alive;

  let bestTarget = candidates[0];
  let bestScore = -1;

  for (const foe of candidates) {
    const dist = Math.abs(attacker.pos - foe.pos);
    const inMelee = dist <= MELEE_RANGE;
    const aliveModels = Math.max(1, Math.ceil((foe.hp / foe.baseHp) * foe.initModels));
    const effDps = squadDpsVs(
      attacker.unit,
      foe.unit,
      Math.min(dist, Math.max(MELEE_RANGE, attacker.effRange)),
      false,
      inMelee,
      false,
      attacker.wargearIdx,
      foe.wargearIdx,
      aliveModels,
      attacker.hasShred ? 1 : 0,
      attacker.techMods,
      foe.techMods
    );
    // Favorise les cibles à portée sur lesquelles l'arme est efficace (ex. antichar -> véhicule)
    const rangeFactor = dist <= Math.max(MELEE_RANGE, attacker.effRange) ? 1.35 : 1 / (1 + dist / 40);
    const score = (effDps + 1) * rangeFactor;
    if (score > bestScore) {
      bestScore = score;
      bestTarget = foe;
    }
  }

  return bestTarget;
}

/**
 * Simule un combat multi-unités entre deux compositions d'armée selon les règles DoW4.
 * Partage les mêmes formules de combat (`squadDpsVs` et `computeAbilityBurstDamage`) que le simulateur de duels.
 */
export function simulateArmyBattle(
  compA: ArmyComposition,
  compB: ArmyComposition,
  unitById: Record<string, Dow4Unit>,
  settings: SimSettings,
  options?: {
    recordTrace?: boolean;
    startDistance?: number;
  }
): ArmyBattleResult {
  const startDist = options?.startDistance ?? settings.startDistance;
  const halfDist = startDist / 2;

  const teamA = buildFormations(compA, unitById, settings, -1, halfDist);
  const teamB = buildFormations(compB, unitById, settings, 1, halfDist);

  const initialCostA = Math.max(1, teamA.reduce((s, f) => s + f.slotCost, 0));
  const initialCostB = Math.max(1, teamB.reduce((s, f) => s + f.slotCost, 0));
  const initialHpA = Math.max(1, teamA.reduce((s, f) => s + f.baseHp, 0));
  const initialHpB = Math.max(1, teamB.reduce((s, f) => s + f.baseHp, 0));

  const dt = 0.5;
  const maxT = 200;
  const MELEE_SATURATION_CAP = 12;
  const record = !!options?.recordTrace;
  const trace: ArmyBattleTracePoint[] = [];

  const computeSurvivingCost = (team: SimFormation[]) =>
    team.reduce((s, f) => s + (f.hp > 0 ? f.slotCost * (f.hp / f.baseHp) : 0), 0);

  let t = 0;
  for (; t <= maxT; t += dt) {
    const aliveA = teamA.filter((f) => f.hp > 0);
    const aliveB = teamB.filter((f) => f.hp > 0);

    if (record && (Math.round(t * 2) % 2 === 0 || aliveA.length === 0 || aliveB.length === 0)) {
      const hpSumA = aliveA.reduce((s, f) => s + f.hp, 0);
      const hpSumB = aliveB.reduce((s, f) => s + f.hp, 0);
      trace.push({
        t,
        survivingCostA: Math.round(computeSurvivingCost(teamA)),
        survivingCostB: Math.round(computeSurvivingCost(teamB)),
        hpPctA: Math.round((hpSumA / initialHpA) * 1000) / 10,
        hpPctB: Math.round((hpSumB / initialHpB) * 1000) / 10,
        aliveSquadsA: aliveA.reduce((s, f) => s + f.count, 0),
        aliveSquadsB: aliveB.reduce((s, f) => s + f.count, 0),
        slotHpPctA: teamA.map((f) => Math.round((Math.max(0, f.hp) / f.baseHp) * 1000) / 10),
        slotHpPctB: teamB.map((f) => Math.round((Math.max(0, f.hp) / f.baseHp) * 1000) / 10),
      });
    }

    if (aliveA.length === 0 || aliveB.length === 0) break;

    // Mise à jour des timers de capacités actives et debuffs entrants
    for (const f of [...aliveA, ...aliveB]) {
      if (f.debuffTimer > 0) {
        f.debuffTimer = Math.max(0, f.debuffTimer - dt);
        if (f.debuffTimer === 0) {
          f.debuffDpsMult = 1;
          f.debuffArmShred = 0;
        }
      }
      for (let k = 0; k < f.abilities.length; k++) {
        if (f.activeRem[k] > 0) f.activeRem[k] = Math.max(0, f.activeRem[k] - dt);
        if (f.cdRem[k] > 0) f.cdRem[k] = Math.max(0, f.cdRem[k] - dt);
      }
    }

    // Calcule les modificateurs actifs (propres + auras alliées à portée) d'une formation
    const getActiveBuffs = (f: SimFormation, allies: SimFormation[]) => {
      let dpsMult = 1;
      let rangedMult = 1;
      let meleeMult = 1;
      let penBonus = 0;
      let armBonus = 0;
      let rangedTakenMult = 1;

      for (let k = 0; k < f.abilities.length; k++) {
        if (f.activeRem[k] <= 0) continue;
        const ab = f.abilities[k];
        if (ab.dpsMult) dpsMult *= ab.dpsMult;
        if (ab.rangedDpsMult) rangedMult *= ab.rangedDpsMult;
        if (ab.meleeDpsMult) meleeMult *= ab.meleeDpsMult;
        if (ab.penBonus) penBonus += ab.penBonus;
        if (ab.armBonus) armBonus += ab.armBonus;
        if (ab.rangedTakenMult) rangedTakenMult *= ab.rangedTakenMult;
      }

      for (const ally of allies) {
        if (ally === f || Math.abs(ally.pos - f.pos) > 40) continue;
        for (let k = 0; k < ally.abilities.length; k++) {
          if (ally.activeRem[k] <= 0) continue;
          const ab = ally.abilities[k];
          if (!ab.auraAllies) continue;
          if (ab.rangedDpsMult) rangedMult *= ab.rangedDpsMult;
          if (ab.meleeDpsMult) meleeMult *= ab.meleeDpsMult;
          if (ab.penBonus) penBonus += ab.penBonus;
        }
      }

      return { dpsMult, rangedMult, meleeMult, penBonus, armBonus, rangedTakenMult };
    };

    const stepSide = (attackers: SimFormation[], defenders: SimFormation[]) => {
      const dmgQueue = new Map<SimFormation, number>();
      const pendingDebuffs: Array<{ target: SimFormation; dpsMult: number; armShred: number; duration: number }> = [];

      for (const atk of attackers) {
        const target = pickTarget(atk, defenders);
        if (!target) continue;

        const dist = Math.abs(atk.pos - target.pos);
        const inMelee = dist <= MELEE_RANGE;
        let moving = false;

        if (!inMelee) {
          const desiredDist = atk.isBackline ? Math.max(MELEE_RANGE + 4, atk.effRange * 0.88) : MELEE_RANGE;
          if (dist > desiredDist) {
            const speed = atk.isBackline ? atk.unit.speed : atk.unit.chargeSpeed;
            const step = Math.min(dist - MELEE_RANGE, speed * dt);
            const moveDir = target.pos >= atk.pos ? 1 : -1;
            atk.pos += moveDir * step;
            moving = step > 0.05;
          }
        }

        let newDist = Math.abs(atk.pos - target.pos);
        const aliveModelsAtk = Math.max(1, Math.ceil((atk.hp / atk.baseHp) * atk.initModels));
        const aliveModelsDef = Math.max(1, Math.ceil((target.hp / target.baseHp) * target.initModels));
        const scale = atk.effModels > 1 ? (aliveModelsAtk / atk.initModels) * atk.count : atk.count;

        // Activation des capacités prêtes sur ce slot
        const castBursts: ActiveAbilitySpec[] = [];
        for (let k = 0; k < atk.abilities.length; k++) {
          if (atk.cdRem[k] > 0) continue;
          const ab = atk.abilities[k];
          if (ab.healPct && atk.hp / atk.baseHp >= 0.65) continue;
          if (ab.kiteBackDist && newDist >= 24) continue;
          if (ab.leapToMelee && newDist <= MELEE_RANGE && !ab.burstDmg && !ab.meleeDpsMult) continue;
          if (newDist > ab.range) continue;

          atk.cdRem[k] = ab.cooldownSec;
          if (ab.durationSec > 0) atk.activeRem[k] = ab.durationSec;
          atk.abilityCasts += 1;

          if (ab.healPct) {
            atk.hp = Math.min(atk.baseHp, atk.hp + atk.baseHp * ab.healPct);
          }
          if (ab.leapToMelee && newDist > MELEE_RANGE) {
            const moveDir = target.pos >= atk.pos ? 1 : -1;
            atk.pos = target.pos - moveDir * MELEE_RANGE;
            newDist = MELEE_RANGE;
          } else if (ab.kiteBackDist) {
            const awayDir = target.pos >= atk.pos ? -1 : 1;
            atk.pos += awayDir * ab.kiteBackDist;
            newDist = Math.abs(atk.pos - target.pos);
          }
          if ((ab.enemyDpsMult || ab.armourShred) && ab.durationSec > 0) {
            pendingDebuffs.push({
              target,
              dpsMult: ab.enemyDpsMult ?? 1,
              armShred: ab.armourShred ?? 0,
              duration: ab.durationSec,
            });
          }
          if (ab.burstDmg) castBursts.push(ab);
        }

        const nowMelee = newDist <= MELEE_RANGE;
        const effectiveCount = nowMelee ? Math.min(scale, MELEE_SATURATION_CAP) : scale;

        // Explosion à usage unique pour Bomb Squig Horde
        if (atk.unit.name.includes('Bomb Squig') && nowMelee) {
          const burst = 1400 * atk.count;
          dmgQueue.set(target, (dmgQueue.get(target) ?? 0) + burst);
          atk.damageDealt += burst;
          atk.hp = 0;
          atk.eliminatedAt = t;
          continue;
        }

        const atkBuffs = getActiveBuffs(atk, attackers);
        const defBuffs = getActiveBuffs(target, defenders);
        const defInCover = target.canCover && !nowMelee && target.isBackline;
        const effTechAtk =
          atkBuffs.penBonus > 0 || atkBuffs.armBonus > 0
            ? {
                ...atk.techMods,
                penBonus: atk.techMods.penBonus + atkBuffs.penBonus,
                armBonus: atk.techMods.armBonus + atkBuffs.armBonus,
              }
            : atk.techMods;
        const effTechDef =
          defBuffs.armBonus > 0
            ? { ...target.techMods, armBonus: target.techMods.armBonus + defBuffs.armBonus }
            : target.techMods;
        const effShred = Math.max(atk.hasShred ? 1 : 0, target.debuffArmShred);

        const dps = squadDpsVs(
          atk.unit,
          target.unit,
          newDist,
          moving,
          nowMelee,
          defInCover,
          atk.wargearIdx,
          target.wargearIdx,
          aliveModelsDef,
          effShred,
          effTechAtk,
          effTechDef
        );
        const atkMult =
          atkBuffs.dpsMult *
          (nowMelee ? atkBuffs.meleeMult : atkBuffs.rangedMult * defBuffs.rangedTakenMult) *
          atk.debuffDpsMult;

        let dmg = dps * effectiveCount * atkMult * dt;

        for (const ab of castBursts) {
          dmg +=
            computeAbilityBurstDamage(
              ab,
              target.unit,
              target.wargearIdx,
              aliveModelsDef,
              defInCover,
              effShred,
              atk.techMods,
              target.techMods,
              atkBuffs.penBonus,
              defBuffs.armBonus,
              defBuffs.rangedTakenMult
            ) *
            scale *
            atk.debuffDpsMult;
        }

        if (dmg > 0) {
          dmgQueue.set(target, (dmgQueue.get(target) ?? 0) + dmg);
          atk.damageDealt += dmg;
        }
      }

      return { dmgQueue, pendingDebuffs };
    };

    const resA = stepSide(aliveA, aliveB);
    const resB = stepSide(aliveB, aliveA);

    for (const d of [...resA.pendingDebuffs, ...resB.pendingDebuffs]) {
      d.target.debuffDpsMult = Math.min(d.target.debuffDpsMult, d.dpsMult);
      d.target.debuffArmShred = Math.max(d.target.debuffArmShred, d.armShred);
      d.target.debuffTimer = Math.max(d.target.debuffTimer, d.duration);
    }

    for (const [target, dmg] of resA.dmgQueue) {
      target.hp -= dmg;
      if (target.hp <= 0 && target.eliminatedAt === null) {
        target.hp = 0;
        target.eliminatedAt = t;
      }
    }
    for (const [target, dmg] of resB.dmgQueue) {
      target.hp -= dmg;
      if (target.hp <= 0 && target.eliminatedAt === null) {
        target.hp = 0;
        target.eliminatedAt = t;
      }
    }

    // Passifs de régénération (Réanimation Nécron + Helix Gauntlet + régénération passive/tech)
    for (const f of [...aliveA, ...aliveB]) {
      if (f.hp <= 0 || f.hp >= f.baseHp) continue;
      if (settings.useFactionPassives && f.unit.regenModelSec) {
        f.regenTimer += dt;
        if (f.regenTimer >= f.unit.regenModelSec) {
          f.regenTimer -= f.unit.regenModelSec;
          const heal = Math.min(f.baseHp - f.hp, f.hpPerModel * Math.max(1, Math.min(4, f.count)));
          f.hp += heal;
        }
      }
      if (f.wgRegenModelSec) {
        f.wgRegenTimer += dt;
        if (f.wgRegenTimer >= f.wgRegenModelSec) {
          f.wgRegenTimer -= f.wgRegenModelSec;
          const heal = Math.min(f.baseHp - f.hp, f.hpPerModel * Math.max(1, Math.min(4, f.count)));
          f.hp += heal;
        }
      }
      if (f.regenHpSec > 0) {
        f.hp = Math.min(f.baseHp, f.hp + f.regenHpSec * f.count * dt);
      }
    }
  }

  const survivingCostA = computeSurvivingCost(teamA);
  const survivingCostB = computeSurvivingCost(teamB);
  const margin = survivingCostA / initialCostA - survivingCostB / initialCostB;

  const toReport = (f: SimFormation): ArmyBattleSlotReport => ({
    unitId: f.unit.id,
    wargearIdx: f.wargearIdx,
    initialCount: f.count,
    survivingHpPct: Math.round((Math.max(0, f.hp) / f.baseHp) * 1000) / 10,
    damageDealt: Math.round(f.damageDealt),
    abilityCasts: f.abilityCasts,
    eliminatedAt: f.eliminatedAt,
    veterancyLevel: f.veterancyLevel,
    appliedTechIds: f.techMods.appliedTechIds,
  });

  return {
    winner: margin > 0.01 ? 'A' : margin < -0.01 ? 'B' : 'draw',
    margin: Math.round(margin * 1000) / 1000,
    duration: Math.round(t * 10) / 10,
    initialCostA: Math.round(initialCostA),
    initialCostB: Math.round(initialCostB),
    survivingCostA: Math.round(survivingCostA),
    survivingCostB: Math.round(survivingCostB),
    slotsA: teamA.map(toReport),
    slotsB: teamB.map(toReport),
    trace,
  };
}

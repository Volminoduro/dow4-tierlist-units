import {
  type ActiveAbilitySpec,
  getUnitActiveAbilities,
  getWargearRegenModelSec,
  hasSimulatedWargearAbility,
} from '../data/dow4Abilities';
import { ARMOUR_TYPES, TIER_ORDER, USAGE_KEYS } from '../data/dow4Metadata';
import { EMPTY_TECH_MODS, getUnitTechMods } from '../data/dow4Techs';
import type {
  ArmourType,
  DetailedDuelResult,
  Dow4Unit,
  DuelOpponentResult,
  DuelScalingMethod,
  DuelTracePoint,
  ResolvedTechMods,
  SimSettings,
  TierGrade,
  UnitDuelSummary,
  UnitVariant,
  UsageKey,
} from '../types/dow4';

export const DEFAULT_SETTINGS: SimSettings = {
  wargearMode: 'best',
  veterancyLevel: 0,
  useFactionTechs: false,
  disabledTechIds: [],
  powerWeight: 15,
  dominionWeight: 20,
  upkeepMinutes: 0,
  includeReinforce: false,
  popCap: 200,
  useCover: true,
  useFactionPassives: true,
  useActiveAbilities: true,
  startDistance: 80,
  scope: 'all',
};

export const MELEE_RANGE = 6;
/** Écart relatif maximal de coût cumulé (10 %) pour qu'une comparaison par coût reste légitime. */
export const MAX_LEGIT_COST_GAP = 0.1;
/** Population équivalente attribuée aux Commandants (pop 0) pour les bornes et le PPCM pop inter-économies. */
export const COMMANDER_EQUIV_POP = 10;

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function isCommander(u: Dow4Unit): boolean {
  return u.kind === 'commander' || u.pop === 0;
}

/** Vrai pour les unités reliques / uniques limitées à 1 exemplaire en mode Escarmouche (ex. C'tan Shard). */
export function isUniqueLimitedUnit(u: Dow4Unit): boolean {
  return isCommander(u) || /\(unit limit applies\)/i.test(u.tierBuilding);
}

/** Vrai si le duel oppose une faction Dominion (Nécrons) à une faction Réquisition/Énergie. */
export function isCrossEconomyDuel(a: Dow4Unit, b: Dow4Unit): boolean {
  return (a.faction === 'necrons') !== (b.faction === 'necrons');
}

/** Indique si une option de wargear modifie des stats de combat ou débloque une capacité simulée. */
export function hasSimulatableWargearStats(wg: Dow4Unit['wargear'][number]): boolean {
  return Boolean(
    wg.rangedByArmour || wg.meleeByArmour || wg.hpBonus > 0 || wg.armBonus > 0 || hasSimulatedWargearAbility(wg.name)
  );
}

/** Retourne les index d'équipements simulables d'une unité (hors capacités actives sans profil de dégâts). */
export function getSimulatableWargearIndices(u: Dow4Unit): number[] {
  const out: number[] = [];
  for (let i = 0; i < u.wargear.length; i++) {
    if (hasSimulatableWargearStats(u.wargear[i])) out.push(i);
  }
  return out;
}

export function makeVariantId(unitId: string, wargearIdx: number): string {
  return wargearIdx < 0 ? unitId : `${unitId}::wg${wargearIdx}`;
}

export function parseVariantId(variantId: string): { unitId: string; wargearIdx: number } {
  const idx = variantId.indexOf('::wg');
  if (idx < 0) return { unitId: variantId, wargearIdx: -1 };
  const wg = Number(variantId.slice(idx + 4));
  return { unitId: variantId.slice(0, idx), wargearIdx: Number.isFinite(wg) ? wg : -1 };
}

function dropsRangedWeapon(wg: Dow4Unit['wargear'][number]): boolean {
  return !wg.rangedByArmour && !!wg.meleeByArmour && /(shield|killsaw)/i.test(wg.name);
}

function isSquadSizeWargear(wg: Dow4Unit['wargear'][number]): boolean {
  return /mobbin' up|undying legions|force augmentation|boss nob/i.test(wg.name);
}

export function computeAddedModels(u: Dow4Unit, wg: Dow4Unit['wargear'][number] | null): number {
  if (!wg) return 0;
  if (wg.modelsBonus !== undefined) return wg.modelsBonus;
  if (!isSquadSizeWargear(wg) || u.models <= 1 || wg.hpBonus <= 0) return 0;
  const baseHpPerModel = Math.max(1, u.hp / u.models);
  return Math.max(1, Math.round(wg.hpBonus / baseHpPerModel));
}

export interface VeterancyMods {
  level: number;
  hpMult: number;
  dpsMult: number;
}

/**
 * Calcule les bonus de vétérance / XP (niveaux 0 à 10) selon Dawn of War IV :
 * - Universel : +10 % PV max par niveau (jusqu'à +100 % au niv. 10)
 * - Space Marines : +5 % dégâts supplémentaires par niveau (jusqu'à +50 % au niv. 10)
 */
export function getVeterancyMods(u: Dow4Unit, level: number): VeterancyMods {
  const lvl = Math.max(0, Math.min(10, Math.round(level || 0)));
  return {
    level: lvl,
    hpMult: 1 + lvl * 0.1,
    dpsMult: u.faction === 'space-marines' ? 1 + lvl * 0.05 : 1,
  };
}

export interface EffectiveUnitProfile {
  models: number;
  hp: number;
  armour: number;
  invSave: number;
  range: number;
  rangedDps: number;
  meleeDps: number;
  req: number;
  pow: number;
  dom: number;
  regenHpSec: number;
  techMods: ResolvedTechMods;
}

const ADMECH_UNIT_NETWORK_LEVEL: Record<string, number> = {
  'corpuscarii-electro-priests': 4,
  'ironstrider-ballistarius': 5,
  'kastelan-robot-maniple': 5,
  'onager-dunecrawler': 5,
  'skorpius-disintegrator': 7,
  'knight-castellan': 9,
};

const ADMECH_ARMOURY_UNITS = new Set(['onager-dunecrawler', 'skorpius-disintegrator']);

/**
 * Retourne le niveau de Réseau Noosphère minimum requis et le multiplicateur de coût associé
 * pour une unité Adeptus Mechanicus et son équipement actif :
 * - Forgeshrine / Altar / Cult / Drop Keep : -5 % par niveau de réseau (-20 % à IV, -25 % à V, -30 % à VI, -45 % à IX)
 * - War Cohort Armoury (Onager / Skorpius) : -5 % par niveau à partir du niveau 4 (-5 % à V, -15 % à VII)
 */
export function getAdMechNoosphereCostInfo(
  u: Dow4Unit,
  s: Pick<SimSettings, 'useFactionPassives'>,
  wargearIdx = -1
): { networkLevel: number; costMult: number } {
  if (!s.useFactionPassives || u.faction !== 'adeptus-mechanicus') {
    return { networkLevel: 0, costMult: 1 };
  }

  let level = ADMECH_UNIT_NETWORK_LEVEL[u.slug] ?? 0;
  const wg = wargearIdx >= 0 && wargearIdx < u.wargear.length ? u.wargear[wargearIdx] : null;
  if (wg) {
    const wgName = wg.name.toLowerCase();
    if (wgName.includes('force augmentation ii')) {
      level = Math.max(level, 6);
    } else if (wgName.includes('force augmentation i')) {
      level = Math.max(level, u.slug === 'kastelan-robot-maniple' ? 6 : 4);
    }
    if (wgName.includes('plasma caliver') || wgName.includes('transuranic arquebus')) {
      level = Math.max(level, 4);
    }
  }

  if (level <= 0) return { networkLevel: 0, costMult: 1 };

  const effectiveSteps = ADMECH_ARMOURY_UNITS.has(u.slug) ? Math.max(0, level - 4) : level;
  const discount = Math.min(0.7, effectiveSteps * 0.05);
  return { networkLevel: level, costMult: Math.max(0.3, 1 - discount) };
}

export function getEffectiveUnitProfile(
  u: Dow4Unit,
  s: SimSettings,
  wargearIdx = -1,
  vetOverride?: number
): EffectiveUnitProfile {
  const wg = wargearIdx >= 0 && wargearIdx < u.wargear.length ? u.wargear[wargearIdx] : null;
  const tech = getUnitTechMods(u, s);
  const effectiveVetLevel = Math.max(vetOverride ?? s.veterancyLevel, tech.minVetLevel, wg?.minVetLevel ?? 0);
  const vet = getVeterancyMods(u, effectiveVetLevel);
  const combinedMods: ResolvedTechMods =
    vet.dpsMult === 1
      ? tech
      : {
          ...tech,
          rangedDpsMult: tech.rangedDpsMult * vet.dpsMult,
          meleeDpsMult: tech.meleeDpsMult * vet.dpsMult,
        };

  const models = u.models + computeAddedModels(u, wg);
  const hp = Math.round((u.hp + (wg ? wg.hpBonus : 0) + tech.hpBonus) * tech.hpMult * vet.hpMult);
  const armour = Math.max(0, Math.min(10, u.armour + (wg ? wg.armBonus : 0) + tech.armBonus));
  const invSave = Math.max(0, Math.min(0.9, u.invSave + tech.invSaveBonus));

  let rangedDps = u.rangedDps;
  let meleeDps = u.meleeDps;
  let range = u.range;

  if (wg) {
    if (wg.rangedByArmour) {
      rangedDps = wg.rangedByArmour[0] ?? u.rangedDps;
      if (wg.range !== undefined) range = wg.range;
      else if (range <= MELEE_RANGE) range = 35;
    } else if (dropsRangedWeapon(wg)) {
      rangedDps = 0;
      range = MELEE_RANGE;
    }
    if (wg.meleeByArmour) {
      meleeDps = wg.meleeByArmour[0] ?? u.meleeDps;
    }
  }

  rangedDps *= combinedMods.rangedDpsMult;
  meleeDps *= combinedMods.meleeDpsMult;

  const noosphere = getAdMechNoosphereCostInfo(u, s, wargearIdx);
  const unitCostMult = tech.costMult * noosphere.costMult;
  const baseReq = Math.round(u.req * unitCostMult);
  const basePow = Math.round(u.pow * unitCostMult);
  const baseDom = Math.round(u.dom * unitCostMult);

  return {
    models,
    hp,
    armour,
    invSave,
    range,
    rangedDps,
    meleeDps,
    req: baseReq + (wg ? wg.req : 0),
    pow: basePow + (wg ? wg.pow : 0),
    dom: baseDom + (wg ? wg.dom : 0),
    regenHpSec: u.regenHpSec + tech.regenHpSecBonus,
    techMods: combinedMods,
  };
}

export function buildUnitVariant(u: Dow4Unit, s: SimSettings, wargearIdx = -1): UnitVariant {
  const wg = wargearIdx >= 0 && wargearIdx < u.wargear.length ? u.wargear[wargearIdx] : null;
  const eff = getEffectiveUnitProfile(u, s, wg ? wargearIdx : -1);
  return {
    variantId: makeVariantId(u.id, wg ? wargearIdx : -1),
    unit: u,
    wargearIdx: wg ? wargearIdx : -1,
    wargearName: wg ? wg.name : null,
    effectiveModels: eff.models,
    effectiveHp: eff.hp,
    effectiveArmour: eff.armour,
    effectiveRangedDps: eff.rangedDps,
    effectiveMeleeDps: eff.meleeDps,
    effectiveReq: eff.req,
    effectivePow: eff.pow,
    effectiveDom: eff.dom,
  };
}

export function computeBaseCost(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  const wg = wargearIdx >= 0 && wargearIdx < u.wargear.length ? u.wargear[wargearIdx] : null;
  const tech = getUnitTechMods(u, s);
  const noosphere = getAdMechNoosphereCostInfo(u, s, wargearIdx);
  const unitCostMult = tech.costMult * noosphere.costMult;
  const req = Math.round(u.req * unitCostMult) + (wg ? wg.req : 0);
  const pow = Math.round(u.pow * unitCostMult) + (wg ? wg.pow : 0);
  const dom = Math.round(u.dom * unitCostMult) + (wg ? wg.dom : 0);
  return req + pow * s.powerWeight + dom * s.dominionWeight;
}

export function computeReinforceModelCost(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  if (u.reinforceCost <= 0) return 0;
  const noosphere = getAdMechNoosphereCostInfo(u, s, wargearIdx);
  if (u.reinforceRes === 'Dominion') return u.reinforceCost * s.dominionWeight;
  if (u.reinforceRes === 'Power') return u.reinforceCost * noosphere.costMult * s.powerWeight;
  return u.reinforceCost * noosphere.costMult;
}

export function computeEffectiveCost(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  let cost = computeBaseCost(u, s, wargearIdx);
  if (s.upkeepMinutes > 0 && u.upkeep > 0) {
    const tech = getUnitTechMods(u, s);
    const upkeepPerMin = (u.faction === 'necrons' ? u.upkeep * s.dominionWeight : u.upkeep) * tech.upkeepMult;
    cost += upkeepPerMin * s.upkeepMinutes;
  }
  return Math.max(1, Math.round(cost));
}

export function computeEffectiveHp(u: Dow4Unit, s: SimSettings, wargearIdx = -1): number {
  const eff = getEffectiveUnitProfile(u, s, wargearIdx);
  const aocBonus = s.useFactionPassives && u.aoc > 0 ? u.aoc * 0.65 * eff.techMods.aocMult : 0;
  const regenBonus = s.useFactionPassives && u.regenModelSec && eff.models > 1 ? (eff.hp / eff.models) * 1.5 : 0;
  const invFactor = 1 / Math.max(0.15, Math.min(1 - eff.invSave, 1 - eff.armour * 0.055));
  const meleeMult = u.meleeSpecialist ? 1.15 : 1;
  return Math.round((eff.hp + aocBonus + regenBonus) * invFactor * meleeMult);
}

function computeBaseRangedSplashMult(atk: Dow4Unit, aliveEnemyModels: number): number {
  if (aliveEnemyModels <= 1) return 1;
  let totalDps = 0;
  let weightedSplash = 0;
  for (const w of atk.weapons) {
    if (w.dps <= 0 || w.isAbility || w.kind === 'melee' || w.range <= MELEE_RANGE) continue;
    let splashMult = 1;
    if (w.perModelHit) {
      const cov = Math.min(0.65, Math.max(0.2, w.splashRadius / 40));
      splashMult = Math.min(7, 1 + (aliveEnemyModels - 1) * cov);
    } else if (w.hasBlast) {
      const blastCov = Math.min(1, Math.max(0.25, w.splashRadius / 10));
      splashMult = 1 + Math.min(1.6, (aliveEnemyModels - 1) * 0.18 * blastCov);
    }
    totalDps += w.dps;
    weightedSplash += w.dps * splashMult;
  }
  return totalDps > 0 ? weightedSplash / totalDps : 1;
}

type WgSplashKind = 'none' | 'squad' | 'flamer' | 'blast';

interface CompiledWeapon {
  weapon: Dow4Unit['weapons'][number];
  isMeleeWep: boolean;
  isAreaWeapon: boolean;
  effMaxRange: number;
  /** -1 si arme standard, ou index >= 0 dans le groupe de modes alternatifs (ex. Heat Ray) */
  altGroupIdx: number;
}

interface UnitCombatMeta {
  hasMeleeWeapon: boolean;
  hasShred: boolean;
  isBombSquig: boolean;
  activeWeapons: CompiledWeapon[];
  altGroupCount: number;
  wgSplashKinds: WgSplashKind[];
}

const unitCombatMetaCache = new WeakMap<Dow4Unit, UnitCombatMeta>();

function getUnitCombatMeta(u: Dow4Unit): UnitCombatMeta {
  let meta = unitCombatMetaCache.get(u);
  if (meta) return meta;

  let hasMeleeWeapon = false;
  let hasShred = false;
  const rangedSigByName = new Map<string, string>();
  const altModeNames = new Set<string>();

  for (const w of u.weapons) {
    if ((w.armourShred || 0) > 0) hasShred = true;
    if (w.dps <= 0 || w.isAbility) continue;
    const isMelee = w.kind === 'melee' || w.range <= MELEE_RANGE;
    if (isMelee) {
      hasMeleeWeapon = true;
    } else {
      const sig = `${w.range}:${w.pen}`;
      const prev = rangedSigByName.get(w.name);
      if (prev && prev !== sig) altModeNames.add(w.name);
      else rangedSigByName.set(w.name, sig);
    }
  }

  const altGroupIndexByName = new Map<string, number>();
  let altGroupCount = 0;
  for (const name of altModeNames) {
    altGroupIndexByName.set(name, altGroupCount++);
  }

  const activeWeapons: CompiledWeapon[] = [];
  for (const w of u.weapons) {
    if (w.dps <= 0 || w.isAbility) continue;
    const isMeleeWep = w.kind === 'melee' || w.range <= MELEE_RANGE;
    activeWeapons.push({
      weapon: w,
      isMeleeWep,
      isAreaWeapon: Boolean(w.perModelHit || w.hasBlast),
      effMaxRange: Math.max(MELEE_RANGE, w.range),
      altGroupIdx: !isMeleeWep && altGroupIndexByName.has(w.name) ? altGroupIndexByName.get(w.name)! : -1,
    });
  }

  const wgSplashKinds: WgSplashKind[] = u.wargear.map((wg) => {
    if (/(flamer|burna|skorcha)/i.test(wg.name)) return 'flamer';
    if (/(killkannon|belleros|plasma culverin|thump gun|rokkit|missile|grenade|stikkbomb)/i.test(wg.name)) {
      return 'blast';
    }
    if (isSquadSizeWargear(wg)) return 'squad';
    return 'none';
  });

  meta = {
    hasMeleeWeapon,
    hasShred,
    isBombSquig: u.name.includes('Bomb Squig'),
    activeWeapons,
    altGroupCount,
    wgSplashKinds,
  };
  unitCombatMetaCache.set(u, meta);
  return meta;
}

/**
 * Calcule le DPS soutenu d'une escouade complète contre une cible à une distance et un état donnés.
 * Règles Dawn of War IV :
 * - Armure : max(0.10, 1 - max(0, armure - PA) * 0.08)
 * - Sauvegarde invulnérable : max(0.10, meleeMod * min(armourMult, 1 - invSave))
 * - Spécialiste mêlée : ×0.7 dégâts subis au corps à corps
 * - En mêlée : les unités disposant d'armes de mêlée combattent au corps à corps ;
 *   les véhicules/marcheurs purement tir (sans arme de mêlée) continuent de tirer.
 * - Tir en mouvement, couvert d'infanterie, armes de zone/blast
 * - Équipement (wargear) et technologies d'amélioration de faction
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
  defArmourDebuff = 0,
  atkTech: ResolvedTechMods = EMPTY_TECH_MODS,
  defTech: ResolvedTechMods = EMPTY_TECH_MODS,
  atkInCover = false
): number {
  const defWg = defWargearIdx >= 0 && defWargearIdx < def.wargear.length ? def.wargear[defWargearIdx] : null;
  const defArmour = Math.max(
    0,
    Math.min(10, def.armour + (defWg ? defWg.armBonus : 0) + defTech.armBonus - defArmourDebuff)
  );
  const defInvSave = Math.max(0, Math.min(0.9, def.invSave + defTech.invSaveBonus));
  const atkWg = atkWargearIdx >= 0 && atkWargearIdx < atk.wargear.length ? atk.wargear[atkWargearIdx] : null;
  const atkCoverBonus = atkInCover && !inMelee ? atkTech.coverDpsMult : 1;
  const gridArmourIdx = Math.max(0, defArmour - atkTech.penBonus);
  const atkMeta = getUnitCombatMeta(atk);

  let total = 0;

  // Si un équipement remplace les grilles de DPS, utiliser directement ces valeurs
  // avec exactement la même règle mêlée/tir et zone/blast que le profil de base.
  if (atkWg && (atkWg.rangedByArmour || atkWg.meleeByArmour)) {
    const rGrid = atkWg.rangedByArmour || (dropsRangedWeapon(atkWg) ? null : atk.rangedByArmour);
    const mGrid = atkWg.meleeByArmour || atk.meleeByArmour;
    const hasMeleeGrid = Boolean(mGrid && mGrid.some((v) => v > 0));
    const effRange =
      atkWg.range !== undefined
        ? Math.max(MELEE_RANGE, atkWg.range)
        : atkWg.rangedByArmour && atk.range <= MELEE_RANGE
          ? 35
          : Math.max(MELEE_RANGE, atk.range);

    if (rGrid && dist <= effRange && (!inMelee || !hasMeleeGrid)) {
      let base = (rGrid[gridArmourIdx] ?? 0) * atkTech.rangedDpsMult * atkCoverBonus;
      if (atkMoving && !inMelee) base *= 0.7;
      if (defInvSave > 0) {
        const approxSaveFactor = Math.min(
          1,
          (1 - defInvSave) / Math.max(0.1, 1 - Math.max(0, gridArmourIdx - 3) * 0.08)
        );
        base *= Math.min(1, approxSaveFactor);
      }
      if (defInCover && !inMelee) base *= 0.65;
      let isSplashWg = false;
      if (aliveEnemyModels > 1) {
        const sk = atkMeta.wgSplashKinds[atkWargearIdx];
        if (sk === 'squad') {
          const sm = computeBaseRangedSplashMult(atk, aliveEnemyModels);
          base *= sm;
          if (sm > 1.05) isSplashWg = true;
        } else if (sk === 'flamer') {
          base *= Math.min(5, 1 + (aliveEnemyModels - 1) * 0.45);
          isSplashWg = true;
        } else if (sk === 'blast') {
          base *= 1 + Math.min(1.4, (aliveEnemyModels - 1) * 0.16);
          isSplashWg = true;
        }
      }
      if (isSplashWg) base *= defTech.splashTakenMult;
      total += base;
    }
    if (inMelee && hasMeleeGrid && mGrid) {
      let base = (mGrid[gridArmourIdx] ?? 0) * atkTech.meleeDpsMult * defTech.meleeTakenMult;
      if (def.meleeSpecialist) base *= 0.7;
      if (defInvSave > 0) {
        const approxSaveFactor = Math.min(
          1,
          (1 - defInvSave) / Math.max(0.1, 1 - Math.max(0, gridArmourIdx - 4) * 0.08)
        );
        base *= Math.min(1, approxSaveFactor);
      }
      total += base;
    }
    return total;
  }

  const { hasMeleeWeapon, activeWeapons, altGroupCount } = atkMeta;
  let altBest0 = 0;
  let altBestArr: number[] | null = altGroupCount > 1 ? new Array(altGroupCount).fill(0) : null;

  for (let wi = 0; wi < activeWeapons.length; wi++) {
    const cw = activeWeapons[wi];
    const isMeleeWep = cw.isMeleeWep;
    if (isMeleeWep && !inMelee) continue;
    if (!isMeleeWep && inMelee && hasMeleeWeapon) continue;
    if (!isMeleeWep && dist > cw.effMaxRange) continue;

    const w = cw.weapon;
    const effPen = Math.max(0, w.pen + atkTech.penBonus);
    const armourMult = Math.max(0, 1 - Math.max(0, defArmour - effPen) * 0.08);
    const meleeMod = isMeleeWep ? (def.meleeSpecialist ? 0.7 : 1) * defTech.meleeTakenMult : 1;
    const sustainedFactor = Math.max(0.1, meleeMod * Math.min(armourMult, 1 - defInvSave));
    const targetEff = w.mults[def.armourType] ?? 1;
    const hitChance = w.hitChance ? w.hitChance[def.size] : 1;
    const movMult = atkMoving && !inMelee ? w.movingMult : 1;
    const coverMult = !isMeleeWep && defInCover && !inMelee ? (w.hasBlast ? 0.5 : 0.65) : 1;
    const techMult = (isMeleeWep ? atkTech.meleeDpsMult : atkTech.rangedDpsMult) * atkCoverBonus;

    // Mise à l'échelle zone / explosion contre escouades multi-figurines
    let splashMult = 1;
    if (aliveEnemyModels > 1) {
      if (w.perModelHit) {
        const cov = Math.min(0.65, Math.max(0.2, w.splashRadius / 40));
        splashMult = Math.min(7, 1 + (aliveEnemyModels - 1) * cov);
      } else if (w.hasBlast) {
        const blastCov = Math.min(1, Math.max(0.25, w.splashRadius / 10));
        splashMult = 1 + Math.min(1.6, (aliveEnemyModels - 1) * 0.18 * blastCov);
      }
    }
    const areaResistMult = cw.isAreaWeapon ? defTech.splashTakenMult : 1;

    const wepDps =
      w.dps *
      techMult *
      sustainedFactor *
      targetEff *
      hitChance *
      movMult *
      coverMult *
      splashMult *
      areaResistMult;
    if (cw.altGroupIdx >= 0) {
      if (altBestArr) {
        if (wepDps > altBestArr[cw.altGroupIdx]) altBestArr[cw.altGroupIdx] = wepDps;
      } else if (wepDps > altBest0) {
        altBest0 = wepDps;
      }
    } else {
      total += wepDps;
    }
  }

  if (altGroupCount === 1) {
    total += altBest0;
  } else if (altBestArr) {
    for (let g = 0; g < altGroupCount; g++) total += altBestArr[g];
  }

  // Fallback si aucune arme standard n'est parsée (ex. Bomb Squig Horde)
  if (total === 0 && atk.weapons.length === 0 && inMelee && atkMeta.isBombSquig) {
    return 95 * defTech.meleeTakenMult * defTech.splashTakenMult;
  }

  return total;
}

/**
 * Calcule les dégâts effectifs d'une salve de capacité active (grenades, missiles, pouvoir psychique…)
 * selon les formules DoW4 (armure, PA, invulnérable, multiplicateurs de cible, blast/zone et couvert).
 */
export function computeAbilityBurstDamage(
  ab: ActiveAbilitySpec,
  def: Dow4Unit,
  defWargearIdx: number,
  aliveEnemyModels: number,
  defInCover: boolean,
  defArmourDebuff = 0,
  atkTech: ResolvedTechMods = EMPTY_TECH_MODS,
  defTech: ResolvedTechMods = EMPTY_TECH_MODS,
  atkPenBonus = 0,
  defArmBonus = 0,
  defRangedTakenMult = 1
): number {
  const baseDmg = ab.burstDmg ?? 0;
  if (baseDmg <= 0) return 0;

  const defWg = defWargearIdx >= 0 && defWargearIdx < def.wargear.length ? def.wargear[defWargearIdx] : null;
  const defArmour = Math.max(
    0,
    Math.min(10, def.armour + (defWg ? defWg.armBonus : 0) + defTech.armBonus + defArmBonus - defArmourDebuff)
  );
  const defInvSave = Math.max(0, Math.min(0.9, def.invSave + defTech.invSaveBonus));
  const effPen = Math.max(0, (ab.pen ?? 0) + atkTech.penBonus + atkPenBonus);
  const armourMult = Math.max(0, 1 - Math.max(0, defArmour - effPen) * 0.08);
  const sustainedFactor = Math.max(0.1, Math.min(armourMult, 1 - defInvSave));
  const targetEff = ab.mults?.[def.armourType] ?? 1;
  const hitChance = ab.hitChance ? ab.hitChance[def.size] : 1;
  const coverMult = defInCover && !ab.negatesCover ? (ab.hasBlast ? 0.5 : 0.65) : 1;

  let splashMult = 1;
  if (aliveEnemyModels > 1) {
    const rad = ab.splashRadius ?? 0;
    if (ab.perModelHit) {
      const cov = Math.min(0.65, Math.max(0.2, rad / 40));
      splashMult = Math.min(7, 1 + (aliveEnemyModels - 1) * cov);
    } else if (ab.hasBlast) {
      const blastCov = Math.min(1, Math.max(0.25, rad / 10));
      splashMult = 1 + Math.min(1.6, (aliveEnemyModels - 1) * 0.18 * blastCov);
    }
  }
  const areaResistMult = ab.hasBlast || ab.perModelHit ? defTech.splashTakenMult : 1;
  const rangedBlock = ab.range > MELEE_RANGE && !ab.leapToMelee ? defRangedTakenMult : 1;

  return baseDmg * sustainedFactor * targetEff * hitChance * coverMult * splashMult * areaResistMult * rangedBlock;
}

export interface DuelPlan {
  countA: number;
  countB: number;
  hpFactorA: number;
  hpFactorB: number;
  budget: number;
  method: DuelScalingMethod;
  costA: number;
  costB: number;
  initialCostA: number;
  initialCostB: number;
  costGapPct: number;
  usedPopFallback?: boolean;
}

function findLegitimateCostRatio(
  cA: number,
  cB: number,
  maxA: number,
  maxB: number,
  maxGap: number
): { nA: number; nB: number; gap: number; exact: boolean } | null {
  // 1. PPCM exact (écart 0 %) s'il tient dans la limite de population
  const g = gcd(cA, cB);
  const lcmA = Math.round(cB / g);
  const lcmB = Math.round(cA / g);
  if (lcmA >= 1 && lcmB >= 1 && lcmA <= maxA && lcmB <= maxB) {
    return { nA: lcmA, nB: lcmB, gap: 0, exact: true };
  }

  // 2. Meilleur couple entier symétrique (nA, nB) dans les bornes de pop avec écart <= maxGap
  let best: { nA: number; nB: number; gap: number; exact: boolean } | null = null;
  const consider = (nA: number, nB: number) => {
    if (nA < 1 || nA > maxA || nB < 1 || nB > maxB) return;
    const totA = nA * cA;
    const totB = nB * cB;
    const gap = Math.abs(totA - totB) / Math.max(1, totA, totB);
    if (gap > maxGap + 1e-9) return;
    if (!best) {
      best = { nA, nB, gap, exact: gap === 0 };
      return;
    }
    if (gap < best.gap - 1e-9) {
      best = { nA, nB, gap, exact: gap === 0 };
      return;
    }
    if (Math.abs(gap - best.gap) <= 1e-9) {
      const sum = nA + nB;
      const bestSum = best.nA + best.nB;
      if (sum < bestSum || (sum === bestSum && Math.abs(nA - nB) < Math.abs(best.nA - best.nB))) {
        best = { nA, nB, gap, exact: gap === 0 };
      }
    }
  };

  for (let nA = 1; nA <= maxA; nA++) {
    const idealB = (nA * cA) / cB;
    consider(nA, Math.max(1, Math.min(maxB, Math.floor(idealB))));
    consider(nA, Math.max(1, Math.min(maxB, Math.ceil(idealB))));
  }
  for (let nB = 1; nB <= maxB; nB++) {
    const idealA = (nB * cB) / cA;
    consider(Math.max(1, Math.min(maxA, Math.floor(idealA))), nB);
    consider(Math.max(1, Math.min(maxA, Math.ceil(idealA))), nB);
  }

  return best;
}

/**
 * Calcule le plan de duel selon la cascade heuristique unifiée (identique sans techno ou techs max) :
 * 1. Coût comparable (économies compatibles : non-Nécrons entre eux ou Nécrons entre eux) :
 *    PPCM exact des coûts si dans la limite de pop, sinon meilleur ratio entier d'écart <= 10 %.
 * 2. Repli 1 — Population (PPCM via PGCD) :
 *    pour les duels Nécron vs non-Nécron ou lorsqu'aucun alignement légitime par coût ne tient dans le plafond.
 * 3. Repli 2 — Plafond de population (200 / 180 pop) :
 *    si aucun commun multiple de population ne tient dans la limite du mode.
 */
export function planDuel(a: Dow4Unit, b: Dow4Unit, s: SimSettings, costA: number, costB: number): DuelPlan {
  const cA = Math.max(1, Math.round(costA));
  const cB = Math.max(1, Math.round(costB));
  const effPopA = a.pop > 0 ? a.pop : COMMANDER_EQUIV_POP;
  const effPopB = b.pop > 0 ? b.pop : COMMANDER_EQUIV_POP;
  const maxA = Math.max(1, Math.floor(s.popCap / effPopA));
  const maxB = Math.max(1, Math.floor(s.popCap / effPopB));

  // Priorité 1 : coût comparable (économies compatibles)
  if (!isCrossEconomyDuel(a, b)) {
    const match = findLegitimateCostRatio(cA, cB, maxA, maxB, MAX_LEGIT_COST_GAP);
    if (match) {
      const initA = match.nA * cA;
      const initB = match.nB * cB;
      return {
        countA: match.nA,
        countB: match.nB,
        hpFactorA: 1,
        hpFactorB: 1,
        budget: Math.round((initA + initB) / 2),
        method: match.exact ? 'cost-lcm' : 'cost-approx',
        costA: cA,
        costB: cB,
        initialCostA: initA,
        initialCostB: initB,
        costGapPct: Math.round(match.gap * 1000) / 10,
        usedPopFallback: false,
      };
    }
  }

  // Repli 1 : PPCM de population via PGCD
  const gPop = gcd(effPopA, effPopB);
  const popLcmA = Math.round(effPopB / gPop);
  const popLcmB = Math.round(effPopA / gPop);
  if (popLcmA >= 1 && popLcmB >= 1 && popLcmA <= maxA && popLcmB <= maxB) {
    return {
      countA: popLcmA,
      countB: popLcmB,
      hpFactorA: 1,
      hpFactorB: 1,
      budget: 0,
      method: 'pop-lcm',
      costA: cA,
      costB: cB,
      initialCostA: popLcmA * cA,
      initialCostB: popLcmB * cB,
      costGapPct: 0,
      usedPopFallback: true,
    };
  }

  // Repli 2 : plafond de population (200 / 180 pop)
  return {
    countA: maxA,
    countB: maxB,
    hpFactorA: 1,
    hpFactorB: 1,
    budget: 0,
    method: 'pop-cap',
    costA: cA,
    costB: cB,
    initialCostA: maxA * cA,
    initialCostB: maxB * cB,
    costGapPct: 0,
    usedPopFallback: true,
  };
}

export function chooseDefaultStrategy(
  u: Dow4Unit,
  foe: Dow4Unit,
  effU?: Pick<EffectiveUnitProfile, 'rangedDps' | 'meleeDps' | 'range'>,
  effFoe?: Pick<EffectiveUnitProfile, 'range'>
): 'hold' | 'charge' | 'kite' {
  const rDps = effU ? effU.rangedDps : u.rangedDps;
  const mDps = effU ? effU.meleeDps : u.meleeDps;
  const uRange = effU ? effU.range : u.range;
  const foeRange = effFoe ? effFoe.range : foe.range;
  const rangedRatio = rDps / Math.max(1, rDps + mDps);
  if (rangedRatio >= 0.62 && uRange > Math.max(15, foeRange)) {
    return u.speed >= foe.speed ? 'kite' : 'hold';
  }
  if (rangedRatio >= 0.68 && uRange >= 35) return 'hold';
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
    vetLevelA?: number;
    vetLevelB?: number;
    coverA?: boolean;
    coverB?: boolean;
    effA?: EffectiveUnitProfile;
    effB?: EffectiveUnitProfile;
  }
): DetailedDuelResult {
  const wgIdxA = options?.wargearA ?? -1;
  const wgIdxB = options?.wargearB ?? -1;
  const wgA = wgIdxA >= 0 && wgIdxA < a.wargear.length ? a.wargear[wgIdxA] : null;
  const wgB = wgIdxB >= 0 && wgIdxB < b.wargear.length ? b.wargear[wgIdxB] : null;
  const wgVetFloor = Math.max(wgA?.minVetLevel ?? 0, wgB?.minVetLevel ?? 0);
  const vetFloorOverride = wgVetFloor > s.veterancyLevel ? wgVetFloor : undefined;
  const effA =
    options?.effA && !(vetFloorOverride !== undefined && (wgA?.minVetLevel ?? 0) < vetFloorOverride && options?.vetLevelA === undefined)
      ? options.effA
      : getEffectiveUnitProfile(a, s, wgIdxA, options?.vetLevelA ?? vetFloorOverride);
  const effB =
    options?.effB && !(vetFloorOverride !== undefined && options?.vetLevelB === undefined)
      ? options.effB
      : getEffectiveUnitProfile(b, s, wgIdxB, options?.vetLevelB ?? vetFloorOverride);

  const stratA =
    options?.strategyA && options.strategyA !== 'auto'
      ? options.strategyA
      : chooseDefaultStrategy(a, b, effA, effB);
  const stratB =
    options?.strategyB && options.strategyB !== 'auto'
      ? options.strategyB
      : chooseDefaultStrategy(b, a, effB, effA);

  const aocA =
    s.useFactionPassives && a.aoc > 0 ? a.aoc * 0.65 * effA.techMods.aocMult * plan.countA * plan.hpFactorA : 0;
  const aocB =
    s.useFactionPassives && b.aoc > 0 ? b.aoc * 0.65 * effB.techMods.aocMult * plan.countB * plan.hpFactorB : 0;

  const baseHpA = effA.hp * plan.countA * plan.hpFactorA + aocA;
  const baseHpB = effB.hp * plan.countB * plan.hpFactorB + aocB;

  const hpPerModelA = effA.hp / Math.max(1, effA.models);
  const hpPerModelB = effB.hp / Math.max(1, effB.models);

  const initModelsA = Math.max(1, Math.round(effA.models * plan.countA));
  const initModelsB = Math.max(1, Math.round(effB.models * plan.countB));

  let hpA = baseHpA;
  let hpB = baseHpB;
  let dist = s.startDistance;

  let regenTimerA = 0;
  let regenTimerB = 0;
  let reanimatedA = 0;
  let reanimatedB = 0;
  let dmgDealtA = 0;
  let dmgDealtB = 0;

  // Capacités actives à cooldown (innées + équipement) et régénération passive wargear (ex. Helix Gauntlet)
  const wgNameA = wgIdxA >= 0 && wgIdxA < a.wargear.length ? a.wargear[wgIdxA].name : null;
  const wgNameB = wgIdxB >= 0 && wgIdxB < b.wargear.length ? b.wargear[wgIdxB].name : null;
  const wgRegenSecA = getWargearRegenModelSec(wgNameA);
  const wgRegenSecB = getWargearRegenModelSec(wgNameB);
  let wgRegenTimerA = 0;
  let wgRegenTimerB = 0;

  const abilitiesA = s.useActiveAbilities ? getUnitActiveAbilities(a, wgIdxA) : [];
  const abilitiesB = s.useActiveAbilities ? getUnitActiveAbilities(b, wgIdxB) : [];
  const cdRemA = abilitiesA.map((ab) => ab.initialCooldownSec);
  const cdRemB = abilitiesB.map((ab) => ab.initialCooldownSec);
  const activeRemA = abilitiesA.map(() => 0);
  const activeRemB = abilitiesB.map(() => 0);
  let abilityCastsA = 0;
  let abilityCastsB = 0;

  // Renforcement / réparation en cours de bataille (coût cumulé intégré à l'écart de coût)
  const isCostCompared = plan.method === 'cost-lcm' || plan.method === 'cost-approx';
  const rfModelCostA =
    s.includeReinforce && effA.models > 1 && a.reinforceCost > 0 && a.reinforceTime > 0
      ? computeReinforceModelCost(a, s, wgIdxA)
      : 0;
  const rfModelCostB =
    s.includeReinforce && effB.models > 1 && b.reinforceCost > 0 && b.reinforceTime > 0
      ? computeReinforceModelCost(b, s, wgIdxB)
      : 0;
  const maxRfPopA = Math.max(1, Math.round((effA.models - 1) * plan.countA));
  const maxRfPopB = Math.max(1, Math.round((effB.models - 1) * plan.countB));
  let rfTimerA = 0;
  let rfTimerB = 0;
  let reinforcedA = 0;
  let reinforcedB = 0;
  let reinforceCostA = 0;
  let reinforceCostB = 0;
  let totalCostA = plan.initialCostA;
  let totalCostB = plan.initialCostB;

  const dt = 0.5;
  const maxT = 160;
  const trace: DuelTracePoint[] = [];
  const record = !!options?.recordTrace;

  const coverA = options?.coverA ?? (s.useCover && a.canCover);
  const coverB = options?.coverB ?? (s.useCover && b.canCover);

  const MELEE_SATURATION_CAP = 12;

  const metaA = getUnitCombatMeta(a);
  const metaB = getUnitCombatMeta(b);
  const baseShredOnB = metaA.hasShred ? 1 : 0;
  const baseShredOnA = metaB.hasShred ? 1 : 0;
  const isBombA = metaA.isBombSquig;
  const isBombB = metaB.isBombSquig;

  let hasPrevDps = false;
  let prevDist = -1;
  let prevInMelee = false;
  let prevMovingA = false;
  let prevMovingB = false;
  let prevCoverA = false;
  let prevCoverB = false;
  let prevModelsA = -1;
  let prevModelsB = -1;
  let prevDynKey = '';
  let cachedDpsA = 0;
  let cachedDpsB = 0;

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

    let vA = 0;
    let vB = 0;
    if (!inMelee) {
      if (stratA === 'charge') vA = a.chargeSpeed;
      else if (stratA === 'kite' && dist < Math.max(MELEE_RANGE + 5, effA.range * 0.9)) vA = -a.speed * 0.85;
      else if (stratA === 'hold' && dist > Math.max(MELEE_RANGE, effA.range)) vA = a.speed;

      if (stratB === 'charge') vB = b.chargeSpeed;
      else if (stratB === 'kite' && dist < Math.max(MELEE_RANGE + 5, effB.range * 0.9)) vB = -b.speed * 0.85;
      else if (stratB === 'hold' && dist > Math.max(MELEE_RANGE, effB.range)) vB = b.speed;

      if (vA <= 0 && vB <= 0 && dist > Math.max(effA.range, effB.range)) {
        vA = a.speed;
        vB = b.speed;
      }

      dist = Math.max(MELEE_RANGE, Math.min(140, dist - (vA + vB) * dt));
    }

    const scaleA = effA.models > 1 ? (aliveModelsA / initModelsA) * plan.countA : plan.countA;
    const scaleB = effB.models > 1 ? (aliveModelsB / initModelsB) * plan.countB : plan.countB;

    // Capacités actives à cooldown : mise à jour timers + déclenchements symétriques
    let abBurstOnB = 0;
    let abBurstOnA = 0;
    let abHealA = 0;
    let abHealB = 0;
    let penBonusA = 0;
    let penBonusB = 0;
    let armBonusA = 0;
    let armBonusB = 0;
    let abShredOnB = 0;
    let abShredOnA = 0;
    let dpsMultA = 1;
    let dpsMultB = 1;
    let rangedMultA = 1;
    let rangedMultB = 1;
    let meleeMultA = 1;
    let meleeMultB = 1;
    let rangedTakenMultA = 1;
    let rangedTakenMultB = 1;
    let enemyDpsMultOnB = 1;
    let enemyDpsMultOnA = 1;

    if (abilitiesA.length > 0 || abilitiesB.length > 0) {
      for (let k = 0; k < abilitiesA.length; k++) {
        if (activeRemA[k] > 0) activeRemA[k] = Math.max(0, activeRemA[k] - dt);
        if (cdRemA[k] > 0) cdRemA[k] = Math.max(0, cdRemA[k] - dt);
      }
      for (let k = 0; k < abilitiesB.length; k++) {
        if (activeRemB[k] > 0) activeRemB[k] = Math.max(0, activeRemB[k] - dt);
        if (cdRemB[k] > 0) cdRemB[k] = Math.max(0, cdRemB[k] - dt);
      }

      // Déclenchement simultané des capacités prêtes (sans ordre préférentiel)
      let wantLeapA = false;
      let wantLeapB = false;
      let wantKiteA = 0;
      let wantKiteB = 0;
      const castListA: ActiveAbilitySpec[] = [];
      const castListB: ActiveAbilitySpec[] = [];

      for (let k = 0; k < abilitiesA.length; k++) {
        const ab = abilitiesA[k];
        if (cdRemA[k] > 0) continue;
        if (ab.healPct && hpA / baseHpA >= 0.65) continue;
        if (ab.kiteBackDist && dist >= 24) continue;
        if (ab.leapToMelee && dist <= MELEE_RANGE && !ab.burstDmg && !ab.meleeDpsMult) continue;
        if (dist > ab.range) continue;

        cdRemA[k] = ab.cooldownSec;
        if (ab.durationSec > 0) activeRemA[k] = ab.durationSec;
        abilityCastsA += 1;
        if (ab.healPct) abHealA += baseHpA * ab.healPct;
        if (ab.leapToMelee && dist > MELEE_RANGE) wantLeapA = true;
        if (ab.kiteBackDist) wantKiteA = Math.max(wantKiteA, ab.kiteBackDist);
        if (ab.burstDmg) castListA.push(ab);
      }

      for (let k = 0; k < abilitiesB.length; k++) {
        const ab = abilitiesB[k];
        if (cdRemB[k] > 0) continue;
        if (ab.healPct && hpB / baseHpB >= 0.65) continue;
        if (ab.kiteBackDist && dist >= 24) continue;
        if (ab.leapToMelee && dist <= MELEE_RANGE && !ab.burstDmg && !ab.meleeDpsMult) continue;
        if (dist > ab.range) continue;

        cdRemB[k] = ab.cooldownSec;
        if (ab.durationSec > 0) activeRemB[k] = ab.durationSec;
        abilityCastsB += 1;
        if (ab.healPct) abHealB += baseHpB * ab.healPct;
        if (ab.leapToMelee && dist > MELEE_RANGE) wantLeapB = true;
        if (ab.kiteBackDist) wantKiteB = Math.max(wantKiteB, ab.kiteBackDist);
        if (ab.burstDmg) castListB.push(ab);
      }

      if (wantLeapA || wantLeapB) {
        dist = MELEE_RANGE;
      } else if (wantKiteA > 0 || wantKiteB > 0) {
        dist = Math.min(120, dist + Math.max(wantKiteA, wantKiteB));
      }

      // Cumuler les modificateurs actifs (buffs & debuffs)
      for (let k = 0; k < abilitiesA.length; k++) {
        if (activeRemA[k] <= 0) continue;
        const ab = abilitiesA[k];
        if (ab.dpsMult) dpsMultA *= ab.dpsMult;
        if (ab.rangedDpsMult) rangedMultA *= ab.rangedDpsMult;
        if (ab.meleeDpsMult) meleeMultA *= ab.meleeDpsMult;
        if (ab.penBonus) penBonusA += ab.penBonus;
        if (ab.armBonus) armBonusA += ab.armBonus;
        if (ab.rangedTakenMult) rangedTakenMultA *= ab.rangedTakenMult;
        if (ab.enemyDpsMult) enemyDpsMultOnB *= ab.enemyDpsMult;
        if (ab.armourShred) abShredOnB = Math.max(abShredOnB, ab.armourShred);
      }
      for (let k = 0; k < abilitiesB.length; k++) {
        if (activeRemB[k] <= 0) continue;
        const ab = abilitiesB[k];
        if (ab.dpsMult) dpsMultB *= ab.dpsMult;
        if (ab.rangedDpsMult) rangedMultB *= ab.rangedDpsMult;
        if (ab.meleeDpsMult) meleeMultB *= ab.meleeDpsMult;
        if (ab.penBonus) penBonusB += ab.penBonus;
        if (ab.armBonus) armBonusB += ab.armBonus;
        if (ab.rangedTakenMult) rangedTakenMultB *= ab.rangedTakenMult;
        if (ab.enemyDpsMult) enemyDpsMultOnA *= ab.enemyDpsMult;
        if (ab.armourShred) abShredOnA = Math.max(abShredOnA, ab.armourShred);
      }

      const nowInMeleeForAb = dist <= MELEE_RANGE;
      const movingAForAb = !nowInMeleeForAb && Math.abs(vA) > 0.1;
      const movingBForAb = !nowInMeleeForAb && Math.abs(vB) > 0.1;
      const covAForAb = coverA && !movingAForAb && !nowInMeleeForAb;
      const covBForAb = coverB && !movingBForAb && !nowInMeleeForAb;

      for (const ab of castListA) {
        abBurstOnB +=
          computeAbilityBurstDamage(
            ab,
            b,
            wgIdxB,
            aliveModelsB,
            covBForAb,
            Math.max(baseShredOnB, abShredOnB),
            effA.techMods,
            effB.techMods,
            penBonusA,
            armBonusB,
            rangedTakenMultB
          ) *
          scaleA *
          enemyDpsMultOnA;
      }
      for (const ab of castListB) {
        abBurstOnA +=
          computeAbilityBurstDamage(
            ab,
            a,
            wgIdxA,
            aliveModelsA,
            covAForAb,
            Math.max(baseShredOnA, abShredOnA),
            effB.techMods,
            effA.techMods,
            penBonusB,
            armBonusA,
            rangedTakenMultA
          ) *
          scaleB *
          enemyDpsMultOnB;
      }
    }

    const nowInMelee = dist <= MELEE_RANGE;
    const movingA = !nowInMelee && Math.abs(vA) > 0.1;
    const movingB = !nowInMelee && Math.abs(vB) > 0.1;
    const activeCoverA = coverA && !movingA && !nowInMelee;
    const activeCoverB = coverB && !movingB && !nowInMelee;

    const meleeCapA = nowInMelee ? Math.min(scaleA, MELEE_SATURATION_CAP) : scaleA;
    const meleeCapB = nowInMelee ? Math.min(scaleB, MELEE_SATURATION_CAP) : scaleB;

    const effShredOnB = Math.max(baseShredOnB, abShredOnB);
    const effShredOnA = Math.max(baseShredOnA, abShredOnA);
    const dynKey =
      penBonusA || penBonusB || armBonusA || armBonusB || abShredOnA || abShredOnB
        ? `${penBonusA}:${penBonusB}:${armBonusA}:${armBonusB}:${abShredOnA}:${abShredOnB}`
        : '';

    let dpsPerSqA: number;
    let dpsPerSqB: number;
    if (
      hasPrevDps &&
      dist === prevDist &&
      nowInMelee === prevInMelee &&
      movingA === prevMovingA &&
      movingB === prevMovingB &&
      activeCoverA === prevCoverA &&
      activeCoverB === prevCoverB &&
      aliveModelsA === prevModelsA &&
      aliveModelsB === prevModelsB &&
      dynKey === prevDynKey
    ) {
      dpsPerSqA = cachedDpsA;
      dpsPerSqB = cachedDpsB;
    } else {
      const techA =
        penBonusA > 0 || armBonusA > 0
          ? {
              ...effA.techMods,
              penBonus: effA.techMods.penBonus + penBonusA,
              armBonus: effA.techMods.armBonus + armBonusA,
            }
          : effA.techMods;
      const techB =
        penBonusB > 0 || armBonusB > 0
          ? {
              ...effB.techMods,
              penBonus: effB.techMods.penBonus + penBonusB,
              armBonus: effB.techMods.armBonus + armBonusB,
            }
          : effB.techMods;

      dpsPerSqA = squadDpsVs(
        a,
        b,
        dist,
        movingA,
        nowInMelee,
        activeCoverB,
        wgIdxA,
        wgIdxB,
        aliveModelsB,
        effShredOnB,
        techA,
        techB,
        activeCoverA
      );
      dpsPerSqB = squadDpsVs(
        b,
        a,
        dist,
        movingB,
        nowInMelee,
        activeCoverA,
        wgIdxB,
        wgIdxA,
        aliveModelsA,
        effShredOnA,
        techB,
        techA,
        activeCoverB
      );
      hasPrevDps = true;
      prevDist = dist;
      prevInMelee = nowInMelee;
      prevMovingA = movingA;
      prevMovingB = movingB;
      prevCoverA = activeCoverA;
      prevCoverB = activeCoverB;
      prevModelsA = aliveModelsA;
      prevModelsB = aliveModelsB;
      prevDynKey = dynKey;
      cachedDpsA = dpsPerSqA;
      cachedDpsB = dpsPerSqB;
    }

    const atkMultA =
      dpsMultA *
      (nowInMelee ? meleeMultA : rangedMultA * rangedTakenMultB) *
      enemyDpsMultOnA;
    const atkMultB =
      dpsMultB *
      (nowInMelee ? meleeMultB : rangedMultB * rangedTakenMultA) *
      enemyDpsMultOnB;

    const dmgA = dpsPerSqA * meleeCapA * atkMultA * dt + abBurstOnB;
    const dmgB = dpsPerSqB * meleeCapB * atkMultB * dt + abBurstOnA;

    if (isBombA && nowInMelee) {
      const burst = 1400 * plan.countA;
      hpB -= burst;
      dmgDealtA += burst;
      hpA = 0;
      break;
    }
    if (isBombB && nowInMelee) {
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

    if (abHealA > 0 && hpA > 0) hpA = Math.min(baseHpA, hpA + abHealA);
    if (abHealB > 0 && hpB > 0) hpB = Math.min(baseHpB, hpB + abHealB);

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
    }

    // Régénération gratuite de figurines par équipement (ex. Helix Gauntlet)
    if (wgRegenSecA && hpA > 0 && hpA < baseHpA) {
      wgRegenTimerA += dt;
      if (wgRegenTimerA >= wgRegenSecA) {
        wgRegenTimerA -= wgRegenSecA;
        const heal = Math.min(baseHpA - hpA, hpPerModelA * Math.max(1, Math.min(4, Math.round(plan.countA))));
        hpA += heal;
        reanimatedA += 1;
      }
    }
    if (wgRegenSecB && hpB > 0 && hpB < baseHpB) {
      wgRegenTimerB += dt;
      if (wgRegenTimerB >= wgRegenSecB) {
        wgRegenTimerB -= wgRegenSecB;
        const heal = Math.min(baseHpB - hpB, hpPerModelB * Math.max(1, Math.min(4, Math.round(plan.countB))));
        hpB += heal;
        reanimatedB += 1;
      }
    }

    // Renforcement payant en cours de bataille (gardien d'écart de coût légitime <= 10 %)
    if (rfModelCostA > 0 || rfModelCostB > 0) {
      let availA = 0;
      let availB = 0;

      if (rfModelCostA > 0 && hpA > 0 && hpA < baseHpA) {
        const missingA = Math.max(0, initModelsA - Math.ceil((hpA / baseHpA) * initModelsA));
        if (missingA > 0) {
          rfTimerA += dt;
          if (rfTimerA >= a.reinforceTime) {
            rfTimerA -= a.reinforceTime;
            availA = Math.min(Math.max(1, Math.round(plan.countA)), missingA);
          }
        }
      }
      if (rfModelCostB > 0 && hpB > 0 && hpB < baseHpB) {
        const missingB = Math.max(0, initModelsB - Math.ceil((hpB / baseHpB) * initModelsB));
        if (missingB > 0) {
          rfTimerB += dt;
          if (rfTimerB >= b.reinforceTime) {
            rfTimerB -= b.reinforceTime;
            availB = Math.min(Math.max(1, Math.round(plan.countB)), missingB);
          }
        }
      }

      if (availA > 0 || availB > 0) {
        if (isCostCompared) {
          const canAddPair = (cA: number, cB: number) =>
            Math.abs(cA - cB) / Math.max(1, cA, cB) <= MAX_LEGIT_COST_GAP + 1e-9;

          // Traitement symétrique : si les deux camps renforcent au même pas, les apparier d'abord
          while (availA > 0 && availB > 0) {
            const nextA = totalCostA + rfModelCostA;
            const nextB = totalCostB + rfModelCostB;
            if (!canAddPair(nextA, nextB)) break;
            hpA = Math.min(baseHpA, hpA + hpPerModelA);
            hpB = Math.min(baseHpB, hpB + hpPerModelB);
            totalCostA = nextA;
            totalCostB = nextB;
            reinforceCostA += rfModelCostA;
            reinforceCostB += rfModelCostB;
            reinforcedA += 1;
            reinforcedB += 1;
            availA -= 1;
            availB -= 1;
          }
          // Renforcements individuels tant que le coût cumulé reste dans l'écart légitime
          while (availA > 0) {
            const nextA = totalCostA + rfModelCostA;
            if (nextA > totalCostB && !canAddPair(nextA, totalCostB)) break;
            hpA = Math.min(baseHpA, hpA + hpPerModelA);
            totalCostA = nextA;
            reinforceCostA += rfModelCostA;
            reinforcedA += 1;
            availA -= 1;
          }
          while (availB > 0) {
            const nextB = totalCostB + rfModelCostB;
            if (nextB > totalCostA && !canAddPair(totalCostA, nextB)) break;
            hpB = Math.min(baseHpB, hpB + hpPerModelB);
            totalCostB = nextB;
            reinforceCostB += rfModelCostB;
            reinforcedB += 1;
            availB -= 1;
          }
        } else {
          while (availA > 0 && reinforcedA < maxRfPopA) {
            hpA = Math.min(baseHpA, hpA + hpPerModelA);
            totalCostA += rfModelCostA;
            reinforceCostA += rfModelCostA;
            reinforcedA += 1;
            availA -= 1;
          }
          while (availB > 0 && reinforcedB < maxRfPopB) {
            hpB = Math.min(baseHpB, hpB + hpPerModelB);
            totalCostB += rfModelCostB;
            reinforceCostB += rfModelCostB;
            reinforcedB += 1;
            availB -= 1;
          }
        }
      }
    }

    if (effA.regenHpSec > 0 && hpA > 0) hpA = Math.min(baseHpA, hpA + effA.regenHpSec * plan.countA * dt);
    if (effB.regenHpSec > 0 && hpB > 0) hpB = Math.min(baseHpB, hpB + effB.regenHpSec * plan.countB * dt);
  }

  const pctA = Math.max(0, hpA) / baseHpA;
  const pctB = Math.max(0, hpB) / baseHpB;
  const effValA =
    isCostCompared && reinforceCostA > 0 ? pctA * (plan.initialCostA / Math.max(1, totalCostA)) : pctA;
  const effValB =
    isCostCompared && reinforceCostB > 0 ? pctB * (plan.initialCostB / Math.max(1, totalCostB)) : pctB;
  const margin = effValA - effValB;
  const finalCostGapPct = isCostCompared
    ? Math.round((Math.abs(totalCostA - totalCostB) / Math.max(1, totalCostA, totalCostB)) * 1000) / 10
    : 0;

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
    reinforcedA,
    reinforcedB,
    abilityCastsA,
    abilityCastsB,
    method: plan.method,
    initialCostA: Math.round(plan.initialCostA),
    initialCostB: Math.round(plan.initialCostB),
    reinforceCostA: Math.round(reinforceCostA),
    reinforceCostB: Math.round(reinforceCostB),
    totalCostA: Math.round(totalCostA),
    totalCostB: Math.round(totalCostB),
    costGapPct: finalCostGapPct,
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
    const clampedLo = Math.min(lo, sorted.length - 1);
    return Math.round((clampedLo / (sorted.length - 1)) * 100);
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

export interface DuelComputationResult {
  /** Variantes affichées selon settings.wargearMode ('base' | 'best' | 'all') */
  displayVariants: UnitVariant[];
  /** Toutes les variantes évaluées (base + wargear simulables si mode !== 'base') */
  allVariants: UnitVariant[];
  /** Résumés indexés par variantId (base = unit.id, wargear = `${unit.id}::wg${idx}`) */
  summaries: Record<string, UnitDuelSummary>;
  /** Meilleur variantId par unit.id sous les réglages courants */
  bestVariantByUnit: Record<string, string>;
}

const DUEL_CACHE_MAX = 12;
const duelComputationCache = new Map<string, DuelComputationResult>();

function makeDuelCacheKey(units: Dow4Unit[], s: SimSettings): string {
  const disabled = s.useFactionTechs ? [...(s.disabledTechIds || [])].sort().join(',') : '';
  return `${units.length}|${s.wargearMode}|${s.veterancyLevel}|${s.useFactionTechs ? 1 : 0}:${disabled}|${s.powerWeight}|${s.dominionWeight}|${s.upkeepMinutes}|${s.includeReinforce ? 1 : 0}|${s.popCap}|${s.useCover ? 1 : 0}|${s.useFactionPassives ? 1 : 0}|${s.useActiveAbilities ? 1 : 0}|${s.startDistance}|${s.scope}`;
}

export function getCachedDuels(units: Dow4Unit[], settings: SimSettings): DuelComputationResult | null {
  const cacheKey = makeDuelCacheKey(units, settings);
  const cached = duelComputationCache.get(cacheKey);
  if (!cached) return null;
  duelComputationCache.delete(cacheKey);
  duelComputationCache.set(cacheKey, cached);
  return cached;
}

export function setCachedDuels(
  units: Dow4Unit[],
  settings: SimSettings,
  result: DuelComputationResult
): void {
  const cacheKey = makeDuelCacheKey(units, settings);
  duelComputationCache.delete(cacheKey);
  duelComputationCache.set(cacheKey, result);
  if (duelComputationCache.size > DUEL_CACHE_MAX) {
    const oldestKey = duelComputationCache.keys().next().value;
    if (oldestKey !== undefined) duelComputationCache.delete(oldestKey);
  }
}

export interface RawDuelRowData {
  unitIdx: number;
  wargearIdx: number;
  cost: number;
  ehp: number;
  popSlots: number;
  wr: number;
  avgMargin: number;
  vsArmour: Record<ArmourType, number | null>;
  dpsPer100Cost: Record<ArmourType, number>;
  frontlineRaw: number;
  rangedRaw: number;
  mobilityRaw: number;
  best: DuelOpponentResult[];
  worst: DuelOpponentResult[];
}

const RAW_DUEL_CACHE_MAX = 6;
const rawDuelRowsCache = new Map<string, RawDuelRowData[]>();

function makeRawDuelCacheKey(units: Dow4Unit[], s: SimSettings): string {
  const disabled = s.useFactionTechs ? [...(s.disabledTechIds || [])].sort().join(',') : '';
  return `${units.length}|${s.veterancyLevel}|${s.useFactionTechs ? 1 : 0}:${disabled}|${s.powerWeight}|${s.dominionWeight}|${s.upkeepMinutes}|${s.includeReinforce ? 1 : 0}|${s.popCap}|${s.useCover ? 1 : 0}|${s.useFactionPassives ? 1 : 0}|${s.useActiveAbilities ? 1 : 0}|${s.startDistance}`;
}

/**
 * Phase 1 (coûteuse) : exécute la matrice de duels base + variantes d'équipement.
 * Indépendante de settings.wargearMode ('best' vs 'all', et 'base' par filtrage) et settings.scope.
 */
export function computeRawDuelRows(
  units: Dow4Unit[],
  settings: SimSettings,
  evaluateWargear = true
): RawDuelRowData[] {
  const n = units.length;
  const baseEffs = units.map((u) => getEffectiveUnitProfile(u, settings, -1));
  const baseCosts = units.map((u) => computeEffectiveCost(u, settings, -1));

  // Profils cibles de référence par ArmourType (armure moyenne, effectif représentatif & taille)
  const refTargets: Record<ArmourType, Dow4Unit> = {} as Record<ArmourType, Dow4Unit>;
  const refModelsByArmour: Record<ArmourType, number> = {
    Infantry: 8,
    'Heavy infantry': 4,
    Vehicle: 1,
    Monster: 1,
  };
  for (const at of ARMOUR_TYPES) {
    const group = units.filter((u) => u.armourType === at);
    const avgArm = group.length ? Math.round(group.reduce((s, u) => s + u.armour, 0) / group.length) : 4;
    const sample = group[0] || units[0];
    refTargets[at] = {
      ...sample,
      armourType: at,
      armour: avgArm,
      models: refModelsByArmour[at],
      invSave: 0,
      meleeSpecialist: false,
      size: at === 'Vehicle' || at === 'Monster' ? 'Big' : 'Regular',
    };
  }

  // 1. Matrice de référence base vs base (n × n)
  const baseM = new Float64Array(n * n).fill(NaN);
  const basePlans: (DuelPlan | null)[] = new Array(n * n).fill(null);

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const p = planDuel(units[i], units[j], settings, baseCosts[i], baseCosts[j]);
      basePlans[i * n + j] = p;
      basePlans[j * n + i] = {
        countA: p.countB,
        countB: p.countA,
        hpFactorA: p.hpFactorB,
        hpFactorB: p.hpFactorA,
        budget: p.budget,
        method: p.method,
        costA: p.costB,
        costB: p.costA,
        initialCostA: p.initialCostB,
        initialCostB: p.initialCostA,
        costGapPct: p.costGapPct,
        usedPopFallback: p.usedPopFallback,
      };
      const res = simulateDuel(units[i], units[j], p, settings, {
        effA: baseEffs[i],
        effB: baseEffs[j],
      });
      baseM[i * n + j] = res.margin;
      baseM[j * n + i] = -res.margin;
    }
  }

  // 2. Liste des variantes (unitIdx, wargearIdx) à évaluer
  const targets: Array<{ unitIdx: number; wargearIdx: number }> = [];
  for (let idx = 0; idx < n; idx++) {
    targets.push({ unitIdx: idx, wargearIdx: -1 });
    if (evaluateWargear) {
      for (const wgIdx of getSimulatableWargearIndices(units[idx])) {
        targets.push({ unitIdx: idx, wargearIdx: wgIdx });
      }
    }
  }

  return targets.map(({ unitIdx: i, wargearIdx: wgIdx }) => {
    const u = units[i];
    const wg = wgIdx >= 0 && wgIdx < u.wargear.length ? u.wargear[wgIdx] : null;
    const cost = wgIdx < 0 ? baseCosts[i] : computeEffectiveCost(u, settings, wgIdx);
    const ehp = computeEffectiveHp(u, settings, wgIdx);
    const popSlots = isCommander(u) ? 1 : Math.max(1, Math.floor(settings.popCap / Math.max(1, u.pop)));
    const eff = wgIdx < 0 ? baseEffs[i] : getEffectiveUnitProfile(u, settings, wgIdx);

    let wins = 0;
    let marginSum = 0;
    let duels = 0;
    const armWins: Record<ArmourType, number> = { Infantry: 0, 'Heavy infantry': 0, Vehicle: 0, Monster: 0 };
    const armCnt: Record<ArmourType, number> = { Infantry: 0, 'Heavy infantry': 0, Vehicle: 0, Monster: 0 };
    const opp: Array<{ j: number; margin: number; countA: number; countB: number }> = [];

    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      let m: number;
      let p: DuelPlan | null;

      if (wgIdx < 0) {
        m = baseM[i * n + j];
        p = basePlans[i * n + j];
        if (Number.isNaN(m) || !p) continue;
      } else {
        p = planDuel(u, units[j], settings, cost, baseCosts[j]);
        m = simulateDuel(u, units[j], p, settings, {
          wargearA: wgIdx,
          wargearB: -1,
          effA: eff,
          effB: baseEffs[j],
        }).margin;
      }

      const score = m > 0.01 ? 1 : m < -0.01 ? 0 : 0.5;
      wins += score;
      marginSum += m;
      duels++;
      const at = units[j].armourType;
      armWins[at] += score;
      armCnt[at] += 1;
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
    const denom = cost;

    for (const at of ARMOUR_TYPES) {
      vsArmour[at] = armCnt[at] > 0 ? Math.round((armWins[at] / armCnt[at]) * 1000) / 1000 : null;
      const rawDps = Math.max(
        squadDpsVs(u, refTargets[at], Math.min(35, eff.range || 35), false, false, false, wgIdx, -1, refTargets[at].models, 0, eff.techMods),
        squadDpsVs(u, refTargets[at], MELEE_RANGE, false, true, false, wgIdx, -1, refTargets[at].models, 0, eff.techMods)
      );
      dpsPer100Cost[at] = Math.round(((rawDps / Math.max(1, denom)) * 100) * 10) / 10;
    }

    const frontlineRaw = ehp / Math.max(1, denom);
    let rangedRaw = 0;
    if (eff.rangedDps > 0 && eff.range > MELEE_RANGE) {
      const testDist = Math.min(45, eff.range);
      const rInf = squadDpsVs(u, refTargets.Infantry, testDist, false, false, false, wgIdx, -1, refTargets.Infantry.models, 0, eff.techMods);
      const rHeavy = squadDpsVs(u, refTargets['Heavy infantry'], testDist, false, false, false, wgIdx, -1, refTargets['Heavy infantry'].models, 0, eff.techMods);
      const rVeh = squadDpsVs(u, refTargets.Vehicle, testDist, false, false, false, wgIdx, -1, refTargets.Vehicle.models, 0, eff.techMods);
      const blendedRangedDps = Math.max(rInf, rHeavy, rVeh) * 0.65 + ((rInf + rHeavy + rVeh) / 3) * 0.35;
      rangedRaw = (blendedRangedDps * (0.55 + eff.range / 60)) / Math.max(1, denom);
    }
    const hasJumpOrFly =
      /jump|flying/i.test(u.role) ||
      (wg ? /jump pack|teleport|sanctum/i.test(wg.name) : false);
    const moveScore = u.speed + u.chargeSpeed * 0.35 + (hasJumpOrFly ? 5.5 : 0);
    const shockFactor = 0.75 + 0.25 * Math.min(1, (eff.meleeDps + eff.rangedDps * 0.6) / 60);
    const mobilityRaw = moveScore * shockFactor;

    const best: DuelOpponentResult[] = opp.slice(0, 5).map((o) => ({
      id: units[o.j].id,
      margin: Math.round(o.margin * 1000) / 1000,
      countA: o.countA,
      countB: o.countB,
    }));

    const worst: DuelOpponentResult[] = opp
      .slice(-5)
      .reverse()
      .map((o) => ({
        id: units[o.j].id,
        margin: Math.round(o.margin * 1000) / 1000,
        countA: o.countA,
        countB: o.countB,
      }));

    return {
      unitIdx: i,
      wargearIdx: wgIdx,
      cost,
      ehp,
      popSlots,
      wr: duels > 0 ? wins / duels : 0,
      avgMargin: duels > 0 ? marginSum / duels : 0,
      vsArmour,
      dpsPer100Cost,
      frontlineRaw,
      rangedRaw,
      mobilityRaw,
      best,
      worst,
    };
  });
}

/**
 * Phase 2 (< 0,5 ms) : construit les variantes affichées, les centiles d'usage et les rangs S→F
 * à partir des lignes brutes (pré-calculées ou fraîchement simulées).
 */
export function finalizeDuelComputation(
  rawInputRows: RawDuelRowData[],
  units: Dow4Unit[],
  settings: SimSettings
): DuelComputationResult {
  const filteredRaw =
    settings.wargearMode === 'base'
      ? rawInputRows.filter((r) => r.wargearIdx < 0)
      : rawInputRows;

  const rows = filteredRaw.map((r) => ({
    ...r,
    variant: buildUnitVariant(units[r.unitIdx], settings, r.wargearIdx),
  }));
  const allVariants = rows.map((r) => r.variant);

  // 3. Identifier le meilleur équipement par unité
  const bestRowByUnit = new Map<string, (typeof rows)[number]>();
  for (const r of rows) {
    const uid = r.variant.unit.id;
    const prev = bestRowByUnit.get(uid);
    const curScore = r.wr + r.avgMargin * 0.15;
    const prevScore = prev ? prev.wr + prev.avgMargin * 0.15 : -Infinity;
    if (!prev || curScore > prevScore + 0.0001) {
      bestRowByUnit.set(uid, r);
    }
  }

  const bestVariantByUnit: Record<string, string> = {};
  for (const [uid, r] of bestRowByUnit) {
    bestVariantByUnit[uid] = r.variant.variantId;
    r.variant.isBestForUnit = true;
  }

  // 4. Pool de référence pour les centiles & rangs S->F
  // En mode 'best', les centiles sont calibrés sur les meilleures variantes (1 par unité).
  // Les Commandants sont exclus de la distribution de référence (calibrage sur les unités normales uniquement),
  // puis projetés sur cette même échelle (0–100) afin qu'ils ne faussent ni les rangs ni les typologies.
  const calibrationRows =
    settings.wargearMode === 'best'
      ? rows.filter((r) => bestVariantByUnit[r.variant.unit.id] === r.variant.variantId)
      : rows;
  const regularRows = calibrationRows.filter((r) => !isCommander(r.variant.unit));
  const baselineRows = regularRows.length >= 2 ? regularRows : calibrationRows;

  type HydratedRow = (typeof rows)[number];
  const pctFns: Record<UsageKey, (r: HydratedRow) => number> = {
    antiInfantry: (() => {
      const fn = makePercentiles(
        baselineRows.map((r) => (r.vsArmour.Infantry ?? 0) * 0.6 + r.dpsPer100Cost.Infantry * 0.04)
      );
      return (r) => fn((r.vsArmour.Infantry ?? 0) * 0.6 + r.dpsPer100Cost.Infantry * 0.04);
    })(),
    antiHeavy: (() => {
      const fn = makePercentiles(
        baselineRows.map(
          (r) => (r.vsArmour['Heavy infantry'] ?? 0) * 0.6 + r.dpsPer100Cost['Heavy infantry'] * 0.05
        )
      );
      return (r) => fn((r.vsArmour['Heavy infantry'] ?? 0) * 0.6 + r.dpsPer100Cost['Heavy infantry'] * 0.05);
    })(),
    antiVehicle: (() => {
      const fn = makePercentiles(
        baselineRows.map((r) => (r.vsArmour.Vehicle ?? 0) * 0.55 + r.dpsPer100Cost.Vehicle * 0.06)
      );
      return (r) => fn((r.vsArmour.Vehicle ?? 0) * 0.55 + r.dpsPer100Cost.Vehicle * 0.06);
    })(),
    frontline: (() => {
      const fn = makePercentiles(baselineRows.map((r) => r.frontlineRaw));
      return (r) => fn(r.frontlineRaw);
    })(),
    ranged: (() => {
      const fn = makePercentiles(baselineRows.map((r) => r.rangedRaw));
      return (r) => (r.rangedRaw > 0 ? fn(r.rangedRaw) : 0);
    })(),
    mobility: (() => {
      const fn = makePercentiles(baselineRows.map((r) => r.mobilityRaw));
      return (r) => fn(r.mobilityRaw);
    })(),
  };

  const globalWrPct = makePercentiles(baselineRows.map((r) => r.wr + r.avgMargin * 0.15));
  const byArmourPct: Partial<Record<ArmourType, (v: number) => number>> = {};
  for (const at of ARMOUR_TYPES) {
    const grp = baselineRows.filter((r) => r.variant.unit.armourType === at);
    if (grp.length >= 2) {
      byArmourPct[at] = makePercentiles(grp.map((r) => r.wr + r.avgMargin * 0.15));
    }
  }

  const summaries: Record<string, UnitDuelSummary> = {};
  for (const r of rows) {
    const u = r.variant.unit;
    const scoreVal = r.wr + r.avgMargin * 0.15;
    const tierPct =
      settings.scope === 'armour' && byArmourPct[u.armourType]
        ? byArmourPct[u.armourType]!(scoreVal)
        : globalWrPct(scoreVal);

    const usagePct = {} as Record<UsageKey, number>;
    for (const k of USAGE_KEYS) {
      usagePct[k] = pctFns[k](r);
    }
    const anti = USAGE_KEYS.map((k) => ({ key: k, pct: usagePct[k] }))
      .filter((x) => x.pct >= 70)
      .sort((a, b) => b.pct - a.pct)
      .slice(0, 3);

    summaries[r.variant.variantId] = {
      variantId: r.variant.variantId,
      unitId: u.id,
      wargearIdx: r.variant.wargearIdx,
      wargearName: r.variant.wargearName,
      effectiveCost: r.cost,
      popSlots: r.popSlots,
      winRate: Math.round(r.wr * 1000) / 1000,
      avgMargin: Math.round(r.avgMargin * 1000) / 1000,
      tier: gradeFromPercentile(tierPct),
      vsArmour: r.vsArmour,
      dpsPer100Cost: r.dpsPer100Cost,
      anti,
      usagePct,
      best: r.best,
      worst: r.worst,
      ehp: r.ehp,
    };
  }

  const displayVariants =
    settings.wargearMode === 'best'
      ? allVariants.filter((v) => bestVariantByUnit[v.unit.id] === v.variantId)
      : allVariants;

  const result: DuelComputationResult = {
    displayVariants,
    allVariants,
    summaries,
    bestVariantByUnit,
  };

  setCachedDuels(units, settings, result);
  return result;
}

/**
 * Évalue les unités (et leurs variantes d'équipement selon settings.wargearMode)
 * contre le roster canonique de référence (1 entrée de base par unité adverse, sans biais de pondération).
 */
export function computeAllDuels(units: Dow4Unit[], settings: SimSettings): DuelComputationResult {
  const cached = getCachedDuels(units, settings);
  if (cached) return cached;

  const rawKey = makeRawDuelCacheKey(units, settings);
  const cachedRaw = rawDuelRowsCache.get(rawKey);
  if (cachedRaw) {
    rawDuelRowsCache.delete(rawKey);
    rawDuelRowsCache.set(rawKey, cachedRaw);
    return finalizeDuelComputation(cachedRaw, units, settings);
  }

  const evaluateWargear = settings.wargearMode !== 'base';
  const rawRows = computeRawDuelRows(units, settings, evaluateWargear);
  if (evaluateWargear) {
    rawDuelRowsCache.set(rawKey, rawRows);
    if (rawDuelRowsCache.size > RAW_DUEL_CACHE_MAX) {
      const oldestKey = rawDuelRowsCache.keys().next().value;
      if (oldestKey !== undefined) rawDuelRowsCache.delete(oldestKey);
    }
  }
  return finalizeDuelComputation(rawRows, units, settings);
}

export { TIER_ORDER };

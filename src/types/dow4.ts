export type FactionId = 'space-marines' | 'orks' | 'necrons' | 'adeptus-mechanicus';

export type ArmourType = 'Infantry' | 'Heavy infantry' | 'Vehicle' | 'Monster';

export type WeaponTargetType = ArmourType | 'Hero' | 'Structure';

export type UnitSize = 'Small' | 'Regular' | 'Big';

export type Lang = 'fr' | 'en';

export type DuelScalingMethod = 'cost-lcm' | 'cost-approx' | 'pop-lcm' | 'pop-cap' | '1v1';

export type TierGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export type UsageKey =
  | 'antiInfantry'
  | 'antiHeavy'
  | 'antiVehicle'
  | 'frontline'
  | 'ranged'
  | 'mobility';

export interface WeaponProfile {
  name: string;
  kind: 'ranged' | 'melee' | 'charge' | 'other';
  count: number;
  pen: number;
  range: number;
  dps: number;
  movingMult: number;
  shootIntoMeleeMult: number;
  splashRadius: number;
  hasBlast: boolean;
  perModelHit?: boolean;
  isAbility?: boolean;
  armourShred?: number;
  hitChance: { Small: number; Regular: number; Big: number } | null;
  isCharge: boolean;
  mults: Partial<Record<WeaponTargetType, number>>;
}

export type WargearCategory = 'weapon' | 'squad_size' | 'defense' | 'mobility' | 'active' | 'passive';

export interface WargearComponentRef {
  idx: number;
  slots: number;
}

export interface WargearOption {
  name: string;
  req: number;
  pow: number;
  dom: number;
  hpBonus: number;
  armBonus: number;
  rangedByArmour: number[] | null;
  meleeByArmour: number[] | null;
  range?: number;
  /** Nombre max d'emplacements achetables pour une arme par figurine (ex. 3 sur Spectres Canoptek, 2 sur Boyz Alpagueurs). */
  maxSlots?: number;
  /** Vrai si l'arme remplace l'armement de toute l'escouade (et s'adapte donc aux figurines ajoutées par Effectif). */
  wholeSquadSwap?: boolean;
  /** Nombre exact de figurines ajoutées (utile pour les combinaisons Boss Nob + Mobbin' Up). */
  modelsBonus?: number;
  /** Niveau de vétérance minimal requis pour débloquer cet équipement (ex. Orks : Boss Nob niv. 1, Mobbin' Up I niv. 3, Mobbin' Up II niv. 6). */
  minVetLevel?: number;
  /** Présent sur les variantes synthétiques combinées (ex. Transdimensional Beamer ×3 + Undying Legions I). */
  combinedFrom?: WargearComponentRef[];
  category?: WargearCategory;
  iconSprite?: string;
  iconPath?: string;
  descFr?: string;
  descEn?: string;
  cooldownSec?: number | null;
  durationSec?: number | null;
  installTimeSec?: number | null;
}

export interface Dow4Unit {
  id: string;
  slug: string;
  name: string;
  faction: FactionId;
  kind: 'unit' | 'commander';
  role: string;
  armourType: ArmourType;
  tierBuilding: string;
  req: number;
  pow: number;
  dom: number;
  waaaghReq: number;
  hasSkirmish: boolean;
  buildTime: number;
  models: number;
  hp: number;
  armour: number;
  speed: number;
  chargeSpeed: number;
  rangedDps: number;
  meleeDps: number;
  range: number;
  pop: number;
  upkeep: number;
  powerLevel: number;
  aoc: number;
  regenModelSec: number | null;
  regenHpSec: number;
  invSave: number;
  size: UnitSize;
  meleeSpecialist: boolean;
  canCover: boolean;
  reinforceCost: number;
  reinforceTime: number;
  reinforceRes: 'Requisition' | 'Power' | 'Dominion' | null;
  rangedByArmour: number[] | null;
  meleeByArmour: number[] | null;
  weapons: WeaponProfile[];
  wargear: WargearOption[];
}

export interface SimSettings {
  wargearMode: WargearDisplayMode; // 'base' | 'best' | 'all'
  veterancyLevel: number;     // Niveau de vétérance / XP (0 à 10) : +10 % PV / niv. (toutes factions) + +5 % DPS / niv. (Space Marines)
  useFactionTechs: boolean;   // Active les technologies d'amélioration de faction (recherches de bâtiment)
  disabledTechIds: string[];  // IDs de technologies désactivées individuellement
  powerWeight: number;      // Requisition per 1 Power (default 15)
  dominionWeight: number;   // Requisition per 1 Dominion (default 20)
  upkeepMinutes: number;    // Upkeep horizon in minutes (default 0)
  includeReinforce: boolean;// Active le renforcement / réparation en cours de duel (coût cumulé inclus dans l'écart)
  popCap: 200 | 180;        // Plafond & repli de population : 200 (1v1/2v2) ou 180 (3v3)
  useCover: boolean;        // Cover available for eligible infantry holding position
  useFactionPassives: boolean; // Armour of Contempt & Necron Reanimation (Members return)
  useActiveAbilities: boolean; // Active la simulation périodique des capacités actives à cooldown
  startDistance: number;    // Starting duel distance (default 80)
  scope: 'all' | 'armour';  // Tiering relative to all units or same armour type
}

export interface DuelOpponentResult {
  id: string;
  margin: number;
  countA: number;
  countB: number;
}

export interface UnitDuelSummary {
  variantId: string;
  unitId: string;
  wargearIdx: number;
  wargearName: string | null;
  effectiveCost: number;
  popSlots: number;
  winRate: number;
  avgMargin: number;
  tier: TierGrade;
  vsArmour: Record<ArmourType, number | null>;
  dpsPer100Cost: Record<ArmourType, number>;
  anti: Array<{ key: UsageKey; pct: number }>;
  usagePct: Record<UsageKey, number>;
  best: DuelOpponentResult[];
  worst: DuelOpponentResult[];
  ehp: number;
}

export interface DuelTracePoint {
  t: number;
  hpA: number;
  hpB: number;
  modelsA: number;
  modelsB: number;
  dist: number;
}

export interface DetailedDuelResult {
  margin: number;
  winner: 'A' | 'B' | 'draw';
  duration: number;
  survivingHpPctA: number;
  survivingHpPctB: number;
  countA: number;
  countB: number;
  strategyA: 'hold' | 'charge' | 'kite';
  strategyB: 'hold' | 'charge' | 'kite';
  damageDealtA: number;
  damageDealtB: number;
  reanimatedA: number;
  reanimatedB: number;
  reinforcedA: number;
  reinforcedB: number;
  abilityCastsA: number;
  abilityCastsB: number;
  method: DuelScalingMethod;
  initialCostA: number;
  initialCostB: number;
  reinforceCostA: number;
  reinforceCostB: number;
  totalCostA: number;
  totalCostB: number;
  costGapPct: number;
  usedPopFallback?: boolean;
  trace: DuelTracePoint[];
}

/* ---------- Équipements (Wargear) & Variantes ---------- */

export type WargearDisplayMode = 'base' | 'best' | 'all';

export interface UnitLoadout {
  unitId: string;
  /** Index dans unit.wargear, ou -1 pour l'équipement de base */
  wargearIdx: number;
}

export interface UnitVariant {
  /** Clé unique : unit.id (base) ou `${unit.id}::wg${wargearIdx}` */
  variantId: string;
  unit: Dow4Unit;
  wargearIdx: number;
  wargearName: string | null;
  effectiveModels: number;
  effectiveHp: number;
  effectiveArmour: number;
  effectiveRangedDps: number;
  effectiveMeleeDps: number;
  effectiveReq: number;
  effectivePow: number;
  effectiveDom: number;
  isBestForUnit?: boolean;
}

/* ---------- Technologies d'amélioration de faction (recherches de bâtiment) ---------- */

export interface FactionTechEffect {
  /** Slugs des unités ciblées (si omis, filtre sur armourTypes ou toute la faction) */
  unitSlugs?: string[];
  armourTypes?: ArmourType[];
  hpBonus?: number;
  hpMult?: number;
  armBonus?: number;
  invSaveBonus?: number;
  rangedDpsMult?: number;
  meleeDpsMult?: number;
  regenHpSecBonus?: number;
  /** Bonus de pénétration d'armure (ex. Monster Hunterz +4 PA) */
  penBonus?: number;
  /** Multiplicateur de dégâts de mêlée subis (ex. Not One Backwards Step ×0.85) */
  meleeTakenMult?: number;
  /** Multiplicateur de dégâts de zone/blast subis (ex. Superior Necrodermis ×0.75) */
  splashTakenMult?: number;
  /** Multiplicateur de dégâts infligés sous couvert (ex. Bulwark Imperative ×1.25) */
  coverDpsMult?: number;
  /** Multiplicateur d'Armure du Mépris (ex. Burning Hatred ×1.5) */
  aocMult?: number;
  /** Multiplicateur du coût de production de base (ex. Beast Snagga Teef / Extra Teef ×0.75) */
  costMult?: number;
  /** Multiplicateur du coût d'entretien (ex. Autosermon of Deployment ×0.8) */
  upkeepMult?: number;
  /** Niveau de vétérance minimum dès la production (ex. Armoured Wrath, Undying Legions, Enhanced Bionics) */
  minVetLevel?: number;
}

export interface FactionTech {
  id: string;
  faction: FactionId;
  nameFr: string;
  nameEn: string;
  building: string;
  /** Dans DoW4, les recherches coûtent 0 ressource et uniquement du temps */
  researchTimeSec: number;
  descFr: string;
  descEn: string;
  verified: boolean;
  effects: FactionTechEffect[];
}

export interface ResolvedTechMods {
  hpBonus: number;
  hpMult: number;
  armBonus: number;
  invSaveBonus: number;
  rangedDpsMult: number;
  meleeDpsMult: number;
  regenHpSecBonus: number;
  penBonus: number;
  meleeTakenMult: number;
  splashTakenMult: number;
  coverDpsMult: number;
  aocMult: number;
  costMult: number;
  upkeepMult: number;
  minVetLevel: number;
  appliedTechIds: string[];
}

/* ---------- Compositions d'armée & Classement Elo ---------- */

export type ArmyFrame = 'budget' | 'pop';

export interface ArmySlot {
  unitId: string;
  count: number;
  /** Index dans unit.wargear, ou -1 / omis pour l'équipement de base */
  wargearIdx?: number;
  /** Niveau de vétérance spécifique à cet emplacement (0..10), surcharge celui de l'armée */
  veterancyLevel?: number;
  /** Liste combinatoire d'IDs de technologies actives spécifiquement pour cet emplacement */
  enabledTechIds?: string[];
}

export interface ArmyComposition {
  id: string;
  name?: string;
  faction: FactionId;
  slots: ArmySlot[];
  /** Niveau de vétérance par défaut de cette armée (0..10) */
  veterancyLevel?: number;
  /** Liste combinatoire d'IDs de technologies de faction actives pour cette armée */
  enabledTechIds?: string[];
}

export interface ArmyConstraints {
  frame: ArmyFrame;
  /** Budget maximal en Réquisition équivalente (utilisé si frame === 'budget') */
  maxBudget: number;
  /** Limite de population du mode de jeu (200 en 1v1/2v2, 180 en 3v3) */
  popCap: 200 | 180;
  /** Nombre maximal de Commandants autorisés par armée (1 par défaut dans DoW4) */
  maxCommanders: number;
  /** Plafond optionnel d'exemplaires identiques d'une même unité */
  maxCopiesPerUnit?: number;
}

export interface ArmyValidation {
  valid: boolean;
  errors: string[];
  totalCost: number;
  totalPop: number;
  totalReq: number;
  totalPow: number;
  totalDom: number;
  maxWaaaghReq: number;
  commanderCount: number;
  squadCount: number;
}

export interface ArmyRoleBreakdown {
  armourCostShare: Record<ArmourType, number>;
  rangedCostShare: number;
  meleeCostShare: number;
  totalEhp: number;
  totalRangedDps: number;
  totalMeleeDps: number;
}

export interface ArmyBattleTracePoint {
  t: number;
  survivingCostA: number;
  survivingCostB: number;
  hpPctA: number;
  hpPctB: number;
  aliveSquadsA: number;
  aliveSquadsB: number;
  slotHpPctA?: number[];
  slotHpPctB?: number[];
}

export interface ArmyBattleSlotReport {
  unitId: string;
  wargearIdx: number;
  initialCount: number;
  survivingHpPct: number;
  damageDealt: number;
  abilityCasts?: number;
  eliminatedAt: number | null;
  veterancyLevel?: number;
  appliedTechIds?: string[];
  /** Figurines remplacées par renforcement payant pendant la bataille */
  reinforcedModels?: number;
}

export interface ArmyBattleResult {
  winner: 'A' | 'B' | 'draw';
  margin: number;
  duration: number;
  initialCostA: number;
  initialCostB: number;
  survivingCostA: number;
  survivingCostB: number;
  /** Coût cumulé des renforcements en combat (non inclus dans initialCost) */
  reinforceCostA: number;
  reinforceCostB: number;
  slotsA: ArmyBattleSlotReport[];
  slotsB: ArmyBattleSlotReport[];
  trace: ArmyBattleTracePoint[];
}

export interface ArmyPoolEntry {
  id: string;
  key: string;
  faction: FactionId;
  slots: ArmySlot[];
  elo: number;
  games: number;
  wins: number;
  losses: number;
  draws: number;
  totalCost: number;
  totalPop: number;
}

export interface FactionMetaRanking {
  faction: FactionId;
  elo: number;
  bestCompId: string | null;
  bestVs: Array<{ faction: FactionId; margin: number }>;
  worstVs: Array<{ faction: FactionId; margin: number }>;
}

export interface ArmyCompsPool {
  version: number;
  frame: ArmyFrame;
  budget: number;
  popCap: 200 | 180;
  updatedAt: string;
  unitFingerprint: string;
  entries: ArmyPoolEntry[];
  factionMatrix: Partial<Record<FactionId, Partial<Record<FactionId, number>>>>;
}

export type FactionId = 'space-marines' | 'orks' | 'necrons' | 'adeptus-mechanicus';

export type ArmourType = 'Infantry' | 'Heavy infantry' | 'Vehicle' | 'Monster' | 'Hero';

export type UnitSize = 'Small' | 'Regular' | 'Big';

export type Lang = 'fr' | 'en';

export type DuelMode = 'cost' | 'pop';

export type TierGrade = 'S' | 'A' | 'B' | 'C' | 'D' | 'F';

export type UsageKey =
  | 'antiInfantry'
  | 'antiHeavy'
  | 'antiVehicle'
  | 'antiMonster'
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
  mults: Partial<Record<ArmourType | 'Structure', number>>;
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
  mode: DuelMode;
  powerWeight: number;      // Requisition per 1 Power (default 15)
  dominionWeight: number;   // Requisition per 1 Dominion (default 20)
  upkeepMinutes: number;    // Upkeep horizon in minutes (default 0)
  includeReinforce: boolean;// Factor 1 full squad reinforcement cost into effective cost
  popCap: 200 | 180;        // 200 (1v1/2v2) or 180 (3v3)
  useCover: boolean;        // Cover available for eligible infantry holding position
  useFactionPassives: boolean; // Armour of Contempt & Necron Reanimation (Members return)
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
  unitId: string;
  effectiveCost: number;
  popSlots: number;
  winRate: number;
  avgMargin: number;
  efficiency: number; // winRate relative to cost/pop
  tier: TierGrade;
  vsArmour: Record<ArmourType, number | null>;
  dpsPer100Cost: Record<ArmourType, number>;
  isRangedPrimary: boolean;
  anti: Array<{ key: UsageKey; pct: number }>;
  usagePct: Record<UsageKey, number>;
  best: DuelOpponentResult[];
  worst: DuelOpponentResult[];
  ehp: number;
  excludedReason?: string;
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
  trace: DuelTracePoint[];
}

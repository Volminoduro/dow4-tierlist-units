import type { Dow4Unit, WeaponTargetType } from '../types/dow4';

export interface ActiveAbilitySpec {
  id: string;
  nameFr: string;
  nameEn: string;
  /** 'innate' = capacité de base issue des armes isAbility du jeu ; 'wargear' = débloquée par un équipement */
  source: 'innate' | 'wargear';
  /** Temps de recharge en secondes */
  cooldownSec: number;
  /** Délai initial avant la 1re activation en secondes */
  initialCooldownSec: number;
  /** Durée d'effet (buff / debuff / barrage) en secondes (0 si dégât instantané) */
  durationSec: number;
  /** Portée maximale d'activation (Infinity si auto-buff ou soin) */
  range: number;

  /* --- Effet de dégâts instantanés (salve / pouvoir / mine / grenade) --- */
  burstDmg?: number;
  pen?: number;
  splashRadius?: number;
  hasBlast?: boolean;
  perModelHit?: boolean;
  negatesCover?: boolean;
  hitChance?: { Small: number; Regular: number; Big: number } | null;
  mults?: Partial<Record<WeaponTargetType, number>>;

  /* --- Effets de buff / debuff temporaires (pendant durationSec) --- */
  dpsMult?: number;
  rangedDpsMult?: number;
  meleeDpsMult?: number;
  penBonus?: number;
  armBonus?: number;
  /** Multiplicateur de dégâts à distance subis (ex. 0.2 pour Telekine Dome / Chronometron) */
  rangedTakenMult?: number;
  /** Multiplicateur de dégâts infligés par la cible ennemie (ex. 0.75 pour Ferocious Roar) */
  enemyDpsMult?: number;
  /** Réduction temporaire d'armure de la cible (ex. 4 pour Channel Aeonstave) */
  armourShred?: number;
  /** En combat d'armées, applique aussi le buff de dégâts aux alliés proches */
  auraAllies?: boolean;

  /* --- Soin / mobilité --- */
  /** Pourcentage des PV max restaurés (déclenché si PV < 65 %) */
  healPct?: number;
  /** Saut / charge instantanée en mêlée (si hors mêlée et à portée) */
  leapToMelee?: boolean;
  /** Repositionnement arrière (ex. Dimensional Sanctum) */
  kiteBackDist?: number;
}

/**
 * Capacités actives innées issues des armes `isAbility: true` extraites des fichiers du jeu
 * (`src/data/dow4Units.ts`), complétées par leurs cooldowns et profils de salve.
 */
const INNATE_ABILITIES_BY_SLUG: Record<string, ActiveAbilitySpec[]> = {
  captain: [
    {
      id: 'ab_captain_bolt_sniper',
      nameFr: 'Tir de précision Bolter',
      nameEn: 'Bolt Sniper',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 2,
      durationSec: 0,
      range: 70,
      burstDmg: 180,
      pen: 4,
      mults: { Infantry: 1.25, 'Heavy infantry': 1.15, Hero: 1.3 },
    },
  ],
  'invictor-tactical-warsuit': [
    {
      id: 'ab_invictor_fragstorm',
      nameFr: 'Lance-grenades Fragstorm',
      nameEn: 'Fragstorm Grenade Launcher',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 4,
      durationSec: 0,
      range: 45,
      burstDmg: 160,
      pen: 3,
      splashRadius: 14,
      hasBlast: true,
      hitChance: { Small: 0.7, Regular: 0.9, Big: 0.95 },
    },
  ],
  'redemptor-dreadnought': [
    {
      id: 'ab_redemptor_fragstorm',
      nameFr: 'Lance-grenades Fragstorm',
      nameEn: 'Fragstorm Grenade Launcher',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 5,
      durationSec: 0,
      range: 55,
      burstDmg: 220,
      pen: 7,
      splashRadius: 5,
      hasBlast: true,
      mults: { Infantry: 1, 'Heavy infantry': 1, Vehicle: 2, Monster: 2 },
    },
  ],
  'repulsor-executioner': [
    {
      id: 'ab_repulsor_macro_plasma',
      nameFr: 'Surcharge Macro-incinérateur à Plasma',
      nameEn: 'Macro Plasma Incinerator',
      source: 'innate',
      cooldownSec: 30,
      initialCooldownSec: 6,
      durationSec: 0,
      range: 65,
      burstDmg: 340,
      pen: 10,
      splashRadius: 12,
      hasBlast: true,
      mults: { Infantry: 1, 'Heavy infantry': 1.3, Vehicle: 2, Monster: 2 },
    },
    {
      id: 'ab_repulsor_fragstorm',
      nameFr: 'Lance-grenades Fragstorm (×2)',
      nameEn: 'Fragstorm Grenade Launcher',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 4,
      durationSec: 0,
      range: 55,
      burstDmg: 180,
      pen: 6,
      splashRadius: 6,
      hasBlast: true,
    },
  ],
  warboss: [
    {
      id: 'ab_warboss_throw_bombs',
      nameFr: 'Lancer de bombes',
      nameEn: 'Throw Bombs',
      source: 'innate',
      cooldownSec: 30,
      initialCooldownSec: 4,
      durationSec: 0,
      range: 70,
      burstDmg: 220,
      pen: 8,
      splashRadius: 5,
      hasBlast: true,
      negatesCover: true,
    },
  ],
  chronomancer: [
    {
      id: 'ab_chronomancer_aeonstave',
      nameFr: 'Canalisation du Sceptre Éon',
      nameEn: 'Channel Aeonstave',
      source: 'innate',
      cooldownSec: 20,
      initialCooldownSec: 3,
      durationSec: 6,
      range: 40,
      burstDmg: 190,
      pen: 7,
      armourShred: 4,
    },
  ],
  'kastelan-robot-maniple': [
    {
      id: 'ab_kastelan_phosphor_barrage',
      nameFr: 'Salve Éclateur à Phosphore',
      nameEn: 'Phosphor Blaster',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 4,
      durationSec: 0,
      range: 55,
      // 34 DPS × 8 s de protocole tiré du profil arme isAbility du jeu
      burstDmg: 272,
      pen: 7,
    },
  ],
  'skorpius-disintegrator': [
    {
      id: 'ab_skorpius_disruptor_missile',
      nameFr: 'Lance-missiles Disrupteurs',
      nameEn: 'Disruptor Missile Launcher',
      source: 'innate',
      cooldownSec: 30,
      initialCooldownSec: 6,
      durationSec: 0,
      range: 70,
      burstDmg: 260,
      pen: 8,
      splashRadius: 6,
      hasBlast: true,
      hitChance: { Small: 1, Regular: 0.6, Big: 0.9 },
      mults: { Infantry: 1, 'Heavy infantry': 1.5, Vehicle: 2.5, Monster: 2.5 },
    },
  ],
  'knight-castellan': [
    {
      id: 'ab_castellan_supercharge_plasma',
      nameFr: 'Surcharge Décimateur à Plasma',
      nameEn: 'Supercharge Plasma Decimator',
      source: 'innate',
      cooldownSec: 25,
      initialCooldownSec: 4,
      durationSec: 0,
      range: 65,
      burstDmg: 400,
      pen: 10,
      splashRadius: 10,
      hasBlast: true,
    },
    {
      id: 'ab_castellan_shieldbreaker',
      nameFr: 'Missiles Brise-Bouclier',
      nameEn: 'Shieldbreaker Missiles',
      source: 'innate',
      cooldownSec: 90,
      initialCooldownSec: 12,
      durationSec: 0,
      range: 150,
      burstDmg: 900,
      pen: 10,
      splashRadius: 10,
      hasBlast: true,
    },
  ],
};

/**
 * Capacités actives à cooldown débloquées par un équipement (wargear).
 * Clé = nom exact de l'équipement en minuscules.
 */
const WARGEAR_ACTIVE_ABILITIES: Record<string, ActiveAbilitySpec> = {
  'auxiliary grenade launcher': {
    id: 'wg_aux_grenade_launcher',
    nameFr: 'Lance-grenades auxiliaire',
    nameEn: 'Auxiliary Grenade Launcher',
    source: 'wargear',
    cooldownSec: 5,
    initialCooldownSec: 2,
    durationSec: 0,
    range: 50,
    burstDmg: 75,
    pen: 8,
    splashRadius: 5,
    hasBlast: true,
    mults: { Infantry: 1, 'Heavy infantry': 1.15, Vehicle: 1.8, Monster: 1.5 },
  },
  'jump packs': {
    id: 'wg_jump_packs',
    nameFr: 'Saut d’assaut (Réacteurs dorsaux)',
    nameEn: 'Jump Packs Assault',
    source: 'wargear',
    cooldownSec: 25,
    initialCooldownSec: 1,
    durationSec: 0,
    range: 45,
    burstDmg: 80,
    pen: 2,
    splashRadius: 6,
    hasBlast: true,
    leapToMelee: true,
  },
  'haywire mine': {
    id: 'wg_haywire_mine',
    nameFr: 'Mine Haywire',
    nameEn: 'Haywire Mine',
    source: 'wargear',
    cooldownSec: 60,
    initialCooldownSec: 3,
    durationSec: 0,
    range: 25,
    burstDmg: 320,
    pen: 9,
    splashRadius: 6,
    hasBlast: true,
    mults: { Infantry: 0.9, 'Heavy infantry': 1.1, Vehicle: 2, Monster: 1.5 },
  },
  'strike from the shadows': {
    id: 'wg_strike_from_shadows',
    nameFr: 'Frappe des Ombres',
    nameEn: 'Strike from the Shadows',
    source: 'wargear',
    cooldownSec: 30,
    initialCooldownSec: 1,
    durationSec: 6,
    range: 55,
    dpsMult: 1.35,
  },
  'catechism of fire': {
    id: 'wg_catechism_of_fire',
    nameFr: 'Catéchisme du Feu',
    nameEn: 'Catechism of Fire',
    source: 'wargear',
    cooldownSec: 20,
    initialCooldownSec: 2,
    durationSec: 10,
    range: Number.POSITIVE_INFINITY,
    rangedDpsMult: 1.25,
    auraAllies: true,
  },
  'canticle of hate': {
    id: 'wg_canticle_of_hate',
    nameFr: 'Cantique de la Haine',
    nameEn: 'Canticle of Hate',
    source: 'wargear',
    cooldownSec: 20,
    initialCooldownSec: 2,
    durationSec: 10,
    range: Number.POSITIVE_INFINITY,
    meleeDpsMult: 1.25,
    auraAllies: true,
  },
  'recitation of focus': {
    id: 'wg_recitation_of_focus',
    nameFr: 'Récitation de Concentration',
    nameEn: 'Recitation of Focus',
    source: 'wargear',
    cooldownSec: 20,
    initialCooldownSec: 2,
    durationSec: 10,
    range: Number.POSITIVE_INFINITY,
    rangedDpsMult: 1.25,
    penBonus: 1,
    auraAllies: true,
  },
  'hammer of wrath': {
    id: 'wg_hammer_of_wrath',
    nameFr: 'Marteau de Fureur',
    nameEn: 'Hammer of Wrath',
    source: 'wargear',
    cooldownSec: 30,
    initialCooldownSec: 2,
    durationSec: 0,
    range: 40,
    burstDmg: 220,
    pen: 5,
    splashRadius: 6,
    hasBlast: true,
    leapToMelee: true,
  },
  "emperor's wrath": {
    id: 'wg_emperors_wrath',
    nameFr: 'Colère de l’Empereur',
    nameEn: "Emperor's Wrath",
    source: 'wargear',
    cooldownSec: 10,
    initialCooldownSec: 2,
    durationSec: 0,
    range: 45,
    burstDmg: 210,
    pen: 8,
    splashRadius: 10,
    hasBlast: true,
  },
  'telekine dome': {
    id: 'wg_telekine_dome',
    nameFr: 'Dôme Télékinétique',
    nameEn: 'Telekine Dome',
    source: 'wargear',
    cooldownSec: 10,
    initialCooldownSec: 1,
    durationSec: 5,
    range: Number.POSITIVE_INFINITY,
    rangedTakenMult: 0.2,
  },
  'fury of the ancients': {
    id: 'wg_fury_of_ancients',
    nameFr: 'Fureur des Anciens',
    nameEn: 'Fury of the Ancients',
    source: 'wargear',
    cooldownSec: 10,
    initialCooldownSec: 2,
    durationSec: 0,
    range: 50,
    burstDmg: 240,
    pen: 7,
    splashRadius: 10,
    hasBlast: true,
  },
  'might of heroes': {
    id: 'wg_might_of_heroes',
    nameFr: 'Puissance des Héros',
    nameEn: 'Might of Heroes',
    source: 'wargear',
    cooldownSec: 15,
    initialCooldownSec: 2,
    durationSec: 8,
    range: Number.POSITIVE_INFINITY,
    dpsMult: 1.3,
    penBonus: 2,
    armBonus: 2,
  },
  'ferocious roar': {
    id: 'wg_ferocious_roar',
    nameFr: 'Rugissement Féroce',
    nameEn: 'Ferocious Roar',
    source: 'wargear',
    cooldownSec: 15,
    initialCooldownSec: 2,
    durationSec: 8,
    range: 35,
    enemyDpsMult: 0.75,
  },
  "'ere we go!": {
    id: 'wg_ere_we_go',
    nameFr: 'On y va !',
    nameEn: "'Ere We Go!",
    source: 'wargear',
    cooldownSec: 25,
    initialCooldownSec: 2,
    durationSec: 8,
    range: 40,
    meleeDpsMult: 1.3,
    leapToMelee: true,
  },
  'flashy stikkbombz': {
    id: 'wg_flashy_stikkbombz',
    nameFr: 'Kikoup’ Bombes Tape-à-l’œil',
    nameEn: 'Flashy Stikkbombz',
    source: 'wargear',
    cooldownSec: 30,
    initialCooldownSec: 3,
    durationSec: 0,
    range: 55,
    burstDmg: 280,
    pen: 8,
    splashRadius: 8,
    hasBlast: true,
    negatesCover: true,
  },
  chronometron: {
    id: 'wg_chronometron',
    nameFr: 'Chronométron',
    nameEn: 'Chronometron',
    source: 'wargear',
    cooldownSec: 20,
    initialCooldownSec: 2,
    durationSec: 5,
    range: 45,
    rangedTakenMult: 0.25,
    enemyDpsMult: 0.75,
  },
  'dimensional sanctum': {
    id: 'wg_dimensional_sanctum',
    nameFr: 'Sanctuaire Dimensionnel',
    nameEn: 'Dimensional Sanctum',
    source: 'wargear',
    cooldownSec: 20,
    initialCooldownSec: 4,
    durationSec: 0,
    range: Number.POSITIVE_INFINITY,
    kiteBackDist: 25,
  },
  'self-repair mechanisms': {
    id: 'wg_self_repair',
    nameFr: 'Mécanismes d’Auto-réparation',
    nameEn: 'Self-Repair Mechanisms',
    source: 'wargear',
    cooldownSec: 100,
    initialCooldownSec: 0,
    durationSec: 0,
    range: Number.POSITIVE_INFINITY,
    healPct: 0.45,
  },
  'voltagheist shock': {
    id: 'wg_voltagheist_shock',
    nameFr: 'Décharge Voltagheist',
    nameEn: 'Voltagheist Shock',
    source: 'wargear',
    cooldownSec: 80,
    initialCooldownSec: 3,
    durationSec: 5,
    range: 25,
    burstDmg: 260,
    pen: 8,
    splashRadius: 8,
    hasBlast: true,
    mults: { Infantry: 1, 'Heavy infantry': 1.2, Vehicle: 2, Monster: 1.5 },
    enemyDpsMult: 0.8,
  },
};

/** Retourne vrai si l'équipement débloque une capacité active ou passive simulée (ex. Helix Gauntlet). */
export function hasSimulatedWargearAbility(wgName: string): boolean {
  const key = wgName.trim().toLowerCase();
  if (key === 'helix gauntlet' || key in WARGEAR_ACTIVE_ABILITIES) return true;
  if (key.includes(' + ')) {
    return key.split(' + ').some((part) => {
      const clean = part.replace(/\s*×\d+$/, '').trim();
      return clean === 'helix gauntlet' || clean in WARGEAR_ACTIVE_ABILITIES;
    });
  }
  return false;
}

/** Retourne l'intervalle de régénération de figurine gratuit apporté par un équipement (ex. Helix Gauntlet = 9 s). */
export function getWargearRegenModelSec(wgName: string | null | undefined): number | null {
  if (!wgName) return null;
  const key = wgName.trim().toLowerCase();
  if (key === 'helix gauntlet' || key.includes('helix gauntlet')) return 9;
  return null;
}

/**
 * Retourne la liste des capacités actives à cooldown disponibles pour une unité + équipement donné.
 */
export function getUnitActiveAbilities(u: Dow4Unit, wargearIdx = -1): ActiveAbilitySpec[] {
  const list: ActiveAbilitySpec[] = [];
  const seen = new Set<string>();
  const pushUnique = (ab: ActiveAbilitySpec) => {
    if (seen.has(ab.id)) return;
    seen.add(ab.id);
    list.push(ab);
  };

  const innate = INNATE_ABILITIES_BY_SLUG[u.slug];
  if (innate) {
    for (const ab of innate) pushUnique(ab);
  }
  if (wargearIdx >= 0 && wargearIdx < u.wargear.length) {
    const wg = u.wargear[wargearIdx];
    const parts =
      wg.combinedFrom && wg.combinedFrom.length > 0
        ? wg.combinedFrom
            .map((r) => u.wargear[r.idx]?.name)
            .filter((n): n is string => Boolean(n))
        : [wg.name];
    for (const name of parts) {
      const wgAb = WARGEAR_ACTIVE_ABILITIES[name.trim().toLowerCase()];
      if (wgAb) pushUnique(wgAb);
    }
  }
  return list;
}

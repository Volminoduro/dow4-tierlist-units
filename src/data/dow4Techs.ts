import type { Dow4Unit, FactionId, FactionTech, ResolvedTechMods, SimSettings } from '../types/dow4';

/**
 * Catalogue complet des 34 technologies de combat / coût vérifiées (Patch 1.0.3)
 * pour les 4 factions de Warhammer 40,000: Dawn of War IV.
 *
 * Dans DoW4, toutes les recherches de bâtiment coûtent 0 ressource (temps seul : 60–180 s)
 * et leurs bonus se cumulent avec l'équipement (wargear) équipé sur l'escouade.
 */
export const FACTION_TECHS: FactionTech[] = [
  /* ===================== SPACE MARINES (11) ===================== */
  {
    id: 'sm_enhanced_physiology',
    faction: 'space-marines',
    nameFr: 'Physiologie améliorée',
    nameEn: 'Enhanced Physiology',
    building: 'Chapel Barracks',
    researchTimeSec: 60,
    descFr: '+1 Armure sur Infiltrator Squad, +2 Armure sur Intercessor Squad.',
    descEn: '+1 Armour on Infiltrator Squad, +2 Armour on Intercessor Squad.',
    verified: true,
    effects: [
      { unitSlugs: ['infiltrator-squad'], armBonus: 1 },
      { unitSlugs: ['intercessor-squad'], armBonus: 2 },
    ],
  },
  {
    id: 'sm_not_one_backwards_step',
    faction: 'space-marines',
    nameFr: 'Pas un pas en arrière',
    nameEn: 'Not One Backwards Step',
    building: 'Strategium',
    researchTimeSec: 90,
    descFr: '-15 % dégâts de mêlée subis par toutes les unités Space Marines.',
    descEn: '-15% melee damage taken for all Space Marine units.',
    verified: true,
    effects: [{ meleeTakenMult: 0.85 }],
  },
  {
    id: 'sm_burning_hatred',
    faction: 'space-marines',
    nameFr: 'Haine ardente',
    nameEn: 'Burning Hatred',
    building: 'Sanctum',
    researchTimeSec: 150,
    descFr: '+50 % d’Armure du Mépris pour l’infanterie et les Outriders.',
    descEn: '+50% Armour of Contempt gain for infantry and Outriders.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'assault-intercessor-squad',
          'bladeguard-veteran-squad',
          'eliminator-squad',
          'eradicator-squad',
          'infiltrator-squad',
          'intercessor-squad',
          'outrider-squad',
          'terminator-squad',
        ],
        aocMult: 1.5,
      },
    ],
  },
  {
    id: 'sm_armoured_wrath',
    faction: 'space-marines',
    nameFr: 'Colère blindée',
    nameEn: 'Armoured Wrath',
    building: 'Armoury',
    researchTimeSec: 150,
    descFr: 'Les unités de l’Armoury démarrent au niveau de vétérance 1.',
    descEn: 'Units produced from Armouries start at Veterancy Level 1.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'redemptor-dreadnought',
          'outrider-squad',
          'gladiator-reaper',
          'repulsor-executioner',
        ],
        minVetLevel: 1,
      },
    ],
  },
  {
    id: 'sm_battle_drill_recall',
    faction: 'space-marines',
    nameFr: 'Rappel de manœuvre',
    nameEn: 'Battle Drill Recall',
    building: 'Strategium',
    researchTimeSec: 150,
    descFr: 'Les unités de Chapel Barracks et Sanctum démarrent au niveau de vétérance 1.',
    descEn: 'Units from Chapel Barracks and Sanctums start at Veterancy Level 1.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'infiltrator-squad',
          'intercessor-squad',
          'assault-intercessor-squad',
          'eliminator-squad',
          'invictor-tactical-warsuit',
          'bladeguard-veteran-squad',
          'eradicator-squad',
          'terminator-squad',
        ],
        minVetLevel: 1,
      },
    ],
  },
  {
    id: 'sm_ancient_fury',
    faction: 'space-marines',
    nameFr: 'Fureur ancienne',
    nameEn: 'Ancient Fury',
    building: 'Armoury',
    researchTimeSec: 180,
    descFr: '+15 % PV max pour Redemptor Dreadnought et Invictor Tactical Warsuit.',
    descEn: '+15% max HP for Redemptor Dreadnought and Invictor Tactical Warsuit.',
    verified: true,
    effects: [
      {
        unitSlugs: ['redemptor-dreadnought', 'invictor-tactical-warsuit'],
        hpMult: 1.15,
      },
    ],
  },
  {
    id: 'sm_armoured_spearhead',
    faction: 'space-marines',
    nameFr: 'Fer de lance blindé',
    nameEn: 'Armoured Spearhead',
    building: 'Armoury',
    researchTimeSec: 180,
    descFr: '+15 % sauvegarde invulnérable sur Redemptor Dreadnought, Gladiator Reaper et Repulsor Executioner.',
    descEn: '+15% Invulnerable save for Redemptor Dreadnought, Gladiator Reaper, and Repulsor Executioner.',
    verified: true,
    effects: [
      {
        unitSlugs: ['redemptor-dreadnought', 'gladiator-reaper', 'repulsor-executioner'],
        invSaveBonus: 0.15,
      },
    ],
  },
  {
    id: 'sm_devastating_charge',
    faction: 'space-marines',
    nameFr: 'Charge dévastatrice',
    nameEn: 'Devastating Charge',
    building: 'Armoury',
    researchTimeSec: 180,
    descFr: '+20 % dégâts de mêlée pour Outrider Squad.',
    descEn: '+20% melee weapon damage for Outrider Squad.',
    verified: true,
    effects: [{ unitSlugs: ['outrider-squad'], meleeDpsMult: 1.2 }],
  },
  {
    id: 'sm_guerilla_tactics',
    faction: 'space-marines',
    nameFr: 'Tactiques de guérilla',
    nameEn: 'Guerilla Tactics',
    building: 'Chapel Barracks',
    researchTimeSec: 180,
    descFr: '+10 % PV max pour Eliminator Squad, Infiltrator Squad et Invictor Tactical Warsuit.',
    descEn: '+10% max HP for Eliminator Squad, Infiltrator Squad, and Invictor Tactical Warsuit.',
    verified: true,
    effects: [
      {
        unitSlugs: ['eliminator-squad', 'infiltrator-squad', 'invictor-tactical-warsuit'],
        hpMult: 1.1,
      },
    ],
  },
  {
    id: 'sm_reinforced_bulwarks',
    faction: 'space-marines',
    nameFr: 'Remparts renforcés',
    nameEn: 'Reinforced Bulwarks',
    building: 'Armoury',
    researchTimeSec: 180,
    descFr: '+10 % PV max sur les véhicules Space Marines (Redemptor, Gladiator, Invictor, Outrider, Repulsor).',
    descEn: '+10% max HP for Space Marine vehicles (Redemptor, Gladiator, Invictor, Outrider, Repulsor).',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'redemptor-dreadnought',
          'gladiator-reaper',
          'invictor-tactical-warsuit',
          'outrider-squad',
          'repulsor-executioner',
        ],
        hpMult: 1.1,
      },
    ],
  },
  {
    id: 'sm_terrifying_efficiency',
    faction: 'space-marines',
    nameFr: 'Efficacité terrifiante',
    nameEn: 'Terrifying Efficiency',
    building: 'Sanctum',
    researchTimeSec: 180,
    descFr: '+15 % dégâts globaux pour les unités du Sanctum (Bladeguard, Redemptor, Eradicator, Terminator).',
    descEn: '+15% all damage for Sanctum units (Bladeguard, Redemptor, Eradicator, Terminator).',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'bladeguard-veteran-squad',
          'redemptor-dreadnought',
          'eradicator-squad',
          'terminator-squad',
        ],
        rangedDpsMult: 1.15,
        meleeDpsMult: 1.15,
      },
    ],
  },

  /* ===================== ORKS (10) ===================== */
  {
    id: 'ork_arder_armour',
    faction: 'orks',
    nameFr: 'Armure plus dure',
    nameEn: "'Arder Armour",
    building: 'Beast Snagga Hut',
    researchTimeSec: 90,
    descFr: '+1 Armure sur toute l’infanterie Ork (9 escouades).',
    descEn: '+1 Armour across all 9 Ork infantry squads.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'beast-snagga-boyz',
          'bomb-squig-horde-orks',
          'slugga-boyz',
          'flash-gitz',
          'gretchin',
          'mekboy',
          'shoota-boyz',
          'stormboyz',
          'wurrboy',
        ],
        armBonus: 1,
      },
    ],
  },
  {
    id: 'ork_ded_ard',
    faction: 'orks',
    nameFr: 'Super Kostos',
    nameEn: "Ded 'Ard",
    building: 'Boyz Fort',
    researchTimeSec: 90,
    descFr: '+2 Armure pour Slugga Boyz et Stormboyz.',
    descEn: '+2 Armour for Slugga Boyz and Stormboyz.',
    verified: true,
    effects: [{ unitSlugs: ['slugga-boyz', 'stormboyz'], armBonus: 2 }],
  },
  {
    id: 'ork_more_dakka',
    faction: 'orks',
    nameFr: 'Plus de Dakka !',
    nameEn: 'More Dakka!',
    building: 'Boyz Fort',
    researchTimeSec: 90,
    descFr: '+25 % dégâts d’armes pour Shoota Boyz et Flash Gitz.',
    descEn: '+25% weapon damage for Shoota Boyz and Flash Gitz.',
    verified: true,
    effects: [{ unitSlugs: ['shoota-boyz', 'flash-gitz'], rangedDpsMult: 1.25 }],
  },
  {
    id: 'ork_ded_choppy',
    faction: 'orks',
    nameFr: 'Super Koupant !',
    nameEn: 'Ded Choppy!',
    building: 'Mekboy Workshop',
    researchTimeSec: 120,
    descFr: '+15 % dégâts de mêlée pour toutes les unités Orks.',
    descEn: '+15% melee weapon damage for all Ork units.',
    verified: true,
    effects: [{ meleeDpsMult: 1.15 }],
  },
  {
    id: 'ork_extra_gubbinz',
    faction: 'orks',
    nameFr: 'Bricoles en rab',
    nameEn: 'Extra Gubbinz',
    building: "Scrap 'Eap",
    researchTimeSec: 120,
    descFr: '+2 Armure pour Deff Dread, Deffkoptas, Gorkanaut et Gunwagon.',
    descEn: '+2 Armour for Deff Dread, Deffkoptas, Gorkanaut, and Gunwagon.',
    verified: true,
    effects: [
      {
        unitSlugs: ['deff-dread', 'deffkoptas', 'gorkanaut', 'gunwagon'],
        armBonus: 2,
      },
    ],
  },
  {
    id: 'ork_monster_hunterz',
    faction: 'orks',
    nameFr: 'Chasseurs de monstres',
    nameEn: 'Monster Hunterz',
    building: 'Beast Snagga Hut',
    researchTimeSec: 120,
    descFr: '+4 Pénétration d’armure (PA) pour Beast Snagga Boyz et Squighog Boyz.',
    descEn: '+4 Armour Penetration for Beast Snagga Boyz and Squighog Boyz.',
    verified: true,
    effects: [{ unitSlugs: ['beast-snagga-boyz', 'squighog-boyz'], penBonus: 4 }],
  },
  {
    id: 'ork_beast_snagga_teef',
    faction: 'orks',
    nameFr: 'Dents d’Alpagueurs',
    nameEn: 'Beast Snagga Teef',
    building: 'Beast Snagga Hut',
    researchTimeSec: 150,
    descFr: '-25 % coût de production pour Beast Snagga Boyz, Bomb Squig Horde, Squighog Boyz et Wurrboy.',
    descEn: '-25% production cost for Beast Snagga Boyz, Bomb Squig Horde, Squighog Boyz, and Wurrboy.',
    verified: true,
    effects: [
      {
        unitSlugs: ['beast-snagga-boyz', 'bomb-squig-horde-orks', 'squighog-boyz', 'wurrboy'],
        costMult: 0.75,
      },
    ],
  },
  {
    id: 'ork_extra_teef',
    faction: 'orks',
    nameFr: 'Dents en rab',
    nameEn: 'Extra Teef',
    building: 'Boyz Fort',
    researchTimeSec: 150,
    descFr: '-25 % coût de production pour Flash Gitz, Meganobz et Mekboy.',
    descEn: '-25% production cost for Flash Gitz, Meganobz, and Mekboy.',
    verified: true,
    effects: [{ unitSlugs: ['flash-gitz', 'meganobz', 'mekboy'], costMult: 0.75 }],
  },
  {
    id: 'ork_skarboyz',
    faction: 'orks',
    nameFr: 'Skarboyz',
    nameEn: 'Skarboyz',
    building: 'Boyz Fort',
    researchTimeSec: 150,
    descFr: 'Slugga Boyz et Shoota Boyz démarrent au niveau de vétérance 1.',
    descEn: 'Slugga Boyz and Shoota Boyz start at Veterancy Level 1.',
    verified: true,
    effects: [{ unitSlugs: ['slugga-boyz', 'shoota-boyz'], minVetLevel: 1 }],
  },
  {
    id: 'ork_ard_case',
    faction: 'orks',
    nameFr: 'Blindage lourd',
    nameEn: "'Ard Case",
    building: "Scrap 'Eap",
    researchTimeSec: 180,
    descFr: '+30 % PV max pour Gunwagon.',
    descEn: '+30% max HP for Gunwagon.',
    verified: true,
    effects: [{ unitSlugs: ['gunwagon'], hpMult: 1.3 }],
  },

  /* ===================== NÉCRONS (5) ===================== */
  {
    id: 'nec_engrammatic_imprinting',
    faction: 'necrons',
    nameFr: 'Empreinte engrammatique',
    nameEn: 'Engrammatic Imprinting',
    building: 'Tomb Citadel',
    researchTimeSec: 120,
    descFr: '+25 % dégâts globaux pour Necron Warriors.',
    descEn: '+25% all damage for Necron Warriors.',
    verified: true,
    effects: [{ unitSlugs: ['necron-warriors'], rangedDpsMult: 1.25, meleeDpsMult: 1.25 }],
  },
  {
    id: 'nec_nanoassembly_protocols',
    faction: 'necrons',
    nameFr: 'Protocoles de nano-assemblage',
    nameEn: 'Nanoassembly Protocols',
    building: 'Canoptek Foundry',
    researchTimeSec: 150,
    descFr: '+2 Armure pour les unités Canoptek (Doomstalker, Scarabs, Spyder, Wraiths).',
    descEn: '+2 Armour for Canoptek Foundry units (Doomstalker, Scarabs, Spyder, Wraiths).',
    verified: true,
    effects: [
      {
        unitSlugs: ['canoptek-doomstalker', 'canoptek-scarabs', 'canoptek-spyder', 'canoptek-wraiths'],
        armBonus: 2,
      },
    ],
  },
  {
    id: 'nec_superior_necrodermis',
    faction: 'necrons',
    nameFr: 'Nécroderme supérieur',
    nameEn: 'Superior Necrodermis',
    building: 'Tomb Citadel',
    researchTimeSec: 150,
    descFr: '-25 % dégâts de zone (explosion / splash) subis par toutes les unités Nécrons.',
    descEn: '-25% area/splash damage taken for all Necron units.',
    verified: true,
    effects: [{ splashTakenMult: 0.75 }],
  },
  {
    id: 'nec_relentless_onslaught',
    faction: 'necrons',
    nameFr: 'Assaut implacable',
    nameEn: 'Relentless Onslaught',
    building: 'Destroyer Crypt',
    researchTimeSec: 180,
    descFr: '+1 PV/s de régénération en mêlée pour Skorpekh Destroyers et Lokhust Heavy Destroyer.',
    descEn: '+1 HP/s melee regeneration for Skorpekh Destroyers and Lokhust Heavy Destroyer.',
    verified: true,
    effects: [{ unitSlugs: ['skorpekh-destroyers', 'lokhust-heavy-destroyer'], regenHpSecBonus: 1 }],
  },
  {
    id: 'nec_undying_legions',
    faction: 'necrons',
    nameFr: 'Légions immortelles',
    nameEn: 'Undying Legions',
    building: 'Resurrection Gallery',
    researchTimeSec: 180,
    descFr: 'Toutes les unités produites/ressuscitées (hors Monolith et C’tan Shard) démarrent au niv. de vétérance 1.',
    descEn: 'All produced and resurrected units (except Monolith & C’tan Shard) start at Veterancy Level 1.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'canoptek-scarabs',
          'necron-warriors',
          'lychguards',
          'immortals',
          'deathmarks',
          'canoptek-spyder',
          'canoptek-wraiths',
          'skorpekh-destroyers',
          'lokhust-heavy-destroyer',
          'triarch-stalker',
          'canoptek-doomstalker',
        ],
        minVetLevel: 1,
      },
    ],
  },

  /* ===================== ADEPTUS MECHANICUS (8) ===================== */
  {
    id: 'adm_canticles_of_battle',
    faction: 'adeptus-mechanicus',
    nameFr: 'Cantiques de bataille',
    nameEn: 'Canticles of Battle',
    building: 'Omnissian Cult',
    researchTimeSec: 90,
    descFr: '+10 % dégâts globaux pour Cybernetica Datasmith, Corpuscarii Electro-Priests et Kastelan Robot Maniple.',
    descEn: '+10% all damage for Cybernetica Datasmith, Corpuscarii Electro-Priests, and Kastelan Robot Maniple.',
    verified: true,
    effects: [
      {
        unitSlugs: ['cybernetica-datasmith', 'corpuscarii-electro-priests', 'kastelan-robot-maniple'],
        rangedDpsMult: 1.1,
        meleeDpsMult: 1.1,
      },
    ],
  },
  {
    id: 'adm_inloaded_lethality',
    faction: 'adeptus-mechanicus',
    nameFr: 'Létalité intégrée',
    nameEn: 'Inloaded Lethality',
    building: 'War Cohort Altar',
    researchTimeSec: 90,
    descFr: '+10 % dégâts globaux pour Skitarii, Ruststalkers, Ironstrider, Onager Dunecrawler et Skorpius Disintegrator.',
    descEn: '+10% all damage for Skitarii, Ruststalkers, Ironstrider, Onager Dunecrawler, and Skorpius Disintegrator.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'skitarii-rangers',
          'skitarii-vanguards',
          'sicarian-ruststalkers',
          'ironstrider-ballistarius',
          'onager-dunecrawler',
          'skorpius-disintegrator',
        ],
        rangedDpsMult: 1.1,
        meleeDpsMult: 1.1,
      },
    ],
  },
  {
    id: 'adm_electromartyrs',
    faction: 'adeptus-mechanicus',
    nameFr: 'Électromartyrs',
    nameEn: 'Electromartyrs',
    building: 'Omnissian Cult',
    researchTimeSec: 120,
    descFr: '+25 % PV max pour Corpuscarii Electro-Priests.',
    descEn: '+25% max HP for Corpuscarii Electro-Priests.',
    verified: true,
    effects: [{ unitSlugs: ['corpuscarii-electro-priests'], hpMult: 1.25 }],
  },
  {
    id: 'adm_auto_divinatory_targeting',
    faction: 'adeptus-mechanicus',
    nameFr: 'Ciblage auto-divinatoire',
    nameEn: 'Auto-Divinatory Targeting',
    building: 'War Cohort Armoury',
    researchTimeSec: 150,
    descFr: '+15 % dégâts globaux pour Onager Dunecrawler, Ironstrider Ballistarius et Skorpius Disintegrator.',
    descEn: '+15% all damage for Onager Dunecrawler, Ironstrider Ballistarius, and Skorpius Disintegrator.',
    verified: true,
    effects: [
      {
        unitSlugs: ['onager-dunecrawler', 'ironstrider-ballistarius', 'skorpius-disintegrator'],
        rangedDpsMult: 1.15,
        meleeDpsMult: 1.15,
      },
    ],
  },
  {
    id: 'adm_autosermon_of_deployment',
    faction: 'adeptus-mechanicus',
    nameFr: 'Autosermon de déploiement',
    nameEn: 'Autosermon of Deployment',
    building: 'Dominus Forgeshrine',
    researchTimeSec: 180,
    descFr: '-20 % coût d’entretien (Réquisition/min) pour toutes les unités Adeptus Mechanicus.',
    descEn: '-20% Requisition upkeep for all Adeptus Mechanicus units.',
    verified: true,
    effects: [{ upkeepMult: 0.8 }],
  },
  {
    id: 'adm_bulwark_imperative',
    faction: 'adeptus-mechanicus',
    nameFr: 'Impératif Rempart',
    nameEn: 'Bulwark Imperative',
    building: 'War Cohort Altar',
    researchTimeSec: 180,
    descFr: '+25 % dégâts sous couvert pour Skitarii, Ruststalkers, Electro-Priests et Datasmith.',
    descEn: '+25% damage while in cover for Skitarii, Ruststalkers, Electro-Priests, and Datasmith.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'cybernetica-datasmith',
          'corpuscarii-electro-priests',
          'sicarian-ruststalkers',
          'skitarii-rangers',
          'skitarii-vanguards',
        ],
        coverDpsMult: 1.25,
      },
    ],
  },
  {
    id: 'adm_enhanced_bionics',
    faction: 'adeptus-mechanicus',
    nameFr: 'Bioniques améliorées',
    nameEn: 'Enhanced Bionics',
    building: 'Omnissian Cult',
    researchTimeSec: 180,
    descFr: 'Datasmith démarre au niv. de vétérance 3 ; Kataphrons, Kastelans et Electro-Priests au niv. 1.',
    descEn: 'Datasmiths start at Veterancy Lv. 3; Kataphrons, Kastelans, and Electro-Priests at Lv. 1.',
    verified: true,
    effects: [
      {
        unitSlugs: [
          'kataphron-breachers',
          'kataphron-destroyers',
          'kastelan-robot-maniple',
          'corpuscarii-electro-priests',
        ],
        minVetLevel: 1,
      },
      { unitSlugs: ['cybernetica-datasmith'], minVetLevel: 3 },
    ],
  },
  {
    id: 'adm_hardened_machine_spirit',
    faction: 'adeptus-mechanicus',
    nameFr: 'Esprit de la machine endurci',
    nameEn: 'Hardened Machine Spirit',
    building: 'War Cohort Altar',
    researchTimeSec: 180,
    descFr: '+30 % PV max pour Ironstrider Ballistarius.',
    descEn: '+30% max HP for Ironstrider Ballistarius.',
    verified: true,
    effects: [{ unitSlugs: ['ironstrider-ballistarius'], hpMult: 1.3 }],
  },
];

export const EMPTY_TECH_MODS: ResolvedTechMods = {
  hpBonus: 0,
  hpMult: 1,
  armBonus: 0,
  invSaveBonus: 0,
  rangedDpsMult: 1,
  meleeDpsMult: 1,
  regenHpSecBonus: 0,
  penBonus: 0,
  meleeTakenMult: 1,
  splashTakenMult: 1,
  coverDpsMult: 1,
  aocMult: 1,
  costMult: 1,
  upkeepMult: 1,
  minVetLevel: 0,
  appliedTechIds: [],
};

export function getFactionTechs(faction: FactionId): FactionTech[] {
  return FACTION_TECHS.filter((t) => t.faction === faction);
}

/** Retourne toutes les technologies de faction qui concernent cette unité (qu'elles soient actives ou non). */
export function getApplicableUnitTechs(unit: Dow4Unit): FactionTech[] {
  const out: FactionTech[] = [];
  for (const tech of FACTION_TECHS) {
    if (tech.faction !== unit.faction) continue;
    const matches = tech.effects.some((eff) => {
      if (eff.unitSlugs && !eff.unitSlugs.includes(unit.slug)) return false;
      if (eff.armourTypes && !eff.armourTypes.includes(unit.armourType)) return false;
      return true;
    });
    if (matches) out.push(tech);
  }
  return out;
}

/** Calcule les modificateurs cumulés des technologies de faction actives pour une unité donnée. */
export function getUnitTechMods(unit: Dow4Unit, settings: SimSettings): ResolvedTechMods {
  if (!settings.useFactionTechs) return EMPTY_TECH_MODS;

  const disabled = new Set(settings.disabledTechIds || []);
  let hpBonus = 0;
  let hpMult = 1;
  let armBonus = 0;
  let invSaveBonus = 0;
  let rangedDpsMult = 1;
  let meleeDpsMult = 1;
  let regenHpSecBonus = 0;
  let penBonus = 0;
  let meleeTakenMult = 1;
  let splashTakenMult = 1;
  let coverDpsMult = 1;
  let aocMult = 1;
  let costMult = 1;
  let upkeepMult = 1;
  let minVetLevel = 0;
  const appliedTechIds: string[] = [];

  for (const tech of FACTION_TECHS) {
    if (tech.faction !== unit.faction) continue;
    if (disabled.has(tech.id)) continue;

    let matched = false;
    for (const eff of tech.effects) {
      if (eff.unitSlugs && !eff.unitSlugs.includes(unit.slug)) continue;
      if (eff.armourTypes && !eff.armourTypes.includes(unit.armourType)) continue;
      matched = true;
      if (eff.hpBonus) hpBonus += eff.hpBonus;
      if (eff.hpMult) hpMult *= eff.hpMult;
      if (eff.armBonus) armBonus += eff.armBonus;
      if (eff.invSaveBonus) invSaveBonus += eff.invSaveBonus;
      if (eff.rangedDpsMult) rangedDpsMult *= eff.rangedDpsMult;
      if (eff.meleeDpsMult) meleeDpsMult *= eff.meleeDpsMult;
      if (eff.regenHpSecBonus) regenHpSecBonus += eff.regenHpSecBonus;
      if (eff.penBonus) penBonus += eff.penBonus;
      if (eff.meleeTakenMult) meleeTakenMult *= eff.meleeTakenMult;
      if (eff.splashTakenMult) splashTakenMult *= eff.splashTakenMult;
      if (eff.coverDpsMult) coverDpsMult *= eff.coverDpsMult;
      if (eff.aocMult) aocMult *= eff.aocMult;
      if (eff.costMult) costMult *= eff.costMult;
      if (eff.upkeepMult) upkeepMult *= eff.upkeepMult;
      if (eff.minVetLevel && eff.minVetLevel > minVetLevel) minVetLevel = eff.minVetLevel;
    }

    if (matched) appliedTechIds.push(tech.id);
  }

  if (appliedTechIds.length === 0) return EMPTY_TECH_MODS;

  return {
    hpBonus,
    hpMult,
    armBonus,
    invSaveBonus,
    rangedDpsMult,
    meleeDpsMult,
    regenHpSecBonus,
    penBonus,
    meleeTakenMult,
    splashTakenMult,
    coverDpsMult,
    aocMult,
    costMult,
    upkeepMult,
    minVetLevel,
    appliedTechIds,
  };
}

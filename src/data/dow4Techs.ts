import type { Dow4Unit, FactionId, FactionTech, ResolvedTechMods, SimSettings } from '../types/dow4';

/**
 * Catalogue des technologies de recherche de faction dans Dawn of War IV.
 * Dans DoW4, les technologies coûtent 0 ressource (uniquement du temps de recherche dans le bâtiment dédié)
 * et leurs bonus se cumulent avec l'équipement (wargear) équipé sur l'escouade.
 *
 * Seules les technologies dont les effets chiffrés sont confirmés sont activées ici ;
 * la structure est prête pour compléter l'arbre complet dès extraction des fichiers de recherche.
 */
export const FACTION_TECHS: FactionTech[] = [
  // Space Marines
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
    id: 'sm_devastating_charge',
    faction: 'space-marines',
    nameFr: 'Charge dévastatrice',
    nameEn: 'Devastating Charge',
    building: 'Armoury',
    researchTimeSec: 180,
    descFr: '+20 % dégâts de mêlée pour Outrider Squad.',
    descEn: '+20% melee damage for Outrider Squad.',
    verified: true,
    effects: [{ unitSlugs: ['outrider-squad'], meleeDpsMult: 1.2 }],
  },

  // Orks
  {
    id: 'ork_more_dakka',
    faction: 'orks',
    nameFr: 'Plus de Dakka !',
    nameEn: 'More Dakka!',
    building: 'Boyz Fort',
    researchTimeSec: 90,
    descFr: '+25 % dégâts de tir pour Shoota Boyz et Flash Gitz.',
    descEn: '+25% ranged damage for Shoota Boyz and Flash Gitz.',
    verified: true,
    effects: [{ unitSlugs: ['shoota-boyz', 'flash-gitz'], rangedDpsMult: 1.25 }],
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
    id: 'ork_arder_armour',
    faction: 'orks',
    nameFr: 'Armure plus dure',
    nameEn: "'Arder Armour",
    building: 'Beast Snagga Hut',
    researchTimeSec: 90,
    descFr: '+1 Armure sur l’infanterie Ork.',
    descEn: '+1 Armour across Ork infantry.',
    verified: true,
    effects: [{ armourTypes: ['Infantry', 'Heavy infantry'], armBonus: 1 }],
  },

  // Nécrons
  {
    id: 'nec_engrammatic_imprinting',
    faction: 'necrons',
    nameFr: 'Empreinte engrammatique',
    nameEn: 'Engrammatic Imprinting',
    building: 'Tomb Citadel',
    researchTimeSec: 120,
    descFr: '+25 % dégâts globaux pour Necron Warriors.',
    descEn: '+25% overall damage for Necron Warriors.',
    verified: true,
    effects: [{ unitSlugs: ['necron-warriors'], rangedDpsMult: 1.25, meleeDpsMult: 1.25 }],
  },
  {
    id: 'nec_relentless_onslaught',
    faction: 'necrons',
    nameFr: 'Assaut implacable',
    nameEn: 'Relentless Onslaught',
    building: 'Destroyer Crypt',
    researchTimeSec: 180,
    descFr: '+1 PV/s de régénération pour Skorpekh Destroyers et Lokhust Heavy Destroyer.',
    descEn: '+1 HP/s regeneration for Skorpekh Destroyers and Lokhust Heavy Destroyer.',
    verified: true,
    effects: [{ unitSlugs: ['skorpekh-destroyers', 'lokhust-heavy-destroyer'], regenHpSecBonus: 1 }],
  },

  // Adeptus Mechanicus
  {
    id: 'adm_inloaded_lethality',
    faction: 'adeptus-mechanicus',
    nameFr: 'Létalité intégrée',
    nameEn: 'Inloaded Lethality',
    building: 'War Cohort Altar',
    researchTimeSec: 90,
    descFr: '+10 % dégâts pour Skitarii, Ruststalkers, Ironstrider, Onager Dunecrawler et Skorpius Disintegrator.',
    descEn: '+10% damage for Skitarii, Ruststalkers, Ironstrider, Onager Dunecrawler, and Skorpius Disintegrator.',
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
];

export const EMPTY_TECH_MODS: ResolvedTechMods = {
  hpBonus: 0,
  hpMult: 1,
  armBonus: 0,
  invSaveBonus: 0,
  rangedDpsMult: 1,
  meleeDpsMult: 1,
  regenHpSecBonus: 0,
  appliedTechIds: [],
};

export function getFactionTechs(faction: FactionId): FactionTech[] {
  return FACTION_TECHS.filter((t) => t.faction === faction);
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
    appliedTechIds,
  };
}

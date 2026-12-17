import type { Dow4Unit, Lang, WargearCategory, WargearOption } from '../types/dow4';

export interface WargearCuratedMeta {
  category: WargearCategory;
  iconSprite: string;
  descFr: string;
  descEn: string;
  cooldownSec?: number | null;
  durationSec?: number | null;
  installTimeSec?: number | null;
  isPassive?: boolean;
}

export interface WargearStatDeltas {
  modelsDelta: number;
  hpDelta: number;
  armDelta: number;
  rangedInfDeltaPct: number | null;
  rangedHeavyDeltaPct: number | null;
  meleeInfDeltaPct: number | null;
  meleeHeavyDeltaPct: number | null;
  addsRanged: boolean;
  dropsRanged: boolean;
}

export interface ResolvedWargearInfo {
  category: WargearCategory;
  categoryLabelFr: string;
  categoryLabelEn: string;
  iconSprite: string;
  iconPath?: string;
  descFr: string;
  descEn: string;
  cooldownSec: number | null;
  durationSec: number | null;
  installTimeSec: number | null;
  isPassive: boolean;
  verifiedMeta: boolean;
  deltas: WargearStatDeltas;
}

export const WARGEAR_CATEGORY_LABEL: Record<WargearCategory, { fr: string; en: string }> = {
  weapon: { fr: 'Armement', en: 'Weapon' },
  squad_size: { fr: 'Effectif', en: 'Squad Size' },
  defense: { fr: 'Défense', en: 'Defense' },
  mobility: { fr: 'Mobilité', en: 'Mobility' },
  active: { fr: 'Capacité active', en: 'Active Ability' },
  passive: { fr: 'Passif / Aura', en: 'Passive / Aura' },
};

/**
 * Métadonnées vérifiées (descriptions, cooldowns, catégories et icônes officielles ui-sprite.webp)
 * issues des données Dawn of War IV. Clé = nom exact de l'équipement (normalisé sans distinction de casse).
 */
const CURATED_WARGEAR: Record<string, WargearCuratedMeta> = {
  // Space Marines — Unités & Commandants
  'jump packs': {
    category: 'mobility',
    iconSprite: 'u10',
    descFr: 'Équipe l’escouade de réacteurs dorsaux (+300 PV) et débloque le saut tactique pour franchir le terrain et engager rapidement en mêlée.',
    descEn: 'Equips jump packs (+300 HP) and grants an active jump assault to cross terrain and close into melee.',
    cooldownSec: 25,
    installTimeSec: 15,
  },
  'auxiliary grenade launcher': {
    category: 'active',
    iconSprite: 'u17',
    descFr: 'Ajoute un lance-grenades antichar/zone (PA 8, portée 50) déclenchable toutes les 5 s contre véhicules et structures.',
    descEn: 'Equips an area anti-vehicle/structure grenade volley (AP 8, range 50) on a 5 s cooldown.',
    cooldownSec: 5,
  },
  'infiltrator comms array': {
    category: 'passive',
    iconSprite: 'u16',
    descFr: 'Augmente passivement la génération de Points de Commandement.',
    descEn: 'Passively increases Command Point generation.',
    installTimeSec: 10,
    isPassive: true,
  },
  'helix gauntlet': {
    category: 'passive',
    iconSprite: 'u46',
    descFr: 'Soigne et renforce automatiquement les figurines tombées au fil du temps (~1 fig. / 9 s) sans coût en ressources.',
    descEn: 'Passively restores fallen squad models over time (~1 model / 9 s) at zero resource cost.',
    isPassive: true,
  },
  'haywire mine': {
    category: 'active',
    iconSprite: 'u17',
    descFr: 'Pose une mine de proximité furtive à l’emplacement ciblé qui explose automatiquement au contact.',
    descEn: 'Plants a stealthed proximity explosive at target location that detonates automatically.',
    cooldownSec: 60,
    installTimeSec: 15,
  },
  'combi-plasma': {
    category: 'weapon',
    iconSprite: 'u6',
    descFr: 'Remplace le fusil sniper par un Combi-Plasma polyvalent haute pénétration avec tir surchargé (recharge 40 s, Patch 2).',
    descEn: 'Replaces the sniper rifle with a high-AP Combi-Plasma featuring an overcharged shot ability (40 s cooldown, Patch 2).',
    cooldownSec: 40,
  },
  'multi-spectrum array': {
    category: 'passive',
    iconSprite: 'u30',
    descFr: 'Équipement tactique d’acquisition de cibles et de détection pour le Capitaine.',
    descEn: 'Tactical target-acquisition and detection suite for the Captain.',
    isPassive: true,
  },
  'master of deceit': {
    category: 'passive',
    iconSprite: 'u14',
    descFr: 'Amélioration de commandement axée sur la furtivité et le redéploiement tactique.',
    descEn: 'Command upgrade focused on stealth and tactical redeployment.',
    isPassive: true,
  },
  'strategic expertise': {
    category: 'passive',
    iconSprite: 'u16',
    descFr: 'Bonus de commandement et d’efficacité stratégique pour le Capitaine.',
    descEn: 'Strategic command efficiency bonus for the Captain.',
    isPassive: true,
  },
  'strike from the shadows': {
    category: 'active',
    iconSprite: 'u14',
    descFr: 'Capacité d’embuscade du Capitaine pour frapper depuis la dissimulation.',
    descEn: 'Ambush capability allowing the Captain to strike from stealth.',
  },
  'mantra of strength': {
    category: 'passive',
    iconSprite: 'u8',
    descFr: 'Augmente passivement les dégâts de mêlée infligés par le Chapelain.',
    descEn: 'Passively increases melee damage dealt by the Chaplain.',
    installTimeSec: 15,
    isPassive: true,
  },
  'litany of faith': {
    category: 'passive',
    iconSprite: 'u42',
    descFr: 'Litanie défensive du Chapelain renforçant la résistance des alliés proches.',
    descEn: 'Defensive Chaplain litany bolstering nearby allies’ resilience.',
    isPassive: true,
  },
  'catechism of fire': {
    category: 'active',
    iconSprite: 'u51',
    descFr: 'Augmente les dégâts de tir des unités alliées à portée pendant une durée.',
    descEn: 'Increases ranged damage dealt by nearby allied units for a duration.',
    cooldownSec: 20,
  },
  'canticle of hate': {
    category: 'active',
    iconSprite: 'u50',
    descFr: 'Litanie d’assaut boostant l’engagement au corps à corps des alliés proches.',
    descEn: 'Assault litany empowering nearby allies in melee combat.',
  },
  'recitation of focus': {
    category: 'active',
    iconSprite: 'u30',
    descFr: 'Améliore la précision et la puissance de feu à distance des unités proches.',
    descEn: 'Enhances ranged accuracy and firepower for nearby units.',
  },
  'hammer of wrath': {
    category: 'active',
    iconSprite: 'u10',
    descFr: 'Charge vers la zone ciblée en infligeant des dégâts et en projetant au sol les ennemis touchés.',
    descEn: 'Charges toward target location, damaging and knocking down enemies hit.',
    cooldownSec: 30,
  },
  'aura of dread': {
    category: 'passive',
    iconSprite: 'u16',
    descFr: 'Aura intimidante réduisant l’efficacité des ennemis proches du Chapelain.',
    descEn: 'Intimidating aura weakening nearby enemy units.',
    isPassive: true,
  },
  'indomitable fury': {
    category: 'passive',
    iconSprite: 'u46',
    descFr: 'Améliore la ténacité et la survie au combat du Chapelain.',
    descEn: 'Boosts the Chaplain’s combat tenacity and survivability.',
    isPassive: true,
  },
  "emperor's wrath": {
    category: 'active',
    iconSprite: 'u16',
    descFr: 'Améliore le pouvoir Châtiment (Smite) du Archiviste en augmentant fortement sa zone d’effet.',
    descEn: 'Upgrades the Chief Librarian’s Smite ability with a wider area of effect.',
    cooldownSec: 10,
  },
  'telekine dome': {
    category: 'active',
    iconSprite: 'u42',
    descFr: 'Immobilise l’Archiviste pour créer un bouclier bloquant les projectiles ennemis sur lui et son escouade.',
    descEn: 'Immobilizes the Librarian to project a shield negating incoming ranged projectiles for him and his attached squad.',
    cooldownSec: 10,
  },
  'psychic mastery': {
    category: 'passive',
    iconSprite: 'u16',
    descFr: 'Renforce la puissance et la cadence des pouvoirs psychiques de l’Archiviste.',
    descEn: 'Enhances the Chief Librarian’s psychic power output and cadence.',
    isPassive: true,
  },
  'fury of the ancients': {
    category: 'active',
    iconSprite: 'u16',
    descFr: 'Déclenche une puissante attaque psychique de zone sur la position ciblée.',
    descEn: 'Launches a powerful psychic area-of-effect blast at target location.',
    cooldownSec: 10,
  },
  'might of heroes': {
    category: 'active',
    iconSprite: 'u42',
    descFr: 'Renforce fortement l’Armure (+2), la cadence de tir et la pénétration d’armure du Commandant et de son escouade.',
    descEn: 'Significantly boosts Armour (+2), fire rate, and Armour Penetration for the Commander and attached unit.',
    cooldownSec: 15,
  },
  'teleport beacon': {
    category: 'active',
    iconSprite: 'u10',
    descFr: 'Immobilise brièvement le Maître de Compagnie avant de le téléporter en Réserve pour le redéployer.',
    descEn: 'Briefly immobilizes the Company Master before teleporting him back to Reserves.',
    cooldownSec: 15,
  },
  'adamantine cuirass': {
    category: 'defense',
    iconSprite: 'u42',
    descFr: 'Armure relique renforçant l’encaissement du Maître de Compagnie.',
    descEn: 'Relic armour plate bolstering the Company Master’s durability.',
    isPassive: true,
  },
  'thunder hammer/storm shield': {
    category: 'defense',
    iconSprite: 'u42',
    descFr: 'Remplace l’arme de tir par un Marteau Tonnerre haute PA et un Bouclier Tempête dédié au corps à corps.',
    descEn: 'Replaces ranged firepower with a high-AP Thunder Hammer and Storm Shield melee loadout.',
  },
  'iron resolve': {
    category: 'defense',
    iconSprite: 'u46',
    descFr: 'Passif défensif augmentant la résistance du Maître de Compagnie en ligne de front.',
    descEn: 'Defensive passive improving the Company Master’s frontline resilience.',
    isPassive: true,
  },

  // Orks
  killsaws: {
    category: 'weapon',
    iconSprite: 'u8',
    descFr: 'Remplace les armes de tir du Deff Dread par des scies énergétiques perce-blindage dédiées au corps à corps.',
    descEn: 'Replaces the Deff Dread’s ranged guns with armour-shredding melee Killsaws.',
  },
  'flashy stikkbombz': {
    category: 'active',
    iconSprite: 'u17',
    descFr: 'Lance une salve explosive de zone infligeant de lourds dégâts et annulant le couvert ennemi.',
    descEn: 'Hurls high-explosive area stikkbombz that deal heavy damage and negate enemy cover.',
    cooldownSec: 30,
    installTimeSec: 15,
  },
  "ded 'ard armour": {
    category: 'defense',
    iconSprite: 'u42',
    descFr: 'Blindage massif (+4 Armure, jusqu’au plafond de 10) pour le Warboss.',
    descEn: 'Heavy scrap plating granting +4 Armour (up to the cap of 10) to the Warboss.',
    isPassive: true,
  },
  'ferocious roar': {
    category: 'active',
    iconSprite: 'u16',
    descFr: 'Réduit les dégâts des ennemis proches, booste la génération de Waaagh! alliée et réduit son cooldown sur élimination.',
    descEn: 'Reduces damage dealt by nearby enemies, boosts allied Waaagh! generation, and reduces cooldown on kills.',
    cooldownSec: 15,
  },
  "'ere we go!": {
    category: 'active',
    iconSprite: 'u14',
    descFr: 'Cri d’assaut Ork accélérant la charge et l’impact au corps à corps.',
    descEn: 'Ork assault warcry accelerating melee charge and engagement.',
  },
  bosspole: {
    category: 'passive',
    iconSprite: 'u16',
    descFr: 'Aura de commandement Ork renforçant les boyz et la discipline autour du chef.',
    descEn: 'Ork command aura bolstering nearby boyz around the boss.',
    isPassive: true,
  },
  'boss nob': {
    category: 'squad_size',
    iconSprite: 'u15',
    descFr: 'Ajoute un Boss Nob (+200 PV) qui renforce les dégâts de tir et de mêlée de l’escouade.',
    descEn: 'Adds a Boss Nob (+200 HP) boosting both ranged and melee squad output.',
  },

  // Nécrons
  chronometron: {
    category: 'active',
    iconSprite: 'u42',
    descFr: 'Fige le temps autour du Chronomancien : bloque les projectiles entrants et ralentit les unités dans la zone (sauf lui et son escouade).',
    descEn: 'Freezes time around the Chronomancer, negating incoming ranged projectiles and slowing units in range (except himself and attached squad).',
    cooldownSec: 20,
  },
  'dimensional sanctum': {
    category: 'active',
    iconSprite: 'u10',
    descFr: 'Téléporte instantanément le Chronomancien vers une position ciblée à portée.',
    descEn: 'Instantly teleports the Chronomancer to a target location within range.',
    cooldownSec: 20,
  },
  'reanimation crypts': {
    category: 'passive',
    iconSprite: 'u46',
    descFr: 'Renforce les protocoles de réanimation et le soutien de réparation Nécron.',
    descEn: 'Enhances Necron reanimation protocols and sustain support.',
    isPassive: true,
  },
  'protocol of the eternal revenant': {
    category: 'passive',
    iconSprite: 'u46',
    descFr: 'Protocole de survie permettant au Seigneur Skorpekh de revenir au combat.',
    descEn: 'Survival protocol allowing the Skorpekh Lord to return to the fight.',
    isPassive: true,
  },
  'particle caster': {
    category: 'weapon',
    iconSprite: 'u6',
    descFr: 'Ajoute une arme de tir énergétique courte/moyenne portée aux Canoptek Wraiths en plus de leur mêlée.',
    descEn: 'Adds a short/mid-range energy ranged weapon to Canoptek Wraiths alongside their melee.',
  },
  'transdimensional beamer': {
    category: 'weapon',
    iconSprite: 'u1',
    descFr: 'Ajoute un rayon transdimensionnel haute pénétration aux Canoptek Wraiths.',
    descEn: 'Adds a high-penetration transdimensional ranged beam to Canoptek Wraiths.',
  },

  // Adeptus Mechanicus
  'doctrina wafer exchange': {
    category: 'active',
    iconSprite: 'u16',
    descFr: 'Permet au Datasmith de basculer les protocoles de combat (ex. Protector Protocol) d’un Kastelan Robot Maniple.',
    descEn: 'Allows the Datasmith to toggle combat protocols (e.g. Protector Protocol) on an attached Kastelan Robot Maniple.',
  },
  'self-repair mechanisms': {
    category: 'active',
    iconSprite: 'u46',
    descFr: 'Active une auto-réparation d’urgence restaurant les PV du Technoarcheologist.',
    descEn: 'Triggers an emergency self-repair restoring the Technoarcheologist’s HP.',
    cooldownSec: 100,
  },
  'voltagheist shock': {
    category: 'active',
    iconSprite: 'u6',
    descFr: 'Décharge électromagnétique (portée 20) perturbant et endommageant les unités et véhicules ennemis.',
    descEn: 'Electromagnetic shock discharge (range 20) disrupting and damaging enemy units and vehicles.',
    cooldownSec: 80,
  },
  'hardened commander': {
    category: 'defense',
    iconSprite: 'u42',
    descFr: 'Renforce le Skitarii Marshal (+220 PV) ainsi que ses dégâts de tir et de mêlée.',
    descEn: 'Reinforces the Skitarii Marshal (+220 HP) alongside improved ranged and melee output.',
  },
  'directed binharic entanglement': {
    category: 'defense',
    iconSprite: 'u42',
    descFr: 'Augmente l’armure du Skitarii Marshal (+1 Arm.) via liaison binharique.',
    descEn: 'Grants +1 Armour to the Skitarii Marshal via binharic uplink.',
    isPassive: true,
  },
};

function inferIconSprite(name: string, wg: WargearOption): string {
  const n = name.toLowerCase();
  if (/mobbin' up|undying legions|force augmentation|boss nob/.test(n)) return 'u15';
  if (/jump|teleport|sanctum/.test(n)) return 'u10';
  if (/flamer|burna|skorcha/.test(n)) return 'u7';
  if (/rokkit|missile|grenade|stikkbomb|mine|bomb/.test(n)) return 'u17';
  if (/sniper|arquebus|las fusil/.test(n)) return 'u30';
  if (/melta|lascannon|laser|gauss|arc |reap-blade|anti-armour|torsion|shokk/.test(n)) return 'u1';
  if (/plasma|neutron|tesla|zzap|beamer|particle|voltagheist|energy|phosphor/.test(n)) return 'u6';
  if (/belleros|killkannon/.test(n)) return 'u19';
  if (/assault cannon|autocannon|valiant|big shoota|shoota/.test(n)) return 'u9';
  if (/thunder hammer|power fist|killsaw|beast hammer|beastchoppa|harvester|flensing|hyperphase|claw/.test(n)) return 'u8';
  if (/power sword|taser|mechadendrite/.test(n)) return 'u11';
  if (/shield|armour|cuirass|hardened|iron resolve|'ard/.test(n)) return 'u42';
  if (/repair|helix|reanimation|revenant/.test(n)) return 'u46';
  if (/psychic|wrath|fury|dome|chrono|litany|catechism|canticle|recitation|mantra|aura|cortex|thrallnet|wafer|comms|protocol|roar|bosspole|dread|madness|oubiette|cynosure/.test(n)) {
    return 'u16';
  }
  if (/charge|'ere we go|strike|deceit/.test(n)) return 'u14';
  if (wg.rangedByArmour && !wg.meleeByArmour) return 'u51';
  if (wg.meleeByArmour && !wg.rangedByArmour) return 'u50';
  if (wg.rangedByArmour) return 'u12';
  if (wg.armBonus > 0) return 'u42';
  if (wg.hpBonus > 0) return 'u46';
  return 'u16';
}

function inferCategory(name: string, wg: WargearOption): WargearCategory {
  const n = name.toLowerCase();
  if (/mobbin' up|undying legions|force augmentation|boss nob/.test(n)) return 'squad_size';
  if (/jump|teleport|sanctum/.test(n)) return 'mobility';
  if (wg.rangedByArmour || wg.meleeByArmour) return 'weapon';
  if (wg.armBonus > 0 || wg.hpBonus > 0 || /shield|armour|cuirass|hardened/.test(n)) return 'defense';
  return 'passive';
}

function pctDiff(baseVal: number, nextVal: number): number | null {
  if (baseVal <= 0.1) return null;
  const pct = Math.round(((nextVal - baseVal) / baseVal) * 100);
  return Math.abs(pct) >= 3 ? pct : null;
}

export function computeWargearDeltas(unit: Dow4Unit, wg: WargearOption): WargearStatDeltas {
  const baseR2 = unit.rangedByArmour?.[2] ?? unit.rangedDps;
  const baseR8 = unit.rangedByArmour?.[8] ?? unit.rangedDps * 0.5;
  const baseM2 = unit.meleeByArmour?.[2] ?? unit.meleeDps;
  const baseM8 = unit.meleeByArmour?.[8] ?? unit.meleeDps * 0.5;

  const dropsRanged = !wg.rangedByArmour && !!wg.meleeByArmour && /(shield|killsaw)/i.test(wg.name);
  const addsRanged = !unit.rangedByArmour && unit.rangedDps <= 0.1 && !!wg.rangedByArmour;

  const nextR2 = dropsRanged ? 0 : (wg.rangedByArmour?.[2] ?? baseR2);
  const nextR8 = dropsRanged ? 0 : (wg.rangedByArmour?.[8] ?? baseR8);
  const nextM2 = wg.meleeByArmour?.[2] ?? baseM2;
  const nextM8 = wg.meleeByArmour?.[8] ?? baseM8;

  const isSquadSize = /mobbin' up|undying legions|force augmentation|boss nob/i.test(wg.name);
  const modelsDelta =
    wg.modelsBonus !== undefined
      ? wg.modelsBonus
      : isSquadSize && unit.models > 1 && wg.hpBonus > 0
        ? Math.max(1, Math.round(wg.hpBonus / Math.max(1, unit.hp / unit.models)))
        : 0;

  return {
    modelsDelta,
    hpDelta: wg.hpBonus,
    armDelta: wg.armBonus,
    rangedInfDeltaPct: wg.rangedByArmour && !addsRanged ? pctDiff(baseR2, nextR2) : null,
    rangedHeavyDeltaPct: wg.rangedByArmour && !addsRanged ? pctDiff(baseR8, nextR8) : null,
    meleeInfDeltaPct: wg.meleeByArmour ? pctDiff(baseM2, nextM2) : null,
    meleeHeavyDeltaPct: wg.meleeByArmour ? pctDiff(baseM8, nextM8) : null,
    addsRanged,
    dropsRanged,
  };
}

function buildFallbackDescription(
  category: WargearCategory,
  wg: WargearOption,
  deltas: WargearStatDeltas
): { fr: string; en: string } {
  if (category === 'squad_size') {
    const hpTxt = wg.hpBonus > 0 ? ` (+${wg.hpBonus.toLocaleString()} PV)` : '';
    return {
      fr: `Agrandit l’escouade avec des figurines supplémentaires${hpTxt}, augmentant simultanément les PV et le DPS total.`,
      en: `Expands squad size with additional models${hpTxt}, scaling both total HP and DPS.`,
    };
  }

  if (category === 'weapon') {
    if (deltas.rangedHeavyDeltaPct != null && deltas.rangedHeavyDeltaPct >= 25) {
      return {
        fr: 'Spécialise l’armement de tir contre les cibles lourdement blindées (armure élevée / véhicules).',
        en: 'Specializes ranged firepower against heavily armoured targets and vehicles.',
      };
    }
    if (deltas.rangedInfDeltaPct != null && deltas.rangedInfDeltaPct >= 20) {
      return {
        fr: 'Augmente la puissance de feu à distance, particulièrement efficace contre l’infanterie.',
        en: 'Boosts ranged firepower, especially effective against infantry.',
      };
    }
    if (deltas.meleeHeavyDeltaPct != null && deltas.meleeHeavyDeltaPct >= 20) {
      return {
        fr: 'Renforce la létalité et la pénétration d’armure au corps à corps.',
        en: 'Improves melee lethality and armour penetration.',
      };
    }
    return {
      fr: 'Modifie le profil d’armement de l’unité pour adapter son rôle tactique.',
      en: 'Swaps the unit’s weapon profile to adapt its battlefield role.',
    };
  }

  if (category === 'defense') {
    return {
      fr: 'Améliore la survie et la résistance de l’unité sous le feu ennemi.',
      en: 'Improves unit survivability and durability under fire.',
    };
  }

  return {
    fr: 'Capacité ou passif tactique spécifique (non modélisé dans le DPS brut de duel).',
    en: 'Tactical ability or passive upgrade (not reflected in raw duel DPS).',
  };
}

/** Retourne les métadonnées enrichies (icône officielle, catégorie, cooldown, description et deltas chiffrés) d'un équipement. */
export function getWargearInfo(unit: Dow4Unit, wg: WargearOption): ResolvedWargearInfo {
  const deltas = computeWargearDeltas(unit, wg);

  // Variante combinée (ex. Transdimensional Beamer ×3 + Undying Legions I)
  if (wg.combinedFrom && wg.combinedFrom.length > 0) {
    const primaryComp = unit.wargear[wg.combinedFrom[0].idx];
    const primaryKey = primaryComp?.name.trim().toLowerCase() ?? '';
    const primaryCurated = CURATED_WARGEAR[primaryKey];
    const iconSprite =
      wg.iconSprite ?? primaryCurated?.iconSprite ?? (primaryComp ? inferIconSprite(primaryComp.name, primaryComp) : 'u12');
    const category: WargearCategory = primaryCurated?.category ?? (primaryComp ? inferCategory(primaryComp.name, primaryComp) : 'weapon');
    const partsLabel = wg.combinedFrom
      .map((r) => {
        const comp = unit.wargear[r.idx];
        if (!comp) return '';
        return r.slots > 1 ? `${r.slots}× ${comp.name}` : comp.name;
      })
      .filter(Boolean)
      .join(' + ');
    const cooldownSec =
      wg.combinedFrom
        .map((r) => {
          const comp = unit.wargear[r.idx];
          if (!comp) return null;
          return comp.cooldownSec ?? CURATED_WARGEAR[comp.name.trim().toLowerCase()]?.cooldownSec ?? null;
        })
        .find((cd): cd is number => cd !== null) ?? null;

    return {
      category,
      categoryLabelFr: WARGEAR_CATEGORY_LABEL[category].fr,
      categoryLabelEn: WARGEAR_CATEGORY_LABEL[category].en,
      iconSprite,
      iconPath: wg.iconPath,
      descFr: `Configuration cumulée en jeu : ${partsLabel}.`,
      descEn: `Combined in-game loadout: ${partsLabel}.`,
      cooldownSec,
      durationSec: null,
      installTimeSec: null,
      isPassive: false,
      verifiedMeta: true,
      deltas,
    };
  }

  const key = wg.name.trim().toLowerCase();
  const curated = CURATED_WARGEAR[key];

  const category: WargearCategory = wg.category ?? curated?.category ?? inferCategory(wg.name, wg);
  const iconSprite = wg.iconSprite ?? curated?.iconSprite ?? inferIconSprite(wg.name, wg);
  const fallbackDesc = buildFallbackDescription(category, wg, deltas);

  const cooldownSec = wg.cooldownSec !== undefined ? wg.cooldownSec : (curated?.cooldownSec ?? null);
  const durationSec = wg.durationSec !== undefined ? wg.durationSec : (curated?.durationSec ?? null);
  const installTimeSec = wg.installTimeSec !== undefined ? wg.installTimeSec : (curated?.installTimeSec ?? null);
  const isPassive = curated?.isPassive ?? (category === 'passive' || (category === 'defense' && cooldownSec === null));

  return {
    category,
    categoryLabelFr: WARGEAR_CATEGORY_LABEL[category].fr,
    categoryLabelEn: WARGEAR_CATEGORY_LABEL[category].en,
    iconSprite,
    iconPath: wg.iconPath,
    descFr: wg.descFr ?? curated?.descFr ?? fallbackDesc.fr,
    descEn: wg.descEn ?? curated?.descEn ?? fallbackDesc.en,
    cooldownSec,
    durationSec,
    installTimeSec,
    isPassive,
    verifiedMeta: Boolean(curated || wg.descFr),
    deltas,
  };
}

export function formatWargearDeltas(deltas: WargearStatDeltas, lang: Lang): Array<{ text: string; positive: boolean }> {
  const chips: Array<{ text: string; positive: boolean }> = [];
  if (deltas.modelsDelta > 0) {
    chips.push({ text: `+${deltas.modelsDelta} ${lang === 'fr' ? 'fig.' : 'mod.'}`, positive: true });
  }
  if (deltas.hpDelta > 0) {
    chips.push({ text: `+${deltas.hpDelta.toLocaleString()} ${lang === 'fr' ? 'PV' : 'HP'}`, positive: true });
  }
  if (deltas.armDelta > 0) {
    chips.push({ text: `+${deltas.armDelta} ${lang === 'fr' ? 'Arm.' : 'Arm'}`, positive: true });
  }
  if (deltas.addsRanged) {
    chips.push({ text: lang === 'fr' ? '+Tir' : '+Ranged', positive: true });
  }
  if (deltas.dropsRanged) {
    chips.push({ text: lang === 'fr' ? 'Mêlée pure' : 'Melee only', positive: false });
  }
  if (deltas.rangedInfDeltaPct !== null) {
    const s = deltas.rangedInfDeltaPct > 0 ? `+${deltas.rangedInfDeltaPct}%` : `${deltas.rangedInfDeltaPct}%`;
    chips.push({
      text: `${lang === 'fr' ? 'Tir Inf.' : 'Rng Inf'} ${s}`,
      positive: deltas.rangedInfDeltaPct > 0,
    });
  }
  if (deltas.rangedHeavyDeltaPct !== null && deltas.rangedHeavyDeltaPct !== deltas.rangedInfDeltaPct) {
    const s = deltas.rangedHeavyDeltaPct > 0 ? `+${deltas.rangedHeavyDeltaPct}%` : `${deltas.rangedHeavyDeltaPct}%`;
    chips.push({
      text: `${lang === 'fr' ? 'Tir Arm.8' : 'Rng Arm8'} ${s}`,
      positive: deltas.rangedHeavyDeltaPct > 0,
    });
  }
  if (deltas.meleeInfDeltaPct !== null) {
    const s = deltas.meleeInfDeltaPct > 0 ? `+${deltas.meleeInfDeltaPct}%` : `${deltas.meleeInfDeltaPct}%`;
    chips.push({
      text: `${lang === 'fr' ? 'Mêlée' : 'Melee'} ${s}`,
      positive: deltas.meleeInfDeltaPct > 0,
    });
  }
  if (deltas.meleeHeavyDeltaPct !== null && deltas.meleeHeavyDeltaPct !== deltas.meleeInfDeltaPct) {
    const s = deltas.meleeHeavyDeltaPct > 0 ? `+${deltas.meleeHeavyDeltaPct}%` : `${deltas.meleeHeavyDeltaPct}%`;
    chips.push({
      text: `${lang === 'fr' ? 'Mêlée Arm.8' : 'Mel Arm8'} ${s}`,
      positive: deltas.meleeHeavyDeltaPct > 0,
    });
  }
  return chips;
}

export type WargearColumnRule = 'exclusive' | 'chain' | 'independent' | 'pool';

export interface WargearColumnItem {
  wg: WargearOption;
  idx: number;
}

export interface WargearColumn {
  id: string;
  titleFr: string;
  titleEn: string;
  rule: WargearColumnRule;
  /** Nombre max de slots cumulables pour les options de cette colonne (>1 pour armes par figurine, ex. 3 slots sur Spectres Canoptek). */
  maxSlots: number;
  items: WargearColumnItem[];
}

const SQUAD_CHAIN_RE = /^(mobbin' up|undying legions|force augmentation)\b/i;
const SERGEANT_WEAPON_RE = /^(power sword\/hand flamer|thunder hammer\/plasma pistol)$/i;
const BOSS_NOB_RE = /^boss nob$/i;
const JUMP_PACK_RE = /^jump packs$/i;
const ACCESSORY_RE = /^(auxiliary grenade launcher)$/i;

/**
 * Organise les équipements atomiques d'une unité en colonnes de slots fidèles au HUD Dawn of War IV :
 * - 'exclusive' : choix mutuellement exclusifs dans la même colonne (1 seul type d'arme, pouvant occuper jusqu'à `maxSlots` emplacements)
 * - 'chain' : chaîne de progression cumulative (I → II) dans la même colonne
 * - 'independent' : slot indépendant (cumulable avec les autres colonnes ; peut avoir `maxSlots > 1`, ex. 2× Thump Gun)
 * - 'pool' : pool de capacités/passifs de Commandant (plusieurs slots disponibles en jeu)
 */
export function getWargearColumns(unit: Dow4Unit): WargearColumn[] {
  if (!unit.wargear || unit.wargear.length === 0) return [];

  const cols: WargearColumn[] = [];
  const addToCol = (
    id: string,
    titleFr: string,
    titleEn: string,
    rule: WargearColumnRule,
    item: WargearColumnItem
  ) => {
    let col = cols.find((c) => c.id === id);
    if (!col) {
      col = { id, titleFr, titleEn, rule, maxSlots: 1, items: [] };
      cols.push(col);
    }
    col.items.push(item);
    col.maxSlots = Math.max(col.maxSlots, item.wg.maxSlots ?? 1);
  };

  const isCmd = unit.kind === 'commander';

  unit.wargear.forEach((wg, idx) => {
    // Les variantes combinées synthétiques ne sont pas des boutons de colonne atomiques
    if (wg.combinedFrom && wg.combinedFrom.length > 0) return;

    const item: WargearColumnItem = { wg, idx };
    const name = wg.name.trim();
    const info = getWargearInfo(unit, wg);

    if (isCmd) {
      // Commandants : Col 1 = Armement (exclusif), Col 2 = Capacités actives, Col 3 = Défense & Passifs
      const isWeaponSwap =
        info.category === 'weapon' ||
        /thunder hammer\/storm shield|servo-arc claw/i.test(name);
      if (isWeaponSwap) {
        addToCol('cmd_weapon', 'Armement', 'Weapon', 'exclusive', item);
      } else if (info.category === 'active' || info.category === 'mobility') {
        addToCol('cmd_active', 'Capacités actives', 'Active Abilities', 'pool', item);
      } else if (info.category === 'defense') {
        addToCol('cmd_defense', 'Défense & Reliques', 'Defense & Relics', 'pool', item);
      } else {
        addToCol('cmd_passive', 'Passifs & Auras', 'Passives & Auras', 'pool', item);
      }
      return;
    }

    // Unités régulières : colonnes de slots fidèles au jeu
    if (SQUAD_CHAIN_RE.test(name)) {
      addToCol('squad_size', 'Effectif', 'Squad Size', 'chain', item);
    } else if (BOSS_NOB_RE.test(name)) {
      addToCol('leader', 'Chef d’escouade', 'Squad Leader', 'independent', item);
    } else if (SERGEANT_WEAPON_RE.test(name)) {
      addToCol('sergeant', 'Sergent', 'Sergeant', 'exclusive', item);
    } else if (JUMP_PACK_RE.test(name)) {
      addToCol('mobility', 'Mobilité', 'Mobility', 'independent', item);
    } else if (ACCESSORY_RE.test(name)) {
      addToCol('accessory', 'Accessoire', 'Accessory', 'independent', item);
    } else if (unit.slug === 'infiltrator-squad') {
      addToCol('specialist', 'Spécialiste', 'Specialist', 'exclusive', item);
    } else if (unit.slug === 'canoptek-spyder') {
      addToCol('protocol', 'Protocole', 'Protocol', 'exclusive', item);
    } else if (unit.slug === 'cybernetica-datasmith') {
      addToCol('protocol', 'Protocole', 'Protocol', 'independent', item);
    } else {
      addToCol('weapon', 'Armement', 'Weapon', 'exclusive', item);
    }
  });

  // Ajuste automatiquement la règle selon le nombre réel d'options dans chaque colonne
  for (const col of cols) {
    if (col.rule === 'chain') {
      // Trie I avant II
      col.items.sort((a, b) => a.wg.name.localeCompare(b.wg.name));
      if (col.items.length === 1) col.rule = 'independent';
    } else if (col.rule === 'exclusive' && col.items.length === 1) {
      col.rule = 'independent';
    }
  }

  // Si un Commandant a à la fois Défense et Passifs + Armement + Actifs (4 colonnes), fusionne Défense+Passifs en 3 colonnes propres
  if (isCmd && cols.length > 3) {
    const defIdx = cols.findIndex((c) => c.id === 'cmd_defense');
    const pasIdx = cols.findIndex((c) => c.id === 'cmd_passive');
    if (defIdx >= 0 && pasIdx >= 0) {
      const target = cols[Math.min(defIdx, pasIdx)];
      const source = cols[Math.max(defIdx, pasIdx)];
      target.titleFr = 'Défense & Passifs';
      target.titleEn = 'Defense & Passives';
      target.items = [...target.items, ...source.items];
      cols.splice(Math.max(defIdx, pasIdx), 1);
    }
  }

  return cols;
}

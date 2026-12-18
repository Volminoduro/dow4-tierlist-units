import type { ArmourType, FactionId, Lang, TierGrade, UsageKey } from '../types/dow4';

export interface FactionMeta {
  id: FactionId;
  nameFr: string;
  nameEn: string;
  shortName: string;
  accent: string;
  crestPath: string;
  bannerPath: string;
  mechanicTitleFr: string;
  mechanicTitleEn: string;
  mechanicDescFr: string;
  mechanicDescEn: string;
  currencyFr: string;
  currencyEn: string;
}

export const FACTIONS: Record<FactionId, FactionMeta> = {
  'space-marines': {
    id: 'space-marines',
    nameFr: 'Space Marines',
    nameEn: 'Space Marines',
    shortName: 'SM',
    accent: '#C5AC6B',
    crestPath: './src/assets/game/factions/space-marines.webp',
    bannerPath: './src/assets/images/faction_space_marines_1796892595055.jpg',
    mechanicTitleFr: 'Armure du Mépris',
    mechanicTitleEn: 'Armour of Contempt',
    mechanicDescFr: 'Les escouades accumulent un bouclier de PV bonus (Armure du Mépris) lors des éliminations et pertes d’escouade. Équipements polyvalents et forte armure.',
    mechanicDescEn: 'Squads build an Armour of Contempt bonus HP buffer on kills and squad losses. Versatile wargear and high base armour.',
    currencyFr: 'Réquisition + Énergie',
    currencyEn: 'Requisition + Power',
  },
  orks: {
    id: 'orks',
    nameFr: 'Orks',
    nameEn: 'Orks',
    shortName: 'ORK',
    accent: '#D9822B',
    crestPath: './src/assets/game/factions/orks.webp',
    bannerPath: './src/assets/images/faction_orks_1796892595098.jpg',
    mechanicTitleFr: 'Waaagh! & Marée Verte',
    mechanicTitleEn: 'Waaagh! & Green Tide',
    mechanicDescFr: 'Les seuils de Waaagh! débloquent les unités lourdes sans être dépensés. Effectifs nombreux à faible coût unitaire et spécialistes de mêlée.',
    mechanicDescEn: 'Waaagh! thresholds unlock heavy units without being spent. High-model squads at low cost with strong melee specialists.',
    currencyFr: 'Réquisition + Énergie (seuil Waaagh!)',
    currencyEn: 'Requisition + Power (Waaagh! gate)',
  },
  necrons: {
    id: 'necrons',
    nameFr: 'Nécrons',
    nameEn: 'Necrons',
    shortName: 'NEC',
    accent: '#39D98A',
    crestPath: './src/assets/game/factions/necrons.webp',
    bannerPath: './src/assets/images/faction_necrons_1796892593078.jpg',
    mechanicTitleFr: 'Dominion & Protocole de Réanimation',
    mechanicTitleEn: 'Dominion & Reanimation Protocols',
    mechanicDescFr: 'Économie unifiée en Dominion via la Matrice énergétique. L’infanterie régénère automatiquement ses figurines tombées au combat (+1 fig. / 14–20 s).',
    mechanicDescEn: 'Unified Dominion economy via Power Matrix. Infantry automatically restores fallen models in combat (+1 model / 14–20 s).',
    currencyFr: 'Dominion',
    currencyEn: 'Dominion',
  },
  'adeptus-mechanicus': {
    id: 'adeptus-mechanicus',
    nameFr: 'Adeptus Mechanicus',
    nameEn: 'Adeptus Mechanicus',
    shortName: 'ADM',
    accent: '#D04838',
    crestPath: './src/assets/game/factions/adeptus-mechanicus.webp',
    bannerPath: './src/assets/images/faction_mechanicus_1796892596899.jpg',
    mechanicTitleFr: 'Réseau Noosphère & Sauvegardes Invulnérables',
    mechanicTitleEn: 'Noosphere Network & Invulnerable Saves',
    mechanicDescFr: 'Le réseau Noosphère réduit les coûts et optimise la cadence. De nombreuses unités disposent d’une sauvegarde invulnérable (10–20 %) contre la pénétration.',
    mechanicDescEn: 'Noosphere Network boosts fabrication efficiency. Many units carry Invulnerable Saves (10–20%) against high-AP fire.',
    currencyFr: 'Réquisition + Énergie',
    currencyEn: 'Requisition + Power',
  },
};

export const FACTION_ORDER: FactionId[] = [
  'space-marines',
  'orks',
  'necrons',
  'adeptus-mechanicus',
];

export const ARMOUR_TYPES: ArmourType[] = [
  'Infantry',
  'Heavy infantry',
  'Vehicle',
  'Monster',
];

export const ARMOUR_LABEL: Record<ArmourType, { fr: string; en: string; shortFr: string; shortEn: string }> = {
  Infantry: { fr: 'Infanterie', en: 'Infantry', shortFr: 'Infanterie', shortEn: 'Infantry' },
  'Heavy infantry': { fr: 'Infanterie lourde', en: 'Heavy infantry', shortFr: 'Inf. lourde', shortEn: 'Heavy Inf.' },
  Vehicle: { fr: 'Véhicule', en: 'Vehicle', shortFr: 'Véhicule', shortEn: 'Vehicle' },
  Monster: { fr: 'Monstre', en: 'Monster', shortFr: 'Monstre', shortEn: 'Monster' },
};

export const ROLE_LABEL_FR: Record<string, string> = {
  'Melee Infantry': 'Infanterie de mêlée',
  Commander: 'Commandant',
  'Sniper Infantry': 'Infanterie tireur d’élite',
  'Anti-Armour Infantry': 'Infanterie antichar',
  'Anti-Infantry Vehicle': 'Véhicule anti-infanterie',
  'Anti-Armour Vehicle': 'Véhicule antichar',
  'Light Infantry': 'Infanterie légère',
  'All-Purpose Infantry': 'Infanterie polyvalente',
  'Anti-Infantry Walker': 'Marcheur anti-infanterie',
  'All-Purpose Walker': 'Marcheur polyvalent',
  'Super-Heavy Vehicle': 'Char super-lourd',
  'Elite Infantry': 'Infanterie d’élite',
  'Explosive Beasts': 'Bêtes explosives',
  'Psyker Infantry': 'Infanterie psyker',
  'Flying Infantry': 'Infanterie volante',
  'Super-Heavy Walker': 'Marcheur super-lourd',
  'Utility Infantry': 'Infanterie utilitaire',
  'All-Purpose Vehicle': 'Véhicule polyvalent',
  'Jump Infantry': 'Infanterie d’assaut',
  'Flying Monster': 'Monstre volant',
  'Anti-Armour Construct': 'Construct antichar',
  'Light Constructs': 'Constructs légers',
  'Utility Construct': 'Construct utilitaire',
  'Melee Constructs': 'Constructs de mêlée',
  'Super-Heavy Construct': 'Construct super-lourd',
  'Elite Constructs': 'Constructs d’élite',
  Vehicle: 'Véhicule lourd',
};

export const USAGE_META: Record<UsageKey, { fr: string; en: string; shortFr: string; shortEn: string }> = {
  antiInfantry: { fr: 'Anti-Infanterie', en: 'Anti-Infantry', shortFr: 'Anti-Inf.', shortEn: 'Anti-Inf.' },
  antiHeavy: { fr: 'Anti-Inf. lourde', en: 'Anti-Heavy Inf.', shortFr: 'Anti-Lourd', shortEn: 'Anti-Heavy' },
  antiVehicle: { fr: 'Anti-Véhicule', en: 'Anti-Vehicle', shortFr: 'Anti-Véh.', shortEn: 'Anti-Veh.' },
  frontline: { fr: 'Encaissement', en: 'Durability', shortFr: 'Encaissement', shortEn: 'Durability' },
  ranged: { fr: 'Appui feu / Portée', en: 'Ranged Firepower', shortFr: 'Tir portée', shortEn: 'Ranged' },
  mobility: { fr: 'Choc & Mobilité', en: 'Shock & Mobility', shortFr: 'Mobilité', shortEn: 'Mobility' },
};

export const USAGE_KEYS: UsageKey[] = [
  'antiInfantry',
  'antiHeavy',
  'antiVehicle',
  'frontline',
  'ranged',
  'mobility',
];

export const TIER_ORDER: TierGrade[] = ['S', 'A', 'B', 'C', 'D', 'F'];

export const TIER_STYLE: Record<
  TierGrade,
  {
    bg: string;
    border: string;
    text: string;
    pctRange: string;
    topLabelFr: string;
    topLabelEn: string;
    descFr: string;
    descEn: string;
  }
> = {
  S: {
    bg: 'bg-gradient-to-b from-[#33240C] to-[#1A1307]',
    border: 'border-[#C99B3B]/50',
    text: 'text-[#F0CA73]',
    pctRange: '≥ P88',
    topLabelFr: 'Top 12 %',
    topLabelEn: 'Top 12%',
    descFr: 'Dominante · rentabilité exceptionnelle',
    descEn: 'Dominant · exceptional efficiency',
  },
  A: {
    bg: 'bg-gradient-to-b from-[#0E291F] to-[#081712]',
    border: 'border-emerald-500/40',
    text: 'text-emerald-300',
    pctRange: 'P68–87',
    topLabelFr: 'Top 32 %',
    topLabelEn: 'Top 32%',
    descFr: 'Très solide · pilier de liste',
    descEn: 'Strong · reliable army staple',
  },
  B: {
    bg: 'bg-gradient-to-b from-[#112433] to-[#0A151E]',
    border: 'border-sky-500/35',
    text: 'text-sky-300',
    pctRange: 'P45–67',
    topLabelFr: 'Haut-milieu',
    topLabelEn: 'Upper mid',
    descFr: 'Équilibrée · efficace dans son rôle',
    descEn: 'Balanced · solid in role',
  },
  C: {
    bg: 'bg-gradient-to-b from-[#1C2029] to-[#12151C]',
    border: 'border-stone-500/35',
    text: 'text-stone-300',
    pctRange: 'P25–44',
    topLabelFr: 'Milieu',
    topLabelEn: 'Mid',
    descFr: 'Situationnelle · dépend du matchup',
    descEn: 'Situational · matchup dependent',
  },
  D: {
    bg: 'bg-gradient-to-b from-[#2E1B0E] to-[#190F08]',
    border: 'border-orange-500/35',
    text: 'text-orange-300',
    pctRange: 'P10–24',
    topLabelFr: 'Bas',
    topLabelEn: 'Lower',
    descFr: 'Sous-optimale · coûteuse pour son impact',
    descEn: 'Sub-optimal · costly for its impact',
  },
  F: {
    bg: 'bg-gradient-to-b from-[#2F1013] to-[#19090B]',
    border: 'border-red-500/40',
    text: 'text-red-400',
    pctRange: '< P10',
    topLabelFr: 'Bas 10 %',
    topLabelEn: 'Bottom 10%',
    descFr: 'Faible en duel direct / utilitaire pur',
    descEn: 'Weak in direct duels / pure utility',
  },
};

export function labelArmour(a: ArmourType, lang: Lang, short = false): string {
  return short ? ARMOUR_LABEL[a][lang === 'fr' ? 'shortFr' : 'shortEn'] : ARMOUR_LABEL[a][lang];
}

export function labelRole(role: string, lang: Lang): string {
  if (lang === 'en') return role;
  return ROLE_LABEL_FR[role] || role;
}

/** Traductions françaises officielles (Codex Warhammer 40,000 / Dawn of War IV) des 63 unités, indexées par slug. */
export const UNIT_NAME_FR: Record<string, string> = {
  // Space Marines
  'assault-intercessor-squad': 'Escouade d’Intercessors d’Assaut',
  'bladeguard-veteran-squad': 'Escouade de Vétérans Bladeguard',
  captain: 'Capitaine',
  chaplain: 'Chapelain',
  'chief-librarian': 'Maître Archiviste',
  'company-master': 'Maître de Compagnie',
  'eliminator-squad': 'Escouade d’Éliminators',
  'eradicator-squad': 'Escouade d’Éradicators',
  'gladiator-reaper': 'Gladiator Reaper',
  'infiltrator-squad': 'Escouade d’Infiltrators',
  'intercessor-squad': 'Escouade d’Intercessors',
  'invictor-tactical-warsuit': 'Exo-harnais Tactique Invictor',
  'outrider-squad': 'Escouade d’Outriders',
  'redemptor-dreadnought': 'Dreadnought Redemptor',
  'repulsor-executioner': 'Repulsor Executioner',
  'terminator-squad': 'Escouade Terminator',

  // Orks
  'beast-snagga-boyz': 'Boyz Alpagueurs',
  beastboss: 'Boss Alpagueur',
  'beastboss-on-squigosaur': 'Boss Alpagueur sur Squigosaure',
  'bomb-squig-horde-orks': 'Horde de Squigs-bombes',
  buzzsnap: 'Buzzsnap',
  'deff-dread': 'Dread eud’ la Mort',
  deffkoptas: 'Kopters',
  'flash-gitz': 'Frimeurs',
  gorkanaut: 'Gorkanaut',
  gretchin: 'Gretchins',
  gunwagon: 'Chariot Kannon',
  meganobz: 'Méganobz',
  mekboy: 'Mek',
  'shoota-boyz': 'Boyz Fling’',
  'slugga-boyz': 'Boyz Kikoup’',
  'squighog-boyz': 'Boyz sur Squigliers',
  stormboyz: 'Chokboyz',
  warboss: 'Big Boss',
  wurrboy: 'Wurrboy',

  // Nécrons
  'c-tan-shard-of-the-void-dragon': 'Écharde C’tan du Dragon du Néant',
  'canoptek-doomstalker': 'Rôdeur du Destin Canoptek',
  'canoptek-scarabs': 'Scarabées Canoptek',
  'canoptek-spyder': 'Mécarachnide Canoptek',
  'canoptek-wraiths': 'Spectres Canoptek',
  chronomancer: 'Chronomancien',
  deathmarks: 'Traqueurs',
  immortals: 'Immortels',
  'lokhust-heavy-destroyer': 'Destroyer Lourd Lokhust',
  lychguards: 'Factionnaires',
  monolith: 'Monolithe',
  'necron-warriors': 'Guerriers Nécrons',
  'skorpekh-destroyers': 'Destroyers Skorpekh',
  'skorpekh-lord': 'Seigneur Skorpekh',
  'triarch-stalker': 'Rôdeur du Triarcat',

  // Adeptus Mechanicus
  'corpuscarii-electro-priests': 'Électro-prêtres Corpuscarii',
  'cybernetica-datasmith': 'Datasmith Cybernetica',
  'ironstrider-ballistarius': 'Ballistarius Ironstrider',
  'kastelan-robot-maniple': 'Manipule de Robots Kastelan',
  'kataphron-breachers': 'Briseurs Kataphron',
  'kataphron-destroyers': 'Destroyers Kataphron',
  'knight-castellan': 'Chevalier Chambellan',
  'onager-dunecrawler': 'Onagre des Dunes',
  'sicarian-ruststalkers': 'Ruststalkers Sicarians',
  'skitarii-marshal': 'Maréchal Skitarii',
  'skitarii-rangers': 'Rangers Skitarii',
  'skitarii-vanguards': 'Patrouilleurs Skitarii',
  'skorpius-disintegrator': 'Désintégrateur Skorpius',
  technoarcheologist: 'Technoarchéologue',
};

function normalizeSearch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, "'");
}

/** Retourne le nom localisé de l'unité selon la langue active (FR / EN). */
export function getUnitName(unit: { slug: string; name: string }, lang: Lang): string {
  if (lang === 'en') return unit.name;
  return UNIT_NAME_FR[unit.slug] ?? unit.name;
}

/** Recherche bilingue (FR + EN + rôle), insensible aux accents et apostrophes. */
export function matchesUnitSearch(
  unit: { slug: string; name: string; role?: string },
  query: string
): boolean {
  const q = normalizeSearch(query.trim());
  if (!q) return true;
  if (normalizeSearch(unit.name).includes(q)) return true;
  const fr = UNIT_NAME_FR[unit.slug];
  if (fr && normalizeSearch(fr).includes(q)) return true;
  if (unit.role) {
    if (normalizeSearch(unit.role).includes(q)) return true;
    const roleFr = ROLE_LABEL_FR[unit.role];
    if (roleFr && normalizeSearch(roleFr).includes(q)) return true;
  }
  return false;
}

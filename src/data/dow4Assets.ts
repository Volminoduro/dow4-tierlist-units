// Official Dawn of War IV in-game icons & portraits mapping
import type { FactionId } from '../types/dow4';

export interface SpriteCoord {
  c: number;
  r: number;
  ar: string;
}

export const UI_SPRITE_SHEET = './src/assets/game/ui-sprite.webp';

export const UI_SPRITES: Record<string, SpriteCoord> = {
  "u1": {
    "c": 1,
    "r": 0,
    "ar": "29/36"
  },
  "u10": {
    "c": 10,
    "r": 0,
    "ar": "30/36"
  },
  "u11": {
    "c": 11,
    "r": 0,
    "ar": "41/42"
  },
  "u12": {
    "c": 12,
    "r": 0,
    "ar": "33/34"
  },
  "u14": {
    "c": 14,
    "r": 0,
    "ar": "33/38"
  },
  "u15": {
    "c": 15,
    "r": 0,
    "ar": "1/1"
  },
  "u16": {
    "c": 0,
    "r": 1,
    "ar": "40/27"
  },
  "u17": {
    "c": 1,
    "r": 1,
    "ar": "40/37"
  },
  "u19": {
    "c": 3,
    "r": 1,
    "ar": "40/23"
  },
  "vet1": {
    "c": 4,
    "r": 1,
    "ar": "1/1"
  },
  "vet2": {
    "c": 6,
    "r": 1,
    "ar": "1/1"
  },
  "vet3": {
    "c": 7,
    "r": 1,
    "ar": "1/1"
  },
  "vet4": {
    "c": 8,
    "r": 1,
    "ar": "1/1"
  },
  "vet5": {
    "c": 9,
    "r": 1,
    "ar": "1/1"
  },
  "vet6": {
    "c": 10,
    "r": 1,
    "ar": "1/1"
  },
  "vet7": {
    "c": 11,
    "r": 1,
    "ar": "1/1"
  },
  "vet8": {
    "c": 12,
    "r": 1,
    "ar": "1/1"
  },
  "vet9": {
    "c": 13,
    "r": 1,
    "ar": "1/1"
  },
  "vet10": {
    "c": 5,
    "r": 1,
    "ar": "1/1"
  },
  "u30": {
    "c": 14,
    "r": 1,
    "ar": "1/1"
  },
  "u31": {
    "c": 15,
    "r": 1,
    "ar": "108/116"
  },
  "u33": {
    "c": 1,
    "r": 2,
    "ar": "56/96"
  },
  "u41": {
    "c": 9,
    "r": 2,
    "ar": "74/48"
  },
  "u42": {
    "c": 10,
    "r": 2,
    "ar": "50/60"
  },
  "u44": {
    "c": 12,
    "r": 2,
    "ar": "118/165"
  },
  "u46": {
    "c": 14,
    "r": 2,
    "ar": "1/1"
  },
  "u47": {
    "c": 15,
    "r": 2,
    "ar": "74/82"
  },
  "u50": {
    "c": 2,
    "r": 3,
    "ar": "58/60"
  },
  "u51": {
    "c": 3,
    "r": 3,
    "ar": "1/1"
  },
  "u6": {
    "c": 6,
    "r": 0,
    "ar": "1/1"
  },
  "u7": {
    "c": 7,
    "r": 0,
    "ar": "29/36"
  },
  "u8": {
    "c": 8,
    "r": 0,
    "ar": "1/1"
  },
  "u9": {
    "c": 9,
    "r": 0,
    "ar": "37/36"
  }
};

export const FACTION_SIGILS: Record<FactionId, string> = {
  'space-marines': './src/assets/game/factions/space-marines.webp',
  orks: './src/assets/game/factions/orks.webp',
  necrons: './src/assets/game/factions/necrons.webp',
  'adeptus-mechanicus': './src/assets/game/factions/adeptus-mechanicus.webp',
};

export const RESOURCE_ICONS = {
  req: './src/assets/game/res/req.webp',
  pow: './src/assets/game/res/pow.webp',
  dom: './src/assets/game/res/dom.webp',
  waaagh: './src/assets/game/res/waaagh.webp',
} as const;

export const UNIT_TYPE_SPRITES: Record<string, { sprite: string; label: string }> = {
  "assault-intercessor-squad": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "beast-snagga-boyz": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "beastboss": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "beastboss-on-squigosaur": {
    "sprite": "u14",
    "label": "Mobility"
  },
  "bladeguard-veteran-squad": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "bomb-squig-horde-orks": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "buzzsnap": {
    "sprite": "u16",
    "label": "Psychic"
  },
  "c-tan-shard-of-the-void-dragon": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "canoptek-doomstalker": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "canoptek-scarabs": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "canoptek-spyder": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "canoptek-wraiths": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "captain": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "chaplain": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "chief-librarian": {
    "sprite": "u16",
    "label": "Psychic"
  },
  "chronomancer": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "company-master": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "corpuscarii-electro-priests": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "cybernetica-datasmith": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "deathmarks": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "deff-dread": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "deffkoptas": {
    "sprite": "u17",
    "label": "Rocket"
  },
  "eliminator-squad": {
    "sprite": "u30",
    "label": "Sniper"
  },
  "eradicator-squad": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "flash-gitz": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "gladiator-reaper": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "gorkanaut": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "gretchin": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "gunwagon": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "immortals": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "infiltrator-squad": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "intercessor-squad": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "invictor-tactical-warsuit": {
    "sprite": "u7",
    "label": "Flame"
  },
  "ironstrider-ballistarius": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "kastelan-robot-maniple": {
    "sprite": "u7",
    "label": "Flame"
  },
  "kataphron-breachers": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "kataphron-destroyers": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "knight-castellan": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "lokhust-heavy-destroyer": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "lychguards": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "meganobz": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "mekboy": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "monolith": {
    "sprite": "u1",
    "label": "Armour piercing"
  },
  "necron-warriors": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "onager-dunecrawler": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "outrider-squad": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "redemptor-dreadnought": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "repulsor-executioner": {
    "sprite": "u6",
    "label": "Energy blast"
  },
  "shoota-boyz": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "sicarian-ruststalkers": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "skitarii-marshal": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "skitarii-rangers": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "skitarii-vanguards": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "skorpekh-destroyers": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "skorpekh-lord": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "skorpius-disintegrator": {
    "sprite": "u19",
    "label": "Shell"
  },
  "slugga-boyz": {
    "sprite": "u11",
    "label": "Light melee"
  },
  "squighog-boyz": {
    "sprite": "u14",
    "label": "Mobility"
  },
  "stormboyz": {
    "sprite": "u10",
    "label": "Jump"
  },
  "technoarcheologist": {
    "sprite": "u12",
    "label": "Light ranged"
  },
  "terminator-squad": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "triarch-stalker": {
    "sprite": "u9",
    "label": "Heavy ranged"
  },
  "warboss": {
    "sprite": "u8",
    "label": "Heavy melee"
  },
  "wurrboy": {
    "sprite": "u16",
    "label": "Psychic"
  }
};

export function getUnitPortraitPath(slug: string): string {
  return `./src/assets/game/units/${slug}.webp`;
}

export function getTechIconPath(techId: string): string {
  return `./src/assets/game/techs/${techId}.webp`;
}

export function getVeterancySprite(level: number): string | null {
  const lvl = Math.max(0, Math.min(10, Math.round(level || 0)));
  return lvl > 0 ? `vet${lvl}` : null;
}

import {
  RESOURCE_ICONS,
  UI_SPRITES,
  UI_SPRITE_SHEET,
  UNIT_TYPE_SPRITES,
  getUnitPortraitPath,
} from '../data/dow4Assets';
import type { Dow4Unit, FactionTech, Lang } from '../types/dow4';

interface GameSpriteProps {
  spriteId: string;
  title?: string;
  className?: string;
}

/** Renders an authentic in-game Dawn of War IV UI icon from ui-sprite.webp */
export function GameSprite({ spriteId, title, className = 'w-4 h-4' }: GameSpriteProps) {
  const coord = UI_SPRITES[spriteId];
  if (!coord) return null;

  return (
    <span
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      title={title}
      className={`inline-block shrink-0 ${className}`}
      style={{
        backgroundImage: `url('${UI_SPRITE_SHEET}')`,
        backgroundPosition: `calc(${coord.c} * 100% / 15) calc(${coord.r} * 100% / 3)`,
        backgroundSize: '1600% 400%',
        backgroundRepeat: 'no-repeat',
      }}
    />
  );
}

interface RoleIconProps {
  unit: Dow4Unit;
  className?: string;
}

/** Renders the unit's official in-game tactical type icon (Light melee, Sniper, Flame, etc.) */
export function RoleIcon({ unit, className = 'w-4 h-4' }: RoleIconProps) {
  const meta = UNIT_TYPE_SPRITES[unit.slug];
  if (meta?.sprite && UI_SPRITES[meta.sprite]) {
    return <GameSprite spriteId={meta.sprite} title={meta.label} className={className} />;
  }
  return <GameSprite spriteId="u12" className={className} />;
}

interface UnitPortraitProps {
  unit: Dow4Unit;
  className?: string;
}

/** Renders the unit's official in-game portrait card art */
export function UnitPortrait({ unit, className = 'w-10 h-14' }: UnitPortraitProps) {
  return (
    <img
      src={getUnitPortraitPath(unit.slug)}
      alt={unit.name}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`object-cover object-top bg-[#090B0E] shrink-0 ${className}`}
    />
  );
}

interface ResourceIconProps {
  kind: keyof typeof RESOURCE_ICONS;
  alt?: string;
  className?: string;
}

/** Renders an official in-game Dawn of War IV resource icon (Requisition, Power, Dominion, Waaagh!) */
export function ResourceIcon({ kind, alt = '', className = 'w-3.5 h-3.5' }: ResourceIconProps) {
  return (
    <img
      src={RESOURCE_ICONS[kind]}
      alt={alt}
      aria-hidden={alt ? undefined : true}
      referrerPolicy="no-referrer"
      className={`inline-block object-contain shrink-0 ${className}`}
    />
  );
}

interface TechEffectIconProps {
  tech: FactionTech;
  lang?: Lang;
  className?: string;
}

/** Affiche l'icône officielle en jeu (ui-sprite / ressource) reflétant l'effet principal d'une recherche */
export function TechEffectIcon({ tech, lang = 'fr', className = 'w-3.5 h-3.5' }: TechEffectIconProps) {
  let maxVet = 0;
  let hasCost = false;
  let hasPen = false;
  let hasDefense = false;
  let hasHp = false;
  let hasMeleeDps = false;
  let hasRangedDps = false;
  let hasCoverDps = false;

  for (const eff of tech.effects) {
    if (eff.minVetLevel && eff.minVetLevel > maxVet) maxVet = eff.minVetLevel;
    if ((eff.costMult !== undefined && eff.costMult < 1) || (eff.upkeepMult !== undefined && eff.upkeepMult < 1)) {
      hasCost = true;
    }
    if (eff.penBonus && eff.penBonus > 0) hasPen = true;
    if (
      (eff.armBonus && eff.armBonus > 0) ||
      (eff.invSaveBonus && eff.invSaveBonus > 0) ||
      (eff.aocMult && eff.aocMult > 1) ||
      (eff.meleeTakenMult !== undefined && eff.meleeTakenMult < 1) ||
      (eff.splashTakenMult !== undefined && eff.splashTakenMult < 1)
    ) {
      hasDefense = true;
    }
    if (
      (eff.hpMult && eff.hpMult > 1) ||
      (eff.hpBonus && eff.hpBonus > 0) ||
      (eff.regenHpSecBonus && eff.regenHpSecBonus > 0)
    ) {
      hasHp = true;
    }
    if (eff.meleeDpsMult && eff.meleeDpsMult > 1) hasMeleeDps = true;
    if (eff.rangedDpsMult && eff.rangedDpsMult > 1) hasRangedDps = true;
    if (eff.coverDpsMult && eff.coverDpsMult > 1) hasCoverDps = true;
  }

  if (maxVet >= 3) {
    return <GameSprite spriteId="vet3" title={lang === 'fr' ? 'Vétérance de départ (XP)' : 'Starting Veterancy (XP)'} className={className} />;
  }
  if (maxVet >= 1) {
    return <GameSprite spriteId="vet1" title={lang === 'fr' ? 'Vétérance de départ (XP)' : 'Starting Veterancy (XP)'} className={className} />;
  }
  if (hasCost) {
    return (
      <ResourceIcon
        kind="req"
        alt={lang === 'fr' ? 'Réduction de coût / entretien' : 'Cost / upkeep reduction'}
        className={className}
      />
    );
  }
  if (hasPen) {
    return <GameSprite spriteId="u1" title={lang === 'fr' ? 'Pénétration d’armure (PA)' : 'Armour Penetration (AP)'} className={className} />;
  }
  if (hasDefense) {
    return <GameSprite spriteId="u42" title={lang === 'fr' ? 'Armure / Défense' : 'Armour / Defense'} className={className} />;
  }
  if (hasHp) {
    return <GameSprite spriteId="u46" title={lang === 'fr' ? 'Points de vie / Régénération' : 'Hit points / Regeneration'} className={className} />;
  }
  if (hasCoverDps) {
    return <GameSprite spriteId="u30" title={lang === 'fr' ? 'Dégâts sous couvert' : 'Cover damage'} className={className} />;
  }
  if (hasMeleeDps && !hasRangedDps) {
    return <GameSprite spriteId="u50" title={lang === 'fr' ? 'Dégâts de mêlée' : 'Melee damage'} className={className} />;
  }
  if (hasRangedDps && !hasMeleeDps) {
    return <GameSprite spriteId="u51" title={lang === 'fr' ? 'Dégâts à distance' : 'Ranged damage'} className={className} />;
  }
  return <GameSprite spriteId="u6" title={lang === 'fr' ? 'Dégâts globaux' : 'All weapon damage'} className={className} />;
}

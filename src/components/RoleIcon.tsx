import {
  RESOURCE_ICONS,
  UI_SPRITES,
  UI_SPRITE_SHEET,
  UNIT_TYPE_SPRITES,
  getTechIconPath,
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

interface TechIconProps {
  tech: FactionTech;
  lang?: Lang;
  className?: string;
}

/** Affiche l'icône officielle en jeu de la technologie Dawn of War IV */
export function TechIcon({ tech, lang = 'fr', className = 'w-8 h-8' }: TechIconProps) {
  const label = lang === 'fr' ? tech.nameFr : tech.nameEn;
  return (
    <img
      src={getTechIconPath(tech.id)}
      alt={label}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={`object-cover bg-[#0B0C0E] shrink-0 ${className}`}
    />
  );
}

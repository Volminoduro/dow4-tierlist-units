import type { CompMetaSnapshot, RankedArmyComp } from './compOptimizer';
import type { ArmyConstraints, SimSettings } from '../types/dow4';

/** Version du format / simulateur pour invalider automatiquement les caches obsolètes (v10 : résolution simultanée des deux camps et couvert à l’arrêt en combat d’armées). */
export const COMPS_POOL_VERSION = 10;

export interface SerializedCompMetaSnapshot
  extends Omit<CompMetaSnapshot, 'constraints' | 'allComps'> {
  constraints: Omit<ArmyConstraints, 'maxBudget'> & {
    maxBudget: number | null;
  };
}

export interface CompsPoolFile {
  version: number;
  generatedAt: string;
  generationsPerPreset: number;
  presets: Record<string, SerializedCompMetaSnapshot>;
}

/**
 * Construit une clé canonique stable identifiant l'ensemble des paramètres de combat
 * et contraintes qui influencent les batailles d'armées et le classement Elo.
 */
export function makeCompsPoolKey(
  settings: SimSettings,
  constraints: ArmyConstraints,
  includeCommander: boolean,
  useBestWargear: boolean
): string {
  const budgetPart = constraints.frame === 'budget' ? String(constraints.maxBudget) : 'inf';
  const disabledTechs = settings.useFactionTechs
    ? [...settings.disabledTechIds].sort().join(',')
    : '';
  const techPart = settings.useFactionTechs ? `1:${disabledTechs}` : '0';

  return [
    `v${COMPS_POOL_VERSION}`,
    `f=${constraints.frame}`,
    `p=${constraints.popCap}`,
    `b=${budgetPart}`,
    `cmd=${includeCommander ? 1 : 0}`,
    `wg=${useBestWargear ? 1 : 0}`,
    `vet=${settings.veterancyLevel}`,
    `tech=${techPart}`,
    `cov=${settings.useCover ? 1 : 0}`,
    `pas=${settings.useFactionPassives ? 1 : 0}`,
    `ab=${settings.useActiveAbilities ? 1 : 0}`,
    `d=${settings.startDistance}`,
    `pw=${settings.powerWeight}`,
    `dw=${settings.dominionWeight}`,
    `up=${settings.upkeepMinutes}`,
    `rf=${settings.includeReinforce ? 1 : 0}`,
  ].join('|');
}

/** Restaure `Infinity` pour `constraints.maxBudget` et reconstruit `allComps` trié par Elo. */
export function hydrateCompSnapshot(raw: SerializedCompMetaSnapshot): CompMetaSnapshot {
  const allComps: RankedArmyComp[] = raw.factions
    .flatMap((r) => r.topComps)
    .sort((a, b) => b.elo - a.elo || b.avgMargin - a.avgMargin || b.winRate - a.winRate);

  return {
    ...raw,
    allComps,
    constraints: {
      ...raw.constraints,
      maxBudget:
        raw.constraints.frame === 'budget' && typeof raw.constraints.maxBudget === 'number'
          ? raw.constraints.maxBudget
          : Number.POSITIVE_INFINITY,
    },
  };
}

/** Convertit un `CompMetaSnapshot` en forme JSON compacte (sans doublon `allComps`, `Infinity` -> `null`). */
export function serializeCompSnapshot(snap: CompMetaSnapshot): SerializedCompMetaSnapshot {
  const { allComps: _omit, ...rest } = snap;
  return {
    ...rest,
    constraints: {
      ...snap.constraints,
      maxBudget:
        snap.constraints.frame === 'budget' && Number.isFinite(snap.constraints.maxBudget)
          ? snap.constraints.maxBudget
          : null,
    },
  };
}

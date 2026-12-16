import rawDuelsPresets from '../data/duelsPresets.json';
import type { Dow4Unit, SimSettings } from '../types/dow4';
import { type DuelComputationResult, type RawDuelRowData, finalizeDuelComputation } from './dow4Sim';
import {
  DUELS_PRESETS_VERSION,
  type DuelsPresetsFile,
  makeRawDuelPresetKey,
  unpackRawDuelRows,
} from './duelsPresetsKey';

const PRESETS_FILE = rawDuelsPresets as unknown as DuelsPresetsFile;
const unpackedCache = new Map<string, RawDuelRowData[]>();

/**
 * Retourne instantanément (< 1 ms) le résultat pré-calculé de la matrice de duels
 * si la configuration courante correspond à un preset stocké dans duelsPresets.json
 * (calcul unifié, Aucune techno / Techs max, XP 0/3/6/10, 200/180 pop, renforcement actif/inactif,
 * quelle que soit la vue d'équipement Base/Meilleur/Tous ou la portée Globale/Armure).
 *
 * Retourne `null` pour toute configuration personnalisée (cases techno décochées individuellement,
 * niveau d'XP intermédiaire, pondérations ou réglages avancés modifiés), déclenchant alors
 * le recalcul en direct dans le Web Worker.
 */
export function getPrecomputedDuels(
  units: Dow4Unit[],
  settings: SimSettings
): DuelComputationResult | null {
  if (
    !PRESETS_FILE ||
    PRESETS_FILE.version !== DUELS_PRESETS_VERSION ||
    PRESETS_FILE.unitCount !== units.length
  ) {
    return null;
  }

  const key = makeRawDuelPresetKey(settings);
  let rawRows = unpackedCache.get(key);
  if (!rawRows) {
    const packed = PRESETS_FILE.presets?.[key];
    if (!packed) return null;
    rawRows = unpackRawDuelRows(packed, units);
    unpackedCache.set(key, rawRows);
  }

  return finalizeDuelComputation(rawRows, units, settings);
}

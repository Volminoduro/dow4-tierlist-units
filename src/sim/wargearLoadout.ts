import type { Dow4Unit, WargearComponentRef, WargearOption } from '../types/dow4';

const SQUAD_SIZE_RE = /^(mobbin' up|undying legions|force augmentation)\b/i;
const BOSS_NOB_RE = /^boss nob$/i;
const JUMP_PACK_RE = /^jump packs$/i;
const ACCESSORY_RE = /^(auxiliary grenade launcher)$/i;
const SERGEANT_RE = /^(power sword\/hand flamer|thunder hammer\/plasma pistol)$/i;

/**
 * Règles vérifiées des emplacements d'équipement dans Dawn of War IV (Wikily / GameWatcher) :
 * - `maxSlots` : nombre d'emplacements d'arme par figurine achetables (ex. 3 sur Spectres Canoptek, Méganobz, Briseurs Kataphron, Skitarii ; 2 sur Boyz Alpagueurs, Kastelan).
 * - `wholeSquadSwap` : l'arme remplace l'équipement de TOUTE l'escouade (et s'applique donc aussi aux figurines ajoutées par Mobbin' Up / Undying Legions / Force Augmentation).
 * - `range` : portée propre de l'arme lorsqu'elle diffère de la portée de base (ex. Canoptek Wraiths portée 40).
 */
interface AtomicWargearRule {
  maxSlots?: number;
  wholeSquadSwap?: boolean;
  range?: number;
}

const ATOMIC_WARGEAR_RULES: Record<string, Record<string, AtomicWargearRule>> = {
  'canoptek-wraiths': {
    'particle caster': { maxSlots: 3, range: 40 },
    'transdimensional beamer': { maxSlots: 3, range: 40 },
  },
  'beast-snagga-boyz': {
    'thump gun': { maxSlots: 2 },
  },
  meganobz: {
    'kombi-skorcha': { maxSlots: 3 },
    'kombi-rokkit launcha': { maxSlots: 3 },
  },
  'kastelan-robot-maniple': {
    'heavy phosphor blaster': { maxSlots: 2, range: 65 },
  },
  'kataphron-breachers': {
    'torsion cannon/hydraulic claw': { maxSlots: 3 },
  },
  'skitarii-rangers': {
    'transuranic arquebus': { maxSlots: 3, range: 70 },
  },
  'skitarii-vanguards': {
    'plasma caliver': { maxSlots: 3 },
  },
  'necron-warriors': {
    'gauss reapers': { wholeSquadSwap: true },
  },
  immortals: {
    'tesla carbines': { wholeSquadSwap: true },
  },
  'kataphron-destroyers': {
    'cognis flamers': { wholeSquadSwap: true },
    'plasma culverins': { wholeSquadSwap: true },
  },
  'intercessor-squad': {
    'stalker bolt rifles': { wholeSquadSwap: true },
    'auto bolt rifles': { wholeSquadSwap: true },
  },
  'eliminator-squad': {
    'las fusils': { wholeSquadSwap: true },
    'instigator bolt carbine': { wholeSquadSwap: true },
  },
  'eradicator-squad': {
    'heavy melta rifles': { wholeSquadSwap: true },
  },
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function zeros11(): number[] {
  return [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
}

function isZeroGrid(g: number[] | null): boolean {
  return !g || g.every((v) => v <= 0.01);
}

function estimateAtomicAddedModels(unit: Dow4Unit, wg: WargearOption): number {
  if (wg.modelsBonus !== undefined) return wg.modelsBonus;
  if (unit.models <= 1 || wg.hpBonus <= 0) return 0;
  if (!SQUAD_SIZE_RE.test(wg.name) && !BOSS_NOB_RE.test(wg.name)) return 0;
  if (BOSS_NOB_RE.test(wg.name)) return 1;
  const hpPerModel = Math.max(1, unit.hp / unit.models);
  return Math.max(1, Math.round(wg.hpBonus / hpPerModel));
}

function dropsRanged(wg: WargearOption): boolean {
  return !wg.rangedByArmour && !!wg.meleeByArmour && /(shield|killsaw)/i.test(wg.name);
}

function getAtomicWargearMinVetLevel(name: string): number | undefined {
  const n = name.trim();
  if (/^boss nob$/i.test(n)) return 1;
  if (/^mobbin' up i$/i.test(n)) return 3;
  if (/^mobbin' up ii$/i.test(n)) return 6;
  return undefined;
}

/**
 * Compose un profil `WargearOption` exact à partir d'une liste d'équipements atomiques
 * et de leur nombre d'emplacements (`slots >= 1`).
 *
 * Gère fidèlement :
 * - les armes par figurine multi-slots (ex. 1..3 Particle Caster / Transdimensional Beamer, 1..2 Thump Gun),
 * - les échanges d'armement sur toute l'escouade (ex. Gauss Reapers, Tesla Carbines, Plasma Culverins),
 * - le cumul avec les augmentations d'effectif (Mobbin' Up I/II, Undying Legions I/II, Force Augmentation I/II),
 * - le cumul avec les emplacements indépendants (Boss Nob, Jump Packs, Sergent, Lance-grenades auxiliaire, Reliques Commandant).
 */
export function composeWargearSelection(
  unit: Dow4Unit,
  refs: WargearComponentRef[]
): WargearOption | null {
  const validRefs = refs
    .filter((r) => r.slots > 0 && r.idx >= 0 && r.idx < unit.wargear.length && !unit.wargear[r.idx].combinedFrom)
    .map((r) => {
      const wg = unit.wargear[r.idx];
      const cap = wg.maxSlots ?? 1;
      return { idx: r.idx, slots: Math.min(cap, Math.max(1, Math.round(r.slots))) };
    });

  if (validRefs.length === 0) return null;

  // Si un seul équipement atomique à 1 slot est sélectionné, retourner directement l'original
  if (validRefs.length === 1 && validRefs[0].slots === 1) {
    return unit.wargear[validRefs[0].idx];
  }

  let req = 0;
  let pow = 0;
  let dom = 0;
  let hpBonus = 0;
  let armBonus = 0;
  let modelsBonus = 0;
  let minVetLevel = 0;
  let rangeOverride: number | undefined;
  let droppedRanged = false;

  const baseR = unit.rangedByArmour ? [...unit.rangedByArmour] : zeros11();
  const baseM = unit.meleeByArmour ? [...unit.meleeByArmour] : zeros11();

  // Séparer : (a) augmentation d'effectif (Mobbin' Up / Undying Legions / Force Augmentation),
  // (b) swap d'arme d'escouade entière, (c) ajouts / remplacements par figurine (multi-slots, Boss Nob, Sergent, etc.)
  let squadSizeRef: WargearComponentRef | null = null;
  let wholeSquadWeaponRef: WargearComponentRef | null = null;
  const perMemberRefs: WargearComponentRef[] = [];

  for (const ref of validRefs) {
    const wg = unit.wargear[ref.idx];
    req += wg.req * ref.slots;
    pow += wg.pow * ref.slots;
    dom += wg.dom * ref.slots;
    hpBonus += wg.hpBonus * ref.slots;
    armBonus += wg.armBonus * ref.slots;
    modelsBonus += estimateAtomicAddedModels(unit, wg) * ref.slots;
    if (wg.minVetLevel && wg.minVetLevel > minVetLevel) minVetLevel = wg.minVetLevel;
    if (wg.range !== undefined) rangeOverride = wg.range;
    if (dropsRanged(wg)) droppedRanged = true;

    if (SQUAD_SIZE_RE.test(wg.name)) {
      squadSizeRef = ref;
    } else if (wg.wholeSquadSwap) {
      wholeSquadWeaponRef = ref;
    } else {
      perMemberRefs.push(ref);
    }
  }

  // Facteur d'effectif apporté par Mobbin' Up / Undying Legions / Force Augmentation
  const squadAddedModels = squadSizeRef
    ? estimateAtomicAddedModels(unit, unit.wargear[squadSizeRef.idx])
    : 0;
  const squadScale = unit.models > 0 ? (unit.models + squadAddedModels) / unit.models : 1;

  // Base de départ des grilles (soit escouade agrandie, soit escouade de base)
  let rGrid: number[] = zeros11();
  let mGrid: number[] = zeros11();

  if (wholeSquadWeaponRef) {
    const wWg = unit.wargear[wholeSquadWeaponRef.idx];
    const wR = wWg.rangedByArmour ?? baseR;
    const wM = wWg.meleeByArmour ?? baseM;
    for (let i = 0; i < 11; i++) {
      rGrid[i] = wR[i] * squadScale;
      mGrid[i] = wM[i] * squadScale;
    }
  } else if (squadSizeRef) {
    const sWg = unit.wargear[squadSizeRef.idx];
    const sR = sWg.rangedByArmour ?? baseR.map((v) => v * squadScale);
    const sM = sWg.meleeByArmour ?? baseM.map((v) => v * squadScale);
    for (let i = 0; i < 11; i++) {
      rGrid[i] = sR[i];
      mGrid[i] = sM[i];
    }
  } else {
    for (let i = 0; i < 11; i++) {
      rGrid[i] = baseR[i];
      mGrid[i] = baseM[i];
    }
  }

  // Ajouter les deltas par figurine / slot (ex. 3× Particle Caster, 2× Thump Gun, Boss Nob, Sergent...)
  for (const ref of perMemberRefs) {
    const wg = unit.wargear[ref.idx];
    if (wg.rangedByArmour) {
      for (let i = 0; i < 11; i++) {
        const delta = wg.rangedByArmour[i] - baseR[i];
        rGrid[i] = Math.max(0, rGrid[i] + delta * ref.slots);
      }
    }
    if (wg.meleeByArmour) {
      for (let i = 0; i < 11; i++) {
        const delta = wg.meleeByArmour[i] - baseM[i];
        mGrid[i] = Math.max(0, mGrid[i] + delta * ref.slots);
      }
    }
  }

  if (droppedRanged) {
    rGrid = zeros11();
  }

  const finalR = isZeroGrid(rGrid) ? null : rGrid.map(round1);
  const finalM = isZeroGrid(mGrid) ? null : mGrid.map(round1);

  // Construire un nom clair et concis (Armement en premier, puis Chef/Sergent/Accessoire, puis Effectif)
  const orderedRefs = [...validRefs].sort((a, b) => {
    const score = (idx: number) => {
      const name = unit.wargear[idx].name;
      if (SQUAD_SIZE_RE.test(name)) return 4;
      if (ACCESSORY_RE.test(name) || JUMP_PACK_RE.test(name)) return 3;
      if (BOSS_NOB_RE.test(name) || SERGEANT_RE.test(name)) return 2;
      return 1;
    };
    return score(a.idx) - score(b.idx) || a.idx - b.idx;
  });

  const label = orderedRefs
    .map((r) => {
      const n = unit.wargear[r.idx].name;
      return r.slots > 1 ? `${n} ×${r.slots}` : n;
    })
    .join(' + ');

  return {
    name: label,
    req,
    pow,
    dom,
    hpBonus,
    armBonus,
    modelsBonus: modelsBonus > 0 ? modelsBonus : undefined,
    minVetLevel: minVetLevel > 0 ? minVetLevel : undefined,
    range: rangeOverride,
    rangedByArmour: finalR,
    meleeByArmour: finalM,
    combinedFrom: orderedRefs,
  };
}

/** Vérifie si un équipement atomique modifie les stats ou débloque une capacité active simulée. */
function isCombatRelevantAtomic(wg: WargearOption): boolean {
  return Boolean(
    wg.rangedByArmour ||
      wg.meleeByArmour ||
      wg.hpBonus > 0 ||
      wg.armBonus > 0 ||
      /jump packs|auxiliary grenade launcher|helix gauntlet|flashy stikkbombz/i.test(wg.name)
  );
}

/**
 * Enrichit les unités avec :
 * 1. Les métadonnées vérifiées (`maxSlots`, `wholeSquadSwap`, `range`, `minVetLevel`) sur leurs équipements atomiques.
 * 2. Les variantes complètes multi-slots (`×2` / `×3`) et combinées (`Armement + Effectif / Chef / Sergent / Mobilité`)
 *    pour que la tier list (`Meilleur` / `Tous`), le laboratoire de duels et l'optimiseur Elo évaluent les vrais builds du jeu.
 */
export function expandUnitWargearLoadouts(units: Dow4Unit[]): Dow4Unit[] {
  return units.map((rawUnit) => {
    const unitRules = ATOMIC_WARGEAR_RULES[rawUnit.slug];
    const atomicWargear: WargearOption[] = rawUnit.wargear
      .filter((wg) => !wg.combinedFrom)
      .map((wg) => {
        const rule = unitRules?.[wg.name.trim().toLowerCase()];
        const minVet = wg.minVetLevel ?? getAtomicWargearMinVetLevel(wg.name);
        if (!rule && minVet === undefined) return wg;
        return {
          ...wg,
          ...(rule?.maxSlots !== undefined ? { maxSlots: rule.maxSlots } : {}),
          ...(rule?.wholeSquadSwap !== undefined ? { wholeSquadSwap: rule.wholeSquadSwap } : {}),
          ...(rule?.range !== undefined && wg.range === undefined ? { range: rule.range } : {}),
          ...(minVet !== undefined ? { minVetLevel: minVet } : {}),
        };
      });

    const enriched: Dow4Unit = { ...rawUnit, wargear: atomicWargear };
    if (enriched.kind !== 'unit' || atomicWargear.length === 0) {
      // Pour les Commandants : ajouter uniquement les combinaisons Arme + Défense statique pertinente
      // (ex. Warboss : Arme + Ded 'Ard Armour ; Skitarii Marshal : Arme + Hardened Commander + Directed Binharic)
      if (enriched.kind === 'commander' && atomicWargear.length >= 2) {
        const cmdCombos: WargearOption[] = [];
        const weaponIdxs: number[] = [];
        const staticDefIdxs: number[] = [];
        atomicWargear.forEach((wg, idx) => {
          const isHardened = /hardened commander/i.test(wg.name);
          if (isHardened || ((wg.hpBonus > 0 || wg.armBonus > 0) && !wg.rangedByArmour && !wg.meleeByArmour)) {
            staticDefIdxs.push(idx);
          } else if (wg.rangedByArmour || wg.meleeByArmour || /thunder hammer\/storm shield/i.test(wg.name)) {
            weaponIdxs.push(idx);
          }
        });
        if (weaponIdxs.length > 0 && staticDefIdxs.length > 0) {
          for (const wIdx of weaponIdxs) {
            const refs: WargearComponentRef[] = [
              { idx: wIdx, slots: 1 },
              ...staticDefIdxs.map((dIdx) => ({ idx: dIdx, slots: 1 })),
            ];
            const comp = composeWargearSelection(enriched, refs);
            if (comp) cmdCombos.push(comp);
          }
        }
        return cmdCombos.length > 0
          ? { ...enriched, wargear: [...atomicWargear, ...cmdCombos] }
          : enriched;
      }
      return enriched;
    }

    // Classer les équipements atomiques d'escouade par colonne
    const weaponIdxs: number[] = [];
    const squadSizeIdxs: number[] = [];
    const leaderIdxs: number[] = [];
    const sergeantIdxs: number[] = [];
    const mobilityIdxs: number[] = [];
    const accessoryIdxs: number[] = [];

    atomicWargear.forEach((wg, idx) => {
      if (!isCombatRelevantAtomic(wg)) return;
      if (SQUAD_SIZE_RE.test(wg.name)) squadSizeIdxs.push(idx);
      else if (BOSS_NOB_RE.test(wg.name)) leaderIdxs.push(idx);
      else if (SERGEANT_RE.test(wg.name)) sergeantIdxs.push(idx);
      else if (JUMP_PACK_RE.test(wg.name)) mobilityIdxs.push(idx);
      else if (ACCESSORY_RE.test(wg.name)) accessoryIdxs.push(idx);
      else if (enriched.slug !== 'infiltrator-squad' && enriched.slug !== 'canoptek-spyder' && enriched.slug !== 'cybernetica-datasmith') {
        weaponIdxs.push(idx);
      }
    });

    // Trier Mobbin' Up / Undying Legions / Force Augmentation (I avant II)
    squadSizeIdxs.sort((a, b) => atomicWargear[a].name.localeCompare(atomicWargear[b].name));
    const maxSquadSizeIdx = squadSizeIdxs.length > 0 ? squadSizeIdxs[squadSizeIdxs.length - 1] : -1;

    const synthetic: WargearOption[] = [];
    const seenKeys = new Set<string>();
    const addCombo = (refs: WargearComponentRef[]) => {
      const comp = composeWargearSelection(enriched, refs);
      if (!comp || !comp.combinedFrom) return;
      const key = comp.combinedFrom.map((r) => `${r.idx}:${r.slots}`).join('|');
      if (seenKeys.has(key)) return;
      seenKeys.add(key);
      synthetic.push(comp);
    };

    // 1. Variantes plein-slots (×2 / ×3) pour chaque arme multi-slots
    for (const wIdx of weaponIdxs) {
      const maxS = atomicWargear[wIdx].maxSlots ?? 1;
      if (maxS > 1) {
        addCombo([{ idx: wIdx, slots: maxS }]);
      }
    }

    // 1b. Variantes mixtes multi-slots (ex. Méganobz 2× Kombi-Skorcha + 1× Kombi-Rokkit Launcha, Spectres Canoptek 2× Particle Caster + 1× Transdimensional Beamer)
    const multiSlotWeapons = weaponIdxs.filter((wIdx) => (atomicWargear[wIdx].maxSlots ?? 1) > 1);
    const mixedWeaponCombos: WargearComponentRef[][] = [];
    if (multiSlotWeapons.length >= 2) {
      for (let i = 0; i < multiSlotWeapons.length; i++) {
        for (let j = i + 1; j < multiSlotWeapons.length; j++) {
          const wA = multiSlotWeapons[i];
          const wB = multiSlotWeapons[j];
          const cap = Math.min(atomicWargear[wA].maxSlots ?? 1, atomicWargear[wB].maxSlots ?? 1);
          for (let sA = 1; sA < cap; sA++) {
            const sB = cap - sA;
            const combo: WargearComponentRef[] = [
              { idx: wA, slots: sA },
              { idx: wB, slots: sB },
            ];
            mixedWeaponCombos.push(combo);
            addCombo(combo);
          }
        }
      }
    }

    // 2. Combinaisons Armement (plein-slots + mixtes) + Effectif max (et Boss Nob si présent)
    if (maxSquadSizeIdx >= 0) {
      for (const wIdx of weaponIdxs) {
        const maxS = atomicWargear[wIdx].maxSlots ?? 1;
        addCombo([
          { idx: wIdx, slots: maxS },
          { idx: maxSquadSizeIdx, slots: 1 },
        ]);
        // Si Boss Nob est aussi présent (Shoota Boyz / Slugga Boyz), ajouter Arme + Boss Nob + Mobbin' Up II
        for (const lIdx of leaderIdxs) {
          addCombo([
            { idx: wIdx, slots: maxS },
            { idx: lIdx, slots: 1 },
            { idx: maxSquadSizeIdx, slots: 1 },
          ]);
        }
      }
      for (const combo of mixedWeaponCombos) {
        addCombo([...combo, { idx: maxSquadSizeIdx, slots: 1 }]);
      }
      // Boss Nob + Mobbin' Up II seul (sans arme spéciale)
      for (const lIdx of leaderIdxs) {
        addCombo([
          { idx: lIdx, slots: 1 },
          { idx: maxSquadSizeIdx, slots: 1 },
        ]);
      }
    }

    // 3. Space Marines multi-colonnes : Jump Packs + Sergent, Arme + Sergent + Lance-grenades
    if (mobilityIdxs.length > 0 && sergeantIdxs.length > 0) {
      for (const mIdx of mobilityIdxs) {
        for (const sIdx of sergeantIdxs) {
          addCombo([
            { idx: mIdx, slots: 1 },
            { idx: sIdx, slots: 1 },
          ]);
        }
      }
    }
    if (weaponIdxs.length > 0 && (sergeantIdxs.length > 0 || accessoryIdxs.length > 0)) {
      for (const wIdx of weaponIdxs) {
        for (const aIdx of accessoryIdxs) {
          addCombo([
            { idx: wIdx, slots: 1 },
            { idx: aIdx, slots: 1 },
          ]);
          for (const sIdx of sergeantIdxs) {
            addCombo([
              { idx: wIdx, slots: 1 },
              { idx: sIdx, slots: 1 },
              { idx: aIdx, slots: 1 },
            ]);
          }
        }
      }
    }

    return synthetic.length > 0
      ? { ...enriched, wargear: [...atomicWargear, ...synthetic] }
      : enriched;
  });
}

/** Retourne la sélection de composants correspondant à un `wargearIdx` (vide si Base / -1). */
export function getSelectionFromWargearIdx(
  unit: Dow4Unit,
  wargearIdx: number
): WargearComponentRef[] {
  if (wargearIdx < 0 || wargearIdx >= unit.wargear.length) return [];
  const wg = unit.wargear[wargearIdx];
  if (wg.combinedFrom && wg.combinedFrom.length > 0) {
    return wg.combinedFrom.map((r) => ({ ...r }));
  }
  return [{ idx: wargearIdx, slots: 1 }];
}

/** Cherche si une sélection de composants correspond exactement à un `wargearIdx` existant sur l'unité. */
export function findMatchingWargearIdx(
  unit: Dow4Unit,
  refs: WargearComponentRef[]
): number | null {
  const norm = refs
    .filter((r) => r.slots > 0)
    .map((r) => `${r.idx}:${r.slots}`)
    .sort()
    .join('|');
  if (!norm) return -1;

  for (let i = 0; i < unit.wargear.length; i++) {
    const wg = unit.wargear[i];
    const wgKey = wg.combinedFrom
      ? wg.combinedFrom
          .map((r) => `${r.idx}:${r.slots}`)
          .sort()
          .join('|')
      : `${i}:1`;
    if (wgKey === norm) return i;
  }
  return null;
}

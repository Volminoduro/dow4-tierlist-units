import { type Dispatch, type SetStateAction, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Minus, Play, Plus, Search, Swords, Trash2 } from 'lucide-react';
import { getVeterancySprite } from '../data/dow4Assets';
import { ARMOUR_TYPES, FACTIONS, FACTION_ORDER, TIER_STYLE, getUnitName, labelArmour, matchesUnitSearch } from '../data/dow4Metadata';
import { FACTION_TECHS, getApplicableUnitTechs, getFactionTechs } from '../data/dow4Techs';
import {
  DEFAULT_ARMY_CONSTRAINTS,
  indexUnitsById,
  normalizeArmySlots,
  resolveSlotSimSettings,
  simulateArmyBattle,
  validateArmy,
} from '../sim/armySim';
import {
  computeEffectiveCost,
  getSimulatableWargearIndices,
  isCommander,
  isUniqueLimitedUnit,
  makeVariantId,
  parseVariantId,
} from '../sim/dow4Sim';
import type {
  ArmourType,
  ArmyBattleResult,
  ArmyComposition,
  ArmySlot,
  Dow4Unit,
  FactionId,
  FactionTech,
  Lang,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';
import { GameSprite, TechIcon, UnitPortrait } from './RoleIcon';

const VET_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

const TECH_BY_ID: Record<string, FactionTech> = Object.fromEntries(FACTION_TECHS.map((t) => [t.id, t]));

function getDefaultEnabledTechsForFaction(faction: FactionId, settings: SimSettings): string[] {
  if (!settings.useFactionTechs) return [];
  const disabled = new Set(settings.disabledTechIds || []);
  return getFactionTechs(faction)
    .filter((t) => !disabled.has(t.id))
    .map((t) => t.id);
}

function getArmyVet(comp: ArmyComposition, settings: SimSettings): number {
  return comp.veterancyLevel ?? settings.veterancyLevel;
}

function getArmyEnabledTechs(comp: ArmyComposition, settings: SimSettings): string[] {
  if (comp.enabledTechIds !== undefined) return comp.enabledTechIds;
  return getDefaultEnabledTechsForFaction(comp.faction, settings);
}

function getSlotVet(comp: ArmyComposition, slot: ArmySlot, settings: SimSettings): number {
  return slot.veterancyLevel ?? getArmyVet(comp, settings);
}

function getSlotEnabledTechs(comp: ArmyComposition, slot: ArmySlot, settings: SimSettings): string[] {
  if (slot.enabledTechIds !== undefined) return slot.enabledTechIds;
  return getArmyEnabledTechs(comp, settings);
}

interface ArmyBattleViewProps {
  lang: Lang;
  units: Dow4Unit[];
  summaries: Record<string, UnitDuelSummary>;
  bestVariantByUnit: Record<string, string>;
  settings: SimSettings;
  initialCompA?: ArmyComposition | null;
  initialCompB?: ArmyComposition | null;
}

function buildDefaultComp(
  faction: FactionId,
  units: Dow4Unit[],
  bestVariantByUnit: Record<string, string>,
  settings: SimSettings
): ArmyComposition {
  const popCap = settings.popCap;
  const pool = units.filter((u) => u.faction === faction && !isCommander(u) && !isUniqueLimitedUnit(u));
  const cmd = units.find((u) => u.faction === faction && isCommander(u));
  const slots: ArmySlot[] = [];
  let pop = 0;

  if (cmd && pop + cmd.pop <= popCap) {
    const { wargearIdx } = parseVariantId(bestVariantByUnit[cmd.id] || cmd.id);
    slots.push({ unitId: cmd.id, count: 1, wargearIdx });
    pop += cmd.pop;
  }

  const picked = pool.slice(0, 4);
  let idx = 0;
  while (picked.length > 0 && idx < 30) {
    const u = picked[idx % picked.length];
    if (pop + u.pop <= popCap) {
      const { wargearIdx } = parseVariantId(bestVariantByUnit[u.id] || u.id);
      slots.push({ unitId: u.id, count: 1, wargearIdx });
      pop += u.pop;
    }
    idx += 1;
  }

  return {
    id: `default_${faction}`,
    faction,
    slots: normalizeArmySlots(slots),
    veterancyLevel: settings.veterancyLevel,
    enabledTechIds: getDefaultEnabledTechsForFaction(faction, settings),
  };
}

export function ArmyBattleView({
  lang,
  units,
  summaries,
  bestVariantByUnit,
  settings,
  initialCompA,
  initialCompB,
}: ArmyBattleViewProps) {
  const unitById = useMemo(() => indexUnitsById(units), [units]);

  const hydrateComp = (comp: ArmyComposition): ArmyComposition => ({
    ...comp,
    veterancyLevel: comp.veterancyLevel ?? settings.veterancyLevel,
    enabledTechIds: comp.enabledTechIds ?? getDefaultEnabledTechsForFaction(comp.faction, settings),
  });

  const [compA, setCompA] = useState<ArmyComposition>(() =>
    initialCompA ? hydrateComp(initialCompA) : buildDefaultComp('space-marines', units, bestVariantByUnit, settings)
  );
  const [compB, setCompB] = useState<ArmyComposition>(() =>
    initialCompB ? hydrateComp(initialCompB) : buildDefaultComp('orks', units, bestVariantByUnit, settings)
  );
  const [startDist, setStartDist] = useState<number>(settings.startDistance);
  const [autoSim, setAutoSim] = useState<boolean>(true);
  const [manualBattle, setManualBattle] = useState<ArmyBattleResult | null>(null);
  const [scrubIdx, setScrubIdx] = useState<number | null>(null);
  const [verdictInView, setVerdictInView] = useState<boolean>(true);

  const [queryA, setQueryA] = useState<string>('');
  const [armourA, setArmourA] = useState<ArmourType | 'all'>('all');
  const [queryB, setQueryB] = useState<string>('');
  const [armourB, setArmourB] = useState<ArmourType | 'all'>('all');
  // Sélecteur inline d'XP ouvert sur un emplacement précis (ex: "A:2" ou "B:0")
  const [openVetPickerKey, setOpenVetPickerKey] = useState<string | null>(null);

  const resultRef = useRef<HTMLDivElement | null>(null);

  const constraints = useMemo(
    () => ({
      ...DEFAULT_ARMY_CONSTRAINTS.pop,
      popCap: settings.popCap,
    }),
    [settings.popCap]
  );

  const valA = useMemo(
    () => validateArmy(compA, unitById, settings, constraints),
    [compA, unitById, settings, constraints]
  );
  const valB = useMemo(
    () => validateArmy(compB, unitById, settings, constraints),
    [compB, unitById, settings, constraints]
  );

  const autoBattle = useMemo(() => {
    if (!autoSim || compA.slots.length === 0 || compB.slots.length === 0) return null;
    return simulateArmyBattle(compA, compB, unitById, settings, {
      recordTrace: true,
      startDistance: startDist,
    });
  }, [autoSim, compA, compB, unitById, settings, startDist]);

  const battle = autoSim ? autoBattle : manualBattle;

  // Observe si le récapitulatif est à l'écran pour éviter tout doublon dans la barre ancrée (façon TWW3)
  useEffect(() => {
    const el = resultRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVerdictInView(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => setVerdictInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [battle]);

  // Réinitialise le curseur temporel quand la bataille change
  useEffect(() => {
    setScrubIdx(null);
  }, [battle]);

  const runAndScroll = () => {
    if (compA.slots.length === 0 || compB.slots.length === 0) return;
    if (!autoSim) {
      const res = simulateArmyBattle(compA, compB, unitById, settings, {
        recordTrace: true,
        startDistance: startDist,
      });
      setManualBattle(res);
    }
    requestAnimationFrame(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const adjustSlot = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    unitId: string,
    delta: number,
    explicitWgIdx?: number
  ) => {
    const u = unitById[unitId];
    if (!u) return;
    setter((prev) => {
      const defaultWg =
        explicitWgIdx !== undefined
          ? explicitWgIdx
          : settings.wargearMode === 'base'
            ? -1
            : parseVariantId(bestVariantByUnit[unitId] || unitId).wargearIdx;
      const copy = prev.slots.map((s) => ({ ...s }));
      const existingIdx = copy.findIndex(
        (s) => s.unitId === unitId && (explicitWgIdx === undefined || (s.wargearIdx ?? -1) === explicitWgIdx)
      );

      if (delta > 0) {
        if (isCommander(u)) {
          const alreadyHasCmd = copy.some((s) => unitById[s.unitId] && isCommander(unitById[s.unitId]));
          if (alreadyHasCmd) return prev;
        } else if (isUniqueLimitedUnit(u)) {
          const alreadyHasUnit = copy.some((s) => s.unitId === unitId);
          if (alreadyHasUnit) return prev;
        }
        if (existingIdx >= 0) {
          copy[existingIdx].count += delta;
        } else {
          copy.push({ unitId, count: delta, wargearIdx: defaultWg });
        }
      } else if (existingIdx >= 0) {
        copy[existingIdx].count += delta;
        if (copy[existingIdx].count <= 0) copy.splice(existingIdx, 1);
      }

      return { ...prev, slots: normalizeArmySlots(copy) };
    });
  };

  const adjustSlotAt = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    slotIndex: number,
    delta: number
  ) => {
    setter((prev) => {
      const target = prev.slots[slotIndex];
      if (!target) return prev;
      const u = unitById[target.unitId];
      if (!u) return prev;
      if (delta > 0 && (isCommander(u) || isUniqueLimitedUnit(u))) return prev;
      const copy = prev.slots.map((s) => ({ ...s }));
      copy[slotIndex].count += delta;
      if (copy[slotIndex].count <= 0) copy.splice(slotIndex, 1);
      return { ...prev, slots: normalizeArmySlots(copy) };
    });
  };

  const changeSlotWargear = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    slotIndex: number,
    newWgIdx: number
  ) => {
    setter((prev) => {
      const copy = prev.slots.map((s, i) => (i === slotIndex ? { ...s, wargearIdx: newWgIdx } : { ...s }));
      return { ...prev, slots: normalizeArmySlots(copy) };
    });
  };

  const setArmyVet = (setter: Dispatch<SetStateAction<ArmyComposition>>, level: number) => {
    setOpenVetPickerKey(null);
    setter((prev) => ({
      ...prev,
      veterancyLevel: level,
      slots: normalizeArmySlots(
        prev.slots.map((s) => {
          const next = { ...s };
          delete next.veterancyLevel;
          return next;
        })
      ),
    }));
  };

  const toggleArmyTech = (setter: Dispatch<SetStateAction<ArmyComposition>>, techId: string) => {
    setter((prev) => {
      const current = new Set(getArmyEnabledTechs(prev, settings));
      const willEnable = !current.has(techId);
      if (willEnable) current.add(techId);
      else current.delete(techId);
      const nextArmyTechs = [...current].sort();

      // Propage le basculement aux emplacements ayant une surcharge personnalisée pour garder un retour immédiat
      const nextSlots = prev.slots.map((s) => {
        if (s.enabledTechIds === undefined) return s;
        const slotSet = new Set(s.enabledTechIds);
        if (willEnable) slotSet.add(techId);
        else slotSet.delete(techId);
        const sorted = [...slotSet].sort();
        const sameAsArmy =
          sorted.length === nextArmyTechs.length && sorted.every((id, i) => id === nextArmyTechs[i]);
        if (sameAsArmy) {
          const cleaned = { ...s };
          delete cleaned.enabledTechIds;
          return cleaned;
        }
        return { ...s, enabledTechIds: sorted };
      });

      return {
        ...prev,
        enabledTechIds: nextArmyTechs,
        slots: normalizeArmySlots(nextSlots),
      };
    });
  };

  const setAllArmyTechs = (setter: Dispatch<SetStateAction<ArmyComposition>>, enableAll: boolean) => {
    setter((prev) => ({
      ...prev,
      enabledTechIds: enableAll ? getFactionTechs(prev.faction).map((t) => t.id).sort() : [],
      slots: normalizeArmySlots(
        prev.slots.map((s) => {
          const cleaned = { ...s };
          delete cleaned.enabledTechIds;
          return cleaned;
        })
      ),
    }));
  };

  const setSlotVet = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    slotIndex: number,
    level: number
  ) => {
    setOpenVetPickerKey(null);
    setter((prev) => {
      const armyVet = getArmyVet(prev, settings);
      const copy = prev.slots.map((s, i) => {
        if (i !== slotIndex) return { ...s };
        const next = { ...s };
        if (level === armyVet) delete next.veterancyLevel;
        else next.veterancyLevel = level;
        return next;
      });
      return { ...prev, slots: normalizeArmySlots(copy) };
    });
  };

  const toggleSlotTech = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    slotIndex: number,
    techId: string
  ) => {
    setter((prev) => {
      const armyTechs = [...getArmyEnabledTechs(prev, settings)].sort();
      const copy = prev.slots.map((s, i) => {
        if (i !== slotIndex) return { ...s };
        const current = new Set(getSlotEnabledTechs(prev, s, settings));
        if (current.has(techId)) current.delete(techId);
        else current.add(techId);
        const sorted = [...current].sort();
        const sameAsArmy =
          sorted.length === armyTechs.length && sorted.every((id, idx) => id === armyTechs[idx]);
        const next = { ...s };
        if (sameAsArmy) delete next.enabledTechIds;
        else next.enabledTechIds = sorted;
        return next;
      });
      return { ...prev, slots: normalizeArmySlots(copy) };
    });
  };

  const changeFaction = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    faction: FactionId
  ) => {
    setOpenVetPickerKey(null);
    setter((prev) => ({
      id: `custom_${faction}`,
      faction,
      slots: [],
      veterancyLevel: prev.veterancyLevel ?? settings.veterancyLevel,
      enabledTechIds: getDefaultEnabledTechsForFaction(faction, settings),
    }));
  };

  const swapSides = () => {
    setOpenVetPickerKey(null);
    setCompA(compB);
    setCompB(compA);
  };

  const chart = useMemo(() => {
    if (!battle || battle.trace.length < 2) return null;
    const tr = battle.trace;
    const maxT = Math.max(1, tr[tr.length - 1].t);
    const W = 720;
    const H = 185;
    const padX = 14;
    const padY = 16;

    const pt = (t: number, pct: number) => {
      const x = padX + (t / maxT) * (W - 2 * padX);
      const y = H - padY - Math.max(0, Math.min(1, pct)) * (H - 2 * padY);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const pathA = tr
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${pt(p.t, p.survivingCostA / Math.max(1, battle.initialCostA))}`)
      .join(' ');
    const pathB = tr
      .map((p, i) => `${i === 0 ? 'M' : 'L'}${pt(p.t, p.survivingCostB / Math.max(1, battle.initialCostB))}`)
      .join(' ');

    return { tr, maxT, W, H, padX, padY, pathA, pathB };
  }, [battle]);

  const activePointIdx = chart ? (scrubIdx !== null ? Math.min(scrubIdx, chart.tr.length - 1) : chart.tr.length - 1) : 0;
  const activeTracePoint = chart ? chart.tr[activePointIdx] : null;
  const isScrubbing = scrubIdx !== null && chart !== null && scrubIdx < chart.tr.length - 1;

  const renderArmyBuilder = (
    sideId: 'A' | 'B',
    label: string,
    accentClass: string,
    borderAccent: string,
    comp: ArmyComposition,
    val: ReturnType<typeof validateArmy>,
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    query: string,
    setQuery: (q: string) => void,
    armourFilter: ArmourType | 'all',
    setArmourFilter: (a: ArmourType | 'all') => void
  ) => {
    const q = query.trim();
    const factionUnits = units.filter((u) => {
      if (u.faction !== comp.faction) return false;
      if (armourFilter !== 'all' && u.armourType !== armourFilter) return false;
      if (q && !matchesUnitSearch(u, q)) return false;
      return true;
    });
    const countByUnit = new Map<string, number>();
    for (const s of comp.slots) {
      countByUnit.set(s.unitId, (countByUnit.get(s.unitId) || 0) + s.count);
    }

    const armyVet = getArmyVet(comp, settings);
    const factionTechs = getFactionTechs(comp.faction);
    const armyTechSet = new Set(getArmyEnabledTechs(comp, settings));

    return (
      <div className="dow-panel rounded-md p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252A36] pb-2.5">
          <div className="flex items-center gap-2">
            <img
              src={FACTIONS[comp.faction].crestPath}
              alt=""
              referrerPolicy="no-referrer"
              className="w-6 h-6 object-contain"
            />
            <span className={`font-display text-base font-bold uppercase tracking-wider ${accentClass}`}>
              {label}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={comp.faction}
              onChange={(e) => changeFaction(setter, e.target.value as FactionId)}
              className="rounded-sm border border-[#2D3340] bg-[#090B0F] px-2.5 py-1 text-xs text-stone-100"
            >
              {FACTION_ORDER.map((fid) => (
                <option key={fid} value={fid}>
                  {lang === 'fr' ? FACTIONS[fid].nameFr : FACTIONS[fid].nameEn}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setter((p) => ({ ...p, slots: [] }))}
              title={lang === 'fr' ? 'Vider l’armée' : 'Clear army'}
              className="rounded-sm border border-[#2E3440] bg-[#161B25] p-1.5 text-stone-400 hover:text-red-400 hover:border-red-500/40 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Compteurs Pop / Coût / Commandant */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-[#242A36] bg-[#0B0E14] px-3 py-1.5 font-mono-num text-[11px]">
          <span
            className={`inline-flex items-center gap-1 ${
              val.totalPop > constraints.popCap ? 'text-red-400 font-bold' : 'text-stone-200'
            }`}
          >
            <GameSprite spriteId="u15" className="w-3.5 h-3.5" />
            {val.totalPop} / {constraints.popCap} pop
          </span>
          <span className="text-stone-400">
            {val.squadCount} {lang === 'fr' ? 'esc.' : 'sq.'} · Cmd {val.commanderCount}/1
          </span>
          <span className="text-[#F0CA73] font-semibold">
            {val.totalCost.toLocaleString()} {lang === 'fr' ? 'Réq. éq.' : 'eq. Req'}
          </span>
        </div>

        {/* Configuration combinatoire XP & Technologies par icônes (niveau armée) */}
        <div className="rounded-sm border border-[#242A36] bg-[#0B0E14]/90 p-2.5 space-y-2">
          {/* Rang d'XP global du camp */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400 w-10 shrink-0">
              XP
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {VET_LEVELS.map((lvl) => {
                const active = armyVet === lvl;
                const sprite = getVeterancySprite(lvl);
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setArmyVet(setter, lvl)}
                    title={
                      lvl === 0
                        ? lang === 'fr'
                          ? 'XP 0 (Base — appliquer à toute l’armée)'
                          : 'XP 0 (Base — apply to whole army)'
                        : lang === 'fr'
                          ? `Vétérance ${lvl} (appliquer à toute l’armée)`
                          : `Veterancy ${lvl} (apply to whole army)`
                    }
                    className={`inline-flex items-center justify-center w-6 h-6 rounded-xs border transition-all cursor-pointer ${
                      active
                        ? 'border-[#DFB763] bg-[#292112] text-[#F0CA73] ring-1 ring-[#DFB763]/40'
                        : 'border-[#272D38] bg-[#12161F] text-stone-400 opacity-65 hover:opacity-100 hover:border-[#6B562E]'
                    }`}
                  >
                    {sprite ? (
                      <GameSprite spriteId={sprite} className="w-4 h-4" />
                    ) : (
                      <span className="font-mono-num text-[10px] font-bold">0</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Technologies combinatoires de la faction par icônes */}
          <div className="space-y-1.5 border-t border-[#1E2330] pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {lang === 'fr' ? 'Techs' : 'Techs'}{' '}
                <span className="font-mono-num text-[#E6D096]">
                  ({armyTechSet.size}/{factionTechs.length})
                </span>
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setAllArmyTechs(setter, false)}
                  className="rounded-xs border border-[#2B313E] bg-[#141822] px-1.5 py-0.5 text-[10px] text-stone-300 hover:border-[#6B562E] hover:text-[#F0CA73] cursor-pointer"
                >
                  {lang === 'fr' ? 'Aucune' : 'None'}
                </button>
                <button
                  type="button"
                  onClick={() => setAllArmyTechs(setter, true)}
                  className="rounded-xs border border-[#2B313E] bg-[#141822] px-1.5 py-0.5 text-[10px] text-stone-300 hover:border-[#6B562E] hover:text-[#F0CA73] cursor-pointer"
                >
                  {lang === 'fr' ? 'Toutes' : 'All'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {factionTechs.map((tech) => {
                const active = armyTechSet.has(tech.id);
                const tName = lang === 'fr' ? tech.nameFr : tech.nameEn;
                const tDesc = lang === 'fr' ? tech.descFr : tech.descEn;
                return (
                  <button
                    key={tech.id}
                    type="button"
                    onClick={() => toggleArmyTech(setter, tech.id)}
                    title={`${tName} (${tech.building}) — ${tDesc}`}
                    aria-pressed={active}
                    className={`relative rounded-xs border p-0.5 transition-all cursor-pointer ${
                      active
                        ? 'border-[#DFB763] bg-[#251E10] ring-1 ring-[#DFB763]/40'
                        : 'border-[#252B36] bg-[#10131A] opacity-35 grayscale hover:opacity-80 hover:grayscale-0'
                    }`}
                  >
                    <TechIcon tech={tech} lang={lang} className="w-6 h-6 rounded-[1px]" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Emplacements actifs */}
        <div className="space-y-1.5 min-h-[58px]">
          {comp.slots.length === 0 ? (
            <p className="py-3 text-center text-xs text-stone-500">
              {lang === 'fr'
                ? 'Cliquez sur les icônes ci-dessous pour composer l’armée (clic droit pour retirer).'
                : 'Click unit tiles below to build this army (right-click to remove).'}
            </p>
          ) : (
            comp.slots.map((slot, idx) => {
              const u = unitById[slot.unitId];
              if (!u) return null;
              const wgIdx = slot.wargearIdx ?? -1;
              const simWgIndices = getSimulatableWargearIndices(u);
              const slotSettings = resolveSlotSimSettings(settings, comp, slot);
              const unitCost = computeEffectiveCost(u, slotSettings, wgIdx);
              const slotVet = getSlotVet(comp, slot, settings);
              const slotVetSprite = getVeterancySprite(slotVet);
              const slotHasCustomVet = slot.veterancyLevel !== undefined;
              const applicableTechs = getApplicableUnitTechs(u);
              const slotTechSet = new Set(getSlotEnabledTechs(comp, slot, settings));
              const pickerKey = `${sideId}:${idx}`;
              const vetPickerOpen = openVetPickerKey === pickerKey;

              return (
                <div
                  key={`${slot.unitId}:${wgIdx}:${idx}`}
                  className={`rounded-sm border ${borderAccent} bg-[#141822] px-2.5 py-1.5 text-xs space-y-1.5`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <UnitPortrait unit={u} className="w-6 h-10 rounded-xs border border-[#2F3643]" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-stone-100 truncate">
                          {getUnitName(u, lang)}{' '}
                          <span className="font-mono-num text-[10px] text-stone-400">
                            ({u.pop === 0 ? 'Cmd' : `${u.pop * slot.count} pop`} · {unitCost * slot.count})
                          </span>
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {simWgIndices.length > 0 && (
                            <select
                              value={wgIdx}
                              onChange={(e) => changeSlotWargear(setter, idx, Number(e.target.value))}
                              className="max-w-full rounded-xs border border-[#2C3240] bg-[#090B0F] px-1.5 py-0.5 text-[10px] text-[#F0CA73]"
                            >
                              <option value={-1}>{lang === 'fr' ? 'Équipement de base' : 'Default loadout'}</option>
                              {simWgIndices.map((wi) => (
                                <option key={u.wargear[wi].name} value={wi}>
                                  {u.wargear[wi].name}
                                </option>
                              ))}
                            </select>
                          )}

                          {/* Sélecteur XP spécifique à cette unité */}
                          <button
                            type="button"
                            onClick={() => setOpenVetPickerKey(vetPickerOpen ? null : pickerKey)}
                            title={
                              lang === 'fr'
                                ? `Vétérance de cette unité : XP ${slotVet} (cliquer pour personnaliser)`
                                : `Unit Veterancy: XP ${slotVet} (click to customize)`
                            }
                            className={`inline-flex items-center gap-1 rounded-xs border px-1.5 py-0.5 font-mono-num text-[10px] transition-colors cursor-pointer ${
                              vetPickerOpen || slotHasCustomVet
                                ? 'border-[#DFB763] bg-[#282011] text-[#F0CA73]'
                                : 'border-[#2C3240] bg-[#0B0E14] text-stone-300 hover:border-[#6B562E]'
                            }`}
                          >
                            {slotVetSprite ? (
                              <GameSprite spriteId={slotVetSprite} className="w-3.5 h-3.5" />
                            ) : null}
                            <span>XP {slotVet}</span>
                          </button>

                          {/* Icônes combinatoires des technologies applicables à cette unité */}
                          {applicableTechs.length > 0 && (
                            <div className="inline-flex flex-wrap items-center gap-0.5">
                              {applicableTechs.map((tech) => {
                                const active = slotTechSet.has(tech.id);
                                const tName = lang === 'fr' ? tech.nameFr : tech.nameEn;
                                const tDesc = lang === 'fr' ? tech.descFr : tech.descEn;
                                return (
                                  <button
                                    key={tech.id}
                                    type="button"
                                    onClick={() => toggleSlotTech(setter, idx, tech.id)}
                                    title={`${tName} — ${tDesc}`}
                                    aria-pressed={active}
                                    className={`rounded-[2px] border p-0.5 transition-all cursor-pointer ${
                                      active
                                        ? 'border-[#DFB763] bg-[#251E10]'
                                        : 'border-[#252B36] bg-[#0B0E14] opacity-30 grayscale hover:opacity-80 hover:grayscale-0'
                                    }`}
                                  >
                                    <TechIcon tech={tech} lang={lang} className="w-4 h-4 rounded-[1px]" />
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => adjustSlotAt(setter, idx, -1)}
                        className="rounded-xs border border-[#2E3440] bg-[#0B0E14] p-1 text-stone-300 hover:text-white cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-mono-num font-bold text-[#F0CA73]">×{slot.count}</span>
                      <button
                        type="button"
                        onClick={() => adjustSlotAt(setter, idx, 1)}
                        disabled={isCommander(u) || isUniqueLimitedUnit(u)}
                        className="rounded-xs border border-[#2E3440] bg-[#0B0E14] p-1 text-stone-300 hover:text-white disabled:opacity-40 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Barre d'icônes XP 0..10 dépliée pour cette unité */}
                  {vetPickerOpen && (
                    <div className="flex flex-wrap items-center gap-1 border-t border-[#232833] pt-1.5">
                      <span className="text-[10px] text-stone-400 mr-1">
                        {lang === 'fr' ? 'XP unité :' : 'Unit XP:'}
                      </span>
                      {VET_LEVELS.map((lvl) => {
                        const active = slotVet === lvl;
                        const sprite = getVeterancySprite(lvl);
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => setSlotVet(setter, idx, lvl)}
                            title={lvl === 0 ? 'XP 0 (Base)' : `XP ${lvl}`}
                            className={`inline-flex items-center justify-center w-6 h-6 rounded-xs border transition-all cursor-pointer ${
                              active
                                ? 'border-[#DFB763] bg-[#292112] text-[#F0CA73]'
                                : 'border-[#272D38] bg-[#0B0E14] text-stone-400 opacity-65 hover:opacity-100 hover:border-[#6B562E]'
                            }`}
                          >
                            {sprite ? (
                              <GameSprite spriteId={sprite} className="w-4 h-4" />
                            ) : (
                              <span className="font-mono-num text-[10px] font-bold">0</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Filtres & Grille d'icônes des unités (façon battle.js TWW3) */}
        <div className="border-t border-[#252A36] pt-2.5 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 min-w-[120px]">
              <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-stone-500" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'fr' ? 'Filtrer…' : 'Filter…'}
                className="w-full rounded-xs border border-[#2A303D] bg-[#090B0F] pl-6 pr-2 py-1 text-[11px] text-stone-100 placeholder:text-stone-500 focus:border-[#C99B3B]/70 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setArmourFilter('all')}
                className={`px-1.5 py-0.5 rounded-xs text-[10px] cursor-pointer ${
                  armourFilter === 'all' ? 'bg-stone-200 text-[#090B0E] font-semibold' : 'bg-[#141822] text-stone-400'
                }`}
              >
                {lang === 'fr' ? 'Toutes' : 'All'}
              </button>
              {ARMOUR_TYPES.map((at) => (
                <button
                  key={at}
                  type="button"
                  onClick={() => setArmourFilter(at)}
                  className={`px-1.5 py-0.5 rounded-xs text-[10px] cursor-pointer ${
                    armourFilter === at
                      ? 'bg-[#C99B3B] text-[#090B0E] font-semibold'
                      : 'bg-[#141822] text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {labelArmour(at, lang, true)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(78px,1fr))] gap-1.5 max-h-[340px] overflow-y-auto pr-1">
            {factionUnits.map((u) => {
              const bestVid = settings.wargearMode === 'base' ? u.id : bestVariantByUnit[u.id] || u.id;
              const sum = summaries[bestVid] || summaries[u.id];
              const ts = TIER_STYLE[sum?.tier || 'C'];
              const cnt = countByUnit.get(u.id) || 0;
              const uName = getUnitName(u, lang);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={(e) => adjustSlot(setter, u.id, e.shiftKey ? -1 : 1)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    adjustSlot(setter, u.id, -1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Delete' || e.key === 'Backspace') {
                      e.preventDefault();
                      adjustSlot(setter, u.id, -1);
                    }
                  }}
                  title={`${uName} · ${u.pop === 0 ? 'Cmd' : `${u.pop} pop`} · Tier ${sum?.tier || '?'}`}
                  className={`group relative flex flex-col min-w-0 rounded-xs border p-1 text-left transition-all cursor-pointer ${
                    cnt > 0
                      ? 'border-[#C99B3B] bg-[#1C1A12]'
                      : 'border-[#272D38] bg-[#0C0F16] hover:border-[#6B562E]'
                  }`}
                >
                  <div className="relative w-full aspect-[3/5] overflow-hidden rounded-xs border border-[#242934] bg-[#090B0E]">
                    <UnitPortrait unit={u} className="w-full h-full" />
                    <span
                      className={`absolute top-0.5 right-0.5 rounded-xs border border-black/70 bg-[#090B0E]/92 px-1 font-display text-[10px] font-extrabold leading-tight ${ts.text}`}
                    >
                      {sum?.tier}
                    </span>
                    {cnt > 0 && (
                      <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-[#090B0E]/95 border border-[#C99B3B]/80 px-1 font-mono-num text-[10px] font-bold text-[#F0CA73]">
                        ×{cnt}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight font-medium text-stone-200 truncate group-hover:text-[#F0CA73]">
                    {uName}
                  </div>
                  <div className="font-mono-num text-[9px] text-stone-500">
                    {u.pop === 0 ? 'Cmd' : `${u.pop}p`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barre d'action ancrée en haut (façon battle.js TWW3 : ▶ Simuler, Auto, distance, verdict sans doublon) */}
      <div className="sticky top-[46px] z-20 dow-panel rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <button
            type="button"
            onClick={runAndScroll}
            disabled={compA.slots.length === 0 || compB.slots.length === 0}
            className="dow-chamfer-sm inline-flex items-center gap-1.5 bg-gradient-to-b from-[#DFB763] to-[#A67E32] px-3.5 py-1.5 text-xs font-bold text-[#090B0E] hover:brightness-110 disabled:opacity-40 transition-all cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{lang === 'fr' ? 'Simuler' : 'Simulate'}</span>
          </button>

          <label className="inline-flex items-center gap-1.5 text-stone-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoSim}
              onChange={(e) => setAutoSim(e.target.checked)}
              className="accent-[#D4A853]"
            />
            <span>Auto</span>
          </label>

          <button
            type="button"
            onClick={swapSides}
            title={lang === 'fr' ? 'Inverser les armées' : 'Swap armies'}
            className="inline-flex items-center gap-1 rounded-sm border border-[#3B311E] bg-[#141822] px-2.5 py-1 text-stone-300 hover:border-[#C99B3B] hover:text-[#F0CA73] cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{lang === 'fr' ? 'Inverser' : 'Swap'}</span>
          </button>

          <div className="flex items-center gap-2 text-stone-400">
            <span>{lang === 'fr' ? 'Dist.' : 'Dist.'}</span>
            <input
              type="range"
              min={20}
              max={120}
              step={5}
              value={startDist}
              onChange={(e) => setStartDist(Number(e.target.value))}
              className="w-24 accent-[#D4A853]"
            />
            <span className="font-mono-num text-[#F0CA73] w-7">{startDist}</span>
          </div>
        </div>

        {/* Verdict compact affiché uniquement lorsque le récapitulatif est hors écran (zéro doublon) */}
        {battle && !verdictInView && (
          <button
            type="button"
            onClick={() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="inline-flex items-center gap-2 rounded-sm border border-[#4D3F27] bg-[#18140C] px-3 py-1 text-xs font-mono-num hover:border-[#C99B3B] cursor-pointer"
          >
            <span
              className={`font-bold ${
                battle.winner === 'A'
                  ? 'text-sky-400'
                  : battle.winner === 'B'
                    ? 'text-red-400'
                    : 'text-stone-300'
              }`}
            >
              {battle.winner === 'A'
                ? `${FACTIONS[compA.faction].shortName} A`
                : battle.winner === 'B'
                  ? `${FACTIONS[compB.faction].shortName} B`
                  : '='}
            </span>
            <span className="text-[#F0CA73] font-bold">
              {battle.margin > 0 ? '+' : ''}
              {Math.round(battle.margin * 100)}%
            </span>
            <span className="text-stone-400">{battle.duration}s</span>
          </button>
        )}
      </div>

      {/* Constructeurs des 2 armées */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {renderArmyBuilder(
          'A',
          lang === 'fr' ? 'Armée A' : 'Army A',
          'text-sky-400',
          'border-sky-500/35',
          compA,
          valA,
          setCompA,
          queryA,
          setQueryA,
          armourA,
          setArmourA
        )}

        {renderArmyBuilder(
          'B',
          lang === 'fr' ? 'Armée B' : 'Army B',
          'text-red-400',
          'border-red-500/35',
          compB,
          valB,
          setCompB,
          queryB,
          setQueryB,
          armourB,
          setArmourB
        )}
      </div>

      {/* Résultat, Frise interactive & Décomposition par unité */}
      {battle && (
        <div ref={resultRef} className="dow-panel rounded-md p-5 space-y-5 scroll-mt-32">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#252A36] pb-4">
            <div className="flex items-center gap-3">
              <Swords className="w-6 h-6 text-[#E6C070] shrink-0" />
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
                  {battle.winner === 'A' ? (
                    <span className="text-sky-400">
                      {lang === 'fr'
                        ? `Armée A (${FACTIONS[compA.faction].nameFr}) l’emporte`
                        : `Army A (${FACTIONS[compA.faction].nameEn}) wins`}
                    </span>
                  ) : battle.winner === 'B' ? (
                    <span className="text-red-400">
                      {lang === 'fr'
                        ? `Armée B (${FACTIONS[compB.faction].nameFr}) l’emporte`
                        : `Army B (${FACTIONS[compB.faction].nameEn}) wins`}
                    </span>
                  ) : (
                    <span className="text-stone-200">{lang === 'fr' ? 'Égalité' : 'Draw'}</span>
                  )}
                </h2>
                <p className="text-xs text-stone-400 font-mono-num">
                  {battle.duration} s · {lang === 'fr' ? 'Valeur survivante' : 'Surviving value'} A:{' '}
                  {Math.round((battle.survivingCostA / Math.max(1, battle.initialCostA)) * 100)}% vs B:{' '}
                  {Math.round((battle.survivingCostB / Math.max(1, battle.initialCostB)) * 100)}%
                </p>
                {settings.includeReinforce && (
                  <p className="text-xs text-stone-400 font-mono-num">
                    {lang === 'fr' ? 'Coût des renforts' : 'Reinforcement cost'} A: {battle.reinforceCostA.toLocaleString()} · B:{' '}
                    {battle.reinforceCostB.toLocaleString()}{' '}
                    {lang === 'fr' ? '(éq. Réq., hors marge nette)' : '(Req. eq., not in net margin)'}
                  </p>
                )}
              </div>
            </div>

            <div className="font-mono-num text-right">
              <span className="block text-xs text-stone-400">{lang === 'fr' ? 'Marge nette' : 'Net Margin'}</span>
              <span className="text-2xl font-bold text-[#F0CA73]">
                {battle.margin > 0 ? '+' : ''}
                {Math.round(battle.margin * 100)}%
              </span>
            </div>
          </div>

          {/* Frise interactive seconde par seconde + curseur tactile/clavier */}
          {chart && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                <span>
                  {lang === 'fr'
                    ? 'Frise de la bataille (survolez ou glissez le curseur pour lire l’état de chaque unité)'
                    : 'Battle timeline (hover or scrub slider to inspect every unit at any second)'}
                </span>
                {activeTracePoint && (
                  <span className="font-mono-num text-stone-200">
                    t = <strong className="text-[#F0CA73]">{activeTracePoint.t}s</strong> · A:{' '}
                    <strong className="text-sky-400">
                      {Math.round((activeTracePoint.survivingCostA / Math.max(1, battle.initialCostA)) * 100)}%
                    </strong>{' '}
                    ({activeTracePoint.aliveSquadsA} esc.) · B:{' '}
                    <strong className="text-red-400">
                      {Math.round((activeTracePoint.survivingCostB / Math.max(1, battle.initialCostB)) * 100)}%
                    </strong>{' '}
                    ({activeTracePoint.aliveSquadsB} esc.)
                  </span>
                )}
              </div>

              <svg
                viewBox={`0 0 ${chart.W} ${chart.H}`}
                className="dow-auspex-grid w-full h-44 rounded-sm border border-[#2C3342] cursor-crosshair"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  setScrubIdx(Math.round(relX * (chart.tr.length - 1)));
                }}
              >
                {[0.25, 0.5, 0.75].map((g) => {
                  const y = chart.H - chart.padY - g * (chart.H - 2 * chart.padY);
                  return (
                    <line
                      key={g}
                      x1={chart.padX}
                      y1={y}
                      x2={chart.W - chart.padX}
                      y2={y}
                      stroke="#232833"
                      strokeDasharray="4 4"
                    />
                  );
                })}
                <path d={chart.pathA} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
                <path d={chart.pathB} fill="none" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" />
                {activeTracePoint && (
                  <line
                    x1={chart.padX + (activeTracePoint.t / chart.maxT) * (chart.W - 2 * chart.padX)}
                    y1={chart.padY}
                    x2={chart.padX + (activeTracePoint.t / chart.maxT) * (chart.W - 2 * chart.padX)}
                    y2={chart.H - chart.padY}
                    stroke="#F0CA73"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                )}
              </svg>

              {/* Curseur temporel tactile / clavier */}
              <div className="flex items-center gap-3 text-[11px] font-mono-num text-stone-400">
                <span>0s</span>
                <input
                  type="range"
                  min={0}
                  max={chart.tr.length - 1}
                  step={1}
                  value={activePointIdx}
                  onChange={(e) => setScrubIdx(Number(e.target.value))}
                  aria-label={lang === 'fr' ? 'Instant de la bataille' : 'Battle timestamp'}
                  className="flex-1 accent-[#D4A853]"
                />
                <span>{chart.maxT}s</span>
                {isScrubbing && (
                  <button
                    type="button"
                    onClick={() => setScrubIdx(null)}
                    className="text-[#F0CA73] underline cursor-pointer"
                  >
                    {lang === 'fr' ? 'Fin' : 'End'}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Décomposition par unité (synchronisée avec le curseur temporel de la frise !) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              {
                title: lang === 'fr' ? 'Rapport Armée A' : 'Army A Report',
                color: 'text-sky-400',
                bar: 'bg-sky-400',
                slots: battle.slotsA,
                livePct: activeTracePoint?.slotHpPctA,
              },
              {
                title: lang === 'fr' ? 'Rapport Armée B' : 'Army B Report',
                color: 'text-red-400',
                bar: 'bg-red-400',
                slots: battle.slotsB,
                livePct: activeTracePoint?.slotHpPctB,
              },
            ].map((side) => (
              <div key={side.title} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className={`font-display text-sm font-bold uppercase tracking-wider ${side.color}`}>
                    {side.title}
                  </h3>
                  {isScrubbing && activeTracePoint && (
                    <span className="font-mono-num text-[10px] text-[#F0CA73]">
                      {lang === 'fr' ? `État à ${activeTracePoint.t}s` : `State at ${activeTracePoint.t}s`}
                    </span>
                  )}
                </div>
                <div className="divide-y divide-[#232833] rounded-sm border border-[#272D38] bg-[#141822] px-3">
                  {side.slots.map((rep, idx) => {
                    const u = unitById[rep.unitId];
                    if (!u) return null;
                    const wg = rep.wargearIdx >= 0 ? u.wargear[rep.wargearIdx] : null;
                    const repVetSprite = rep.veterancyLevel ? getVeterancySprite(rep.veterancyLevel) : null;
                    const repTechs = (rep.appliedTechIds || [])
                      .map((id) => TECH_BY_ID[id])
                      .filter((t): t is FactionTech => Boolean(t));
                    const shownPct =
                      isScrubbing && side.livePct && side.livePct[idx] !== undefined
                        ? side.livePct[idx]
                        : rep.survivingHpPct;
                    return (
                      <div key={`${makeVariantId(rep.unitId, rep.wargearIdx)}:${idx}`} className="py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 min-w-0 flex-wrap">
                            <UnitPortrait unit={u} className="w-5 h-8 rounded-xs border border-[#2F3643]" />
                            <span className="font-medium text-stone-100 truncate">
                              ×{rep.initialCount} {getUnitName(u, lang)}
                              {wg ? <span className="text-[#F0CA73] ml-1 text-[10px]">({wg.name})</span> : null}
                            </span>
                            {repVetSprite && (
                              <span
                                title={`XP ${rep.veterancyLevel}`}
                                className="inline-flex items-center gap-0.5 rounded-xs border border-[#4D3F27] bg-[#1D180E] px-1 py-0.5 font-mono-num text-[9px] text-[#F0CA73]"
                              >
                                <GameSprite spriteId={repVetSprite} className="w-3 h-3" />
                                {rep.veterancyLevel}
                              </span>
                            )}
                            {repTechs.length > 0 && (
                              <span className="inline-flex items-center gap-0.5">
                                {repTechs.map((tech) => (
                                  <span
                                    key={tech.id}
                                    title={lang === 'fr' ? tech.nameFr : tech.nameEn}
                                    className="inline-flex rounded-[2px] border border-[#4D3F27] bg-[#18140C] p-0.5"
                                  >
                                    <TechIcon tech={tech} lang={lang} className="w-3.5 h-3.5 rounded-[1px]" />
                                  </span>
                                ))}
                              </span>
                            )}
                          </span>
                          <span className="font-mono-num text-[11px] shrink-0 text-stone-300">
                            {shownPct > 0
                              ? `${shownPct}% PV`
                              : rep.eliminatedAt !== null
                                ? `☠ ${rep.eliminatedAt}s`
                                : '0% PV'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-sm bg-[#222732] overflow-hidden">
                            <div className={`h-full transition-all duration-75 ${side.bar}`} style={{ width: `${shownPct}%` }} />
                          </div>
                          <span className="font-mono-num text-[10px] text-stone-400 shrink-0 text-right">
                            {rep.damageDealt.toLocaleString()} {lang === 'fr' ? 'dég.' : 'dmg'}
                            {rep.abilityCasts ? ` · ⚡${rep.abilityCasts}` : ''}
                            {rep.reinforcedModels
                              ? ` · +${rep.reinforcedModels} ${lang === 'fr' ? 'fig. renforcées' : 'reinforced models'}`
                              : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

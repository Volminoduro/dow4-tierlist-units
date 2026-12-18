import { useMemo, useState } from 'react';
import { ArrowDown, ArrowRightLeft, ChevronLeft, ChevronRight, Clock, Pin, Swords, X } from 'lucide-react';
import { getUnitActiveAbilities } from '../data/dow4Abilities';
import {
  ARMOUR_TYPES,
  FACTIONS,
  TIER_STYLE,
  USAGE_KEYS,
  USAGE_META,
  getUnitName,
  labelArmour,
  labelRole,
} from '../data/dow4Metadata';
import { getApplicableUnitTechs } from '../data/dow4Techs';
import {
  formatWargearDeltas,
  getWargearColumns,
  getWargearInfo,
  type WargearColumn,
} from '../data/dow4WargearMeta';
import { COPY } from '../data/i18n';
import {
  computeBaseCost,
  computeEffectiveCost,
  computeEffectiveHp,
  getAdMechNoosphereCostInfo,
  getEffectiveUnitProfile,
  hasSimulatableWargearStats,
  isCommander,
  makeVariantId,
  parseVariantId,
  planDuel,
  simulateDuel,
} from '../sim/dow4Sim';
import {
  composeWargearSelection,
  findMatchingWargearIdx,
  getSelectionFromWargearIdx,
} from '../sim/wargearLoadout';
import type { Dow4Unit, Lang, SimSettings, UnitDuelSummary, WargearComponentRef } from '../types/dow4';
import { GameSprite, ResourceIcon, RoleIcon, TechIcon, UnitPortrait } from './RoleIcon';

interface UnitDetailDrawerProps {
  lang: Lang;
  selectedVariantId: string | null;
  allUnits: Dow4Unit[];
  summaries: Record<string, UnitDuelSummary>;
  bestVariantByUnit: Record<string, string>;
  settings: SimSettings;
  pinnedVariantId: string | null;
  onTogglePin: (variantId: string) => void;
  onClose: () => void;
  onSelectVariant: (variantId: string) => void;
  onNavigatePrev?: () => void;
  onNavigateNext?: () => void;
  onTestInDuelLab: (unitAId: string, wargearA?: number, unitBId?: string, wargearB?: number) => void;
}

function DeltaTag({ val, refVal, higherIsBetter = true }: { val: number; refVal?: number; higherIsBetter?: boolean }) {
  if (refVal == null) return null;
  const diff = Math.round((val - refVal) * 10) / 10;
  if (Math.abs(diff) < 0.05) {
    return <span className="font-mono-num text-[11px] text-stone-500 ml-1.5">=</span>;
  }
  const good = higherIsBetter ? diff > 0 : diff < 0;
  return (
    <span className={`font-mono-num text-[11px] font-semibold ml-1.5 ${good ? 'text-emerald-400' : 'text-red-400'}`}>
      {diff > 0 ? `+${diff}` : `${diff}`}
    </span>
  );
}

export function UnitDetailDrawer({
  lang,
  selectedVariantId,
  allUnits,
  summaries,
  bestVariantByUnit,
  settings,
  pinnedVariantId,
  onTogglePin,
  onClose,
  onSelectVariant,
  onNavigatePrev,
  onNavigateNext,
  onTestInDuelLab,
}: UnitDetailDrawerProps) {
  const c = COPY[lang];
  const [inspectedWg, setInspectedWg] = useState<{ unitId: string; idx: number } | null>(null);
  const [customSelState, setCustomSelState] = useState<{
    unitId: string;
    variantId: string;
    refs: WargearComponentRef[];
  } | null>(null);

  const unitById = useMemo(
    () => Object.fromEntries(allUnits.map((u) => [u.id, u])),
    [allUnits]
  );

  const parsedSel = selectedVariantId ? parseVariantId(selectedVariantId) : null;
  const unit = parsedSel ? unitById[parsedSel.unitId] || null : null;
  const activeWargearIdx =
    unit && parsedSel && parsedSel.wargearIdx >= 0 && parsedSel.wargearIdx < unit.wargear.length
      ? parsedSel.wargearIdx
      : -1;
  const activeVariantId = unit ? makeVariantId(unit.id, activeWargearIdx) : null;

  // Sélection atomique active (synchronisée avec `selectedVariantId`, ou personnalisée ex. 2× Particle Caster + Undying Legions I)
  const isCustomActive = Boolean(
    unit &&
      activeVariantId &&
      customSelState &&
      customSelState.unitId === unit.id &&
      customSelState.variantId === activeVariantId
  );
  const activeSelection: WargearComponentRef[] = useMemo(() => {
    if (!unit) return [];
    if (isCustomActive && customSelState) return customSelState.refs;
    return getSelectionFromWargearIdx(unit, activeWargearIdx);
  }, [unit, isCustomActive, customSelState, activeWargearIdx]);

  const customComposedWg = useMemo(() => {
    if (!unit || !isCustomActive) return null;
    return composeWargearSelection(unit, activeSelection);
  }, [unit, isCustomActive, activeSelection]);

  // Unité transitoire utilisée pour les calculs live quand une combinaison personnalisée intermédiaire est active
  const evalUnit: Dow4Unit | null = useMemo(() => {
    if (!unit) return null;
    if (!customComposedWg) return unit;
    return { ...unit, wargear: [...unit.wargear, customComposedWg] };
  }, [unit, customComposedWg]);
  const evalWargearIdx = customComposedWg && unit ? unit.wargear.length : activeWargearIdx;

  const parsedPin = pinnedVariantId ? parseVariantId(pinnedVariantId) : null;
  const pinnedUnit =
    parsedPin && activeVariantId && pinnedVariantId !== activeVariantId
      ? unitById[parsedPin.unitId] || null
      : null;
  const pinnedWargearIdx =
    pinnedUnit && parsedPin && parsedPin.wargearIdx >= 0 && parsedPin.wargearIdx < pinnedUnit.wargear.length
      ? parsedPin.wargearIdx
      : -1;
  const pinnedActiveVariantId = pinnedUnit ? makeVariantId(pinnedUnit.id, pinnedWargearIdx) : null;

  const directDuel = useMemo(() => {
    if (!evalUnit || !pinnedUnit) return null;
    const costA = computeEffectiveCost(evalUnit, settings, evalWargearIdx);
    const costB = computeEffectiveCost(pinnedUnit, settings, pinnedWargearIdx);
    const plan = planDuel(evalUnit, pinnedUnit, settings, costA, costB);
    if (!plan) return null;
    return simulateDuel(evalUnit, pinnedUnit, plan, settings, {
      wargearA: evalWargearIdx,
      wargearB: pinnedWargearIdx,
    });
  }, [evalUnit, pinnedUnit, evalWargearIdx, pinnedWargearIdx, settings]);

  if (!unit || !evalUnit || !activeVariantId) return null;

  const sum = summaries[activeVariantId] || summaries[unit.id];
  const pinnedSum = pinnedActiveVariantId ? summaries[pinnedActiveVariantId] || summaries[pinnedUnit!.id] : null;
  const fm = FACTIONS[unit.faction];
  const ts = TIER_STYLE[sum?.tier || 'C'];
  const isPinned = pinnedVariantId === activeVariantId;
  const activeWg = customComposedWg ?? (activeWargearIdx >= 0 ? unit.wargear[activeWargearIdx] : null);
  const eff = getEffectiveUnitProfile(evalUnit, settings, evalWargearIdx);
  const pinnedEff = pinnedUnit ? getEffectiveUnitProfile(pinnedUnit, settings, pinnedWargearIdx) : null;

  const sortedUsages = USAGE_KEYS.slice().sort(
    (a, b) => (sum?.usagePct[b] || 0) - (sum?.usagePct[a] || 0)
  );
  const topUsages = sortedUsages.slice(0, 3);
  const otherUsages = sortedUsages.slice(3);

  const baseCost = computeBaseCost(evalUnit, settings, evalWargearIdx);
  const ehp = computeEffectiveHp(evalUnit, settings, evalWargearIdx);
  const bestForThisUnit = bestVariantByUnit[unit.id] || unit.id;
  const applicableTechs = getApplicableUnitTechs(unit);
  const activeTechIdSet = new Set(eff.techMods.appliedTechIds);
  const wargearCols = getWargearColumns(unit);
  const atomicWargearCount = wargearCols.reduce((acc, col) => acc + col.items.length, 0);
  const combinedPresets = unit.wargear
    .map((wg, idx) => ({ wg, idx }))
    .filter(({ wg }) => Boolean(wg.combinedFrom && wg.combinedFrom.length > 0));

  const inspectedIdx =
    inspectedWg && inspectedWg.unitId === unit.id && inspectedWg.idx < unit.wargear.length
      ? inspectedWg.idx
      : activeSelection.length > 0
        ? activeSelection[0].idx
        : activeWargearIdx >= 0
          ? activeWargearIdx
          : null;

  const applySelection = (nextRefs: WargearComponentRef[]) => {
    const cleaned = nextRefs.filter((r) => r.slots > 0);
    const matchedIdx = findMatchingWargearIdx(unit, cleaned);
    if (matchedIdx !== null) {
      setCustomSelState(null);
      onSelectVariant(matchedIdx === -1 ? unit.id : makeVariantId(unit.id, matchedIdx));
    } else {
      setCustomSelState({ unitId: unit.id, variantId: activeVariantId, refs: cleaned });
    }
  };

  const getSelectedSlots = (idx: number): number =>
    activeSelection.find((r) => r.idx === idx)?.slots ?? 0;

  const handleToggleColumnItem = (col: WargearColumn, idx: number, forcedSlots?: number) => {
    const wg = unit.wargear[idx];
    const maxS = wg.maxSlots ?? 1;
    const colIdxSet = new Set(col.items.map((it) => it.idx));
    const currentSlots = getSelectedSlots(idx);

    setInspectedWg({ unitId: unit.id, idx });

    // Si l'équipement n'a aucun impact combat (ex. passif pur), on l'inspecte sans écraser les autres colonnes
    if (!hasSimulatableWargearStats(wg)) return;

    let nextRefs: WargearComponentRef[];
    const isMixablePool = col.rule === 'exclusive' && col.maxSlots > 1 && col.items.length > 1;
    if (col.rule === 'pool') {
      // Pool commandant : cumulable
      if (forcedSlots !== undefined) {
        nextRefs = activeSelection.filter((r) => r.idx !== idx);
        if (forcedSlots > 0) nextRefs.push({ idx, slots: Math.min(maxS, forcedSlots) });
      } else if (currentSlots > 0) {
        nextRefs = activeSelection.filter((r) => r.idx !== idx);
      } else {
        nextRefs = [...activeSelection, { idx, slots: maxS }];
      }
    } else if (isMixablePool) {
      // Colonne d'armes par figurine multi-slots (ex. Méganobz 3 slots, Spectres Canoptek 3 slots) :
      // on peut mixer plusieurs armes tant que la somme des slots <= col.maxSlots.
      const othersOutsideCol = activeSelection.filter((r) => !colIdxSet.has(r.idx));
      const otherInCol = activeSelection.filter((r) => colIdxSet.has(r.idx) && r.idx !== idx);
      if (forcedSlots !== undefined) {
        const target = Math.min(maxS, Math.max(0, forcedSlots));
        if (target === 0) {
          nextRefs = [...othersOutsideCol, ...otherInCol];
        } else {
          let remaining = col.maxSlots - target;
          const trimmedOthers: WargearComponentRef[] = [];
          for (const r of otherInCol) {
            if (remaining <= 0) break;
            const take = Math.min(r.slots, remaining);
            if (take > 0) {
              trimmedOthers.push({ idx: r.idx, slots: take });
              remaining -= take;
            }
          }
          nextRefs = [...othersOutsideCol, ...trimmedOthers, { idx, slots: target }];
        }
      } else if (currentSlots > 0) {
        nextRefs = [...othersOutsideCol, ...otherInCol];
      } else {
        const usedByOthers = otherInCol.reduce((sum, r) => sum + r.slots, 0);
        if (usedByOthers < col.maxSlots) {
          nextRefs = [
            ...othersOutsideCol,
            ...otherInCol,
            { idx, slots: Math.min(maxS, col.maxSlots - usedByOthers) },
          ];
        } else {
          nextRefs = [...othersOutsideCol, { idx, slots: maxS }];
        }
      }
    } else {
      // Colonne exclusive, chain ou independent : remplace uniquement l'élément de CETTE colonne,
      // tout en conservant les sélections des AUTRES colonnes !
      const others = activeSelection.filter((r) => !colIdxSet.has(r.idx));
      if (forcedSlots !== undefined) {
        nextRefs = forcedSlots > 0 ? [...others, { idx, slots: Math.min(maxS, forcedSlots) }] : others;
      } else if (currentSlots > 0) {
        nextRefs = others;
      } else {
        nextRefs = [...others, { idx, slots: maxS }];
      }
    }
    applySelection(nextRefs);
  };

  const ruleBadge = (col: WargearColumn) => {
    switch (col.rule) {
      case 'exclusive':
        if (col.maxSlots > 1 && col.items.length > 1) {
          return {
            label: lang === 'fr' ? `${col.maxSlots} slots · mixables` : `${col.maxSlots} slots · mixable`,
            cls: 'border-[#6E5C35] bg-[#221D11] text-[#E6D19A]',
          };
        }
        return {
          label:
            col.maxSlots > 1
              ? lang === 'fr'
                ? `Exclusif · ${col.maxSlots} slots`
                : `Exclusive · ${col.maxSlots} slots`
              : lang === 'fr'
                ? 'Exclusif · 1 choix'
                : 'Exclusive · pick 1',
          cls: 'border-[#6E2A25] bg-[#261110] text-[#E6B2AC]',
        };
      case 'chain':
        return {
          label: lang === 'fr' ? 'Palier I → II' : 'Tier I → II',
          cls: 'border-[#2B5361] bg-[#0F1E24] text-[#8CD5EC]',
        };
      case 'independent':
        return {
          label:
            col.maxSlots > 1
              ? lang === 'fr'
                ? `Cumulable · ${col.maxSlots} slots`
                : `Stackable · ${col.maxSlots} slots`
              : lang === 'fr'
                ? 'Cumulable'
                : 'Stackable',
          cls: 'border-[#52472F] bg-[#1C1810] text-[#D8C58E]',
        };
      case 'pool':
      default:
        return {
          label: lang === 'fr' ? 'Slots cmd' : 'Cmd slots',
          cls: 'border-[#3A3834] bg-[#161617] text-[#C5C1B8]',
        };
    }
  };

  const unitDisplayName = getUnitName(unit, lang);
  const pinnedDisplayName = pinnedUnit ? getUnitName(pinnedUnit, lang) : '';
  const unitAbilities = getUnitActiveAbilities(evalUnit, evalWargearIdx);

  return (
    <aside
      aria-label={unitDisplayName}
      data-unit-drawer="true"
      className="dow-drawer-in fixed inset-y-0 right-0 z-40 w-full sm:w-[492px] border-l border-[#3A3834] bg-[#0D0D0E] shadow-[-16px_0_40px_rgba(0,0,0,0.86)] flex flex-col"
    >
      {/* Sticky Tactical Dossier Header with faction backdrop */}
      <div className="relative overflow-hidden border-b border-[#2D2C29] bg-[#141415] p-4 shrink-0">
        <img
          src={fm.bannerPath}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0E0E0F]/75 via-[#121213]/88 to-[#121213]/98"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{ background: `linear-gradient(90deg, ${fm.accent}, transparent 85%)` }}
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="relative shrink-0">
              <UnitPortrait
                unit={unit}
                className="dow-chamfer w-14 h-20 border shadow-[0_6px_16px_rgba(0,0,0,0.65)]"
              />
              <img
                src={fm.crestPath}
                alt={lang === 'fr' ? fm.nameFr : fm.nameEn}
                referrerPolicy="no-referrer"
                className="absolute -bottom-1 -right-1 w-5 h-5 object-contain p-0.5 rounded-xs bg-[#090B0E] border border-[#4D3F27]"
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`inline-flex items-center justify-center w-6 h-6 shrink-0 rounded-xs font-display text-sm font-extrabold border ${ts.bg} ${ts.border} ${ts.text}`}
                  title={lang === 'fr' ? ts.descFr : ts.descEn}
                >
                  {sum?.tier}
                </span>
                <RoleIcon unit={unit} className="w-4 h-4 shrink-0" />
                <h2
                  className="font-display text-base sm:text-lg font-bold leading-tight text-stone-100 truncate"
                  title={unitDisplayName !== unit.name ? `${unitDisplayName} (${unit.name})` : unitDisplayName}
                >
                  {unitDisplayName}
                </h2>
              </div>
              <p className="text-xs leading-snug text-stone-300 truncate">
                <span style={{ color: fm.accent }} className="font-semibold">
                  {lang === 'fr' ? fm.nameFr : fm.nameEn}
                </span>
                <span className="mx-1.5 text-[#4A4844]">·</span>
                <span>{labelRole(unit.role, lang)}</span>
                {lang === 'fr' && unitDisplayName !== unit.name && (
                  <>
                    <span className="mx-1.5 text-[#4A4844]">·</span>
                    <span className="text-[#8E8A82]">{unit.name}</span>
                  </>
                )}
              </p>
              <p className="text-xs leading-snug text-stone-400 truncate">
                {labelArmour(unit.armourType, lang)} · {eff.models} {lang === 'fr' ? 'fig.' : 'mod.'} · {unit.tierBuilding || 'Base'}
              </p>
              {activeWg && (() => {
                const activeInfo = getWargearInfo(unit, activeWg);
                return (
                  <div className="pt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-xs border border-[#5A4728] bg-[#1F190E]/95 px-1.5 py-0.5 text-[10px] leading-none font-semibold text-[#F0CA73]">
                      <GameSprite spriteId={activeInfo.iconSprite} className="w-3 h-3 shrink-0" />
                      <span>{activeWg.name}</span>
                      {activeInfo.cooldownSec !== null && (
                        <span className="inline-flex items-center gap-0.5 text-sky-300 font-mono-num ml-0.5">
                          <Clock className="w-2.5 h-2.5" />
                          {activeInfo.cooldownSec}s
                        </span>
                      )}
                    </span>
                  </div>
                );
              })()}
              {unitAbilities.length > 0 && (
                <div className="pt-0.5 flex flex-wrap items-center gap-1">
                  {unitAbilities.map((ab) => (
                    <span
                      key={ab.id}
                      className="inline-flex items-center gap-1 rounded-xs border border-sky-500/35 bg-sky-950/45 px-1.5 py-0.5 text-[10px] leading-none text-sky-200"
                      title={
                        lang === 'fr'
                          ? `Capacité active simulée (${ab.cooldownSec}s CD${ab.durationSec > 0 ? `, durée ${ab.durationSec}s` : ''})`
                          : `Simulated active ability (${ab.cooldownSec}s CD${ab.durationSec > 0 ? `, ${ab.durationSec}s duration` : ''})`
                      }
                    >
                      <span>⚡ {lang === 'fr' ? ab.nameFr : ab.nameEn}</span>
                      <span className="font-mono-num text-sky-300/90">{ab.cooldownSec}s</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onNavigatePrev && (
              <button
                type="button"
                onClick={onNavigatePrev}
                title={lang === 'fr' ? 'Unité précédente (←)' : 'Previous unit (←)'}
                className="p-1.5 rounded-xs border border-[#34322E] bg-[#161617]/90 text-[#C5C1B8] hover:border-[#C5AC6B]/70 hover:text-[#F0E8D4] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            {onNavigateNext && (
              <button
                type="button"
                onClick={onNavigateNext}
                title={lang === 'fr' ? 'Unité suivante (→)' : 'Next unit (→)'}
                className="p-1.5 rounded-xs border border-[#34322E] bg-[#161617]/90 text-[#C5C1B8] hover:border-[#C5AC6B]/70 hover:text-[#F0E8D4] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onTogglePin(activeVariantId)}
              title={isPinned ? c.unpinUnit : c.pinUnit}
              className={`p-1.5 rounded-xs border text-xs transition-colors cursor-pointer ${
                isPinned
                  ? 'border-[#C5AC6B] bg-[#C5AC6B]/20 text-[#F0E6CC]'
                  : 'border-[#34322E] bg-[#161617]/90 text-[#C5C1B8] hover:border-[#C5AC6B]/70 hover:text-[#F0E8D4]'
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              title={lang === 'fr' ? 'Fermer (Échap)' : 'Close (Esc)'}
              className="p-1.5 rounded-xs border border-[#34322E] bg-[#161617]/90 text-[#C5C1B8] hover:border-[#6A665E] hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Action Button to Duel Lab */}
        <button
          type="button"
          onClick={() => onTestInDuelLab(unit.id, activeWargearIdx, pinnedUnit?.id, pinnedWargearIdx)}
          className="relative z-10 dow-chamfer-sm mt-3 w-full flex items-center justify-center gap-2 border border-[#9E241E] bg-gradient-to-r from-[#6E1714]/80 via-[#951E19]/90 to-[#6E1714]/80 py-1.5 text-xs font-semibold text-[#F7DF9E] shadow-[inset_0_1px_0_rgba(255,215,170,0.2)] hover:brightness-115 transition-all cursor-pointer"
        >
          <Swords className="w-3.5 h-3.5" />
          <span>
            {pinnedUnit
              ? `${c.openInDuelLab} (vs ${pinnedDisplayName})`
              : c.openInDuelLab}
          </span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-xs">
        {/* Pinned Comparison Banner */}
        {pinnedUnit && (
          <div className="rounded-xs border border-[#C5AC6B]/45 bg-[#C5AC6B]/10 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[#F2D58E] font-medium min-w-0">
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {c.comparingTo} <strong>{pinnedDisplayName}</strong>
                  {pinnedWargearIdx >= 0 && pinnedUnit.wargear[pinnedWargearIdx]
                    ? ` (${pinnedUnit.wargear[pinnedWargearIdx].name})`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => pinnedActiveVariantId && onTogglePin(pinnedActiveVariantId)}
                className="text-[11px] text-stone-300 hover:text-white underline shrink-0 cursor-pointer"
              >
                {c.unpinUnit}
              </button>
            </div>
            {directDuel && (
              <div className="text-xs text-stone-200">
                {c.directDuel} ({directDuel.countA}× vs {directDuel.countB}×) :{' '}
                <strong
                  className={
                    directDuel.winner === 'A'
                      ? 'text-emerald-400'
                      : directDuel.winner === 'B'
                        ? 'text-red-400'
                        : 'text-stone-300'
                  }
                >
                  {directDuel.winner === 'A' ? c.wins : directDuel.winner === 'B' ? c.loses : c.draw}
                </strong>{' '}
                <span className="font-mono-num text-stone-400">
                  ({c.margin} {Math.round(Math.abs(directDuel.margin) * 100)}%)
                </span>
                {(() => {
                  const badgeText =
                    directDuel.method === 'cost-lcm'
                      ? c.methodBadgeCostLcm
                      : directDuel.method === 'cost-approx'
                        ? `${c.methodBadgeCostApprox} (${directDuel.costGapPct}%)`
                        : directDuel.method === 'pop-lcm'
                          ? c.methodBadgePopLcm
                          : `${c.methodBadgePopCap} (${settings.popCap})`;
                  return (
                    <span className="ml-1.5 rounded-xs border border-[#5A4728] bg-[#1B160D] px-1.5 py-0.5 text-[10px] font-semibold text-[#F0CA73]">
                      {badgeText}
                    </span>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {/* Brief Key Metrics Grid */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xs border border-[#2B2A28] bg-[#141415] p-2.5 flex flex-col justify-between">
            <span className="h-4 flex items-center gap-1 text-[11px] leading-none text-[#9E9A92]">
              {c.winRate}
            </span>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono-num text-base font-bold leading-none text-[#C5AC6B]">
                {Math.round((sum?.winRate || 0) * 100)}%
              </span>
              {pinnedSum && (
                <DeltaTag
                  val={Math.round((sum?.winRate || 0) * 100)}
                  refVal={Math.round(pinnedSum.winRate * 100)}
                />
              )}
            </div>
          </div>

          <div className="rounded-xs border border-[#2B2A28] bg-[#141415] p-2.5 flex flex-col justify-between">
            <span className="h-4 flex items-center gap-1 text-[11px] leading-none text-[#9E9A92]">
              <GameSprite spriteId="u46" className="w-3 h-3 shrink-0" />
              <span>{lang === 'fr' ? 'PV' : 'HP'}</span>
            </span>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono-num text-base font-bold leading-none text-[#ECE7DC]">
                {eff.hp.toLocaleString()}
              </span>
              {pinnedEff && <DeltaTag val={eff.hp} refVal={pinnedEff.hp} />}
            </div>
          </div>

          <div className="rounded-xs border border-[#2B2A28] bg-[#141415] p-2.5 flex flex-col justify-between">
            <span className="h-4 flex items-center gap-1 text-[11px] leading-none text-[#9E9A92]">
              <GameSprite spriteId="u42" className="w-3 h-3 shrink-0" />
              <span>{lang === 'fr' ? 'Armure' : 'Armour'}</span>
            </span>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono-num text-base font-bold leading-none text-[#ECE7DC]">
                {eff.armour}
              </span>
              {pinnedEff && <DeltaTag val={eff.armour} refVal={pinnedEff.armour} />}
            </div>
          </div>
        </div>

        {/* Real Cost & Logistics Breakdown */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
            {c.costBreakdown}
          </h3>
          <div className="divide-y divide-[#232220] rounded-xs border border-[#2B2A28] bg-[#141415] px-3">
            {(() => {
              const eqCost = sum?.effectiveCost ?? baseCost;
              const showParenEq = eff.dom > 0 || eff.pow > 0 || eqCost !== eff.req;
              const noosphere = getAdMechNoosphereCostInfo(unit, settings, evalWargearIdx);
              const nooPct = Math.round((1 - noosphere.costMult) * 100);
              return (
                <div
                  className="flex items-center justify-between gap-3 py-2"
                  title={`${c.effectiveCost} : ${eqCost} ${lang === 'fr' ? 'Réq. éq.' : 'eq. Req'}`}
                >
                  <span className="inline-flex items-center gap-1.5 text-[#9E9A92]">
                    <span>{c.productionCost}</span>
                    {nooPct > 0 && (
                      <span
                        title={
                          lang === 'fr'
                            ? `Réseau Noosphère niv. ${noosphere.networkLevel} requis : −${nooPct} % sur le coût de l’unité`
                            : `Noosphere Network Lv. ${noosphere.networkLevel} required: -${nooPct}% unit cost`
                        }
                        className="rounded-xs border border-[#783028] bg-[#241210] px-1 py-0.5 font-mono-num text-[9.5px] text-[#E69A90]"
                      >
                        Noo {noosphere.networkLevel} · −{nooPct}%
                      </span>
                    )}
                  </span>
                  <span className="inline-flex flex-wrap items-center justify-end gap-2 font-mono-num text-[#ECE7DC] text-right">
                    {eff.dom > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        <ResourceIcon kind="dom" className="w-3.5 h-3.5 shrink-0" />
                        <span>{eff.dom} Dominion</span>
                      </span>
                    ) : (
                      <>
                        <span className="inline-flex items-center gap-1">
                          <ResourceIcon kind="req" className="w-3.5 h-3.5 shrink-0" />
                          <span>{eff.req}</span>
                        </span>
                        {eff.pow > 0 && (
                          <span className="inline-flex items-center gap-1">
                            <ResourceIcon kind="pow" className="w-3.5 h-3.5 shrink-0" />
                            <span>{eff.pow}</span>
                          </span>
                        )}
                      </>
                    )}
                    {unit.waaaghReq > 0 && (
                      <span className="inline-flex items-center gap-1 text-orange-300">
                        <ResourceIcon kind="waaagh" className="w-3.5 h-3.5 shrink-0" />
                        <span>{unit.waaaghReq}</span>
                      </span>
                    )}
                    {showParenEq && (
                      <span
                        className="inline-flex items-center gap-0.5 text-[#C5AC6B] font-semibold"
                        title={
                          lang === 'fr'
                            ? 'Coût équivalent en Réquisition (avec pondérations et réglages actifs)'
                            : 'Equivalent cost in Requisition (with active weights and settings)'
                        }
                      >
                        (
                        <ResourceIcon kind="req" className="w-3 h-3 shrink-0" />
                        {eqCost})
                      </span>
                    )}
                    {pinnedSum && (
                      <DeltaTag
                        val={eqCost}
                        refVal={pinnedSum.effectiveCost}
                        higherIsBetter={false}
                      />
                    )}
                  </span>
                </div>
              );
            })()}
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-1.5 text-[#9E9A92]">
                <GameSprite spriteId="u15" className="w-3.5 h-3.5 shrink-0" />
                <span>{c.population}</span>
              </span>
              <span className="font-mono-num text-[#ECE7DC] text-right">
                {unit.pop === 0
                  ? '0 (Commandant · max 1)'
                  : isCommander(unit)
                    ? `${unit.pop} (Commandant · max 1)`
                    : `${unit.pop} (${sum?.popSlots}× à ${settings.popCap} pop)`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-[#9E9A92]">{c.upkeepPerMin}</span>
              <span className="font-mono-num text-[#ECE7DC] text-right">
                {unit.upkeep > 0 ? `${unit.upkeep} / min` : '—'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="text-[#9E9A92]">{c.reinforceCost}</span>
              <span className="font-mono-num text-[#ECE7DC] text-right">
                {unit.reinforceCost > 0
                  ? `${unit.reinforceCost} ${unit.reinforceRes || ''} / fig. (${unit.reinforceTime}s)`
                  : unit.regenModelSec
                    ? `+1 fig. / ${unit.regenModelSec}s (Réanimation)`
                    : '—'}
              </span>
            </div>
          </div>
        </section>

        {/* Usage Typology */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
            {lang === 'fr' ? 'À quoi elle sert (centiles)' : 'What it does (percentiles)'}
          </h3>
          <div className="space-y-2">
            {topUsages.map((uk) => {
              const pct = sum?.usagePct[uk] ?? 0;
              return (
                <div key={uk} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#E6E3DC]">{lang === 'fr' ? USAGE_META[uk].fr : USAGE_META[uk].en}</span>
                    <span className="font-mono-num font-semibold text-[#C5AC6B] tabular-nums shrink-0">
                      {pct}/100
                      {pinnedSum && <DeltaTag val={pct} refVal={pinnedSum.usagePct[uk]} />}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-xs bg-[#1E1D1B] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#8C1D18] to-[#C5AC6B]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <details className="pt-1">
            <summary className="text-[#9E9A92] hover:text-[#ECE7DC] cursor-pointer">
              {lang === 'fr' ? 'Autres typologies' : 'Other roles'}
            </summary>
            <div className="mt-2 space-y-1.5">
              {otherUsages.map((uk) => {
                const pct = sum?.usagePct[uk] ?? 0;
                return (
                  <div key={uk} className="flex items-center justify-between gap-2 text-[#9E9A92]">
                    <span>{lang === 'fr' ? USAGE_META[uk].fr : USAGE_META[uk].en}</span>
                    <span className="font-mono-num tabular-nums">{pct}/100</span>
                  </div>
                );
              })}
            </div>
          </details>
        </section>

        {/* Duel Results vs Armour Categories + Matchups */}
        {sum && (
          <section className="space-y-2">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
              {c.duelResults}
            </h3>
            <div className="rounded-xs border border-[#2B2A28] bg-[#141415] p-3 space-y-2.5">
              <div className="grid grid-cols-2 gap-x-6 gap-y-1.5">
                {ARMOUR_TYPES.map((at) => {
                  const v = sum.vsArmour[at];
                  return (
                    <div key={at} className="flex items-center justify-between gap-2">
                      <span className="text-[#9E9A92] truncate">vs {labelArmour(at, lang, true)}</span>
                      <span className="font-mono-num font-semibold text-[#ECE7DC] tabular-nums shrink-0">
                        {v != null ? `${Math.round(v * 100)}%` : '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              {(() => {
                const wins = sum.best.filter((b) => b.margin > 0.01).slice(0, 3);
                const losses = sum.worst.filter((w) => w.margin < -0.01).slice(0, 3);
                return (
                  <div className="pt-2 border-t border-[#232220] grid grid-cols-[auto_1fr] gap-x-2.5 gap-y-1.5 items-baseline">
                    <span className="text-emerald-400 font-semibold whitespace-nowrap">{c.bestMatchups} :</span>
                    <span className="text-[#D4D0C8] leading-snug">
                      {wins.length === 0 ? (
                        <span className="text-[#848078] italic">
                          {lang === 'fr' ? 'Aucune victoire' : 'No wins'}
                        </span>
                      ) : (
                        wins.map((b, i) => {
                          const pct = Math.round(b.margin * 100);
                          return (
                            <span key={b.id}>
                              {i > 0 && ', '}
                              <button
                                type="button"
                                onClick={() => onSelectVariant(bestVariantByUnit[b.id] || b.id)}
                                className="hover:text-[#F0CA73] underline decoration-[#4A4844] cursor-pointer"
                              >
                                {unitById[b.id] ? getUnitName(unitById[b.id], lang) : b.id}
                              </button>{' '}
                              <span
                                className="font-mono-num font-semibold text-emerald-400"
                                title={
                                  lang === 'fr'
                                    ? `Victoire avec ${pct} % de PV restants`
                                    : `Victory with ${pct}% HP remaining`
                                }
                              >
                                (+{pct}%)
                              </span>
                            </span>
                          );
                        })
                      )}
                    </span>

                    <span className="text-red-400 font-semibold whitespace-nowrap">{c.worstMatchups} :</span>
                    <span className="text-[#D4D0C8] leading-snug">
                      {losses.length === 0 ? (
                        <span className="text-[#848078] italic">
                          {lang === 'fr' ? 'Aucune (invaincue)' : 'None (undefeated)'}
                        </span>
                      ) : (
                        losses.map((w, i) => {
                          const pct = Math.round(Math.abs(w.margin) * 100);
                          return (
                            <span key={w.id}>
                              {i > 0 && ', '}
                              <button
                                type="button"
                                onClick={() => onSelectVariant(bestVariantByUnit[w.id] || w.id)}
                                className="hover:text-[#F0CA73] underline decoration-[#4A4844] cursor-pointer"
                              >
                                {unitById[w.id] ? getUnitName(unitById[w.id], lang) : w.id}
                              </button>{' '}
                              <span
                                className="font-mono-num font-semibold text-red-400"
                                title={
                                  lang === 'fr'
                                    ? `Défaite : l’adversaire survit avec ${pct} % de PV`
                                    : `Defeat: opponent survives with ${pct}% HP`
                                }
                              >
                                (-{pct}%)
                              </span>
                            </span>
                          );
                        })
                      )}
                    </span>
                  </div>
                );
              })()}
            </div>
          </section>
        )}

        {/* Wargear Upgrades — In-Game HUD Columnar Slot Display */}
        {atomicWargearCount > 0 && (
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
                {c.wargearTitle} ({atomicWargearCount})
              </h3>
              {/* Base Loadout Toggle Pill */}
              {(() => {
                const baseSum = summaries[unit.id];
                const isSelected = activeSelection.length === 0;
                const isBest = bestForThisUnit === unit.id && settings.wargearMode !== 'base';
                return (
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedWg(null);
                      setCustomSelState(null);
                      onSelectVariant(unit.id);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xs px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      isSelected
                        ? 'dow-pill-active font-semibold'
                        : 'border border-[#2E2D2A] bg-[#151516] text-[#B5B1A8] hover:border-[#5C533D] hover:text-[#ECE7DC]'
                    }`}
                  >
                    <span>{lang === 'fr' ? 'Base' : 'Default'}</span>
                    {isBest && <span className="text-[#C5AC6B]">★</span>}
                    {baseSum && (
                      <span className="font-mono-num text-[10px] opacity-85">
                        {baseSum.tier}·{Math.round(baseSum.winRate * 100)}%
                      </span>
                    )}
                  </button>
                );
              })()}
            </div>

            {wargearCols.length > 1 && (
              <p className="text-[10.5px] leading-snug text-[#8E8A82]">
                {lang === 'fr'
                  ? 'Les colonnes se cumulent comme en jeu : sélectionne une option par colonne et ajuste le nombre de slots.'
                  : 'Columns stack just like in-game: pick an option per column and adjust slot counts.'}
              </p>
            )}

            {/* Columns Grid (1, 2 or 3 side-by-side in-game HUD slot columns) */}
            <div
              className={`grid gap-2 items-stretch ${
                wargearCols.length === 1
                  ? 'grid-cols-1'
                  : wargearCols.length === 2
                    ? 'grid-cols-1 sm:grid-cols-2'
                    : 'grid-cols-1 sm:grid-cols-3'
              }`}
            >
              {wargearCols.map((col, colIdx) => {
                const rb = ruleBadge(col);
                return (
                  <div
                    key={col.id}
                    className="dow-subpanel rounded-xs overflow-hidden flex flex-col h-full"
                  >
                    {/* Column Header */}
                    <div className="bg-[#151516] border-b border-[#272624] px-2 py-1.5 space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#DCD5C5] truncate">
                          {lang === 'fr' ? col.titleFr : col.titleEn}
                        </span>
                        <span className="font-mono-num text-[9px] text-[#78746C] shrink-0">
                          C{colIdx + 1}
                        </span>
                      </div>
                      <div>
                        <span
                          className={`inline-block rounded-xs border px-1.5 py-0 text-[9.5px] leading-4 font-semibold ${rb.cls}`}
                        >
                          {rb.label}
                        </span>
                      </div>
                    </div>

                    {/* Column Items Stack */}
                    <div className="p-1.5 space-y-1 flex-1">
                      {(() => {
                        const selectedChainPos =
                          col.rule === 'chain'
                            ? col.items.findIndex((it) => getSelectedSlots(it.idx) > 0)
                            : -1;
                        return col.items.map(({ wg, idx }, itemPos) => {
                        const simulatable = hasSimulatableWargearStats(wg);
                        const maxS = wg.maxSlots ?? 1;
                        const selectedSlots = getSelectedSlots(idx);
                        const isIncludedByHigherTier =
                          col.rule === 'chain' && selectedChainPos > itemPos;
                        const isSelected = selectedSlots > 0 || isIncludedByHigherTier;
                        const isInspected = inspectedIdx === idx;
                        // Pour les armes multi-slots, afficher le score plein-slots si disponible
                        const fullSlotIdx =
                          maxS > 1 ? findMatchingWargearIdx(unit, [{ idx, slots: maxS }]) : idx;
                        const scoreVid = makeVariantId(unit.id, fullSlotIdx ?? idx);
                        const wgSum = summaries[scoreVid];
                        const isBest = bestForThisUnit === scoreVid && settings.wargearMode !== 'base';
                        const info = getWargearInfo(unit, wg);
                        const deltaChips = formatWargearDeltas(info.deltas, lang);
                        const costMult = selectedSlots > 1 ? selectedSlots : 1;

                        return (
                          <div key={wg.name}>
                            {/* Mutual exclusivity OR progression connector between items in the same column */}
                            {itemPos > 0 && col.rule === 'exclusive' && (
                              <div className="flex items-center gap-1.5 my-1 px-1">
                                <span className={`h-px flex-1 ${col.maxSlots > 1 && col.items.length > 1 ? 'bg-[#3C3522]' : 'bg-[#3A2220]'}`} />
                                <span className={`font-mono-num text-[9px] font-bold uppercase ${col.maxSlots > 1 && col.items.length > 1 ? 'text-[#C5AC6B]' : 'text-[#B56A64]'}`}>
                                  {col.maxSlots > 1 && col.items.length > 1
                                    ? lang === 'fr'
                                      ? 'et / ou'
                                      : 'and / or'
                                    : lang === 'fr'
                                      ? 'ou'
                                      : 'or'}
                                </span>
                                <span className={`h-px flex-1 ${col.maxSlots > 1 && col.items.length > 1 ? 'bg-[#3C3522]' : 'bg-[#3A2220]'}`} />
                              </div>
                            )}
                            {itemPos > 0 && col.rule === 'chain' && (
                              <div
                                className={`flex items-center justify-center gap-1 my-0.5 text-[9px] font-mono-num ${
                                  selectedChainPos >= itemPos ? 'text-[#C5AC6B] font-semibold' : 'text-[#6CC7E3]'
                                }`}
                              >
                                <ArrowDown className="w-3 h-3" />
                                <span>{lang === 'fr' ? 'cumul I + II' : 'stacks I + II'}</span>
                              </div>
                            )}

                            <div
                              role="button"
                              tabIndex={0}
                              onClick={() => handleToggleColumnItem(col, idx)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  handleToggleColumnItem(col, idx);
                                }
                              }}
                              title={`${wg.name}${maxS > 1 ? ` (×${maxS} slots)` : ''}${
                                col.rule === 'chain' && itemPos > 0
                                  ? lang === 'fr'
                                    ? ' — Cumul Palier I + II (coût et bonus totaux)'
                                    : ' — Cumulative Tier I + II (total cost and bonuses)'
                                  : ''
                              } — ${lang === 'fr' ? info.descFr : info.descEn}`}
                              className={`w-full rounded-xs border p-1.5 text-left transition-colors cursor-pointer space-y-1 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C5AC6B] ${
                                selectedSlots > 0
                                  ? 'border-[#C5AC6B] bg-[#211D14] shadow-[inset_0_1px_0_rgba(197,172,107,0.2)]'
                                  : isIncludedByHigherTier
                                    ? 'border-[#8A784B]/80 bg-[#1B1811]'
                                    : isInspected
                                      ? 'border-[#5C533D] bg-[#191815]'
                                      : 'border-[#272624] bg-[#121213] hover:border-[#4B4842] hover:bg-[#171718]'
                              } ${!simulatable ? 'opacity-90' : ''}`}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs border border-[#32302C] bg-[#0A0A0B]">
                                  <GameSprite spriteId={info.iconSprite} className="w-3.5 h-3.5" />
                                </span>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-1">
                                    <span
                                      className={`text-[11px] font-semibold leading-tight break-words ${
                                        isSelected ? 'text-[#F0E6CC]' : 'text-[#E6E3DC]'
                                      }`}
                                    >
                                      {isBest && <span className="text-[#C5AC6B] mr-0.5">★</span>}
                                      {wg.name}
                                    </span>
                                    {maxS > 1 && (
                                      <span className="font-mono-num text-[9.5px] font-bold text-[#DFC98E] bg-[#1A1710] border border-[#52472F] rounded-xs px-1 leading-4 shrink-0">
                                        {selectedSlots}/{maxS}
                                      </span>
                                    )}
                                    {isIncludedByHigherTier && (
                                      <span className="font-mono-num text-[9px] font-semibold text-[#C5AC6B] bg-[#241E11] border border-[#6E5C35] rounded-xs px-1 leading-4 shrink-0">
                                        {lang === 'fr' ? 'Inclus' : 'Included'}
                                      </span>
                                    )}
                                  </div>

                                  {/* Cost + Winrate / Cooldown Row */}
                                  <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1 font-mono-num text-[10px]">
                                    <span className="inline-flex items-center gap-1 text-[#B0ACA2]">
                                      {wg.req > 0 && (
                                        <span className="inline-flex items-center gap-0.5">
                                          <ResourceIcon kind="req" className="w-2.5 h-2.5 shrink-0" />
                                          <span>{wg.req * costMult}</span>
                                        </span>
                                      )}
                                      {wg.pow > 0 && (
                                        <span className="inline-flex items-center gap-0.5">
                                          <ResourceIcon kind="pow" className="w-2.5 h-2.5 shrink-0" />
                                          <span>{wg.pow * costMult}</span>
                                        </span>
                                      )}
                                      {wg.dom > 0 && (
                                        <span className="inline-flex items-center gap-0.5">
                                          <ResourceIcon kind="dom" className="w-2.5 h-2.5 shrink-0" />
                                          <span>{wg.dom * costMult}</span>
                                        </span>
                                      )}
                                      {maxS > 1 && selectedSlots <= 1 && (
                                        <span className="text-[9px] text-[#7E7A72]">/slot</span>
                                      )}
                                    </span>

                                    {simulatable && wgSum ? (
                                      <span className="font-bold text-[#C5AC6B] tabular-nums">
                                        {wgSum.tier}·{Math.round(wgSum.winRate * 100)}%
                                      </span>
                                    ) : info.cooldownSec !== null ? (
                                      <span className="inline-flex items-center gap-0.5 text-[#7AD0EB]">
                                        <Clock className="w-2.5 h-2.5" />
                                        {info.cooldownSec}s
                                      </span>
                                    ) : (
                                      <span className="text-[9px] text-[#848078]">
                                        {lang === 'fr' ? 'Passif' : 'Passive'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Sélecteur de slots (×1 / ×2 / ×3) pour les armes par figurine multi-slots */}
                              {maxS > 1 && (
                                <div className="flex items-center justify-between gap-1 pt-0.5">
                                  <span className="text-[9px] text-[#8E8A82]">
                                    {lang === 'fr' ? 'Slots :' : 'Slots:'}
                                  </span>
                                  <div className="inline-flex items-center gap-0.5">
                                    {Array.from({ length: maxS }, (_, sIdx) => {
                                      const n = sIdx + 1;
                                      const activeN = selectedSlots === n;
                                      return (
                                        <button
                                          key={n}
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleToggleColumnItem(col, idx, activeN ? 0 : n);
                                          }}
                                          className={`font-mono-num text-[9.5px] px-1.5 py-0 leading-4 rounded-xs border transition-colors cursor-pointer ${
                                            activeN
                                              ? 'border-[#C5AC6B] bg-[#C5AC6B]/25 text-[#F5E8C8] font-bold'
                                              : 'border-[#2E2D2A] bg-[#0D0D0E] text-[#9A968E] hover:border-[#6A5E42] hover:text-[#ECE7DC]'
                                          }`}
                                        >
                                          ×{n}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Compact Delta Chips (up to 3 inside slot card) */}
                              {deltaChips.length > 0 && (
                                <div className="flex flex-wrap gap-1 font-mono-num text-[9.5px] pt-0.5">
                                  {deltaChips.slice(0, 3).map((chip) => (
                                    <span
                                      key={chip.text}
                                      className={`inline-flex items-center rounded-xs px-1 py-0 leading-4 ${
                                        chip.positive
                                          ? 'bg-emerald-950/55 text-emerald-300 border border-emerald-500/25'
                                          : 'bg-red-950/50 text-red-300 border border-red-500/25'
                                      }`}
                                    >
                                      {chip.text}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      });
                      })()}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Raccourcis de configurations cumulées pré-simulées (ex. Transdimensional Beamer ×3 + Undying Legions I) */}
            {combinedPresets.length > 0 && (
              <div className="space-y-1">
                <div className="text-[10px] font-display uppercase tracking-wider text-[#9E937B]">
                  {lang === 'fr' ? 'Configurations cumulées évaluées' : 'Evaluated Combined Loadouts'}
                </div>
                <div className="flex flex-wrap gap-1">
                  {combinedPresets.map(({ wg, idx }) => {
                    const vid = makeVariantId(unit.id, idx);
                    const pSum = summaries[vid];
                    const isSel = !isCustomActive && activeWargearIdx === idx;
                    const isBest = bestForThisUnit === vid && settings.wargearMode !== 'base';
                    return (
                      <button
                        key={vid}
                        type="button"
                        onClick={() => {
                          setCustomSelState(null);
                          setInspectedWg(null);
                          onSelectVariant(vid);
                        }}
                        className={`inline-flex items-center gap-1 rounded-xs border px-1.5 py-0.5 text-[10px] transition-colors cursor-pointer ${
                          isSel
                            ? 'border-[#C5AC6B] bg-[#211D14] text-[#F5E8C8] font-semibold'
                            : 'border-[#2E2D2A] bg-[#131314] text-[#B8B4AA] hover:border-[#6A5E42] hover:text-[#ECE7DC]'
                        }`}
                      >
                        {isBest && <span className="text-[#C5AC6B]">★</span>}
                        <span>{wg.name}</span>
                        {pSum && (
                          <span className="font-mono-num font-bold text-[#C5AC6B]">
                            {pSum.tier}·{Math.round(pSum.winRate * 100)}%
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {isCustomActive && customComposedWg && (
              <div className="rounded-xs border border-[#52472F] bg-[#1A1710] px-2.5 py-1.5 text-[10.5px] text-[#DFC98E] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {lang === 'fr'
                    ? `Configuration personnalisée active : ${customComposedWg.name} (stats & duel épinglé recalculés en direct).`
                    : `Custom loadout active: ${customComposedWg.name} (stats & pinned duel updated live).`}
                </span>
              </div>
            )}

            {/* Active / Inspected Wargear Detail Box */}
            {inspectedIdx !== null && unit.wargear[inspectedIdx] && (() => {
              const wg = unit.wargear[inspectedIdx];
              const info = getWargearInfo(unit, wg);
              const deltaChips = formatWargearDeltas(info.deltas, lang);
              const simulatable = hasSimulatableWargearStats(wg);
              return (
                <div className="rounded-xs border border-[#3B362A] bg-[#141310] p-2.5 space-y-1.5 text-[11px]">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GameSprite spriteId={info.iconSprite} className="w-3.5 h-3.5 shrink-0" />
                      <span className="font-semibold text-[#EFE7D4] truncate">{wg.name}</span>
                      <span className="rounded-xs border border-[#32302B] bg-[#0C0C0D] px-1 py-0 text-[9.5px] leading-4 text-[#A6A298] shrink-0">
                        {lang === 'fr' ? info.categoryLabelFr : info.categoryLabelEn}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono-num text-[10px]">
                      {info.cooldownSec !== null && (
                        <span className="inline-flex items-center gap-0.5 rounded-xs border border-[#2B5361] bg-[#0F1E24] px-1.5 py-0 text-[#8CD5EC]">
                          <Clock className="w-2.5 h-2.5" />
                          {info.cooldownSec}s
                        </span>
                      )}
                      {info.installTimeSec !== null && (
                        <span className="text-[#949088]">
                          {lang === 'fr' ? `Install. ${info.installTimeSec}s` : `Install ${info.installTimeSec}s`}
                        </span>
                      )}
                      {!simulatable && (
                        <span className="text-[#8E8A82] italic">
                          {lang === 'fr' ? 'Hors DPS duel' : 'Not in duel DPS'}
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[#B8B4AA] leading-snug">
                    {lang === 'fr' ? info.descFr : info.descEn}
                  </p>
                  {deltaChips.length > 0 && (
                    <div className="flex flex-wrap gap-1 font-mono-num text-[10px]">
                      {deltaChips.map((chip) => (
                        <span
                          key={chip.text}
                          className={`rounded-xs px-1.5 py-0.5 ${
                            chip.positive
                              ? 'bg-emerald-950/55 text-emerald-300 border border-emerald-500/25'
                              : 'bg-red-950/50 text-red-300 border border-red-500/25'
                          }`}
                        >
                          {chip.text}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </section>
        )}

        {/* Faction Research Techs affecting this unit (always visible with Active/Inactive state) */}
        {applicableTechs.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
                {lang === 'fr'
                  ? `Technologies de faction (${applicableTechs.length})`
                  : `Faction Research (${applicableTechs.length})`}
              </h3>
              <span
                className={`rounded-xs border px-1.5 py-0.5 text-[10px] font-semibold ${
                  activeTechIdSet.size > 0
                    ? 'border-[#39D98A]/40 bg-[#10241A] text-[#7BE8B2]'
                    : 'border-[#34322F] bg-[#161617] text-[#8E8A82]'
                }`}
              >
                {activeTechIdSet.size > 0
                  ? lang === 'fr'
                    ? `${activeTechIdSet.size}/${applicableTechs.length} actives`
                    : `${activeTechIdSet.size}/${applicableTechs.length} active`
                  : lang === 'fr'
                    ? 'Inactives (Aucune)'
                    : 'Inactive (None)'}
              </span>
            </div>
            <div className="divide-y divide-[#232220] rounded-xs border border-[#2B2A28] bg-[#141415] px-3">
              {applicableTechs.map((tech) => {
                const isActive = activeTechIdSet.has(tech.id);
                return (
                  <div key={tech.id} className={`py-2.5 flex items-start gap-2.5 ${isActive ? '' : 'opacity-65'}`}>
                    <TechIcon
                      tech={tech}
                      lang={lang}
                      className={`w-9 h-9 rounded-xs border mt-0.5 ${
                        isActive ? 'border-[#39D98A]/50' : 'border-[#32302D] grayscale'
                      }`}
                    />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#ECE7DC] min-w-0">
                          <span
                            aria-hidden="true"
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                              isActive ? 'bg-[#39D98A]' : 'bg-[#5A5750]'
                            }`}
                          />
                          <span className="truncate">{lang === 'fr' ? tech.nameFr : tech.nameEn}</span>
                        </span>
                        <span className="font-mono-num text-[11px] text-[#9E9A92] shrink-0">
                          {tech.building} · {tech.researchTimeSec}s
                        </span>
                      </div>
                      <p className={`text-[11px] leading-snug ${isActive ? 'text-emerald-300/90' : 'text-[#9A968E]'}`}>
                        {lang === 'fr' ? tech.descFr : tech.descEn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Weapons */}
        <section className="space-y-2">
          <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
            {c.weaponsTitle}
          </h3>
          <div className="space-y-2">
            {unit.weapons
              .filter((w) => !w.isAbility)
              .map((w, idx) => (
                <div key={`${w.name}-${idx}`} className="rounded-xs border border-[#2B2A28] bg-[#141415] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#ECE7DC] min-w-0">
                      <GameSprite
                        spriteId={w.kind === 'melee' ? 'u50' : 'u51'}
                        className="w-3.5 h-3.5 shrink-0"
                      />
                      <span className="truncate">
                        {w.name}
                        {w.count > 1 ? ` ×${w.count}` : ''}
                      </span>
                    </span>
                    <span className="font-mono-num font-bold text-[#C5AC6B] shrink-0 tabular-nums">
                      {w.dps > 0 ? `${w.dps} DPS` : 'Spécial'}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-[#9E9A92]">
                    <span className="font-mono-num">PA {w.pen}</span>
                    <span className="text-[#4A4844]">·</span>
                    <span className="font-mono-num">{lang === 'fr' ? 'Portée' : 'Range'} {w.range}</span>
                    {w.perModelHit && (
                      <>
                        <span className="text-[#4A4844]">·</span>
                        <span className="text-sky-300">Zone (r={w.splashRadius})</span>
                      </>
                    )}
                    {w.movingMult < 1 && (
                      <>
                        <span className="text-[#4A4844]">·</span>
                        <span>{w.movingMult === 0 ? 'Statique' : `Mouv. ×${w.movingMult}`}</span>
                      </>
                    )}
                  </div>
                  {Object.keys(w.mults).length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-0.5 text-[11px] text-[#9E9A92] font-mono-num">
                      {Object.entries(w.mults)
                        .filter(([, m]) => m !== 1)
                        .map(([k, m]) => (
                          <span key={k} className={m && m > 1 ? 'text-emerald-400' : 'text-red-400'}>
                            {k}: ×{m}
                          </span>
                        ))}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </section>

        {/* Full Combat Specs */}
        <section className="space-y-2 pb-4">
          <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#C5AC6B]">
            {c.statsTitle}
          </h3>
          <div className="divide-y divide-[#232220] rounded-xs border border-[#2B2A28] bg-[#141415] px-3">
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[#9E9A92]">EHP ({lang === 'fr' ? 'Encaissement effectif' : 'Effective HP'})</span>
              <span className="font-mono-num text-[#ECE7DC] text-right tabular-nums shrink-0">
                {ehp.toLocaleString()}
                {pinnedUnit && (
                  <DeltaTag val={ehp} refVal={computeEffectiveHp(pinnedUnit, settings, pinnedWargearIdx)} />
                )}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[#9E9A92]">{lang === 'fr' ? 'DPS Tir / Mêlée' : 'Ranged / Melee DPS'}</span>
              <span className="font-mono-num text-[#ECE7DC] text-right tabular-nums shrink-0">
                {Math.round(eff.rangedDps)} / {Math.round(eff.meleeDps)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[#9E9A92]">{lang === 'fr' ? 'Portée / Vitesse' : 'Range / Speed'}</span>
              <span className="font-mono-num text-[#ECE7DC] text-right tabular-nums shrink-0">
                {eff.range} / {unit.speed}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="text-[#9E9A92]">{lang === 'fr' ? 'Taille / Spécialiste mêlée' : 'Size / Melee Spec.'}</span>
              <span className="font-mono-num text-[#ECE7DC] text-right shrink-0">
                {unit.size} · {unit.meleeSpecialist ? 'Oui (×0.7 mêlée subie)' : 'Non'}
              </span>
            </div>
            {unit.aoc > 0 && (
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[#9E9A92]">Armour of Contempt</span>
                <span className="font-mono-num text-[#C5AC6B] text-right shrink-0">+{unit.aoc} PV bouclier</span>
              </div>
            )}
            {unit.invSave > 0 && (
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[#9E9A92]">{lang === 'fr' ? 'Sauvegarde invulnérable' : 'Invulnerable save'}</span>
                <span className="font-mono-num text-sky-300 text-right shrink-0">{Math.round(unit.invSave * 100)}%</span>
              </div>
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}

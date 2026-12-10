import { type Dispatch, type SetStateAction, useMemo, useState } from 'react';
import { ArrowLeftRight, Minus, Plus, Swords, Trash2 } from 'lucide-react';
import { FACTIONS, FACTION_ORDER, TIER_STYLE } from '../data/dow4Metadata';
import {
  DEFAULT_ARMY_CONSTRAINTS,
  indexUnitsById,
  normalizeArmySlots,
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
  ArmyComposition,
  ArmySlot,
  Dow4Unit,
  FactionId,
  Lang,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';
import { GameSprite, UnitPortrait } from './RoleIcon';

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
  popCap: number
): ArmyComposition {
  const pool = units.filter((u) => u.faction === faction && !isCommander(u));
  const cmd = units.find((u) => u.faction === faction && isCommander(u));
  const slots: ArmySlot[] = [];
  let pop = 0;

  if (cmd && pop + cmd.pop <= popCap) {
    const { wargearIdx } = parseVariantId(bestVariantByUnit[cmd.id] || cmd.id);
    slots.push({ unitId: cmd.id, count: 1, wargearIdx });
    pop += cmd.pop;
  }

  // Remplit rapidement avec 3-4 unités emblématiques variées de la faction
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

  return { id: `default_${faction}`, faction, slots: normalizeArmySlots(slots) };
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

  const [compA, setCompA] = useState<ArmyComposition>(
    () => initialCompA || buildDefaultComp('space-marines', units, bestVariantByUnit, settings.popCap)
  );
  const [compB, setCompB] = useState<ArmyComposition>(
    () => initialCompB || buildDefaultComp('orks', units, bestVariantByUnit, settings.popCap)
  );
  const [startDist, setStartDist] = useState<number>(settings.startDistance);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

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

  const battle = useMemo(() => {
    if (compA.slots.length === 0 || compB.slots.length === 0) return null;
    return simulateArmyBattle(compA, compB, unitById, settings, {
      recordTrace: true,
      startDistance: startDist,
    });
  }, [compA, compB, unitById, settings, startDist]);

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

  const changeFaction = (
    setter: Dispatch<SetStateAction<ArmyComposition>>,
    faction: FactionId
  ) => {
    setter({ id: `custom_${faction}`, faction, slots: [] });
  };

  const swapSides = () => {
    setCompA(compB);
    setCompB(compA);
  };

  // Coordonnées de la frise SVG (coût survivant seconde par seconde)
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

  const activeTracePoint =
    chart && hoverIdx !== null && chart.tr[hoverIdx]
      ? chart.tr[hoverIdx]
      : chart
        ? chart.tr[chart.tr.length - 1]
        : null;

  const renderArmyBuilder = (
    label: string,
    accentClass: string,
    borderAccent: string,
    comp: ArmyComposition,
    val: ReturnType<typeof validateArmy>,
    setter: React.Dispatch<React.SetStateAction<ArmyComposition>>
  ) => {
    const factionUnits = units.filter((u) => u.faction === comp.faction);
    const countByUnit = new Map<string, number>();
    for (const s of comp.slots) {
      countByUnit.set(s.unitId, (countByUnit.get(s.unitId) || 0) + s.count);
    }

    return (
      <div className="dow-panel rounded-md p-4 space-y-3">
        {/* En-tête du camp */}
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
          <span className={`inline-flex items-center gap-1 ${val.totalPop > constraints.popCap ? 'text-red-400 font-bold' : 'text-stone-200'}`}>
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

        {/* Liste des emplacements de l'armée */}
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
              const unitCost = computeEffectiveCost(u, settings, wgIdx);

              return (
                <div
                  key={`${slot.unitId}:${wgIdx}`}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-sm border ${borderAccent} bg-[#141822] px-2.5 py-1.5 text-xs`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <UnitPortrait unit={u} className="w-6 h-8 rounded-xs border border-[#2F3643]" />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-stone-100 truncate">
                        {u.name}{' '}
                        <span className="font-mono-num text-[10px] text-stone-400">
                          ({u.pop === 0 ? 'Cmd' : `${u.pop * slot.count} pop`} · {unitCost * slot.count})
                        </span>
                      </div>
                      {simWgIndices.length > 0 && (
                        <select
                          value={wgIdx}
                          onChange={(e) => changeSlotWargear(setter, idx, Number(e.target.value))}
                          className="mt-0.5 max-w-full rounded-xs border border-[#2C3240] bg-[#090B0F] px-1.5 py-0.5 text-[10px] text-[#F0CA73]"
                        >
                          <option value={-1}>{lang === 'fr' ? 'Équipement de base' : 'Default loadout'}</option>
                          {simWgIndices.map((wi) => (
                            <option key={u.wargear[wi].name} value={wi}>
                              {u.wargear[wi].name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => adjustSlot(setter, u.id, -1, wgIdx)}
                      className="rounded-xs border border-[#2E3440] bg-[#0B0E14] p-1 text-stone-300 hover:text-white cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center font-mono-num font-bold text-[#F0CA73]">
                      ×{slot.count}
                    </span>
                    <button
                      type="button"
                      onClick={() => adjustSlot(setter, u.id, 1, wgIdx)}
                      disabled={isUniqueLimitedUnit(u)}
                      className="rounded-xs border border-[#2E3440] bg-[#0B0E14] p-1 text-stone-300 hover:text-white disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Grille d'icônes des unités de la faction (façon battle.js TWW3 avec pastilles de tier S->F) */}
        <div className="border-t border-[#252A36] pt-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[10px] text-stone-400">
            <span>{lang === 'fr' ? 'Grille d’unités (clic = +1 · clic droit / Maj+clic = −1)' : 'Unit grid (click = +1 · right-click / Shift+click = −1)'}</span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5 max-h-[260px] overflow-y-auto pr-1">
            {factionUnits.map((u) => {
              const bestVid = settings.wargearMode === 'base' ? u.id : bestVariantByUnit[u.id] || u.id;
              const sum = summaries[bestVid] || summaries[u.id];
              const ts = TIER_STYLE[sum?.tier || 'C'];
              const cnt = countByUnit.get(u.id) || 0;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={(e) => adjustSlot(setter, u.id, e.shiftKey ? -1 : 1)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    adjustSlot(setter, u.id, -1);
                  }}
                  title={`${u.name} · ${u.pop === 0 ? 'Cmd' : `${u.pop} pop`} · Tier ${sum?.tier || '?'}`}
                  className={`relative rounded-xs border p-1 text-left transition-all cursor-pointer ${
                    cnt > 0
                      ? 'border-[#C99B3B] bg-[#1C1A12]'
                      : 'border-[#272D38] bg-[#0C0F16] hover:border-[#6B562E]'
                  }`}
                >
                  <div className="relative">
                    <UnitPortrait unit={u} className="w-full h-12 rounded-xs" />
                    {/* Pastille de tier S->F en haut à droite */}
                    <span
                      className={`absolute top-0.5 right-0.5 rounded-xs border border-black/60 bg-[#090B0E]/90 px-1 font-display text-[10px] font-extrabold leading-tight ${ts.text}`}
                    >
                      {sum?.tier}
                    </span>
                    {cnt > 0 && (
                      <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-[#090B0E]/95 border border-[#C99B3B]/70 px-1 font-mono-num text-[10px] font-bold text-[#F0CA73]">
                        ×{cnt}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[9px] font-medium text-stone-200 truncate">{u.name}</div>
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
    <div className="space-y-5">
      {/* Constructeurs des 2 armées */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-start">
        {renderArmyBuilder(
          lang === 'fr' ? 'Armée A' : 'Army A',
          'text-sky-400',
          'border-sky-500/35',
          compA,
          valA,
          setCompA
        )}

        <div className="flex flex-col items-center justify-center gap-3 py-2">
          <button
            type="button"
            onClick={swapSides}
            title={lang === 'fr' ? 'Inverser les armées' : 'Swap armies'}
            className="dow-chamfer-sm p-2.5 border border-[#4D3F27] bg-[#151821] text-stone-300 hover:border-[#C99B3B] hover:text-[#F0CA73] transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
          <div className="text-center text-[11px] text-stone-400">
            <div>{lang === 'fr' ? 'Dist.' : 'Dist.'}</div>
            <input
              type="range"
              min={20}
              max={120}
              step={5}
              value={startDist}
              onChange={(e) => setStartDist(Number(e.target.value))}
              className="w-20 accent-[#D4A853]"
            />
            <div className="font-mono-num text-[#F0CA73]">{startDist}</div>
          </div>
        </div>

        {renderArmyBuilder(
          lang === 'fr' ? 'Armée B' : 'Army B',
          'text-red-400',
          'border-red-500/35',
          compB,
          valB,
          setCompB
        )}
      </div>

      {/* Résultat, Frise interactive & Décomposition par unité */}
      {battle && (
        <div className="dow-panel rounded-md p-5 space-y-5">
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

          {/* Frise interactive seconde par seconde (façon battle.js TWW3) */}
          {chart && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-400">
                <span>
                  {lang === 'fr'
                    ? 'Frise de la bataille (% valeur survivante seconde par seconde)'
                    : 'Battle timeline (% surviving army value over time)'}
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
                className="w-full h-44 rounded-sm border border-[#232833] bg-[#090B0F] cursor-crosshair"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  const idx = Math.round(relX * (chart.tr.length - 1));
                  setHoverIdx(idx);
                }}
                onMouseLeave={() => setHoverIdx(null)}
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
                {hoverIdx !== null && chart.tr[hoverIdx] && (
                  <line
                    x1={chart.padX + (chart.tr[hoverIdx].t / chart.maxT) * (chart.W - 2 * chart.padX)}
                    y1={chart.padY}
                    x2={chart.padX + (chart.tr[hoverIdx].t / chart.maxT) * (chart.W - 2 * chart.padX)}
                    y2={chart.H - chart.padY}
                    stroke="#F0CA73"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
              </svg>
            </div>
          )}

          {/* Décomposition par unité */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {[
              { title: lang === 'fr' ? 'Rapport Armée A' : 'Army A Report', color: 'text-sky-400', bar: 'bg-sky-400', slots: battle.slotsA },
              { title: lang === 'fr' ? 'Rapport Armée B' : 'Army B Report', color: 'text-red-400', bar: 'bg-red-400', slots: battle.slotsB },
            ].map((side) => (
              <div key={side.title} className="space-y-2">
                <h3 className={`font-display text-sm font-bold uppercase tracking-wider ${side.color}`}>
                  {side.title}
                </h3>
                <div className="divide-y divide-[#232833] rounded-sm border border-[#272D38] bg-[#141822] px-3">
                  {side.slots.map((rep) => {
                    const u = unitById[rep.unitId];
                    if (!u) return null;
                    const wg = rep.wargearIdx >= 0 ? u.wargear[rep.wargearIdx] : null;
                    return (
                      <div key={makeVariantId(rep.unitId, rep.wargearIdx)} className="py-2 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 min-w-0">
                            <UnitPortrait unit={u} className="w-5 h-7 rounded-xs border border-[#2F3643]" />
                            <span className="font-medium text-stone-100 truncate">
                              ×{rep.initialCount} {u.name}
                              {wg ? <span className="text-[#F0CA73] ml-1 text-[10px]">({wg.name})</span> : null}
                            </span>
                          </span>
                          <span className="font-mono-num text-[11px] shrink-0 text-stone-300">
                            {rep.survivingHpPct > 0 ? `${rep.survivingHpPct}% PV` : `☠ ${rep.eliminatedAt}s`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-sm bg-[#222732] overflow-hidden">
                            <div className={`h-full ${side.bar}`} style={{ width: `${rep.survivingHpPct}%` }} />
                          </div>
                          <span className="font-mono-num text-[10px] text-stone-400 w-24 text-right">
                            {rep.damageDealt.toLocaleString()} {lang === 'fr' ? 'dég.' : 'dmg'}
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

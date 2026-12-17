import { useMemo, useState } from 'react';
import { ArrowLeftRight, Clock, Shield, Swords } from 'lucide-react';
import { getVeterancySprite } from '../data/dow4Assets';
import { FACTIONS, FACTION_ORDER, getUnitName, labelArmour } from '../data/dow4Metadata';
import { formatWargearDeltas, getWargearColumns, getWargearInfo } from '../data/dow4WargearMeta';
import { computeEffectiveCost, getEffectiveUnitProfile, hasSimulatableWargearStats, planDuel, simulateDuel } from '../sim/dow4Sim';
import type { Dow4Unit, Lang, SimSettings } from '../types/dow4';
import { GameSprite, ResourceIcon, RoleIcon, UnitPortrait } from './RoleIcon';

interface DuelLabViewProps {
  lang: Lang;
  units: Dow4Unit[];
  settings: SimSettings;
  initialUnitAId?: string | null;
  initialWargearA?: number;
  initialUnitBId?: string | null;
  initialWargearB?: number;
}

type LabScaleMode = 'auto' | '1v1';
type StratChoice = 'auto' | 'hold' | 'charge' | 'kite';

export function DuelLabView({
  lang,
  units,
  settings,
  initialUnitAId,
  initialWargearA,
  initialUnitBId,
  initialWargearB,
}: DuelLabViewProps) {
  const defaultA = initialUnitAId || units.find((u) => u.name === 'Terminator Squad')?.id || units[0]?.id;
  const defaultB = initialUnitBId || units.find((u) => u.name === 'Meganobz')?.id || units[1]?.id;

  const [unitAId, setUnitAId] = useState<string>(defaultA);
  const [unitBId, setUnitBId] = useState<string>(defaultB);
  const [wargearA, setWargearA] = useState<number>(initialWargearA ?? -1);
  const [wargearB, setWargearB] = useState<number>(initialWargearB ?? -1);
  const [vetA, setVetA] = useState<number>(settings.veterancyLevel);
  const [vetB, setVetB] = useState<number>(settings.veterancyLevel);
  const [scaleMode, setScaleMode] = useState<LabScaleMode>('auto');
  const [stratA, setStratA] = useState<StratChoice>('auto');
  const [stratB, setStratB] = useState<StratChoice>('auto');
  const [coverA, setCoverA] = useState<boolean>(false);
  const [coverB, setCoverB] = useState<boolean>(false);
  const [startDist, setStartDist] = useState<number>(settings.startDistance);

  const unitA = units.find((u) => u.id === unitAId) || units[0];
  const unitB = units.find((u) => u.id === unitBId) || units[1];

  const simResult = useMemo(() => {
    if (!unitA || !unitB) return null;
    const costA = computeEffectiveCost(unitA, settings, wargearA);
    const costB = computeEffectiveCost(unitB, settings, wargearB);

    const effectiveSettings: SimSettings = {
      ...settings,
      startDistance: startDist,
    };

    const plan =
      scaleMode === '1v1'
        ? {
            countA: 1,
            countB: 1,
            hpFactorA: 1,
            hpFactorB: 1,
            budget: 0,
            method: '1v1' as const,
            costA,
            costB,
            initialCostA: costA,
            initialCostB: costB,
            costGapPct: 0,
            usedPopFallback: false,
          }
        : planDuel(unitA, unitB, effectiveSettings, costA, costB);

    const res = simulateDuel(unitA, unitB, plan, effectiveSettings, {
      recordTrace: true,
      strategyA: stratA,
      strategyB: stratB,
      wargearA,
      wargearB,
      vetLevelA: vetA,
      vetLevelB: vetB,
      coverA: coverA && unitA.canCover,
      coverB: coverB && unitB.canCover,
    });

    return { res, costA, costB, plan };
  }, [unitA, unitB, wargearA, wargearB, vetA, vetB, scaleMode, stratA, stratB, coverA, coverB, startDist, settings]);

  const swapUnits = () => {
    setUnitAId(unitBId);
    setUnitBId(unitAId);
    setWargearA(wargearB);
    setWargearB(wargearA);
    setVetA(vetB);
    setVetB(vetA);
    setCoverA(coverB);
    setCoverB(coverA);
  };

  // SVG HP Curve coordinates
  const chartPaths = useMemo(() => {
    if (!simResult || simResult.res.trace.length < 2) return null;
    const tr = simResult.res.trace;
    const maxT = Math.max(1, tr[tr.length - 1].t);
    const maxHpA = Math.max(1, tr[0].hpA);
    const maxHpB = Math.max(1, tr[0].hpB);
    const W = 680;
    const H = 170;
    const padX = 12;
    const padY = 14;

    const pt = (t: number, pct: number) => {
      const x = padX + (t / maxT) * (W - 2 * padX);
      const y = H - padY - pct * (H - 2 * padY);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    };

    const pathA = tr.map((p, i) => `${i === 0 ? 'M' : 'L'}${pt(p.t, p.hpA / maxHpA)}`).join(' ');
    const pathB = tr.map((p, i) => `${i === 0 ? 'M' : 'L'}${pt(p.t, p.hpB / maxHpB)}`).join(' ');

    return { pathA, pathB, W, H, maxT };
  }, [simResult]);

  if (!unitA || !unitB || !simResult) return null;

  const { res, costA, costB } = simResult;
  const fmA = FACTIONS[unitA.faction];
  const fmB = FACTIONS[unitB.faction];
  const effA = getEffectiveUnitProfile(unitA, settings, wargearA, vetA);
  const effB = getEffectiveUnitProfile(unitB, settings, wargearB, vetB);

  return (
    <div className="space-y-5">
      {/* Matchup Configurator */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-4 items-stretch">
        {/* Side A */}
        <div
          className="dow-panel relative overflow-hidden rounded-md p-4 space-y-3"
          style={{ borderTopColor: `${fmA.accent}99`, borderTopWidth: '2px' }}
        >
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <UnitPortrait unit={unitA} className="dow-chamfer-sm w-12 h-16 border border-sky-500/40" />
              <img
                src={fmA.crestPath}
                alt={fmA.shortName}
                referrerPolicy="no-referrer"
                className="absolute -bottom-1 -right-1 w-4 h-4 object-contain p-0.5 bg-[#090B0E] border border-[#3B311E]"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-sky-400">
                  <RoleIcon unit={unitA} className="w-4 h-4" />
                  {lang === 'fr' ? 'Camp A' : 'Side A'}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num text-xs text-stone-400">
                  <ResourceIcon kind="req" className="w-3.5 h-3.5" />
                  {costA} · {labelArmour(unitA.armourType, lang, true)} · Arm. {effA.armour}
                </span>
              </div>

              <select
                value={unitAId}
                onChange={(e) => {
                  setUnitAId(e.target.value);
                  setWargearA(-1);
                }}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-3 py-1.5 text-sm text-stone-100 focus:border-[#C99B3B]/70 focus:outline-none"
              >
                {FACTION_ORDER.map((fid) => (
                  <optgroup key={fid} label={lang === 'fr' ? FACTIONS[fid].nameFr : FACTIONS[fid].nameEn}>
                    {units
                      .filter((u) => u.faction === fid)
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {getUnitName(u, lang)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-stone-400 mb-1">
                {lang === 'fr' ? 'Équipement (Wargear)' : 'Wargear'}
              </label>
              <select
                value={wargearA}
                onChange={(e) => setWargearA(Number(e.target.value))}
                disabled={unitA.wargear.length === 0}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-2.5 py-1.5 text-stone-200 disabled:opacity-50"
              >
                <option value={-1}>{lang === 'fr' ? 'Équipement de base' : 'Default loadout'}</option>
                {getWargearColumns(unitA).map((col, colIdx) => (
                  <optgroup
                    key={col.id}
                    label={`C${colIdx + 1} · ${lang === 'fr' ? col.titleFr : col.titleEn}${
                      col.rule === 'exclusive'
                        ? lang === 'fr'
                          ? ' (Exclusif)'
                          : ' (Exclusive)'
                        : col.rule === 'chain'
                          ? ' (I → II)'
                          : ''
                    }`}
                  >
                    {col.items.map(({ wg, idx }) => (
                      <option key={wg.name} value={idx}>
                        {wg.name} (+{wg.req + wg.pow * settings.powerWeight + wg.dom * settings.dominionWeight})
                        {hasSimulatableWargearStats(wg) ? '' : lang === 'fr' ? ' · Capacité' : ' · Ability'}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-stone-400 mb-1">
                {lang === 'fr' ? 'Comportement' : 'Strategy'}
              </label>
              <select
                value={stratA}
                onChange={(e) => setStratA(e.target.value as StratChoice)}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-2.5 py-1.5 text-stone-200"
              >
                <option value="auto">Auto</option>
                <option value="charge">{lang === 'fr' ? 'Charge en mêlée' : 'Charge melee'}</option>
                <option value="hold">{lang === 'fr' ? 'Tient sa position' : 'Hold position'}</option>
                <option value="kite">{lang === 'fr' ? 'Garde ses distances' : 'Kite at range'}</option>
              </select>
            </div>
          </div>

          {wargearA >= 0 && unitA.wargear[wargearA] && (() => {
            const info = getWargearInfo(unitA, unitA.wargear[wargearA]);
            const chips = formatWargearDeltas(info.deltas, lang);
            return (
              <div className="rounded-sm border border-[#2D3340] bg-[#0B0E14] p-2.5 flex items-start gap-2.5 text-[11px]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-[#3B311E] bg-[#141822]">
                  <GameSprite spriteId={info.iconSprite} className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#F0CA73]">{unitA.wargear[wargearA].name}</span>
                    <span className="rounded-xs border border-[#2D3340] bg-[#141822] px-1 py-0.5 text-[10px] text-stone-400">
                      {lang === 'fr' ? info.categoryLabelFr : info.categoryLabelEn}
                    </span>
                    {info.cooldownSec !== null && (
                      <span className="inline-flex items-center gap-0.5 rounded-xs border border-sky-500/35 bg-sky-950/50 px-1 py-0.5 font-mono-num text-[10px] font-semibold text-sky-300">
                        <Clock className="w-2.5 h-2.5" />
                        {info.cooldownSec}s
                      </span>
                    )}
                  </div>
                  <p className="text-stone-400 leading-snug">{lang === 'fr' ? info.descFr : info.descEn}</p>
                  {chips.length > 0 && (
                    <div className="flex flex-wrap gap-1 font-mono-num text-[10px]">
                      {chips.map((ch) => (
                        <span
                          key={ch.text}
                          className={`rounded-xs px-1 py-0.5 ${
                            ch.positive
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/25'
                              : 'bg-red-950/50 text-red-300 border border-red-500/25'
                          }`}
                        >
                          {ch.text}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className={`flex items-center gap-2 ${unitA.canCover ? 'text-stone-300 cursor-pointer' : 'text-stone-600'}`}>
              <input
                type="checkbox"
                checked={coverA && unitA.canCover}
                disabled={!unitA.canCover}
                onChange={(e) => setCoverA(e.target.checked)}
                className="accent-sky-400"
              />
              <Shield className="w-3.5 h-3.5" />
              <span>
                {unitA.canCover
                  ? lang === 'fr'
                    ? 'En couvert (si immobile)'
                    : 'In cover (stationary)'
                  : lang === 'fr'
                    ? 'Sans couvert'
                    : 'No cover'}
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              {getVeterancySprite(vetA) && (
                <GameSprite spriteId={getVeterancySprite(vetA)!} className="w-3.5 h-3.5" />
              )}
              <span className="text-stone-400 font-mono-num">XP {vetA}</span>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={vetA}
                onChange={(e) => setVetA(Number(e.target.value))}
                aria-label="Vétérance camp A"
                className="w-20 accent-sky-400"
              />
            </div>
          </div>
        </div>

        {/* Swap Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={swapUnits}
            title={lang === 'fr' ? 'Inverser les camps' : 'Swap sides'}
            className="dow-chamfer-sm p-2.5 border border-[#4D3F27] bg-[#151821] text-stone-300 hover:border-[#C99B3B] hover:text-[#F0CA73] transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
          </button>
        </div>

        {/* Side B */}
        <div
          className="dow-panel relative overflow-hidden rounded-md p-4 space-y-3"
          style={{ borderTopColor: `${fmB.accent}99`, borderTopWidth: '2px' }}
        >
          <div className="flex items-start gap-3">
            <div className="relative shrink-0">
              <UnitPortrait unit={unitB} className="dow-chamfer-sm w-12 h-16 border border-red-500/40" />
              <img
                src={fmB.crestPath}
                alt={fmB.shortName}
                referrerPolicy="no-referrer"
                className="absolute -bottom-1 -right-1 w-4 h-4 object-contain p-0.5 bg-[#090B0E] border border-[#3B311E]"
              />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 font-display text-base font-bold uppercase tracking-wider text-red-400">
                  <RoleIcon unit={unitB} className="w-4 h-4" />
                  {lang === 'fr' ? 'Camp B' : 'Side B'}
                </span>
                <span className="inline-flex items-center gap-1 font-mono-num text-xs text-stone-400">
                  <ResourceIcon kind="req" className="w-3.5 h-3.5" />
                  {costB} · {labelArmour(unitB.armourType, lang, true)} · Arm. {effB.armour}
                </span>
              </div>

              <select
                value={unitBId}
                onChange={(e) => {
                  setUnitBId(e.target.value);
                  setWargearB(-1);
                }}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-3 py-1.5 text-sm text-stone-100 focus:border-[#C99B3B]/70 focus:outline-none"
              >
                {FACTION_ORDER.map((fid) => (
                  <optgroup key={fid} label={lang === 'fr' ? FACTIONS[fid].nameFr : FACTIONS[fid].nameEn}>
                    {units
                      .filter((u) => u.faction === fid)
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {getUnitName(u, lang)}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block text-stone-400 mb-1">
                {lang === 'fr' ? 'Équipement (Wargear)' : 'Wargear'}
              </label>
              <select
                value={wargearB}
                onChange={(e) => setWargearB(Number(e.target.value))}
                disabled={unitB.wargear.length === 0}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-2.5 py-1.5 text-stone-200 disabled:opacity-50"
              >
                <option value={-1}>{lang === 'fr' ? 'Équipement de base' : 'Default loadout'}</option>
                {getWargearColumns(unitB).map((col, colIdx) => (
                  <optgroup
                    key={col.id}
                    label={`C${colIdx + 1} · ${lang === 'fr' ? col.titleFr : col.titleEn}${
                      col.rule === 'exclusive'
                        ? lang === 'fr'
                          ? ' (Exclusif)'
                          : ' (Exclusive)'
                        : col.rule === 'chain'
                          ? ' (I → II)'
                          : ''
                    }`}
                  >
                    {col.items.map(({ wg, idx }) => (
                      <option key={wg.name} value={idx}>
                        {wg.name} (+{wg.req + wg.pow * settings.powerWeight + wg.dom * settings.dominionWeight})
                        {hasSimulatableWargearStats(wg) ? '' : lang === 'fr' ? ' · Capacité' : ' · Ability'}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-stone-400 mb-1">
                {lang === 'fr' ? 'Comportement' : 'Strategy'}
              </label>
              <select
                value={stratB}
                onChange={(e) => setStratB(e.target.value as StratChoice)}
                className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] px-2.5 py-1.5 text-stone-200"
              >
                <option value="auto">Auto</option>
                <option value="charge">{lang === 'fr' ? 'Charge en mêlée' : 'Charge melee'}</option>
                <option value="hold">{lang === 'fr' ? 'Tient sa position' : 'Hold position'}</option>
                <option value="kite">{lang === 'fr' ? 'Garde ses distances' : 'Kite at range'}</option>
              </select>
            </div>
          </div>

          {wargearB >= 0 && unitB.wargear[wargearB] && (() => {
            const info = getWargearInfo(unitB, unitB.wargear[wargearB]);
            const chips = formatWargearDeltas(info.deltas, lang);
            return (
              <div className="rounded-sm border border-[#2D3340] bg-[#0B0E14] p-2.5 flex items-start gap-2.5 text-[11px]">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xs border border-[#3B311E] bg-[#141822]">
                  <GameSprite spriteId={info.iconSprite} className="w-4 h-4" />
                </span>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-[#F0CA73]">{unitB.wargear[wargearB].name}</span>
                    <span className="rounded-xs border border-[#2D3340] bg-[#141822] px-1 py-0.5 text-[10px] text-stone-400">
                      {lang === 'fr' ? info.categoryLabelFr : info.categoryLabelEn}
                    </span>
                    {info.cooldownSec !== null && (
                      <span className="inline-flex items-center gap-0.5 rounded-xs border border-sky-500/35 bg-sky-950/50 px-1 py-0.5 font-mono-num text-[10px] font-semibold text-sky-300">
                        <Clock className="w-2.5 h-2.5" />
                        {info.cooldownSec}s
                      </span>
                    )}
                  </div>
                  <p className="text-stone-400 leading-snug">{lang === 'fr' ? info.descFr : info.descEn}</p>
                  {chips.length > 0 && (
                    <div className="flex flex-wrap gap-1 font-mono-num text-[10px]">
                      {chips.map((ch) => (
                        <span
                          key={ch.text}
                          className={`rounded-xs px-1 py-0.5 ${
                            ch.positive
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/25'
                              : 'bg-red-950/50 text-red-300 border border-red-500/25'
                          }`}
                        >
                          {ch.text}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className={`flex items-center gap-2 ${unitB.canCover ? 'text-stone-300 cursor-pointer' : 'text-stone-600'}`}>
              <input
                type="checkbox"
                checked={coverB && unitB.canCover}
                disabled={!unitB.canCover}
                onChange={(e) => setCoverB(e.target.checked)}
                className="accent-red-400"
              />
              <Shield className="w-3.5 h-3.5" />
              <span>
                {unitB.canCover
                  ? lang === 'fr'
                    ? 'En couvert (si immobile)'
                    : 'In cover (stationary)'
                  : lang === 'fr'
                    ? 'Sans couvert'
                    : 'No cover'}
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              {getVeterancySprite(vetB) && (
                <GameSprite spriteId={getVeterancySprite(vetB)!} className="w-3.5 h-3.5" />
              )}
              <span className="text-stone-400 font-mono-num">XP {vetB}</span>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={vetB}
                onChange={(e) => setVetB(Number(e.target.value))}
                aria-label="Vétérance camp B"
                className="w-20 accent-red-400"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Parameters Bar */}
      <div className="dow-panel flex flex-wrap items-center justify-between gap-4 rounded-md px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-stone-400">{lang === 'fr' ? 'Échelle du duel :' : 'Duel scale:'}</span>
          <div className="dow-subpanel flex gap-1 p-1 rounded-sm">
            {([
              ['auto', lang === 'fr' ? 'Heuristique (auto)' : 'Heuristic (auto)'],
              ['1v1', '1 vs 1'],
            ] as const).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScaleMode(k)}
                className={`px-2.5 py-1 rounded-sm font-medium transition-colors cursor-pointer ${
                  scaleMode === k
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-stone-400">
            {lang === 'fr' ? 'Distance initiale :' : 'Start distance:'}{' '}
            <strong className="font-mono-num text-[#F0CA73]">{startDist}</strong>
          </span>
          <input
            type="range"
            min={10}
            max={120}
            step={5}
            value={startDist}
            onChange={(e) => setStartDist(Number(e.target.value))}
            className="w-32 accent-[#D4A853]"
          />
        </div>
      </div>

      {/* Verdict & Telemetry */}
      <div className="dow-panel rounded-md p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#252A36] pb-4">
          <div className="flex items-center gap-3">
            <Swords className="w-6 h-6 text-[#E6C070] shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-extrabold uppercase tracking-wide">
                {res.winner === 'A' ? (
                  <span className="text-sky-400">{getUnitName(unitA, lang)} {lang === 'fr' ? 'l’emporte' : 'wins'}</span>
                ) : res.winner === 'B' ? (
                  <span className="text-red-400">{getUnitName(unitB, lang)} {lang === 'fr' ? 'l’emporte' : 'wins'}</span>
                ) : (
                  <span className="text-stone-200">{lang === 'fr' ? 'Égalité parfaite' : 'Exact Draw'}</span>
                )}
              </h2>
              <p className="text-xs text-stone-400 font-mono-num flex flex-wrap items-center gap-2">
                <span>
                  {res.countA}× {getUnitName(unitA, lang)} ({res.strategyA}) vs {res.countB}× {getUnitName(unitB, lang)} ({res.strategyB}) · {res.duration} s
                </span>
                {(() => {
                  const badge =
                    res.method === 'cost-lcm'
                      ? {
                          label: lang === 'fr' ? 'Coût PPCM' : 'Cost LCM',
                          title:
                            lang === 'fr'
                              ? `PPCM exact des coûts engagés (${res.totalCostA} vs ${res.totalCostB}, écart ${res.costGapPct}%).`
                              : `Exact cost LCM (${res.totalCostA} vs ${res.totalCostB}, ${res.costGapPct}% gap).`,
                        }
                      : res.method === 'cost-approx'
                        ? {
                            label: `${lang === 'fr' ? 'Coût ≈' : 'Cost ≈'} (${res.costGapPct}%)`,
                            title:
                              lang === 'fr'
                                ? `Ratio entier légitime par coût (${res.totalCostA} vs ${res.totalCostB}, écart ${res.costGapPct}% ≤ 10%).`
                                : `Legitimate integer cost ratio (${res.totalCostA} vs ${res.totalCostB}, ${res.costGapPct}% gap ≤ 10%).`,
                          }
                        : res.method === 'pop-lcm'
                          ? {
                              label: lang === 'fr' ? 'Pop PPCM' : 'Pop LCM',
                              title:
                                lang === 'fr'
                                  ? 'Repli PPCM de population via PGCD (économies incompatibles Nécron/autres ou écart de coût > 10%).'
                                  : 'Population LCM (GCD) fallback (incompatible Necron/other economy or > 10% cost gap).',
                            }
                          : res.method === 'pop-cap'
                            ? {
                                label: `${lang === 'fr' ? 'Repli pop max' : 'Pop Cap fallback'} (${settings.popCap})`,
                                title:
                                  lang === 'fr'
                                    ? `Aucun multiple commun de population ne tient dans le plafond (${settings.popCap} pop).`
                                    : `No common population multiple fits inside the ${settings.popCap} pop cap.`,
                              }
                            : {
                                label: '1 vs 1',
                                title: lang === 'fr' ? 'Duel manuel 1 escouade contre 1.' : 'Manual 1 squad vs 1 duel.',
                              };
                  return (
                    <span
                      className="rounded-sm border border-[#5A4728] bg-[#1B160D] px-1.5 py-0.5 text-[10px] font-semibold text-[#F0CA73]"
                      title={badge.title}
                    >
                      {badge.label}
                    </span>
                  );
                })()}
              </p>
            </div>
          </div>

          <div className="font-mono-num text-right">
            <span className="block text-xs text-stone-400">{lang === 'fr' ? 'Marge nette' : 'Net Margin'}</span>
            <span className="text-2xl font-bold text-[#F0CA73]">
              {res.margin > 0 ? '+' : ''}
              {Math.round(res.margin * 100)}%
            </span>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="dow-subpanel rounded-sm p-3">
            <span className="text-stone-400 block">{lang === 'fr' ? 'PV restants A' : 'Remaining HP A'}</span>
            <span className="font-mono-num text-lg font-bold text-sky-400">{res.survivingHpPctA}%</span>
            <span className="block text-[11px] text-stone-500 font-mono-num mt-0.5">
              {res.damageDealtA.toLocaleString()} {lang === 'fr' ? 'dégâts infligés' : 'dmg dealt'}
            </span>
          </div>
          <div className="dow-subpanel rounded-sm p-3">
            <span className="text-stone-400 block">{lang === 'fr' ? 'PV restants B' : 'Remaining HP B'}</span>
            <span className="font-mono-num text-lg font-bold text-red-400">{res.survivingHpPctB}%</span>
            <span className="block text-[11px] text-stone-500 font-mono-num mt-0.5">
              {res.damageDealtB.toLocaleString()} {lang === 'fr' ? 'dégâts infligés' : 'dmg dealt'}
            </span>
          </div>
          <div className="dow-subpanel rounded-sm p-3">
            <span className="text-stone-400 block">
              {res.method === 'cost-lcm' || res.method === 'cost-approx'
                ? lang === 'fr'
                  ? 'Coût engagé (A / B)'
                  : 'Total Cost (A / B)'
                : lang === 'fr'
                  ? 'Durée du combat'
                  : 'Combat Duration'}
            </span>
            {res.method === 'cost-lcm' || res.method === 'cost-approx' ? (
              <>
                <span className="font-mono-num text-lg font-bold text-stone-100">
                  {res.totalCostA.toLocaleString()} / {res.totalCostB.toLocaleString()}
                </span>
                <span className="block text-[11px] text-stone-500 font-mono-num mt-0.5">
                  {lang === 'fr' ? 'écart' : 'gap'} {res.costGapPct}%
                  {res.reinforceCostA > 0 || res.reinforceCostB > 0
                    ? ` · +${res.reinforceCostA}/${res.reinforceCostB} rf`
                    : ''}
                </span>
              </>
            ) : (
              <span className="font-mono-num text-lg font-bold text-stone-100">{res.duration} s</span>
            )}
          </div>
          <div className="dow-subpanel rounded-sm p-3">
            <span className="text-stone-400 block">
              {res.abilityCastsA > 0 || res.abilityCastsB > 0
                ? lang === 'fr'
                  ? 'Capacités actives (A / B)'
                  : 'Active Abilities (A / B)'
                : res.reinforcedA > 0 || res.reinforcedB > 0
                  ? lang === 'fr'
                    ? 'Renforts / Réanim.'
                    : 'Reinforce / Reanim.'
                  : lang === 'fr'
                    ? 'Réanimations'
                    : 'Reanimations'}
            </span>
            <span className="font-mono-num text-lg font-bold text-emerald-400">
              {res.abilityCastsA > 0 || res.abilityCastsB > 0
                ? `⚡ ${res.abilityCastsA} / ${res.abilityCastsB}`
                : res.reinforcedA > 0 || res.reinforcedB > 0
                  ? `+${res.reinforcedA} / +${res.reinforcedB}`
                  : `${res.reanimatedA} / ${res.reanimatedB}`}
            </span>
            {(res.abilityCastsA > 0 || res.abilityCastsB > 0) &&
              (res.reanimatedA > 0 || res.reanimatedB > 0 || res.reinforcedA > 0 || res.reinforcedB > 0) && (
                <span className="block text-[11px] text-stone-500 font-mono-num mt-0.5">
                  {res.reinforcedA > 0 || res.reinforcedB > 0
                    ? `${lang === 'fr' ? 'renf.' : 'rf.'} +${res.reinforcedA}/+${res.reinforcedB}`
                    : `${lang === 'fr' ? 'réanim.' : 'reanim.'} ${res.reanimatedA}/${res.reanimatedB}`}
                </span>
              )}
            {res.abilityCastsA === 0 &&
              res.abilityCastsB === 0 &&
              (res.reinforcedA > 0 || res.reinforcedB > 0) &&
              (res.reanimatedA > 0 || res.reanimatedB > 0) && (
                <span className="block text-[11px] text-stone-500 font-mono-num mt-0.5">
                  {lang === 'fr' ? 'réanim.' : 'reanim.'} {res.reanimatedA} / {res.reanimatedB}
                </span>
              )}
          </div>
        </div>

        {/* SVG HP Curve */}
        {chartPaths && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-stone-400">
              <span>{lang === 'fr' ? 'Évolution des PV (%) au fil du combat' : 'Squad HP (%) over combat time'}</span>
              <div className="flex items-center gap-4">
                <span className="text-sky-400 font-medium">— {getUnitName(unitA, lang)}</span>
                <span className="text-red-400 font-medium">— {getUnitName(unitB, lang)}</span>
              </div>
            </div>
            <svg
              viewBox={`0 0 ${chartPaths.W} ${chartPaths.H}`}
              className="dow-auspex-grid w-full h-44 rounded-sm border border-[#2C3342]"
              role="img"
              aria-label="Combat HP curve"
            >
              {[0.25, 0.5, 0.75].map((g) => {
                const y = chartPaths.H - 14 - g * (chartPaths.H - 28);
                return (
                  <line
                    key={g}
                    x1={12}
                    y1={y}
                    x2={chartPaths.W - 12}
                    y2={y}
                    stroke="#232833"
                    strokeDasharray="4 4"
                  />
                );
              })}
              <path d={chartPaths.pathA} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
              <path d={chartPaths.pathB} fill="none" stroke="#f87171" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { RefreshCw, Swords, Trophy } from 'lucide-react';
import { ARMOUR_TYPES, FACTIONS, FACTION_ORDER, labelArmour } from '../data/dow4Metadata';
import { getWargearInfo } from '../data/dow4WargearMeta';
import { DEFAULT_ARMY_FRAME } from '../sim/armySim';
import {
  type CompMetaSnapshot,
  type RankedArmyComp,
  runFactionCompOptimization,
} from '../sim/compOptimizer';
import { makeVariantId } from '../sim/dow4Sim';
import type {
  ArmyComposition,
  ArmyConstraints,
  ArmyFrame,
  Dow4Unit,
  FactionId,
  Lang,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';
import { GameSprite, UnitPortrait } from './RoleIcon';

interface CompositionsViewProps {
  lang: Lang;
  units: Dow4Unit[];
  summaries: Record<string, UnitDuelSummary>;
  bestVariantByUnit: Record<string, string>;
  settings: SimSettings;
  onSelectVariant: (variantId: string) => void;
  onLaunchArmyBattle: (compA: ArmyComposition, compB: ArmyComposition) => void;
}

function marginColor(margin: number): string {
  const clamped = Math.max(-1, Math.min(1, margin));
  const hue = Math.round(((clamped + 1) / 2) * 125);
  const alpha = 0.14 + Math.abs(clamped) * 0.34;
  return `hsla(${hue}, 65%, 42%, ${alpha})`;
}

export function CompositionsView({
  lang,
  units,
  summaries,
  bestVariantByUnit,
  settings,
  onSelectVariant,
  onLaunchArmyBattle,
}: CompositionsViewProps) {
  const [frame, setFrame] = useState<ArmyFrame>(DEFAULT_ARMY_FRAME);
  const [budget, setBudget] = useState<number>(4000);
  const [maxCopies, setMaxCopies] = useState<number>(6);
  const [includeCommander, setIncludeCommander] = useState<boolean>(true);
  const [useBestWargear, setUseBestWargear] = useState<boolean>(settings.wargearMode !== 'base');
  const [selectedFaction, setSelectedFaction] = useState<FactionId>('space-marines');
  const [snapshot, setSnapshot] = useState<CompMetaSnapshot | null>(null);

  const unitById = useMemo(() => Object.fromEntries(units.map((u) => [u.id, u])), [units]);

  const constraints: ArmyConstraints = useMemo(
    () => ({
      frame,
      maxBudget: frame === 'budget' ? budget : Number.POSITIVE_INFINITY,
      popCap: settings.popCap,
      maxCommanders: includeCommander ? 1 : 0,
      maxCopiesPerUnit: maxCopies > 0 ? maxCopies : undefined,
    }),
    [frame, budget, settings.popCap, includeCommander, maxCopies]
  );

  // Recalcule automatiquement quand le cadre, les équipements, les techs ou les réglages du simulateur changent
  useEffect(() => {
    const next = runFactionCompOptimization(
      units,
      summaries,
      bestVariantByUnit,
      settings,
      {
        constraints,
        includeCommander,
        useBestWargear,
        generations: 2,
      },
      null
    );
    setSnapshot(next);
  }, [units, summaries, bestVariantByUnit, settings, constraints, includeCommander, useBestWargear]);

  const handleDeepenSearch = () => {
    if (!snapshot) return;
    const next = runFactionCompOptimization(
      units,
      summaries,
      bestVariantByUnit,
      settings,
      {
        constraints,
        includeCommander,
        useBestWargear,
        generations: 3,
      },
      snapshot
    );
    setSnapshot(next);
  };

  if (!snapshot) return null;

  const activeReport = snapshot.factions.find((f) => f.faction === selectedFaction) || snapshot.factions[0];
  const champByFaction = Object.fromEntries(
    snapshot.factions.map((f) => [f.faction, f.topComps[0]])
  ) as Record<FactionId, RankedArmyComp | undefined>;

  const openCompInBattle = (comp: RankedArmyComp, opponentFaction?: FactionId) => {
    const oppFac =
      opponentFaction ||
      snapshot.factions.find((f) => f.faction !== comp.faction)?.faction ||
      FACTION_ORDER.find((f) => f !== comp.faction)!;
    const oppChamp = champByFaction[oppFac];
    const compA: ArmyComposition = {
      id: comp.id,
      name: `${FACTIONS[comp.faction][lang === 'fr' ? 'nameFr' : 'nameEn']} #${comp.elo}`,
      faction: comp.faction,
      slots: comp.slots,
    };
    const compB: ArmyComposition = oppChamp
      ? {
          id: oppChamp.id,
          name: `${FACTIONS[oppChamp.faction][lang === 'fr' ? 'nameFr' : 'nameEn']} #${oppChamp.elo}`,
          faction: oppChamp.faction,
          slots: oppChamp.slots,
        }
      : { id: `${oppFac}_empty`, faction: oppFac, slots: [] };
    onLaunchArmyBattle(compA, compB);
  };

  return (
    <div className="space-y-5">
      {/* En-tête & Réglages de recherche */}
      <div className="dow-panel rounded-md p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 max-w-3xl">
            <h1 className="font-display text-2xl font-extrabold tracking-wide text-[#F0CA73]">
              {lang === 'fr'
                ? 'Compositions d’armée & Classement Elo des factions'
                : 'Army Compositions & Faction Elo Ranking'}
            </h1>
            <p className="text-xs leading-relaxed text-stone-400">
              {lang === 'fr'
                ? 'Référence : mode Escarmouche (200 pop en 1v1/2v2, 180 pop en 3v3, 1 Commandant actif max, limites d’unités uniques respectées comme le C’tan Shard). Recherche évolutionnaire en meilleure réponse itérée sur le même simulateur que l’onglet Combat.'
                : 'Reference ruleset: Skirmish Mode (200 pop in 1v1/2v2, 180 pop in 3v3, max 1 active Commander, unique unit caps enforced such as C’tan Shard). Iterated best-response evolutionary search using the same engine as Army Battle.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-[11px] text-stone-400">
              {snapshot.generationsRun} {lang === 'fr' ? 'gén.' : 'gen.'} · {snapshot.totalBattlesSimulated}{' '}
              {lang === 'fr' ? 'batailles' : 'battles'}
            </span>
            <button
              type="button"
              onClick={handleDeepenSearch}
              className="dow-chamfer-sm inline-flex items-center gap-1.5 bg-gradient-to-b from-[#DFB763] to-[#A67E32] px-3 py-1.5 text-xs font-semibold text-[#090B0E] hover:brightness-110 transition-all cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>{lang === 'fr' ? 'Approfondir (+3 gén.)' : 'Deepen (+3 gen.)'}</span>
            </button>
          </div>
        </div>

        {/* Barre de contraintes */}
        <div className="flex flex-wrap items-center gap-4 border-t border-[#252A36] pt-3 text-xs">
          {/* Cadre : Limite de pop vs Budget */}
          <div className="flex items-center gap-2">
            <span className="text-stone-400">{lang === 'fr' ? 'Cadre :' : 'Frame:'}</span>
            <div className="dow-subpanel flex gap-1 p-1 rounded-sm">
              <button
                type="button"
                onClick={() => setFrame('pop')}
                className={`px-2.5 py-1 rounded-sm font-medium cursor-pointer ${
                  frame === 'pop'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? `Limite de pop (${settings.popCap})` : `Pop Cap (${settings.popCap})`}
              </button>
              <button
                type="button"
                onClick={() => setFrame('budget')}
                className={`px-2.5 py-1 rounded-sm font-medium cursor-pointer ${
                  frame === 'budget'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? 'Budget ressources' : 'Resource Budget'}
              </button>
            </div>
          </div>

          {frame === 'budget' && (
            <div className="flex items-center gap-2">
              <span className="text-stone-400">{lang === 'fr' ? 'Budget :' : 'Budget:'}</span>
              <select
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                className="rounded-sm border border-[#2D3340] bg-[#090B0F] px-2 py-1 text-xs font-mono-num text-stone-200"
              >
                <option value={3000}>3 000 Réq. éq.</option>
                <option value={4000}>4 000 Réq. éq.</option>
                <option value={6000}>6 000 Réq. éq.</option>
                <option value={8000}>8 000 Réq. éq.</option>
              </select>
            </div>
          )}

          {/* Plafond de copies identiques */}
          <div className="flex items-center gap-2">
            <span className="text-stone-400">{lang === 'fr' ? 'Copies / unité :' : 'Copies / unit:'}</span>
            <select
              value={maxCopies}
              onChange={(e) => setMaxCopies(Number(e.target.value))}
              className="rounded-sm border border-[#2D3340] bg-[#090B0F] px-2 py-1 text-xs font-mono-num text-stone-200"
            >
              <option value={4}>Max 4</option>
              <option value={6}>Max 6</option>
              <option value={10}>Max 10</option>
              <option value={0}>{lang === 'fr' ? 'Illimité' : 'Unlimited'}</option>
            </select>
          </div>

          <label className="flex items-center gap-1.5 text-stone-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCommander}
              onChange={(e) => setIncludeCommander(e.target.checked)}
              className="accent-[#D4A853]"
            />
            <span>{lang === 'fr' ? '1 Commandant' : '1 Commander'}</span>
          </label>

          <label className="flex items-center gap-1.5 text-stone-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={useBestWargear}
              onChange={(e) => setUseBestWargear(e.target.checked)}
              className="accent-[#D4A853]"
            />
            <span>{lang === 'fr' ? 'Meilleur équipement' : 'Best Wargear'}</span>
          </label>
        </div>

        {frame === 'budget' && (
          <p className="rounded-sm border border-[#5A4728]/70 bg-[#1B160D] px-3 py-1.5 text-[11px] text-[#E6C070]">
            {lang === 'fr'
              ? 'Attention : en cadre Budget, les Nécrons dépendent du taux approximatif Dominion ↔ Réquisition. Privilégiez le cadre Limite de pop pour le classement inter-factions équitable.'
              : 'Note: In Resource Budget mode, Necrons rely on the approximate Dominion ↔ Requisition conversion rate. Prefer Pop Cap mode for fair cross-faction comparisons.'}
          </p>
        )}
      </div>

      {/* Classement Elo des 4 factions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {snapshot.factions.map((rep, rankIdx) => {
          const fm = FACTIONS[rep.faction];
          const active = rep.faction === activeReport.faction;
          const wrPct = Math.round(rep.winRate * 100);
          return (
            <button
              key={rep.faction}
              type="button"
              onClick={() => setSelectedFaction(rep.faction)}
              className={`dow-panel text-left rounded-md p-3.5 transition-all cursor-pointer ${
                active
                  ? 'border-[#C99B3B] bg-[#191E29] shadow-[inset_0_1px_0_rgba(240,202,115,0.25)]'
                  : 'hover:border-[#7B6032]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`font-display text-lg font-extrabold leading-none ${
                      rankIdx === 0 ? 'text-[#F0CA73]' : 'text-stone-400'
                    }`}
                  >
                    #{rankIdx + 1}
                  </span>
                  <img
                    src={fm.crestPath}
                    alt={fm.shortName}
                    referrerPolicy="no-referrer"
                    className="dow-chamfer-sm w-8 h-8 object-contain p-1 bg-[#090B0E] border border-[#3A3224] shrink-0"
                  />
                  <span className="font-display text-sm font-bold text-stone-100 truncate">
                    {lang === 'fr' ? fm.nameFr : fm.nameEn}
                  </span>
                </div>
                {rankIdx === 0 && <Trophy className="w-4 h-4 text-[#F0CA73] shrink-0" />}
              </div>

              <div className="mt-3 pt-2 border-t border-[#252A36] flex items-baseline justify-between text-xs font-mono-num">
                <span className="text-stone-400">
                  Elo <strong className="text-base text-[#F0CA73] ml-1">{rep.elo}</strong>
                </span>
                <span className={wrPct >= 55 ? 'text-emerald-400 font-semibold' : wrPct >= 45 ? 'text-stone-200' : 'text-red-400'}>
                  {wrPct}% · {rep.avgMargin >= 0 ? '+' : ''}
                  {Math.round(rep.avgMargin * 100)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Détail de la faction sélectionnée + Grandes lignes + Top 3 compositions */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Colonne principale : Top 3 compositions */}
        <div className="space-y-4">
          <div className="dow-panel rounded-md p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#252A36] pb-3">
              <div className="flex items-center gap-3">
                <img
                  src={FACTIONS[activeReport.faction].crestPath}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="dow-chamfer-sm w-10 h-10 object-contain p-1 bg-[#090B0E] border border-[#5A4728]"
                />
                <div>
                  <h2 className="font-display text-xl font-bold text-[#F0CA73]">
                    {lang === 'fr'
                      ? `Meilleures compositions · ${FACTIONS[activeReport.faction].nameFr}`
                      : `Top Compositions · ${FACTIONS[activeReport.faction].nameEn}`}
                  </h2>
                  <p className="text-xs text-stone-400">
                    Elo <strong className="font-mono-num text-stone-200">{activeReport.elo}</strong> ·{' '}
                    {lang === 'fr' ? 'Tir' : 'Ranged'}{' '}
                    <span className="font-mono-num text-sky-300">
                      {Math.round(activeReport.avgBreakdown.rangedCostShare * 100)}%
                    </span>{' '}
                    / {lang === 'fr' ? 'Mêlée' : 'Melee'}{' '}
                    <span className="font-mono-num text-orange-300">
                      {Math.round(activeReport.avgBreakdown.meleeCostShare * 100)}%
                    </span>
                  </p>
                </div>
              </div>

              {/* Grandes lignes par armure */}
              <div className="flex flex-wrap gap-1.5 text-[11px] font-mono-num">
                {ARMOUR_TYPES.map((at) => {
                  const pct = Math.round(activeReport.avgBreakdown.armourCostShare[at] * 100);
                  if (pct <= 0) return null;
                  return (
                    <span
                      key={at}
                      className="rounded-xs border border-[#2D3340] bg-[#141822] px-2 py-0.5 text-stone-300"
                    >
                      {labelArmour(at, lang, true)} <strong className="text-[#F0CA73]">{pct}%</strong>
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Liste Top 3 compositions */}
            <div className="space-y-3">
              {activeReport.topComps.map((comp, idx) => (
                <div
                  key={comp.id}
                  className="rounded-sm border border-[#2A303D] bg-[#121620] p-3.5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-display text-sm font-extrabold text-[#F0CA73]">
                        {idx === 0
                          ? lang === 'fr'
                            ? '#1 Championne'
                            : '#1 Champion'
                          : `#${idx + 1}`}
                      </span>
                      <span className="font-mono-num rounded-xs border border-[#3E3320] bg-[#1C170E] px-1.5 py-0.5 text-[#F0CA73] font-semibold">
                        Elo {comp.elo}
                      </span>
                      <span className="font-mono-num text-stone-300">
                        {Math.round(comp.winRate * 100)}% {lang === 'fr' ? 'vict.' : 'win'} (
                        {comp.avgMargin >= 0 ? '+' : ''}
                        {Math.round(comp.avgMargin * 100)}%)
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-stone-400">
                        <GameSprite spriteId="u15" className="w-3.5 h-3.5" />
                        {comp.totalPop}/{constraints.popCap}
                      </span>
                      <span className="font-mono-num text-stone-400">
                        {comp.totalCost.toLocaleString()} {lang === 'fr' ? 'Réq. éq.' : 'eq. Req'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCompInBattle(comp)}
                      className="dow-chamfer-sm inline-flex items-center gap-1.5 border border-[#8C1D18] bg-gradient-to-r from-[#6E1714]/70 via-[#8C1D18]/80 to-[#6E1714]/70 px-2.5 py-1 text-[11px] font-semibold text-[#F5DA9A] hover:brightness-110 transition-all cursor-pointer"
                    >
                      <Swords className="w-3 h-3" />
                      <span>{lang === 'fr' ? '⚔ Combat' : '⚔ Battle'}</span>
                    </button>
                  </div>

                  {/* Tuiles portraits ×N (façon meta.js TWW3) */}
                  <div className="flex flex-wrap gap-2">
                    {comp.slots.map((slot) => {
                      const u = unitById[slot.unitId];
                      if (!u) return null;
                      const wgIdx = slot.wargearIdx ?? -1;
                      const wg = wgIdx >= 0 && wgIdx < u.wargear.length ? u.wargear[wgIdx] : null;
                      const wgInfo = wg ? getWargearInfo(u, wg) : null;
                      return (
                        <button
                          key={`${slot.unitId}:${wgIdx}`}
                          type="button"
                          onClick={() => onSelectVariant(makeVariantId(u.id, wgIdx))}
                          title={`${u.name}${wg ? ` (${wg.name})` : ''} ×${slot.count}`}
                          className="group w-[92px] rounded-sm border border-[#2E3545] bg-[#0B0E14] p-1.5 text-left hover:border-[#C99B3B] transition-colors cursor-pointer"
                        >
                          <div className="relative">
                            <UnitPortrait
                              unit={u}
                              className="w-full h-16 rounded-xs border border-[#272D38]"
                            />
                            <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-[#090B0E]/90 border border-[#C99B3B]/60 px-1 py-0.2 font-mono-num text-[11px] font-bold text-[#F0CA73]">
                              ×{slot.count}
                            </span>
                            {wgInfo && (
                              <span className="absolute top-0.5 left-0.5 rounded-xs bg-[#090B0E]/90 border border-[#4D3F27] p-0.5">
                                <GameSprite spriteId={wgInfo.iconSprite} className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] font-medium text-stone-200 truncate group-hover:text-[#F0CA73]">
                            {u.name}
                          </div>
                          <div className="text-[9px] text-stone-400 truncate">
                            {wg ? wg.name : lang === 'fr' ? 'Base' : 'Default'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne latérale : Bat le mieux / Battue par + Unités clés + Matrice 4×4 */}
        <div className="space-y-4">
          {/* Matchups de la faction */}
          <div className="dow-panel rounded-md p-4 space-y-3 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Matchups de la championne' : 'Champion Matchups'}
            </h3>
            <div className="space-y-1.5">
              {FACTION_ORDER.filter((f) => f !== activeReport.faction).map((oppF) => {
                const m = snapshot.factionMatrix[activeReport.faction][oppF];
                const pct = Math.round(m * 100);
                return (
                  <button
                    key={oppF}
                    type="button"
                    onClick={() => activeReport.topComps[0] && openCompInBattle(activeReport.topComps[0], oppF)}
                    className="w-full flex items-center justify-between gap-2 rounded-sm border border-[#272D38] bg-[#141822] px-2.5 py-2 hover:border-[#C99B3B]/70 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <img
                        src={FACTIONS[oppF].crestPath}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <span className="text-stone-200 truncate">
                        vs {lang === 'fr' ? FACTIONS[oppF].nameFr : FACTIONS[oppF].nameEn}
                      </span>
                    </span>
                    <span
                      className={`font-mono-num font-bold shrink-0 ${
                        pct > 1 ? 'text-emerald-400' : pct < -1 ? 'text-red-400' : 'text-stone-400'
                      }`}
                    >
                      {pct > 0 ? `+${pct}%` : `${pct}%`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Présence des unités clés */}
          <div className="dow-panel rounded-md p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Unités les plus sélectionnées' : 'Core Units in Top Rosters'}
            </h3>
            <div className="space-y-1.5">
              {activeReport.unitPresence.slice(0, 6).map((up) => {
                const u = unitById[up.unitId];
                if (!u) return null;
                return (
                  <button
                    key={`${up.unitId}:${up.wargearIdx}`}
                    type="button"
                    onClick={() => onSelectVariant(makeVariantId(u.id, up.wargearIdx))}
                    className="w-full flex items-center justify-between gap-2 text-left hover:text-[#F0CA73] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <UnitPortrait unit={u} className="w-5 h-7 rounded-xs border border-[#2F3643]" />
                      <span className="truncate text-stone-200">{u.name}</span>
                    </span>
                    <span className="font-mono-num text-[11px] text-stone-400 shrink-0">
                      ×{up.avgCount} · <strong className="text-[#F0CA73]">{up.presencePct}%</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matrice inter-factions 4×4 cliquable */}
          <div className="dow-panel rounded-md p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Matrice inter-factions (clic = Combat)' : 'Cross-Faction Matrix (click = Battle)'}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-[11px] font-mono-num">
                <thead>
                  <tr>
                    <th className="p-1 text-left text-stone-500">vs</th>
                    {FACTION_ORDER.map((f) => (
                      <th key={f} className="p-1 text-center text-stone-300">
                        {FACTIONS[f].shortName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {FACTION_ORDER.map((fRow) => (
                    <tr key={fRow}>
                      <td className="p-1 font-semibold text-stone-300">{FACTIONS[fRow].shortName}</td>
                      {FACTION_ORDER.map((fCol) => {
                        if (fRow === fCol) {
                          return (
                            <td key={fCol} className="p-1 text-center text-stone-600">
                              —
                            </td>
                          );
                        }
                        const m = snapshot.factionMatrix[fRow][fCol];
                        const pct = Math.round(m * 100);
                        return (
                          <td key={fCol} className="p-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                const cA = champByFaction[fRow];
                                if (cA) openCompInBattle(cA, fCol);
                              }}
                              style={{ backgroundColor: marginColor(m) }}
                              title={`${FACTIONS[fRow].shortName} vs ${FACTIONS[fCol].shortName}`}
                              className="w-full rounded-xs py-1.5 text-center font-semibold text-stone-100 hover:ring-1 hover:ring-[#F0CA73] cursor-pointer"
                            >
                              {pct > 0 ? `+${pct}%` : `${pct}%`}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

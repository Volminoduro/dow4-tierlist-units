import { useMemo, useState } from 'react';
import { Database, RefreshCw, RotateCcw, Search, Square, Swords, Trophy } from 'lucide-react';
import { ARMOUR_TYPES, FACTIONS, FACTION_ORDER, getUnitName, labelArmour, matchesUnitSearch } from '../data/dow4Metadata';
import { getFactionTechs } from '../data/dow4Techs';
import { getWargearInfo } from '../data/dow4WargearMeta';
import {
  type CompsOptimizerController,
  type DeepenMode,
  formatLoopClock,
} from '../hooks/useCompsOptimizer';
import type { RankedArmyComp } from '../sim/compOptimizer';
import { makeVariantId } from '../sim/dow4Sim';
import type {
  ArmyComposition,
  Dow4Unit,
  FactionId,
  Lang,
  SimSettings,
} from '../types/dow4';
import { GameSprite, UnitPortrait } from './RoleIcon';

interface CompositionsViewProps {
  lang: Lang;
  units: Dow4Unit[];
  settings: SimSettings;
  compsOptimizer: CompsOptimizerController;
  onUpdateSettings: (patch: Partial<SimSettings>) => void;
  onSelectVariant: (variantId: string) => void;
  onLaunchArmyBattle: (compA: ArmyComposition, compB: ArmyComposition) => void;
}

function marginColor(margin: number): string {
  const clamped = Math.max(-1, Math.min(1, margin));
  const hue = Math.round(((clamped + 1) / 2) * 125);
  const alpha = 0.14 + Math.abs(clamped) * 0.34;
  return `hsla(${hue}, 65%, 42%, ${alpha})`;
}

type CompSortMode = 'elo' | 'budgetEff';

/**
 * Elo ajusté au coût de l'armée (référence 4 000 Réq. éq., exposant doux 0,25) :
 * valorise les compos performantes à coût maîtrisé sans laisser une compo faible bon marché
 * dépasser une compo championne. Coût = production + renforts moyens par bataille.
 */
function computeBudgetElo(comp: RankedArmyComp): number {
  const cost = Math.max(500, comp.totalCost + comp.avgReinforceCost);
  return Math.round(comp.elo / Math.pow(cost / 4000, 0.25));
}

export function CompositionsView({
  lang,
  units,
  settings,
  compsOptimizer,
  onUpdateSettings,
  onSelectVariant,
  onLaunchArmyBattle,
}: CompositionsViewProps) {
  const [factionFilters, setFactionFilters] = useState<Set<FactionId>>(new Set());
  const [unitQuery, setUnitQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<CompSortMode>('elo');

  const {
    includeCommander,
    setIncludeCommander,
    useBestWargear,
    setUseBestWargear,
    constraints,
    hasSharedEntry,
    snapshot,
    snapshotSource,
    sharedGeneratedAt,
    deepenMode,
    setDeepenMode,
    deepenRunning,
    loopAddedGens,
    loopElapsedMs,
    remainingMs,
    startDeepen,
    stopDeepen,
    resetLocalPool,
  } = compsOptimizer;

  const unitById = useMemo(() => Object.fromEntries(units.map((u) => [u.id, u])), [units]);

  const toggleFactionFilter = (fid: FactionId) => {
    setFactionFilters((prev) => {
      const next = new Set(prev);
      if (next.has(fid)) next.delete(fid);
      else next.add(fid);
      return next;
    });
  };

  // Liste globale triée par Elo pur ou par efficacité budgétaire (Elo ajusté coût), rang global conservé
  const filteredComps = useMemo(() => {
    if (!snapshot) return [];
    const q = unitQuery.trim().toLowerCase();
    const ranked = snapshot.allComps
      .map((comp) => ({ comp, budgetElo: computeBudgetElo(comp) }))
      .sort((a, b) =>
        sortBy === 'budgetEff'
          ? b.budgetElo - a.budgetElo || b.comp.elo - a.comp.elo
          : b.comp.elo - a.comp.elo || b.comp.avgMargin - a.comp.avgMargin
      )
      .map((entry, idx) => ({ ...entry, globalRank: idx + 1 }));

    return ranked.filter(({ comp }) => {
      if (factionFilters.size > 0 && !factionFilters.has(comp.faction)) return false;
      if (q) {
        const matchesUnit = comp.slots.some((s) => {
          const u = unitById[s.unitId];
          if (!u) return false;
          const wg = s.wargearIdx != null && s.wargearIdx >= 0 ? u.wargear[s.wargearIdx] : null;
          return (
            matchesUnitSearch(u, q) ||
            (wg ? wg.name.toLowerCase().includes(q) : false)
          );
        });
        if (!matchesUnit) return false;
      }
      return true;
    });
  }, [snapshot, factionFilters, unitQuery, unitById, sortBy]);

  // Présence des unités calculée dynamiquement sur les compositions filtrées
  const filteredUnitPresence = useMemo(() => {
    const map = new Map<string, { unitId: string; wargearIdx: number; totalCount: number; compsWith: number }>();
    for (const { comp } of filteredComps) {
      for (const s of comp.slots) {
        const k = `${s.unitId}:${s.wargearIdx ?? -1}`;
        const prev = map.get(k);
        if (prev) {
          prev.totalCount += s.count;
          prev.compsWith += 1;
        } else {
          map.set(k, { unitId: s.unitId, wargearIdx: s.wargearIdx ?? -1, totalCount: s.count, compsWith: 1 });
        }
      }
    }
    const n = Math.max(1, filteredComps.length);
    return [...map.values()]
      .map((p) => ({
        ...p,
        avgCount: Math.round((p.totalCount / n) * 10) / 10,
        presencePct: Math.round((p.compsWith / n) * 100),
      }))
      .sort((a, b) => b.presencePct - a.presencePct || b.avgCount - a.avgCount)
      .slice(0, 8);
  }, [filteredComps]);

  if (!snapshot) return null;

  const champByFaction = Object.fromEntries(
    snapshot.factions.map((f) => [f.faction, f.topComps[0]])
  ) as Record<FactionId, RankedArmyComp | undefined>;

  const activeTechIdsForFaction = (faction: FactionId): string[] => {
    if (!settings.useFactionTechs) return [];
    const disabled = new Set(settings.disabledTechIds || []);
    return getFactionTechs(faction)
      .filter((t) => !disabled.has(t.id))
      .map((t) => t.id);
  };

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
      veterancyLevel: settings.veterancyLevel,
      enabledTechIds: activeTechIdsForFaction(comp.faction),
    };
    const compB: ArmyComposition = oppChamp
      ? {
          id: oppChamp.id,
          name: `${FACTIONS[oppChamp.faction][lang === 'fr' ? 'nameFr' : 'nameEn']} #${oppChamp.elo}`,
          faction: oppChamp.faction,
          slots: oppChamp.slots,
          veterancyLevel: settings.veterancyLevel,
          enabledTechIds: activeTechIdsForFaction(oppChamp.faction),
        }
      : {
          id: `${oppFac}_empty`,
          faction: oppFac,
          slots: [],
          veterancyLevel: settings.veterancyLevel,
          enabledTechIds: activeTechIdsForFaction(oppFac),
        };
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
                ? 'Classement Elo des compositions d’armée'
                : 'Army Compositions Elo Leaderboard'}
            </h1>
            <p className="text-xs leading-relaxed text-stone-400">
              {lang === 'fr'
                ? 'Référence : mode Escarmouche (200 pop en 1v1/2v2, 180 pop en 3v3, 1 Commandant actif max, limite unique respectée comme le C’tan Shard, sans plafond arbitraire de copies). Toutes les compositions sont classées globalement par note Elo.'
                : 'Reference ruleset: Skirmish Mode (200 pop in 1v1/2v2, 180 pop in 3v3, max 1 active Commander, unique unit caps enforced such as C’tan Shard, no arbitrary copy cap). All compositions are ranked globally by Elo.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              title={
                snapshotSource === 'shared'
                  ? lang === 'fr'
                    ? `Pool Elo pré-calculé et partagé par tous les visiteurs${sharedGeneratedAt ? ` (généré le ${new Date(sharedGeneratedAt).toLocaleDateString('fr-FR')})` : ''}.`
                    : `Precomputed Elo pool shared across all visitors${sharedGeneratedAt ? ` (generated ${new Date(sharedGeneratedAt).toLocaleDateString('en-US')})` : ''}.`
                  : snapshotSource === 'local'
                    ? lang === 'fr'
                      ? 'Recherche approfondie sauvegardée localement dans votre navigateur.'
                      : 'Deepened search saved locally in your browser.'
                    : lang === 'fr'
                      ? 'Calculé à la volée pour cette combinaison de réglages personnalisée.'
                      : 'Computed on the fly for this custom settings combination.'
              }
              className={`inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 text-[10.5px] font-medium ${
                snapshotSource === 'shared'
                  ? 'border-[#39D98A]/40 bg-[#10241A] text-[#7BE8B2]'
                  : snapshotSource === 'local'
                    ? 'border-[#C5AC6B]/50 bg-[#221D11] text-[#E6D096]'
                    : 'border-[#34322F] bg-[#161617] text-[#9E9A92]'
              }`}
            >
              <Database className="w-3 h-3" />
              <span>
                {snapshotSource === 'shared'
                  ? lang === 'fr'
                    ? 'Pool partagé'
                    : 'Shared pool'
                  : snapshotSource === 'local'
                    ? lang === 'fr'
                      ? 'Local · sauvé'
                      : 'Local · saved'
                    : lang === 'fr'
                      ? 'Calcul local'
                      : 'Local compute'}
              </span>
            </span>

            <span className="font-mono-num text-[11px] text-stone-400">
              {snapshot.generationsRun} {lang === 'fr' ? 'gén.' : 'gen.'} · {snapshot.totalBattlesSimulated}{' '}
              {lang === 'fr' ? 'batailles' : 'battles'}
            </span>

            {snapshotSource === 'local' && !deepenRunning && (
              <button
                type="button"
                onClick={resetLocalPool}
                title={
                  hasSharedEntry
                    ? lang === 'fr'
                      ? 'Revenir au pool partagé'
                      : 'Revert to shared pool'
                    : lang === 'fr'
                      ? 'Réinitialiser le calcul local'
                      : 'Reset local calculation'
                }
                className="inline-flex items-center gap-1 rounded-xs border border-[#3B3935] bg-[#161617] px-2 py-1.5 text-[11px] text-[#B5B1A8] hover:border-[#C5AC6B] hover:text-[#F0E8D4] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}

            <div className="inline-flex items-center gap-1.5">
              <select
                value={deepenMode}
                disabled={deepenRunning}
                onChange={(e) => setDeepenMode(e.target.value as DeepenMode)}
                aria-label={lang === 'fr' ? 'Mode d’approfondissement' : 'Deepen mode'}
                className="rounded-xs border border-[#3B3935] bg-[#0B0D12] px-2 py-1.5 text-[11px] font-mono-num text-[#E6D096] disabled:opacity-50"
              >
                <option value="infinite">{lang === 'fr' ? 'Boucle · ∞' : 'Loop · ∞'}</option>
                <option value="30s">{lang === 'fr' ? 'Boucle · 30 s' : 'Loop · 30s'}</option>
                <option value="120s">{lang === 'fr' ? 'Boucle · 2 min' : 'Loop · 2m'}</option>
                <option value="300s">{lang === 'fr' ? 'Boucle · 5 min' : 'Loop · 5m'}</option>
                <option value="once">{lang === 'fr' ? '+3 gén.' : '+3 gen.'}</option>
              </select>

              {deepenRunning ? (
                <>
                  <span className="inline-flex items-center gap-1.5 rounded-xs border border-[#C5AC6B]/50 bg-[#221D11] px-2 py-1.5 font-mono-num text-[11px] text-[#F0CA73]">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>+{loopAddedGens}</span>
                    <span className="text-stone-400">·</span>
                    <span>
                      {remainingMs !== null
                        ? `${lang === 'fr' ? 'reste' : 'left'} ${formatLoopClock(remainingMs)}`
                        : formatLoopClock(loopElapsedMs)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={stopDeepen}
                    className="dow-chamfer-sm inline-flex items-center gap-1.5 bg-gradient-to-b from-[#D44A4A] to-[#982525] px-3 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all cursor-pointer"
                  >
                    <Square className="w-3 h-3 fill-current" />
                    <span>{lang === 'fr' ? 'Arrêter' : 'Stop'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={startDeepen}
                  className="dow-chamfer-sm inline-flex items-center gap-1.5 bg-gradient-to-b from-[#DFB763] to-[#A67E32] px-3 py-1.5 text-xs font-semibold text-[#090B0E] hover:brightness-110 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {deepenMode === 'once'
                      ? lang === 'fr'
                        ? 'Approfondir'
                        : 'Deepen'
                      : lang === 'fr'
                        ? 'Lancer la boucle'
                        : 'Start Loop'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Barre de contraintes (règle unifiée Escarmouche : limite de pop 200 / 180) */}
        <div className="flex flex-wrap items-center gap-4 border-t border-[#252A36] pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#2D3340] bg-[#0B0E14] px-2.5 py-1 font-mono-num text-[11px] text-[#E6D096]">
            <GameSprite spriteId="u15" className="w-3.5 h-3.5" />
            <span>{lang === 'fr' ? `Escarmouche · ${settings.popCap} pop` : `Skirmish · ${settings.popCap} pop`}</span>
          </span>

          <label className="flex items-center gap-1.5 text-stone-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeCommander}
              onChange={(e) => setIncludeCommander(e.target.checked)}
              className="accent-[#D4A853]"
            />
            <span>{lang === 'fr' ? '1 Commandant max' : 'Max 1 Commander'}</span>
          </label>

          <label
            title={
              lang === 'fr'
                ? 'Sélectionne les équipements optimaux pour la limite de population et fait muter les équipements directement pendant les combats d’armées.'
                : 'Selects optimal wargear for the pop cap and mutates loadouts directly during army battles.'
            }
            className="flex items-center gap-1.5 text-stone-300 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={useBestWargear}
              onChange={(e) => setUseBestWargear(e.target.checked)}
              className="accent-[#D4A853]"
            />
            <span>{lang === 'fr' ? 'Équipements optimisés' : 'Optimized Wargear'}</span>
          </label>

          <div className="flex items-center gap-2">
            <span className="text-stone-400">{lang === 'fr' ? 'Techs :' : 'Techs:'}</span>
            <div className="dow-subpanel flex gap-1 p-1 rounded-sm">
              <button
                type="button"
                onClick={() => onUpdateSettings({ useFactionTechs: false })}
                className={`px-2 py-0.5 rounded-sm font-medium cursor-pointer ${
                  !settings.useFactionTechs
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? 'Aucune' : 'None'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ useFactionTechs: true, disabledTechIds: [] })}
                className={`px-2 py-0.5 rounded-sm font-medium cursor-pointer ${
                  settings.useFactionTechs
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? 'Techs max' : 'Max Techs'}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-stone-400">XP :</span>
            <div className="dow-subpanel flex items-center gap-1 p-1 rounded-sm">
              <button
                type="button"
                onClick={() => onUpdateSettings({ veterancyLevel: 0 })}
                className={`px-2 py-0.5 rounded-sm font-medium cursor-pointer ${
                  settings.veterancyLevel === 0
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? 'Base (0)' : 'Base (0)'}
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ veterancyLevel: 10 })}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-medium cursor-pointer ${
                  settings.veterancyLevel === 10
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                <GameSprite spriteId="vet10" className="w-3.5 h-3.5" />
                <span>{lang === 'fr' ? 'Max (10)' : 'Max (10)'}</span>
              </button>
              {settings.veterancyLevel > 0 && settings.veterancyLevel < 10 && (
                <span className="px-1.5 font-mono-num text-[10px] text-[#E6D096]">
                  XP {settings.veterancyLevel}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Barre de filtres (Factions + Tri + recherche par unité) */}
      <div className="dow-panel rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFactionFilters(new Set())}
            className={`px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
              factionFilters.size === 0
                ? 'bg-stone-200 text-[#090B0E] font-semibold'
                : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            {lang === 'fr' ? 'Toutes les factions' : 'All Factions'} ({snapshot.allComps.length})
          </button>

          {snapshot.factions.map((rep) => {
            const fm = FACTIONS[rep.faction];
            const active = factionFilters.has(rep.faction);
            return (
              <button
                key={rep.faction}
                type="button"
                onClick={() => toggleFactionFilter(rep.faction)}
                style={
                  active
                    ? {
                        borderColor: fm.accent,
                        background: `linear-gradient(180deg, ${fm.accent}2e 0%, ${fm.accent}14 100%)`,
                        boxShadow: `inset 0 1px 0 ${fm.accent}33`,
                      }
                    : undefined
                }
                className={`relative overflow-hidden inline-flex items-center gap-1.5 pl-3 pr-2.5 py-1.5 rounded-xs text-xs font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'text-[#F5EFE2] font-semibold'
                    : 'bg-[#171718] text-[#B5B1A8] border-[#2C2B28] hover:border-[#4B4842] hover:text-[#ECE7DC]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-[3px] transition-opacity ${
                    active ? 'opacity-100' : 'opacity-85'
                  }`}
                  style={{ backgroundColor: fm.accent }}
                />
                <img
                  src={fm.crestPath}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain shrink-0"
                />
                <span>{lang === 'fr' ? fm.nameFr : fm.nameEn}</span>
                <span className="font-mono-num text-[10px] text-[#A6A298]">{rep.elo}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-stone-400">{lang === 'fr' ? 'Tri :' : 'Sort:'}</span>
            <div className="dow-subpanel flex gap-1 p-0.5 rounded-sm">
              <button
                type="button"
                onClick={() => setSortBy('elo')}
                className={`px-2 py-1 rounded-sm text-[11px] font-medium cursor-pointer ${
                  sortBy === 'elo'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                Elo
              </button>
              <button
                type="button"
                onClick={() => setSortBy('budgetEff')}
                title={
                  lang === 'fr'
                    ? 'Elo ajusté au coût de l’armée : Elo / (coût / 4 000)^0,25, coût = production + renforts moyens par bataille si le renforcement est activé. Met en avant les compos fortes à coût contenu (approx. pour les Nécrons via Dominion ↔ Réq.).'
                    : 'Cost-adjusted Elo: Elo / (cost / 4,000)^0.25, cost = production + average reinforcements per battle when reinforcing is enabled. Highlights strong lean armies (approx. for Necrons via Dominion ↔ Req).'
                }
                className={`px-2 py-1 rounded-sm text-[11px] font-medium cursor-pointer ${
                  sortBy === 'budgetEff'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {lang === 'fr' ? 'Efficacité budget' : 'Budget Eff.'}
              </button>
            </div>
          </div>

          <div className="relative min-w-[200px] flex-1 sm:flex-initial">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500" />
            <input
              type="text"
              value={unitQuery}
              onChange={(e) => setUnitQuery(e.target.value)}
              placeholder={lang === 'fr' ? 'Filtrer par unité / équipement…' : 'Filter by unit / wargear…'}
              className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] pl-8 pr-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[#C99B3B]/70 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Corps principal : Toutes les compos triées par Elo ou Efficacité budgétaire + Colonne synthétique */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
        {/* Liste unifiée */}
        <div className="space-y-3">
          {filteredComps.length === 0 ? (
            <div className="dow-panel rounded-md p-8 text-center text-sm text-stone-400">
              {lang === 'fr'
                ? 'Aucune composition ne correspond aux filtres actifs.'
                : 'No compositions match active filters.'}
            </div>
          ) : (
            filteredComps.map(({ comp, budgetElo, globalRank }) => {
              const fm = FACTIONS[comp.faction];
              const wrPct = Math.round(comp.winRate * 100);
              const isNecron = comp.faction === 'necrons';
              return (
                <div
                  key={comp.key}
                  className="dow-panel relative overflow-hidden rounded-md p-3.5 pl-4 space-y-3 hover:border-[#6B562E] transition-colors"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 w-[3px] opacity-90"
                    style={{ backgroundColor: fm.accent }}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`font-display text-base font-extrabold leading-none ${
                          globalRank === 1
                            ? 'text-[#F0CA73]'
                            : globalRank <= 3
                              ? 'text-emerald-300'
                              : 'text-stone-400'
                        }`}
                      >
                        #{globalRank}
                      </span>
                      {globalRank === 1 && <Trophy className="w-4 h-4 text-[#F0CA73]" />}
                      <img
                        src={fm.crestPath}
                        alt={fm.shortName}
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 object-contain shrink-0"
                      />
                      <span className="font-display text-sm font-bold text-stone-100">
                        {lang === 'fr' ? fm.nameFr : fm.nameEn}
                      </span>
                      <span
                        className={`font-mono-num rounded-xs border px-1.5 py-0.5 font-bold ${
                          sortBy === 'elo'
                            ? 'border-[#3E3320] bg-[#1C170E] text-[#F0CA73]'
                            : 'border-[#272D38] bg-[#10141C] text-stone-300'
                        }`}
                      >
                        Elo {comp.elo}
                      </span>
                      <span
                        title={
                          lang === 'fr'
                            ? `Indice d’efficacité budgétaire : Elo / (coût / 4 000)^0,25, coût = production + renforts moyens par bataille si le renforcement est activé${isNecron ? ' — approximatif pour les Nécrons (taux Dominion ↔ Réq.)' : ''}`
                            : `Budget efficiency index: Elo / (cost / 4,000)^0.25, cost = production + average reinforcements per battle when reinforcing is enabled${isNecron ? ' — approximate for Necrons (Dominion ↔ Req rate)' : ''}`
                        }
                        className={`font-mono-num rounded-xs border px-1.5 py-0.5 ${
                          sortBy === 'budgetEff'
                            ? 'border-[#3E3320] bg-[#1C170E] text-[#F0CA73] font-bold'
                            : 'border-[#272D38] bg-[#10141C] text-stone-400'
                        }`}
                      >
                        {lang === 'fr' ? 'Elo/coût' : 'Cost-Elo'} {isNecron ? '≈' : ''}
                        {budgetElo}
                      </span>
                      <span
                        className={`font-mono-num font-semibold ${
                          wrPct >= 60 ? 'text-emerald-400' : wrPct >= 45 ? 'text-stone-200' : 'text-red-400'
                        }`}
                      >
                        {wrPct}% ({comp.avgMargin >= 0 ? '+' : ''}
                        {Math.round(comp.avgMargin * 100)}%)
                      </span>
                      <span className="inline-flex items-center gap-1 font-mono-num text-stone-400">
                        <GameSprite spriteId="u15" className="w-3.5 h-3.5" />
                        {comp.totalPop}/{constraints.popCap}
                      </span>
                      <span className="font-mono-num text-stone-400">
                        {isNecron ? '≈' : ''}
                        {comp.totalCost.toLocaleString()} {lang === 'fr' ? 'Réq. éq.' : 'eq. Req'}
                        {comp.avgReinforceCost > 0 &&
                          ` + ${comp.avgReinforceCost.toLocaleString()} ${lang === 'fr' ? 'renforts' : 'reinf.'}`}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCompInBattle(comp)}
                      className="dow-chamfer-sm inline-flex items-center gap-1.5 border border-[#8C1D18] bg-gradient-to-r from-[#6E1714]/70 via-[#8C1D18]/80 to-[#6E1714]/70 px-2.5 py-1 text-[11px] font-semibold text-[#F5DA9A] hover:brightness-110 transition-all cursor-pointer"
                    >
                      <Swords className="w-3 h-3" />
                      <span>{lang === 'fr' ? 'Combat' : 'Battle'}</span>
                    </button>
                  </div>

                  {/* Grandes lignes de la composition */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono-num">
                    <span className="rounded-xs border border-[#2A303D] bg-[#10141C] px-1.5 py-0.5 text-sky-300">
                      {lang === 'fr' ? 'Tir' : 'Rng'} {Math.round(comp.breakdown.rangedCostShare * 100)}%
                    </span>
                    <span className="rounded-xs border border-[#2A303D] bg-[#10141C] px-1.5 py-0.5 text-orange-300">
                      {lang === 'fr' ? 'Mêlée' : 'Mel'} {Math.round(comp.breakdown.meleeCostShare * 100)}%
                    </span>
                    {ARMOUR_TYPES.map((at) => {
                      const pct = Math.round(comp.breakdown.armourCostShare[at] * 100);
                      if (pct <= 0) return null;
                      return (
                        <span
                          key={at}
                          className="rounded-xs border border-[#272D38] bg-[#141822] px-1.5 py-0.5 text-stone-300"
                        >
                          {labelArmour(at, lang, true)} {pct}%
                        </span>
                      );
                    })}
                    {comp.weakestVs && (
                      <button
                        type="button"
                        onClick={() => openCompInBattle(comp, comp.weakestVs!.faction)}
                        title={lang === 'fr' ? 'Cliquer pour tester ce matchup difficile en Combat' : 'Click to test this tough matchup in Army Battle'}
                        className="rounded-xs border border-red-500/30 bg-red-950/35 px-1.5 py-0.5 text-red-300 hover:border-red-400/70 cursor-pointer"
                      >
                        {lang === 'fr' ? 'Point faible' : 'Weak vs'}:{' '}
                        {FACTIONS[comp.weakestVs.faction].shortName} (
                        {comp.weakestVs.margin >= 0 ? '+' : ''}
                        {Math.round(comp.weakestVs.margin * 100)}%)
                      </button>
                    )}
                  </div>

                  {/* Tuiles portraits ×N */}
                  <div className="flex flex-wrap gap-2">
                    {comp.slots.map((slot) => {
                      const u = unitById[slot.unitId];
                      if (!u) return null;
                      const wgIdx = slot.wargearIdx ?? -1;
                      const wg = wgIdx >= 0 && wgIdx < u.wargear.length ? u.wargear[wgIdx] : null;
                      const wgInfo = wg ? getWargearInfo(u, wg) : null;
                      const uName = getUnitName(u, lang);
                      return (
                        <button
                          key={`${slot.unitId}:${wgIdx}`}
                          type="button"
                          data-unit-trigger="true"
                          onClick={() => onSelectVariant(makeVariantId(u.id, wgIdx))}
                          title={`${uName}${wg ? ` (${wg.name})` : ''} ×${slot.count}`}
                          className="group flex flex-col w-[84px] rounded-sm border border-[#2E3545] bg-[#0B0E14] p-1.5 text-left hover:border-[#C99B3B] transition-colors cursor-pointer"
                        >
                          <div className="relative w-full aspect-[3/5] overflow-hidden rounded-xs border border-[#272D38] bg-[#090B0E]">
                            <UnitPortrait
                              unit={u}
                              className="w-full h-full"
                            />
                            <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-[#090B0E]/90 border border-[#C99B3B]/60 px-1 font-mono-num text-[11px] font-bold text-[#F0CA73]">
                              ×{slot.count}
                            </span>
                            {wgInfo && (
                              <span className="absolute top-0.5 left-0.5 inline-flex items-center justify-center rounded-xs bg-[#090B0E]/90 border border-[#4D3F27] p-0.5">
                                <GameSprite spriteId={wgInfo.iconSprite} className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className="mt-1 text-[10px] font-medium text-stone-200 truncate group-hover:text-[#F0CA73]">
                            {uName}
                          </div>
                          <div className="text-[9px] text-stone-400 truncate">
                            {wg ? wg.name : lang === 'fr' ? 'Base' : 'Default'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Colonne latérale : Synthèse par faction + Matrice 4×4 + Unités clés */}
        <div className="space-y-4">
          {/* Synthèse Elo par faction (cliquable pour filtrer) */}
          <div className="dow-panel rounded-md p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Meilleur Elo par faction' : 'Top Elo by Faction'}
            </h3>
            <div className="space-y-1.5">
              {snapshot.factions.map((rep, idx) => {
                const fm = FACTIONS[rep.faction];
                const active = factionFilters.has(rep.faction);
                return (
                  <button
                    key={rep.faction}
                    type="button"
                    onClick={() => toggleFactionFilter(rep.faction)}
                    className={`w-full flex items-center justify-between gap-2 rounded-sm border px-2.5 py-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C99B3B] bg-[#1F1A10]'
                        : 'border-[#272D38] bg-[#141822] hover:border-[#6B562E]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="font-mono-num text-[11px] text-stone-500">#{idx + 1}</span>
                      <img
                        src={fm.crestPath}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                      <span className="text-stone-200 truncate">
                        {lang === 'fr' ? fm.nameFr : fm.nameEn}
                      </span>
                    </span>
                    <span className="font-mono-num font-bold text-[#F0CA73] shrink-0">
                      {rep.elo}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Matrice inter-factions 4×4 cliquable */}
          <div className="dow-panel rounded-md p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Matrice championnes (clic = Combat)' : 'Champions Matrix (click = Battle)'}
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

          {/* Présence des unités clés sur les compos affichées */}
          <div className="dow-panel rounded-md p-4 space-y-2.5 text-xs">
            <h3 className="font-display text-sm font-bold tracking-wider uppercase text-[#E2BC6B]">
              {lang === 'fr' ? 'Unités les plus jouées' : 'Most Played Units'}
            </h3>
            <div className="space-y-1.5">
              {filteredUnitPresence.map((up) => {
                const u = unitById[up.unitId];
                if (!u) return null;
                return (
                  <button
                    key={`${up.unitId}:${up.wargearIdx}`}
                    type="button"
                    data-unit-trigger="true"
                    onClick={() => onSelectVariant(makeVariantId(u.id, up.wargearIdx))}
                    className="w-full flex items-center justify-between gap-2 text-left hover:text-[#F0CA73] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <UnitPortrait unit={u} className="w-5 h-8 rounded-xs border border-[#2F3643]" />
                      <span className="truncate text-stone-200">{getUnitName(u, lang)}</span>
                    </span>
                    <span className="font-mono-num text-[11px] text-stone-400 shrink-0">
                      ×{up.avgCount} · <strong className="text-[#F0CA73]">{up.presencePct}%</strong>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

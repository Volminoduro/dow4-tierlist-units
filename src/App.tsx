import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { ArmyBattleView } from './components/ArmyBattleView';
import { CompositionsView } from './components/CompositionsView';
import { DuelLabView } from './components/DuelLabView';
import { MethodologyView } from './components/MethodologyView';
import { SidebarFilters } from './components/SidebarFilters';
import { TierListView, type TierViewMode } from './components/TierListView';
import { TopBar, type AppTab } from './components/TopBar';
import { UnitDetailDrawer } from './components/UnitDetailDrawer';
import { UnitsDatabaseView } from './components/UnitsDatabaseView';
import { matchesUnitSearch } from './data/dow4Metadata';
import { DOW4_UNITS } from './data/dow4Units';
import {
  DEFAULT_SETTINGS,
  type DuelComputationResult,
  computeAllDuels,
  getCachedDuels,
  isCommander,
  parseVariantId,
  setCachedDuels,
} from './sim/dow4Sim';
import { getPrecomputedDuels } from './sim/duelsPresets';
import type { DuelWorkerResponse } from './sim/duelWorker';
import type { ArmyComposition, ArmourType, FactionId, Lang, SimSettings, UsageKey } from './types/dow4';

const STORAGE_KEY = 'dow4_tierlist_prefs_v4';
const VALID_TABS: AppTab[] = ['tierlist', 'units', 'duellab', 'comps', 'battle', 'method'];

function readTabFromHash(): AppTab {
  if (typeof window === 'undefined') return 'tierlist';
  const h = window.location.hash.replace(/^#/, '') as AppTab;
  return VALID_TABS.includes(h) ? h : 'tierlist';
}

export default function App() {
  const [lang, setLang] = useState<Lang>('fr');
  const [activeTab, setActiveTab] = useState<AppTab>(() => readTabFromHash());
  const [selectedFaction, setSelectedFaction] = useState<FactionId | 'all'>('all');
  const [selectedArmours, setSelectedArmours] = useState<Set<ArmourType>>(new Set());
  const [includeCommanders, setIncludeCommanders] = useState<boolean>(false);
  const [selectedUsages, setSelectedUsages] = useState<Set<UsageKey>>(new Set());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<TierViewMode>('tiers');
  const [settings, setSettings] = useState<SimSettings>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [pinnedVariantId, setPinnedVariantId] = useState<string | null>(null);
  const [showBackToTop, setShowBackToTop] = useState<boolean>(false);
  const [duelLabUnits, setDuelLabUnits] = useState<{
    a: string | null;
    wargearA?: number;
    b: string | null;
    wargearB?: number;
  }>({
    a: null,
    b: null,
  });
  const [armyBattleMatchup, setArmyBattleMatchup] = useState<{
    compA: ArmyComposition | null;
    compB: ArmyComposition | null;
    nonce: number;
  }>({
    compA: null,
    compB: null,
    nonce: 0,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Synchronisation de l'onglet actif dans le hash d'URL (#tierlist, #comps, #battle…)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const expected = `#${activeTab}`;
    if (window.location.hash !== expected) {
      window.history.replaceState(null, '', expected);
    }
  }, [activeTab]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHash = () => setActiveTab(readTabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Résolution instantanée des duels : cache LRU -> presets pré-calculés (heuristique unifiée, Aucune / Techs max, XP 0/3/6/10, 200/180 pop)
  // Le Web Worker n'est lancé à la demande que pour les réglages personnalisés (cases techno individuelles, sliders avancés).
  const getInstantDuels = (s: SimSettings): DuelComputationResult | null =>
    getCachedDuels(DOW4_UNITS, s) ?? getPrecomputedDuels(DOW4_UNITS, s);

  const [duelData, setDuelData] = useState<DuelComputationResult>(
    () => getInstantDuels(settings) ?? computeAllDuels(DOW4_UNITS, settings)
  );
  const [isComputingDuels, setIsComputingDuels] = useState<boolean>(false);
  const workerRef = useRef<Worker | null>(null);
  const workerDisabledRef = useRef<boolean>(false);
  const workerBusyRef = useRef<boolean>(false);
  const pendingJobRef = useRef<{ id: number; settings: SimSettings } | null>(null);
  const latestReqIdRef = useRef<number>(0);
  const didMountRef = useRef<boolean>(false);

  const ensureDuelWorker = (): Worker | null => {
    if (workerRef.current) return workerRef.current;
    if (workerDisabledRef.current || typeof Worker === 'undefined') return null;
    try {
      const worker = new Worker(new URL('./sim/duelWorker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = (event: MessageEvent<DuelWorkerResponse>) => {
        const { id, settings: respSettings, result } = event.data;
        setCachedDuels(DOW4_UNITS, respSettings, result);
        if (id === latestReqIdRef.current) {
          setDuelData(result);
          setIsComputingDuels(false);
        }

        // Dépile uniquement la dernière requête en attente (évite toute file d'attente sur les sliders)
        const next = pendingJobRef.current;
        pendingJobRef.current = null;
        if (next && workerRef.current) {
          const hit = getCachedDuels(DOW4_UNITS, next.settings) ?? getPrecomputedDuels(DOW4_UNITS, next.settings);
          if (hit) {
            workerBusyRef.current = false;
            if (next.id === latestReqIdRef.current) {
              setDuelData(hit);
              setIsComputingDuels(false);
            }
          } else {
            workerBusyRef.current = true;
            workerRef.current.postMessage(next);
          }
        } else {
          workerBusyRef.current = false;
        }
      };
      worker.onerror = () => {
        worker.terminate();
        workerRef.current = null;
        workerDisabledRef.current = true;
        workerBusyRef.current = false;
        pendingJobRef.current = null;
        setIsComputingDuels(false);
      };
      workerRef.current = worker;
      return worker;
    } catch {
      workerDisabledRef.current = true;
      return null;
    }
  };

  useEffect(() => {
    return () => {
      workerRef.current?.terminate();
      workerRef.current = null;
      workerBusyRef.current = false;
      pendingJobRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    const instant = getInstantDuels(settings);
    if (instant) {
      latestReqIdRef.current += 1;
      pendingJobRef.current = null;
      setDuelData(instant);
      setIsComputingDuels(false);
      return;
    }

    const worker = ensureDuelWorker();
    if (worker) {
      const reqId = ++latestReqIdRef.current;
      setIsComputingDuels(true);
      if (workerBusyRef.current) {
        pendingJobRef.current = { id: reqId, settings };
      } else {
        workerBusyRef.current = true;
        worker.postMessage({ id: reqId, settings });
      }
    } else {
      setDuelData(computeAllDuels(DOW4_UNITS, settings));
      setIsComputingDuels(false);
    }
  }, [settings]);

  const { summaries, displayVariants, bestVariantByUnit } = duelData;

  // Variantes filtrées pour la vue Tier List
  const filteredVariants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayVariants.filter((v) => {
      const u = v.unit;
      if (selectedFaction !== 'all' && u.faction !== selectedFaction) return false;

      if (selectedArmours.size > 0) {
        if (!selectedArmours.has(u.armourType)) return false;
      } else if (!includeCommanders && isCommander(u)) {
        return false;
      }

      if (selectedUsages.size > 0) {
        const sum = summaries[v.variantId];
        if (!sum) return false;
        const matchesUsage = [...selectedUsages].some(
          (uk) => sum.anti.some((a) => a.key === uk) || sum.usagePct[uk] >= 75
        );
        if (!matchesUsage) return false;
      }

      if (
        q &&
        !matchesUnitSearch(u, q) &&
        !(v.wargearName && v.wargearName.toLowerCase().includes(q))
      ) {
        return false;
      }

      return true;
    });
  }, [
    displayVariants,
    selectedFaction,
    selectedArmours,
    includeCommanders,
    selectedUsages,
    searchQuery,
    summaries,
  ]);

  // Raccourcis clavier globaux : Échap ferme la fiche, ← / → navigue entre les unités, / focalise la recherche
  const navOrderIds = useMemo(
    () =>
      filteredVariants
        .slice()
        .sort((a, b) => (summaries[b.variantId]?.winRate || 0) - (summaries[a.variantId]?.winRate || 0))
        .map((v) => v.variantId),
    [filteredVariants, summaries]
  );

  const stepSelectedVariant = (delta: -1 | 1) => {
    if (!selectedVariantId || navOrderIds.length < 2) return;
    const idx = navOrderIds.indexOf(selectedVariantId);
    if (idx < 0) return;
    const nextIdx = (idx + delta + navOrderIds.length) % navOrderIds.length;
    setSelectedVariantId(navOrderIds[nextIdx]);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if (e.key === 'Escape' && selectedVariantId) {
        setSelectedVariantId(null);
        return;
      }
      if (inInput) return;

      if (e.key === '/') {
        const searchEl = document.querySelector<HTMLInputElement>('main input[type="text"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select();
        }
        return;
      }
      if (selectedVariantId && e.key === 'ArrowLeft') {
        e.preventDefault();
        stepSelectedVariant(-1);
      } else if (selectedVariantId && e.key === 'ArrowRight') {
        e.preventDefault();
        stepSelectedVariant(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedVariantId, navOrderIds]);

  const toggleArmour = (a: ArmourType) => {
    setSelectedArmours((prev) => {
      const next = new Set(prev);
      if (next.has(a)) next.delete(a);
      else next.add(a);
      return next;
    });
  };

  const toggleUsage = (uk: UsageKey) => {
    setSelectedUsages((prev) => {
      const next = new Set(prev);
      if (next.has(uk)) next.delete(uk);
      else next.add(uk);
      return next;
    });
  };

  const updateSettings = (patch: Partial<SimSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const clearAllFilters = () => {
    setSelectedFaction('all');
    setSelectedArmours(new Set());
    setSelectedUsages(new Set());
    setSearchQuery('');
  };

  const handleToggleSelectVariant = (variantId: string) => {
    setSelectedVariantId((prev) => {
      if (!prev) return variantId;
      if (prev === variantId) return null;
      if (settings.wargearMode !== 'all' && parseVariantId(prev).unitId === parseVariantId(variantId).unitId) {
        return null;
      }
      return variantId;
    });
  };

  // Ferme la fiche unité au clic à l'extérieur (dans le vide, hors tiroir, tuiles d'unité et options sticky)
  useEffect(() => {
    if (!selectedVariantId) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-unit-drawer="true"]')) return;
      if (target.closest('[data-unit-trigger="true"]')) return;
      if (target.closest('[data-keep-drawer="true"]')) return;
      setSelectedVariantId(null);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, [selectedVariantId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onScroll = () => setShowBackToTop(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleTogglePin = (variantId: string) => {
    setPinnedVariantId((prev) => (prev === variantId ? null : variantId));
  };

  const handleTestInDuelLab = (unitAId: string, wargearA = -1, unitBId?: string, wargearB = -1) => {
    setDuelLabUnits({ a: unitAId, wargearA, b: unitBId || null, wargearB });
    setSelectedVariantId(null);
    setActiveTab('duellab');
  };

  const handleLaunchArmyBattle = (compA: ArmyComposition, compB: ArmyComposition) => {
    setArmyBattleMatchup((prev) => ({ compA, compB, nonce: prev.nonce + 1 }));
    setSelectedVariantId(null);
    setActiveTab('battle');
  };

  return (
    <div
      id="top"
      data-faction={selectedFaction}
      className="relative min-h-screen flex flex-col bg-[#0A0A0B] text-[#E6E3DC]"
    >
      {/* Subtle Kronus dark iron texture + authentic crimson/faction radial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.09] bg-cover bg-center"
        style={{ backgroundImage: "url('./src/assets/images/dow4_metal_texture_1796894805703.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-500"
        style={{
          background:
            'radial-gradient(ellipse 85% 40% at 50% 0%, var(--hud-glow), transparent 70%)',
        }}
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'fr' ? 'en' : 'fr'))}
        settings={settings}
        isComputing={isComputingDuels}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1520px] flex-1 px-3 py-3.5 sm:px-5">
        {activeTab === 'tierlist' && (
          <div className="flex flex-col lg:flex-row gap-4 items-start">
            <SidebarFilters
              lang={lang}
              selectedFaction={selectedFaction}
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
            />

            <TierListView
              lang={lang}
              variants={filteredVariants}
              summaries={summaries}
              selectedFaction={selectedFaction}
              onSelectFaction={setSelectedFaction}
              selectedArmours={selectedArmours}
              onToggleArmour={toggleArmour}
              onClearArmours={() => setSelectedArmours(new Set())}
              includeCommanders={includeCommanders}
              onToggleCommanders={setIncludeCommanders}
              selectedUsages={selectedUsages}
              onToggleUsage={toggleUsage}
              onClearUsages={() => setSelectedUsages(new Set())}
              settings={settings}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              selectedVariantId={selectedVariantId}
              pinnedVariantId={pinnedVariantId}
              onSelectVariant={handleToggleSelectVariant}
              onTogglePin={handleTogglePin}
              onClearAllFilters={clearAllFilters}
            />
          </div>
        )}

        {activeTab === 'units' && (
          <UnitsDatabaseView
            lang={lang}
            units={DOW4_UNITS}
            summaries={summaries}
            bestVariantByUnit={bestVariantByUnit}
            settings={settings}
            onSelectVariant={handleToggleSelectVariant}
          />
        )}

        {activeTab === 'duellab' && (
          <DuelLabView
            key={`${duelLabUnits.a || ''}:${duelLabUnits.wargearA ?? -1}-${duelLabUnits.b || ''}:${duelLabUnits.wargearB ?? -1}`}
            lang={lang}
            units={DOW4_UNITS}
            settings={settings}
            initialUnitAId={duelLabUnits.a}
            initialWargearA={duelLabUnits.wargearA}
            initialUnitBId={duelLabUnits.b}
            initialWargearB={duelLabUnits.wargearB}
          />
        )}

        {activeTab === 'comps' && (
          <CompositionsView
            lang={lang}
            units={DOW4_UNITS}
            summaries={summaries}
            bestVariantByUnit={bestVariantByUnit}
            settings={settings}
            onUpdateSettings={updateSettings}
            onSelectVariant={handleToggleSelectVariant}
            onLaunchArmyBattle={handleLaunchArmyBattle}
          />
        )}

        {activeTab === 'battle' && (
          <ArmyBattleView
            key={armyBattleMatchup.nonce}
            lang={lang}
            units={DOW4_UNITS}
            summaries={summaries}
            bestVariantByUnit={bestVariantByUnit}
            settings={settings}
            initialCompA={armyBattleMatchup.compA}
            initialCompB={armyBattleMatchup.compB}
          />
        )}

        {activeTab === 'method' && <MethodologyView lang={lang} />}
      </main>

      <UnitDetailDrawer
        lang={lang}
        selectedVariantId={selectedVariantId}
        allUnits={DOW4_UNITS}
        summaries={summaries}
        bestVariantByUnit={bestVariantByUnit}
        settings={settings}
        pinnedVariantId={pinnedVariantId}
        onTogglePin={handleTogglePin}
        onClose={() => setSelectedVariantId(null)}
        onSelectVariant={setSelectedVariantId}
        onNavigatePrev={navOrderIds.length > 1 ? () => stepSelectedVariant(-1) : undefined}
        onNavigateNext={navOrderIds.length > 1 ? () => stepSelectedVariant(1) : undefined}
        onTestInDuelLab={handleTestInDuelLab}
      />

      {/* Floating HUD Back-to-Top button */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title={lang === 'fr' ? 'Remonter en haut' : 'Back to top'}
          aria-label={lang === 'fr' ? 'Remonter en haut' : 'Back to top'}
          className={`fixed bottom-4 z-30 border border-[#4A463E] bg-[#141415]/95 px-2.5 py-1.5 text-[#D8CEB8] shadow-[0_8px_22px_rgba(0,0,0,0.78)] hover:border-[#C5AC6B] hover:text-[#F5EFE2] hover:bg-[#1D1C1B] transition-all cursor-pointer flex items-center gap-1 text-xs font-semibold ${
            selectedVariantId ? 'right-4 sm:right-[506px]' : 'right-4'
          }`}
        >
          <ChevronUp className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{lang === 'fr' ? 'Haut' : 'Top'}</span>
        </button>
      )}

      <footer className="relative z-10 border-t border-[#252422] bg-[#080809]/95 py-4 px-4 text-center text-xs text-[#7D7971]">
        <div className="mx-auto max-w-4xl space-y-2">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-stone-400">
            <span>
              <kbd className="rounded-xs border border-[#343B49] bg-[#131720] px-1.5 py-0.5 font-mono-num text-[10px] text-[#E6C070]">
                /
              </kbd>{' '}
              {lang === 'fr' ? 'Rechercher' : 'Search'}
            </span>
            <span>
              <kbd className="rounded-xs border border-[#343B49] bg-[#131720] px-1.5 py-0.5 font-mono-num text-[10px] text-[#E6C070]">
                ←
              </kbd>{' '}
              <kbd className="rounded-xs border border-[#343B49] bg-[#131720] px-1.5 py-0.5 font-mono-num text-[10px] text-[#E6C070]">
                →
              </kbd>{' '}
              {lang === 'fr' ? 'Unité préc. / suiv.' : 'Prev / next unit'}
            </span>
            <span>
              <kbd className="rounded-xs border border-[#343B49] bg-[#131720] px-1.5 py-0.5 font-mono-num text-[10px] text-[#E6C070]">
                Échap
              </kbd>{' '}
              {lang === 'fr' ? 'Fermer la fiche' : 'Close panel'}
            </span>
          </div>
          <p className="text-stone-400">
            {lang === 'fr'
              ? 'Warhammer 40,000: Dawn of War IV · Tier List analytique & simulateur de duels (63 unités d’escarmouche).'
              : 'Warhammer 40,000: Dawn of War IV · Analytical unit tier list & duel simulator (63 skirmish units).'}
          </p>
          <p>
            {lang === 'fr'
              ? 'Projet de fan non officiel, non affilié à KING Art Games, Deep Silver ni Games Workshop.'
              : 'Unofficial fan project, not affiliated with KING Art Games, Deep Silver, or Games Workshop.'}
          </p>
        </div>
      </footer>
    </div>
  );
}

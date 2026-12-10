import { useEffect, useMemo, useState } from 'react';
import { DuelLabView } from './components/DuelLabView';
import { MethodologyView } from './components/MethodologyView';
import { SidebarFilters } from './components/SidebarFilters';
import { TierListView, type TierViewMode } from './components/TierListView';
import { TopBar, type AppTab } from './components/TopBar';
import { UnitDetailDrawer } from './components/UnitDetailDrawer';
import { UnitsDatabaseView } from './components/UnitsDatabaseView';
import { DOW4_UNITS } from './data/dow4Units';
import { DEFAULT_SETTINGS, computeAllDuels, isCommander } from './sim/dow4Sim';
import type { ArmourType, FactionId, Lang, SimSettings, UsageKey } from './types/dow4';

const STORAGE_KEY = 'dow4_tierlist_prefs_v1';

export default function App() {
  const [lang, setLang] = useState<Lang>('fr');
  const [activeTab, setActiveTab] = useState<AppTab>('tierlist');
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

  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [pinnedUnitId, setPinnedUnitId] = useState<string | null>(null);
  const [duelLabUnits, setDuelLabUnits] = useState<{ a: string | null; b: string | null }>({
    a: null,
    b: null,
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Run full pairwise Dawn of War IV duel simulation whenever settings change
  const summaries = useMemo(() => computeAllDuels(DOW4_UNITS, settings), [settings]);

  // Filtered units for Tier List view
  const filteredUnits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return DOW4_UNITS.filter((u) => {
      if (selectedFaction !== 'all' && u.faction !== selectedFaction) return false;

      if (selectedArmours.size > 0) {
        if (!selectedArmours.has(u.armourType)) return false;
      } else if (!includeCommanders && isCommander(u)) {
        return false;
      }

      if (selectedUsages.size > 0) {
        const sum = summaries[u.id];
        if (!sum) return false;
        const matchesUsage = [...selectedUsages].some(
          (uk) => sum.anti.some((a) => a.key === uk) || sum.usagePct[uk] >= 75
        );
        if (!matchesUsage) return false;
      }

      if (q && !u.name.toLowerCase().includes(q) && !u.role.toLowerCase().includes(q)) {
        return false;
      }

      return true;
    });
  }, [
    selectedFaction,
    selectedArmours,
    includeCommanders,
    selectedUsages,
    searchQuery,
    summaries,
  ]);

  const selectedUnit = useMemo(
    () => (selectedUnitId ? DOW4_UNITS.find((u) => u.id === selectedUnitId) || null : null),
    [selectedUnitId]
  );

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

  const handleTogglePin = (id: string) => {
    setPinnedUnitId((prev) => (prev === id ? null : id));
  };

  const handleTestInDuelLab = (unitAId: string, unitBId?: string) => {
    setDuelLabUnits({ a: unitAId, b: unitBId || null });
    setSelectedUnitId(null);
    setActiveTab('duellab');
  };

  return (
    <div id="top" className="relative min-h-screen flex flex-col bg-[#090B0E] text-stone-100">
      {/* Subtle Kronus gunmetal armor plate texture + Blood Ravens crimson vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.11] bg-cover bg-center"
        style={{ backgroundImage: "url('./src/assets/images/dow4_metal_texture_1796894805703.jpg')" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 42% at 50% 0%, rgba(145, 28, 24, 0.17), transparent 72%)',
        }}
      />

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'fr' ? 'en' : 'fr'))}
      />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">
        {activeTab === 'tierlist' && (
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <SidebarFilters
              lang={lang}
              selectedFaction={selectedFaction}
              onSelectFaction={setSelectedFaction}
              selectedArmours={selectedArmours}
              onToggleArmour={toggleArmour}
              onClearArmours={() => setSelectedArmours(new Set())}
              includeCommanders={includeCommanders}
              onToggleCommanders={setIncludeCommanders}
              selectedUsages={selectedUsages}
              onToggleUsage={toggleUsage}
              settings={settings}
              onUpdateSettings={updateSettings}
              onResetSettings={() => setSettings(DEFAULT_SETTINGS)}
            />

            <TierListView
              lang={lang}
              units={filteredUnits}
              summaries={summaries}
              selectedFaction={selectedFaction}
              settings={settings}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              selectedUnitId={selectedUnitId}
              pinnedUnitId={pinnedUnitId}
              onSelectUnit={setSelectedUnitId}
              onClearAllFilters={clearAllFilters}
            />
          </div>
        )}

        {activeTab === 'units' && (
          <UnitsDatabaseView
            lang={lang}
            units={DOW4_UNITS}
            summaries={summaries}
            settings={settings}
            onSelectUnit={setSelectedUnitId}
          />
        )}

        {activeTab === 'duellab' && (
          <DuelLabView
            key={`${duelLabUnits.a || ''}-${duelLabUnits.b || ''}`}
            lang={lang}
            units={DOW4_UNITS}
            settings={settings}
            initialUnitAId={duelLabUnits.a}
            initialUnitBId={duelLabUnits.b}
          />
        )}

        {activeTab === 'method' && <MethodologyView lang={lang} />}
      </main>

      <UnitDetailDrawer
        lang={lang}
        unit={selectedUnit}
        allUnits={DOW4_UNITS}
        summaries={summaries}
        settings={settings}
        pinnedUnitId={pinnedUnitId}
        onTogglePin={handleTogglePin}
        onClose={() => setSelectedUnitId(null)}
        onSelectUnit={setSelectedUnitId}
        onTestInDuelLab={handleTestInDuelLab}
      />

      <footer className="relative z-10 border-t border-[#2A241A] bg-[#07090C]/95 py-6 px-4 text-center text-xs text-stone-500">
        <div className="mx-auto max-w-4xl space-y-1.5">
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

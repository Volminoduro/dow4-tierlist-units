import { COPY } from '../data/i18n';
import type { Lang, SimSettings } from '../types/dow4';
import { GameSprite } from './RoleIcon';

export type AppTab = 'tierlist' | 'units' | 'duellab' | 'comps' | 'battle' | 'method';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  lang: Lang;
  onToggleLang: () => void;
  settings: SimSettings;
}

export function TopBar({ activeTab, onSelectTab, lang, onToggleLang, settings }: TopBarProps) {
  const c = COPY[lang];
  const tabs: Array<{ id: AppTab; label: string }> = [
    { id: 'tierlist', label: c.navTierList },
    { id: 'units', label: c.navUnits },
    { id: 'duellab', label: c.navDuelLab },
    { id: 'comps', label: c.navComps },
    { id: 'battle', label: c.navBattle },
    { id: 'method', label: c.navMethod },
  ];

  const modeBadge =
    settings.mode === 'pop'
      ? `POP ${settings.popCap}`
      : lang === 'fr'
        ? 'COÛT ÉGAL'
        : 'EQ. COST';

  const wgBadge =
    settings.wargearMode === 'base'
      ? c.wargearBase
      : settings.wargearMode === 'best'
        ? c.wargearBest
        : c.wargearAll;

  return (
    <header className="sticky top-0 z-30 border-b border-[#3D311E]/90 bg-[#0A0C11]/95 backdrop-blur-md shadow-[0_8px_28px_rgba(0,0,0,0.72)]">
      {/* Subtle top brass hairline like DoW4 HUD command bar */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(140,29,24,0.65) 18%, var(--hud-accent) 50%, rgba(140,29,24,0.65) 82%, transparent 100%)',
        }}
      />

      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 sm:gap-6 px-4 py-3 sm:px-6">
        {/* Zone 1: Brand wordmark + Skirmish reference badge */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('tierlist');
          }}
          className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-extrabold tracking-wider text-[#E6C070] whitespace-nowrap shrink-0 hover:text-[#F5DA9A] transition-colors"
        >
          <span
            aria-hidden="true"
            className="dow-chamfer-sm inline-flex items-center justify-center w-7 h-7 bg-gradient-to-b from-[#2A1713] to-[#120D0D] border border-[#6E542B] text-[#F0CA73]"
          >
            <GameSprite spriteId="u12" className="w-4 h-4" />
          </span>
          <span>{c.brand}</span>
          <span className="hidden lg:inline-block dow-chamfer-sm border border-[#5A4728] bg-[#1B160D] px-2 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#E6C070]">
            {lang === 'fr' ? 'Escarmouche' : 'Skirmish'}
          </span>
        </a>

        {/* Zone 2: Tactical Navigation Tabs */}
        <nav className="flex items-center gap-4 sm:gap-6 overflow-x-auto" aria-label="Navigation principale">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative py-1 text-xs sm:text-sm font-semibold tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#F5DA9A]' : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {tab.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[13px] h-[2px] shadow-[0_0_10px_var(--hud-accent)]"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(168,36,26,0.9), var(--hud-accent), rgba(168,36,26,0.9))',
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Live HUD Telemetry Readout + Language Switcher */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('tierlist')}
            title={
              lang === 'fr'
                ? 'Paramètres actifs de simulation (cliquer pour ajuster dans Tier List)'
                : 'Active simulation parameters (click to adjust in Tier List)'
            }
            className="hidden xl:inline-flex items-center gap-2 dow-subpanel rounded-sm px-2.5 py-1 text-[11px] font-mono-num text-stone-300 hover:border-[#6E542B] transition-colors cursor-pointer"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            <span className="text-[#F0CA73] font-semibold">{modeBadge}</span>
            <span className="text-stone-600">·</span>
            <span className="text-stone-300">WG: {wgBadge}</span>
            {settings.useFactionTechs && (
              <>
                <span className="text-stone-600">·</span>
                <span className="text-emerald-300 font-semibold">TECHS</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="dow-chamfer-sm border border-[#4D3F27] bg-[#151821] px-3 py-1.5 font-mono-num text-xs font-semibold text-[#E6C070] hover:border-[#C99B3B] hover:bg-[#1E222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
          >
            {lang === 'fr' ? 'FR · EN' : 'EN · FR'}
          </button>
        </div>
      </div>
    </header>
  );
}

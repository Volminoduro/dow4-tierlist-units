import { getVeterancySprite } from '../data/dow4Assets';
import { FACTION_TECHS } from '../data/dow4Techs';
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
  isComputing?: boolean;
}

export function TopBar({
  activeTab,
  onSelectTab,
  lang,
  onToggleLang,
  settings,
  isComputing = false,
}: TopBarProps) {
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
    lang === 'fr'
      ? `PPCM · ${settings.popCap}${settings.includeReinforce ? ' · RF' : ''}`
      : `LCM · ${settings.popCap}${settings.includeReinforce ? ' · RF' : ''}`;

  const wgBadge =
    settings.wargearMode === 'base'
      ? c.wargearBase
      : settings.wargearMode === 'best'
        ? c.wargearBest
        : c.wargearAll;

  return (
    <header className="sticky top-0 z-30 border-b border-[#2D2C2A] bg-[#0C0C0D]/96 backdrop-blur-md shadow-[0_6px_22px_rgba(0,0,0,0.78)]">
      <div className="mx-auto flex max-w-[1520px] items-center justify-between gap-3 sm:gap-5 px-3 sm:px-5 h-[46px]">
        {/* Zone 1: Brand wordmark + Skirmish reference badge */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('tierlist');
          }}
          className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-bold tracking-wider text-[#ECE7DC] whitespace-nowrap shrink-0 hover:text-[#C5AC6B] transition-colors"
        >
          <span
            aria-hidden="true"
            className="dow-chamfer-sm inline-flex items-center justify-center w-6 h-6 bg-[#181211] border border-[#5B352C] text-[#C5AC6B]"
          >
            <GameSprite spriteId="u12" className="w-3.5 h-3.5" />
          </span>
          <span>{c.brand}</span>
          <span className="hidden xl:inline-block border border-[#3B3935] bg-[#161617] px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#C5AC6B]">
            {lang === 'fr' ? 'Escarmouche' : 'Skirmish'}
          </span>
        </a>

        {/* Zone 2: DoW4 Menu-style Navigation Tabs (crimson active tab glow like in-game menu) */}
        <nav className="flex items-stretch h-full gap-0.5 sm:gap-1 overflow-x-auto" aria-label="Navigation principale">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative px-2.5 sm:px-3.5 text-xs font-semibold uppercase tracking-wider whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center ${
                  active
                    ? 'text-[#F5EFE6] bg-gradient-to-b from-[#7E1B16]/45 via-[#5E1410]/35 to-[#2D0C0A]/30'
                    : 'text-[#A6A298] hover:text-[#ECE7DC] hover:bg-[#19191A]'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#C43025] shadow-[0_0_8px_rgba(196,48,37,0.8)]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Live HUD Telemetry Readout + Language Switcher */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('tierlist')}
            title={
              lang === 'fr'
                ? 'Paramètres actifs de simulation (cliquer pour ajuster dans Tier List)'
                : 'Active simulation parameters (click to adjust in Tier List)'
            }
            className="hidden lg:inline-flex items-center gap-1.5 dow-subpanel px-2 py-1 text-[11px] font-mono-num text-[#B5B1A8] hover:border-[#524E46] transition-colors cursor-pointer"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                isComputing
                  ? 'bg-[#E6B84C] shadow-[0_0_6px_#E6B84C] animate-pulse'
                  : 'bg-[#39D98A] shadow-[0_0_5px_#39D98A]'
              }`}
            />
            <span className="text-[#E6DEC8] font-semibold">{modeBadge}</span>
            <span className="text-[#4B4944]">·</span>
            <span>WG: {wgBadge}</span>
            {settings.veterancyLevel > 0 && (
              <>
                <span className="text-[#4B4944]">·</span>
                <span className="inline-flex items-center gap-1 text-[#E6DEC8] font-semibold">
                  {getVeterancySprite(settings.veterancyLevel) && (
                    <GameSprite spriteId={getVeterancySprite(settings.veterancyLevel)!} className="w-3 h-3" />
                  )}
                  <span>XP {settings.veterancyLevel}</span>
                </span>
              </>
            )}
            {settings.useFactionTechs && (
              <>
                <span className="text-[#4B4944]">·</span>
                <span className="text-[#39D98A] font-semibold">
                  {(settings.disabledTechIds?.length ?? 0) === 0
                    ? 'TECHS MAX'
                    : `TECHS ${FACTION_TECHS.length - settings.disabledTechIds.length}/${FACTION_TECHS.length}`}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLang}
            className="border border-[#3D3B37] bg-[#161617] px-2.5 py-1 font-mono-num text-[11px] font-semibold text-[#D6D0C4] hover:border-[#C5AC6B] hover:text-[#F2EAD8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
          >
            {lang === 'fr' ? 'FR · EN' : 'EN · FR'}
          </button>
        </div>
      </div>
    </header>
  );
}

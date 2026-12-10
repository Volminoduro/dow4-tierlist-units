import { COPY } from '../data/i18n';
import type { Lang } from '../types/dow4';

export type AppTab = 'tierlist' | 'units' | 'duellab' | 'comps' | 'battle' | 'method';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  lang: Lang;
  onToggleLang: () => void;
}

export function TopBar({ activeTab, onSelectTab, lang, onToggleLang }: TopBarProps) {
  const c = COPY[lang];
  const tabs: Array<{ id: AppTab; label: string }> = [
    { id: 'tierlist', label: c.navTierList },
    { id: 'units', label: c.navUnits },
    { id: 'duellab', label: c.navDuelLab },
    { id: 'comps', label: c.navComps },
    { id: 'battle', label: c.navBattle },
    { id: 'method', label: c.navMethod },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[#3A2F1E]/80 bg-[#0B0D12]/95 backdrop-blur-md shadow-[0_6px_24px_rgba(0,0,0,0.65)]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Single-line Brand wordmark + Skirmish reference badge */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('tierlist');
          }}
          className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-wider text-[#E6C070] whitespace-nowrap shrink-0 hover:text-[#F5DA9A] transition-colors"
        >
          <span>{c.brand}</span>
          <span className="hidden md:inline-block rounded-xs border border-[#5A4728] bg-[#1B160D] px-1.5 py-0.5 font-sans text-[10px] font-semibold uppercase tracking-wider text-[#E6C070]">
            {lang === 'fr' ? 'Escarmouche' : 'Skirmish'}
          </span>
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="flex items-center gap-5 sm:gap-7 overflow-x-auto" aria-label="Navigation principale">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active ? 'text-[#F0CA73]' : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute inset-x-0 -bottom-[14px] h-[2px] bg-gradient-to-r from-red-700 via-[#D4A853] to-red-700" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Language switcher) */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="dow-chamfer-sm border border-[#4D3F27] bg-[#151821] px-3.5 py-1.5 font-mono-num text-xs font-semibold text-[#E6C070] hover:border-[#C99B3B] hover:bg-[#1E222D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={lang === 'fr' ? 'Switch to English' : 'Passer en français'}
          >
            {lang === 'fr' ? 'FR · EN' : 'EN · FR'}
          </button>
        </div>
      </div>
    </header>
  );
}

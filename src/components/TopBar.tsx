import { Play, RefreshCw, Square } from 'lucide-react';
import { COPY } from '../data/i18n';
import {
  type CompsOptimizerController,
  type DeepenMode,
  formatLoopClock,
} from '../hooks/useCompsOptimizer';
import type { Lang } from '../types/dow4';
import { GameSprite } from './RoleIcon';

export type AppTab = 'tierlist' | 'duellab' | 'comps' | 'battle' | 'method';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  lang: Lang;
  onToggleLang: () => void;
  compsOptimizer: CompsOptimizerController;
}

export function TopBar({
  activeTab,
  onSelectTab,
  lang,
  onToggleLang,
  compsOptimizer,
}: TopBarProps) {
  const c = COPY[lang];
  const tabs: Array<{ id: AppTab; label: string }> = [
    { id: 'tierlist', label: c.navTierList },
    { id: 'duellab', label: c.navDuelLab },
    { id: 'comps', label: c.navComps },
    { id: 'battle', label: c.navBattle },
    { id: 'method', label: c.navMethod },
  ];

  const {
    deepenMode,
    setDeepenMode,
    deepenRunning,
    loopAddedGens,
    loopElapsedMs,
    remainingMs,
    snapshot,
    startDeepen,
    stopDeepen,
  } = compsOptimizer;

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

        {/* Zone 3: Contrôle réduit de génération en boucle (persistant entre les onglets) + Langue */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className={`hidden md:inline-flex items-center gap-1 rounded-xs border px-1.5 py-0.5 text-[11px] font-mono-num transition-colors ${
              deepenRunning
                ? 'border-[#C5AC6B]/70 bg-[#221D11]'
                : 'border-[#2E2D2A] bg-[#141416]'
            }`}
            title={
              lang === 'fr'
                ? 'Approfondissement Elo des compositions en boucle (persiste lors des changements d’onglet)'
                : 'Background compositions Elo deepening loop (persists across tabs)'
            }
          >
            {deepenRunning ? (
              <>
                <button
                  type="button"
                  onClick={() => onSelectTab('comps')}
                  title={
                    lang === 'fr'
                      ? 'Voir le classement Elo des compositions en direct'
                      : 'View live compositions Elo leaderboard'
                  }
                  className="inline-flex items-center gap-1.5 px-1 text-[#F0CA73] hover:text-[#FFF0C2] cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 animate-spin shrink-0" />
                  <span className="font-semibold">+{loopAddedGens}</span>
                  <span className="text-stone-500">·</span>
                  <span className="text-[#E6DEC8]">
                    {remainingMs !== null ? formatLoopClock(remainingMs) : formatLoopClock(loopElapsedMs)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={stopDeepen}
                  title={lang === 'fr' ? 'Arrêter la boucle' : 'Stop loop'}
                  className="inline-flex items-center gap-1 rounded-xs bg-gradient-to-b from-[#D44A4A] to-[#982525] px-1.5 py-0.5 text-[10px] font-semibold text-white hover:brightness-110 cursor-pointer"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span className="hidden xl:inline">{lang === 'fr' ? 'Stop' : 'Stop'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onSelectTab('comps')}
                  title={
                    snapshot
                      ? lang === 'fr'
                        ? `${snapshot.generationsRun} générations calculées — ouvrir Compositions`
                        : `${snapshot.generationsRun} generations computed — open Compositions`
                      : lang === 'fr'
                        ? 'Ouvrir Compositions'
                        : 'Open Compositions'
                  }
                  className="px-1 text-[10px] font-semibold uppercase tracking-wider text-stone-400 hover:text-[#F0CA73] cursor-pointer"
                >
                  {snapshot ? `${snapshot.generationsRun}g` : 'Elo'}
                </button>
                <select
                  value={deepenMode}
                  onChange={(e) => setDeepenMode(e.target.value as DeepenMode)}
                  aria-label={lang === 'fr' ? 'Durée de la boucle Elo' : 'Elo loop duration'}
                  className="rounded-xs border border-[#32302C] bg-[#0B0C0F] px-1 py-0.5 text-[10.5px] font-mono-num text-[#E6D096] focus:outline-none"
                >
                  <option value="infinite">∞</option>
                  <option value="30s">30s</option>
                  <option value="120s">2m</option>
                  <option value="300s">5m</option>
                  <option value="once">+3g</option>
                </select>
                <button
                  type="button"
                  onClick={startDeepen}
                  title={
                    deepenMode === 'once'
                      ? lang === 'fr'
                        ? 'Approfondir (+3 générations)'
                        : 'Deepen (+3 generations)'
                      : lang === 'fr'
                        ? 'Lancer la génération en boucle en arrière-plan'
                        : 'Start background loop generation'
                  }
                  className="inline-flex items-center gap-1 rounded-xs bg-gradient-to-b from-[#DFB763] to-[#A67E32] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#090B0E] hover:brightness-110 cursor-pointer"
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span className="hidden xl:inline">
                    {deepenMode === 'once' ? '+3g' : lang === 'fr' ? 'Boucle' : 'Loop'}
                  </span>
                </button>
              </>
            )}
          </div>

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

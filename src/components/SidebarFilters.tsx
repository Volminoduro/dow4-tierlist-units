import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { getVeterancySprite } from '../data/dow4Assets';
import { FACTIONS } from '../data/dow4Metadata';
import { FACTION_TECHS } from '../data/dow4Techs';
import { COPY } from '../data/i18n';
import type { FactionId, Lang, SimSettings, WargearDisplayMode } from '../types/dow4';
import { GameSprite, TechIcon } from './RoleIcon';

interface SidebarFiltersProps {
  lang: Lang;
  selectedFaction: FactionId | 'all';
  settings: SimSettings;
  onUpdateSettings: (patch: Partial<SimSettings>) => void;
  onResetSettings: () => void;
}

export function SidebarFilters({
  lang,
  selectedFaction,
  settings,
  onUpdateSettings,
  onResetSettings,
}: SidebarFiltersProps) {
  const c = COPY[lang];

  return (
    <aside
      data-keep-drawer="true"
      aria-label={lang === 'fr' ? 'Options de simulation' : 'Simulation options'}
      className="w-full lg:w-[244px] shrink-0 lg:sticky lg:top-[56px] lg:max-h-[calc(100vh-66px)] lg:overflow-y-auto lg:pr-0.5 space-y-2.5"
    >
      {/* Simulation Mode: Population Cap vs Equal Cost */}
      <section className="dow-panel rounded-xs p-3">
        <h2 className="font-display text-xs font-bold tracking-wider text-[#C5AC6B] uppercase flex items-center gap-1.5 mb-2 pb-1.5 border-b border-[#272624]">
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#A89259]" />
          <span>{c.duelModeTitle}</span>
        </h2>
        <div className="dow-subpanel grid grid-cols-2 gap-1 p-0.5 rounded-xs">
          <button
            type="button"
            onClick={() => onUpdateSettings({ mode: 'pop' })}
            className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
              settings.mode === 'pop'
                ? 'dow-pill-crimson'
                : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
            }`}
          >
            {c.modePop}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ mode: 'cost' })}
            className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
              settings.mode === 'cost'
                ? 'dow-pill-crimson'
                : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
            }`}
          >
            {c.modeCost}
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-[#949088]">
          {settings.mode === 'cost' ? c.modeCostDesc : `${c.modePopDesc} (${settings.popCap} pop)`}
        </p>
        {settings.mode === 'cost' &&
          settings.necronPopFallback &&
          (selectedFaction === 'all' || selectedFaction === 'necrons') && (
            <p className="mt-1.5 rounded-xs border border-[#5B4D2E]/80 bg-[#1A1710] px-2 py-1 text-[10px] leading-snug text-[#D8C58E]">
              {c.necronFallbackNote}
            </p>
          )}
      </section>

      {/* Wargear / Equipment Display Mode */}
      <section className="dow-panel rounded-xs p-3">
        <h2 className="font-display text-xs font-bold tracking-wider text-[#C5AC6B] uppercase mb-2 pb-1.5 border-b border-[#272624]">
          {c.wargearModeTitle}
        </h2>
        <div className="dow-subpanel grid grid-cols-3 gap-1 p-0.5 rounded-xs">
          {(
            [
              ['base', c.wargearBase],
              ['best', c.wargearBest],
              ['all', c.wargearAll],
            ] as Array<[WargearDisplayMode, string]>
          ).map(([modeKey, lbl]) => (
            <button
              key={modeKey}
              type="button"
              onClick={() => onUpdateSettings({ wargearMode: modeKey })}
              className={`px-1.5 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                settings.wargearMode === modeKey
                  ? 'dow-pill-active'
                  : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-[#949088]">
          {settings.wargearMode === 'base'
            ? c.wargearBaseDesc
            : settings.wargearMode === 'best'
              ? c.wargearBestDesc
              : c.wargearAllDesc}
        </p>
      </section>

      {/* Veterancy / XP Level (0 to 10) */}
      <section className="dow-panel rounded-xs p-3">
        <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-[#272624]">
          <h2 className="font-display text-xs font-bold tracking-wider text-[#C5AC6B] uppercase">
            {lang === 'fr' ? 'Vétérance (XP)' : 'Veterancy (XP)'}
          </h2>
          <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-bold text-[#ECE7DC]">
            {getVeterancySprite(settings.veterancyLevel) && (
              <GameSprite spriteId={getVeterancySprite(settings.veterancyLevel)!} className="w-3.5 h-3.5" />
            )}
            <span>
              {lang === 'fr' ? `Niv. ${settings.veterancyLevel}` : `Lv. ${settings.veterancyLevel}`}
            </span>
          </span>
        </div>

        <div className="dow-subpanel grid grid-cols-4 gap-1 p-0.5 rounded-xs mb-2">
          {([0, 3, 6, 10] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => onUpdateSettings({ veterancyLevel: lvl })}
              className={`inline-flex items-center justify-center gap-1 py-1 text-[11px] font-mono-num font-semibold rounded-xs transition-colors cursor-pointer ${
                settings.veterancyLevel === lvl
                  ? 'dow-pill-active'
                  : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
              }`}
            >
              {getVeterancySprite(lvl) && (
                <GameSprite spriteId={getVeterancySprite(lvl)!} className="w-3 h-3" />
              )}
              <span>{lvl}</span>
            </button>
          ))}
        </div>

        <input
          type="range"
          min={0}
          max={10}
          step={1}
          value={settings.veterancyLevel}
          onChange={(e) => onUpdateSettings({ veterancyLevel: Number(e.target.value) })}
          aria-label={lang === 'fr' ? 'Niveau de vétérance' : 'Veterancy level'}
          className="w-full accent-[#C5AC6B]"
        />

        <div className="mt-1.5 space-y-1 text-[10.5px] leading-snug">
          <div className="flex items-center justify-between gap-2 text-[#949088]">
            <span>{lang === 'fr' ? 'Toutes factions' : 'All factions'}</span>
            <span
              className={`font-mono-num font-semibold shrink-0 ${
                settings.veterancyLevel > 0 ? 'text-[#6CC7E3]' : 'text-[#706C64]'
              }`}
            >
              {settings.veterancyLevel > 0
                ? `+${settings.veterancyLevel * 10}% ${lang === 'fr' ? 'PV' : 'HP'}`
                : lang === 'fr'
                  ? '0% PV (max +100%)'
                  : '0% HP (max +100%)'}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[#949088]">
            <span className="inline-flex items-center gap-1 min-w-0">
              <img
                src={FACTIONS['space-marines'].crestPath}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-3 h-3 object-contain shrink-0"
              />
              <span className="truncate">Space Marines</span>
            </span>
            <span
              className={`font-mono-num font-semibold shrink-0 ${
                settings.veterancyLevel > 0 ? 'text-[#C5AC6B]' : 'text-[#706C64]'
              }`}
            >
              {settings.veterancyLevel > 0 ? `+${settings.veterancyLevel * 5}% DPS` : '0% DPS (max +50%)'}
            </span>
          </div>
        </div>
      </section>

      {/* Technologies (Aucune vs Techs max) */}
      <section className="dow-panel rounded-xs p-3">
        {(() => {
          const visibleTechs = FACTION_TECHS.filter(
            (t) => selectedFaction === 'all' || t.faction === selectedFaction
          );
          const disabledSet = new Set(settings.disabledTechIds || []);
          const activeCount = settings.useFactionTechs
            ? visibleTechs.filter((t) => !disabledSet.has(t.id)).length
            : 0;
          return (
            <>
              <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-[#272624]">
                <h2 className="font-display text-xs font-bold tracking-wider text-[#C5AC6B] uppercase">
                  {lang === 'fr' ? 'Technologies' : 'Technologies'}
                </h2>
                <span
                  className={`font-mono-num text-[10.5px] font-semibold ${
                    settings.useFactionTechs ? 'text-[#39D98A]' : 'text-[#78746C]'
                  }`}
                >
                  {activeCount}/{visibleTechs.length}
                </span>
              </div>

              <div className="dow-subpanel grid grid-cols-2 gap-1 p-0.5 rounded-xs">
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ useFactionTechs: false })}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                    !settings.useFactionTechs
                      ? 'dow-pill-active'
                      : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
                  }`}
                >
                  {lang === 'fr' ? 'Aucune' : 'None'}
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ useFactionTechs: true, disabledTechIds: [] })}
                  className={`px-2 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap cursor-pointer ${
                    settings.useFactionTechs
                      ? 'dow-pill-active'
                      : 'border border-transparent text-[#9D9990] hover:text-[#ECE7DC]'
                  }`}
                >
                  {lang === 'fr' ? 'Techs max' : 'Max Techs'}
                </button>
              </div>

              <p className="mt-1.5 text-[10.5px] leading-snug text-[#949088]">
                {settings.useFactionTechs
                  ? lang === 'fr'
                    ? 'Toutes les recherches de combat actives (0 coût) : +PV, +armure, +DPS, +PA, −coût, XP départ.'
                    : 'All combat researches active (0 cost): +HP, +armour, +DPS, +AP, −cost, starting XP.'
                  : lang === 'fr'
                    ? 'Aucune recherche de bâtiment appliquée (escouades sans techno).'
                    : 'No building research applied (base/wargear stats only).'}
              </p>

              {settings.useFactionTechs && (
                <details className="mt-2 rounded-xs border border-[#2C2A27] bg-[#09090A]">
                  <summary className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#C5AC6B] cursor-pointer select-none hover:text-[#EFE7D4]">
                    {lang === 'fr'
                      ? `Détail des recherches (${activeCount}/${visibleTechs.length})`
                      : `Research details (${activeCount}/${visibleTechs.length})`}
                  </summary>
                  <div className="border-t border-[#232220] p-1.5 max-h-72 overflow-y-auto space-y-1">
                    {visibleTechs.map((tech) => {
                      const disabled = disabledSet.has(tech.id);
                      const fm = FACTIONS[tech.faction];
                      const factionName = lang === 'fr' ? fm.nameFr : fm.nameEn;
                      return (
                        <label
                          key={tech.id}
                          title={`${factionName} · ${tech.building} (${tech.researchTimeSec}s) — ${lang === 'fr' ? tech.descFr : tech.descEn}`}
                          className={`flex items-center gap-2 rounded-xs px-1.5 py-1 cursor-pointer transition-colors hover:bg-[#161618] ${
                            disabled ? 'opacity-50' : ''
                          }`}
                        >
                          <TechIcon
                            tech={tech}
                            lang={lang}
                            className={`w-8 h-8 rounded-xs border ${
                              disabled
                                ? 'border-[#2D2C29] grayscale'
                                : 'border-[#4A4436]'
                            }`}
                          />
                          <span className="flex-1 min-w-0 leading-tight">
                            <span
                              className={`block text-[11px] font-medium ${
                                disabled ? 'text-[#8C8880] line-through' : 'text-[#ECE7DC]'
                              }`}
                            >
                              {lang === 'fr' ? tech.nameFr : tech.nameEn}
                            </span>
                            <span className="block text-[9.5px] text-[#8E8A82] truncate">
                              {tech.building}
                            </span>
                          </span>
                          <input
                            type="checkbox"
                            checked={!disabled}
                            onChange={(e) => {
                              const prev = new Set(settings.disabledTechIds || []);
                              if (e.target.checked) prev.delete(tech.id);
                              else prev.add(tech.id);
                              onUpdateSettings({ disabledTechIds: [...prev] });
                            }}
                            className="accent-[#C5AC6B] shrink-0"
                          />
                        </label>
                      );
                    })}
                  </div>
                </details>
              )}
            </>
          );
        })()}
      </section>

      {/* Advanced Settings */}
      <details className="group dow-panel rounded-xs">
        <summary className="flex items-center justify-between px-3 py-2.5 text-xs font-semibold tracking-wider uppercase text-[#CBC6BC] cursor-pointer select-none hover:text-[#E8DFC5]">
          <span className="font-display text-xs">{c.advancedSettings}</span>
          <ChevronDown className="w-3.5 h-3.5 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-[#272624] px-3 py-3 space-y-3 text-[11px]">
          {/* Power Weight */}
          <div>
            <div className="flex justify-between text-[#C5C1B8] mb-1">
              <span>{c.powerWeightLabel}</span>
              <span className="font-mono-num text-[#C5AC6B] font-semibold">{settings.powerWeight}</span>
            </div>
            <input
              type="range"
              min={8}
              max={25}
              step={1}
              value={settings.powerWeight}
              onChange={(e) => onUpdateSettings({ powerWeight: Number(e.target.value) })}
              className="w-full accent-[#C5AC6B]"
            />
          </div>

          {/* Dominion Weight */}
          <div>
            <div className="flex justify-between text-[#C5C1B8] mb-1">
              <span>{c.dominionWeightLabel}</span>
              <span className="font-mono-num text-[#C5AC6B] font-semibold">{settings.dominionWeight}</span>
            </div>
            <input
              type="range"
              min={12}
              max={30}
              step={1}
              value={settings.dominionWeight}
              onChange={(e) => onUpdateSettings({ dominionWeight: Number(e.target.value) })}
              className="w-full accent-[#C5AC6B]"
            />
          </div>

          {/* Upkeep horizon */}
          <div>
            <div className="flex justify-between text-[#C5C1B8] mb-1">
              <span>{c.upkeepMinutesLabel}</span>
              <span className="font-mono-num text-[#C5AC6B] font-semibold">{settings.upkeepMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={settings.upkeepMinutes}
              onChange={(e) => onUpdateSettings({ upkeepMinutes: Number(e.target.value) })}
              className="w-full accent-[#C5AC6B]"
            />
          </div>

          {/* Population Cap */}
          <div>
            <label className="block text-[#C5C1B8] mb-1">{c.popCapLabel}</label>
            <div className="dow-subpanel grid grid-cols-2 gap-1 p-0.5 rounded-xs">
              <button
                type="button"
                onClick={() => onUpdateSettings({ popCap: 200 })}
                className={`py-1 rounded-xs font-mono-num text-[11px] cursor-pointer ${
                  settings.popCap === 200
                    ? 'dow-pill-active font-semibold'
                    : 'border border-transparent text-[#8F8B83] hover:text-[#ECE7DC]'
                }`}
              >
                200 (1v1/2v2)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ popCap: 180 })}
                className={`py-1 rounded-xs font-mono-num text-[11px] cursor-pointer ${
                  settings.popCap === 180
                    ? 'dow-pill-active font-semibold'
                    : 'border border-transparent text-[#8F8B83] hover:text-[#ECE7DC]'
                }`}
              >
                180 (3v3)
              </button>
            </div>
          </div>

          {/* Scope */}
          <div>
            <label className="block text-[#C5C1B8] mb-1">{c.scopeLabel}</label>
            <select
              value={settings.scope}
              onChange={(e) => onUpdateSettings({ scope: e.target.value as 'all' | 'armour' })}
              className="w-full rounded-xs border border-[#32302D] bg-[#09090A] px-2 py-1 text-[11px] text-[#E6E3DC]"
            >
              <option value="all">{c.scopeAll}</option>
              <option value="armour">{c.scopeArmour}</option>
            </select>
          </div>

          {/* Toggles */}
          <div className="space-y-1.5 pt-0.5">
            <label className="flex items-center gap-2 text-[#C5C1B8] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useCover}
                onChange={(e) => onUpdateSettings({ useCover: e.target.checked })}
                className="accent-[#C5AC6B]"
              />
              <span>{c.useCoverLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-[#C5C1B8] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useFactionPassives}
                onChange={(e) => onUpdateSettings({ useFactionPassives: e.target.checked })}
                className="accent-[#C5AC6B]"
              />
              <span>{c.usePassivesLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-[#C5C1B8] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.includeReinforce}
                onChange={(e) => onUpdateSettings({ includeReinforce: e.target.checked })}
                className="accent-[#C5AC6B]"
              />
              <span>{c.includeReinforceLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-[#C5C1B8] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.necronPopFallback}
                onChange={(e) => onUpdateSettings({ necronPopFallback: e.target.checked })}
                className="accent-[#C5AC6B]"
              />
              <span>{c.necronPopFallbackLabel}</span>
            </label>
          </div>

          <button
            type="button"
            onClick={onResetSettings}
            className="w-full flex items-center justify-center gap-1.5 rounded-xs border border-[#3B3833] bg-[#161617] py-1.5 text-[11px] font-medium text-[#CBC6BC] hover:border-[#C5AC6B] hover:text-[#F2EAD8] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{c.resetBtn}</span>
          </button>
        </div>
      </details>
    </aside>
  );
}

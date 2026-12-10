import { ChevronDown, RotateCcw } from 'lucide-react';
import {
  ARMOUR_TYPES,
  FACTIONS,
  FACTION_ORDER,
  USAGE_KEYS,
  USAGE_META,
  labelArmour,
} from '../data/dow4Metadata';
import { FACTION_TECHS } from '../data/dow4Techs';
import { COPY } from '../data/i18n';
import type { ArmourType, FactionId, Lang, SimSettings, UsageKey, WargearDisplayMode } from '../types/dow4';

interface SidebarFiltersProps {
  lang: Lang;
  selectedFaction: FactionId | 'all';
  onSelectFaction: (f: FactionId | 'all') => void;
  selectedArmours: Set<ArmourType>;
  onToggleArmour: (a: ArmourType) => void;
  onClearArmours: () => void;
  includeCommanders: boolean;
  onToggleCommanders: (v: boolean) => void;
  selectedUsages: Set<UsageKey>;
  onToggleUsage: (u: UsageKey) => void;
  settings: SimSettings;
  onUpdateSettings: (patch: Partial<SimSettings>) => void;
  onResetSettings: () => void;
}

export function SidebarFilters({
  lang,
  selectedFaction,
  onSelectFaction,
  selectedArmours,
  onToggleArmour,
  onClearArmours,
  includeCommanders,
  onToggleCommanders,
  selectedUsages,
  onToggleUsage,
  settings,
  onUpdateSettings,
  onResetSettings,
}: SidebarFiltersProps) {
  const c = COPY[lang];

  return (
    <aside className="w-full lg:w-[290px] shrink-0 space-y-4">
      {/* Faction Selector */}
      <section className="dow-panel rounded-md p-4">
        <h2 className="font-display text-sm font-bold tracking-wider text-[#E2BC6B] uppercase mb-3 pb-2 border-b border-[#252A36]">
          Faction
        </h2>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => onSelectFaction('all')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
              selectedFaction === 'all'
                ? 'bg-gradient-to-r from-[#8C1D18]/40 to-[#C99B3B]/15 text-[#F2D58E] border border-[#C99B3B]/55'
                : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            <span className="truncate">{c.allFactions}</span>
            <span className="font-mono-num text-[11px] text-stone-400">4</span>
          </button>

          {FACTION_ORDER.map((fid) => {
            const fm = FACTIONS[fid];
            const active = selectedFaction === fid;
            return (
              <button
                key={fid}
                type="button"
                onClick={() => onSelectFaction(fid)}
                className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-sm text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#8C1D18]/40 to-[#C99B3B]/15 text-[#F2D58E] border border-[#C99B3B]/55'
                    : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
                }`}
              >
                <img
                  src={fm.crestPath}
                  alt={fm[lang === 'fr' ? 'nameFr' : 'nameEn']}
                  referrerPolicy="no-referrer"
                  className="dow-chamfer-sm w-6 h-6 object-contain p-0.5 shrink-0 bg-[#090B0E] border border-[#2A303B]"
                />
                <span className="truncate flex-1 text-left">
                  {lang === 'fr' ? fm.nameFr : fm.nameEn}
                </span>
                <span className="font-mono-num text-[11px] text-stone-400">{fm.shortName}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Simulation Mode: Equal Cost vs Population Cap */}
      <section className="dow-panel rounded-md p-4">
        <h2 className="font-display text-sm font-bold tracking-wider text-[#E2BC6B] uppercase mb-2.5 pb-2 border-b border-[#252A36]">
          {c.duelModeTitle}
        </h2>
        <div className="dow-subpanel grid grid-cols-2 gap-1 p-1 rounded-sm">
          <button
            type="button"
            onClick={() => onUpdateSettings({ mode: 'pop' })}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
              settings.mode === 'pop'
                ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E]'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            {c.modePop}
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ mode: 'cost' })}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
              settings.mode === 'cost'
                ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E]'
                : 'text-stone-400 hover:text-stone-100'
            }`}
          >
            {c.modeCost}
          </button>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-stone-400">
          {settings.mode === 'cost' ? c.modeCostDesc : `${c.modePopDesc} (${settings.popCap} pop)`}
        </p>
        {settings.mode === 'cost' && settings.necronPopFallback && (selectedFaction === 'all' || selectedFaction === 'necrons') && (
          <p className="mt-2 rounded-sm border border-[#5A4728]/70 bg-[#1B160D] px-2.5 py-1.5 text-[11px] leading-relaxed text-[#E6C070]">
            {c.necronFallbackNote}
          </p>
        )}
      </section>

      {/* Wargear / Equipment Display Mode */}
      <section className="dow-panel rounded-md p-4">
        <h2 className="font-display text-sm font-bold tracking-wider text-[#E2BC6B] uppercase mb-2.5 pb-2 border-b border-[#252A36]">
          {c.wargearModeTitle}
        </h2>
        <div className="dow-subpanel grid grid-cols-3 gap-1 p-1 rounded-sm">
          {([
            ['base', c.wargearBase],
            ['best', c.wargearBest],
            ['all', c.wargearAll],
          ] as Array<[WargearDisplayMode, string]>).map(([modeKey, lbl]) => (
            <button
              key={modeKey}
              type="button"
              onClick={() => onUpdateSettings({ wargearMode: modeKey })}
              className={`px-2 py-1.5 text-xs font-semibold rounded-sm transition-colors whitespace-nowrap cursor-pointer ${
                settings.wargearMode === modeKey
                  ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E]'
                  : 'text-stone-400 hover:text-stone-100'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
        <p className="mt-2.5 text-xs leading-relaxed text-stone-400">
          {settings.wargearMode === 'base'
            ? c.wargearBaseDesc
            : settings.wargearMode === 'best'
              ? c.wargearBestDesc
              : c.wargearAllDesc}
        </p>
      </section>

      {/* Armour Type Filter */}
      <section className="dow-panel rounded-md p-4">
        <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-[#252A36]">
          <h2 className="font-display text-sm font-bold tracking-wider text-[#E2BC6B] uppercase">
            {c.armourFilterTitle}
          </h2>
          {selectedArmours.size > 0 && (
            <button
              type="button"
              onClick={onClearArmours}
              className="text-xs text-[#E2BC6B] hover:text-[#F5DA9A] cursor-pointer"
            >
              {c.allCategories}
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={onClearArmours}
            className={`px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedArmours.size === 0
                ? 'bg-stone-200 text-[#090B0E] font-semibold'
                : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            {c.allCategories}
          </button>
          {ARMOUR_TYPES.map((at) => {
            const active = selectedArmours.has(at);
            return (
              <button
                key={at}
                type="button"
                onClick={() => onToggleArmour(at)}
                className={`px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
                }`}
              >
                {labelArmour(at, lang, true)}
              </button>
            );
          })}
        </div>

        <label className="mt-3 flex items-center gap-2 text-xs text-stone-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={includeCommanders}
            onChange={(e) => onToggleCommanders(e.target.checked)}
            className="rounded border-stone-700 bg-stone-900 accent-[#D4A853]"
          />
          <span>{c.includeCommanders}</span>
        </label>
      </section>

      {/* Usage Typology Filter */}
      <section className="dow-panel rounded-md p-4">
        <h2 className="font-display text-sm font-bold tracking-wider text-[#E2BC6B] uppercase mb-2.5 pb-2 border-b border-[#252A36]">
          {c.usageFilterTitle}
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {USAGE_KEYS.map((uk) => {
            const active = selectedUsages.has(uk);
            return (
              <button
                key={uk}
                type="button"
                onClick={() => onToggleUsage(uk)}
                className={`px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
                }`}
              >
                {lang === 'fr' ? USAGE_META[uk].shortFr : USAGE_META[uk].shortEn}
              </button>
            );
          })}
        </div>
      </section>

      {/* Advanced Settings */}
      <details className="group dow-panel rounded-md">
        <summary className="flex items-center justify-between px-4 py-3 text-xs font-semibold tracking-wider uppercase text-stone-300 cursor-pointer select-none hover:text-[#F0CA73]">
          <span className="font-display">{c.advancedSettings}</span>
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-[#252A36] px-4 py-3.5 space-y-4 text-xs">
          {/* Power Weight */}
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{c.powerWeightLabel}</span>
              <span className="font-mono-num text-[#E6C070] font-semibold">{settings.powerWeight}</span>
            </div>
            <input
              type="range"
              min={8}
              max={25}
              step={1}
              value={settings.powerWeight}
              onChange={(e) => onUpdateSettings({ powerWeight: Number(e.target.value) })}
              className="w-full accent-[#D4A853]"
            />
          </div>

          {/* Dominion Weight */}
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{c.dominionWeightLabel}</span>
              <span className="font-mono-num text-[#E6C070] font-semibold">{settings.dominionWeight}</span>
            </div>
            <input
              type="range"
              min={12}
              max={30}
              step={1}
              value={settings.dominionWeight}
              onChange={(e) => onUpdateSettings({ dominionWeight: Number(e.target.value) })}
              className="w-full accent-[#D4A853]"
            />
          </div>

          {/* Upkeep horizon */}
          <div>
            <div className="flex justify-between text-stone-300 mb-1">
              <span>{c.upkeepMinutesLabel}</span>
              <span className="font-mono-num text-[#E6C070] font-semibold">{settings.upkeepMinutes} min</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={settings.upkeepMinutes}
              onChange={(e) => onUpdateSettings({ upkeepMinutes: Number(e.target.value) })}
              className="w-full accent-[#D4A853]"
            />
          </div>

          {/* Population Cap */}
          <div>
            <label className="block text-stone-300 mb-1">{c.popCapLabel}</label>
            <div className="dow-subpanel grid grid-cols-2 gap-1 p-1 rounded-sm">
              <button
                type="button"
                onClick={() => onUpdateSettings({ popCap: 200 })}
                className={`py-1 rounded-sm font-mono-num text-xs cursor-pointer ${
                  settings.popCap === 200 ? 'bg-stone-200 text-[#090B0E] font-semibold' : 'text-stone-400'
                }`}
              >
                200 (1v1/2v2)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ popCap: 180 })}
                className={`py-1 rounded-sm font-mono-num text-xs cursor-pointer ${
                  settings.popCap === 180 ? 'bg-stone-200 text-[#090B0E] font-semibold' : 'text-stone-400'
                }`}
              >
                180 (3v3)
              </button>
            </div>
          </div>

          {/* Scope */}
          <div>
            <label className="block text-stone-300 mb-1">{c.scopeLabel}</label>
            <select
              value={settings.scope}
              onChange={(e) => onUpdateSettings({ scope: e.target.value as 'all' | 'armour' })}
              className="w-full rounded-sm border border-[#2B313D] bg-[#090B0F] px-2.5 py-1.5 text-xs text-stone-200"
            >
              <option value="all">{c.scopeAll}</option>
              <option value="armour">{c.scopeArmour}</option>
            </select>
          </div>

          {/* Toggles */}
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useCover}
                onChange={(e) => onUpdateSettings({ useCover: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>{c.useCoverLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useFactionPassives}
                onChange={(e) => onUpdateSettings({ useFactionPassives: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>{c.usePassivesLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.includeReinforce}
                onChange={(e) => onUpdateSettings({ includeReinforce: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>{c.includeReinforceLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.necronPopFallback}
                onChange={(e) => onUpdateSettings({ necronPopFallback: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>{c.necronPopFallbackLabel}</span>
            </label>
            <label className="flex items-center gap-2 text-stone-300 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.useFactionTechs}
                onChange={(e) => onUpdateSettings({ useFactionTechs: e.target.checked })}
                className="accent-[#D4A853]"
              />
              <span>{c.useFactionTechsLabel}</span>
            </label>
          </div>

          {settings.useFactionTechs && (
            <div className="rounded-sm border border-[#2A303D] bg-[#0B0E14] p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-[#E2BC6B]">
                {lang === 'fr' ? 'Recherches actives (0 coût, temps seul)' : 'Active research techs (0 cost, time only)'}
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {FACTION_TECHS.filter((t) => selectedFaction === 'all' || t.faction === selectedFaction).map((tech) => {
                  const disabled = (settings.disabledTechIds || []).includes(tech.id);
                  return (
                    <label
                      key={tech.id}
                      title={lang === 'fr' ? tech.descFr : tech.descEn}
                      className="flex items-start gap-1.5 text-[11px] text-stone-300 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={!disabled}
                        onChange={(e) => {
                          const prev = new Set(settings.disabledTechIds || []);
                          if (e.target.checked) prev.delete(tech.id);
                          else prev.add(tech.id);
                          onUpdateSettings({ disabledTechIds: [...prev] });
                        }}
                        className="mt-0.5 accent-[#D4A853]"
                      />
                      <span className="leading-tight">
                        <span className="font-medium text-stone-200">
                          {lang === 'fr' ? tech.nameFr : tech.nameEn}
                        </span>{' '}
                        <span className="text-stone-500">({FACTIONS[tech.faction].shortName})</span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onResetSettings}
            className="w-full flex items-center justify-center gap-1.5 rounded-sm border border-[#3A3224] bg-[#161B24] py-1.5 text-xs font-medium text-stone-300 hover:border-[#C99B3B]/60 hover:text-[#F0CA73] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{c.resetBtn}</span>
          </button>
        </div>
      </details>
    </aside>
  );
}

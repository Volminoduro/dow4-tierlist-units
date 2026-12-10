import { useMemo, useState } from 'react';
import { LayoutGrid, List, Pin, Search, Table2, X } from 'lucide-react';
import {
  ARMOUR_TYPES,
  FACTIONS,
  FACTION_ORDER,
  TIER_ORDER,
  TIER_STYLE,
  USAGE_KEYS,
  USAGE_META,
  labelArmour,
  labelRole,
} from '../data/dow4Metadata';
import { getWargearInfo } from '../data/dow4WargearMeta';
import { COPY } from '../data/i18n';
import { isCommander } from '../sim/dow4Sim';
import type {
  ArmourType,
  FactionId,
  Lang,
  SimSettings,
  UnitDuelSummary,
  UnitVariant,
  UsageKey,
} from '../types/dow4';
import { GameSprite, ResourceIcon, RoleIcon, UnitPortrait } from './RoleIcon';

export type TierViewMode = 'tiers' | 'table' | 'matrix';

interface TierListViewProps {
  lang: Lang;
  variants: UnitVariant[];
  summaries: Record<string, UnitDuelSummary>;
  selectedFaction: FactionId | 'all';
  onSelectFaction: (f: FactionId | 'all') => void;
  selectedArmours: Set<ArmourType>;
  onToggleArmour: (a: ArmourType) => void;
  onClearArmours: () => void;
  includeCommanders: boolean;
  onToggleCommanders: (v: boolean) => void;
  selectedUsages: Set<UsageKey>;
  onToggleUsage: (u: UsageKey) => void;
  onClearUsages: () => void;
  settings: SimSettings;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  viewMode: TierViewMode;
  onViewModeChange: (v: TierViewMode) => void;
  selectedVariantId: string | null;
  pinnedVariantId: string | null;
  onSelectVariant: (variantId: string) => void;
  onTogglePin?: (variantId: string) => void;
  onClearAllFilters: () => void;
}

type SortKey = 'winRate' | 'name' | 'cost' | 'pop' | 'hp' | 'armour' | 'ranged' | 'melee';

function CostWithIcons({ variant }: { variant: UnitVariant }) {
  const { unit, effectiveReq, effectivePow, effectiveDom } = variant;
  return (
    <span className="inline-flex items-center gap-2 font-mono-num text-stone-300 truncate">
      {effectiveReq > 0 && (
        <span className="inline-flex items-center gap-1">
          <ResourceIcon kind="req" className="w-3.5 h-3.5" />
          <span>{effectiveReq}</span>
        </span>
      )}
      {effectivePow > 0 && (
        <span className="inline-flex items-center gap-1">
          <ResourceIcon kind="pow" className="w-3.5 h-3.5" />
          <span>{effectivePow}</span>
        </span>
      )}
      {effectiveDom > 0 && (
        <span className="inline-flex items-center gap-1">
          <ResourceIcon kind="dom" className="w-3.5 h-3.5" />
          <span>{effectiveDom}</span>
        </span>
      )}
      {unit.waaaghReq > 0 && (
        <span className="inline-flex items-center gap-1 text-orange-300/90">
          <ResourceIcon kind="waaagh" className="w-3.5 h-3.5" />
          <span>{unit.waaaghReq}</span>
        </span>
      )}
    </span>
  );
}

export function TierListView({
  lang,
  variants,
  summaries,
  selectedFaction,
  onSelectFaction,
  selectedArmours,
  onToggleArmour,
  onClearArmours,
  includeCommanders,
  onToggleCommanders,
  selectedUsages,
  onToggleUsage,
  onClearUsages,
  settings,
  searchQuery,
  onSearchChange,
  viewMode,
  onViewModeChange,
  selectedVariantId,
  pinnedVariantId,
  onSelectVariant,
  onTogglePin,
  onClearAllFilters,
}: TierListViewProps) {
  const c = COPY[lang];
  const [sortKey, setSortKey] = useState<SortKey>('winRate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [matrixSort, setMatrixSort] = useState<'winRate' | (typeof USAGE_KEYS)[number]>('winRate');

  const factionBanner = selectedFaction !== 'all' ? FACTIONS[selectedFaction] : null;
  const hasActiveFilters =
    selectedFaction !== 'all' ||
    selectedArmours.size > 0 ||
    selectedUsages.size > 0 ||
    searchQuery.trim().length > 0;

  const sortedForTable = useMemo(() => {
    const arr = variants.slice();
    const mult = sortDir === 'desc' ? -1 : 1;
    arr.sort((a, b) => {
      const sa = summaries[a.variantId];
      const sb = summaries[b.variantId];
      switch (sortKey) {
        case 'name':
          return a.unit.name.localeCompare(b.unit.name) * -mult;
        case 'cost':
          return ((sa?.effectiveCost || 0) - (sb?.effectiveCost || 0)) * mult;
        case 'pop':
          return (a.unit.pop - b.unit.pop) * mult;
        case 'hp':
          return (a.effectiveHp - b.effectiveHp) * mult;
        case 'armour':
          return (a.effectiveArmour - b.effectiveArmour) * mult;
        case 'ranged':
          return (a.effectiveRangedDps - b.effectiveRangedDps) * mult;
        case 'melee':
          return (a.effectiveMeleeDps - b.effectiveMeleeDps) * mult;
        case 'winRate':
        default:
          return ((sa?.winRate || 0) - (sb?.winRate || 0)) * mult;
      }
    });
    return arr;
  }, [variants, summaries, sortKey, sortDir]);

  const sortedForMatrix = useMemo(() => {
    return variants.slice().sort((a, b) => {
      const sa = summaries[a.variantId];
      const sb = summaries[b.variantId];
      if (!sa || !sb) return 0;
      if (matrixSort === 'winRate') return sb.winRate - sa.winRate;
      return (sb.usagePct[matrixSort] || 0) - (sa.usagePct[matrixSort] || 0);
    });
  }, [variants, summaries, matrixSort]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(k);
      setSortDir(k === 'name' ? 'asc' : 'desc');
    }
  };

  const sortArrow = (k: SortKey) =>
    sortKey === k ? (sortDir === 'desc' ? ' ▼' : ' ▲') : '';

  return (
    <div className="flex-1 min-w-0 space-y-4">
      {/* Kronus Hero Banner (when All Factions) OR Faction Mechanics Banner with official artwork */}
      {factionBanner ? (
        <div
          className="dow-hud-frame relative overflow-hidden rounded-md"
          style={{ borderColor: `${factionBanner.accent}66` }}
        >
          <img
            src={factionBanner.bannerPath}
            alt={lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#090B0E]/96 via-[#0D1017]/86 to-[#0B0E14]/60"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px]"
            style={{ background: `linear-gradient(90deg, ${factionBanner.accent}, transparent 75%)` }}
          />
          <div className="relative z-10 p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center gap-4">
            <img
              src={factionBanner.crestPath}
              alt={lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
              referrerPolicy="no-referrer"
              className="dow-chamfer w-16 h-16 object-contain p-1.5 border shrink-0 bg-[#090B0E]/90 shadow-[0_0_18px_rgba(0,0,0,0.75)]"
              style={{ borderColor: `${factionBanner.accent}88` }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h1
                    className="font-display text-2xl font-bold tracking-wide"
                    style={{ color: factionBanner.accent }}
                  >
                    {lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
                  </h1>
                  <span className="rounded-xs border border-[#323947] bg-[#0B0E14]/85 px-2 py-0.5 text-[11px] text-stone-300">
                    {lang === 'fr' ? factionBanner.currencyFr : factionBanner.currencyEn}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectFaction('all')}
                  className="dow-chamfer-sm border border-[#4D3F27] bg-[#11151E]/90 px-2.5 py-1 text-[11px] font-medium text-stone-300 hover:border-[#C99B3B] hover:text-[#F5DA9A] transition-colors cursor-pointer"
                >
                  ← {c.allFactions}
                </button>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-stone-200/95">
                <strong className="font-semibold" style={{ color: factionBanner.accent }}>
                  {lang === 'fr' ? factionBanner.mechanicTitleFr : factionBanner.mechanicTitleEn}
                </strong>
                {' · '}
                {lang === 'fr' ? factionBanner.mechanicDescFr : factionBanner.mechanicDescEn}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="dow-hud-frame relative overflow-hidden rounded-md">
          <img
            src="./src/assets/images/dow4_hero_kronus_1796894805674.jpg"
            alt={lang === 'fr' ? 'Champ de bataille de Kronus' : 'Kronus battlefield'}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#090B0E]/95 via-[#0C0F14]/82 to-[#190B0B]/65"
          />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 text-[10px] font-mono-num uppercase tracking-[0.2em] text-[#D4A853]/90 mb-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C83E2B] shadow-[0_0_6px_#ef4444]" />
                <span>{lang === 'fr' ? 'Auspex Tactique · Mode Escarmouche' : 'Tactical Auspex · Skirmish Mode'}</span>
              </div>
              <h1 className="font-display text-xl sm:text-2xl font-extrabold tracking-wide text-[#F0CA73]">
                {lang === 'fr'
                  ? 'Secteur Kronus · Matrice de Combat'
                  : 'Kronus Sector · Combat Matrix'}
              </h1>
              <p className="mt-1 text-xs text-stone-300">
                {lang === 'fr'
                  ? '200 pop (1v1/2v2), 180 pop (3v3), 1 Commandant max · Classement analytique des 4 armées.'
                  : '200 pop (1v1/2v2), 180 pop (3v3), max 1 Commander · Analytical ranking across all 4 armies.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {FACTION_ORDER.map((fid) => (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onSelectFaction(fid)}
                  title={lang === 'fr' ? FACTIONS[fid].nameFr : FACTIONS[fid].nameEn}
                  className="dow-chamfer-sm w-10 h-10 p-1.5 bg-[#090B0E]/90 border border-[#3B311E] hover:border-[#C99B3B] hover:scale-105 transition-all cursor-pointer"
                >
                  <img
                    src={FACTIONS[fid].crestPath}
                    alt={lang === 'fr' ? FACTIONS[fid].nameFr : FACTIONS[fid].nameEn}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top Filter Bar (TWW3-style: Factions, Armour + Commanders, Usage Typology, Search + View) */}
      <div className="dow-panel rounded-md p-3.5 space-y-2.5">
        {/* Row 1: Factions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E2BC6B] mr-1 min-w-[66px]">
            Faction
          </span>
          <button
            type="button"
            onClick={() => onSelectFaction('all')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedFaction === 'all'
                ? 'bg-gradient-to-r from-[#8C1D18]/45 to-[#C99B3B]/20 text-[#F2D58E] border border-[#C99B3B]/65 font-semibold'
                : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            <span>{c.allFactions}</span>
            <span className="font-mono-num text-[10px] text-stone-400">4</span>
          </button>

          {FACTION_ORDER.map((fid) => {
            const fm = FACTIONS[fid];
            const active = selectedFaction === fid;
            return (
              <button
                key={fid}
                type="button"
                onClick={() => onSelectFaction(active ? 'all' : fid)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#8C1D18]/45 to-[#C99B3B]/20 text-[#F2D58E] border border-[#C99B3B]/65 font-semibold'
                    : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
                }`}
              >
                <img
                  src={fm.crestPath}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 object-contain shrink-0"
                />
                <span>{lang === 'fr' ? fm.nameFr : fm.nameEn}</span>
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="ml-auto inline-flex items-center gap-1 rounded-sm border border-[#4D3F27] bg-[#17130C] px-2 py-1 text-[11px] font-medium text-[#E6C070] hover:border-[#C99B3B] hover:text-[#F7DF9E] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{c.clearFilters}</span>
            </button>
          )}
        </div>

        {/* Row 2: Armour Class + Commanders */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#222733]">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E2BC6B] mr-1 min-w-[66px]">
            {lang === 'fr' ? 'Armure' : 'Armour'}
          </span>
          <button
            type="button"
            onClick={onClearArmours}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
                className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
                }`}
              >
                {labelArmour(at, lang, true)}
              </button>
            );
          })}

          <label
            title={c.includeCommanders}
            className="ml-1 inline-flex items-center gap-1.5 rounded-sm border border-[#262C38] bg-[#10141C] px-2.5 py-1 text-xs text-stone-300 hover:border-[#4D3F27] cursor-pointer select-none whitespace-nowrap"
          >
            <input
              type="checkbox"
              checked={includeCommanders}
              onChange={(e) => onToggleCommanders(e.target.checked)}
              className="rounded border-stone-700 bg-stone-900 accent-[#D4A853]"
            />
            <span>{lang === 'fr' ? 'Commandants' : 'Commanders'}</span>
          </label>
        </div>

        {/* Row 3: Usage Typologies */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#222733]">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E2BC6B] mr-1 min-w-[66px]">
            {lang === 'fr' ? 'Usage' : 'Usage'}
          </span>
          <button
            type="button"
            onClick={onClearUsages}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              selectedUsages.size === 0
                ? 'bg-stone-200 text-[#090B0E] font-semibold'
                : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            {lang === 'fr' ? 'Tous' : 'All'}
          </button>
          {USAGE_KEYS.map((uk) => {
            const active = selectedUsages.has(uk);
            return (
              <button
                key={uk}
                type="button"
                onClick={() => onToggleUsage(uk)}
                title={lang === 'fr' ? USAGE_META[uk].fr : USAGE_META[uk].en}
                className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

        {/* Row 4: Search + Count + View Segmented Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#222733]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={c.searchPlaceholder}
              className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] pl-9 pr-8 py-1.5 text-sm text-stone-100 placeholder:text-stone-500 focus:border-[#C99B3B]/70 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={lang === 'fr' ? 'Effacer la recherche' : 'Clear search'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-num text-xs text-stone-400 whitespace-nowrap">
              {variants.length} {c.unitsShown}
            </span>

            <div
              className="dow-subpanel flex items-center gap-1 p-1 rounded-sm"
              role="group"
              aria-label="Mode d'affichage"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('tiers')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'tiers'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span>{c.viewTiers}</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                <span>{c.viewTable}</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('matrix')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'matrix'
                    ? 'bg-gradient-to-b from-[#DFB763] to-[#A67E32] text-[#090B0E] font-semibold'
                    : 'text-stone-400 hover:text-stone-100'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>{c.viewMatrix}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Empty State */}
      {variants.length === 0 ? (
        <div className="dow-panel rounded-md p-10 text-center">
          <p className="font-display text-xl font-bold text-stone-200">{c.noResultsTitle}</p>
          <p className="mt-1 text-sm text-stone-400">{c.noResultsDesc}</p>
          <button
            type="button"
            onClick={onClearAllFilters}
            className="dow-chamfer-sm mt-4 bg-gradient-to-b from-[#DFB763] to-[#A67E32] px-4 py-2 text-xs font-semibold text-[#090B0E] hover:brightness-110 transition-all cursor-pointer"
          >
            {c.clearFilters}
          </button>
        </div>
      ) : viewMode === 'tiers' ? (
        /* VUE TIERS S -> F */
        <div className="space-y-3">
          {TIER_ORDER.map((tier) => {
            const tierVariants = variants
              .filter((v) => summaries[v.variantId]?.tier === tier)
              .sort((a, b) => (summaries[b.variantId]?.winRate || 0) - (summaries[a.variantId]?.winRate || 0));
            if (tierVariants.length === 0) return null;
            const ts = TIER_STYLE[tier];

            return (
              <div
                key={tier}
                className="dow-panel grid grid-cols-1 sm:grid-cols-[78px_1fr] rounded-md overflow-hidden"
              >
                {/* Tier Letter Column */}
                <div
                  className={`flex sm:flex-col items-center justify-between sm:justify-center gap-2 px-4 py-2.5 sm:py-4 border-b sm:border-b-0 sm:border-r border-[#292F3B] ${ts.bg}`}
                  title={lang === 'fr' ? ts.descFr : ts.descEn}
                >
                  <span className={`font-display text-4xl font-extrabold leading-none ${ts.text}`}>
                    {tier}
                  </span>
                  <span className="font-mono-num text-[11px] text-stone-400">
                    {tierVariants.length}
                  </span>
                </div>

                {/* Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 p-3">
                  {tierVariants.map((v) => {
                    const u = v.unit;
                    const sum = summaries[v.variantId];
                    const fm = FACTIONS[u.faction];
                    const isSelected = selectedVariantId === v.variantId;
                    const isPinned = pinnedVariantId === v.variantId;
                    const wrPct = Math.round((sum?.winRate || 0) * 100);
                    const topUsage = sum?.anti[0]
                      ? lang === 'fr'
                        ? USAGE_META[sum.anti[0].key].shortFr
                        : USAGE_META[sum.anti[0].key].shortEn
                      : labelRole(u.role, lang);

                    const wrBarColor =
                      wrPct >= 65
                        ? 'bg-emerald-400/80'
                        : wrPct >= 45
                          ? 'bg-[#D4A853]/75'
                          : 'bg-red-500/75';

                    return (
                      <div
                        key={v.variantId}
                        role="button"
                        tabIndex={0}
                        data-unit-trigger="true"
                        onClick={() => onSelectVariant(v.variantId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectVariant(v.variantId);
                          }
                        }}
                        className={`dow-unit-card group relative overflow-hidden text-left rounded-sm border p-2.5 pl-3 cursor-pointer flex gap-2.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#E2BC6B] ${
                          isSelected
                            ? 'border-[#C99B3B] bg-[#1C212D] shadow-[inset_0_1px_0_rgba(240,202,115,0.25),0_0_14px_rgba(201,155,59,0.18)]'
                            : 'border-[#272D38] hover:border-[#8C6D37]'
                        }`}
                      >
                        {/* In-game HUD faction accent rail */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-[3px] opacity-80 group-hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: fm.accent }}
                        />

                        {/* Official In-Game Unit Portrait */}
                        <div className="relative shrink-0">
                          <UnitPortrait
                            unit={u}
                            className="dow-chamfer-sm w-12 h-[66px] border border-[#394152] group-hover:border-[#786136] transition-colors"
                          />
                          <img
                            src={fm.crestPath}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="absolute -bottom-1 -right-1 w-4 h-4 object-contain rounded-xs bg-[#090B0E]/95 p-0.5 border border-[#3A3224]"
                          />
                        </div>

                        {/* Unit Tactical Info */}
                        <div className="min-w-0 flex-1 flex flex-col justify-between pb-0.5">
                          <div>
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="font-semibold text-sm text-stone-100 truncate group-hover:text-[#F5DA9A] transition-colors">
                                {u.name}
                              </span>
                              <div className="flex items-center gap-1 shrink-0 pt-0.5">
                                {onTogglePin && (
                                  <button
                                    type="button"
                                    data-unit-trigger="true"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onTogglePin(v.variantId);
                                    }}
                                    title={isPinned ? c.unpinUnit : c.pinUnit}
                                    aria-label={isPinned ? c.unpinUnit : c.pinUnit}
                                    className={`p-0.5 rounded-xs transition-all cursor-pointer ${
                                      isPinned
                                        ? 'text-[#F0CA73] bg-[#C99B3B]/20 opacity-100'
                                        : 'text-stone-500 hover:text-[#F0CA73] opacity-0 group-hover:opacity-100 focus:opacity-100'
                                    }`}
                                  >
                                    <Pin className="w-3 h-3" />
                                  </button>
                                )}
                                <RoleIcon unit={u} className="w-3.5 h-3.5 opacity-90" />
                              </div>
                            </div>

                            {v.wargearName && v.wargearIdx >= 0 && (() => {
                              const wgInfo = getWargearInfo(u, u.wargear[v.wargearIdx]);
                              return (
                                <div className="mt-0.5 flex items-center gap-1 truncate">
                                  <span
                                    className="inline-flex items-center gap-1 max-w-full truncate rounded-xs border border-[#5A4728]/80 bg-[#1F190E] px-1.5 py-0.5 text-[10px] font-medium text-[#F0CA73]"
                                    title={`${v.wargearName} — ${lang === 'fr' ? wgInfo.descFr : wgInfo.descEn}`}
                                  >
                                    <GameSprite spriteId={wgInfo.iconSprite} className="w-3 h-3 shrink-0" />
                                    <span className="truncate">
                                      {settings.wargearMode === 'all' && v.isBestForUnit ? '★ ' : ''}
                                      {v.wargearName}
                                    </span>
                                    {wgInfo.cooldownSec !== null && (
                                      <span className="font-mono-num text-[9px] text-sky-300 shrink-0">
                                        · {wgInfo.cooldownSec}s
                                      </span>
                                    )}
                                  </span>
                                </div>
                              );
                            })()}

                            <div className="mt-1 text-[11px] text-stone-400 truncate">
                              <span>{labelArmour(u.armourType, lang, true)}</span>
                              <span aria-hidden="true" className="mx-1 text-stone-600">·</span>
                              <span className="inline-flex items-center gap-0.5 font-mono-num">
                                <GameSprite spriteId="u42" className="w-3 h-3 opacity-80" />
                                {v.effectiveArmour}
                              </span>
                              <span aria-hidden="true" className="mx-1 text-stone-600">·</span>
                              <span className="font-mono-num">{v.effectiveModels} {lang === 'fr' ? 'fig.' : 'mod.'}</span>
                            </div>
                          </div>

                          <div className="mt-2 pt-1.5 border-t border-[#232934] flex items-center justify-between gap-2 text-xs">
                            {settings.mode === 'cost' ? (
                              <CostWithIcons variant={v} />
                            ) : (
                              <span className="inline-flex items-center gap-1 font-mono-num text-stone-300 truncate">
                                <GameSprite spriteId="u15" className="w-3.5 h-3.5 opacity-90" />
                                {sum?.popSlots ?? 1}× ({u.pop === 0 ? 'Cmd' : isCommander(u) ? `${u.pop} · Cmd` : u.pop})
                              </span>
                            )}
                            <span className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[11px] text-stone-400 truncate max-w-[76px]">
                                {topUsage}
                              </span>
                              <span
                                className={`font-mono-num font-bold ${
                                  wrPct >= 65
                                    ? 'text-emerald-400'
                                    : wrPct >= 45
                                      ? 'text-stone-200'
                                      : 'text-red-400'
                                }`}
                              >
                                {wrPct}%
                              </span>
                            </span>
                          </div>
                        </div>

                        {/* Subtle bottom HUD win-rate gauge */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#0B0E14]"
                        >
                          <div
                            className={`h-full transition-all duration-300 ${wrBarColor}`}
                            style={{ width: `${Math.max(4, Math.min(100, wrPct))}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'table' ? (
        /* VUE TABLEAU */
        <div className="dow-panel rounded-md overflow-x-auto max-h-[78vh]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#151A24] border-b border-[#3A301F] text-stone-300">
              <tr>
                <th className="py-2.5 px-3 text-left font-semibold">Tier</th>
                <th
                  onClick={() => toggleSort('name')}
                  className={`py-2.5 px-3 text-left font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'name' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  {lang === 'fr' ? 'Unité' : 'Unit'}
                  {sortArrow('name')}
                </th>
                <th className="py-2.5 px-3 text-left font-semibold">
                  {lang === 'fr' ? 'Armure' : 'Armour'}
                </th>
                <th
                  onClick={() => toggleSort('cost')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'cost' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <ResourceIcon kind="req" className="w-3.5 h-3.5" />
                    {lang === 'fr' ? 'Coût éq.' : 'Eq. Cost'}
                    {sortArrow('cost')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('pop')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'pop' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <GameSprite spriteId="u15" className="w-3.5 h-3.5" />
                    Pop{sortArrow('pop')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('hp')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'hp' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <GameSprite spriteId="u46" className="w-3.5 h-3.5" />
                    PV{sortArrow('hp')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('armour')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'armour' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <GameSprite spriteId="u42" className="w-3.5 h-3.5" />
                    Arm.{sortArrow('armour')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('ranged')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'ranged' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <GameSprite spriteId="u51" className="w-3.5 h-3.5" />
                    DPS Tir{sortArrow('ranged')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('melee')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'melee' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  <span className="inline-flex items-center gap-1 justify-end">
                    <GameSprite spriteId="u50" className="w-3.5 h-3.5" />
                    DPS Mêlée{sortArrow('melee')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('winRate')}
                  className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                    sortKey === 'winRate' ? 'text-[#F0CA73]' : ''
                  }`}
                >
                  {lang === 'fr' ? 'Victoires' : 'Win %'}
                  {sortArrow('winRate')}
                </th>
                <th className="py-2.5 px-3 text-left font-semibold">
                  {lang === 'fr' ? 'Usage principal' : 'Primary Usage'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222732]">
              {sortedForTable.map((v) => {
                const u = v.unit;
                const sum = summaries[v.variantId];
                const fm = FACTIONS[u.faction];
                const ts = TIER_STYLE[sum?.tier || 'C'];
                const wr = Math.round((sum?.winRate || 0) * 100);
                const topAnti = sum?.anti[0]
                  ? lang === 'fr'
                    ? USAGE_META[sum.anti[0].key].shortFr
                    : USAGE_META[sum.anti[0].key].shortEn
                  : '—';

                return (
                  <tr
                    key={v.variantId}
                    data-unit-trigger="true"
                    onClick={() => onSelectVariant(v.variantId)}
                    className={`cursor-pointer transition-colors ${
                      selectedVariantId === v.variantId ? 'bg-[#C99B3B]/15' : 'hover:bg-[#191F2B]'
                    }`}
                  >
                    <td className="py-2 px-3">
                      <span className={`font-display text-base font-extrabold ${ts.text}`}>
                        {sum?.tier}
                      </span>
                    </td>
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <UnitPortrait unit={u} className="w-6 h-8 rounded-xs border border-[#2F3643]" />
                        <RoleIcon unit={u} className="w-3.5 h-3.5" />
                        <span className="font-medium text-stone-100 whitespace-nowrap">{u.name}</span>
                        {v.wargearName && v.wargearIdx >= 0 && (() => {
                          const wgInfo = getWargearInfo(u, u.wargear[v.wargearIdx]);
                          return (
                            <span
                              className="inline-flex items-center gap-1 rounded-xs border border-[#5A4728]/70 bg-[#1F190E] px-1.5 py-0.5 text-[10px] text-[#F0CA73] whitespace-nowrap"
                              title={lang === 'fr' ? wgInfo.descFr : wgInfo.descEn}
                            >
                              <GameSprite spriteId={wgInfo.iconSprite} className="w-3 h-3 shrink-0" />
                              <span>{v.wargearName}</span>
                              {wgInfo.cooldownSec !== null && (
                                <span className="font-mono-num text-sky-300">· {wgInfo.cooldownSec}s</span>
                              )}
                            </span>
                          );
                        })()}
                        <img
                          src={fm.crestPath}
                          alt={fm.shortName}
                          title={lang === 'fr' ? fm.nameFr : fm.nameEn}
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 object-contain shrink-0"
                        />
                      </div>
                    </td>
                    <td className="py-2 px-3 text-stone-300 whitespace-nowrap">
                      {labelArmour(u.armourType, lang, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-200">
                      {sum?.effectiveCost}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                      {u.pop === 0 ? 'Cmd' : isCommander(u) ? `${u.pop} · Cmd` : u.pop}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-200">
                      {v.effectiveHp.toLocaleString()}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-300">{v.effectiveArmour}</td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                      {v.effectiveRangedDps > 0 ? Math.round(v.effectiveRangedDps) : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                      {v.effectiveMeleeDps > 0 ? Math.round(v.effectiveMeleeDps) : '—'}
                    </td>
                    <td className="py-2 px-3 text-right font-mono-num font-bold text-[#F0CA73]">
                      {wr}%
                    </td>
                    <td className="py-2 px-3 text-stone-300 whitespace-nowrap">{topAnti}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* VUE MATRICE TYPOLOGIQUE */
        <div className="dow-panel rounded-md overflow-x-auto max-h-[78vh]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#151A24] border-b border-[#3A301F] text-stone-300">
              <tr>
                <th className="py-2.5 px-3 text-left font-semibold">
                  {lang === 'fr' ? 'Unité' : 'Unit'}
                </th>
                <th
                  onClick={() => setMatrixSort('winRate')}
                  className="py-2.5 px-2.5 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap"
                >
                  {lang === 'fr' ? 'Duels %' : 'Duel %'}
                </th>
                {USAGE_KEYS.map((uk) => (
                  <th
                    key={uk}
                    onClick={() => setMatrixSort(uk)}
                    className={`py-2.5 px-2.5 text-right font-semibold cursor-pointer whitespace-nowrap hover:text-[#F0CA73] ${
                      matrixSort === uk ? 'text-[#F0CA73]' : ''
                    }`}
                  >
                    {lang === 'fr' ? USAGE_META[uk].shortFr : USAGE_META[uk].shortEn}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222732]">
              {sortedForMatrix.map((v) => {
                const u = v.unit;
                const sum = summaries[v.variantId];
                const fm = FACTIONS[u.faction];
                const ts = TIER_STYLE[sum?.tier || 'C'];
                return (
                  <tr
                    key={v.variantId}
                    data-unit-trigger="true"
                    onClick={() => onSelectVariant(v.variantId)}
                    className="cursor-pointer hover:bg-[#191F2B]"
                  >
                    <td className="py-1.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className={`font-display text-sm font-extrabold w-4 ${ts.text}`}>
                          {sum?.tier}
                        </span>
                        <UnitPortrait unit={u} className="w-5 h-7 rounded-xs border border-[#2F3643]" />
                        <span className="font-medium text-stone-100">{u.name}</span>
                        {v.wargearName && v.wargearIdx >= 0 && (() => {
                          const wgInfo = getWargearInfo(u, u.wargear[v.wargearIdx]);
                          return (
                            <span
                              className="inline-flex items-center gap-1 rounded-xs border border-[#5A4728]/70 bg-[#1F190E] px-1.5 py-0.5 text-[10px] text-[#F0CA73]"
                              title={lang === 'fr' ? wgInfo.descFr : wgInfo.descEn}
                            >
                              <GameSprite spriteId={wgInfo.iconSprite} className="w-3 h-3 shrink-0" />
                              <span>{v.wargearName}</span>
                            </span>
                          );
                        })()}
                        <img
                          src={fm.crestPath}
                          alt={fm.shortName}
                          referrerPolicy="no-referrer"
                          className="w-3.5 h-3.5 object-contain shrink-0"
                        />
                      </div>
                    </td>
                    <td className="py-1.5 px-2.5 text-right font-mono-num font-bold text-stone-100">
                      {Math.round((sum?.winRate || 0) * 100)}%
                    </td>
                    {USAGE_KEYS.map((uk) => {
                      const pct = sum?.usagePct[uk] ?? 0;
                      const hue = Math.round(pct * 1.2);
                      const bgAlpha = pct >= 70 ? 0.28 : pct >= 45 ? 0.14 : 0.05;
                      return (
                        <td
                          key={uk}
                          className="py-1.5 px-2.5 text-right font-mono-num font-medium"
                          style={{
                            backgroundColor: `hsla(${hue}, 65%, 45%, ${bgAlpha})`,
                            color: pct >= 75 ? '#f5da9a' : pct >= 45 ? '#e7e5e4' : '#78716c',
                          }}
                        >
                          {pct}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

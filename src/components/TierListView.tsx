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
  getUnitName,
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

type SortKey =
  | 'winRate'
  | 'name'
  | 'cost'
  | 'pop'
  | 'hp'
  | 'ehp'
  | 'armour'
  | 'ranged'
  | 'melee'
  | 'range'
  | 'speed'
  | 'reinforce';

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
  const [showAllCols, setShowAllCols] = useState(false);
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
          return getUnitName(a.unit, lang).localeCompare(getUnitName(b.unit, lang), lang) * -mult;
        case 'cost':
          return ((sa?.effectiveCost || 0) - (sb?.effectiveCost || 0)) * mult;
        case 'pop':
          return (a.unit.pop - b.unit.pop) * mult;
        case 'hp':
          return (a.effectiveHp - b.effectiveHp) * mult;
        case 'ehp':
          return ((sa?.ehp || a.effectiveHp) - (sb?.ehp || b.effectiveHp)) * mult;
        case 'armour':
          return (a.effectiveArmour - b.effectiveArmour) * mult;
        case 'ranged':
          return (a.effectiveRangedDps - b.effectiveRangedDps) * mult;
        case 'melee':
          return (a.effectiveMeleeDps - b.effectiveMeleeDps) * mult;
        case 'range': {
          const ra = a.wargearIdx >= 0 ? (a.unit.wargear[a.wargearIdx]?.range ?? a.unit.range) : a.unit.range;
          const rb = b.wargearIdx >= 0 ? (b.unit.wargear[b.wargearIdx]?.range ?? b.unit.range) : b.unit.range;
          return (ra - rb) * mult;
        }
        case 'speed':
          return (a.unit.speed - b.unit.speed) * mult;
        case 'reinforce':
          return (a.unit.reinforceCost - b.unit.reinforceCost) * mult;
        case 'winRate':
        default:
          return ((sa?.winRate || 0) - (sb?.winRate || 0)) * mult;
      }
    });
    return arr;
  }, [variants, summaries, sortKey, sortDir, lang]);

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
    <div className="flex-1 min-w-0 space-y-2.5">
      {/* Faction Banner with official artwork when a specific faction is selected */}
      {factionBanner && (
        <div
          className="dow-hud-frame relative overflow-hidden rounded-xs"
          style={{ borderColor: `${factionBanner.accent}55` }}
        >
          <img
            src={factionBanner.bannerPath}
            alt={lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0A0A0B]/96 via-[#101011]/86 to-[#0C0C0D]/62"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2px]"
            style={{ background: `linear-gradient(90deg, ${factionBanner.accent}, transparent 75%)` }}
          />
          <div className="relative z-10 px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-3">
            <img
              src={factionBanner.crestPath}
              alt={lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
              referrerPolicy="no-referrer"
              className="dow-chamfer-sm w-11 h-11 object-contain p-1 border shrink-0 bg-[#0A0A0B]/90"
              style={{ borderColor: `${factionBanner.accent}75` }}
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <h1
                    className="font-display text-lg font-bold tracking-wide"
                    style={{ color: factionBanner.accent }}
                  >
                    {lang === 'fr' ? factionBanner.nameFr : factionBanner.nameEn}
                  </h1>
                  <span className="border border-[#2E2D2A] bg-[#0C0C0D]/85 px-1.5 py-0.5 text-[10px] text-[#B5B1A8]">
                    {lang === 'fr' ? factionBanner.currencyFr : factionBanner.currencyEn}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectFaction('all')}
                  className="border border-[#3D3B37] bg-[#141415]/90 px-2 py-0.5 text-[11px] font-medium text-[#C5C1B8] hover:border-[#C5AC6B] hover:text-[#F0E8D4] transition-colors cursor-pointer"
                >
                  ← {c.allFactions}
                </button>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-[#C7C3B9] line-clamp-2">
                <strong className="font-semibold" style={{ color: factionBanner.accent }}>
                  {lang === 'fr' ? factionBanner.mechanicTitleFr : factionBanner.mechanicTitleEn}
                </strong>
                {' · '}
                {lang === 'fr' ? factionBanner.mechanicDescFr : factionBanner.mechanicDescEn}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Compact 2-Row Filter Bar anchored under TopBar */}
      <div className="sticky top-[46px] z-20 dow-panel bg-[#101011]/96 backdrop-blur-md rounded-xs px-2.5 py-2 space-y-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.78)]">
        {/* Row 1: Factions + Inline Search + Count + View Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectFaction('all')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedFaction === 'all'
                  ? 'dow-pill-crimson font-semibold'
                  : 'bg-[#171718] text-[#B5B1A8] border border-[#2C2B28] hover:border-[#4B4842] hover:text-[#ECE7DC]'
              }`}
            >
              <span>{lang === 'fr' ? 'Toutes' : 'All'}</span>
              <span className="font-mono-num text-[10px] opacity-75">4</span>
            </button>

            {FACTION_ORDER.map((fid) => {
              const fm = FACTIONS[fid];
              const active = selectedFaction === fid;
              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => onSelectFaction(active ? 'all' : fid)}
                  title={lang === 'fr' ? fm.nameFr : fm.nameEn}
                  style={
                    active
                      ? {
                          borderColor: fm.accent,
                          background: `linear-gradient(180deg, ${fm.accent}2e 0%, ${fm.accent}14 100%)`,
                          boxShadow: `inset 0 1px 0 ${fm.accent}33`,
                        }
                      : undefined
                  }
                  className={`relative overflow-hidden inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-xs text-[11px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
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
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-3.5 h-3.5 object-contain shrink-0"
                  />
                  <span className="hidden sm:inline">{lang === 'fr' ? fm.nameFr : fm.nameEn}</span>
                  <span className="sm:hidden">{fm.shortName}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 ml-auto">
            {/* Compact Inline Search */}
            <div className="relative w-[150px] sm:w-[185px]">
              <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#78746C]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={c.searchPlaceholder}
                className="w-full rounded-xs border border-[#2E2D2A] bg-[#09090A] pl-7 pr-6 py-1 text-xs text-[#ECE7DC] placeholder:text-[#706C64] focus:border-[#C5AC6B]/80 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label={lang === 'fr' ? 'Effacer la recherche' : 'Clear search'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#78746C] hover:text-[#ECE7DC] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <span className="font-mono-num text-[11px] text-[#949088] whitespace-nowrap px-1">
              {variants.length}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearAllFilters}
                title={c.clearFilters}
                className="inline-flex items-center gap-1 rounded-xs border border-[#5B2722] bg-[#24100E] px-1.5 py-1 text-[11px] font-medium text-[#E5B8B2] hover:border-[#B52B22] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span className="hidden xl:inline">{lang === 'fr' ? 'Effacer' : 'Clear'}</span>
              </button>
            )}

            <div
              className="dow-subpanel flex items-center gap-0.5 p-0.5 rounded-xs"
              role="group"
              aria-label="Mode d'affichage"
            >
              <button
                type="button"
                onClick={() => onViewModeChange('tiers')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'tiers'
                    ? 'dow-pill-active font-semibold'
                    : 'border border-transparent text-[#949088] hover:text-[#ECE7DC]'
                }`}
              >
                <List className="w-3 h-3" />
                <span>{c.viewTiers}</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('table')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'table'
                    ? 'dow-pill-active font-semibold'
                    : 'border border-transparent text-[#949088] hover:text-[#ECE7DC]'
                }`}
              >
                <Table2 className="w-3 h-3" />
                <span>{c.viewTable}</span>
              </button>
              <button
                type="button"
                onClick={() => onViewModeChange('matrix')}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'matrix'
                    ? 'dow-pill-active font-semibold'
                    : 'border border-transparent text-[#949088] hover:text-[#ECE7DC]'
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>{c.viewMatrix}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Row 2: Armour + Commanders | Usage Typologies combined on one tight line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1.5 border-t border-[#232220]">
          {/* Armour Group */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9E937B] mr-0.5">
              {lang === 'fr' ? 'Arm.' : 'Arm.'}
            </span>
            <button
              type="button"
              onClick={onClearArmours}
              className={`px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedArmours.size === 0
                  ? 'dow-pill-active font-semibold'
                  : 'bg-[#171718] text-[#A8A49B] border border-[#2A2927] hover:border-[#4B4842] hover:text-[#ECE7DC]'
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
                  className={`px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'dow-pill-active font-semibold'
                      : 'bg-[#171718] text-[#A8A49B] border border-[#2A2927] hover:border-[#4B4842] hover:text-[#ECE7DC]'
                  }`}
                >
                  {labelArmour(at, lang, true)}
                </button>
              );
            })}
            <label
              title={c.includeCommanders}
              className={`inline-flex items-center gap-1 rounded-xs border px-2 py-0.5 text-[11px] cursor-pointer select-none whitespace-nowrap transition-colors ${
                includeCommanders
                  ? 'border-[#8A784B] bg-[#1F1C14] text-[#EDE5D2]'
                  : 'border-[#2A2927] bg-[#121213] text-[#9E9A92] hover:border-[#4B4842]'
              }`}
            >
              <input
                type="checkbox"
                checked={includeCommanders}
                onChange={(e) => onToggleCommanders(e.target.checked)}
                className="w-3 h-3 accent-[#C5AC6B]"
              />
              <span>{lang === 'fr' ? 'Cmd' : 'Cmd'}</span>
            </label>
          </div>

          <span aria-hidden="true" className="hidden lg:inline-block h-4 w-px bg-[#2D2C29]" />

          {/* Usage Typology Group */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9E937B] mr-0.5">
              {lang === 'fr' ? 'Usage' : 'Role'}
            </span>
            <button
              type="button"
              onClick={onClearUsages}
              className={`px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                selectedUsages.size === 0
                  ? 'dow-pill-active font-semibold'
                  : 'bg-[#171718] text-[#A8A49B] border border-[#2A2927] hover:border-[#4B4842] hover:text-[#ECE7DC]'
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
                  className={`px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'dow-pill-active font-semibold'
                      : 'bg-[#171718] text-[#A8A49B] border border-[#2A2927] hover:border-[#4B4842] hover:text-[#ECE7DC]'
                  }`}
                >
                  {lang === 'fr' ? USAGE_META[uk].shortFr : USAGE_META[uk].shortEn}
                </button>
              );
            })}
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
        /* VUE TIERS S -> F (tuiles compactes façon HUD DoW4) */
        <div className="space-y-2">
          {TIER_ORDER.map((tier) => {
            const tierVariants = variants
              .filter((v) => summaries[v.variantId]?.tier === tier)
              .sort((a, b) => (summaries[b.variantId]?.winRate || 0) - (summaries[a.variantId]?.winRate || 0));
            if (tierVariants.length === 0) return null;
            const ts = TIER_STYLE[tier];
            const wrPcts = tierVariants.map((v) => Math.round((summaries[v.variantId]?.winRate || 0) * 100));
            const minWr = Math.min(...wrPcts);
            const maxWr = Math.max(...wrPcts);
            const wrRangeLabel =
              tier === 'S'
                ? `≥ ${minWr}%`
                : tier === 'F'
                  ? `≤ ${maxWr}%`
                  : minWr === maxWr
                    ? `${maxWr}%`
                    : `${minWr}–${maxWr}%`;
            const tierTooltip =
              lang === 'fr'
                ? `Tier ${tier} (${wrRangeLabel} de victoires) — ${ts.descFr}`
                : `Tier ${tier} (${wrRangeLabel} win rate) — ${ts.descEn}`;

            return (
              <div
                key={tier}
                className="dow-panel grid grid-cols-1 sm:grid-cols-[76px_1fr] rounded-xs overflow-hidden"
              >
                {/* Tier Letter & Win-Rate Bracket Column */}
                <div
                  className={`flex sm:flex-col items-center justify-between sm:justify-center gap-1.5 sm:gap-1 px-3 sm:px-1.5 py-1.5 sm:py-2.5 border-b sm:border-b-0 sm:border-r border-[#2B2A28] text-center ${ts.bg}`}
                  title={tierTooltip}
                >
                  <span className={`font-display text-2xl sm:text-3xl font-extrabold leading-none ${ts.text}`}>
                    {tier}
                  </span>
                  <div className="flex sm:flex-col items-center gap-2 sm:gap-0.5 text-[10px] leading-tight">
                    <span className="font-mono-num font-semibold text-[#E2DDD2]/90 whitespace-nowrap">
                      {wrRangeLabel}
                    </span>
                    <span className="font-mono-num text-[9.5px] text-[#8E8A82] whitespace-nowrap">
                      {tierVariants.length} {lang === 'fr' ? (tierVariants.length > 1 ? 'unités' : 'unité') : (tierVariants.length > 1 ? 'units' : 'unit')}
                    </span>
                  </div>
                </div>

                {/* Compact Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-1.5 p-2">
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
                        ? 'bg-[#6CC7E3]'
                        : wrPct >= 45
                          ? 'bg-[#C5AC6B]/85'
                          : 'bg-[#C43025]/85';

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
                        className={`dow-unit-card group relative overflow-hidden text-left rounded-xs border p-2 pl-3 cursor-pointer flex items-stretch gap-2.5 h-full focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C5AC6B] ${
                          isSelected
                            ? 'border-[#C5AC6B] bg-[#1E1C17] shadow-[inset_0_1px_0_rgba(197,172,107,0.22)]'
                            : 'border-[#2A2927] hover:border-[#6A5E42]'
                        }`}
                      >
                        {/* In-game HUD faction accent rail (matches faction filter buttons) */}
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-0 left-0 w-[3px] opacity-85 group-hover:opacity-100 transition-opacity"
                          style={{ backgroundColor: fm.accent }}
                        />

                        {/* Compact Official In-Game Unit Portrait */}
                        <div className="relative shrink-0 self-center">
                          <UnitPortrait
                            unit={u}
                            className="w-[46px] h-[68px] border border-[#343330] group-hover:border-[#6A5E42] transition-colors"
                          />
                          <img
                            src={fm.crestPath}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="absolute -bottom-1 -right-1 w-4 h-4 object-contain bg-[#0A0A0B]/95 p-0.5 border border-[#35332F]"
                          />
                        </div>

                        {/* Uniform 4-Band Unit Tactical Info */}
                        <div className="min-w-0 flex-1 flex flex-col justify-between">
                          <div className="space-y-1">
                            {/* Band 1: Unit Name + Pin + Role */}
                            <div className="flex items-center justify-between gap-1.5 h-[17px]">
                              <span
                                className="font-semibold text-[13px] leading-none text-[#ECE7DC] truncate group-hover:text-[#F4EBD6] transition-colors"
                                title={getUnitName(u, lang)}
                              >
                                {getUnitName(u, lang)}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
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
                                        ? 'text-[#C5AC6B] bg-[#C5AC6B]/20 opacity-100'
                                        : 'text-[#6E6A62] hover:text-[#C5AC6B] opacity-0 group-hover:opacity-100 focus:opacity-100'
                                    }`}
                                  >
                                    <Pin className="w-2.5 h-2.5" />
                                  </button>
                                )}
                                <RoleIcon unit={u} className="w-3.5 h-3.5 opacity-90 shrink-0" />
                              </div>
                            </div>

                            {/* Band 2: Wargear Pill (fixed height so Band 3 stays aligned across all cards) */}
                            <div className="flex items-center h-[18px] min-w-0">
                              {v.wargearName && v.wargearIdx >= 0 ? (
                                (() => {
                                  const wgInfo = getWargearInfo(u, u.wargear[v.wargearIdx]);
                                  return (
                                    <span
                                      className="inline-flex items-center gap-1 max-w-full h-[17px] truncate rounded-xs border border-[#52472F] bg-[#1A1710] px-1.5 text-[9.5px] leading-none font-medium text-[#DFC98E]"
                                      title={`${v.wargearName} — ${lang === 'fr' ? wgInfo.descFr : wgInfo.descEn}`}
                                    >
                                      <GameSprite spriteId={wgInfo.iconSprite} className="w-2.5 h-2.5 shrink-0" />
                                      <span className="truncate">
                                        {settings.wargearMode === 'all' && v.isBestForUnit ? '★ ' : ''}
                                        {v.wargearName}
                                      </span>
                                      {wgInfo.cooldownSec !== null && (
                                        <span className="font-mono-num text-[9px] text-[#7AD0EB] shrink-0">
                                          · {wgInfo.cooldownSec}s
                                        </span>
                                      )}
                                    </span>
                                  );
                                })()
                              ) : (
                                <span className="inline-flex items-center h-[17px] rounded-xs border border-[#262523] bg-[#121213] px-1.5 text-[9.5px] leading-none font-medium text-[#78746C]">
                                  {lang === 'fr' ? 'Base' : 'Default'}
                                </span>
                              )}
                            </div>

                            {/* Band 3: EHP · DPS CAC · DPS Distance */}
                            <div className="flex items-center gap-2 h-[15px] text-[10.5px] leading-none font-mono-num text-[#B5B1A8] min-w-0">
                              <span
                                className="inline-flex items-center gap-0.5 shrink-0"
                                title={lang === 'fr' ? 'PV effectifs (EHP)' : 'Effective HP (EHP)'}
                              >
                                <GameSprite spriteId="u46" className="w-2.5 h-2.5 opacity-85 shrink-0" />
                                <span className="text-[#DCD8CE]">{(sum?.ehp ?? v.effectiveHp).toLocaleString()}</span>
                              </span>
                              <span aria-hidden="true" className="text-[#4A4844] shrink-0">·</span>
                              <span
                                className="inline-flex items-center gap-0.5 shrink-0"
                                title={lang === 'fr' ? 'DPS corps à corps' : 'Melee DPS'}
                              >
                                <GameSprite spriteId="u50" className="w-2.5 h-2.5 opacity-85 shrink-0" />
                                <span className={v.effectiveMeleeDps > 0 ? 'text-[#DCD8CE]' : 'text-[#6A665E]'}>
                                  {v.effectiveMeleeDps > 0 ? Math.round(v.effectiveMeleeDps) : '—'}
                                </span>
                              </span>
                              <span aria-hidden="true" className="text-[#4A4844] shrink-0">·</span>
                              <span
                                className="inline-flex items-center gap-0.5 shrink-0"
                                title={lang === 'fr' ? 'DPS à distance' : 'Ranged DPS'}
                              >
                                <GameSprite spriteId="u51" className="w-2.5 h-2.5 opacity-85 shrink-0" />
                                <span className={v.effectiveRangedDps > 0 ? 'text-[#DCD8CE]' : 'text-[#6A665E]'}>
                                  {v.effectiveRangedDps > 0 ? Math.round(v.effectiveRangedDps) : '—'}
                                </span>
                              </span>
                            </div>
                          </div>

                          {/* Band 4: Footer — Cost + Pop + Top Usage + Fixed-width Win Rate */}
                          <div className="mt-1.5 pt-1.5 border-t border-[#232220] flex items-center justify-between gap-2 text-[11px] leading-none">
                            <span className="inline-flex items-center gap-2 min-w-0 truncate">
                              <CostWithIcons variant={v} />
                              <span
                                className="inline-flex items-center gap-0.5 font-mono-num text-[10px] text-[#8E8A82] shrink-0"
                                title={lang === 'fr' ? 'Population' : 'Population'}
                              >
                                <GameSprite spriteId="u15" className="w-2.5 h-2.5 opacity-80 shrink-0" />
                                <span>{u.pop === 0 ? 'Cmd' : u.pop}</span>
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] text-[#949088] truncate max-w-[74px] text-right">
                                {topUsage}
                              </span>
                              <span
                                className={`font-mono-num font-bold w-[34px] text-right tabular-nums ${
                                  wrPct >= 65
                                    ? 'text-[#6CC7E3]'
                                    : wrPct >= 45
                                      ? 'text-[#E6E2D8]'
                                      : 'text-[#E05A4E]'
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
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[#0B0B0C]"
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
        <div className="space-y-1.5">
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={() => setShowAllCols((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xs border px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                showAllCols
                  ? 'dow-pill-active font-semibold'
                  : 'border-[#2E2D2A] bg-[#151516] text-[#B5B1A8] hover:border-[#5C533D] hover:text-[#ECE7DC]'
              }`}
            >
              <span>{showAllCols ? (lang === 'fr' ? '− colonnes' : '− columns') : (lang === 'fr' ? '+ colonnes' : '+ columns')}</span>
              <span className="text-[10px] opacity-75">
                ({lang === 'fr' ? 'EHP, Portée, Vitesse, Renfort' : 'EHP, Range, Speed, Reinforce'})
              </span>
            </button>
          </div>
          <div className="dow-panel rounded-md overflow-x-auto max-h-[78vh]">
            <table className="w-full border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-[#151516] border-b border-[#33312D] text-[#C5C1B8]">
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
                  {showAllCols && (
                    <th
                      onClick={() => toggleSort('ehp')}
                      className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                        sortKey === 'ehp' ? 'text-[#F0CA73]' : ''
                      }`}
                    >
                      EHP{sortArrow('ehp')}
                    </th>
                  )}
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
                  {showAllCols && (
                    <>
                      <th
                        onClick={() => toggleSort('range')}
                        className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                          sortKey === 'range' ? 'text-[#F0CA73]' : ''
                        }`}
                      >
                        {lang === 'fr' ? 'Portée' : 'Range'}
                        {sortArrow('range')}
                      </th>
                      <th
                        onClick={() => toggleSort('speed')}
                        className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                          sortKey === 'speed' ? 'text-[#F0CA73]' : ''
                        }`}
                      >
                        {lang === 'fr' ? 'Vit.' : 'Spd'}
                        {sortArrow('speed')}
                      </th>
                      <th
                        onClick={() => toggleSort('reinforce')}
                        className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                          sortKey === 'reinforce' ? 'text-[#F0CA73]' : ''
                        }`}
                      >
                        {lang === 'fr' ? 'Renfort' : 'Reinf.'}
                        {sortArrow('reinforce')}
                      </th>
                    </>
                  )}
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
              <tbody className="divide-y divide-[#232220]">
                {sortedForTable.map((v) => {
                  const u = v.unit;
                  const sum = summaries[v.variantId];
                  const fm = FACTIONS[u.faction];
                  const ts = TIER_STYLE[sum?.tier || 'C'];
                  const wr = Math.round((sum?.winRate || 0) * 100);
                  const effRange = v.wargearIdx >= 0 ? (u.wargear[v.wargearIdx]?.range ?? u.range) : u.range;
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
                        selectedVariantId === v.variantId ? 'bg-[#C5AC6B]/14' : 'hover:bg-[#1B1A19]'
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
                          <span className="font-medium text-stone-100 whitespace-nowrap">{getUnitName(u, lang)}</span>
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
                      {showAllCols && (
                        <td className="py-2 px-3 text-right font-mono-num text-stone-200">
                          {(sum?.ehp ?? v.effectiveHp).toLocaleString()}
                        </td>
                      )}
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">{v.effectiveArmour}</td>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                        {v.effectiveRangedDps > 0 ? Math.round(v.effectiveRangedDps) : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                        {v.effectiveMeleeDps > 0 ? Math.round(v.effectiveMeleeDps) : '—'}
                      </td>
                      {showAllCols && (
                        <>
                          <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                            {effRange > 0 ? effRange : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                            {u.speed}
                          </td>
                          <td className="py-2 px-3 text-right font-mono-num text-stone-300 whitespace-nowrap">
                            {u.reinforceCost > 0
                              ? `${u.reinforceCost}${u.reinforceRes === 'Dominion' ? ' Dom' : u.reinforceRes === 'Power' ? ' Én' : ' Req'}`
                              : u.regenModelSec
                                ? `${u.regenModelSec}s`
                                : '—'}
                          </td>
                        </>
                      )}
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
        </div>
      ) : (
        /* VUE MATRICE TYPOLOGIQUE */
        <div className="dow-panel rounded-md overflow-x-auto max-h-[78vh]">
          <table className="w-full border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-[#151516] border-b border-[#33312D] text-[#C5C1B8]">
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
            <tbody className="divide-y divide-[#232220]">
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
                    className="cursor-pointer hover:bg-[#1B1A19]"
                  >
                    <td className="py-1.5 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <span className={`font-display text-sm font-extrabold w-4 ${ts.text}`}>
                          {sum?.tier}
                        </span>
                        <UnitPortrait unit={u} className="w-5 h-7 rounded-xs border border-[#2F3643]" />
                        <span className="font-medium text-stone-100">{getUnitName(u, lang)}</span>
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

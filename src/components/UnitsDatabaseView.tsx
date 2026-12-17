import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ARMOUR_TYPES,
  FACTIONS,
  FACTION_ORDER,
  TIER_ORDER,
  TIER_STYLE,
  getUnitName,
  labelArmour,
  labelRole,
  matchesUnitSearch,
} from '../data/dow4Metadata';
import { computeBaseCost, computeEffectiveHp, isCommander } from '../sim/dow4Sim';
import type {
  ArmourType,
  Dow4Unit,
  FactionId,
  Lang,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';
import { GameSprite, ResourceIcon, RoleIcon, UnitPortrait } from './RoleIcon';

interface UnitsDatabaseViewProps {
  lang: Lang;
  units: Dow4Unit[];
  summaries: Record<string, UnitDuelSummary>;
  bestVariantByUnit: Record<string, string>;
  settings: SimSettings;
  onSelectVariant: (variantId: string) => void;
}

type DbSortKey =
  | 'tier'
  | 'winRate'
  | 'name'
  | 'req'
  | 'pow'
  | 'dom'
  | 'pop'
  | 'hp'
  | 'armour'
  | 'ranged'
  | 'melee'
  | 'range'
  | 'speed'
  | 'ehp'
  | 'reinforce';

export function UnitsDatabaseView({
  lang,
  units,
  summaries,
  bestVariantByUnit,
  settings,
  onSelectVariant,
}: UnitsDatabaseViewProps) {
  const [factionFilter, setFactionFilter] = useState<FactionId | 'all'>('all');
  const [armourFilter, setArmourFilter] = useState<ArmourType | 'all'>('all');
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<DbSortKey>('winRate');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [showAllCols, setShowAllCols] = useState(false);

  const getTargetVariantId = (u: Dow4Unit) =>
    settings.wargearMode === 'base' ? u.id : bestVariantByUnit[u.id] || u.id;

  const getSummary = (u: Dow4Unit) => {
    const vid = getTargetVariantId(u);
    return summaries[vid] || summaries[u.id];
  };

  const filtered = useMemo(() => {
    const q = query.trim();
    return units.filter((u) => {
      if (factionFilter !== 'all' && u.faction !== factionFilter) return false;
      if (armourFilter !== 'all' && u.armourType !== armourFilter) return false;
      if (q && !matchesUnitSearch(u, q)) return false;
      return true;
    });
  }, [units, factionFilter, armourFilter, query]);

  const sorted = useMemo(() => {
    const m = sortDir === 'desc' ? -1 : 1;
    return filtered.slice().sort((a, b) => {
      const sa = getSummary(a);
      const sb = getSummary(b);
      switch (sortKey) {
        case 'tier': {
          const rankA = TIER_ORDER.indexOf(sa?.tier || 'C');
          const rankB = TIER_ORDER.indexOf(sb?.tier || 'C');
          if (rankA !== rankB) return (rankB - rankA) * m;
          return ((sa?.winRate || 0) - (sb?.winRate || 0)) * m;
        }
        case 'winRate':
          return ((sa?.winRate || 0) - (sb?.winRate || 0)) * m;
        case 'name':
          return getUnitName(a, lang).localeCompare(getUnitName(b, lang), lang) * -m;
        case 'req':
          return (computeBaseCost(a, settings) - computeBaseCost(b, settings)) * m;
        case 'pop':
          return (a.pop - b.pop) * m;
        case 'hp':
          return (a.hp - b.hp) * m;
        case 'armour':
          return (a.armour - b.armour) * m;
        case 'ranged':
          return (a.rangedDps - b.rangedDps) * m;
        case 'melee':
          return (a.meleeDps - b.meleeDps) * m;
        case 'range':
          return (a.range - b.range) * m;
        case 'speed':
          return (a.speed - b.speed) * m;
        case 'ehp':
          return (computeEffectiveHp(a, settings) - computeEffectiveHp(b, settings)) * m;
        case 'reinforce':
          return (a.reinforceCost - b.reinforceCost) * m;
        default:
          return 0;
      }
    });
  }, [filtered, sortKey, sortDir, settings, summaries, bestVariantByUnit]);

  const sortArrow = (k: DbSortKey) =>
    sortKey === k ? (sortDir === 'desc' ? ' ▼' : ' ▲') : '';

  const toggleSort = (k: DbSortKey) => {
    if (sortKey === k) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortKey(k);
      setSortDir(k === 'name' ? 'asc' : 'desc');
    }
  };

  const hasActiveFilters = factionFilter !== 'all' || armourFilter !== 'all' || query.trim().length > 0;

  return (
    <div className="space-y-2.5">
      <div className="sticky top-[46px] z-20 dow-panel bg-[#101011]/96 backdrop-blur-md rounded-xs px-2.5 py-2 space-y-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.78)]">
        {/* Row 1: Factions + Search + Count */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setFactionFilter('all')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                factionFilter === 'all'
                  ? 'dow-pill-crimson font-semibold'
                  : 'bg-[#171718] text-[#B5B1A8] border border-[#2C2B28] hover:border-[#4B4842] hover:text-[#ECE7DC]'
              }`}
            >
              <span>{lang === 'fr' ? 'Toutes' : 'All'}</span>
              <span className="font-mono-num text-[10px] opacity-75">4</span>
            </button>
            {FACTION_ORDER.map((fid) => {
              const fm = FACTIONS[fid];
              const active = factionFilter === fid;
              return (
                <button
                  key={fid}
                  type="button"
                  onClick={() => setFactionFilter(active ? 'all' : fid)}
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
                  <span>{lang === 'fr' ? fm.nameFr : fm.nameEn}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <div className="relative w-[170px] sm:w-[210px]">
              <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#78746C]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={lang === 'fr' ? 'Filtrer par nom ou rôle…' : 'Filter by name or role…'}
                className="w-full rounded-xs border border-[#2E2D2A] bg-[#09090A] pl-7 pr-6 py-1 text-xs text-[#ECE7DC] placeholder:text-[#706C64] focus:border-[#C5AC6B]/80 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={lang === 'fr' ? 'Effacer la recherche' : 'Clear search'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#78746C] hover:text-[#ECE7DC] cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <span className="font-mono-num text-[11px] text-[#949088]">
              {sorted.length}/{units.length}
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setFactionFilter('all');
                  setArmourFilter('all');
                  setQuery('');
                }}
                className="inline-flex items-center gap-1 rounded-xs border border-[#5B2722] bg-[#24100E] px-1.5 py-1 text-[11px] font-medium text-[#E5B8B2] hover:border-[#B52B22] hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>{lang === 'fr' ? 'Effacer' : 'Clear'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Armour pills + Show All Columns */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#232220]">
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-display text-[10px] font-bold uppercase tracking-wider text-[#9E937B] mr-0.5">
              {lang === 'fr' ? 'Armure' : 'Armour'}
            </span>
            <button
              type="button"
              onClick={() => setArmourFilter('all')}
              className={`px-2 py-0.5 rounded-xs text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                armourFilter === 'all'
                  ? 'dow-pill-active font-semibold'
                  : 'bg-[#171718] text-[#A8A49B] border border-[#2A2927] hover:border-[#4B4842] hover:text-[#ECE7DC]'
              }`}
            >
              {lang === 'fr' ? 'Toutes' : 'All'}
            </button>
            {ARMOUR_TYPES.map((at) => {
              const active = armourFilter === at;
              return (
                <button
                  key={at}
                  type="button"
                  onClick={() => setArmourFilter(active ? 'all' : at)}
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
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-[#B5B1A8] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showAllCols}
              onChange={(e) => setShowAllCols(e.target.checked)}
              className="w-3 h-3 accent-[#C5AC6B]"
            />
            <span>{lang === 'fr' ? 'Afficher toutes les colonnes' : 'Show all columns'}</span>
          </label>
        </div>
      </div>

      <div className="dow-panel rounded-xs overflow-x-auto max-h-[78vh]">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-[#151516] border-b border-[#33312D] text-[#C5C1B8]">
            <tr>
              <th
                onClick={() => toggleSort('tier')}
                className={`py-2.5 px-3 text-center font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                  sortKey === 'tier' ? 'text-[#F0CA73]' : ''
                }`}
              >
                Tier{sortArrow('tier')}
              </th>
              <th
                onClick={() => toggleSort('name')}
                className={`py-2.5 px-3 text-left font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                  sortKey === 'name' ? 'text-[#F0CA73]' : ''
                }`}
              >
                {lang === 'fr' ? 'Unité' : 'Unit'}
                {sortArrow('name')}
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
              <th className="py-2.5 px-3 text-left font-semibold">{lang === 'fr' ? 'Rôle & Armure' : 'Role & Armour'}</th>
              <th
                onClick={() => toggleSort('req')}
                className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                  sortKey === 'req' ? 'text-[#F0CA73]' : ''
                }`}
              >
                {lang === 'fr' ? 'Coût (éq.)' : 'Cost (eq.)'}
                {sortArrow('req')}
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
                onClick={() => toggleSort('ehp')}
                className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                  sortKey === 'ehp' ? 'text-[#F0CA73]' : ''
                }`}
              >
                EHP{sortArrow('ehp')}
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
                <span className="inline-flex items-center gap-1 justify-end">
                  <GameSprite spriteId="u14" className="w-3.5 h-3.5" />
                  Vit.{sortArrow('speed')}
                </span>
              </th>
              {showAllCols && (
                <>
                  <th className="py-2.5 px-3 text-right font-semibold">{lang === 'fr' ? 'Fig.' : 'Mod.'}</th>
                  <th
                    onClick={() => toggleSort('reinforce')}
                    className={`py-2.5 px-3 text-right font-semibold cursor-pointer hover:text-[#F0CA73] whitespace-nowrap ${
                      sortKey === 'reinforce' ? 'text-[#F0CA73]' : ''
                    }`}
                  >
                    {lang === 'fr' ? 'Renfort / fig.' : 'Reinforce'}
                    {sortArrow('reinforce')}
                  </th>
                  <th className="py-2.5 px-3 text-right font-semibold">{lang === 'fr' ? 'Entretien' : 'Upkeep'}</th>
                  <th className="py-2.5 px-3 text-right font-semibold">Invuln.</th>
                </>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#232220]">
            {sorted.map((u) => {
              const fm = FACTIONS[u.faction];
              const targetVariantId = getTargetVariantId(u);
              const sum = summaries[targetVariantId] || summaries[u.id];
              const ts = TIER_STYLE[sum?.tier || 'C'];
              const wrPct = Math.round((sum?.winRate || 0) * 100);
              const eqCost = computeBaseCost(u, settings);
              const ehp = computeEffectiveHp(u, settings);

              return (
                <tr
                  key={u.id}
                  data-unit-trigger="true"
                  onClick={() => onSelectVariant(targetVariantId)}
                  className="cursor-pointer hover:bg-[#1B1A19] transition-colors"
                >
                  <td className="py-2 px-3 text-center whitespace-nowrap">
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-xs font-display text-sm font-extrabold border ${ts.bg} ${ts.border} ${ts.text}`}
                      title={lang === 'fr' ? ts.descFr : ts.descEn}
                    >
                      {sum?.tier}
                    </span>
                  </td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <UnitPortrait unit={u} className="w-6 h-8 rounded-xs border border-[#2F3643]" />
                      <RoleIcon unit={u} className="w-3.5 h-3.5" />
                      <span className="font-medium text-stone-100">{getUnitName(u, lang)}</span>
                      <img
                        src={fm.crestPath}
                        alt={fm.shortName}
                        title={lang === 'fr' ? fm.nameFr : fm.nameEn}
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 object-contain shrink-0"
                      />
                    </div>
                  </td>
                  <td
                    className={`py-2 px-3 text-right font-mono-num font-bold whitespace-nowrap ${
                      wrPct >= 65 ? 'text-emerald-400' : wrPct >= 45 ? 'text-[#F0CA73]' : 'text-red-400'
                    }`}
                  >
                    {wrPct}%
                  </td>
                  <td className="py-2 px-3 text-stone-400 whitespace-nowrap">
                    {labelRole(u.role, lang)} · {labelArmour(u.armourType, lang, true)}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-200 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 justify-end">
                      {u.dom > 0 ? (
                        <>
                          <ResourceIcon kind="dom" className="w-3.5 h-3.5" />
                          <span>{u.dom}</span>
                        </>
                      ) : (
                        <>
                          <ResourceIcon kind="req" className="w-3.5 h-3.5" />
                          <span>{u.req}</span>
                          {u.pow > 0 && (
                            <>
                              <ResourceIcon kind="pow" className="w-3.5 h-3.5 ml-0.5" />
                              <span>{u.pow}</span>
                            </>
                          )}
                        </>
                      )}
                      <span className="text-stone-500">({eqCost})</span>
                    </span>
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                    {u.pop === 0 ? 'Cmd' : isCommander(u) ? `${u.pop} · Cmd` : u.pop}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-200">{u.hp.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono-num text-[#F0CA73]/90">{ehp.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">{u.armour}</td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                    {u.rangedDps > 0 ? Math.round(u.rangedDps) : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                    {u.meleeDps > 0 ? Math.round(u.meleeDps) : '—'}
                  </td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">{u.range}</td>
                  <td className="py-2 px-3 text-right font-mono-num text-stone-300">{u.speed}</td>
                  {showAllCols && (
                    <>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">{u.models}</td>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                        {u.reinforceCost > 0 ? `${u.reinforceCost} (${u.reinforceTime}s)` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                        {u.upkeep > 0 ? `${u.upkeep}/m` : '—'}
                      </td>
                      <td className="py-2 px-3 text-right font-mono-num text-stone-300">
                        {u.invSave > 0 ? `${Math.round(u.invSave * 100)}%` : '—'}
                      </td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

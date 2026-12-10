import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  ARMOUR_TYPES,
  FACTIONS,
  FACTION_ORDER,
  TIER_ORDER,
  TIER_STYLE,
  labelArmour,
  labelRole,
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
    const q = query.trim().toLowerCase();
    return units.filter((u) => {
      if (factionFilter !== 'all' && u.faction !== factionFilter) return false;
      if (armourFilter !== 'all' && u.armourType !== armourFilter) return false;
      if (q && !u.name.toLowerCase().includes(q) && !u.role.toLowerCase().includes(q)) return false;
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
          return a.name.localeCompare(b.name) * -m;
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
    <div className="space-y-4">
      <div className="dow-panel rounded-md p-3.5 space-y-2.5">
        {/* Row 1: Factions with crests */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E2BC6B] mr-1 min-w-[66px]">
            Faction
          </span>
          <button
            type="button"
            onClick={() => setFactionFilter('all')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              factionFilter === 'all'
                ? 'bg-gradient-to-r from-[#8C1D18]/45 to-[#C99B3B]/20 text-[#F2D58E] border border-[#C99B3B]/65 font-semibold'
                : 'bg-[#151A23] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
            }`}
          >
            <span>{lang === 'fr' ? 'Toutes les factions' : 'All Factions'}</span>
            <span className="font-mono-num text-[10px] text-stone-400">4</span>
          </button>
          {FACTION_ORDER.map((fid) => {
            const fm = FACTIONS[fid];
            const active = factionFilter === fid;
            return (
              <button
                key={fid}
                type="button"
                onClick={() => setFactionFilter(active ? 'all' : fid)}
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
              onClick={() => {
                setFactionFilter('all');
                setArmourFilter('all');
                setQuery('');
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-sm border border-[#4D3F27] bg-[#17130C] px-2 py-1 text-[11px] font-medium text-[#E6C070] hover:border-[#C99B3B] hover:text-[#F7DF9E] transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" />
              <span>{lang === 'fr' ? 'Effacer' : 'Clear'}</span>
            </button>
          )}
        </div>

        {/* Row 2: Armour pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#222733]">
          <span className="font-display text-[11px] font-bold uppercase tracking-wider text-[#E2BC6B] mr-1 min-w-[66px]">
            {lang === 'fr' ? 'Armure' : 'Armour'}
          </span>
          <button
            type="button"
            onClick={() => setArmourFilter('all')}
            className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              armourFilter === 'all'
                ? 'bg-stone-200 text-[#090B0E] font-semibold'
                : 'bg-[#161B25] text-stone-300 border border-[#242A36] hover:border-[#4D3F27]'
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
        </div>

        {/* Row 3: Search + Count + Show All Columns */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#222733]">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'fr' ? 'Filtrer par nom ou rôle…' : 'Filter by name or role…'}
              className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] pl-8 pr-7 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[#C99B3B]/70 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label={lang === 'fr' ? 'Effacer la recherche' : 'Clear search'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span className="font-mono-num text-xs text-stone-400">
              {sorted.length} / {units.length} {lang === 'fr' ? 'unités' : 'units'}
            </span>
            <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showAllCols}
                onChange={(e) => setShowAllCols(e.target.checked)}
                className="accent-[#D4A853]"
              />
              <span>{lang === 'fr' ? 'Afficher toutes les colonnes' : 'Show all columns'}</span>
            </label>
          </div>
        </div>
      </div>

      <div className="dow-panel rounded-md overflow-x-auto max-h-[78vh]">
        <table className="w-full border-collapse text-xs">
          <thead className="sticky top-0 z-10 bg-[#151A24] border-b border-[#3A301F] text-stone-300">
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
          <tbody className="divide-y divide-[#222732]">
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
                  className="cursor-pointer hover:bg-[#191F2B] transition-colors"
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
                      <span className="font-medium text-stone-100">{u.name}</span>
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

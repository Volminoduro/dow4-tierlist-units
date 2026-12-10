import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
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

  return (
    <div className="space-y-4">
      <div className="dow-panel flex flex-wrap items-center justify-between gap-3 rounded-md p-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={factionFilter}
            onChange={(e) => setFactionFilter(e.target.value as FactionId | 'all')}
            className="rounded-sm border border-[#2D3340] bg-[#090B0F] px-3 py-1.5 text-xs text-stone-200 focus:border-[#C99B3B]/70 focus:outline-none"
          >
            <option value="all">{lang === 'fr' ? 'Toutes les factions' : 'All Factions'}</option>
            {FACTION_ORDER.map((f) => (
              <option key={f} value={f}>
                {lang === 'fr' ? FACTIONS[f].nameFr : FACTIONS[f].nameEn}
              </option>
            ))}
          </select>

          <select
            value={armourFilter}
            onChange={(e) => setArmourFilter(e.target.value as ArmourType | 'all')}
            className="rounded-sm border border-[#2D3340] bg-[#090B0F] px-3 py-1.5 text-xs text-stone-200 focus:border-[#C99B3B]/70 focus:outline-none"
          >
            <option value="all">{lang === 'fr' ? 'Toutes armures' : 'All Armour Types'}</option>
            {ARMOUR_TYPES.map((at) => (
              <option key={at} value={at}>
                {labelArmour(at, lang)}
              </option>
            ))}
          </select>

          <div className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-stone-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={lang === 'fr' ? 'Filtrer par nom ou rôle…' : 'Filter by name or role…'}
              className="w-full rounded-sm border border-[#2D3340] bg-[#090B0F] pl-8 pr-3 py-1.5 text-xs text-stone-100 placeholder:text-stone-500 focus:border-[#C99B3B]/70 focus:outline-none"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-stone-300 cursor-pointer">
          <input
            type="checkbox"
            checked={showAllCols}
            onChange={(e) => setShowAllCols(e.target.checked)}
            className="accent-[#D4A853]"
          />
          <span>{lang === 'fr' ? 'Afficher toutes les colonnes' : 'Show all columns'}</span>
        </label>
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

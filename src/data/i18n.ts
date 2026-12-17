import type { Lang } from '../types/dow4';

export interface CopyDict {
  brand: string;
  navTierList: string;
  navUnits: string;
  navDuelLab: string;
  navComps: string;
  navBattle: string;
  navMethod: string;
  allFactions: string;
  duelModeTitle: string;
  duelRuleCost: string;
  duelRulePop: string;
  duelRuleCap: string;
  methodBadgeCostLcm: string;
  methodBadgeCostApprox: string;
  methodBadgePopLcm: string;
  methodBadgePopCap: string;
  wargearModeTitle: string;
  wargearBase: string;
  wargearBest: string;
  wargearAll: string;
  wargearBaseDesc: string;
  wargearBestDesc: string;
  wargearAllDesc: string;
  armourFilterTitle: string;
  allCategories: string;
  includeCommanders: string;
  usageFilterTitle: string;
  advancedSettings: string;
  powerWeightLabel: string;
  dominionWeightLabel: string;
  upkeepMinutesLabel: string;
  popCapLabel: string;
  useCoverLabel: string;
  usePassivesLabel: string;
  useActiveAbilitiesLabel: string;
  includeReinforceLabel: string;
  useFactionTechsLabel: string;
  bestLoadoutBadge: string;
  abilityOnlyTag: string;
  scopeLabel: string;
  scopeAll: string;
  scopeArmour: string;
  resetBtn: string;
  searchPlaceholder: string;
  viewTiers: string;
  viewTable: string;
  viewMatrix: string;
  unitsShown: string;
  noResultsTitle: string;
  noResultsDesc: string;
  clearFilters: string;
  pinUnit: string;
  unpinUnit: string;
  comparingTo: string;
  directDuel: string;
  wins: string;
  loses: string;
  draw: string;
  margin: string;
  costBreakdown: string;
  productionCost: string;
  effectiveCost: string;
  population: string;
  upkeepPerMin: string;
  reinforceCost: string;
  duelResults: string;
  winRate: string;
  bestMatchups: string;
  worstMatchups: string;
  wargearTitle: string;
  weaponsTitle: string;
  statsTitle: string;
  openInDuelLab: string;
}

export const COPY: Record<Lang, CopyDict> = {
  fr: {
    brand: 'Dawn of War IV · Tier List',
    navTierList: 'Tier List',
    navUnits: 'Unités',
    navDuelLab: 'Duel Lab',
    navComps: 'Compositions',
    navBattle: 'Combat',
    navMethod: 'Méthode',
    allFactions: 'Toutes les factions',
    duelModeTitle: 'Calcul des duels',
    duelRuleCost: 'Coût PPCM (écart ≤ 10 %, renfort inclus) entre économies compatibles.',
    duelRulePop: 'Repli PPCM pop. (PGCD) pour Nécron vs autres ou coût incomparable.',
    duelRuleCap: 'Repli plafond pop. si aucun multiple commun ne tient.',
    methodBadgeCostLcm: 'Coût PPCM',
    methodBadgeCostApprox: 'Coût ≈',
    methodBadgePopLcm: 'Pop PPCM',
    methodBadgePopCap: 'Repli pop max',
    wargearModeTitle: 'Équipement (Wargear)',
    wargearBase: 'Base',
    wargearBest: 'Meilleur',
    wargearAll: 'Tous',
    wargearBaseDesc: 'Évalue uniquement l’armement de base de chaque unité.',
    wargearBestDesc: 'Ne garde que le meilleur équipement par unité.',
    wargearAllDesc: 'Affiche la version de base et chaque variante d’équipement simulable.',
    armourFilterTitle: 'Catégorie d’armure',
    allCategories: 'Toutes',
    includeCommanders: 'Inclure Commandants dans « Toutes »',
    usageFilterTitle: 'Typologie d’usage',
    advancedSettings: 'Réglages avancés',
    powerWeightLabel: '1 Énergie = Réq.',
    dominionWeightLabel: '1 Dominion = Réq.',
    upkeepMinutesLabel: 'Entretien (minutes)',
    popCapLabel: 'Plafond / repli de population',
    useCoverLabel: 'Couvert d’infanterie actif',
    usePassivesLabel: 'Passifs (AoC & Réanimation)',
    useActiveAbilitiesLabel: 'Capacités actives (cooldown)',
    includeReinforceLabel: 'Renforcement en combat (coût cumulé)',
    useFactionTechsLabel: 'Technologies de faction (recherches)',
    bestLoadoutBadge: 'Meilleur',
    abilityOnlyTag: 'Capacité / Aura',
    scopeLabel: 'Calcul du rang',
    scopeAll: 'Toutes unités confondues',
    scopeArmour: 'Relatif au type d’armure',
    resetBtn: 'Réinitialiser',
    searchPlaceholder: 'Rechercher une unité…',
    viewTiers: 'Tiers',
    viewTable: 'Tableau',
    viewMatrix: 'Matrice',
    unitsShown: 'unités classées',
    noResultsTitle: 'Aucune unité ne correspond aux filtres',
    noResultsDesc: 'Élargissez la catégorie d’armure, la typologie d’usage ou le champ de recherche.',
    clearFilters: 'Effacer les filtres',
    pinUnit: 'Épingler pour comparer',
    unpinUnit: 'Retirer l’épingle',
    comparingTo: 'Comparée à',
    directDuel: 'Duel direct simulé',
    wins: 'l’emporte',
    loses: 'l’épinglée gagne',
    draw: 'égalité',
    margin: 'marge',
    costBreakdown: 'Coût réel & logistique',
    productionCost: 'Production',
    effectiveCost: 'Coût équivalent',
    population: 'Population',
    upkeepPerMin: 'Entretien / min',
    reinforceCost: 'Renforcement',
    duelResults: 'Performances en duel',
    winRate: 'Taux de victoire',
    bestMatchups: 'Domine le mieux',
    worstMatchups: 'Battue par',
    wargearTitle: 'Équipements d’escouade (Wargear)',
    weaponsTitle: 'Armement par défaut',
    statsTitle: 'Statistiques & centiles',
    openInDuelLab: 'Tester dans le Duel Lab',
  },
  en: {
    brand: 'Dawn of War IV · Tier List',
    navTierList: 'Tier List',
    navUnits: 'Units',
    navDuelLab: 'Duel Lab',
    navComps: 'Compositions',
    navBattle: 'Army Battle',
    navMethod: 'Methodology',
    allFactions: 'All Factions',
    duelModeTitle: 'Duel Scaling',
    duelRuleCost: 'Cost LCM (≤ 10% gap, live reinforce included) across compatible economies.',
    duelRulePop: 'Pop LCM (GCD) fallback for Necron vs others or unmatched costs.',
    duelRuleCap: 'Pop cap fallback if no common multiple fits.',
    methodBadgeCostLcm: 'Cost LCM',
    methodBadgeCostApprox: 'Cost ≈',
    methodBadgePopLcm: 'Pop LCM',
    methodBadgePopCap: 'Pop Cap fallback',
    wargearModeTitle: 'Squad Wargear',
    wargearBase: 'Base',
    wargearBest: 'Best',
    wargearAll: 'All',
    wargearBaseDesc: 'Evaluates only each unit’s default loadout.',
    wargearBestDesc: 'Keeps only the top-performing loadout per unit.',
    wargearAllDesc: 'Displays default loadouts alongside every simulatable wargear variant.',
    armourFilterTitle: 'Armour Class',
    allCategories: 'All',
    includeCommanders: 'Include Commanders in « All »',
    usageFilterTitle: 'Combat Role / Usage',
    advancedSettings: 'Advanced Settings',
    powerWeightLabel: '1 Power = Req.',
    dominionWeightLabel: '1 Dominion = Req.',
    upkeepMinutesLabel: 'Upkeep horizon (min)',
    popCapLabel: 'Population Cap / Fallback',
    useCoverLabel: 'Infantry Cover active',
    usePassivesLabel: 'Faction Passives (AoC & Reanim.)',
    useActiveAbilitiesLabel: 'Active abilities (cooldown)',
    includeReinforceLabel: 'In-combat reinforcement (live cost)',
    useFactionTechsLabel: 'Faction Research Techs',
    bestLoadoutBadge: 'Best',
    abilityOnlyTag: 'Ability / Aura',
    scopeLabel: 'Tier Ranking Scope',
    scopeAll: 'Across all units',
    scopeArmour: 'Within same armour class',
    resetBtn: 'Reset',
    searchPlaceholder: 'Search units…',
    viewTiers: 'Tiers',
    viewTable: 'Table',
    viewMatrix: 'Matrix',
    unitsShown: 'units ranked',
    noResultsTitle: 'No units match active filters',
    noResultsDesc: 'Try clearing the search query or broadening armour and usage filters.',
    clearFilters: 'Clear filters',
    pinUnit: 'Pin to compare',
    unpinUnit: 'Unpin',
    comparingTo: 'Comparing to',
    directDuel: 'Simulated direct duel',
    wins: 'wins',
    loses: 'pinned wins',
    draw: 'draw',
    margin: 'margin',
    costBreakdown: 'Real Cost & Logistics',
    productionCost: 'Production',
    effectiveCost: 'Equivalent Cost',
    population: 'Population',
    upkeepPerMin: 'Upkeep / min',
    reinforceCost: 'Reinforce',
    duelResults: 'Duel Performance',
    winRate: 'Win Rate',
    bestMatchups: 'Best Matchups',
    worstMatchups: 'Worst Matchups',
    wargearTitle: 'Squad Wargear Options',
    weaponsTitle: 'Default Loadout',
    statsTitle: 'Stats & Percentiles',
    openInDuelLab: 'Test in Duel Lab',
  },
};

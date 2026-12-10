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
  modeCost: string;
  modePop: string;
  modeCostDesc: string;
  modePopDesc: string;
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
  includeReinforceLabel: string;
  necronPopFallbackLabel: string;
  necronFallbackNote: string;
  fallbackPopBadge: string;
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
    duelModeTitle: 'Mode de simulation',
    modeCost: 'Coût égal',
    modePop: 'Limite de pop',
    modeCostDesc: 'Chaque camp dépense le même budget en ressources équivalentes.',
    modePopDesc: 'Coût ignoré : chaque camp aligne le maximum permis par la limite de population.',
    wargearModeTitle: 'Équipement (Wargear)',
    wargearBase: 'Base',
    wargearBest: 'Meilleur',
    wargearAll: 'Tous',
    wargearBaseDesc: 'Évalue uniquement l’armement de base de chaque unité.',
    wargearBestDesc: 'Ne garde que le meilleur équipement par unité selon le mode actif.',
    wargearAllDesc: 'Affiche la version de base et chaque variante d’équipement simulable.',
    armourFilterTitle: 'Catégorie d’armure',
    allCategories: 'Toutes',
    includeCommanders: 'Inclure Commandants dans « Toutes »',
    usageFilterTitle: 'Typologie d’usage',
    advancedSettings: 'Réglages avancés',
    powerWeightLabel: '1 Énergie = Réq.',
    dominionWeightLabel: '1 Dominion = Réq.',
    upkeepMinutesLabel: 'Entretien (minutes)',
    popCapLabel: 'Limite de population',
    useCoverLabel: 'Couvert d’infanterie actif',
    usePassivesLabel: 'Passifs (AoC & Réanimation)',
    includeReinforceLabel: 'Inclure 1 renfort complet',
    necronPopFallbackLabel: 'Fallback pop. (Nécron vs autres)',
    necronFallbackNote: 'Économie Dominion incomparable à Réq./Énergie : les duels Nécron vs autres factions basculent automatiquement sur la population.',
    fallbackPopBadge: 'Fallback pop.',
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
    duelModeTitle: 'Simulation Mode',
    modeCost: 'Equal Cost',
    modePop: 'Pop Cap',
    modeCostDesc: 'Both sides spend the same equivalent resource budget.',
    modePopDesc: 'Resource costs ignored: each side fields up to the population cap.',
    wargearModeTitle: 'Squad Wargear',
    wargearBase: 'Base',
    wargearBest: 'Best',
    wargearAll: 'All',
    wargearBaseDesc: 'Evaluates only each unit’s default loadout.',
    wargearBestDesc: 'Keeps only the top-performing loadout per unit for the active mode.',
    wargearAllDesc: 'Displays default loadouts alongside every simulatable wargear variant.',
    armourFilterTitle: 'Armour Class',
    allCategories: 'All',
    includeCommanders: 'Include Commanders in « All »',
    usageFilterTitle: 'Combat Role / Usage',
    advancedSettings: 'Advanced Settings',
    powerWeightLabel: '1 Power = Req.',
    dominionWeightLabel: '1 Dominion = Req.',
    upkeepMinutesLabel: 'Upkeep horizon (min)',
    popCapLabel: 'Population Cap',
    useCoverLabel: 'Infantry Cover active',
    usePassivesLabel: 'Faction Passives (AoC & Reanim.)',
    includeReinforceLabel: 'Include 1 full reinforcement',
    necronPopFallbackLabel: 'Pop fallback (Necron vs others)',
    necronFallbackNote: 'Dominion economy is not directly comparable to Req./Power: Necron vs non-Necron duels automatically fall back to population.',
    fallbackPopBadge: 'Pop fallback',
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

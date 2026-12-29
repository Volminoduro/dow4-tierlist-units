# TODO

Périmètre : **tier list** (usage, coût, rentabilité), laboratoire de duels, base d'unités, et préparation des **équipements (wargear)** et **compositions d'armée**.

- [x] Récupérer un premier jeu de données d'unités et d'icônes (aligné avec le patch 1.0.x de sortie).
- [x] Nettoyer les reliquats TWW3 (suppression de `Anti-Monst.` et de la catégorie `Héros` vide, correctif `rangedRaw`, modes alternatifs du *Heat Ray*).
- [x] Modéliser le coût réel (production + renforcement + équipements).
- [x] Simulateur de duel DoW4 : mode « ressources égales » et mode « sans ressources, limite de population du jeu ».
- [x] Squelette de l'application (tier list, base d'unités, laboratoire de duels, méthodologie).
- [x] Préparer la structure des compositions d'armée (`src/types/dow4.ts` + `src/sim/armySim.ts` : validation, rôles, combat multi-unités, Elo).
- [x] Explorer et corriger les équipements (`wargear`) par unité, et ajouter les modes `Base` / `Meilleur` / `Tous` dans la tier list + sélection interactive dans la fiche unité.
- [x] Préparer le catalogue et l'application des technologies de faction (`src/data/dow4Techs.ts`, recherches à 0 ressource / temps seul, activables dans les réglages avancés).
- [x] Ajouter l'onglet **Compositions** (optimiseur évolutionnaire en meilleure réponse itérée, classement Elo des 4 factions, tuiles portraits `×N`, grandes lignes, matrice 4×4) et l'onglet **Combat d'armées** (grilles d'icônes avec pastilles de tier, frise interactive seconde par seconde, rapport par unité).
- [x] Compléter l'arbre des technologies de combat/coût des 4 factions (34 recherches vérifiées Patch 1.0.3 dans `src/data/dow4Techs.ts`), réglage dédié **Aucune / Techs max** dans la sidebar et Compositions, et pool Elo partagé pré-calculé (`scripts/buildCompsPool.ts`).
- [x] Modéliser les capacités actives à cooldown (simulation d'activation périodique en duel et combat d'armées) à partir des fichiers du jeu (`src/data/dow4Abilities.ts`, `src/sim/dow4Sim.ts`, `src/sim/armySim.ts`).
- [x] Unifier le mode de comparaison en duel (`src/sim/dow4Sim.ts` + UI) : supprimer le sélecteur « Limite de pop / Coût égal » au profit d'un **calcul unique à replis heuristiques** (appliqué à l'identique en **Aucune techno** comme en **Techs max**) :
  1. **Par défaut — Coût comparable (PPCM)** : pour les duels entre économies compatibles (non-Nécrons entre eux, ou Nécrons entre eux), aligner les effectifs sur un PPCM commun de coût (ou un ratio entier dont l'écart de coût reste légitime ≤ 10 %). Si le renforcement en combat est activé, son coût cumulé au fil de la bataille est inclus dans le coût total engagé pour maintenir un écart de coût légitime.
  2. **Repli 1 — Population (PPCM)** : pour les duels à économies incompatibles (Nécron vs non-Nécron), ou si aucun alignement légitime par coût n'est possible, aligner les camps sur le PPCM des coûts de population (via le PGCD).
  3. **Repli 2 — Plafond de population** : si aucun commun multiple de population ne tient dans la limite de pop du mode (`200` / `180` pop), se replier sur le maximum permis par cette limite.
- [x] Traduction des noms des unités (FR / EN) (`UNIT_NAME_FR`, `getUnitName`, recherche bilingue `matchesUnitSearch` dans toute l'interface).
- [x] Mise à jour des données d'unités, d'équipements et des précalculs (duels + Elo) pour le **Patch 2** (17 déc. 2026 — 17 unités ajustées sur les 4 factions).
- [x] Affichage du critère de séparation des tiers (tranche de % de victoire) sur chaque tuile de tier (`TierListView.tsx`), et affichage EHP / DPS mêlée / DPS distance sur les cartes d'unités.
- [x] Correction de la gestion des équipements multi-slots (`×2`/`×3` sur Spectres Canoptek, Méganobz, Boyz Alpagueurs, Kastelan, Kataphron Breachers, Skitarii Rangers/Vanguards), cumul multi-colonnes et cumul automatique des améliorations palier I + II (`src/sim/wargearLoadout.ts`, `UnitDetailDrawer.tsx`).
- [x] Suppression de l'onglet Unités doublon et intégration du toggle `+ colonnes` (EHP, Portée, Vitesse, Renfort) directement dans la vue Tableau de la Tier List (`TierListView.tsx`).
- [x] **Compositions** : mode **Approfondir en boucle** (contrôle réduit persistant en haut à droite de la TopBar + synchro dans l'onglet Compositions, `∞` ou `30 s` / `2 min` / `5 min`), sélecteur de scénario **XP (`Base (0)` / `Max (10)`)**, sélection d'équipements adaptée au cadre (**Limite de pop** vs **Budget**) et **mutation directe des équipements** pendant les combats d'armées (`src/sim/compOptimizer.ts`, `compsPool.json` v8).
- [x] **Combat d'armées** : configuration combinatoire par icônes de l'**XP (vétérance 0–10)** et des **technologies de faction** au niveau de chaque armée et individuellement par unité (`ArmyBattleView.tsx`, `src/sim/armySim.ts`).
- [x] Ajout du **Chevalier Chambellan** (*Knight Castellan*, Adeptus Mechanicus — 64e unité d'escarmouche, capacités actives *Supercharge Plasma Decimator* & *Shieldbreaker Missiles*, portrait officiel, traduction FR, pré-calculs duels + compositions v8).
- [x] Modélisation de la réduction de coût du **Réseau Noosphère** (Adeptus Mechanicus : `−5 %` par niveau de déblocage de l'unité et de ses améliorations, ou à partir du niveau 4 pour les véhicules de la *War Cohort Armoury*, appliqué aux duels, renforcements, compositions et fiche unité — `compsPool.json` v9).
- [x] **Combat d'armées** : résolution simultanée des deux camps (résultat indépendant du camp A/B), couvert à l'arrêt avec bonus *Bulwark Imperative*, renforcement en cours de combat (`src/sim/armySim.ts`, `compsPool.json` v10).
- [ ] Mettre à jour les données pour le **Patch 3** dès sa sortie (annoncé pour début janvier 2027).

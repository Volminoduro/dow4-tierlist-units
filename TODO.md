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
- [ ] Modéliser les capacités actives à cooldown (simulation d'activation périodique en duel et combat d'armées) à partir des fichiers du jeu.

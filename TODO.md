# TODO

Périmètre : **tier list** (usage, coût, rentabilité), laboratoire de duels, base d'unités, et préparation des **équipements (wargear)** et **compositions d'armée**.

- [x] Récupérer un premier jeu de données d'unités et d'icônes (aligné avec le patch 1.0.x de sortie).
- [x] Nettoyer les reliquats TWW3 (suppression de `Anti-Monst.` et de la catégorie `Héros` vide, correctif `rangedRaw`, modes alternatifs du *Heat Ray*).
- [x] Modéliser le coût réel (production + renforcement + équipements).
- [x] Simulateur de duel DoW4 : mode « ressources égales » et mode « sans ressources, limite de population du jeu ».
- [x] Squelette de l'application (tier list, base d'unités, laboratoire de duels, méthodologie).
- [x] Préparer la structure des compositions d'armée (`src/types/dow4.ts` + `src/sim/armySim.ts` : validation, rôles, combat multi-unités, Elo).
- [ ] Explorer les équipements (`wargear`) par unité et ajouter une option d'affichage limitée au meilleur équipement par unité.
- [ ] Ajouter l'onglet Compositions d'armée / Combat d'armées + script d'apprentissage du pool Elo des factions (budget & limite de pop).
- [ ] Affiner les règles du simulateur (couvert, capacités actives, patchs d'équilibrage).

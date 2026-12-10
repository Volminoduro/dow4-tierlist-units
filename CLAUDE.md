# Consignes pour Claude (dépôt dow4-tierlist-units)

## Idée du projet

Équivalent, pour **Warhammer 40,000: Dawn of War IV**, de la tier list de
[tww3-tierlist-units](https://github.com/Volminoduro/tww3-tierlist-units) :
même idée globale, adaptée au jeu.

### Ce que fait le site TWW3 (modèle à transposer)
- Données d'unités extraites des fichiers du jeu (`tools/convert_rpfm.py` → `data/units.js`), regroupées par faction/race.
- **Simulateur partagé** (`sim.js`), utilisé par le navigateur et par Node, qui joue des duels unité contre unité, à coût équivalent ou à effectifs égaux (`tools/build_duels.js` → `data/duels.js`).
- **Tier list** S→F par taux de victoire en duels, échelle séparée pour les unités à distance, typologie d'usage (anti-infanterie, anti-blindé, etc.).
- Onglets : tier list, unités par faction (stats + rang en percentile), combat d'armées, compositions (recherche des meilleures armées, classement Elo des factions), profil « Ma campagne ».

### Décisions du propriétaire pour DoW4
- **Le modèle est celui de Dawn of War IV**, pas une copie du simulateur TWW3 : les règles propres au jeu priment (renforcement, équipements/armes d'escouade, armure, couvert, capacités, ressources).
- **Tier list + feuille de route étendue** : socle Tier List / Laboratoire de duels / Base d'unités en place, avec préparation des **variantes d'équipements (wargear)** (mode « meilleur équipement par unité ») et des **compositions d'armée & classement Elo des factions** (comme sur `tww3-tierlist-units`).
- **La tier list se déduit de duels** (unité contre unité) selon les règles DoW4, dans deux modes : **Limite de population** (mode par défaut inter-factions, seule devise commune entre les 4 armées : 200 en 1v1/2v2, 180 en 3v3) et **À coût de ressources égal** (idéal en mono-faction ou entre armées Réq./Énergie ; **fallback automatique sur la population** pour les duels Nécron/Dominion vs autres factions, désactivable dans les réglages avancés).
- Objectif de la tier list : pour chaque unité, savoir (1) **à quoi elle sert** (6 typologies DoW4 : Anti-Infanterie, Anti-Inf. lourde, Anti-Véhicule, Ligne de front, Appui feu, Mobilité), (2) **combien elle coûte** (production, renforcement, équipements), (3) **si elle est rentable** (efficacité par coût).
- Les catégories du jeu diffèrent de TWW3 : 4 catégories d'armure actives (`Infantry`, `Heavy infantry`, `Vehicle`, `Monster`), sans catégories fantômes (`Hero` / `Anti-Monst.` retirés de l'UI).

### Architecture actuelle (branche `main`)
- Application React + TypeScript + Tailwind CSS compilée par Vite (`npm run build` → `dist/`, `base: './'`).
- Données d'unités dans `src/data/dow4Units.ts`, métadonnées dans `src/data/dow4Metadata.ts`, assets officiels dans `src/assets/game/`.
- Simulateur de duels DoW4 dans `src/sim/dow4Sim.ts` (formule `squadDpsVs` partagée).
- **Compositions & Combat d'armées** dans `src/sim/armySim.ts`, `src/sim/compOptimizer.ts`, `src/components/CompositionsView.tsx` et `src/components/ArmyBattleView.tsx` : recherche évolutionnaire en meilleure réponse itérée, classement Elo des 4 factions, matrice inter-factions 4×4, constructeur par grille d'icônes à pastilles de tier et frise interactive seconde par seconde.
- Déploiement statique sur GitHub Pages via `.github/workflows/deploy.yml` (Source : **GitHub Actions**).

### Prochaines étapes
- Explorer les équipements (`wargear`) par unité : distinguer upgrades simulables vs capacités/auras, ajouter l'évaluation des variantes dans la tier list et une option « meilleur équipement uniquement ».
- Construire l'interface **Compositions d'armée / Combat d'armées** et l'apprentissage du pool Elo des factions (cadre budget ressources + cadre limite de population) au-dessus de `src/sim/armySim.ts`.
- Affiner le simulateur DoW4 (renforcement en cours de combat, couvert, capacités actives, patchs d'équilibrage).

## Conventions (reprises de TWW3)
- Interface, commentaires et messages de commit en **français**.
- Les restes à faire sont dans `TODO.md` ; le détail technique dans `README.md`.

# Consignes pour Claude (dépôt dow4-tierlist-units)

## Idée du projet

Équivalent, pour **Warhammer 40,000: Dawn of War IV**, de la tier list de
[tww3-tierlist-units](https://github.com/Volminoduro/tww3-tierlist-units) :
même idée globale, adaptée au jeu. Notes prises avant tout développement ; à affiner avec le propriétaire.

### Ce que fait le site TWW3 (modèle à transposer)
- Données d'unités extraites des fichiers du jeu (`tools/convert_rpfm.py` → `data/units.js`), regroupées par faction/race.
- **Simulateur partagé** (`sim.js`), utilisé par le navigateur et par Node, qui joue des duels unité contre unité, à coût équivalent ou à effectifs égaux (`tools/build_duels.js` → `data/duels.js`).
- **Tier list** S→F par taux de victoire en duels, échelle séparée pour les unités à distance, typologie d'usage (anti-infanterie, anti-blindé, etc.).
- Onglets : tier list, unités par faction (stats + rang en percentile), combat d'armées, compositions (recherche des meilleures armées, classement Elo des factions), profil « Ma campagne ».
- Pages statiques, sans build ni dépendance ; scripts chargés par `index.html`, empreintes `?v=` via `tools/cache_bust.py`.

### Décisions du propriétaire pour DoW4
- **Le modèle est celui de Dawn of War IV**, pas une copie du simulateur TWW3 : les règles propres au jeu priment (renforcement, équipements/armes d'escouade, armure, couvert, capacités, ressources).
- **Pour l'instant : uniquement la tier list.** Pas de combat d'armées, de compositions ni de profil de campagne.
- **La tier list se déduit de duels** (unité contre unité) selon les règles DoW4, dans deux modes, comme sur TWW3 : **à coût de ressources égal** (mêmes ressources dépensées de chaque côté) et **sans compter les ressources** : on ignore alors le coût, mais le jeu impose une **limite de population**, et c'est elle qui borne chaque camp (autant d'exemplaires que la limite de population le permet, comme le « 20 contre 20 » de TWW3). Il faut donc un simulateur de duel propre à DoW4, partagé navigateur / Node.
- Objectif de la tier list : pour chaque unité, savoir (1) **à quoi elle sert** (typologie d'usage), (2) **combien elle coûte** (production, renforcement, équipements), (3) **si elle est rentable** (efficacité par coût).
- Les catégories du jeu diffèrent de TWW3 : **types d'armure** (infanterie, véhicule, etc.), types de dégâts, infanterie / véhicule / monstre... à reprendre telles que le jeu les définit.

### Encore à trancher
- Source des données d'unités : **le propriétaire peut fournir des fichiers du jeu** ; à défaut, wikis.
- Détail du simulateur de duel DoW4 (renforcement en cours de combat, équipements, armure, couvert, capacités).
- Liste des typologies d'usage (anti-infanterie, anti-véhicule, ligne de front, etc.) et factions / modes visés.

## Conventions (reprises de TWW3)
- Interface, commentaires et messages de commit en **français**.
- Pas de dépendance ni de build : pages statiques.
- Les restes à faire sont dans `TODO.md` ; le détail technique dans `README.md`.

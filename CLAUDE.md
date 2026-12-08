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

### À trancher pour DoW4 (rien n'est décidé)
- Source des données d'unités (tables du jeu extractibles ? sinon wiki / saisie manuelle).
- Ce que « duel » veut dire dans DoW4 (STR, escouades, couvert, capacités, ressources de production) : le modèle de combat est probablement à repenser plutôt qu'à copier.
- Factions, modes de jeu (campagne / escarmouche / multijoueur) visés par le classement.
- Portée : ne reprendre d'abord que le noyau (données → duels → tier list), puis le reste.

## Conventions (reprises de TWW3)
- Interface, commentaires et messages de commit en **français**.
- Pas de dépendance ni de build : pages statiques.
- Les restes à faire sont dans `TODO.md` ; le détail technique dans `README.md`.

# Tier list des unités — Warhammer 40,000: Dawn of War IV

Projet voisin de [tww3-tierlist-units](https://github.com/Volminoduro/tww3-tierlist-units) (même idée globale), **adapté aux règles de Dawn of War IV**.

## Objectif

Une **tier list des unités**. Pour chaque unité, on veut savoir :
1. **À quoi elle sert** : typologie d'usage (anti-infanterie, anti-véhicule, ligne de front, etc.).
2. **Combien elle coûte** : production, renforcement, équipements.
3. **Si elle est rentable** : efficacité par rapport au coût.

## Périmètre

- **Actuellement en place :** tier list, base d'unités, laboratoire de duels et méthodologie.
- **Structure préparée (`src/sim/armySim.ts`, `src/types/dow4.ts`) :** variantes d'équipements (*wargear*) et compositions d'armée (validation budget / limite de population / Commandant, répartition par rôle, simulation multi-unités et classement Elo des factions).
- Le modèle est celui de **Dawn of War IV**, pas une copie du simulateur de TWW3. Les règles du jeu priment : renforcement, équipements et armes d'escouade, armure, couvert, capacités, ressources.
- Les catégories sont celles du jeu (`Infantry`, `Heavy infantry`, `Vehicle`, `Monster`), sans reliquats TWW3.

## Méthode : des duels à calcul unifié (replis heuristiques)

La tier list se déduit de **duels** (unité contre unité) joués par un simulateur propre à DoW4 (`src/sim/dow4Sim.ts`), selon un calcul unique appliqué à l'identique avec ou sans technologies de faction :

| Niveau | Règle d'alignement des deux camps |
|---|---|
| **1. Coût comparable (PPCM)** *(par défaut)* | Entre économies compatibles (non-Nécrons entre eux, ou Nécrons entre eux en Dominion) : alignement sur le PPCM exact des coûts dans la limite de pop, ou le meilleur ratio entier d'écart ≤ 10 %. Si le renforcement en combat est activé, son coût cumulé au fil du combat reste inclus dans cet écart légitime. |
| **2. Repli Population (PPCM via PGCD)** | Pour les duels inter-économies (Nécron vs non-Nécron) ou sans alignement de coût légitime : alignement sur le PPCM exact des coûts de population (`popB / PGCD` vs `popA / PGCD`). |
| **3. Repli Plafond de population** | Si aucun multiple commun de population ne tient dans la limite du mode (`200` en 1v1/2v2, `180` en 3v3) : chaque camp aligne le maximum permis par cette limite. |

## Données

Les données actuelles (`src/data/dow4Units.ts`, `src/data/dow4Metadata.ts`, `src/assets/game/`) couvrent les stats d'unités, coûts, typologies et icônes ; elles ont vocation à être affinées à partir des fichiers du jeu fournis par le propriétaire :
- stats d'unités (PV, armure, armes, dégâts, portée, vitesse) ;
- coûts (ressources, population) et **limite de population** ;
- renforcement et équipements ;
- textes de localisation (noms).

Voir aussi `TODO.md` (tâches) et `CLAUDE.md` (consignes).

## Développement local & Déploiement GitHub Pages

**Prérequis :** Node.js 22+

```bash
npm install
npm run dev      # serveur local sur http://localhost:3000
npm run build    # build statique dans ./dist
```

Le déploiement sur **GitHub Pages** est géré automatiquement par `.github/workflows/deploy.yml` à chaque push sur `main`. Dans **Settings → Pages → Build and deployment → Source**, choisir **GitHub Actions**.

## Conventions

Interface, commentaires et messages de commit en français.

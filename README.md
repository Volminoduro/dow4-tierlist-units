# Tier list des unités — Warhammer 40,000: Dawn of War IV

Projet voisin de [tww3-tierlist-units](https://github.com/Volminoduro/tww3-tierlist-units) (même idée globale), mais **adapté aux règles de Dawn of War IV**. Ce document résume ce qui a été décidé avec le propriétaire ; rien n'est encore développé.

## Objectif

Une **tier list des unités**. Pour chaque unité, on veut savoir :
1. **À quoi elle sert** : typologie d'usage (anti-infanterie, anti-véhicule, ligne de front, etc.).
2. **Combien elle coûte** : production, renforcement, équipements.
3. **Si elle est rentable** : efficacité par rapport au coût.

## Périmètre

- **Pour l'instant : la tier list seulement.** Pas de combat d'armées, de compositions ni de profil de campagne.
- Le modèle est celui de **Dawn of War IV**, pas une copie du simulateur de TWW3. Les règles du jeu priment : renforcement, équipements et armes d'escouade, armure, couvert, capacités, ressources.
- Les catégories sont celles du jeu (types d'armure, infanterie, véhicule, etc.), pas celles de TWW3.

## Méthode : des duels, dans deux modes

La tier list se déduit de **duels** (unité contre unité) joués par un simulateur propre à DoW4, partagé entre le navigateur et Node :

| Mode | Ce qui borne chaque camp |
|---|---|
| **À ressources égales** | Les deux camps dépensent la même quantité de ressources. |
| **Sans compter les ressources** | Le coût est ignoré, mais le jeu impose une **limite de population** : chaque camp aligne autant d'exemplaires que cette limite le permet (équivalent du « 20 contre 20 » de TWW3). |

Une unité qui prend peu de population est donc alignée en plus grand nombre dans le second mode.

## Données

Le propriétaire peut **fournir des fichiers du jeu** ; à défaut, on utilisera des wikis. Sont utiles surtout :
- stats d'unités (PV, armure, armes, dégâts, portée, vitesse) ;
- coûts (ressources, population) et **limite de population** ;
- renforcement et équipements ;
- textes de localisation (noms).

## Reste à trancher

- Source et format des données.
- Détail du simulateur de duel (renforcement en cours de combat, équipements, armure, couvert, capacités).
- Liste des typologies d'usage, factions et modes de jeu visés.

Voir aussi `TODO.md` (tâches) et `CLAUDE.md` (consignes pour Claude).

## Conventions

Interface, commentaires et messages de commit en français ; pages statiques, sans build ni dépendance.

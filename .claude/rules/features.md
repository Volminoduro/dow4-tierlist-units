# Features et échanges

| Feature | Fichiers | Dépend de | Utilisée par |
|---|---|---|---|
| duels | `src/sim/dow4Sim.ts`, `src/sim/duel*`, `src/data/duelsPresets.json`, `scripts/buildDuelsPresets.ts`, `DuelLabView.tsx` | donnees-jeu, tier-list (`RoleIcon.tsx`, `App.tsx`) | compositions, tier-list |
| compositions | `src/sim/armySim.ts`, `src/sim/comp*`, `src/data/compsPool.json`, `src/hooks/useCompsOptimizer.ts`, `scripts/buildCompsPool.ts`, `CompositionsView.tsx`, `ArmyBattleView.tsx` | duels, donnees-jeu, tier-list (`RoleIcon.tsx`) | tier-list |
| donnees-jeu | `src/data/dow4*.ts`, `src/sim/wargearLoadout.ts`, `src/types/dow4.ts`, `src/assets/game/` | aucune | duels, compositions, tier-list |
| tier-list | `src/App.tsx`, `src/main.tsx`, `src/index.css`, `src/data/i18n.ts`, `index.html`, `vite.config.ts`, autres fichiers de `src/components/` | duels, compositions, donnees-jeu | duels, compositions |

Le détail de chaque feature est dans `.claude/agents/<feature>.md`.

## Échanges entre threads
Si ta modification touche les fichiers ou le comportement d'une autre feature, ne la modifie pas : signale dans ton rapport au coordinateur la feature, le changement et ce qu'elle doit vérifier. Le coordinateur transmet au thread concerné.

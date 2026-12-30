import type { Lang } from '../types/dow4';

interface MethodologyViewProps {
  lang: Lang;
}

export function MethodologyView({ lang }: MethodologyViewProps) {
  if (lang === 'en') {
    return (
      <div className="dow-panel max-w-4xl space-y-6 rounded-md p-6 text-sm leading-relaxed text-stone-300">
        <h1 className="font-display text-3xl font-bold text-[#F0CA73]">
          Methodology & Dawn of War IV Combat Rules
        </h1>
        <p>
          Inspired by <strong className="text-stone-100">tww3-tierlist-units</strong>, this tier list uses <strong className="text-[#F0CA73]">Skirmish Mode</strong> rules of <strong className="text-stone-100">Warhammer 40,000: Dawn of War IV</strong> (200 pop in 1v1/2v2, 180 pop in 3v3, max 1 active Commander per player, unique relic unit limit of 1 such as the C&apos;tan Shard).
        </p>

        <section className="space-y-2 border-t border-[#252A36] pt-4">
          <h2 className="font-display text-xl font-bold text-stone-100">
            1. Unified Duel Calculation (Heuristic Fallbacks)
          </h2>
          <p>
            Every duel uses a single unified scaling cascade — applied identically with or without faction research
            technologies — without needing separate mode switches:
          </p>
          <ol className="list-decimal pl-5 space-y-1.5">
            <li>
              <strong className="text-[#F0CA73]">Comparable Resource Cost (LCM first):</strong> Whenever both units share
              a comparable economy (non-Necrons vs non-Necrons, or Necrons vs Necrons in Dominion), squad counts are
              aligned on the exact Least Common Multiple (LCM) of their costs within the population cap, or the closest
              integer ratio keeping the relative cost gap ≤ 10%. When in-combat reinforcement is enabled, reinforced
              models are paid dynamically during the fight and remain constrained by this legitimate cost gap.
            </li>
            <li>
              <strong className="text-[#F0CA73]">Fallback 1 — Population LCM (via GCD):</strong> For cross-economy duels
              (Necrons vs non-Necrons) or pairs where no legitimate cost ratio fits inside the population cap, squad
              counts are aligned on the exact LCM of their population costs (e.g.{' '}
              <code className="font-mono-num text-[#F0CA73]">popB / GCD</code> vs{' '}
              <code className="font-mono-num text-[#F0CA73]">popA / GCD</code>; 0-pop Commanders use an equivalent 10-pop
              slot to prevent 1-vs-40 asymmetry).
            </li>
            <li>
              <strong className="text-[#F0CA73]">Fallback 2 — Population Cap (200 / 180 pop):</strong> If no common
              population multiple fits inside the Skirmish cap (for example 13 vs 15 pop at 180 pop in 3v3), each side
              fields the maximum number of squads permitted by the cap.
            </li>
          </ol>
        </section>

        <section className="space-y-2 border-t border-[#252A36] pt-4">
          <h2 className="font-display text-xl font-bold text-stone-100">2. Dawn of War IV Combat Formulas</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-stone-100">Armour & Penetration:</strong> Every point of target Armour above weapon Penetration reduces damage by 8%, with a hard damage floor of 10%.
            </li>
            <li>
              <strong className="text-stone-100">Invulnerable Saves:</strong> Sustained factor uses <code className="font-mono-num text-[#F0CA73]">max(0.10, meleeMod * min(armourMult, 1 - invSave))</code>.
            </li>
            <li>
              <strong className="text-stone-100">Melee Specialists:</strong> Units flagged as Melee Specialists take 30% less melee damage (×0.7).
            </li>
            <li>
              <strong className="text-stone-100">Squad Model Loss & Area Weapons:</strong> Multi-model squads lose DPS proportionally as models fall. Blast and per-model-hit weapons scale against multi-model squads.
            </li>
            <li>
              <strong className="text-stone-100">Faction Passives &amp; Active Cooldown Abilities:</strong> Space Marines gain their Armour of Contempt HP buffer; Necron infantry automatically restores fallen models via Reanimation Protocols; Adeptus Mechanicus units and upgrades apply their Noosphere Network Strength production &amp; reinforce cost discount at their unlock level (-5% per level, or from level 4 for War Cohort Armoury vehicles). Innate and wargear-unlocked active abilities (grenade/missile volleys, psychic blasts, Telekine Dome, Chronometron, Chaplain litanies, Ferocious Roar, Self-Repair Mechanisms, Jump Packs…) are simulated periodically on their cooldowns in both duels and army battles. Infantry cover only applies while stationary and outside melee; in army battles it is limited to ranged squads behind the front line.
            </li>
            <li>
              <strong className="text-stone-100">Squad Wargear &amp; Faction Research Techs:</strong> Wargear variants with combat profiles (weapon swaps, squad-size upgrades, armour/HP buffs, active abilities) are evaluated against the same canonical 64-unit base roster to avoid weighting bias. You can display Base loadouts only, Best loadout per unit, or All variants side by side, and optionally toggle faction research technologies (0 resource cost, building research time only).
            </li>
          </ul>
        </section>
      </div>
    );
  }

  return (
    <div className="dow-panel max-w-4xl space-y-6 rounded-md p-6 text-sm leading-relaxed text-stone-300">
      <h1 className="font-display text-3xl font-bold text-[#F0CA73]">
        Méthode & Règles de combat Dawn of War IV
      </h1>
      <p>
        Transposition du concept de <strong className="text-stone-100">tww3-tierlist-units</strong> pour le{' '}
        <strong className="text-[#F0CA73]">mode Escarmouche (Skirmish)</strong> de{' '}
        <strong className="text-stone-100">Warhammer 40,000: Dawn of War IV</strong> (200 pop en 1v1/2v2, 180 pop en 3v3, 1 Commandant actif max par joueur, limite d’unité unique respectée comme le C’tan Shard) : chaque unité est évaluée à travers des duels simulés selon les formules officielles du jeu.
      </p>

      <section className="space-y-2 border-t border-[#252A36] pt-4">
        <h2 className="font-display text-xl font-bold text-stone-100">
          1. Calcul unifié des duels (replis heuristiques)
        </h2>
        <p>
          Tous les duels reposent sur un calcul unique à replis heuristiques — appliqué de manière identique avec ou sans
          technologies de faction :
        </p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F0CA73]">Par défaut — Coût comparable (PPCM) :</strong> lorsque les deux unités
            partagent une économie comparable (non-Nécrons entre eux, ou Nécrons entre eux en Dominion), les effectifs
            sont alignés sur le PPCM exact des coûts dans la limite de population, ou sur le meilleur ratio entier
            conservant un écart relatif de coût ≤ 10 %. Si le renforcement / réparation en combat est activé, le coût des
            figurines remplacées s’additionne au fur et à mesure de la bataille tout en restant borné par cet écart
            légitime.
          </li>
          <li>
            <strong className="text-[#F0CA73]">Repli 1 — Population (PPCM via PGCD) :</strong> pour les duels
            inter-économies (Nécron vs non-Nécron) ou lorsqu’aucun alignement légitime par coût ne tient dans le plafond
            de pop, les deux camps sont alignés sur le PPCM exact de leurs coûts de population (
            <code className="font-mono-num text-[#F0CA73]">popB / PGCD</code> contre{' '}
            <code className="font-mono-num text-[#F0CA73]">popA / PGCD</code> ; les Commandants à 0 pop reçoivent un
            équivalent de 10 pop afin d’éviter une asymétrie 1 contre 40).
          </li>
          <li>
            <strong className="text-[#F0CA73]">Repli 2 — Plafond de population (200 / 180 pop) :</strong> si aucun
            commun multiple de population ne rentre dans la limite du mode (ex. 13 contre 15 pop en 3v3 à 180 pop),
            chaque camp aligne le maximum permis par cette limite.
          </li>
        </ol>
      </section>

      <section className="space-y-2 border-t border-[#252A36] pt-4">
        <h2 className="font-display text-xl font-bold text-stone-100">2. Règles de combat DoW4 modélisées</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-stone-100">Armure & Pénétration :</strong> chaque point d’Armure au-dessus de la Pénétration (PA) de l’arme réduit les dégâts de 8 %, avec un plancher de 10 % minimum.
          </li>
          <li>
            <strong className="text-stone-100">Sauvegardes invulnérables :</strong> le facteur de dégâts subis vaut{' '}
            <code className="font-mono-num text-[#F0CA73]">max(0.10, modMêlée × min(multArmure, 1 − invuln))</code>.
          </li>
          <li>
            <strong className="text-stone-100">Spécialistes de mêlée :</strong> les unités marquées spécialistes de mêlée subissent ×0,7 dégâts au corps à corps.
          </li>
          <li>
            <strong className="text-stone-100">Multiplicateurs d’armure & Taille :</strong> chaque arme applique ses multiplicateurs exacts contre Infanterie, Infanterie lourde, Véhicule et Monstre, ainsi que ses chances de toucher selon la taille (Regular / Big). Les armes disposant de modes de tir alternatifs (ex. Heat Ray) sélectionnent automatiquement le mode le plus efficace à la distance courante.
          </li>
          <li>
            <strong className="text-stone-100">Perte de figurines & Armes de zone :</strong> les dégâts d’une escouade baissent au rythme des figurines perdues ; les armes à souffle/explosion (« each model hit » / blast) multiplient leur impact sur les escouades nombreuses.
          </li>
          <li>
            <strong className="text-stone-100">Passifs de faction, Capacités actives à cooldown &amp; Couvert :</strong> Armure du Mépris (bouclier de PV bonus Space Marines), retour progressif des figurines Nécrons (+1 fig. toutes les 14–20 s) et Gantelet Helix (+1 fig. / 9 s), réduction de coût du Réseau Noosphère (Adeptus Mechanicus : −5 % par niveau de déblocage de l’unité ou de son amélioration, ou à partir du niveau 4 pour les véhicules de la War Cohort Armoury), activation périodique sur cooldown des capacités actives innées et d’équipement (salves Fragstorm / Macro-Plasma / Disruptor, pouvoirs psychiques, Dôme Télékinétique, Chronométron, litanies de Chapelain, Rugissement Féroce, Auto-réparation, saut d’assaut…) en duel comme en combat d’armées, couvert d’infanterie à l’arrêt et hors mêlée (en combat d’armées : tireurs en retrait uniquement), pénalités de tir en mouvement (×0,7) et de tir dans une mêlée.
          </li>
          <li>
            <strong className="text-stone-100">Équipements d’escouade (Wargear) &amp; Technologies de faction :</strong> chaque variante d’équipement simulable (changement d’arme, agrandissement d’escouade, bonus de PV/armure, capacités actives) est évaluée face au même roster de référence (64 unités de base) afin d’éviter tout biais de pondération. Vous pouvez afficher uniquement l’équipement de base, le <em>Meilleur</em> équipement par unité, ou <em>Toutes</em> les variantes, et activer les technologies de recherche de faction (0 coût en ressources dans DoW4, temps de recherche uniquement).
          </li>
        </ul>
      </section>

      <section className="space-y-2 border-t border-[#252A36] pt-4">
        <h2 className="font-display text-xl font-bold text-stone-100">3. Typologies d’usage & Tiers S → F</h2>
        <p>
          Les rangs <strong className="text-[#F0CA73]">S → F</strong> reflètent le centile du taux de victoire et de la marge moyenne en duel. Les 6 typologies d’usage (Anti-Infanterie, Anti-Infanterie lourde, Anti-Véhicule, Encaissement, Appui feu, Choc & Mobilité) sont calculées en centiles (0–100) sur la distribution des unités régulières, puis les Commandants sont projetés sur cette même échelle afin qu’ils ne faussent pas le calibrage des escouades normales.
        </p>
      </section>
    </div>
  );
}

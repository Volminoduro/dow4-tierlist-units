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
          <h2 className="font-display text-xl font-bold text-stone-100">1. Two Duel Modes</h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-[#F0CA73]">Population Cap Mode (Default across all 4 factions):</strong> Resource costs are ignored; each side fields as many squads as allowed by the game&apos;s population cap (200 in 1v1/2v2, 180 in 3v3). Because Necrons use a unique Dominion economy with dynamic Power Node cost reductions, population is the only exact shared currency across all 4 armies. Commanders (0 pop) remain capped at 1.
            </li>
            <li>
              <strong className="text-[#F0CA73]">Equal Resource Cost:</strong> Both sides spend the same normalized resource budget (ideal within a faction, or among Requisition/Power armies). By default, Necron vs non-Necron duels automatically fall back to Population scaling (can be disabled in Advanced Settings to test a manual Dominion conversion rate). Commanders are capped at 1 per side.
            </li>
          </ul>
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
              <strong className="text-stone-100">Faction Passives:</strong> Space Marines gain their Armour of Contempt HP buffer; Necron infantry automatically restores fallen models via Reanimation Protocols.
            </li>
            <li>
              <strong className="text-stone-100">Squad Wargear &amp; Faction Research Techs:</strong> Wargear variants with combat profiles (weapon swaps, squad-size upgrades, armour/HP buffs) are evaluated against the same canonical 63-unit base roster to avoid weighting bias. You can display Base loadouts only, Best loadout per unit, or All variants side by side, and optionally toggle faction research technologies (0 resource cost, building research time only).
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
        <h2 className="font-display text-xl font-bold text-stone-100">1. Deux modes de duels</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            <strong className="text-[#F0CA73]">Limite de population (mode par défaut inter-factions) :</strong> le coût en ressources est ignoré et chaque camp aligne autant d’escouades que la limite de population du jeu le permet (200 en 1v1/2v2 ou 180 en 3v3). Les Nécrons fonctionnant sur une économie unique en Dominion (avec réductions dynamiques via les nœuds d’énergie), la population est la seule devise strictement commune aux 4 factions. Les Commandants restent plafonnés à 1 exemplaire.
          </li>
          <li>
            <strong className="text-[#F0CA73]">À ressources égales :</strong> les deux camps dépensent le même budget en ressources (idéal en mono-faction, ou entre armées Réquisition + Énergie avec 1 Énergie = 15 Réq. par défaut). Par défaut, tout duel opposant un Nécron à une autre faction bascule automatiquement sur la population (option désactivable dans les réglages avancés pour tester un taux Dominion ↔ Réq. manuel).
          </li>
        </ul>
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
            <strong className="text-stone-100">Passifs de faction & Couvert :</strong> Armure du Mépris (bouclier de PV bonus Space Marines), retour progressif des figurines Nécrons (+1 fig. toutes les 14–20 s), couvert d’infanterie hors mêlée, pénalités de tir en mouvement (×0,7) et de tir dans une mêlée.
          </li>
          <li>
            <strong className="text-stone-100">Équipements d’escouade (Wargear) &amp; Technologies de faction :</strong> chaque variante d’équipement simulable (changement d’arme, agrandissement d’escouade, bonus de PV/armure) est évaluée face au même roster de référence (63 unités de base) afin d’éviter tout biais de pondération. Vous pouvez afficher uniquement l’équipement de base, le <em>Meilleur</em> équipement par unité, ou <em>Toutes</em> les variantes, et activer les technologies de recherche de faction (0 coût en ressources dans DoW4, temps de recherche uniquement).
          </li>
        </ul>
      </section>

      <section className="space-y-2 border-t border-[#252A36] pt-4">
        <h2 className="font-display text-xl font-bold text-stone-100">3. Typologies d’usage & Tiers S → F</h2>
        <p>
          Les rangs <strong className="text-[#F0CA73]">S → F</strong> reflètent le centile du taux de victoire et de la marge moyenne en duel. Les 6 typologies d’usage (Anti-Infanterie, Anti-Infanterie lourde, Anti-Véhicule, Ligne de front, Appui feu, Choc & Mobilité) sont calculées en centiles (0–100) sur la distribution des unités régulières, puis les Commandants sont projetés sur cette même échelle afin qu’ils ne faussent pas le calibrage des escouades normales.
        </p>
      </section>
    </div>
  );
}

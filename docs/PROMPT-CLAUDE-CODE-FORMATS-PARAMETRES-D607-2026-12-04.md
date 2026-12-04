# Claude Code — paramètres d'exécution par format : conformité à la liste simplifiée (D-604, D-607, D-608) — 04/12/2026

Mission : vérifier puis corriger, dans les formats dépliés de la Composition (D-628), que **les paramètres affichés pour chaque format sont ceux de la liste simplifiée** (classe A : le code rejoint des règles déjà écrites). Sources, branche `docs/planification-grille-creneaux` (à lire sans la fusionner) : document `docs/KODJO-Formats-entrainement-2026-11-02.md` § 9.7 (D-604, champs utiles par contexte), § 9.9 (D-607, tableau « Réglages d'exercice par format »), § 9.10 (D-608) ; implémentation d'origine : branche `feat/formats-reglages-d607-d608-20261126` et `FormatModelScreen.tsx`. Lis aussi `docs/AGENTS.md` et `CLAUDE.md`.

Constat : le développement des formats dépliés (D-625 à D-629) n'a pas repris la liste simplifiée. Les prompts précédents demandaient de réutiliser les composants et les écrans Figma sans citer cette liste ; la liste est la référence de **ce que chaque bloc de paramètres doit contenir**, les écrans Figma en sont la mise en page.

## Liste de référence (D-607, D-608)

| Format | Paramètres propres à afficher |
|---|---|
| Tabata, 30/30, HIIT | Cadence ; objectif de répétitions facultatif (s'il est renseigné : résultat saisi après l'exécution, sinon aucun résultat) ; paramètre global « Nombre de Tabata / de 30/30 / de HIIT » : nombre de tours du circuit en « À la suite », nombre de cycles en « En alternance » ; « Repos entre les cycles » seulement si ce nombre est supérieur à 1 |
| Renforcement | Valeur (répétitions ou durée selon le Mode, validation possible en Durée) ; Cadence |
| Superset | Tableau standard par tour (identiques ou variables), charge si besoin ; Cadence ; « Récupération après le tour » vide : « — » ; validation possible en Durée |
| Progression | Cadence ; **aucune pause globale** (la pause se règle par série dans le tableau) |
| EMOM | Intervalle propre à chaque mouvement et à chaque tour ; plus d'un tour : tableau par série (objectif, intervalle, charge) ; « Dans chaque intervalle » : intervalle de chaque tour partagé, la modification se répercute sur les autres mouvements ; paramètre global « Nombre d'EMOM » (mêmes règles que ci-dessus) |
| AMRAP | Condition d'arrêt « À l'échec » ou « À l'objectif » |
| For time | Condition d'arrêt toujours « À l'objectif » : ligne **non affichée** ; paramètre global « Nombre de For time » (mêmes règles) |
| À l'échec, Death by, Exercice libre | Champs de leurs sections respectives (§ 9.7, § 12) |

Général : « De chaque côté » par le menu natif iOS ; 5 mouvements au plus par format ; le clavier ne masque jamais le champ saisi.

## Écarts connus dans les écrans Figma (la liste prévaut, Figma sera corrigé)
- Progression : l'écran dessine une ligne « Pause 1’00’’ » ; D-607 la supprime. Ne l'affiche pas.
- Tabata, 30/30, HIIT, EMOM, For time : les écrans ne montrent pas le paramètre global « Nombre de Tabata / de 30/30 / d'EMOM / de For time ». Affiche-le selon D-607 en réutilisant la ligne « Nombre de tours » existante.

## À faire
1. **Audit d'abord** : pour chaque format déplié, dresser dans le rapport le tableau « paramètre attendu | présent / absent / en trop ». Aucune correction avant ce tableau.
2. Corriger **uniquement** les écarts relevés, en réutilisant la logique existante de `FormatModelScreen.tsx` et des écrans de format (pas de réécriture, pas de nouveau composant si un existant convient).
3. Baseline gelée : PRESERVE calculs, stockage, modale de sélection des mouvements, exécution, tout ce qui est conforme ; CHANGE les paramètres affichés par format ; FORBIDDEN remplacer une primitive native, réécrire les tests en masse. Tout besoin hors périmètre : `SCOPE_EXPANSION_REQUIRED`.

Tests : un test par format qui vérifie la liste des lignes de paramètres affichées ; Progression sans ligne de pause globale ; For time sans ligne « Condition d'arrêt » ; « Nombre de … » présent pour Tabata, 30/30, HIIT, EMOM, For time et « Repos entre les cycles » seulement au-delà de 1. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : rapport de mission dans `.github/orchestration/reports/` (tableau d'audit, PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git). Synchronisation : classe A (règles D-604, D-607, D-608). À vérifier sur iPhone : les paramètres de chaque format dans la Composition.

---

# Texte à coller dans la session Claude Code

Les formats dépliés n'ont pas repris la liste simplifiée des paramètres par format (D-604, D-607, D-608). Lis docs/PROMPT-CLAUDE-CODE-FORMATS-PARAMETRES-D607-2026-12-04.md (branche docs/planification-grille-creneaux, sans la fusionner) : fais d'abord l'audit format par format (tableau attendu / présent / absent / en trop dans le rapport), puis corrige uniquement les écarts en réutilisant FormatModelScreen.tsx et la logique existante. Deux points où la liste prévaut sur Figma : Progression sans pause globale ; paramètre global « Nombre de Tabata / 30/30 / HIIT / EMOM / For time » affiché. Commit dédié sans fusion, rapport de mission dans .github/orchestration/reports/.

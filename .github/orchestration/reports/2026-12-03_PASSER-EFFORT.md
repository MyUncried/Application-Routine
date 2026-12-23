# 2026-12-03 — PASSER-EFFORT — « Passer » en pause des formats et symbole « Fait » (D-635, D-637)

## Identifiant et objectif

- Mission : PASSER-EFFORT, suite de la recette du lot « Abandon format » (le test af-pause est KO).
- Objectif : appliquer D-623 et D-624 de la branche `docs/planification-grille-creneaux`, renumérotés ici D-635 (mis à jour) et D-637 (nouveau).
  - En pause d'un format : Pause grisée sur fond transparent ; bouton « Passer », toujours présent, grisé s'il ne reste rien après.
  - Effet de « Passer » : saute l'effort en cours en EMOM ; clôt le bloc avec son résultat partiel en Death by, AMRAP et For time.
  - Symbole « Fait » sur le bouton de validation.
- Retour de Hermann (cahier, 03/12), recopié :
  - af-pause : « a) Le bouton Pause lorsqu'il est activé est grisé avec un fond carré blanc, il doit grisé avec un fond transparent. b) En pause, remplacer le bouton de droite par un bouton « Passer » (toujours présent, grisé s'il ne reste rien après) qui saute l'effort en cours en EMOM, ou clôt le bloc avec son résultat partiel en Death by, AMRAP et For time ; pendant l'exécution, le bouton de validation porte le symbole « Fait ». »
  - af-autres-formats : « Même comportement, mais à corriger comme pour EMOM. »
  - af-dernier : « OK, mais à corriger comme pour EMOM. »
- Sources lues sans fusion (`git show origin/docs/planification-grille-creneaux:…`) :
  - `docs/PROMPT-CLAUDE-CODE-ABANDON-FORMAT-2026-12-02.md` (réécrit pour « Passer ») ;
  - registre ch07, section « Exécution — passer un effort ou un bloc, symbole « Fait » — D-623, D-624 » ;
  - diff du ch13.

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-ABANDON`, branche `feat/passer-effort`, partie de la recette `9731fc209` (qui contient D-635 et D-636).

## Périmètre demandé et traité

Les boutons de l'état En pause des quatre formats, le symbole « Fait », la Pause grisée transparente, l'i18n fr/en, l'accessibilité, les tests et la documentation sont traités en entier. Seule l'extension de « Fait » au bouton 48 standard reste ouverte (À CLARIFIER 1).

## Interprétations retenues

- **EMOM, effort suivant**, suivi dans l'ordre d'exécution existant du moteur, sans recalcul :
  - « Dans l'intervalle » (Circuit porteur, une fenêtre par tour, membres dans l'ordre) : l'effort suivant est le premier travail d'un autre exercice dans la même fenêtre. Après le dernier exercice, la fenêtre se termine et la suivante s'ouvre aussitôt : le tour suivant commence à l'appui, sans attendre l'échéance.
  - « À la suite » (une portée par exercice, une fenêtre par tour) : l'effort suivant est la fenêtre suivante du même exercice, puis, après la dernière, l'exercice suivant. Cela donne A1 → A2 → B1 → B2 → élément suivant.
  - « En alternance » (ancien) : une portée par exercice et par tour ; la fin de la portée passe au membre suivant (ordre existant).
- **EMOM, effort passé** : la fenêtre est enregistrée « non terminée » (`terminated: false`), sans répétitions à déclarer (`toDeclare: false`, `partialRepetitions: null`). La durée tenue est relevée pour une Série en Durée, comme à l'échéance. Aucune feuille ne s'ouvre.
  - Sur le dernier effort, l'élément se termine par le chemin naturel (`endElement`). Une feuille « Fin de l'EMOM » peut apparaître pour des fenêtres antérieures restées à déclarer, comme en fin normale.
  - L'étape en cours est fermée « interrompue » (exercice partiel), comme pour l'Arrêt.
- **Death by, AMRAP, For time** : chemin validé en recette, inchangé (feuille de fin, résultat de l'Arrêt `onStop`, élément suivant). Seuls le libellé et la règle « grisé au lieu de masqué » changent.
- **Présence** (`formatSkippable`) : « Passer » est actif s'il reste un effort dans le format (EMOM, `hasNextEffort`) ou un élément après lui (`formatAbandonable`, inchangé). Sinon il est grisé : inactif, annoncé désactivé, liseré et texte gris.
- **Bouton** : « Passer » sur une ligne, Inter SemiBold 16, rond de 72, liseré 2 et texte bleu principal sur fond blanc.
- **Annonces** : « Passer cet effort » (EMOM) ; « Passer le reste du bloc et continuer » (Death by, AMRAP, For time) ; anglais : « Skip this effort », « Skip the rest of the block and continue », libellé « Skip ».
- **Pause grisée transparente** : correction faite dans le composant d'icône. Le carré blanc 48 de l'asset `execution-pause-desactive.svg` est retiré ; cela vaut partout où cette Pause grisée apparaît.
- **« Fait »** : correction faite dans le composant d'icône. `ICONS.next72` pointe vers la coche bleue (`execution-succes.svg`). `ICONS.next72Inactive` pointe vers un nouvel asset, `execution-fait-72-inactif.svg` (coche grise sur fond blanc, modèle du « Suivant » 72 inactif). Cela couvre les boutons de validation 72 de l'EMOM, du Death by et du « Suivant » du For time et de l'AMRAP. Annonce « Fait » pendant le travail ; le « Suivant » du compte à rebours initial garde « Exercice suivant ».
- **Command moteur** : `ABANDON` est conservée (nom technique). Elle délègue à `Pilot.onSkip` quand le format sait sauter un seul effort.

## PRESERVE / CHANGE / FORBIDDEN démontrés

| Élément | Statut | Preuve |
|---|---|---|
| Arrêt et sa confirmation | PRESERVE | Test « Arrêt depuis la pause d'un Format » ; suites For time, EMOM, AMRAP et Death by vertes |
| Feuilles de fin, chemin Death by / AMRAP / For time (af-abandon, af-synthese) | PRESERVE | Tests « « Passer » → feuille de fin, résultat partiel incomplet » ×3, inchangés sauf le titre |
| Ordre d'exécution des efforts | PRESERVE | `onSkip` réutilise `openWindow` / `endElement` et l'ordre des étapes de la fenêtre ; tests A1→A2→B1→B2 et « Dans l'intervalle » |
| Calculs et stockage | PRESERVE | Aucun type persisté ni migration ; résultats de fenêtre au format existant |
| Circuit autour d'un format (af-circuit) | PRESERVE | `abandonFormat.circuit.d635.test.ts` vert |
| Exercice libre, Tabata (af-libre-tabata) | PRESERVE | Test « exercice libre » ; Tabata sans portée de format |
| Boutons de l'état En pause | CHANGE | « Passer » toujours présent, grisé ; EMOM sans feuille |
| Symbole « Fait » | CHANGE | ICONS du composant ; annonce « Fait » (test) |
| Pause grisée | CHANGE | Asset sans fond |
| Primitive native, nouvel écran de résultat, calculs, réécriture des tests en masse | FORBIDDEN (respecté) | Seul le fichier de tests D-635 a été adapté (annotations datées) |

## Tests et résultats

- `npx tsc --noEmit` : exit 0.
- `npx jest src/features/execution src/domain src/shared/i18n --maxWorkers=1` : 165 suites, 2879 tests, tous verts (exit 0).
- Nouveau `src/domain/execution/__tests__/passerEffort.emom.d635.test.ts` (5 tests) :
  - « Dans l'intervalle » A1 → B1 → A2 → B2 → z ;
  - « Dans l'intervalle », EMOM dernier élément : « Passer » grisé au seul B2 ;
  - « À la suite » A1 → A2 → B1 → B2 → z, jamais l'exercice suivant avant le dernier tour ;
  - « À la suite », dernier élément : B2 grisé ;
  - effort passé : fenêtre non terminée, sans répétitions.
- `ExecutionScreen.abandonFormat.d635.test.tsx` (22 tests, adaptés avec annotation datée) :
  - libellé « Passer » et annonces par format ;
  - « Passer » grisé au dernier élément pour Death by, AMRAP et For time (l'appui ne fait rien) ;
  - EMOM : saut sans feuille jusqu'au dernier effort (grisé), puis élément suivant ;
  - annonce « Fait ».
- Aucun navigateur, aucun contrôle visuel. Une suite verte ne remplace pas l'iPhone.

## À CLARIFIER

1. **« Fait » sur le bouton 48 standard « Exercice suivant »** (exercice libre et circuits standards). Il n'est pas changé : la spécification dit « tous les écrans d'exécution où ce bouton existe », mais elle place aussi l'exercice libre en PRESERVE, et ce bouton peut sauter un exercice avant son terme (Partielle). Seuls les boutons de validation 72 des formats portent « Fait ».
2. **« + Tour » (For time, AMRAP)** : bouton à libellé propre, laissé tel quel. **Succès ✓ du For time** : déjà une coche, annonce « Valider et passer à la suite » conservée.
3. **EMOM « Dans l'intervalle »** : passer le dernier exercice d'un tour ouvre la fenêtre suivante immédiatement (le temps restant de la fenêtre est abandonné). C'est l'interprétation de « lance l'effort suivant ».
4. **EMOM** : les répétitions faites d'un effort passé ne sont jamais demandées (effort passé = non fait). Si Hermann veut une saisie, il faudra une feuille.

## Vérifications à faire sur iPhone

- Pause grisée sur fond transparent, sans carré blanc.
- Libellé « Passer » lisible sur une ligne.
- EMOM « Dans l'intervalle » : A → B dans le même intervalle, puis tour suivant.
- EMOM « À la suite » : A1 → A2 → B1 → B2 → élément suivant.
- « Passer » grisé sur le dernier effort d'un EMOM dernier élément, et en Death by, AMRAP et For time dernier élément.
- Death by, AMRAP, For time : feuille de fin, résultat incomplet, élément suivant (inchangé).
- Symbole « Fait » (coche bleue, et grise quand le bouton est inactif) sur le bouton de validation des formats pendant l'exécution.

## Fichiers modifiés

- `src/domain/execution/kernel.ts`
- `src/domain/execution/policies/emom.ts`
- `src/features/execution/ExecutionScreen.tsx`
- `src/shared/i18n/resources/frExecution.ts`
- `src/shared/i18n/resources/enExecution.ts`
- `assets/icons/execution-pause-desactive.svg`
- `assets/icons/execution-fait-72-inactif.svg` (nouveau)
- `src/domain/execution/__tests__/passerEffort.emom.d635.test.ts` (nouveau)
- `src/features/execution/__tests__/ExecutionScreen.abandonFormat.d635.test.tsx`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` : D-635 mis à jour, avec les phrases de Hermann recopiées et les annotations datées « Abandon format » et « masqué » ; nouvelle entrée D-637 (ex-D-624, mention de renumérotation).
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` : CE-FMT-06 §7 annoté.
- Ce rapport.

Synchronisation : classe B (évolution validée par la recette du 03/12).

## Commit final et état Git

- Code, tests et docs : `6ee46d7c8`.
- Rapport : commit documentaire suivant, rattaché à `6ee46d7c8`.
- Aucun push, merge, rebase, reset ni `git stash`. Ni `C:\Dev\KODJO-SERVE` ni la jonction n'ont été touchés.

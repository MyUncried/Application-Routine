# 2026-12-11 — RECETTE-SYNTHESE-AUTRES-REMARQUES

## Identifiant et objectif

Demande de Hermann (11/12/2026) : « Tu peux vérifier le cahier de recette, et corriger aussi les points de Autres Remarques. »

- KO du cahier sur `r1112-synthese-suppression` : « Après Supprimer, un écran blanc avec retour et le nom de la séance s'affiche. […] Il ne faut pas générer cet écran et revenir directement soit au catalogue de séance, soit à l'agenda en fonction de l'écran à partir duquel on a lancé la séance. »
- Autres remarques a) : pause du dernier tour en For time.
- Autres remarques b) : barre du clavier de saisie des objectifs — liste des unités.
- Hors périmètre, par instruction (« Ecarts à traiter lorsque ce sera demandé explicitement ») : e1 (clavier non synchronisé), e2 (latences).

## Branche et commit de départ

`feat/formats-presentation-champs` (PR #473), départ `128fee0e8`.

## Périmètre traité

### KO r1112-synthese-suppression — commit `b85498d64` (déjà poussé)

Cause : `ExecutionService.discardFinished()` remettait l'exécution active à `null` avant le fondu de sortie ; l'écran d'exécution se redessinait alors sans exécution (écran blanc, retour, nom de la séance). Correction : l'exécution reste en mémoire jusqu'à `release()` ; la sortie (`leave`) libère le service puis revient à l'écran de départ (`router.back()`, ou l'accueil sans historique). Registre D-683 annoté.

### a) For time — pause du dernier tour (D-681 (19), classe B)

Règle de Hermann : « seule la pause du dernier tour du dernier exercice ne doit pas exister, celle du dernier tour des autres mouvements doit être active » (buy-in, boucle, buy-out).

- Domaine : `forTimeParameters(…, followedInBlock)` garde la pause du dernier tour quand un autre mouvement du même bloc suit ; `forTimeValuesOf` la relit.
- Tableau : `ForTimeBlocks` affiche la pause de la dernière colonne, sauf pour le dernier mouvement du bloc.
- Exécution : `plan.ts` (`forTimeFollowedMembers`) joue la pause finale d'un mouvement suivi d'un autre de son bloc ; la pause entre les côtés n'est pas concernée.

### b) Barre du clavier — liste des unités (D-684, classe B)

- `KeyboardAccessoryBar` : nouvelle prop `unitMenu`. Au repos : unité, « À l'échec » (si permis), chevrons, Fermer. Un appui court ouvre la liste : 4 boutons de même taille (m / km ou yd / mi, Répétitions, Durée). L'unité courante est sélectionnée. Un choix referme la liste et rétablit la barre. Pendant que la liste est ouverte, la barre habituelle reste montée mais masquée (`display: none`) : un démontage cassait ses animations natives. L'appui long en Distance (choix du système) est inchangé.
- Feuille (exercice libre et feuilles de paramètres) : sur les champs d'objectif.
  - m / km passe en Distance, ou change l'unité de la cellule (valeur convertie).
  - Répétitions et Durée changent le Mode ; une Durée refusée est grisée.
- Tableaux des formats : la barre Répétitions | Durée est remplacée par la liste.
  - Distance admise en For time seulement ; ailleurs, m / km sont grisés.
  - Une ligne sans unité (EMOM, Renforcement…) ouvre la liste d'emblée.
- Non modifiés : la saisie de fin de série (synthèse) et les autres champs (charge, pause, réglages).

## PRESERVE / CHANGE / FORBIDDEN (b)

- **PRESERVE.** Ces éléments restent inchangés :
  - l'appui long en Distance, son triangle et le choix Système métrique / impérial (tests de la barre et de la feuille) ;
  - les systèmes et les unités : départ en ft en impérial ; `toggledUnit` / `unitCycle` non modifiés ;
  - les barres des autres champs.
- **CHANGE.** Ce qui change :
  - l'ordre de la barre des objectifs ;
  - l'appui court, qui ouvre la liste.
- **FORBIDDEN.** Aucune nouvelle modale (la liste est dans la barre) et aucun nouveau geste.

## Synchronisation code / documentation

- a) Classe B : registre D-681 (19) ajouté. Formulations contraires annotées : D-681 (3), (6), (7), (10), (17).
- b) Classe B : registre D-684 ajouté ; D-666 (2) annoté ; `docs/KODJO-Formats-entrainement-2026-11-02.md` annoté aux trois mentions « barre Répétitions | Durée ».
- KO : classe A au sens de D-683 (sortie directe), registre annoté (commit `b85498d64`).
- Aucun patch vers la branche documentaire : les mentions concernées sont toutes sur cette branche.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- Nouveaux tests :
  - `KeyboardAccessoryBar.uniteListe1112.test.tsx` (7) : ordre au repos, deux systèmes, chaque choix, barre rétablie, appui long puis liste rouverte, ligne sans unité ;
  - `FormatModelScreen.uniteListe1112.test.tsx` (2) : Renforcement, For time (km, système impérial, yd / mi) ;
  - `ExecutionParametersSheet.distance.test.tsx` : liste des unités de l'exercice libre (métrique et impérial), appui long ;
  - `forTime.pauseTours1112.test.ts` : pauses du dernier tour par bloc ;
  - `forTime.series.pre11.test.ts` : écriture et relecture.
- Tests mis à jour :
  - `forTime.recette1711` : la pause du dernier tour de « a » est jouée ;
  - `mouvementsFormats0612` : pause dans la dernière colonne ;
  - `ExecutionParametersSheet.distance` : liste au lieu de la bascule ft → yd, nouvel ordre de la barre.
- Exécution, domaine For time, formats et feuille : voir la section « Résultats » ci-dessous.

## Comparaison historique (échecs hors changement)

- `CompositionScreen.mouvementsFormats0612` › « Sans par défaut … » échoue à l'étape « Sans » : le tiroir « Autres paramètres » est replié après la saisie de pauses dans le tableau.
  - Reproduit, test inchangé, sur `1e2a5964c`, `ad469d1ea`, `cda556e44`, `bc772cf4c`, `a78461a3e` et HEAD (worktrees temporaires, supprimés ensuite).
  - Le rapport `2026-12-11_FORTIME-RECETTE-KO-1112.md` le déclarait réussi. Cette affirmation n'est pas confirmée.
  - Mécanisme plausible : la relecture des paramètres après une modification du tableau (`parametersRevision`, commit `b07648c8b` du 09/12) remonte la feuille.
  - Attribution : plausible, non démontrée. Non corrigé (hors périmètre).
- 13 suites (SQLite MFN, Composition, jetons d'interface, fenêtre des formats…) échouent déjà à HEAD : 37 tests échoués à HEAD, 32 avec ces changements. Sans rapport ; non corrigées.

## Hypothèses non démontrées

- Le mécanisme de repli du tiroir ci-dessus.
- Le rendu des 4 boutons sur iPhone (largeur suffisante pour « Répétitions »).

## À vérifier sur iPhone

- 4 boutons de même taille, lisibilité, zone de toucher ≥ 44 pt.
- Passage de Répétitions à km au clavier : la case change de pavé sans fermer le clavier.
- For time : pause visible et jouée au dernier tour d'un mouvement suivi d'un autre ; aucune après le dernier mouvement du bloc.
- Synthèse : Supprimer revient directement au Catalogue ou à l'Agenda.

## Fichiers modifiés

Voir le commit : `plan.ts`, `formatModels.ts`, `formatReedit.ts`, `ForTimeBlocks.tsx`, `FormatModelScreen.tsx`, `KeyboardAccessoryBar.tsx`, `ExecutionParametersSheet.tsx`, les tests listés, le registre ch07, `KODJO-Formats-entrainement-2026-11-02.md` et ce rapport.

## Résultats

- `npx tsc --noEmit -p .` : aucune erreur.
- a) Exécution (domaine, écrans) et sessions (domaine), plus FormatModelScreen, CompositionScreen.forTime, mouvementsFormats0612, formats.recette et ExecutionParametersSheet. Ce passage a eu lieu avant les changements b) : 163 suites, 2 396 tests réussis, 35 ignorés, 1 échec. Cet échec est ancien (voir « Comparaison historique »).
- Après b), vérification ciblée avec `--maxWorkers=1` sur KeyboardAccessoryBar (signe, liste), formatKeyboard, FormatModelScreen.uniteListe1112, ExecutionParametersSheet.distance, ExecutionParametersSheet.keyboard0611, endSession.valeursSaisies0812, forTime.pauseTours1112, forTime.recette1711, forTime.series.pre11 et formatReedit : 11 suites, 96 tests réussis.
- **Non exécuté jusqu'au bout.** La comparaison complète HEAD / modifications des grandes suites (ExecutionParametersSheet.test, CompositionScreen.test, FormatModelScreen.*) a été arrêtée par Claude Code : la machine manquait de mémoire. Metro 8081 a été arrêté de la même façon. Aucun des deux n'a été relancé. Les 13 suites sans rapport ci-dessus ont, elles, été comparées.

## État Git

Commit de livraison ci-dessous, poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans la branche d'intégration locale `integration/fortime-programmes-20261211`. Fichiers non suivis antérieurs (`a/`, `ExecutionScreen.emomDuree.test.tsx`, `ExecutionScreen.forTimeDuree.test.tsx`) laissés tels quels.

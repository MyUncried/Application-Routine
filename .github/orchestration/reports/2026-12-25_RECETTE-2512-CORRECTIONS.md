# 2026-12-25 — RECETTE-2512-CORRECTIONS

## Mission
Corriger les écarts KO du cahier « Recette Programmes » et les « Autres remarques » (A à N) saisis par Hermann le 25/12/2026. e1 et e2 exclus (« à traiter lorsque ce sera demandé explicitement »).

## Départ
Intégration `integration/fortime-programmes-20261211` @ f9c192368. Cinq branches créées depuis cette base, une par lot, travaillées en parallèle par des sous-agents, fusionnées une à une dans l'intégration (fetch + pull --ff-only avant chaque fusion).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : tout comportement non cité par Hermann ; composants partagés (changements par option désactivée par défaut) ; Historique et Plan pour d714 ; menu d'appui long « Terminer la phase » (F) ; libellés « en pause » non cités (G).
- CHANGE : points A–N (hors e1/e2), lignes KO d711-ajout-cycle-v2, d714-expire, cycles-repos-perso-v2.
- FORBIDDEN : merge vers main, rebase/reset/force-push, Metro 8081, données de l'iPhone.

## Lots, constats et corrections
| Lot | Branche @ commit | Fusion | Points |
|---|---|---|---|
| Expiration | fix/recette-2512-expiration @ aff4758b4 | d7fa7cbcf | d714-expire : les 3 cartes grises étaient des traces « Supprimée » (D-568) gardées sans limite par l'Agenda ; elles n'y restent plus que le jour même (rétablissables). Classe A (D-714). |
| Date / sélection | fix/recette-2512-date-selection @ 11063656e | d360d9d35 | d : option `fixedBottom` de PlanningPopover, bas fixe pendant le thème. e : zone figée remontée sous le fondu de la ContextBand, fond opaque. Classe B (doc programme, ch. 13 CE-UI-04). |
| Catalogue programmes | fix/recette-2512-catalogue-programmes @ 6a326769f | 3c2593af8 | a : onglet et vue découplés, carrousel aussi pour Terminés. b : vue par défaut par onglet (carrousel / liste), choix conservé par onglet pendant l'écran. c : ordre fixe Carrousel puis Liste. Classe B (ch. 07, ch. 13 CE-PROG-01 ; DSF D-721 préparé en patch, non appliqué). |
| Cycles / phases | fix/recette-2512-cycles-phases @ 1abfc0484 | 9e3b5a80d | F : marque `terminated`, carte « Phase terminée manuellement » grisée. G : « Aucune séance » (menu + synthèse de la planification). N : « Ajouter un cycle avant/après » en cycles. J : phases enregistrées dès le « + » (cause plausible, non démontrée sur appareil). B pour F/G/N, A pour J ; registre préparé en patch, non appliqué. |
| Paliers | fix/recette-2512-paliers @ 3c7d6900d | 3aaa62727 | H : `unitMenu.bare` (sans cadre ni « Distance », cadres égaux centrés). I : Répétition coche Jours. d711-ajout-cycle-v2 : synthèse des paliers lue sur le brouillon. M : frise avec les paliers d'une routine rattachée non enregistrée (partiel). L : réserve clavier seulement au premier plan, pas de défilement si tout tient. K : non reproduit. cycles-repos-perso-v2 : « Autre » en jours seulement. B pour H/I/L/repos, A pour d711/M ; registre préparé en patch, non appliqué. |

## Hypothèses non démontrées
- J : cause démontrée en test, attribution à l'iPhone plausible ; vidéo non lue (trop lourde pour l'outil).
- L : cause probable (réserve clavier sous une feuille) ; K supposé de même cause.

## Non corrigé / questions ouvertes
- M : la routine ouverte avant enregistrement n'a pas de ligne Paliers (D-633) ; questions : doit-elle s'ouvrir déjà rattachée ? routine plus courte en cycles (D-711 « hors de ce format ») ?
- G : « en pause » restant dans la carte de routine et le rappel de l'écran Paliers.
- F : menu d'appui long inchangé.
- d714 : séances identiques dans des routines différentes ; traces supprimées passées visibles seulement dans le Plan.
- A : carrousel des terminés non dessiné dans Figma.
- Registre ch. 07 (D-633, D-703, D-711, D-713, D-721) : corrections préparées en patch sous `_bmad-output/`, à appliquer sur `docs/programmes-paliers-reconciliation-20261210`.

## Tests
- Chaque lot : tsc 0, eslint propre, jest ciblé vert (détails dans les messages de commit).
- Intégration @ 3aaa62727 : `npx tsc --noEmit -p .` 0 erreur ; `npx jest src/features/programs src/domain/programs src/features/planning src/features/activities src/features/sessions/__tests__/CatalogueScreen.test.tsx --maxWorkers=2` : 179 suites, 2177 réussis, 1 échec `ExecutionParametersSheet.test.tsx` › PRE4-3.8/AC7, qui échoue aussi sur la base f9c192368 (antérieur, hors périmètre).

## À vérifier sur iPhone
Toutes les corrections ; en priorité J, K, L (non reproduits sur appareil), le bas fixe de la modale (d), l'interstice (e), le centrage des unités (H).

## Cahier
« Recette Programmes » version 1798206620-5dcc : versions d714-expire-v2, d711-ajout-cycle-v3, cycles-repos-perso-v3 ; section « Corrections de la recette du 25/12 », lignes 716 à 722 (A, B, F, J, I, M, K). Points de présentation (C, D, E, G, H, L, N) sans ligne.

## Fichiers modifiés
Voir les cinq branches ci-dessus ; ce rapport.

## Commit final / état Git
Voir la fin de la conversation (commit de ce rapport sur feat/catalogue-seances-pastilles-format-20261224).

## Suite — réponses de Hermann (25/12)
Réponses textuelles : « Oui, la croix d'un programme doit annuler tout ce qui a été fait depuis l'ouverture du programme. » ; « Oui il faut l'étendre, il n'y a pas d'exception. » ; « Oui tous les deux pour être cohérent. » ; « Oui, si la phase est déjà terminée. »
- fix/recette-2512-cycles-phases @ 571843f78, fusion 3f200312f : F appui long « Phase terminée manuellement » grisée ; G carte de routine et rappel Paliers « aucune séance ». Classe B (patch registre complété, non appliqué).
- fix/recette-2512-paliers @ 88f5b6d80, fusion f1ffe3677 : M routine rattachée ouverte rattachée (ligne Paliers), croix qui rétablit routine et paliers (remplace contre-recette 23/11 (l)) ; routine plus courte étendue à tout le programme en cycles (remplace D-711 point 7). Classe B (patch registre, non appliqué).
- Décision technique à confirmer : routine sans répétition non étendue.
- Question 5 (expiration de créneaux uniques sur la même séance dans deux routines) : règle expliquée, choix laissé à Hermann.
- Tests intégration @ f1ffe3677 : tsc 0 ; `npx jest src/features/programs src/features/planning src/domain --maxWorkers=2` : 245 suites, 3825 réussis, 0 échec.
- Cahier version 1798211322-9870 : r2512-phase-terminee-v2, lignes 723 et 724.

## Suite — question 5 tranchée (25/12)
Réponse textuelle de Hermann : « l'expiration ne joue qu'entre créneaux d'une même routine. Deux routines qui contiennent la même séance restent indépendantes. »
- Classe A : le code s'y conforme déjà. `withExpiry` (`src/domain/planning/occurrences.ts`) ne reçoit que les occurrences d'une routine (`routineOccurrences`) ; aucun lien entre routines par la séance. Aucun code modifié, aucun test ajouté.
- Documentation : précision à porter dans D-540 avec le patch registre déjà préparé (non appliqué, chapitre 07 absent de la branche d'intégration).
- Cahier : aucune ligne (comportement inchangé).

## Suite — test 718 KO (25/12)
Hermann : « Test 718 : je termine une phase qui doit se terminer dans le semaine. Lorsque je fais un appui long, le popover affiche toujours l'option de terminer la phase, au lieux de mentionner que le cycle est déjà terminé. »
- Cause démontrée : pour une phase qui finit d'elle-même cette semaine, `terminatePhase` ne réduit rien et ne pose pas la marque `terminated` ; l'écran affiche seulement le message du point 105 et rien n'est écrit.
- Correction, classe B : fix/recette-2512-phase-terminee-semaine @ d8df9544a, fusion intégration 3472d6188 (poussée). Le message du point 105 est gardé ; à « OK », la marque est enregistrée sans changer de dates ; carte et appui long montrent « Phase terminée manuellement », grisée. Brouillon modifié : message seul [interprétation]. Fichiers : `ProgramSheetScreen.tsx`, `frPrograms.ts`, `enPrograms.ts`, `ProgramScreens.test.tsx`, `_bmad-output/programmes-cycles-d711/spec-cycles.md` (ancienne formulation annotée remplacée). Registre 07 : à reporter avec le patch préparé (non appliqué).
- Tests : tsc 0 (branche et intégration) ; `npx jest src/features/programs --maxWorkers=2` : 45 suites, 500 réussis.
- Cahier version 1798221167-e238 : r2512-phase-terminee-v3 (ligne 718).
- À vérifier sur iPhone : la ligne 718 v3.

## Suite — croix d'une création avec routine (25/12)
Hermann : « Création d'un programme de type cycle, création d'une routine, annulation de la création du programme avec le croix : la liste des programmes terminés est affichée au lieu du carrousel des programmes, le programme apparaît dans la liste des programmes actifs, sortir et revenir de l'écran, ou appuyer sur Terminés oui Actifs, fais disparaître le programme de la liste des programmes actifs. Je l'attends simplement à revenir sur le carrousel des programmes actifs, sans création du programme. »
- Cause démontrée (test qui échoue sans la correction) : la croix annule en arrière-plan (`discardModalWork`, au démontage de l'écran), après que le catalogue a déjà relu la liste à son retour au premier plan ; le programme supprimé restait affiché.
- Correction, classe A (p4-croix, « La croix doit tout annuler ») : fix/recette-2512-croix-creation @ bdca5a83f, fusion intégration bd2938672 (poussée). `ProgramService.onProgramsChanged`, émis à la fin de `discardModalWork` ; `useProgramSummaries` relit la liste. Fichiers : `ProgramService.ts`, `ProgramCatalogue.tsx`, `ProgramCreationAbandon.integration.test.tsx`, `ProgramChoiceSheet.test.tsx` (simulacre complété).
- Non démontré : l'affichage en liste au lieu du carrousel. Aucun chemin du code ne change l'onglet ou la vue au retour ; non reproduit. À revoir sur iPhone ; capture demandée s'il persiste.
- Tests : tsc 0 (branche et intégration) ; `npx jest src/features/programs src/features/planning src/features/sessions/__tests__/CatalogueScreen --maxWorkers=2` : 85 suites, 892 réussis, 1 ignoré.
- Écart d'outillage : deux remplacements ponctuels faits avec `sed -i` (tests), contrairement à la consigne ; diff vérifié, fichiers sans résidu.
- Cahier version 1798222484-b5c3 : ligne 725 r2512-croix-creation-routine.

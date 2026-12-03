# Recette 38 — retour après arrêt au compte à rebours, AMRAP en répétitions, « N AMRAP » (02/12/2026)

## Identifiant et objectif
Cahier de recette (lot 36 terminé), « corrige les écarts et ce qui reste des autres remarques » : test r37-arret-compte-a-rebours (KO), constats a et b du 02/12/2026.

## Branche et commit de départ
`fix/recette-38-arret-amrap` depuis `recette/agenda-axe-20261124` @ `edd092db9` (worktree `C:\Dev\KODJO-R29`). Un sous-agent sur l'AMRAP (domaine, Composition, page du format) ; le reste et l'intégration dans la session principale.

## Périmètre traité

| Point | Traitement | Cause |
|---|---|---|
| r37-arret-compte-a-rebours (KO) | `ExecutionScreen.stopSession` : après `discardBeforeStart`, toujours `close()` (Exécution effacée → `router.back()` vers l'Agenda, le catalogue…) ; état `launchedFrom` / `returnedTo` retiré | Choix du lot 36 (retour à « Avant la séance ») contraire à l'attente de Hermann |
| Constat a (voile orange) | Rendu impossible : on ne revient plus sur « Avant la séance » après un tel arrêt | Plausible : état de pause du lancement précédent conservé au nouveau départ depuis le même écran |
| Constat b-1 (AMRAP) | `isLastAmrapRepetitionsMember` (`circuitRoles.ts`), refus `AMRAP_LAST_REPETITIONS` (`memberRemovalBlock` : suppression et sortie du circuit dans la Composition) ; `amrapLastRepetitionsRemovalLocked` (`formatModels.ts`) sur la page du format ; alerte native « Un AMRAP doit garder au moins un exercice en répétitions. » | Règle du 05/11 (registre l. 1596) limitée au passage en Durée sur la page du format |
| Constat b-2 | `beforeSession.ts` : AMRAP → « N AMRAP » (nombre de blocs) | Démontrée : `tours(repeatCount)` pour tous les formats |

## Classe documentaire
Classe B : registre ch. 07 nouvelle ligne **D-629** ; D-628 (3) annoté ; Formats (règle de la boucle) ; Catalogues (« proposition non arbitrée ») ; DSF Avant la séance (ligne du circuit).

## Preuves et tests
- `npx tsc --noEmit` et Jest complet : voir le message de livraison.
- Nouveaux : `amrapRepetitions.recette0212` (domaine), `CompositionScreen.amrapRepetitions0212`, `FormatModelScreen.amrapRepetitions0212` (9 tests, 8 en échec avant) ; `beforeSession.d577` (+1 « 2 AMRAP »). Modifié : `ExecutionScreen.arretCompteARebours` (retour à l'écran d'origine ; anciennes attentes en commentaire daté).

## À CLARIFIER
1. AMRAP : passage en Durée du dernier exercice en Répétitions depuis la modale de la Composition (aujourd'hui seule la page du format le bloque) ; passage en buy-in ; AMRAP déjà enregistré avec une boucle tout en Durée.

## Vérifications restant à faire sur iPhone
1. Lancer depuis l'Agenda, puis depuis le catalogue ; arrêter pendant le compte à rebours : retour à l'écran de lancement.
2. AMRAP (une répétition, une durée) : supprimer l'exercice en répétitions (Composition, page du format) → refus avec message.
3. Écran de démarrage d'une séance AMRAP : « N AMRAP ».

## Fichiers modifiés
`src/features/execution/ExecutionScreen.tsx`, `beforeSession.ts`, `src/domain/sessions/circuitRoles.ts`, `formatModels.ts`, `layoutMoves.ts`, `src/features/sessions/CompositionScreen.tsx`, `FormatModelScreen.tsx`, i18n (`fr.ts`, `enScreensComposition.ts`, `enScreensActivities.ts`), tests listés, docs listés, ce rapport.

## Commit final et état Git
Renseignés dans le message de livraison.

## Complément du 02/12/2026 — réponses aux À CLARIFIER

Hermann : « Oui, dans la modale de la composition aussi » ; « C'est déjà le cas » (buy-in) ; « Non » (AMRAP déjà tout en Durée).
- `circuitRoles.ts` `forTimeDurationRefused` : AMRAP ajouté — Durée refusée (option grisée, message « Au moins un exercice reste en répétitions : la durée n'est pas disponible pour celui-ci. ») au dernier exercice de la boucle encore en Répétitions, dans la modale de la Composition comme dans celle de la page du format. Un exercice déjà en Durée n'est jamais signalé (réponse « Non »).
- Tests : `amrapRepetitions.recette0212` (+2) ; `src/domain/sessions`, `src/features/activities`, `FormatModelScreen*`, `CompositionScreen.amrap*` : tous réussis.
- Docs : D-629 annoté (réponses). Branche `fix/amrap-duree-modale` depuis `380f4d31c`.

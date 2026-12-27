# 2026-12-27 — D718-ARCHIVAGE-SEANCE

## Objectif

Recette du 27/12/2026 (Hermann), écarts o et p :

- o) Archivage d'une séance utilisée par des routines (D-718, registre ch. 07, branche `docs/programmes-paliers-reconciliation-20261210`, commit `a8169325e` ; remplace D-023).
- p) Le snackbar d'archivage et de restauration d'une séance s'affiche sur la barre de navigation ; il doit être un peu au-dessus.

## Branche et commit de départ

- Worktree : `C:\Dev\KODJO-WE`
- Branche : `feat/d718-archivage-seance`, créée depuis `origin/integration/fortime-programmes-20261211`
- Commit de départ : `fd7ee9be9` (Merge fix/aucune-retour-repetition)

## Périmètre demandé

1. Confirmation native si l'archivage touche au moins une routine (de programme ou non), qui nomme chaque routine et son sort (« terminée » ou « continue sans <séance> »), avec Confirmer / Abandonner. Abandonner : rien n'est archivé. Le snackbar « Séance archivée — Annuler » seulement si aucune routine n'est touchée.
2. Routine à séance unique terminée à la confirmation : créneaux à venir retirés ; créneaux passés, historique et rattachement de la séance conservés.
3. Parcours : séance archivée gardée dans les créneaux à venir, grisée, mention « archivée » ; sautée au lancement ; hors de la durée, du décompte du parcours et du N de « x / N » (D-717). Parcours terminé seulement si toutes ses séances sont archivées.
4. Restauration : dans un parcours, la séance redevient disponible ; une routine terminée le reste.
5. Avertissement « séance indisponible » sur la routine : lisible, style d'alerte.
6. p) Snackbar au-dessus de la barre de navigation.

## Périmètre traité

Tout le périmètre ci-dessus. Les points d'interprétation sont listés dans « À clarifier ».

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : archivage / restauration / suppression des séances (`SessionService`, dépôt inchangés) ; cycle de vie des routines (état calculé D-540, aucun nouvel état) ; historique et exécutions (aucune exécution touchée ; créneaux commencés gardés) ; suppression d'une routine depuis le Journal ou un programme (`deleteRoutine`, D-722) inchangée ; Plan et frise du programme (sans `isArchived` : séance archivée masquée comme avant) ; rappels (une séance archivée n'est toujours pas rappelée).
- CHANGE : flux « Archiver » du Catalogue des séances ; `PlanningService.archiveImpact` / `endRoutine` ; cartes de l'Agenda (séance archivée) ; « N » du tableau de bord ; durée et décompte de la carte de routine du programme ; formulaire de planification (séance archivée gardée, avertissement d'alerte) ; ancrage du snackbar.
- FORBIDDEN respecté : aucune routine ni exécution supprimée (`endRoutine` n'appelle jamais `repository.delete`) ; aucune règle non citée ; pas de refactoring hors périmètre.

## Analyse historique (commits concernés)

- `6fe62f608` (28/10/2026, PRE-8 E.5) : archivage immédiat + snackbar, sans aucune confirmation — « Aucune Routine n'existe dans le code » (commentaire de `SessionService.archiveSession`). La confirmation D-023 n'a jamais été implémentée ; la routine restait donc active. Défaut d'origine : introduit là, détecté par la recette du 26/12 (D-718).
- `39e74f3fa` (D-553) : `isPlannable` des cartes de l'Agenda — une séance archivée est masquée (ni grisée ni mentionnée).
- `PlanningScreen` (« Contenus indisponibles… retirés à l'enregistrement ») : la séance archivée sortait de la routine à la première modification — incompatible avec la restauration dans un parcours (D-718, point 4).
- `09ace2afd` (D-722) : routine commencée « terminée à la date du jour » (répétition arrêtée, créneaux non commencés retirés). Mécanisme réutilisé, mais sans la branche « jamais commencée → suppression » (FORBIDDEN ici).
- p) `e1659ea33` (24/11/2026, D-595 « Liste sous la barre ») : la liste des séances descend sous la barre de navigation (`bottomInset`), l'ancre du snackbar restée à 16 du bas de la liste, donc sous la barre. Attribution : démontrée (seul changement d'ancrage de la liste ; le Journal ancre déjà au-dessus de la barre avec `navigationBarTotalHeight() + insets.bottom + 16`).

## Modifications réalisées

- `PlanningService.archiveImpact(sessionId, activeSessionIds)` : routines actives (D-540) qui portent la séance ; `ends` vrai si aucune autre séance de la routine n'est active.
- `PlanningService.endRoutine(routineId, endOn = aujourd'hui)` : répétition arrêtée à la date du jour (au début si la routine commence plus tard), échéance de fin oubliée, créneaux non commencés à venir ou rattrapables retirés, jusqu'à ce qu'aucun ne le reste. Jamais de suppression.
- `PlanningService.periodDone/periodProgress(…, isArchived)` : séance archivée non réalisée hors du N ; rang de chaîne décalé par la séance sautée : exécution cherchée par sa séance dans le créneau.
- `ProgramService` : nouvelle dépendance `archivedSessionIds` (câblée dans `SessionServiceProvider`), passée au carrousel et aux cartes du catalogue des programmes.
- `SessionCatalogueList` : « Archiver » → `archiveImpact` ; routines touchées : `Alert.alert` (titre « Archiver « <séance> » ? », une ligne par routine, Abandonner / Confirmer) ; Confirmer : archivage puis `endRoutine` des routines « terminée », sans snackbar ; sinon archivage immédiat + snackbar. Snackbar ancré au-dessus de la barre quand la liste est dessous (`bottomInset + marge basse + 16`).
- `agendaCards` (`isArchived`) + `CalendarWeekScreen` + `RoutineAgendaCard` (`archived`) : carte grisée (textes gris, photo atténuée), mention « · archivée », aucune action ; la première séance jouée porte l'heure et « Démarrer » ; rangs de la chaîne sans la séance archivée.
- `PlanningScreen` : séance archivée gardée dans la routine enregistrée (rang et pastilles), ni affichée ni comptée dans la durée ; avertissements en style d'alerte (`type.body`, `colors.danger`) : « {n} séance indisponible retirée… » (supprimée) et « {n} séance archivée : sautée au lancement, elle reste dans la routine. » (archivée).
- `ProgramSheetScreen` : carte de routine — durée et « N séances » sans la séance archivée.
- i18n fr / en.

## Synchronisation code / documentation

Classe **B** (décision explicite D-718, déjà écrite au registre sur la branche docs, `a8169325e`, D-023 annoté).

- Mis à jour sur cette branche, formulations D-023 annotées « Remplacé … par D-718 », texte d'origine conservé :
  - `docs/Specifications-fonctionnelles/03 – Parcours utilisateur.md` (archivage depuis le Catalogue)
  - `docs/Specifications-fonctionnelles/09 – Modèle de données fonctionnel.md` (deux passages)
  - `docs/Specifications-fonctionnelles/10 – Processus métier et règles métier transverses.md` (avertissement de tête, RM-008, suppression)
  - `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` (avertissement, contrat « Confirmer l’archivage d’une Séance planifiée »)
- Registre (ch. 07) : aucun patch — D-718 et l'annotation de D-023 sont déjà sur la branche docs (`a8169325e`). La copie du registre présente sur la ligne d'intégration n'est pas modifiée (pas de fusion).

## Tests

- `npx tsc --noEmit -p .` : OK.
- ESLint sur les fichiers modifiés : aucune nouvelle erreur (erreurs existantes de `ProgramSheetScreen.tsx` et `ProgramService.ts`, lignes non touchées).
- Jest (`--maxWorkers=2`) :
  - `src/features/planning/__tests__/archivageSeance.d718.test.ts` (nouveau) : 9/9.
  - `src/features/sessions/__tests__/SessionCatalogueList.e5.test.tsx` : 15/15 (dont 4 nouveaux : confirmation, Abandonner, aucune routine, snackbar).
  - `src/features/planning/__tests__/CalendarWeekScreen.integration.test.tsx` : 46/46 (test « Séance archivée » mis à jour selon D-718, nouveau test parcours + restauration).
  - `src/features/planning/__tests__/PlanningScreen.integration.test.tsx` : 63/63 (nouveau test D-718).
  - Aussi verts : `agendaSeances`, `agendaHistorique.d714`, `RoutineAgendaCard.d599`, `deletedOccurrenceTrace`, `planWeek`, `PlanningScreen.cycles.d711`, `PlanningScreen.programmeDeuxPlanifications`, `ProgramService`, `programActiveCarousel.d721`, `programLot1.persistence`, `ProgramScreens`, `CatalogueLifecycle.e7`, `CatalogueScreen` (test, e4, e6, cat1, grille4, r0611).
- Non lancé : test de migration (demande de Hermann).

## À clarifier

- Créneaux passés d'une routine terminée : le modèle D-540 rend de nouveau rattrapable le dernier créneau expiré quand les suivants sont retirés ; pour que la routine soit « terminée », ces créneaux non commencés sont retirés aussi. Gardés : créneaux exécutés (historique) et créneaux expirés qui précèdent un créneau gardé.
- Routines existantes dont la séance a été archivée avant ce correctif : elles ne sont pas terminées rétroactivement (pas de migration demandée) ; leurs créneaux à venir montrent la séance grisée « archivée ».
- Texte « {n} séance archivée : sautée au lancement, elle reste dans la routine. » (formulaire de planification) : formulation de Claude, à valider.
- Séance archivée d'un créneau passé : présentée « Expirée » (ni Démarrer ni Rattraper), elle ne rend pas le jour « À rattraper » ; choix technique.

## À vérifier sur iPhone

Les 5 points de la recette de Hermann, plus : la position du snackbar au-dessus de la barre (archivage et restauration), le rendu grisé et la mention « archivée » dans l'Agenda, la lisibilité de l'avertissement du formulaire.

## Fichiers modifiés

- `src/features/planning/PlanningService.ts`
- `src/features/planning/agendaCards.ts`
- `src/features/planning/CalendarWeekScreen.tsx`
- `src/features/planning/RoutineAgendaCard.tsx`
- `src/features/planning/PlanningScreen.tsx`
- `src/features/programs/ProgramService.ts`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/sessions/SessionCatalogueList.tsx`
- `src/features/sessions/SessionServiceProvider.tsx`
- `src/shared/i18n/resources/fr.ts`, `enCore.ts`, `frPlanning.ts`, `enPlanning.ts`
- Tests : `src/features/planning/__tests__/archivageSeance.d718.test.ts` (nouveau), `CalendarWeekScreen.integration.test.tsx`, `PlanningScreen.integration.test.tsx`, `src/features/sessions/__tests__/SessionCatalogueList.e5.test.tsx`
- Documentation : chapitres 03, 09, 10, 13 (voir ci-dessus)
- Ce rapport

## Commit final et état Git

Commit unique sur `feat/d718-archivage-seance` (hash communiqué dans le compte rendu de livraison) ; rien poussé, rien fusionné. Fichiers non suivis préexistants du worktree non concernés : aucun.

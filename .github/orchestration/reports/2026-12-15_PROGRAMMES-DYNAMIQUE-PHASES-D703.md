# 2026-12-15 — PROGRAMMES-DYNAMIQUE-PHASES-D703 (lot 1 : dynamique des phases)

## Mission

- **Identifiant :** PROGRAMMES-DYNAMIQUE-PHASES-D703.
- **Objectif :** demande de Hermann du 15/12/2026, « Programme — dynamique des phases (D-703) puis page « Nouveau programme » (D-704) ». Ce rapport couvre le lot 1, D-703, à livrer et à tester d'abord.
- **Méthode :** BMAD. Aucun protocole d'orchestration V1.3 ni VNext.
- **Branche :** `programmes/lot-5-paliers-20261214`.
- **Commit de départ :** `d68cce175`. C'est le commit de l'inventaire préalable ; le code part de `e2b14def2`.
- **Sources :** branche `docs/programmes-paliers-reconciliation-20261210`, commit `c91dc3da8`, lue sans fusion. On y trouve :
  - le registre D-703, avec les annotations de D-633, D-670, D-673 et D-691 ;
  - le contrat CE-PROG-02-C.

## Périmètre

- **Demandé :** les points 0 à 8 du lot 1 (recette, règles 1 à 7, migration). Il faut aussi les tests, la règle de synchronisation code/documentation et la liste des vérifications sur iPhone.
- **Traité :** tout le lot 1. Le lot 2 (D-704) n'est pas commencé.

## Constats : causes de la recette iPhone du 15/12/2026

Chaque cas a été reproduit par un test temporaire avant toute correction. Le détail est dans `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`, section « Recette ». En résumé :

- **« + » prenait la moitié de la phase précédente (P5, P-4).** Cinq phases d'une semaine étaient donc impossibles. C'est la cause démontrée du premier constat.
- **La semaine partielle s'ajoutait à la phase 1 (P4).** Les deux phases de 2 semaines s'affichaient « 20 jours », et l'alerte annonçait un dépassement de 6 jours. Cause démontrée.
- **« + » grisé.** Il lisait les périodes enregistrées, pas la durée affichée. Cause démontrée.
- **« Durée non modifiable ».** Cause plausible, non démontrée : effet de la fraction et du dépassement, plus la phase unique en lecture seule (P-3).

## Modifications réalisées

Classe B (évolution validée par Hermann). Le détail des règles livrées, des règles remplacées et des interprétations À CLARIFIER est dans `spec-d703.md`.

- **Domaine.**
  - `programCalendar.ts` : semaine partielle, somme des phases, réglage équilibré, durée d'une phase unique.
  - `phaseMutations.ts` : ajout, insertion avant ou après, redimensionnement et « Terminer » en fin libre ou fixe ; confirmations `CONFIRM` LATER ou EARLIER.
  - `ProgramStructure.ts` : `phasesHidden` et `phasesDriveDuration`.
  - `phaseSumMigration.ts` : conversion utilisée par la migration.
- **Écran.**
  - `ProgramSheetScreen.tsx` :
    - interrupteur natif « Phases » ;
    - « Pendant » et « Fin » grisés quand les phases font la durée ;
    - menu des phases ;
    - confirmations natives de report ou d'avance de la fin ;
    - plus d'« Ajouter une phase » dans le bouton flottant.
  - `ProgramPlan.tsx` : cadres uniformes, cadre « + » de 32 pt, menu contextuel natif `ContextMenu` d'`@expo/ui/swift-ui` à l'appui long.
  - `ProgramPhases.tsx` : libellé gris « Phase N ».
  - `ProgramService.ts` : un programme sans réglage est créé sans phases.
  - `ProgramStructureCard.tsx` : type `SettingResult`.
  - Libellés FR et EN : ajouts seulement.
- **Base de données.**
  - Migration 064 (`migration064.ts`), avec `DATABASE_VERSION` passée à 64.
  - Règle appliquée :
    - la semaine partielle entre dans la phase 1 ;
    - durée = somme des phases ;
    - si les phases sont plus courtes, la dernière garde ses jours ;
    - si elles dépassaient, la fin recule ;
    - une phase unique sans nom est masquée.
  - Aucune routine, échéance ni palier n'est touché.
- **Documentation.**
  - `spec-d703.md`, avec la preuve PRESERVE.
  - Ce rapport.
  - Aucune source normative à modifier : D-703 et ses annotations sont déjà écrites sur la branche de documentation. Aucun patch n'a été préparé.

## Preuve PRESERVE

Voir le tableau de `spec-d703.md`. Chaque élément PRESERVE de l'inventaire est inchangé, avec un seul écart déclaré, À CLARIFIER n° 1 :

- **Règle préservée :** « Pendant » s'affiche en semaines quand la durée en est un nombre entier, sinon en jours.
- **Écart :** en hebdomadaire avec phases, « Pendant » compte les semaines du calendrier touchées. C'est la règle 6 (« une semaine partielle compte comme une semaine »).

Point corrigé avant livraison : la durée de la phase unique avait été rendue modifiable dans sa carte. Elle est revenue en lecture seule (P-3, PRESERVE). C'est « Pendant » qui la règle.

## Preuves et tests

- **Typage** : `npx tsc --noEmit -p .` ne signale aucune erreur.
- **Lint** : `npx eslint src/features/programs src/domain/programs …/migration064.ts` ne signale ni erreur ni avertissement.
- **Suites ciblées** : programmes (domaine et écrans), base de données et migrations, toutes vertes.
  - `phaseDynamics.d703.test.ts` : 29 tests (recette, règles 1 à 7, migration).
  - `phaseMutations.test.ts` : 15 tests.
  - `ProgramScreens.test.tsx` : 61 tests.
  - `dayStrip.frise-jour.test.tsx` : 16 tests.
  - Tests des migrations : version 64 attendue.
- **Suite complète** (`npx jest -w 2`) :
  - 643 suites passent, 18 échouent et 4 sont ignorées ;
  - 8 395 tests passent et 43 échouent.
  - Les 18 suites en échec (sessions, composition, exécution, MFN, `formatsWindowRoute`, `pre4Story11Controls`) échouent à l'identique sur la base `d68cce175`, sans les changements de ce lot. Cette base a été rejouée dans un worktree temporaire, supprimé ensuite : 18 suites et 43 tests en échec, mêmes fichiers.
  - Ces échecs existaient avant ce lot et sont hors périmètre ; aucun n'est causé par lui.
- Aucun contrôle visuel automatique, conformément à la règle. Une suite verte ne remplace pas la recette sur iPhone.

## Hypothèses non démontrées

- La cause du constat « durée non modifiable » (voir plus haut).
- Le rendu du menu contextuel natif et du cadre « + » sur l'appareil. Aucun contrôle visuel automatique n'a été fait, conformément à la règle.

## Non corrigé ou hors périmètre

- Lot 2 (D-704) : à suivre.
- Les interprétations À CLARIFIER 1 à 10 de `spec-d703.md` sont à valider par Hermann.

## À vérifier sur iPhone

1. Fin libre, hebdomadaire, début un mardi :
   - activer « Phases » ;
   - créer 5 phases d'une semaine avec « + » ;
   - vérifier la fin un dimanche, l'absence d'alerte de dépassement, et que chaque cadre et chaque carte affichent « 1 semaine ».
2. La dernière phase dure 2 semaines : « + » est actif et la nouvelle phase dure 2 semaines.
3. Changer la durée d'une phase dans sa carte : les suivantes et la fin se décalent, sans question.
4. Pendant et Fin :
   - en gris avec plusieurs phases ;
   - « Pendant » modifiable avec une seule phase ;
   - les deux modifiables sans phases.
5. Interrupteur « Phases » :
   - sans phases, aucun cadre ;
   - activé, la phase 1 est sélectionnée, carte ouverte, Nom vide avec « Phase 1 » en gris ;
   - grisé à partir de 2 phases.
6. Appui long sur une phase : le menu natif propose « Ajouter une phase avant », « Ajouter une phase après », et « Supprimer la phase » en rouge (ou « Terminer la phase » pour la phase en cours).
7. Fin fixe :
   - allonger une phase prend sur la suivante ;
   - la suivante d'une seule semaine déclenche « Reporter la date de fin ? » ;
   - Annuler ne change rien ;
   - raccourcir la dernière phase déclenche « Avancer la date de fin ? ».
8. « Terminer la phase » :
   - fin libre : la fin avance ;
   - fin fixe : la suivante s'allonge.
9. Le bouton flottant ne propose plus « Ajouter une phase ».
10. Programmes existants après la mise à jour :
    - mêmes dates de phases ;
    - plus d'alerte de dépassement ;
    - un programme à phase unique sans nom n'a plus de cadre de phase, et la bande du calendrier est inchangée.
11. Routines liées à une échéance de phase, repos commençant à une phase, paliers « Au début de chaque phase » : ils suivent une phase insérée ou allongée.

## Fichiers modifiés

Commit `8a2f27c97` : 67 fichiers, 1 240 insertions et 471 suppressions.

- **Code**
  - `src/domain/programs/` : `ProgramStructure.ts`, `phaseMutations.ts`, `programCalendar.ts`, `phaseSumMigration.ts` (nouveau).
  - `src/features/programs/` : `ProgramPhases.tsx`, `ProgramPlan.tsx`, `ProgramService.ts`, `ProgramSheetScreen.tsx`, `ProgramStructureCard.tsx`.
  - `src/infrastructure/database/` : `constants.ts`, `migrateDatabase.ts`, `migrations/migration064.ts` (nouveau).
  - `src/shared/i18n/resources/` : `frPrograms.ts`, `enPrograms.ts`.
- **Tests**
  - Nouveau : `src/domain/programs/__tests__/phaseDynamics.d703.test.ts`.
  - Mis à jour : tests des programmes et tests des migrations (version 64).
- **Documentation**
  - `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`.
  - Ce rapport.
- **Cahier de recette** « Recette Programmes lot 2 » : points 93 à 101 ajoutés et bandeau passé à `8a2f27c97` (version de l'artefact `1797357418-7486`).

## Commit final et état Git

- **Commit du code :** `8a2f27c97`.
- **Commit du rapport :** commit documentaire qui suit, rattaché à `8a2f27c97`.
- **Branche :** `programmes/lot-5-paliers-20261214`, poussée sur `origin` sans force ni fusion.
- **Branche de documentation :** non touchée.
- **Worktree temporaire** `C:/Dev/zz-base-d703` : supprimé.
- **Metro (port 8084) :** non relancé.


## Complément — 15/12/2026 (soir) : « + » de la phase sélectionnée (PROG 19c)

- **Demande** :
  - remplacer le cadre « + » au bout de la ligne des phases par un « + » rond sur le bord droit de la phase sélectionnée ;
  - garder la sélection telle que décrite et l'appui long tel que développé.
- **Sources** :
  - registre `2e9df3afd` (branche de documentation, non fusionnée, non modifiée), points « Ajouter une phase » et « Sélection d'une phase » ;
  - Figma PROG 19c (14876:27200), en lecture seule.
- **Départ** : `d735081d5` sur `programmes/lot-5-paliers-20261214`.
- **Inventaire, preuve PRESERVE, classe et interprétations** : `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`, section « Complément du 15/12/2026 (soir) ».
- **Modifications** :
  - `ProgramPlan.tsx` :
    - le cadre « + » au bout de la ligne et le raccourcissement de la dernière phase sont retirés ;
    - un « + » rond est ajouté sur la phase sélectionnée (styles PROG 19c, suivi du bord visible par `rightEdgeTrack`, fonction existante) ;
    - les props `onAddFirst`/`addAvailable` deviennent `onAddAfter`/`addAfterAvailable`.
  - `ProgramSheetScreen.tsx` : le « + » appelle l'action existante `insertPhaseAction(id, "AFTER")`, et sa disponibilité suit la même règle que l'option « Ajouter une phase après » du menu.
- **PRESERVE démontré** :
  - le menu de l'appui long, `selectPhase`, `selectRoutine`, les mutations du domaine, `PhaseHeader`, la carte de phase et le bouton flottant ne sont pas modifiés : leurs lignes sont absentes du diff ;
  - les tests du menu, de la sélection et des mutations passent sans modification.
- **Tests** :
  - `tsc --noEmit` propre ;
  - `eslint` propre sur les fichiers touchés ;
  - `jest -w 2 src/features/programs src/domain/programs` : 40 suites et 423 tests réussis.
  - Les autres suites ne sont pas concernées et n'ont pas été relancées. Les 18 suites en échec avant ce lot, sans lien avec lui, restent celles du rapport principal.
- **À vérifier sur iPhone** (frise au jour, programme de 3 phases) :
  1. Sans phase sélectionnée, aucun « + » n'apparaît. Touche la phase 2 : un petit « + » rond bleu apparaît sur son bord droit, à cheval sur la phase 3. Il est le seul « + » de l'écran.
  2. Touche ce « + ». Attendu : une nouvelle phase apparaît entre la 2 et l'ancienne 3. Elle est sélectionnée, sa carte est ouverte et le « + » est passé sur son bord droit. En fin libre, elle a la durée de la phase 2.
  3. Sélectionne la dernière phase et touche « + ». Attendu : une phase s'ajoute à la fin. En fin fixe : une période, avec la question « Reporter la date de fin ? ».
  4. Touche à nouveau la phase sélectionnée : elle se désélectionne, sa carte se ferme et le « + » disparaît. Touche une routine : la sélection passe à la routine, sans « + ». Touche une zone vide de la frise : rien ne change.
  5. Sélectionne une phase dont le bord droit est hors de l'écran, puis fais défiler. Attendu : le « + » reste collé au bord droit visible, puis rejoint la jonction quand elle entre dans l'écran.
  6. L'appui long sur une phase ouvre toujours le même menu natif (avant, après, « Supprimer la phase » en rouge, « Terminer la phase » pour la phase en cours).
- **Commit et état Git** : voir le message final (commit de code et de documentation ci-dessous, branche poussée).

## Complément — 15/12/2026 (nuit) : repères de début et de fin (vue Plan, frise au jour)

- **Demande** : espace au-dessus des mois ; barres du début et de la fin en trait foncé, jusqu'en haut de cet espace, servant de mâts ; drapeau bleu (départ) et drapeau à damier (arrivée), étroits, ondulants, orientés à droite ; ils défilent avec la frise. Rien d'autre ne change.
- **Sources** :
  - registre `da3fe6245` (branche de documentation, non fusionnée, non modifiée), point « Repères de début et de fin (vue Plan, frise) » ;
  - Figma PROG 19c (14876:27200 ; repères 14885:1428 et 14885:1430), en lecture seule.
- **Départ** : `d34364150` sur `programmes/lot-5-paliers-20261214`.
- **Inventaire, classe B et interprétations** : `_bmad-output/programmes-dynamique-phases-d703-d704/spec-d703.md`, section « Complément du 15/12/2026 (nuit) ».
- **Modifications** :
  - `ProgramPlan.tsx` : espace de 11 au-dessus de la frise défilante ; nouvelle couche `DayStripEnds` (mâts `#14141F` de 1 et drapeaux de Figma), déplacée avec le défilement ; limite grise de la vue descendue de 11, sans autre changement ;
  - `dayStripLayout.ts` : `programEndIndex`.
- **PRESERVE démontré** :
  - `DayGrid`, `DayPhaseFrames` (cadres, « + »), `DayBar`, `DayStripContent` et la logique de défilement sont absents du diff ;
  - les tests existants de la frise (cadres, limites, mois, « + », défilement) passent sans modification.
- **Tests** :
  - `tsc --noEmit` propre ; `eslint` propre sur les fichiers touchés ;
  - `jest -w 2 src/features/programs src/domain/programs` : 40 suites et 425 tests réussis (2 nouveaux).
  - Les autres suites ne sont pas concernées et n'ont pas été relancées.
- **À vérifier sur iPhone** (Programme, vue Plan, frise au jour) :
  1. Ouvre un programme au début de sa frise. Attendu : un petit espace au-dessus de la ligne des mois ; la barre verticale du début est foncée et monte jusqu'en haut de cet espace, avec un petit drapeau bleu ondulant à sa droite, en haut.
  2. Fais défiler jusqu'à la fin du programme. Attendu : la dernière barre est foncée, monte de la même façon, avec un petit drapeau à damier ondulant à sa droite, qui dépasse légèrement dans la marge.
  3. Fais défiler doucement dans les deux sens. Attendu : les drapeaux et leurs mâts suivent la frise sans décalage ; le drapeau d'arrivée n'apparaît qu'avec la dernière barre ; la limite grise du bord gauche reste en place quand le début est sorti.
  4. Programme de moins de 6 semaines (frise entière à l'écran). Attendu : les deux drapeaux sont visibles en même temps, aux deux bouts.
  5. Rien d'autre ne bouge : mois, numéros des jours, cadres des phases, barres des routines, sélection et « + » de phase sont comme avant, simplement 11 plus bas.
- **Commit et état Git** : voir le message final (commit de code et de documentation, branche poussée).

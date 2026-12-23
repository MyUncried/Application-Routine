# 2026-12-12 — PROGRAMMES-LOT-3 — Écran du programme en plein écran

## Mission

- **Identifiant** : PROGRAMMES-LOT-3.
- **Objectif** : lot 3 du plan directeur des programmes (PR #475, commit `ee597b0c3`) — écran du programme en plein écran (D-633, D-634, D-670, D-673, CE-PROG-02-C ; A-E1, A-E2, A07 ; C01, C11, C12, C21).
- **Méthode** : BMAD (spec `_bmad-output/programmes-lot-3/spec-programmes-lot-3.md`), sans autre protocole d'orchestration.
- **Instruction de Hermann (12/12/2026)** : « ok, va donc jusqu'au lot 5 » ; « s'il y a d'autres arbitrages, fait un choix et présente les moi à l'issue du développement ».

## Branche et commit de départ

- Branche `programmes/lot-3-ecran-programme-20261212`, empilée sur le lot 2b à `ef088d42a` (lot 2b et son correctif de typage).
- Commits : `68842b80c` (étape A, gabarit et période), `35c1ced35` (étape B, phrase de réglage), `fe96b5af6` (étape C, phases), puis le commit de ce rapport.

## Périmètre demandé / traité

| Demandé (plan, lot 3) | Traité |
|---|---|
| Plein écran, gabarit de la composition, « Enregistrer » en bas, « + » flottant | Oui |
| Zone de contexte Début / Durée / Fin, calendrier natif, roue native à deux colonnes, recalcul Durée ↔ Fin | Oui (roue `@expo/ui` existante, REWORK06) |
| Échéance ferme (A-E2, D-673 : interrupteur en dernier dans la carte unique, cadenas) | Oui |
| « Enregistrer » (A-E1) | Oui |
| Phrase de réglage, « inséré » grisé s'il est incompatible | Oui (raisons affichées) |
| Phases : sans phase, ajout, suppression, durée (D-670), « Terminer la phase » (A07) | Oui |
| « + » : phase, routine existante, planifier | Oui |
| Cartes de phase et de routine ; Paliers « Aucun » | Carte de phase : oui (sans « Volume », lot 4). Carte de routine (PROG 18) : reportée au lot 4, avec la sélection dans le plan (C12) |
| Marges D-634 sur cet écran (C21) | Oui (réserve « Enregistrer » + « + ») |
| Q3-1 (nouveau début après le démarrage) | Domaine du lot 1, exposé par le bloc Début (nouvelle version ancrée sur le nouveau début) |
| M1/M2 après le démarrage, M8 sans occurrence | Choix C22 (phases à partir de demain) ; M8 évalué par C18 |

## Constats

- Ajouter des phases après le démarrage les fait commencer demain (préfixe protégé du domaine, P8) : constaté par les tests, retenu comme choix C22.
- Au commit du lot 2b (`497ae0c32`), tsc signalait 4 erreurs de type dans le test du lot 2b, annoncé à tort « propre » ; corrigé par `ef088d42a` et le rapport du lot 2b annoté.

## Modifications réalisées

- `app/_layout.tsx`, `app/program-sheet.tsx` : présentation `fullScreenModal`.
- `src/features/programs/ProgramSheetScreen.tsx` : en-tête fixe, zone de contexte, carte unique, « Enregistrer », « + » et menu, réglage tenu par l'écran (durée prescrite → fin calculée), phases et dialogues, « Terminer la phase ».
- Nouveaux : `ProgramSettingPhrase.tsx` (phrase de réglage), `ProgramPhases.tsx` (en-tête et carte des phases).
- Domaine : `Program.ts` (`endFixed` du brouillon), `ProgramStructure.ts` (`cadenceUnit`, `name` de phase, JSON sans migration).
- Service : `ProgramService.commitEdit` (`setting`, validation, version via `withNewVersion`, `endFixed`).
- i18n : `frPrograms.ts`, `enPrograms.ts` (`sheet`, `setting`, `phases`, `period.during`).
- Tests : `ProgramScreens.test.tsx` (écran réécrit sur le nouveau gabarit ; 38 tests dont période, fin fixe, roue, phrase, phases, A07).

## Preuves et tests

- `npx tsc --noEmit` : propre. `eslint` sur `src/features/programs`, `src/domain/programs`, `src/shared/i18n`, `app/` : propre.
- `jest -w 2 src/features/programs src/features/planning src/domain src/shared` : 3415 réussis, 4 ignorés, 1 échec **préexistant** (empreinte de `tokens.ts`, PRE4-1.1/AC25, présent avant le lot).
- `ProgramScreens.test.tsx` : 38/38.
- Les autres suites (séances, activités, exécution) ne dépendent pas des fichiers modifiés ; leurs échecs préexistants sont listés au rapport du lot 2b.

## Hypothèses non démontrées

- Rendu sur iPhone (plein écran, zone de contexte, carte unique, phrase, en-tête des phases, menu « + ») : non vérifié ; aucun contrôle visuel automatique. **Validation visuelle de Hermann requise** (plan : « validation visuelle Hermann »).
- Comportement réel de la roue `@expo/ui` à deux colonnes dans le popover : non vérifié sur appareil.

## Éléments non corrigés ou hors périmètre

- Plan du programme, comptage, « Volume », carte de routine : lot 4.
- Paliers : lot 5.
- Contrat CE-PROG-02 à marquer remplacé par CE-PROG-02-C pour l'écran du programme : préparé, non appliqué (pas de fusion de branche de documentation).

## Vérifications à faire sur appareil réel (Routine Dev, port 8082)

1. Ouvrir un programme : écran plein écran, croix, titre, « Enregistrer » en bas, « + » flottant ; le dernier élément défile au-dessus des deux (D-634).
2. Toucher Début, puis Fin : carte unique, calendrier dans la carte ; Durée : roue à deux colonnes ; Fin et Durée se recalculent.
3. « Date de fin fixe » : cadenas après la fin ; changer le début garde la fin.
4. « Enregistrer » grisé sans modification, actif après une modification ; nouveau programme : actif dès le nom.
5. Phrase : « sans » → « avec », « intégrés » → « insérés » (fin reportée, conséquence), calendaires (inséré grisé avec raison).
6. « Sans phase » + : deux phases, carte ; durée d'une phase : dialogue à deux choix ; phase à venir : « Supprimer la phase ».
7. Programme commencé avec phases : « Terminer la phase », choix, écran resté ouvert.

## Fichiers modifiés

Voir `git diff --stat ef088d42a..HEAD` sur la branche.

## Commit final et état Git

- Code : `fe96b5af6` ; rapport : commit suivant sur la même branche.
- Branche poussée sur `origin`. Aucune PR, aucune fusion dans `main`, aucune fusion de branche de documentation.

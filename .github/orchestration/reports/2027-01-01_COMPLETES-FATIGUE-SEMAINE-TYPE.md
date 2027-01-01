# 2027-01-01 — Écran Complètes : carte Fatigue accumulée en semaine type

- **Mission** : demande de Hermann du 01/01/2027 (DSF § 11, classe B) — remplacer la grille des semaines de la carte Fatigue par une rangée L…D.
- **Branche / départ** : `integration/fortime-programmes-20261211`, commit de départ `12c0b1b8f`.
- **Périmètre demandé** : rangée L…D (mention, pastilles 34 pt « arrêts/séances », jour en alerte, points gris, bande et « lendemain de séance », conclusion nommant les jours) ; suppression de la légende de la carte ; paire de taux et action inchangées.
- **Périmètre traité** : identique.

## Modifications
- `src/features/programs/programCompletions.ts` : `FatigueCard.days` (7 jours : séances, arrêts, jour habituel, lendemain de séance, alerte) à la place de `weeks` ; fenêtre des 7 dernières semaines du programme, hors manque de temps ; `FATIGUE_WINDOW_WEEKS`.
- `src/features/programs/ProgramCompletesView.tsx` : `FatigueTrackCard` — mention, lettres L…D, pastilles, points, bandes, « lendemain de séance », conclusion ; grille et légende retirées.
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts` : mention, compte, « lendemain de séance », conclusion.
- Tests : `programCompletions.test.ts` (semaine type, fenêtre, pas d'alerte sans alerte de la carte), `completesDemo.test.ts` (e) : mardi en alerte, jours habituels L, Ma, V), `ProgramDashboardScreen.completes.test.tsx` (rendu de la rangée et conclusion).
- `_bmad-output/TABLEAU-DE-BORD-COMPLETES/spec.md` : demande recopiée, règles choisies.

## Règles choisies (consignées dans la spec)
- Jour de séance habituel : au moins une séance réalisée (hors manque de temps) ce jour de la semaine dans la fenêtre.
- Lendemain de séance : jour habituel dont la veille, dans la rangée L…D, est habituelle (pas de dimanche → lundi).
- Jour en alerte : lendemain de séance au taux le plus élevé (égalité : plus d'arrêts, puis premier jour), un seul, seulement carte en alerte.

## PRESERVE
Paire « Au moins un jour de repos » / « Séance la veille », action « Espacer les séances → », règle d'alerte, priorité, observation, verdict replié : inchangés (tests existants verts).

## Preuves et tests
- tsc : propre ; eslint sur les fichiers touchés : propre.
- Jest `--maxWorkers=2` sur `src/features/programs`, `src/shared/i18n`, `src/domain/programs` : 1009 réussis, 2 échecs préexistants hors lot (`hardcodedUserText` — programPerfWorld.ts ; `ProgramCreationAbandon.integration`).
- Aucun test de migration, aucun contrôle du rendu (demandé).

## Documentation
DSF § 11 déjà intégrée par l'autre session (`docs/programmes-paliers-reconciliation-20261210`, 136c08945) ; aucun patch préparé.

## Hypothèses non démontrées / à vérifier sur iPhone
Rendu de la rangée (bandes derrière les pastilles, « lendemain de séance » sur deux lignes dans sa colonne) non vu sur appareil. Programmes « e) fatigue » et « h) plusieurs problèmes ».

## Commit final / état Git
Voir le commit qui contient ce rapport ; branche poussée, à jour avec origin.

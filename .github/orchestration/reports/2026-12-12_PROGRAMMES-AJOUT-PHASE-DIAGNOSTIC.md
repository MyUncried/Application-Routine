# 2026-12-12 — PROGRAMMES-AJOUT-PHASE-DIAGNOSTIC — « + » de phase indisponible

## Identifiant et objectif

Question de Hermann (12/12/2026) : « Pourquoi ne suis je pas capable d'ajouter une phase au programme Tester ? Je ne comprends pas la logique ». Diagnostic seul : aucun fichier applicatif modifié.

## Branche et commit de départ

`programmes/frise-jour-20261212` @ `0c0344941` (`C:\Dev\kodjo-programmes-lot2`).

## Périmètre

Demandé : expliquer le refus d'ajout de phase. Traité : lecture du code (`phaseMutations.addPhase`, `ProgramSheetScreen`). Les données du programme « Tester » sont sur l'iPhone : non lues (pas d'accès à la base de l'appareil).

## Constats

1. `addPhase` (`src/domain/programs/phaseMutations.ts`) refuse dans deux cas :
   - **phase unique** : le programme compte moins de 2 périodes complètes (`floor(durée prescrite / jours par période) < 2`, D-691 / D-669 A05) → `PROGRAM_TOO_SHORT` ;
   - **plusieurs phases** : la dernière phase a **1 période enregistrée** (`periods < 2`) → `PREVIOUS_SINGLE_PERIOD`.
2. **Incohérence (probable cause)** : la durée affichée de la dernière phase vient de sa bande au calendrier, qui s'étend jusqu'à la fin du programme (P3), alors que le refus lit le nombre de périodes **enregistré**. Changer la durée du programme (`ProgramSheetScreen`, `prescribedDays`) ne met pas à jour les périodes de la dernière phase. Exemple : programme de 2 semaines coupé en 2 phases (1 + 1 période), puis allongé à 6 semaines : la dernière phase affiche « 5 semaines », mais le « + » est refusé (elle n'a « qu'une période »).
3. **Aucune explication à l'écran** : quand l'ajout est refusé, le « + » du cadre est grisé et l'option « Ajouter une phase » du menu n'a pas d'action. Les textes existent (`tooShort` : « Le programme doit durer au moins deux périodes pour être découpé en phases. » ; `previousSingle` : « La dernière phase n’a qu’une période : allongez-la pour en ajouter une. ») mais ne sont jamais affichés pour ce cas.

## Preuves et tests

Lecture de code ; aucun test exécuté (diagnostic, pas de modification applicative).

## Hypothèses non démontrées

La cause exacte pour « Tester » dépend de ses réglages (nombre de phases, durée de la dernière, durée et type de période), non lus.

## Modifications réalisées

Aucune modification applicative ; ce rapport.

## Corrections proposées (en attente de Hermann)

- A — Calculer l'ajout sur la durée réelle de la dernière phase (jours de sa bande ÷ jours par période), cohérente avec l'affichage, et non sur le nombre enregistré.
- B — Quand l'ajout est refusé, afficher la raison au toucher du « + » ou de l'option du menu.

## Vérifications sur iPhone

Programme « Tester » : nombre de phases et durée affichée de la dernière ; durée du programme et des périodes.

## Fichiers modifiés

`.github/orchestration/reports/2026-12-12_PROGRAMMES-AJOUT-PHASE-DIAGNOSTIC.md`.

## Commit final et état Git

Communiqués dans le message de réponse.

# 2026-12-03 — COMPOSITION-ARBITRAGES-0312 — repos entre les tours, Liste / Déroulé, saisie en place

## Identifiant et objectif

- Mission : COMPOSITION-ARBITRAGES-0312 — appliquer les trois arbitrages de Hermann du 03/12/2026 (D-638 repos entre les tours, D-641
  contrôle Liste | Déroulé, D-642 saisie en place) laissés non appliqués par COMPOSITION-CIRCUIT-CYCLE, puis le complément de périmètre
  du même jour (formats dépliés en place).
- Branche : `feat/composition-arbitrages-0312` (worktree `C:\Dev\KODJO-COMPO`), départ `34c9c12e9` (recette `recette/agenda-axe-20261124`).
- Sources : rapport `2026-12-03_COMPOSITION-CIRCUIT-CYCLE.md`, `docs/DSF-CIRCUIT-CYCLE-LISTE-DEROULE-2026-12-02.md` §1 à §6, registre ch07
  (D-638 à D-643), `docs/AGENTS.md` (Expo SDK 57 : React Native 0.86, aucune API Expo nouvelle utilisée), `CLAUDE.md`,
  `.claude/rules/synchronisation-code-documentation.md`.

## PRESERVE / CHANGE / FORBIDDEN (établis avant le code)

- **PRESERVE** : moteur d'exécution (`src/domain/execution`, `composedExpansion.ts`, `planExpansion.ts`), migrations (aucune nouvelle),
  règle Q8 pour un Circuit sans valeur propre, aller-retour ancien → Format → ancien (D-626), `KeyboardAccessoryBar`,
  `InlineDurationField` / `InlineDurationKeyboardBar`, `ExecutionParametersSheet` hors Composition, `FormatModelScreen` (rendu du
  Déroulé inchangé), questionnaire des formats, `LabelPickerModal` (code), `SegmentedControl`, carte D-617, en-têtes de Circuit et de
  Cycle (D-638 à D-640 livrés), rail, gestes et accessibilité existants.
- **CHANGE** : brouillon d'édition et chaîne de conversion (repos propre au Circuit : `StructureCircuit.recoverySeconds`, lecture et
  écriture SQLite existantes, instantané) ; ligne « Repos entre les tours » ; zone de contexte (puce Étiquette retirée, contrôle Liste |
  Déroulé) ; Déroulé sur les Circuits issus d'un format ; dépliage en place d'une carte d'exercice (Séries / Répétitions).
- **FORBIDDEN** : remplacer une primitive native (clavier iOS, `InputAccessoryView`, menus natifs), toucher le moteur, créer une
  migration non indispensable, réécrire les tests en masse, modifier les écrans de format hors Composition.

(Sections suivantes complétées au fil des commits.)

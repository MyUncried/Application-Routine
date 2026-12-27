# 2026-12-27 — PALIERS-TABLEAU

## Objectif

Recette du 27/12/2026 (Hermann), écran « Paliers » (`RoutineLevelsSheet`) :

- j) « La première ligne avec les titres de colonnes doit toujours être visible pendant le défilement. »
- k) « Il faut inverser les contrôles : ajouter un palier à la placer de "+ Paramètre" (mettre "+ Palier") et en dernière ligne "+ Ajouter un paramètre" »
- l) « Les paramètres Répétition et Jours ne doivent pas apparaître dans la liste des paramètres disponible si aucun répétition n'a été définie au niveau de la planification. »

## Branche et commit de départ

- Branche : `fix/paliers-tableau` (worktree `C:\Dev\KODJO-WC`), créée depuis `origin/integration/fortime-programmes-20261211`.
- Commit de départ : `fd7ee9be92f7372c7264aca81575ccf9a56df5e3`.

## Périmètre demandé / traité

| Point | Traité | Détail |
|---|---|---|
| j | Oui | En-tête collant natif du `ScrollView` (`stickyHeaderIndices={[0]}`, comme PlanScreen). Le premier enfant porte la marge haute (sous l'en-tête et la zone de contexte, transparent), puis, au fond de la feuille, la part fondue de la zone et la marge (comme `headerZone` du Plan), puis le cadre d'en-tête du tableau : bande « Cycle » (programme en cycles), titres Réf./P1…, « + Palier », triangles des paliers cachés, filets des cycles. Les titres des paliers suivent le défilement horizontal par le même décalage que le cadre du passage (`followLevels`, `translateX` lié au défilement). Le corps du tableau ne porte plus les titres ; positions absolues (groupes, ligne des jours) recomptées depuis le haut du corps. |
| k | Oui | En-tête de la colonne des libellés : « + Palier » (même ajout en fin que l'ancien « + Ajouter un palier », grisé faute de phase en mode Par phase). Dernière ligne du tableau : « + Ajouter un paramètre » (ouvre « Paramètres suivis »). Bouton « + Ajouter un palier » sous la légende retiré. Consultation : ni l'un ni l'autre (inchangé). |
| l | Oui | `TrackedParametersPage` : section « Planification » (Répétition, Grille des séances) affichée seulement si `editor.planningReference !== null`. Traçage : `PlanningScreen` → `shareRoutineLevelsDraft({ ...draft })` (le brouillon porte `repetition: null` quand « Aucune », `toRoutineDraft`) → `routineLevelsDraft(routineId)` dans la feuille → `service.editor(…, planningDraft.routine)` (ou `scope.levelService.editor(…, planningDraft.routine)` en brouillon de programme) → `planningReference: routine.repetition` (brouillon de la planification ; routine enregistrée si la feuille est ouverte ailleurs). |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : en-tête de la feuille (`NativeSheetTop`, titre, ✕, coche), fond, zone de contexte (nom, sous-titre) — non touchés ; actions sur le titre d'un palier (insérer après, supprimer) ; défilement horizontal natif (`Animated.ScrollView`), palier actif révélé à l'ouverture, triangles ; cadre du passage ; ligne des jours (mouvement, position sous la ligne Jours) ; règles de paliers, de Répétition ↔ Grille (verrou du 26/12) ; matrice : lignes Planification suivies déjà présentes inchangées ; testIDs existants conservés (`routine-levels-add-level`, `routine-levels-add-parameter`, `levels-header-*`, `levels-cycle-rule-*`).
- **CHANGE** : position des titres de colonnes (en-tête collant) ; libellés et emplacements de « + Palier » / « + Ajouter un paramètre » ; section Planification de « Paramètres suivis » conditionnée à une répétition.
- **FORBIDDEN** : réimplémenter le défilement ; changer une règle de paliers non citée ; toucher l'en-tête, le fond, la zone de contexte.

Démonstration PRESERVE : diff limité au tableau (bloc du `ScrollView`, `matrixColumn`, nouveaux `columnTitle`, `cycleRulesOverlay`, `addLevelAtEnd`), à la section Planification de `TrackedParametersPage`, aux styles du tableau et aux deux libellés. Le bloc `NativeSheetTop` (title / validate / band) est inchangé. Seule exception structurelle : la marge haute du contenu (`paddingTop: topHeight + 8`) est déplacée dans l'en-tête collant — même position au repos.

## Analyse historique

- `8326a9140` (lot 5, 5C) : matrice, « + Paramètre » dans l'en-tête de la colonne des libellés, « + Ajouter un palier » sous la matrice, titres en tête de chaque colonne (dans la bande défilante).
- `b10e0d246` (recette du 14/12) : cadre du passage distinct et suivi du défilement par `translateX` (mécanisme réutilisé ici pour les titres).
- `222a425f9` (recette du 21/12) : section Planification dans « Paramètres suivis », proposée sans condition.
- Pas de régression : demandes d'évolution (classe B). Attribution sans objet.

## Classe et documents

Classe **B** (évolution validée, demandes explicites de Hermann).

- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`, CE-PROG-04 : ligne « Actions » annotée `[Remplacé le 27/12/2026 …]`, ajout « Titres des colonnes », condition de la section Planification de PROG 14b.
- `docs/KODJO-Paliers-reconciliation-2026-12-10.md` § 2 : « + Paramètre » annoté.
- Registre (ch. 07, seulement sur `origin/docs/programmes-paliers-reconciliation-20261210`) : **préparé, non appliqué** — `_bmad-output/PALIERS-TABLEAU/integration-documentaire-registre.patch` (complément du 27/12/2026 dans D-713, ancienne mention « + Ajouter un palier » annotée remplacée ; pas de nouveau numéro pour éviter une collision avec les sessions parallèles). Vérifié : `git apply --cached --check` sur un index temporaire lu depuis cette branche → OK.
- Documents historiques (conception / contre-revue du 04/12) : non modifiés (comptes rendus datés).

## Tests

- `npx jest --maxWorkers=2 src/features/programs/__tests__/RoutineLevelsSheet.test.tsx src/features/programs/__tests__/levelMatrixPresentation.test.ts` → 70/70 PASS (4 nouveaux tests j, k, l, l-brouillon ; 1 test adapté : position de la ligne des jours comptée depuis le corps du tableau).
- `npx jest --maxWorkers=2 src/features/programs/__tests__/ProgramDraft.refonteA.test.tsx src/features/programs/__tests__/cycleSchema.d719.persistence.test.ts` → 16/16 PASS.
- `npx tsc --noEmit -p .` → OK.
- ESLint sur les fichiers modifiés → 0 erreur (1 avertissement préexistant : `tableCellStyle` inutilisé dans le test).

## À vérifier sur iPhone

- Défilement vertical : titres (et bande Cycle) restent sous la zone de contexte, les lignes passent dessous ; aucune ligne visible entre la zone et les titres.
- Défilement horizontal : titres des paliers alignés sur leurs colonnes, y compris à l'ouverture (palier actif révélé) et après ajout / suppression. Le glissement horizontal se fait sur le corps du tableau (les titres suivent ; glisser sur la ligne des titres elle-même ne défile pas horizontalement — comme le cadre du passage).
- Coins arrondis du tableau (en-tête et corps raccordés) et filets des cycles.
- Clavier ouvert : la saisie d'une cellule reste visible sous l'en-tête collant.
- Si l'autre agent modifie le fond de la feuille : la bande sous la zone de contexte de l'en-tête collant utilise `palette.background` (même couleur que la feuille) ; à revérifier après fusion.

## Fichiers modifiés

- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `src/shared/i18n/resources/enPrograms.ts`
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md`, `docs/KODJO-Paliers-reconciliation-2026-12-10.md`
- `_bmad-output/PALIERS-TABLEAU/integration-documentaire-registre.patch`
- `.github/orchestration/reports/2026-12-27_PALIERS-TABLEAU.md`

## Commit final / état Git

Commit unique sur `fix/paliers-tableau` (hash communiqué dans le compte rendu de la session) ; rien poussé, rien fusionné.

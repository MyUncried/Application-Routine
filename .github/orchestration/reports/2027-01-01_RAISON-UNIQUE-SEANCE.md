# 2027-01-01 — RAISON-UNIQUE-SEANCE

- **Objectif** : écran de fin d'une séance partielle — une seule question « Pourquoi as-tu écourté la séance ? » (Hermann, 01/01/2027, D-733), puis précisions de présentation du même jour (blocs rectangulaires avec symbole et libellé, sur deux lignes, icône à gauche et texte à droite).
- **Branche / départ** : `feat/raison-unique-seance` (worktree temporaire) depuis `origin/integration/fortime-programmes-20261211` @ `f1e1741a4` ; intégrée sur `integration/fortime-programmes-20261211`.
- **Périmètre demandé** : question unique, choix unique facultatif, raison enregistrée sur chaque exercice écourté ou passé ; blocs rectangulaires 3 + 2 de même largeur, icône à gauche, libellé à droite sur deux lignes au plus. PRESERVE : question d'état, commentaire, règles d'enregistrement, suivi de la douleur.
- **Périmètre traité** : identique. Texte intégral des demandes : `_bmad-output/RAISON-UNIQUE-SEANCE/spec.md`.

## Constats
- La question était rendue une fois par exercice de `shortenedExercisesOf` (puces maison dans `EndSessionScreen.tsx`).
- Le registre D-733 (branche documentaire) porte déjà la règle (« une seule question facultative … la raison choisie s'applique à tous les exercices écourtés ») : rien à préparer pour le registre.

## Modifications
- `src/features/execution/EndSessionScreen.tsx` : état unique `sessionReason` ; une seule question si au moins un exercice écourté ou passé (hors synthèse d'abandon, inchangée) ; `exerciseReasons` = une entrée par exercice écourté ou passé avec la raison choisie (format de stockage inchangé) ; puces maison retirées au profit de `StopReasonTiles`.
- `src/features/execution/StopReasonTiles.tsx` : variante `blocks` (3 + 2, largeur d'un tiers, symbole encadré à gauche, libellé à droite sur deux lignes au plus), option `optional` (second appui retire le choix), libellé d'accessibilité paramétrable. Variante par défaut (pastilles de l'écran d'arrêt) inchangée.
- `src/shared/i18n/resources/{fr,en}Execution.ts` : `shortenedQuestion` devient une chaîne fixe.
- `src/features/execution/__tests__/endSession.d733.test.tsx` : tests de la question par exercice remplacés (une seule question pour 1 ou 3 exercices, sans nom d'exercice ; choix unique ; raison sur chacun ; facultative).
- `docs/Specifications-fonctionnelles/13 – Contrats d’écran.md` : CE-UI-08 mis à jour (textes précédents conservés entre crochets).

## PRESERVE
Ressenti (question d'état), commentaire, condition d'Enregistrer, suivi de la douleur par exercice (D-723), cause d'arrêt obligatoire de la synthèse d'abandon : code non modifié ; tests d578/d723/d665/forTime/chain/suppressionSynthese verts.

## Preuves et tests
- `npx jest --maxWorkers=2 src/features/execution/__tests__/endSession … ExecutionScreen.chain … ExecutionScreen.suppressionSynthese` : 9 suites, 83 tests PASS.
- `npx tsc --noEmit` : OK. `npx eslint` sur les fichiers modifiés : aucune erreur.
- Aucun test de rendu (demande explicite).

## Hypothèses non démontrées
- La question unique s'applique aussi à une séance menée à terme avec une série passée (là où la question par exercice apparaissait), conformément au registre D-733.
- Les libellés tiennent sur deux lignes dans un tiers de largeur sur iPhone : non vérifié sur appareil.

## Synchronisation code / documentation
Classe B (question unique) — contrat d'écran appliqué ; registre D-733 déjà conforme (A). Présentation (blocs) : contrat d'écran, pas de ligne de cahier.

## Cahier de recette
Ligne 952 « Exercice écourté : raison en synthèse » : nouvelle version `completes-raison-exercice-v2` (lot 110). Garde-fou : doc unique, script `node --check` OK.

## À vérifier sur iPhone
Séance terminée en passant une série de deux exercices : une seule question, cinq blocs sur deux lignes, icône à gauche et libellé à droite, enregistrement possible sans réponse.

## Fichiers modifiés
Voir « Modifications », plus ce rapport et la spec du lot.

## Commit final / état Git
Renseignés dans le compte rendu de la session (commit de livraison unique contenant ce rapport).

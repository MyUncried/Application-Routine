# 2026-12-26 — D-720 : semaine allégée, réduction de l'extérieur vers l'intérieur

- **Objectif** : appliquer D-720 (Hermann, 26/12/2026 ; registre, commit `ccaca9938` de `docs/programmes-paliers-reconciliation-20261210`), qui remplace la réduction de D-711.
- **Départ** : `fix/d720-allegee-exterieur-interieur` depuis `integration/fortime-programmes-20261211` à `a53c7c4b4`.
- **Périmètre** : calcul de la séance allégée (`reduceVolume`), utilisé par l'exécution et l'Agenda. Mode « Pause » inchangé.

## Historique (règle VNext)
Sans objet : règle produit, aucun parcours VNext.

## Constats (avant)
`reduceVolume` (D-711) réduisait chaque niveau du pourcentage : tours du circuit ET séries de ses exercices (Tabata dans un circuit de 4 tours : −75 %) ; l'objectif n'était jamais réduit (1 × 23 rép. inchangé).

## Modifications
- Nouveau `src/domain/planning/deloadVolume.ts` : par élément de premier niveau, volume cible = (100 − X) % ; niveaux cycle → circuit (tours) → format → séries → objectif ; réduction du niveau extérieur qui compte plus de 1, arrondie au supérieur (au moins 1), report du reste au niveau inférieur tant que l'écart dépasse 10 points ; contenu sous un niveau suffisant intact.
  - Tabata, 30/30, HIIT, EMOM (modèle) : tours (circuit, puis séries du mouvement), jamais les durées d'effort ou de repos.
  - EMOM porteur : tours (une série par tour, réduite avec eux ; intervalles par tour tronqués) ; arrêt.
  - AMRAP : durée totale (blocs, puis durée du bloc ; exercice : durée de l'exercice).
  - For time : tours (séries par tour), temps limite inchangé, puis objectif.
  - Death by : non réduit.
  - Objectif : répétitions, durée continue, distance (arrondie au mètre supérieur) ; charge, pause, cadence jamais touchées.
- `levelApplication.ts` : `reduceVolume` délègue à `reduceElementVolume` ; anciens `reducedActivity`/`reducedCircuit` retirés ; `reducedCount` conservé (arrondi).
- Tests : nouveau `deloadVolume.d720.test.ts` (recette 1 à 5 + formats) ; `deloadVolume.d711.test.ts` et `ExecutionService.levels.test.ts` ajustés (annotations « remplacé »).

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : ordre palier puis réduction ; Pause ; pourcentage du jour (`deloadPercentOn`) ; libellés.
- CHANGE : niveaux réduits.
- FORBIDDEN : charge, allure, cadence, durées d'intervalle.

## Synchronisation documentaire
Classe **B** — registre déjà à jour (D-720, `ccaca9938`). Les patchs préparés D-722 et D-719 (cycles suivants) ont été régénérés sur la tête actuelle de la branche documentaire (D-720 ajouté) : `git apply --check --cached` OK pour les deux. **Préparés, non appliqués.**

## Tests
`npx jest --maxWorkers=2` : `deloadVolume.d711.test.ts` + `deloadVolume.d720.test.ts` 16/16 ; `ExecutionService.levels.test.ts` 5/5 ; `CalendarWeekScreen.integration.test.tsx` vert. `tsc --noEmit` : 0 erreur.

## Hypothèses non démontrées
- Mouvements d'un For time dont le nombre de séries diffère du nombre de tours (buy-in, buy-out) : traités comme des exercices (séries puis objectif).
- Distance : arrondie au mètre supérieur.

## À vérifier sur iPhone
Cahier n° 789 à 793 (recette 1 à 5 de D-720).

## Fichiers / commit / état Git
`deloadVolume.ts` (nouveau), `levelApplication.ts`, trois tests, deux patchs régénérés, ce rapport ; commit de ce rapport fusionné dans l'intégration.

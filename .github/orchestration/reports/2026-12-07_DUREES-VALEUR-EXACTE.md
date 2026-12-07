# Durées affichées : valeur exacte, sans arrondi — 07/12/2026 (D-647)

- **Mission** : appliquer la décision de Hermann « Pas d'arrondi, la valeur exacte partout ». Elle fait suite au diagnostic `2026-12-07_ECART-DUREE-CARTE-DUREE-TOTALE.md` (commit `171ebeaad`).
- **Branche / départ** : `recette/agenda-axe-20261124`, `171ebeaad`.
- **Périmètre demandé** : toutes les durées. **Traité** : le format commun des durées de la Composition (`formatSessionDurationEstimate`), utilisé par :
  - la zone de contexte ;
  - les cartes d'Exercice, de format, de Circuit et de Cycle ;
  - l'en-tête du Circuit.

  La ligne « Durée totale » des formats montrait déjà la valeur exacte : inchangée.

## Modifications

- `src/features/sessions/compositionPresentation.ts` : plus de tranche de 15 s.
  - « ≥ » : borne minimale.
  - « ≈ » : durée estimée (cadence).
  - Aucun symbole : durée exacte.
  - Ancienne règle annotée et conservée dans les commentaires (`compositionLayout.ts` aussi).
- Registre ch07 : nouvelle ligne **D-647** ; annotation datée dans « Durée de la Séance » (D-443), texte d'origine conservé. Classe **B**.

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- Attendus mis à jour et annotés (ancienne valeur conservée), soit 37 tests :
  - `compositionPresentation.test.ts` ;
  - `CompositionScreen.test.tsx` ;
  - `CompositionPausesFlow.integration.test.tsx` ;
  - `CatalogueCompositionEditFlow.integration.test.tsx`.
- `npx jest src/features src/shared` : 18 échecs. Les 16 de `src/features/sessions` sont identiques à la ligne de base mesurée sans la modification : rail, suppression, ExerciseScreen, ExerciseRecovery, a2b, e7, r7 et deux de CompositionScreen (D-511, modale plein écran). Les deux derniers sont hors durées et hors des fichiers touchés : `pre4Story11Controls` (empreinte de `tokens.ts`) et la seconde assertion `ExerciseRecovery`.

## Non traité / hypothèses

- Les durées de l'exécution et de l'agenda n'utilisent pas ce format : non touchées.
- Jest complet en une passe : non exécuté.

## Vérifications sur iPhone

1. Carte Progression (3 séries) : « ≥ 1′22″ », comme la ligne « Durée totale ».
2. Renforcement « À la suite » : la carte montre la même valeur que « Durée totale ». Elle garde « ≈ » si la durée est estimée.
3. Zone de contexte : total à la seconde.

## Fichiers, commit, état Git

Fichiers : voir `git show --stat` du commit de livraison. Le commit contient ce rapport. Branche non poussée, aucune fusion.

# 2026-12-29 — CHOISIR-PARAMETRES-CIRCUITS

## Objectif

Page « Choisir les paramètres » (création des paliers, D-727, mode `choose` de `TrackedParametersPage`) : une ligne de progression par circuit / cycle, nommée, juste avant ses mouvements ; seul le levier du format est proposé (décision de Hermann du 29/12/2026, classe B).

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-CHOISIR-CIRCUITS`, branche `fix/choisir-parametres-circuits-20261229`.
- Départ : `origin/integration/fortime-programmes-20261211` = `e8e2b7188`.

## Périmètre demandé / traité

Demandé : décision verbatim (1. une ligne par circuit « Nombre de tours · <titre> » / « Circuit N », cycles « Nombre de passages · <titre> » ; 2. levier du format seul : tours (Tabata, 30/30, HIIT, For time, libre), « Durée · » (AMRAP, EMOM), rien (Death by) ; temps limite et durées d'intervalle retirés). Mode `choose` uniquement.

Traité : tout le demandé. Page « + Ajouter un paramètre » (mode non `choose`) inchangée : elle partage la liste `eligibleParameters` du service, mais le filtrage est fait à l'écran, en mode `choose` seulement ; un test le vérifie.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : page « Paramètres suivis » ouverte depuis la matrice (repliable, résumés, réglages de format proposés) ; section Planification ; bouton « Valider » ; matrice ; calculs (`applyLevel`, D-720) ; valeurs de référence.
- CHANGE : en mode `choose`, carte unique des tours/passages en tête de séance remplacée par une carte par circuit / cycle placée avant ses mouvements, libellé « <levier> · <nom> » ; réglages `FORMAT:timeCapSeconds`, `FORMAT:intervalSeconds`, `FORMAT:windowSeconds` retirés (circuits et exercices) ; réglages de format du circuit autres que le levier retirés.
- FORBIDDEN : nouvelle règle de calcul, nouveau paramètre éligible, modification de la matrice.

Preuve PRESERVE : le chemin non `choose` construit les mêmes groupes qu'avant (même boucle, typée `ChooseItem` ELEMENT) ; les 61 tests existants de `RoutineLevelsSheet.test.tsx` passent, plus le test « + Ajouter un paramètre … inchangé ».

## Choix techniques (leviers = paramètres réels de la matrice)

- Circuit libre, Tabata, 30/30, HIIT (format `null`), For time : `ROUNDS` → « Nombre de tours · <nom> ».
- AMRAP : `FORMAT:blockSeconds` (durée du bloc) → « Durée · <nom> ». La durée totale = blocs × durée du bloc ; il n'existe pas de paramètre « durée totale » ; le nombre de blocs (`ROUNDS`) n'est plus proposé sur cette page.
- EMOM : `ROUNDS` (1 tour = 1 intervalle, D-720 « EMOM : durée totale = tours ») → « Durée · <nom> ».
- Death by : aucune ligne (ni tours ni fenêtre). Les incréments par tour des mouvements restent proposés (non cités).
- Cycle : `ROUNDS` → « Nombre de passages · <nom> ».
- Nom : titre du circuit/cycle s'il existe (non vide), sinon « Circuit N » / « Cycle N », N = rang du circuit (resp. cycle) dans la séance, titré ou non, Death by compris.
- Exercices portant un format (même liste `FORMAT:*`) : temps limite (For time), intervalle (EMOM, Death by) retirés ; durée de l'AMRAP (`durationSeconds`) et incrément conservés, sous l'exercice comme avant.
- Domaine : champ `formatKey` ajouté à `EligibleParameter` pour les circuits (lecture seule, sans effet sur les calculs).

## Analyse historique

- `14e79eb06` (D-727) a introduit le mode `choose` et la carte unique `tracked-rounds-<séance>` ; c'est le comportement remplacé.
- `5f8dc5ce2` (D-720) : leviers par format (`deloadVolume.ts`) repris comme référence, non modifiés.
- Pas de régression : évolution validée.

## Classe et documentation

Classe B. Registre (ch. 07) absent de la branche : patch préparé, non appliqué, `_bmad-output/choisir-parametres-circuits/integration-documentaire-registre.patch` (annote la puce « Circuits et cycles : une seule ligne … en tête de la séance » comme remplacée, ajoute la règle et le choix technique). Vérifié : `GIT_INDEX_FILE=<temp> git read-tree origin/docs/programmes-paliers-reconciliation-20261210` puis `git apply --cached --check` → OK. Aucun autre document dépendant trouvé sur la branche.

## Tests

- `npx tsc --noEmit -p .` : OK.
- `npx jest --maxWorkers=2 src/features/programs/__tests__/RoutineLevelsSheet.test.tsx` : 66/66 PASS (5 nouveaux, 1 adapté).
- `npx jest --maxWorkers=2 ProgramDraft.refonteA.test.tsx levelApplication.test.ts translationParity.test.ts hardcodedUserText.test.ts` : 20 PASS, 1 FAIL préexistant (`hardcodedUserText` : `src/features/programs/testing/programPerfWorld.ts`, fichier non touché).
- ESLint sur les fichiers modifiés : 0 erreur (1 avertissement préexistant, import `tableCellStyle` inutilisé du test).

## À vérifier sur iPhone

- Séance à deux circuits : deux lignes nommées, chacune avant ses mouvements, sans retrait.
- AMRAP / EMOM : « Durée · … » ; Death by : aucune ligne ; aucun « Temps limite », « Intervalle », « Fenêtre ».

## À clarifier

- EMOM : la ligne « Durée · <circuit> » suit les tours ; dans la matrice, la ligne s'affiche « Tours » avec un nombre, pas une durée (matrice non modifiée, hors périmètre).
- AMRAP à plusieurs blocs : seule la durée du bloc est proposée ; le nombre de blocs n'est plus sur cette page.

## Fichiers modifiés

- `src/domain/planning/levelApplication.ts`
- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- `_bmad-output/choisir-parametres-circuits/integration-documentaire-registre.patch`
- ce rapport

## Commit final / état Git

Voir le commit de livraison sur `fix/choisir-parametres-circuits-20261229` (rien poussé, rien fusionné).

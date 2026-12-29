# 2026-12-29 — PALIERS-EMOM-AMRAP

## Objectif

Libellés et unité des leviers EMOM / AMRAP dans la matrice des paliers et dans « Choisir les paramètres » (décision de Hermann du 29/12/2026, classe B) :

1. « EMOM : oui, même libellé et même unité partout. La matrice affiche une durée (« 12 min »), calculée comme nombre de tours × intervalle ; la valeur enregistrée reste le nombre de tours. Saisie en minutes, par pas d'un intervalle (1 min pour un EMOM d'une minute, 2 min pour un EMOM de 2 minutes). Ne jamais afficher « Tours » pour un EMOM, ni dans « Choisir les paramètres » ni dans la matrice. »
2. « AMRAP en plusieurs blocs : d'accord, la ligne fait évoluer la durée de chaque bloc et le nombre de blocs n'est pas proposé ici. Libellé honnête dans ce cas : « Durée par bloc · <circuit> » (« Durée · <circuit> » pour un AMRAP d'un seul bloc), dans « Choisir les paramètres » comme dans la matrice. »

## Branche et commit de départ

- Worktree `C:\Dev\KODJO-EMOM-AMRAP`, branche `fix/paliers-emom-amrap-20261229`.
- Départ : `origin/integration/fortime-programmes-20261211` = `b741bce9c` (contient `1729181ae`).

## Périmètre demandé / traité

Demandé : EMOM affiché en durée (matrice), saisi en minutes par pas d'un intervalle, jamais « Tours » (matrice, « Choisir les paramètres », « + Ajouter un paramètre », résumés) ; AMRAP « Durée par bloc · » / « Durée · » selon le nombre de blocs (Choisir + matrice) ; i18n fr/en ; tests ; patch du registre.

Traité : tout. Calculs des paliers, exécution et valeur stockée inchangés.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : valeur stockée (nombre de tours de l'EMOM, secondes du bloc d'AMRAP) ; `applyLevel`, D-720 ; saisie au clavier de la matrice (`EditableCell`, modes existants `cellInteger` / `cellDuration`) ; tendances ▲ ▼ (toujours sur le nombre de tours) ; tours des circuits sans format ou des autres formats (« Tours », « 12 ») ; libellé « Durée du bloc » de la page « + Ajouter un paramètre » ; affichage de la valeur du bloc d'AMRAP (« 12′00″ »).
- CHANGE : EMOM (tours d'un circuit EMOM) — libellé « Durée » (matrice et « + Ajouter un paramètre ») ; valeur « N min » (tours × intervalle) ; saisie en minutes, convertie en tours, arrondie au pas. AMRAP — libellé de la ligne du bloc « Durée » (1 bloc) / « Durée par bloc » (plusieurs) dans la matrice ; « Durée · » / « Durée par bloc · » dans « Choisir les paramètres ».
- FORBIDDEN : nouvelle règle de calcul, modification de l'exécution, remplacement du champ clavier natif de la matrice.

Preuve PRESERVE : les 66 tests existants de `RoutineLevelsSheet.test.tsx` passent (un seul adapté : « Durée du bloc » → « Durée » pour l'AMRAP d'un bloc, conséquence directe de la décision) ; test pur « tours d'un circuit sans format : Tours / 12 » ; test pur « + Ajouter un paramètre garde Durée du bloc ».

## Choix techniques

- Domaine : `EligibleParameter` des circuits porte `circuitRepeatCount` (tours / blocs de la référence) et, pour l'EMOM, `emomIntervalSeconds` (`windowSeconds` du circuit), en lecture seule.
- Présentation (`levelMatrixPresentation.ts`, fonctions pures) : `emomRoundsInterval`, `amrapBlockLabel` ; `parameterLabel`, `parameterName`, `formatLevelValue`, `valueEntryMode`, `editText`, `parseEditText` traitent l'EMOM.
- Intervalle absent : 1 min (valeur initiale du format). Intervalle non entier en minutes (ex. 90 s) : affichage « M′SS″ » (`formatPrimeDuration`, formateur des durées de KODJO), saisie minutes-secondes (mode `cellDuration` existant) — signalé.
- Saisie hors pas (ex. 15 min pour un EMOM de 2 min) : arrondie au multiple le plus proche (7,5 tours → 8, soit 16 min), au moins un tour ; 0 ou saisie invalide : valeur inchangée.
- La matrice n'a plus de roulette pour les valeurs (saisie au clavier depuis le 14/12/2026) : le champ clavier existant est réutilisé, sans nouvelle primitive.
- Matrice : le libellé de ligne est « Durée » / « Durée par bloc », sans « · <circuit> » : le nom du circuit est déjà la ligne de groupe juste au-dessus, et la colonne des libellés (128 pt, une ligne) tronquerait. Voir « À clarifier ».
- EMOM à intervalles propres par tour (`windowsSeconds`) : la durée affichée reste tours × intervalle (règle de Hermann), pas la somme des intervalles.

## Analyse historique

- `1729181ae` : « Choisir les paramètres » — une ligne par circuit ; EMOM « Durée · » sur `ROUNDS`, AMRAP « Durée · » sur `FORMAT:blockSeconds` ; son rapport signalait les deux points À CLARIFIER que cette décision tranche. Aucune régression : évolution validée.
- Registre : la règle a déjà été écrite sur `origin/docs/programmes-paliers-reconciliation-20261210` par `3990b3a81` (« D-727 — … EMOM en durée, AMRAP par bloc »), qui intègre aussi le contenu du patch de `1729181ae` (ce patch ne s'applique donc plus sur la tête de la branche documentaire).

## Classe et documentation

Classe B. Registre (ch. 07) absent de la branche : patch préparé, non appliqué, `_bmad-output/paliers-emom-amrap/integration-documentaire-registre.patch` — ajoute seulement les choix techniques sous la règle D-727 déjà présente (la règle fonctionnelle est déjà dans `3990b3a81`). Il s'applique directement sur `origin/docs/programmes-paliers-reconciliation-20261210` (`3990b3a81`), sans le patch de `1729181ae` (devenu inutile). Vérifié : `GIT_INDEX_FILE=<temp>/idx git read-tree origin/docs/programmes-paliers-reconciliation-20261210` puis `git apply --cached --check` → OK.

## Tests

- `npx tsc --noEmit -p .` : OK.
- `npx jest --maxWorkers=2 src/features/programs/__tests__/RoutineLevelsSheet.test.tsx` : 71/71 PASS (5 nouveaux, 1 adapté).
- `npx jest --maxWorkers=2 src/features/programs/__tests__/levelMatrixPresentation.test.ts src/domain/planning/__tests__/levelApplication.test.ts` : 22/22 PASS (4 nouveaux).
- `npx jest --maxWorkers=2 translationParity hardcodedUserText` : parité PASS ; `hardcodedUserText` FAIL préexistant (`src/features/programs/testing/programPerfWorld.ts`, non touché).
- ESLint (fichiers modifiés) : 0 erreur, 1 avertissement préexistant (`tableCellStyle` inutilisé dans le test).

## À vérifier sur iPhone

- Matrice d'un EMOM 1 min de 12 tours : ligne « Durée », « 12 min » ; EMOM 2 min de 6 tours : « 12 min ».
- Saisie : clavier numérique, valeur proposée en minutes ; 16 sur un EMOM de 2 min → « 16 min » ; 15 → « 16 min ».
- AMRAP 1 bloc : « Durée · <circuit> » (Choisir) et « Durée » (matrice) ; 3 blocs : « Durée par bloc · <circuit> » et « Durée par bloc ».
- Aucun « Tours » / « Nombre de tours » pour un EMOM, y compris dans « + Ajouter un paramètre ».

## À clarifier

- Matrice : libellé de ligne sans « · <circuit> » (nom du circuit dans la ligne de groupe au-dessus). Si Hermann veut le nom aussi dans le libellé de ligne, il sera tronqué dans la colonne de 128 pt.
- EMOM porté par un exercice (sans circuit) : ses lignes restent « Séries » / « Intervalle » (ni « Tours », ni demandé).

## Fichiers modifiés

- `src/domain/planning/levelApplication.ts`
- `src/features/programs/levelMatrixPresentation.ts`
- `src/features/programs/RoutineLevelsSheet.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- `src/features/programs/__tests__/RoutineLevelsSheet.test.tsx`, `levelMatrixPresentation.test.ts`
- `src/domain/planning/__tests__/levelApplication.test.ts`
- `_bmad-output/paliers-emom-amrap/integration-documentaire-registre.patch`
- ce rapport

## Commit final / état Git

Commit de livraison sur `fix/paliers-emom-amrap-20261229` (rien poussé, rien fusionné).

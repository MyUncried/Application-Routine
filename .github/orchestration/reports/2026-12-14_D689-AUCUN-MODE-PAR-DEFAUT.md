# 2026-12-14 — D689-AUCUN-MODE-PAR-DEFAUT

## Mission

- **Demande de Hermann :** « À modifier sur l'exercice libre et tous les formats concernés : aucun mode ne doit être sélectionné par défaut à la création d'un exercice. Lorsqu'on déploie une carte de mouvement pour la première fois pour rentrer les paramètres (ajout de mouvements), ou si le Mode n'est pas encore renseigné, seule la ligne Mode doit être déployée, aucune option sélectionnée. Lorsqu'on sélectionne une option, le reste des paramètres se déploie en tiroir. Lorsqu'on replie la carte tous les paramètres disparaissent en tiroir comme maintenant (pas de changement). Ce n'est pas valable pour Tabata, 30/30, et HIIT dont le mode est prédéfini par le format. »
- **Type :** développement.
- **Branche :** `feat/formats-presentation-champs`.
- **Commit de départ :** `bac0a4985`.

## PRESERVE / CHANGE / FORBIDDEN

| | Contenu |
| --- | --- |
| **PRESERVE** | Tabata, 30/30, HIIT (Durée imposée). Mouvement à phases (Durée imposée par les phases). Repli de la carte en tiroir. Carte ouverte avec un Mode : rendu identique (aucun tiroir ajouté). Modale des paramètres et page « Exercice libre ». Règle EMOM du 04/11 : une valeur saisie avant le choix de l'unité est produite en Répétitions. |
| **CHANGE** | Aucun Mode à la création : exercice libre ; mouvement ajouté en Death by, Renforcement, À l'échec (déjà le cas en For time, AMRAP, EMOM, Superset, Progression). Carte dépliée sans Mode : ligne Mode seule, le reste en tiroir au choix. |
| **FORBIDDEN** | Tout autre changement. |

## Modifications réalisées

- `ExecutionParameters.ts` : `createFreeExerciseParameters` donne un Mode non renseigné (exercice libre de la Composition, page « Exercice libre », exercice sorti d'un format).
- `formatModels.ts` : `UNIT_CHOICE_AT_ADD` étendu à Death by, Renforcement et À l'échec (unité « à choisir » à l'ajout, cases désactivées jusqu'au choix, « Paramètres à compléter »).
- `ExecutionParametersSheet.tsx` : carte dépliée (`presentation="inline"`) ouverte sans Mode : les lignes sous « Mode » sont portées par un tiroir (`DrawerReveal`, même animation que les autres tiroirs), fermé tant que le Mode n'est pas choisi. Une carte ouverte avec un Mode ne reçoit aucun tiroir.
- Registre ch. 07 : section D-689 ; D-606 « Mode par défaut Répétitions » annoté « remplacé ».

**Classement :** classe B (demande explicite de Hermann).

## Hypothèse écartée en cours de mission

J'ai d'abord voulu conserver le Mode vide quand on replie puis redéplie un format (exercice produit sans Mode, relu sans Mode). Cela contredit la règle écrite de Hermann du 04/11 (« valeur saisie avant le choix : lue en Répétitions ») et cassait l'exécution des EMOM. Retiré.

**Conséquence, non corrigée :** dans la Composition, un mouvement de format dont l'unité n'a pas été choisie est relu en Répétitions si on replie puis redéplie le format. C'était déjà le cas pour AMRAP, EMOM, Superset et Progression ; cela vaut désormais aussi pour Death by, Renforcement et À l'échec. À arbitrer si Hermann veut que le Mode reste vide.

## Preuves et tests

- Nouveaux : `ExecutionParametersSheet.d689.test.tsx` (3) et `formatModels.d689.test.ts` (11), tous passent.
- Adaptés :
  - `FormatModelScreen.tableauUnique` (unité choisie d'abord en Death by, Renforcement, À l'échec ; constante) ;
  - `FormatModelScreen.d603` (Renforcement : Répétitions choisi) ;
  - `CompositionScreen.d608`, `FreeExerciseScreen.d608` (Mode attendu non renseigné).
- Suites larges (`src/features/activities`, `src/features/sessions`, `src/shared/i18n`, `src/domain`) : 400 suites, 6 173 tests ; après adaptation, aucun échec nouveau imputable à la mission. Deux échecs hors de la base de comparaison (`CompositionScreen.recette1` « carte à compléter », `CompositionScreen.mouvementsFormats0612` « For time — Sans par défaut ») échouent aussi sur le code d'origine (vérifié en rétablissant les fichiers de `HEAD`) : préexistants.
- `tsc --noEmit` : sans erreur. ESLint : 7 problèmes, tous préexistants.

## À vérifier sur iPhone

1. Composition, ajouter un exercice libre : carte dépliée avec la seule ligne Mode, aucune option sélectionnée ; choisir Répétitions : le reste se déploie en tiroir.
2. Format AMRAP (ou Death by, Renforcement, À l'échec, For time) : ajouter un mouvement, le déplier : ligne Mode seule ; choisir un mode : tiroir.
3. Tabata : mouvement ajouté en Durée, paramètres complets comme avant.
4. Carte ouverte avec un Mode : inchangée ; repli : inchangé.

## Fichiers modifiés

- `src/domain/activities/ExecutionParameters.ts`
- `src/domain/sessions/formatModels.ts`
- `src/features/activities/ExecutionParametersSheet.tsx`
- tests cités ci-dessus
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans `integration/fortime-programmes-20261211`.

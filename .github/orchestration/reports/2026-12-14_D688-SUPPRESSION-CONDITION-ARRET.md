# 2026-12-14 — D688-SUPPRESSION-CONDITION-ARRET

## Mission

- **Demande de Hermann :** supprimer la ligne « Condition d'arrêt » partout où elle est affichée et conditionner « Résultat mesuré » par la valeur des cellules.
- **Décision :** D-637 provisoire de la branche `docs/planification-grille-creneaux`, enregistrée **D-688** ici (D-637 est déjà pris sur cette branche par le symbole « Fait »).
- **Branche :** `feat/formats-presentation-champs`.
- **Dossier de travail :** `C:\Dev\KODJO-FORMATS-CHAMPS`.
- **Commit de départ :** `7cfef9073`.

## Périmètre : PRESERVE / CHANGE / FORBIDDEN

**PRESERVE**

- La donnée « condition d'arrêt », dérivée des cibles (`stopConditionOf`) : une cible à l'échec reste à l'échec. Aucune migration.
- La barre du clavier : composition et ordre (unité, « À l'échec », chevrons, « Fermer »).
- Les cellules « à l'échec » des séries variables.
- Les conditions imposées et leur normalisation à l'ouverture :
  - For time et EMOM : « À l'objectif » ;
  - Death by : « À l'échec ».
- Tabata, 30/30, HIIT, Progression, ainsi que Renforcement et À l'échec en départ rapide (cellule « à l'échec », ligne « Nombre de séries »).
- Les autres conditions d'affichage de « Résultat mesuré » : modes, formats, absence en For time, ligne affichée quand les cellules sont vides.

**CHANGE**

- Retirer la ligne « Condition d'arrêt » de la feuille et de la modale des paramètres. C'est un seul composant, qui sert à l'exercice libre (feuille et carte dépliée), à l'AMRAP, à la page du format et à la Composition.
- Retirer la ligne en lecture seule « Condition d'arrêt : À l'échec » de la page du format Death by.
- Séries identiques :
  - la Cible commune reste affichée à l'échec, avec la valeur « à l'échec » ;
  - le bouton « À l'échec » du clavier la commande partout où la condition est libre, et non plus seulement dans l'exercice libre déplié.
- AMRAP : la ligne grisée « — » à l'échec est remplacée par cette Cible commune modifiable.

**FORBIDDEN**

- Refonte.
- Remplacement de composant ou de primitive native.
- Changement de la barre du clavier.
- Changement d'exécution ou de stockage.
- Tout autre champ.

## Constats

1. La ligne était rendue dans `ExecutionParametersSheet.tsx`, sauf en For time et en départ rapide :
   - dans toutes les autres feuilles, y compris celles de l'**EMOM** (« À l'échec » grisé) et du **Death by** (« À l'objectif » grisé) ;
   - en lecture seule sur la page du format Death by (`FormatModelScreen.tsx`).

   Le point (3) de la décision suppose que ces formats ne l'affichent pas. Ce n'est pas le cas.
2. Dans la feuille (hors exercice libre déplié), la Cible commune était masquée à l'échec (FR-21) et le bouton « À l'échec » n'existait pas. Retirer la ligne seule aurait rendu « À l'échec » inaccessible en séries identiques, et une cible déjà à l'échec n'aurait plus pu revenir à l'objectif. Même blocage pour la ligne grisée de l'AMRAP.
3. « Résultat mesuré » lisait déjà la valeur des cellules : il n'était masqué que si toutes les séries étaient à l'échec (recette du 07/12/2026, D-666). Le point (4) est donc une conformité (classe A). L'exécution n'applique pas encore la mesure ; rien n'y change.

## Modifications réalisées

**`src/features/activities/ExecutionParametersSheet.tsx`**

- Ligne et contrôle « Condition d'arrêt » retirés, avec la constante de largeur devenue inutile.
- `uniformTargetShown` : la Cible commune reste affichée à l'échec, sauf en départ rapide.
- `uniformFailureAllowed` : le bouton « À l'échec » de la Cible commune n'est plus réservé à l'exercice libre déplié. Il reste absent en For time, en EMOM, en Death by, si l'échec est refusé, et en départ rapide.
- Ligne grisée de l'AMRAP à l'échec retirée.
- Règle de « Résultat mesuré » annotée.

**`src/features/sessions/FormatModelScreen.tsx`** : ligne « Condition d'arrêt » du Death by retirée ; la dernière ligne du cadre porte désormais la fin du cadre.

**`src/features/activities/testing/executionSheetActions.ts`** : deux utilitaires de test, `chooseStopCondition` et `stopFailureAvailable`.

**Registre ch. 07** :

- section D-688, avec la décision recopiée et sa mise en œuvre ;
- annotations « retirée » sur D-607 (7), le tableau des modales, D-608 (exercice libre) et la feuille commune ;
- précision de D-676.

## Classement code / documentation

| Point | Classe |
| --- | --- |
| Suppression de la ligne | B |
| Cible commune visible à l'échec et bouton du clavier | B, conséquence directe de la décision (2) |
| « Résultat mesuré » | A |

## Hypothèses non démontrées / à confirmer par Hermann

1. **EMOM et Death by.** La ligne a été retirée aussi de leurs feuilles et de la page du format Death by. La mission demande « partout où elle est affichée (…, page du format) », et cette page ne l'affichait qu'en Death by. Leur condition imposée est inchangée. Si Hermann voulait garder ces lignes informatives, il suffit de les remettre.
2. **AMRAP à l'échec.** La Cible commune affiche « à l'échec », modifiable au clavier, à la place de la ligne grisée « — » que montraient les écrans Figma `11260:19348` et `11275:19598`.
3. **Cellule vide.** Elle ne compte pas comme « à l'échec » : « Résultat mesuré » reste affiché dès le choix de la Durée (recette du 07/12/2026).
4. **Android.** Le bouton « À l'échec » est dans la barre native du clavier iOS. Sur Android, sans la ligne, aucune commande ne permet de passer une Cible commune à l'échec. Hors périmètre, car l'app est recettée sur iPhone.

## Preuves et tests

- **Nouveau fichier** `src/features/activities/__tests__/ExecutionParametersSheet.d688.test.tsx` : 13 tests, tous passent.
  - Absence de la ligne : feuille et exercice libre déplié, séries identiques, à l'échec, variables mixtes.
  - Bouton « À l'échec » de la Cible commune : bascule dans les deux sens, valeur appliquée à toutes les séries.
  - « Résultat mesuré » : affiché quand les séries identiques sont à l'objectif, masqué quand elles sont à l'échec, affiché quand les variables sont toutes à l'objectif, masqué quand elles sont toutes à l'échec, affiché en variables mixtes, et suit le bouton du clavier.
- **Tests adaptés**, ceux qui cherchaient la ligne ou l'attendaient masquée à l'échec, annotés `[… — remplacé]` :
  - `ExecutionParametersSheet.test`, `.phases`, `.format0711`, `.libre.d608` ;
  - `ActivityEditorForm.test` ;
  - `FormatModelScreen.c3`, `.maxD531` ;
  - `CompositionScreen.d608`, `.mouvementsFormats0612`.

  Les trois tests du résultat dérivé en lecture seule (séries variables) sont retirés avec la ligne ; leur couverture est reprise par le nouveau fichier.
- **Suites larges** (`src/features/activities`, `src/features/sessions`, `src/shared/i18n`, `src/domain/activities`) :
  - commit de départ : 291 suites, 4 505 tests, 21 échecs ;
  - après la livraison : 292 suites, 4 515 tests, 4 454 passent, 40 ignorés, **21 échecs, exactement les mêmes qu'au départ**. Aucun nouvel échec, aucun échec disparu (comparaison nom par nom).
  - Premier passage avant l'adaptation des tests : 65 échecs, dont 44 dus aux tests qui cherchaient la ligne ; tous adaptés.
  - Les 21 échecs préexistent : rail segmenté, SQLite, ExerciseScreen, deux tests de `ExecutionParametersSheet.test` (texte agrandi, barre D-434), etc. Ils ont été vérifiés dans un worktree temporaire, retiré ensuite.
- **`tsc --noEmit`** : sans erreur.
- **ESLint** sur les deux fichiers d'écran : 11 problèmes, identiques à ceux du commit de départ.
- **Recherche ciblée** : aucun rendu de « Condition d'arrêt » ne subsiste dans les écrans (plus aucun usage de `t.stopCondition`, `stopConditions.*`, `row-stop-condition` ni `format-row-stop`). Restent des commentaires historiques et les clés de traduction, non affichées.

## Éléments non corrigés ou hors périmètre

- Clés de traduction `stopCondition` et `stopConditions` conservées : le test des clés les vérifie, et elles ne sont plus affichées.
- Commande Android (voir l'hypothèse 4).
- Échecs préexistants de la suite.

## À vérifier sur iPhone (Routine BMAD)

1. **Exercice libre, séries identiques :**
   - plus de ligne « Condition d'arrêt » ;
   - toucher la Cible commune, puis « À l'échec » du clavier : valeur « à l'échec » ;
   - « Résultat mesuré » (en Durée) disparaît ;
   - « À l'échec » de nouveau : la valeur revient et la ligne réapparaît.
2. **Exercice libre, séries variables en Durée :**
   - « 00:20 » puis « À l'échec » : « Résultat mesuré » reste affiché ;
   - toutes les cellules « À l'échec » : il disparaît.
3. **Modale des paramètres** (carte de la Composition) et **AMRAP :** même comportement en séries identiques, Cible commune « à l'échec » modifiable.
4. **EMOM, Death by, For time :** plus de ligne, conditions inchangées. Page du format Death by : plus de ligne « Condition d'arrêt ».

## Fichiers modifiés

**Code**

- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/activities/testing/executionSheetActions.ts`

**Tests**

- `src/features/activities/__tests__/ExecutionParametersSheet.d688.test.tsx` (nouveau)
- `src/features/activities/__tests__/ExecutionParametersSheet.test.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.phases.test.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.format0711.test.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.libre.d608.test.tsx`
- `src/features/activities/__tests__/ActivityEditorForm.test.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.c3.test.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.maxD531.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.d608.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`

**Documentation**

- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`, puis fusionné dans `integration/fortime-programmes-20261211`.

# 2026-12-12 — CONTRE-RECETTE-ECARTS-ET-REMARQUES

## Mission

- **Identifiant :** contre-recette du cahier « Recette Programmes ».
- **Demande de Hermann :** « Relis les résultats du cahier de recette et corrige les écarts ».
- **Branche :** `feat/formats-presentation-champs`.
- **Dossier de travail :** `C:\Dev\KODJO-FORMATS-CHAMPS`.
- **Commit de départ :** `912aea29e`.

## Périmètre demandé et périmètre traité

Je n'ai pas repris les KO des lots antérieurs : ils ont été traités par d'autres livraisons ou remplacés par une version suivante de leur ligne.

Corrigés :

| Écart | Classe |
| --- | --- |
| Ligne 430 `r1212-duree-refusee-sans-message` (KO, deux points) | A |
| `r1112-fortime-pause-dernier-tour` (KO) | A |
| Autres remarques a | B, D-687 (1) |
| Autres remarques b | B, D-687 (2) |
| Autres remarques c | B, D-687 (3) |

Non traités, volontairement :

- `r1112-synthese-suppression@v2` : déjà corrigé (`912aea29e`, ligne 427 v3).
- Autres remarques e1 et e2, et `r0912-clavier-synchro@v2` : Hermann les a explicitement reportés (« à traiter lorsque ce sera demandé explicitement » ; « je vais d'abord revoir l'ensemble des champs »).

## Constats et corrections

### 1. Ligne 430

**Cause, un seul mouvement.** `forTimeDurationRefused` ne traitait que les mouvements placés dans un Circuit. Or un For time ou un AMRAP à un seul mouvement est un exercice seul, hors Circuit. Son refus de la Durée n'était donc jamais calculé, ni dans la feuille de l'écran du format ni dans la Composition.

**Correction, un seul mouvement.** Hors Circuit, en For time ou en AMRAP, le mouvement en rôle Tour voit sa Durée refusée s'il est en Répétitions, ou en Distance pour le For time. Restent permis :

- un buy-in seul (règle du 15/11) ;
- un mouvement déjà en Durée, pour ne pas bloquer une séance existante.

À l'écran du format, le mouvement seul est produit sans son Rôle. Le refus y suit donc le Rôle que connaît cet écran (`lastRepetitionsLocked`) : refusée pour le mouvement de la boucle, permise pour un buy-in seul.

La Durée étant grisée, l'alerte « Au moins un exercice reste en répétitions… » ne peut plus se déclencher en touchant Durée. Le test du 08/12 (AMRAP d'un seul mouvement) attend désormais la Durée grisée.

**Cause, Durée + Distance.** Dans une boucle For time, seul un membre en Répétitions comptait comme membre fixe. La règle du 10/12 (Répétitions ou Distance) était appliquée à l'écran du format (`lastRepetitionsLocked`), mais pas à la feuille.

**Correction, Durée + Distance.** La feuille applique désormais la même règle : un membre en Distance compte comme membre fixe.

### 2. Pause du dernier tour en For time

**Cause.** `tableCellOrder` excluait toujours la dernière colonne de l'ordre Précédent / Suivant. Or depuis D-681 (19), la pause de cette colonne est affichée pour un mouvement suivi d'un autre de son bloc.

**Correction.** Cette pause est parcourue, après la charge de son tour. Celle du dernier mouvement du bloc ne l'est toujours pas.

### 3. Remarque a : « Nombre de séries / tours »

Pour un mouvement en buy-in ou en buy-out d'un For time, une ligne s'affiche sous Mode, hors départ rapide. Elle saisit au clavier le même nombre que l'option Séries, qui détermine les colonnes du bloc ; sa valeur par défaut est 1.

Son intitulé suit D-681 (14) :

- « Nombre de séries » quand le mouvement est seul dans son bloc ;
- « Nombre de tours » quand le bloc compte plusieurs mouvements.

### 4. Remarque b : Démarrer grisé

Quand Démarrer est indisponible (mêmes conditions qu'Enregistrer), son cercle prend le gris d'« Enregistrer » indisponible (`colors.disabled`) et son triangle devient gris.

### 5. Remarque c : création depuis l'exercice libre

Cela concerne la fiche ouverte par Entrée sur un nom inexistant, dans l'exercice libre (`context=free`) :

- elle s'intitule « Créer un mouvement » ;
- elle ne propose plus la recherche des mouvements existants pendant la saisie ;
- le contrôle d'unicité du nom reste actif.

Le contexte Séance garde « Choisir ou créer un mouvement ».

## Hypothèses non démontrées

- **Remarque c.** J'ai interprété « l'accès au catalogue des mouvements » comme la liste des mouvements existants proposée sous le nom. Je n'ai trouvé aucun autre accès au catalogue dans cette fiche.
- **Remarque a.** J'ai interprété « séries / tours » selon la règle D-681 (14).
- **Pause du dernier tour.** Un toucher direct sur la case passait déjà par sa liaison propre. Le KO venait, selon toute vraisemblance, de Précédent / Suivant. C'est à confirmer sur iPhone.

## Synchronisation code / documentation

Registre ch. 07 :

- nouvelle section « Contre-recette du 12/12/2026 — D-687 », avec les deux constats de classe A et D-687 (1) à (3) ;
- annotation « remplacé » du titre « Choisir ou créer un mouvement » pour la fiche ouverte par Entrée.

## Preuves et tests

| Suite | Résultat |
| --- | --- |
| `forTime.durationRefused` + `amrapRepetitions.recette0212` | 12/12 |
| `formats.recette0611` | 10/10 (nouveau test d'ordre For time) |
| `CompositionScreen.test` (filtre « Démarrer ») | nouveau test OK |
| `MovementScreen.b2.integration` + `FreeExerciseScreen.d608` | 74/74 |
| `ExecutionParametersSheet.format0711` | 31/31 (deux nouveaux cas) |
| `tsc --noEmit` | sans erreur |
| Suites larges : domaine `sessions`, feuilles de paramètres, formats, Composition (112 suites, 2 366 tests) | 6 échecs au premier passage ; 4 préexistants, 2 corrigés |
| Suites des formats après correction (`FormatModelScreen*`, `auditFigma0712`, `forTime.durationRefused`, `format0711`) | 230 passent, 32 ignorés |

**Les 4 échecs préexistants** échouent à l'identique sur `912aea29e`, vérifié dans un worktree temporaire depuis retiré :

- `CompositionScreen.test` :
  - « D-511 — prescription » ;
  - « modale plein écran : … Démarrer (brouillon inchangé) ». Pour un brouillon inchangé, c'est « Fermer » qui s'affiche, pas « Enregistrer ».
- `ExecutionParametersSheet.test` :
  - « PRE4-3.8/AC7 — texte agrandi » ;
  - « D-434 — barre : À l'échec | Précédent | Suivant | Fermer ».

**Les 2 échecs dus à cette livraison** sont corrigés :

- `FormatModelScreen.c3`, « buy-in seul » : le mouvement seul était pris pour la boucle. L'écran du format suit maintenant le Rôle connu.
- `FormatModelScreen.amrapDureeRefusee0812` : le test attendait l'alerte au toucher de Durée. Il attend maintenant la Durée grisée, conformément à la ligne 430.

## À vérifier sur iPhone (Routine BMAD, Metro 8083)

1. **Ligne 430.**
   - For time ou AMRAP à un seul mouvement en Répétitions : Durée grisée.
   - For time avec un mouvement en Durée et un en Distance : aucun texte rouge.
2. **Pause du dernier tour.** For time, Pause entre les séries « Avec » : Suivant s'arrête sur la pause du dernier tour du premier mouvement.
3. **Remarque a.** Buy-in et buy-out d'un For time : ligne sous Mode, valeur 1 par défaut ; la changer change le nombre de colonnes du bloc.
4. **Remarque b.** Modifier une séance invalide : Démarrer gris.
5. **Remarque c.** Exercice libre, recherche d'un nom inexistant puis Entrée : titre « Créer un mouvement », aucune liste de mouvements existants.

## Fichiers modifiés

**Code**

- `src/domain/sessions/circuitRoles.ts`
- `src/features/sessions/FormatTables.tsx`
- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/sessions/CompositionScreen.tsx`
- `src/features/planning/AgendaStatusIcon.tsx`
- `src/features/activities/MovementScreen.tsx`
- `src/shared/i18n/resources/frExecutionParameters.ts`, `enExecutionParameters.ts`

**Tests**

- `src/domain/sessions/__tests__/forTime.durationRefused.test.ts`
- `src/features/sessions/__tests__/formats.recette0611.test.tsx`
- `src/features/sessions/__tests__/CompositionScreen.test.tsx`
- `src/features/activities/__tests__/MovementScreen.b2.integration.test.tsx`
- `src/features/activities/__tests__/ExecutionParametersSheet.format0711.test.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.amrapDureeRefusee0812.test.tsx`

**Documentation**

- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`
- ce rapport

## Commit final et état Git

Voir le commit qui contient ce rapport, poussé sur `origin/feat/formats-presentation-champs`.

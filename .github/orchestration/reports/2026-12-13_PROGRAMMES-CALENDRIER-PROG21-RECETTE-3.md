# PROGRAMMES — recette n° 14 du 13/12/2026 : carte de la routine, retrait de la liste des routines, liste en noir, calendrier après changement de vue

## Identifiant et objectif

`PROGRAMMES-CALENDRIER-PROG21-RECETTE-3` : corrections demandées par Hermann le 13/12/2026 (recette n° 14, message recopié dans la spec BMAD du lot, `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`). Méthode : BMAD, sans protocole d'orchestration V1.3 ou VNext.

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, `0800f90ca`, arbre propre, synchronisé avec origin.

## Périmètre demandé

- Frise au jour :
  - Phase : lignes de la carte sous le plan un peu moins hautes.
  - Routine, carte dans cet ordre :
    - nom, plus petit (taille de la ligne de routine de l'ancienne liste) ;
    - trait ;
    - « Planning : » suivi de la synthèse : durée d'une séance, séances par semaine, total sur la phase, sans liste de jours ;
    - trait ;
    - « Paliers : » suivi du palier.
  - Routine, interactions : plus de « Modifier » ; toucher ouvre la planification ; glisser à gauche propose « Retirer ».
  - Ancienne liste de routines retirée.
- Liste par semaine : plus de liste de routines ; volumes en noir.
- Tableau et calendrier : plus de liste de routines.
- Calendrier mal affiché quand on y arrive depuis une vue défilée avec une zone figée (trois captures).
- Total de la synthèse, réponse de Hermann : « Phase en cours (Recommandé) ».

## Périmètre réellement traité

Tout le périmètre demandé. Le tableau garde sa couleur de valeur changée : ce point n'était pas demandé.

## Constats

- Calendrier après changement de vue :
  - Quand la nouvelle vue est plus courte, iOS ramène la position de la page sans émettre d'événement de défilement.
  - La valeur animée du figé (`pageScrollY`) gardait donc la position de l'ancienne vue.
  - En conséquence, le plan était décalé vers le bas, les caches masquaient le haut de la page et le titre du mois chevauchait la première semaine.
  - Origine : diagnostic sur les captures et le code (onScroll seul source de `pageScrollY`). Le mécanisme est plausible ; il n'est pas démontré sur appareil.
- La carte de la routine restait affichée dans toutes les vues ; elle était sous le calendrier sur la troisième capture.

## Modifications réalisées

- `ProgramPhases.tsx` : `cardRow` passe de 44 à 38 de haut minimum.
- `ProgramRoutineCard.tsx`, réécrit :
  - nom en `type.listCardTitle` ;
  - trait, « Planning : » et la synthèse ;
  - trait, « Paliers : » et le palier ;
  - sans bouton.
- `ProgramSheetScreen.tsx` :
  - La carte s'affiche seulement dans la frise au jour. Elle est enveloppée dans `SwipeActionsRow` avec la même configuration que l'ancienne liste :
    - action « Retirer » avec la même confirmation `askDetach` ;
    - action d'accessibilité « detach » ;
    - toucher pour ouvrir la planification (`edit`).
  - La liste `program-plannings` est retirée de toutes les vues, avec ses imports (`JournalRoutineCard`, `routineProgramFrame/Line`, `formatPlanningSynthesis`, `noop`).
  - Nouvelle synthèse `routinePlanning` : durée d'une séance, rythme, puis total sur la phase.
  - Correctif de position de la page :
    - la position est mémorisée (listener d'`Animated.event`) ;
    - hauteurs du contenu et de la page relevées par `onContentSizeChange` et `onLayout` ;
    - si la position dépasse le maximum, la page est ramenée à ce maximum et `pageScrollY` avec elle ;
    - sinon, aucun déplacement (règle du 13/12 : pas de changement vertical au changement de vue).
- `programPlanModel.ts` : nouvelle fonction pure `routinePhaseTotal`, qui choisit la phase dont le total est affiché :
  - la phase d'aujourd'hui ;
  - pendant un repos inséré entre deux phases, la phase qui suit ;
  - avant le début du programme, la première phase où la routine a des séances ;
  - après la fin, la dernière phase où elle en a ;
  - à défaut, la première ou la dernière phase.
- `ProgramPlanDescriptive.tsx` : volumes de la liste en `colors.textPrimary` ; le demi-gras est gardé pour la valeur qui change.
- i18n en et fr : `plan.routineCard`.
- Tests :
  - `ProgramScreens.test.tsx` adapté : sélection de la routine par sa barre, puis carte ; retrait et ouverture par la carte. Les 2 tests D-544 du format Journal, qui portaient sur la liste retirée, sont supprimés ; l2-allonger ne vérifie plus la liste.
  - Nouveau `routineCard.phaseTotal.test.ts` (4 tests).
- Documentation : spec BMAD (recette n° 14 et tableau de synchronisation) ; patch documentaire régénéré.

## Synchronisation code et documentation

| Comportement | Classe | Documents |
|---|---|---|
| Carte de la routine (contenu, interactions, frise au jour seulement) | B | Registre D-633 *Sélection* ; contrat 13 *Routine sélectionnée* |
| Liste des routines retirée | B | Registre D-578 ; DSF Programmes § 2 |
| Volumes de la liste en noir | B | Registre D-692 *Liste par semaine* |
| Hauteur des lignes de la carte de phase | B (rendu) | Aucun |
| Position de la page après changement de vue | D | Aucun |

Le patch `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch` a été régénéré sur la nouvelle tête de `docs/programmes-paliers-reconciliation-20261210`, `3944bf82c`. Il est vérifié par `git apply --cached --check` sur un index temporaire. **Préparé, non appliqué** ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : propre.
- `npx eslint src/features/programs` : propre.
- `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` : 40 suites, 423 tests, PASS.

## Hypothèses non démontrées

- Le correctif de position corrige les trois captures : le mécanisme est plausible mais n'a été ni reproduit en Jest (pas de layout natif), ni vérifié sur iPhone.
- Le total sur la phase compte les séances projetées ; dans le test d'écran, sans projection de séance, il vaut 0. Le comptage est couvert par le test unitaire.

## Non corrigé ou hors périmètre

- Couleur des valeurs changées dans le tableau : non demandée, inchangée.
- Q-CAL1 (séances en surplus dans le calendrier) : toujours ouverte.
- Paliers : « Aucun » tant que les paliers ne sont pas implémentés.
- Patch `doc-d692-precisions-20261213.patch` (base `8cd563379`) : ne s'applique plus, déjà signalé, non régénéré.

## Vérifications sur iPhone

1. Frise au jour, toucher une phase : lignes de la carte plus basses.
2. Toucher une barre de routine :
   - carte avec le nom en 15, un trait, « Planning : … », un trait, « Paliers : Aucun » ;
   - toucher la carte ouvre la planification ;
   - glisser à gauche propose « Retirer », avec confirmation.
3. Aucune liste de routines sous le plan, dans aucune vue ; carte de la routine absente dans liste, tableau et calendrier.
4. Liste par semaine : volumes en noir.
5. Défiler en tableau ou en liste jusqu'à la zone figée, puis passer au calendrier : le haut de la page et le calendrier s'affichent correctement.

## Fichiers modifiés

- `src/features/programs/ProgramPhases.tsx`
- `src/features/programs/ProgramRoutineCard.tsx`
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/ProgramPlanDescriptive.tsx`
- `src/features/programs/programPlanModel.ts`
- `src/shared/i18n/resources/frPrograms.ts`
- `src/shared/i18n/resources/enPrograms.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/routineCard.phaseTotal.test.ts` (nouveau)
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch`
- ce rapport

## Commit final et état Git

Commit unique contenant le code, les tests, la spec, le patch et ce rapport : hash donné dans le compte rendu à Hermann (un commit ne peut pas contenir son propre hash). Branche poussée sur origin ; arbre propre après le commit.

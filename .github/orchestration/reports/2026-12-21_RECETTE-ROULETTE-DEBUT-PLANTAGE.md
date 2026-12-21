# 2026-12-21 — RECETTE-ROULETTE-DEBUT-PLANTAGE

## Identifiant et objectif
Correction de recette : « Nouveau programme > programme libre, hebdomadaire : lorsqu'on fait défiler les dates, l'application
plante » (Hermann, 21/12/2026). Précisions : « Ça plante sans arriver au bout » ; « L'écran se ferme » (vidéo
ScreenRecording_12-21-2026_23-12-55).

## Branche et commit de départ
`programmes/lot-6-repetition-jours-20261221` @ `46211b5f0` (C:\Dev\kodjo-programmes-lot2).

## Périmètre demandé / traité
Demandé : supprimer le plantage au défilement de la roulette du Début (programme libre, hebdomadaire).
Traité : composant partagé `PlanningWheel` (iOS). Aucun autre écran ni comportement modifié.

## Constats
- Vidéo : l'appli se ferme pendant le défilement, puis Expo affiche « The last time you tried to open an app the development
  build crashed ». Pendant le défilement, la valeur « Début » ne suit presque pas la roue (bloquée sur lun. 22 mars 2027 pendant
  que la roue atteint juillet 2028) : le JavaScript a beaucoup de retard.
- Journal Metro : aucune erreur JavaScript au moment du plantage, donc un plantage natif.
- Test de défilement complet de la roue (157 lundis, dans les deux sens, en Jest) : aucune erreur JavaScript.
- Code : `PlanningWheel` recréait à chaque rendu les 157 `Text` SwiftUI de la roue avec de nouveaux tableaux `modifiers`, et ce
  rendu a lieu à chaque cran (`onSelectionChange` → changement du début). Le natif recevait donc 157 mises à jour par cran,
  et la roue SwiftUI se reconstruisait en plein défilement.

## Attribution
Plausible, non démontrée : aucun journal de plantage natif disponible. La cause retenue est la reconstruction du contenu de la
roue pendant le défilement, aggravée par le retard du JavaScript.

## Modifications réalisées (classe D)
- `src/features/planning/PlanningWheelPopover.tsx` : chaque colonne est rendue par `PlanningWheelColumn`. Ses libellés sont
  mémorisés (`useMemo`, clé = valeurs + libellés) et ne sont recréés que si leur contenu change.
- `src/features/programs/__tests__/ProgramNew.d704.test.tsx` : nouveau test. Après deux crans, les libellés de la roue du Début
  sont restés les mêmes objets et la sélection a bien suivi.
- `_bmad-output/programmes-lot6-repetition-jours/spec-lot6.md` : section « Correction hors lot du 21/12/2026 ».

## PRESERVE / CHANGE / FORBIDDEN
- PRESERVE : primitive native (`Picker` SwiftUI en roue), valeurs, libellés, sélection, unités, préfixes, fondu des colonnes
  masquées, branche Android. Tous restent inchangés (rendu identique ; tests existants verts).
- CHANGE : identité des éléments de libellés entre deux rendus.
- FORBIDDEN : remplacement de la roue, débounce ou changement du moment où le Début s'applique (non demandés).

## Synchronisation code / documentation
Classe D. Documents mis à jour : aucun (pas de changement de comportement).

## Preuves et tests
- `npx tsc --noEmit` : OK.
- `npx eslint` sur les deux fichiers : 0 erreur.
- Jest : ProgramNew.d704, ProgramScreens, RoutineLevelsSheet → 3 suites, 159/159.
- Les tests de la planification (`src/features/planning/__tests__`) n'ont pas été lancés : la commande s'est bloquée (liste de
  fichiers calculée dans `$(...)`, piège déjà connu) et a été arrêtée.

## Non corrigé / hors périmètre
Le retard du JavaScript à chaque cran (recalcul de la période, relecture du plan) n'est pas traité : le réduire changerait le
moment où le Début s'applique, ce qui demande une décision.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », point 249 : défiler vite et longtemps la roue du Début (libre, hebdomadaire), dans les deux
sens, sans fermeture de l'appli.

## Fichiers modifiés
Voir « Modifications réalisées », plus le présent rapport.

## Commit final et état Git
Code et spec : `6ab9e9c2a`. Rapport : commit suivant (hash communiqué dans le compte rendu). Branche poussée sur origin.

# 2026-12-18 — PROGRAMME-CROIX-ENREGISTRER

## Identifiant et objectif
Corriger les retours de Hermann du 18/12/2026, cités textuellement :
- « quand je change le nom d'une phase : le bouton enregistrer n'apparaît pas sur l'écran du programme ; la roulette des palier n'est pas mise à jour » ;
- « quand je change la planification non plus le bouton enregistrer n'apparaît pas, du coup je ne peux sortir qu'en annulant » ;
- « même quand je change la date du début le bouton enregistrer n'apparaît pas » ;
- « regression : maintenant changer la planification d'une routine, ou un palier ne font plus apparaître le bouton enregistrer, appuyer sur annuler n'affiche aucun message de suppression des changements, au contraire cela entregistre les changements ».

Arbitrage sur la planification : « Oui, l’annuler aussi ». Chemin du palier : « Programme › routine › Paliers ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, départ `c28318b88`.

## Diagnostic
- **Trace temporaire** : une trace (`[DIAG-ENREGISTRER]`, non committée, retirée) a été posée dans le journal Metro de l'iPhone.
  - Renommage et changement de date : `changed=true`, sans carte ouverte. « Enregistrer » est donc actif d'après le code.
  - Je n'ai trouvé aucun chemin qui le masque. Les tests le montrent aussi actif après un renommage de phase.
- **Paliers** : après un Reload, la modification d'un palier laisse `levelsChanged=false`.
  - Cause : l'instantané des paliers n'était pris qu'au premier passage de `useFocusEffect`, avec le programme chargé.
  - Sur l'iPhone, il était pris au retour de la planification, donc après la modification. L'instantané contenait déjà le palier modifié : aucune différence, pas d'« Enregistrer », et la croix ne rétablissait rien. Les changements restaient donc enregistrés.
  - Attribution : plausible. Elle est démontrée par la trace (aucun `levelsChanged` après le Reload) et par le test, qui ne lance plus le focus avant la modification.
  - Le test du 17/12 lançait le focus avant la modification, ce qui masquait le défaut.
- **Planification** : elle était enregistrée par la planification elle-même et non annulable depuis le programme. C'était la règle de la contre-recette du 23/11, point l, écrite seulement dans le code. Elle est remplacée par l'arbitrage du jour.

## Modifications réalisées
- `ProgramSheetScreen.tsx` :
  - instantanés des routines et des paliers pris au chargement du programme (effet sur `storedId`) ;
  - comparaison des routines sur leurs réglages (`routineKey`) ;
  - `routinesChanged` ajouté à « changed » et à la croix ;
  - rétablissement des routines à la fermeture confirmée ;
  - nouveaux instantanés après « Terminer la phase », qui enregistre tout de suite.
- `ProgramService.restoreRoutines`, `PlanningService.restoreRoutine` (rappels rafraîchis).
- `RoutineLevelsSheet.tsx` : noms des phases du brouillon du programme ouvert (`programDraftStructure`) ; `RoutineLevelService` expose `programId`.
- i18n fr/en : `discardRoutinesMessage`.

## Preuves et tests
- `ProgramScreens.test.tsx` :
  - paliers détectés sans focus préalable ;
  - planification modifiée → « Enregistrer » actif, message de la croix, routine rétablie ;
  - coche sans changement → « Enregistrer » grisé.
- `RoutineLevelsSheet.test.tsx` : noms du brouillon dans la colonne Par phase.
- Jest sur les 34 fichiers qui importent les modules touchés : **440 PASS, 5 FAIL, 2 ignorés**.
  - Les 5 échecs sont dans `ExecutionScreen.suppressionSynthese.test.tsx`. Ils sont **antérieurs** : 5 échecs aussi sans mes changements (`git stash`). Ils sont hors périmètre.
- `tsc --noEmit` : propre. eslint sur les fichiers modifiés : propre.

## Hypothèses non démontrées
- Renommage de phase et changement de date : la trace dit « Enregistrer » actif, mais tu as observé l'inverse. À revérifier sur l'iPhone avec cette version (point 154).
- Le rétablissement d'une routine couvre ses réglages et ses retraits. Une modification d'occurrence faite depuis la planification n'est pas couverte, si un tel chemin existe.

## Synchronisation documentaire
- Classe **B** : règle du 23/11 (point l) remplacée ; aucun document normatif ne la portait ; décision recopiée dans `spec-d703.md`.
- Message de la croix : [Interprétation, à confirmer].

## Vérifications sur iPhone
Elles sont décrites dans le cahier, aux points 154 à 156.

## Fichiers modifiés
- `ProgramSheetScreen.tsx`, `ProgramService.ts`, `PlanningService.ts`
- `RoutineLevelsSheet.tsx`, `RoutineLevelService.ts`
- i18n fr/en
- `ProgramScreens.test.tsx`, `RoutineLevelsSheet.test.tsx`
- `spec-d703.md`

## Commit final et état Git
- Code : `74ef16771`. Ce rapport est dans le commit suivant, rattaché à `74ef16771`.

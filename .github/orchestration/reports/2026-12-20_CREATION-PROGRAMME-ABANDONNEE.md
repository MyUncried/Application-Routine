# 2026-12-20 — CREATION-PROGRAMME-ABANDONNEE

## Identifiant et objectif
Anomalies de la recette de Hermann du 20/12/2026 : création de programme abandonnée, puis rattachement d'une routine.
1. À l'abandon de la création, rien n'est conservé, routines comprises.
2. En quittant l'écran du programme, retour à la liste des programmes, jamais à la page de choix du format ; ni bouton flottant ni menu ouvert sur cette page.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214` @ `9f470c3f6`.

## Périmètre demandé
- Reproduire le scénario et décrire la cause.
- Vérifier le code et la documentation (classe A ou C).
- Corriger les deux points, sans rien modifier d'autre.
- Tests sur ce scénario exact.

## Périmètre réellement traité
Les deux points. Seul `ProgramSheetScreen.tsx` est modifié (18 lignes ajoutées, 4 retirées), plus un nouveau test d'intégration.

## Reproduction
`src/features/programs/__tests__/ProgramCreationAbandon.integration.test.tsx` utilise le vrai routeur expo-router (`renderRouter` : pile et focus réels), SQLite réelle et les mêmes présentations que `app/_layout.tsx`. Les écrans réels sont `program-new`, `program-sheet` et `program-attach`. La planification est simulée : elle enregistre la routine dans le programme, puis se ferme.

Avant correction :
- Après la croix, le programme est supprimé, mais la routine `r-2` reste, avec `programId` vide. Elle est donc proposée par « Rattacher une routine existante », qui ne liste que les routines sans programme.
- Après la croix, le chemin est `/program-new` au lieu de `/`.
- Les tests échouent sur le code d'origine (3 échecs sur 4 ; seul le cas inchangé, la croix de la carte, passe).

## Constats (cause)
1. **Abandon.** « + Planifier une séance » d'un nouveau programme enregistre d'abord le programme (`withStoredProgram`). Le changement de `storedId` crée un nouveau `loadRoutines`, que `useFocusEffect` relance aussitôt, avant que la planification ait créé la routine. Trace instrumentée (retirée ensuite) :
   - `loadRoutines p-1 [] known=[]` : la liste de référence est levée sur une liste vide ;
   - puis `loadRoutines p-1 ["r-2"] known=null` : la routine n'est pas notée.

   À la croix, `discardModalWork([], "p-1")` détache la routine (`detachAll`) puis supprime le programme. Un programme déjà enregistré n'est pas concerné, car son `storedId` ne change pas ; le test p4-croix existant ne couvrait que ce cas.
2. **Navigation.** Depuis un format, l'écran du programme est une modale transparente posée sur la page « Nouveau programme ». L'enregistrement ferme les deux (`router.dismiss(2)`, D-704), alors que la croix faisait `router.back()` et revenait donc à la page des formats. Le bouton flottant et le menu Créer sont rendus hors du fondu de l'écran du programme : ceux vus sur la page des formats appartiennent à cet écran.

## Hypothèses non démontrées
L'état exact « menu du bouton flottant ouvert » sur la page des formats n'est pas reproduit sous Jest : ni la feuille native de rattachement, ni le fondu natif de la modale ne sont exécutés. La correction supprime la situation, puisque la croix ne s'arrête plus sur la page des formats. À confirmer sur iPhone (point 209).

## Modifications réalisées
- `loadRoutines` : la liste de référence n'est levée qu'une fois la routine planifiée lue (`added.length > 0`).
- Croix de l'écran du programme ouvert depuis un format : `router.dismiss(2)`, comme l'enregistrement, avec ou sans confirmation.
- PRESERVE (vérifié par les tests) :
  - croix de la carte avant validation : retour à la page des formats ;
  - croix d'un programme existant ;
  - confirmation de la croix ;
  - enregistrement.

## Synchronisation code / documentation
- **Point 1 : classe A.** Contrat d'écran, ch. 13 : « croix : fermeture sans enregistrer ». Décision de Hermann du 23/11/2026, p4-croix : « La croix doit tout annuler ».
- **Point 2 : classe B.** Demande explicite du 20/12/2026, absente du registre (D-704 ne décrit que l'enregistrement). Le patch du registre D-704 (`_bmad-output/programmes-creation-abandon/D704-croix-registre.patch`) est **préparé, non appliqué** : `git apply --check` est OK sur un index temporaire de `origin/docs/programmes-paliers-reconciliation-20261210` @ `6738d3ce5`.
- Aucune classe C.

## Preuves et tests
- `ProgramCreationAbandon.integration` : 4/4 après correction ; 3 échecs sur 4 avant.
  - abandon ;
  - scénario complet (rattachement, liste, ni bouton flottant ni menu) ;
  - navigation ;
  - croix de la carte inchangée.
- Suites existantes : `ProgramScreens`, `ProgramNew.d704`, `ProgramAttachSheet`. Avec la nouvelle suite : 4 suites, 108 tests, PASS.
- `tsc --noEmit` OK ; eslint OK sur les fichiers touchés.

## Éléments hors périmètre
Aucun autre changement.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », version 1797780640-16cb :
- point 208 : abandon ;
- point 209 : navigation, ni bouton flottant ni menu sur la page des formats.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramCreationAbandon.integration.test.tsx` (nouveau)
- `_bmad-output/programmes-creation-abandon/spec-creation-abandon.md` (nouveau)
- `_bmad-output/programmes-creation-abandon/D704-croix-registre.patch` (nouveau)

## Commit final et état Git
- Code : `ec922019a`, poussé.
- Rapport : commit documentaire rattaché à `ec922019a`.
- Aucune fusion, aucun rebase, aucun force-push.

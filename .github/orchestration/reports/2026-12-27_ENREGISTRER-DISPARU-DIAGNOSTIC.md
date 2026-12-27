# 2026-12-27 — ENREGISTRER-DISPARU-DIAGNOSTIC

## Identifiant et objectif
Diagnostic des constats de Hermann du 27/12/2026 : « Enregistrer » disparaît après la validation de paliers depuis la planification.
- Programme en cycles : paliers sur une routine, puis jours et paliers d'une autre routine.
- Création d'un programme libre : nouvelle séance, planification, paliers.
- Précision de Hermann : « il s'est produit plusieurs fois après le chargement de l'application, mais depuis impossible ».

## Branche et commit de départ
`fix/brouillon-nouvelle-routine`, depuis `d49d4f567` (intégration après la refonte A).

## Périmètre demandé / traité
Reproduction et cause. Aucun fichier applicatif modifié : uniquement des tests et l'outillage de test.

## Constats
- Les trois parcours, rejoués en test sur les écrans réels (vraie fenêtre Paliers), gardent « Enregistrer » affiché.
- Ils restent verts avec une connexion dédiée aux transactions, comme sur l'iPhone. Nouveau `NodeSqliteDatabase.openFileWithDedicatedTransactions` : fichier WAL, transaction sur une seconde connexion. Le brouillon y passe bien (30 transactions dédiées dans un test).
- Le défaut est antérieur à la refonte A : constat du 26/12/2026 « je planifie une deuxième séance, le bouton enregistrer disparaît », non reproduit (rapport `2026-12-26_PROGRAMME-DEUX-PLANIFICATIONS.md`).
- En création, l'affichage du bouton ne dépend pas du brouillon : `changed` vaut vrai dès que le programme n'est pas enregistré. Le bouton ne peut donc manquer que dans trois cas :
  1. nom invalide ou phase en double ;
  2. état figé `canSaveAtOpen` d'une carte ouverte ;
  3. fondu `SaveFade` (opacité Reanimated) resté à 0 alors que le bouton est actif.

## Analyse historique
- Parcours comparable : `PlanningScreen.programmeDeuxPlanifications.test.tsx` (vert au 26/12) et les tests du 27/12 (verts).
- Premier échec conservé : aucun, aucune preuve sur l'appareil.
- Attribution : **indéterminée**.
- Hypothèse plausible : le fondu Reanimated du bouton (`SaveFade`), sur l'appareil seulement, juste après le lancement de l'app. Les tests Jest remplacent Reanimated par une simulation et ne peuvent pas la détecter.

## Hypothèses non démontrées
Fondu bloqué après le lancement. Vérification proposée sur l'iPhone : quand le bouton manque, toucher son emplacement. Si l'enregistrement se fait, le bouton était présent mais invisible : c'est le fondu.

## Modifications réalisées
- Tests : `ProgramDraft.refonteA.test.tsx`, avec deux parcours ajoutés et une connexion dédiée comme sur l'iPhone.
- Outillage de test : `NodeSqliteDatabase.ts`, nouvelle méthode statique seulement ; le comportement existant est inchangé.
- Classe D.

## Preuves et tests
- `ProgramDraft.refonteA.test.tsx` : 8/8.
- `tsc` : 0 erreur.

## Non corrigé
Aucune correction de l'application sans cause démontrée.

## Vérifications sur appareil
Le toucher de l'emplacement du bouton décrit ci-dessus, dès que le défaut se reproduit.

## Fichiers modifiés
- `src/features/programs/__tests__/ProgramDraft.refonteA.test.tsx`
- `src/infrastructure/database/testing/NodeSqliteDatabase.ts`
- ce rapport

## Commit final / état Git
Voir le message de livraison.

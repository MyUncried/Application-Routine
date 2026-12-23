# 2026-12-20 — CADENAS-OUVERT-PLACEMENT

## Identifiant et objectif
Recette iPhone de Hermann du 20/12/2026 sur le cadenas de « Date de fin » (carte de création, modale des dates) :
- « Décaler un peu le cadenas vers la gauche, lorsqu'il est ouvert le loquet doit toujours toucher le socle, là il est décollé » ;
- puis, sur la capture intermédiaire : « Cadenas ouvert il y a un petit souci de placement du loquet ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214` @ `2c98937a9`.

## Périmètre demandé / traité
Position du cadenas et de son anse ouverte. Seul ce point a été traité.

## Constats
- L'anse ouverte était relevée de 2 pt (`translateY -2`), donc décollée du socle.
- Une première correction intermédiaire (anse non relevée, décalée de 1,5 pt) la rendait ambiguë : ni fermée, ni ouverte (capture de 17:04).

## Modifications réalisées
- Écart cadenas / date porté de 6 à 10.
- Anse ouverte non relevée, basculée à droite (`translateX 4.5`) : le pied gauche est posé sur la moitié droite du socle, le pied droit dépasse le bord. C'est la forme classique d'un cadenas ouvert, l'anse touchant le socle.
- Cadenas fermé et cadenas de l'écran du programme : inchangés.

## Hypothèses non démontrées
Le rendu final sur iPhone reste à confirmer (point 215).

## Synchronisation code / documentation
Classe D (rendu seulement, sans effet sur les règles). Aucun document.

## Preuves et tests
- Test du cadenas complété : décalage de l'anse ouverte, sans déplacement vertical ; écart de 10.
- `ProgramScreens` + `ProgramNew.d704` : 104/104 PASS (passe à 1,5 pt), puis test du cadenas PASS à 4,5 pt.
- `tsc` OK ; eslint OK.

## Vérifications sur iPhone
Point 215 du cahier « Recette Programmes lot 2 » (version 1797782949-86ed).

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramNew.d704.test.tsx`

## Commit final et état Git
- Code : `17439482f`, poussé.
- Rapport : commit documentaire rattaché.
- Aucune fusion, aucun rebase, aucun force-push.

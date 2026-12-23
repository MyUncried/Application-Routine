# 2026-12-20 — CARTE-DATES-DOULEUR-FIN

## Identifiant et objectif
Carte des dates du programme : suivi de la douleur et date de fin (décisions de Hermann du 20/12/2026).
1. La ligne « Suivi de la douleur » quitte l'écran du programme et va dans la carte de création et la modale des dates, avec un rappel dans la phrase de synthèse.
2. « Fin » devient « Date de fin », avec un cadenas libre / fixe à la place de l'interrupteur « Date de fin fixe ».

## Branche et commit de départ
`programmes/lot-5-paliers-20261214` @ `3649b7ccf`.

## Sources
- Registre ch. 07, D-633, points « Suivi de la douleur » et « Date de fin libre ou fixe » : `docs/programmes-paliers-reconciliation-20261210` @ `34956eeff`.
- Figma PROG 13i (14870:27072), consulté en lecture seule.

## Périmètre demandé
Les deux points, en réutilisant la carte et la modale existantes (rendu partagé de `ProgramSheetScreen`) : aucune réécriture, aucune nouvelle modale, aucune règle nouvelle.

## Périmètre réellement traité
Les deux points. L'inventaire PRESERVE / CHANGE / FORBIDDEN a été établi avant le code, dans `_bmad-output/programmes-carte-dates-douleur-fin/spec-carte-dates.md`.

## Constats
- La carte de création et la modale des dates partagent un seul rendu : les mêmes changements s'appliquent aux deux.
- La ligne de fin existe en quatre variantes (Libre / modale, Cycles, Blocs / Reprise, Objectif date). Les quatre reçoivent le cadenas.
- Le cadenas de l'écran du programme est un glyphe dessiné (`LockGlyph`), pas un symbole iOS. Voir C2.

## Modifications réalisées
- `ProgramSheetScreen.tsx` :
  - suppression de la ligne de l'écran et de ses styles ;
  - ajout de la ligne « Suivi de la douleur » (`Switch` + `togglePain`, inchangé) avant « Thème de couleurs » ;
  - ligne « Date de fin » (`endRow`), avec un cadenas `EndLock` : SwiftUI `Image` `lock.open` / `lock` dans un `Host`, repli Android dessiné ;
  - suppression de la ligne « Date de fin fixe » ;
  - `toggleCard(null)` ouvre la modale des dates sans déplier de ligne.
- `ProgramSettingPhrase.tsx` : mention bleue « avec suivi de la douleur » avant le point final, si le suivi est activé.
- Textes fr / en : `endDate`, `endFree`, `painTrackingLead`, `painTracking`.

## Hypothèses / interprétations (classe C, signalées)
- C1 : si des repos insérés rendent la fin fixe indisponible, le cadenas est grisé et non touchable, avec le message existant. C'est la traduction de l'interrupteur désactivé.
- C2 : la carte utilise les symboles iOS `lock.open` / `lock` demandés. Le glyphe dessiné de l'écran du programme n'est pas modifié (pas demandé). Si tu veux exactement le même symbole des deux côtés, c'est à remplacer par `lock`.
- C3 : la mention est placée juste avant le point final : « …, sans repos programmé, avec suivi de la douleur. »

## Synchronisation code / documentation
- **Classe A** : registre ch. 07 @ `34956eeff`.
- Formulations contraires du contrat d'écran, ch. 13 (l. 6512 et 6515) : patch d'annotation `_bmad-output/programmes-carte-dates-douleur-fin/ch13-carte-dates.patch` **préparé, non appliqué**. `git apply --check` est OK sur `34956eeff`.

## Preuves et tests
- Nouveaux tests :
  - `ProgramNew.d704` :
    - ligne avant Thème, consentement à la première activation, enregistrement ;
    - cadenas libre / fixe, symboles, libellés, date modifiable, enregistrement ;
    - Objectif date : fermé, grisé, sans effet.
  - `ProgramScreens` :
    - ligne absente de l'écran ;
    - mention dans la phrase, qui ouvre la modale des dates et disparaît une fois le suivi désactivé ;
    - repos insérés : cadenas grisé.
- Tests existants adaptés au nouveau contrôle (interrupteur → cadenas ; consentement depuis la modale). Les règles vérifiées sont inchangées (D-673, placement des repos, annulation de la modale).
- Résultats :
  - `ProgramScreens` + `ProgramNew.d704` : 104/104 PASS ;
  - `ProgramCreationAbandon` + `src/shared/i18n` (parité des traductions) : 10 suites, 82 tests PASS ;
  - `tsc --noEmit` OK ;
  - eslint OK sur les fichiers touchés.
- Aucun test de migration : aucune donnée ne change.

## Éléments hors périmètre
Aucun autre changement. L'ordre des autres lignes de la carte n'est pas touché.

## Vérifications sur iPhone
Cahier « Recette Programmes lot 2 », version 1797781640-fa43, points 210 à 214. Rendu des symboles iOS et zone de toucher du cadenas à confirmer sur appareil.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/ProgramSettingPhrase.tsx`
- `src/shared/i18n/resources/frPrograms.ts`, `enPrograms.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`, `ProgramNew.d704.test.tsx`
- `_bmad-output/programmes-carte-dates-douleur-fin/spec-carte-dates.md`, `ch13-carte-dates.patch` (nouveaux)

## Commit final et état Git
- Code : `d0355f654`, poussé.
- Rapport : commit documentaire rattaché à `d0355f654`.
- Aucune fusion, aucun rebase, aucun force-push.

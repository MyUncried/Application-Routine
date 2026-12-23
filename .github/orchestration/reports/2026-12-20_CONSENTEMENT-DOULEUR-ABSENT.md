# 2026-12-20 — CONSENTEMENT-DOULEUR-ABSENT

## Identifiant et objectif
Recette de Hermann du 20/12/2026 : « Le message de consentement lors de l'activation du suivi de la douleur n'apparaît pas ». Rétablir la fenêtre de consentement (D-551).

## Branche et commit de départ
`programmes/lot-5-paliers-20261214` @ `696fff0ad`.

## Périmètre demandé / traité
Fenêtre de consentement à l'activation du suivi, depuis la carte de création et la modale des dates. Seul ce point a été traité.

## Constats (cause)
- `d0355f654` (CARTE-DATES-DOULEUR-FIN) a déplacé l'interrupteur dans la modale des dates. Cette modale est une `Modal` native (`PlanningPopover`).
- `PainConsentDialog` (`WheelPickerOverlay`, autre `Modal` native) restait rendue à la racine de l'écran. Sur iOS, l'écran présente déjà la modale des dates : la seconde modale n'est pas présentée.
- Avant `d0355f654`, l'interrupteur était sur l'écran, sans modale ouverte, et la fenêtre s'affichait.
- Introduction du défaut : `d0355f654`. Détection : recette iPhone.
- Jest ne présente pas réellement les modales natives : les tests affichaient la fenêtre dans tous les cas.

## Hypothèses non démontrées
Le mécanisme natif (présentation refusée par le contrôleur iOS déjà occupé) est déduit du code et du comportement observé. Il n'a pas été tracé sur l'appareil. À confirmer par le point 211.

## Modifications réalisées
`PainConsentDialog` est rendue à l'intérieur de la modale des dates (enfant de `PlanningPopover`, tant que la carte est ouverte) et n'est plus rendue à la racine de l'écran. Logique de consentement inchangée.

## Synchronisation code / documentation
Classe A (D-551 ; D-633). Aucun document à modifier.

## Preuves et tests
- Nouveau contrôle dans les deux tests de consentement (carte de création ; modale des dates d'un programme existant) : la fenêtre est rendue dans `program-period-popover`.
- Sans la correction : 2 échecs. Avec la correction : `ProgramScreens` + `ProgramNew.d704` 104/104 PASS.
- `tsc --noEmit` OK ; eslint OK.

## Hors périmètre
Rien d'autre.

## Vérifications sur iPhone
Point 211 du cahier « Recette Programmes lot 2 » (version 1797782120-952f), à retester après avoir retiré l'accord dans Profil › Confidentialité.

## Fichiers modifiés
- `src/features/programs/ProgramSheetScreen.tsx`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`, `ProgramNew.d704.test.tsx`
- `_bmad-output/programmes-carte-dates-douleur-fin/spec-carte-dates.md`

## Commit final et état Git
- Code : `13ce4cc9c`, poussé.
- Rapport : commit documentaire rattaché à `13ce4cc9c`.
- Aucune fusion, aucun rebase, aucun force-push.

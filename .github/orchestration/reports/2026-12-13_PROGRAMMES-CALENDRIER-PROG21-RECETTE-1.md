# 2026-12-13 — PROGRAMMES-CALENDRIER-PROG21-RECETTE-1

## Identifiant et objectif

Recette n° 1 du calendrier conforme à PROG 21. Spec du lot : recette n° 12, section « Recette n° 12 du 13/12/2026 — calendrier ».

Six demandes de Hermann du 13/12/2026 :
- nom de séance sur deux lignes ;
- séparations des jours plus marquées, présentes aussi dans la bande sans couper son liseré ;
- pastilles centrées ;
- nom de phase plus grand, gras, par-dessus les pastilles, continué le lundi ;
- phases plus espacées.

## Branche et commit de départ

`programmes/vues-descriptives-20261213`, départ `180a5aa22` (livraison PROG 21), propre et synchronisé. Documentation lue sans fusion : `docs/programmes-paliers-reconciliation-20261210` à `7f03991cc`.

## Périmètre demandé / réellement traité

Les six points, dans la vue Calendrier (`MonthView`, carte du jour) uniquement ; le reste de l'écran est inchangé. `PhaseName` reçoit une prop facultative `label` (nom lu par VoiceOver), sans effet sur ses autres usages.

## Constats

- Le point « l'écrire par dessus le cercle » remplace la règle livrée juste avant : « le nom ne recouvre jamais une pastille ». C'est une décision explicite, classe B.
- « Les cercles doivent être centrés » remplace l'alignement à droite de la maquette PROG 21. Le registre est annoté.

## Modifications réalisées

- `src/features/programs/ProgramPlan.tsx` :
  - carte du jour : nom de séance sur 2 lignes ;
  - séparations de 1,5, par-dessus la bande, entre ses liserés de 0,4 ;
  - pastilles centrées ;
  - nom de phase en Inter Bold 10 : par-dessus les pastilles, découpé par semaine, suite le lundi en petites capitales ;
  - bandes fermées avec un retrait de 2,5.
- `src/features/programs/programPlanModel.ts` : `monthNameRow`, `splitPhaseName`, `phaseNameWidth`, `MONTH_BAND_INSET`, `MONTH_NAME_SIZE`. Les fonctions `monthNamePlacement` et `monthDotsLeft` sont retirées ; la règle de `monthDotsFit` passe au centrage.
- `src/features/programs/PhaseName.tsx` : prop `label`.
- `src/features/programs/__tests__/calendar.prog21.test.tsx` : 17 tests, ajoutés ou adaptés.
- Spec du lot : recette n° 12, choix remplacés annotés, tableau de synchronisation.
- Patch documentaire `doc-d633-calendrier-prog21-20261213.patch` régénéré : **préparé, non appliqué**.

## Preuves et tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS |
| `npx eslint src/features/programs` | PASS (0 erreur, 0 avertissement) |
| `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` | PASS : 39 suites, 420 tests |
| `git apply --cached --check` du patch sur un index temporaire de `7f03991cc` | PASS |

## Hypothèses non démontrées

- La largeur du nom est estimée, sans mesure du rendu. L'estimation est majorée : un nom peut passer à la ligne un peu plus tôt que nécessaire.
- La taille 10 et la séparation de 1,5 traduisent « augmenter » et « très légèrement » ; elles sont à confirmer à l'essai.

## Éléments non corrigés ou hors périmètre

- Q-CAL1 (surplus de séances) : toujours à arbitrer.
- Patch `doc-d692-precisions-20261213.patch` : ne s'applique plus sur `7f03991cc` (déjà signalé).

## Synchronisation code / documentation

Classe B pour les six demandes : le registre D-633 est annoté par patch, avec les anciennes formulations marquées remplacées. Classe D pour la coupure et l'estimation de largeur. Patch **préparé, non appliqué**.

## Vérifications restant à faire sur iPhone

1. Séparations des jours visibles, y compris dans les bandes ; liseré haut et bas des bandes continu.
2. Écart lisible entre deux phases voisines.
3. Pastilles centrées dans leur case.
4. Nom de phase en gras, lisible par-dessus les pastilles vertes, orange et rouges.
5. Phase qui commence en fin de semaine : coupure propre (« RENFO- » puis « RCEMENT » le lundi), sans chevauchement.
6. Carte du jour : un nom de séance long passe sur deux lignes.

## Fichiers modifiés

- `src/features/programs/ProgramPlan.tsx`
- `src/features/programs/programPlanModel.ts`
- `src/features/programs/PhaseName.tsx`
- `src/features/programs/__tests__/calendar.prog21.test.tsx`
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch`
- `.github/orchestration/reports/2026-12-13_PROGRAMMES-CALENDRIER-PROG21-RECETTE-1.md`

## Commit final et état Git

Commit unique sur `programmes/vues-descriptives-20261213`, poussé. Son hash et l'état Git final figurent dans le compte rendu de livraison.

# 2026-12-13 — PROGRAMMES-CALENDRIER-PROG21

## Identifiant et objectif

Mission `PROGRAMMES-CALENDRIER-PROG21` (méthode BMAD, lot « programmes — vues descriptives »). Objectif : rendre la vue Calendrier de l'écran du programme conforme à Figma PROG 21 « Programme en cours — Calendrier » (`G6RY5Ebhgwb4AHIOYDwwvg`, nœud `14259:25942`), sur les 9 points listés par Hermann le 13/12/2026, sans modifier le reste de l'écran.

## Branche et commit de départ

- Dépôt : `C:\Dev\kodjo-programmes-lot2`, branche `programmes/vues-descriptives-20261213`.
- Départ : `bc539586e` (recette n° 11), propre, synchronisé avec `origin`.
- Documentation lue sans fusion : `docs/programmes-paliers-reconciliation-20261210` au commit cité `52cf0d950` (tête actuelle `7f03991cc`, qui ne change que la puce « Contrôle des vues »).

## Périmètre demandé

Points 1 à 9 (semaines en bandes, numéro 9, pastilles dans la bande de 20, pastilles à droite cerclées de blanc, nom de phase une fois par mois sans recouvrir de pastille et avec un fond sur les hachures, bandes claires et phase sélectionnée en `#E8EAFF`, hachures ton sur ton sur la bande seulement, haut de case aujourd'hui / sélectionné, jours hors programme atténués sans bande). Proposer un rendu du surplus de séances sans le coder. Spec du lot, tests listés, contrôle de synchronisation, rapport, points iPhone.

## Périmètre réellement traité

Les 9 points, uniquement dans `MonthView` (et l'option d'anneau de `PlanMarkDot`, utilisée seulement par le calendrier). Frises, liste, tableau, carte du jour, ligne de titre, flèches et contrôle de vue inchangés. Surplus : proposition seulement (Q-CAL1).

## Constats

- Le nœud PROG 21 a été lu (métadonnées + contexte de conception + capture) avant tout code ; les mesures sont recopiées dans la spec du lot (section « Calendrier conforme à PROG 21 »).
- Dans la maquette, le nom « RENFORCEMENT » est écrit le 29/9, jour d'un mois voisin où la phase commence ; « Mobilité », qui ne fait que finir le 28/9, n'a pas de nom. La règle codée suit ce cas : début de la phase s'il est dans la grille, sinon première apparition dans le mois.
- Écarts de la maquette hors de la liste, non appliqués : opacité 45 % des pastilles des mois voisins, teinte de la pastille partielle, taille des lettres des jours de la semaine (détails dans la spec).
- Le patch documentaire préparé lors des recettes précédentes (`doc-d692-precisions-20261213.patch`, base `8cd563379`) ne s'applique plus sur `7f03991cc` : la branche de documentation a avancé. Non régénéré ici (hors périmètre).

## Modifications réalisées

- `src/features/programs/ProgramPlan.tsx` : `MonthView` réécrit selon PROG 21 :
  - semaine en bande blanche de 40, avec 8 entre deux semaines ;
  - séparations des jours limitées à la semaine ;
  - haut de case pour aujourd'hui et pour le jour sélectionné ;
  - bande de 20 qui porte les pastilles ;
  - hachures ton sur ton sur la bande ;
  - couche des noms de phase.

  `PlanMarkDot` reçoit l'option `ring` (anneau blanc de 1,5, sauf « à venir »). Les couleurs devenues inutiles (`TODAY`, `BAND`) sont retirées.
- `src/features/programs/programPlanModel.ts` : fonctions pures `monthPhaseNameDays`, `monthNamePlacement`, `monthDotsFit`, `monthDotsLeft` et leurs constantes.
- Tests : nouveau `__tests__/calendar.prog21.test.tsx` ; le test du calendrier de `ProgramScreens.test.tsx` est adapté, car le nom est maintenant sur la couche de la semaine et non dans la case.
- Spec du lot mise à jour : demande recopiée, mesures, choix, Q-CAL1, tableau de synchronisation.
- Patch documentaire `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch` : **préparé, non appliqué**.

## Preuves et tests

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit` | PASS (aucune erreur) |
| `npx eslint src/features/programs` | PASS (0 erreur, 0 avertissement) |
| `npx jest -w 2 src/features/programs src/shared/i18n` | PASS : 30 suites, 291 tests |
| `npx jest -w 2 src/domain/programs src/features/programs src/shared/i18n src/domain/planning src/infrastructure/database/repositories` | PASS : 39 suites, 417 tests |
| `git apply --cached --check` du patch documentaire sur un index temporaire de `7f03991cc` | PASS |

Tests ajoutés (`calendar.prog21.test.tsx`, 14) :
- placement du nom : début de phase dans la grille, y compris sur un jour du mois voisin ; phase commencée le mois précédent ; phase qui ne fait que finir, sans nom ; début sur des jours de repos, avec le fond de la couleur de la bande, bleu clair pour la phase sélectionnée ; pastilles le premier jour, où le nom s'arrête avant elles ; fin de bande ouverte ou fermée ;
- pastilles alignées à droite (à 5 du bord, centrées dans la bande), et nombre limité à ce qui tient dans la case ;
- semaines de 40 espacées de 8, sans filet ;
- bandes grises et bande sélectionnée ;
- hachures ton sur ton, numéro inchangé ;
- jours hors programme avant le début et après la fin ;
- aujourd'hui et jour sélectionné, le même jour et des jours différents, avec la carte du jour correspondante.

## Hypothèses non démontrées

- Rendu réel (anti-crénelage des bandes fractionnaires, finesse du liseré 0,4 et des hachures 0,8, lisibilité du nom en 8) : non vérifiable par Jest.
- La largeur du nom est bornée par le calcul, sans mesure du texte ; la troncature « … » repose sur `numberOfLines={1}` d'iOS.

## Éléments non corrigés ou hors périmètre

- **Q-CAL1** : rendu du surplus de séances, à arbitrer. Proposition : 2 pastilles puis « +N ». En attendant, la case affiche 3 pastilles au plus, sans signaler le surplus.
- Écarts de maquette hors liste (voir Constats).
- Patch `doc-d692-precisions-20261213.patch` périmé par rapport à la branche de documentation.

## Synchronisation code / documentation

Classes A (D-633 « Calendrier » déjà écrit le 13/12/2026), B (précisions de cette demande : nom jamais sur une pastille, petit fond sur les hachures, pastille dans son jour, aujourd'hui en haut de case, carte = jour sélectionné), C (surplus, Q-CAL1), D (calculs de place et couche du nom). D-672 (comptage) : non touché. Registre D-633 annoté par patch, **préparé, non appliqué** (la branche de documentation n'est pas fusionnée).

## Vérifications restant à faire sur iPhone

1. Octobre 2026 (ou le mois courant) : semaines en bandes blanches séparées de 8, sans filet ; séparations des jours arrêtées au bord de chaque semaine.
2. Numéros en 9, lisibles ; mois voisins et jours après la fin (ou avant le début) en gris clair, sans bande.
3. Pastilles dans la bande, collées à droite de leur case, cerclées de blanc ; « à venir » blanche au contour gris ; aucune ne déborde sur le jour voisin.
4. Nom de phase en petites capitales dans la bande, une fois par mois : au début de la phase, ou au 1er du mois si elle a commencé avant ; jamais sur une pastille, tronqué par « … » s'il manque de place.
5. Phase qui commence sur des jours de repos : nom lisible par-dessus les hachures, sur son petit fond.
6. Bandes gris clair ; phase sélectionnée en bleu clair ; hachures grises sur bande grise, violettes sur la phase sélectionnée ; numéro des jours de repos inchangé.
7. Aujourd'hui : haut de case bleu clair, chiffre bleu ; toucher un autre jour : haut de case bleu plein, chiffre blanc, et la carte du jour change ; toucher aujourd'hui : bleu plein.
8. Glisser gauche/droite et flèches : changement de mois inchangé.

## Fichiers modifiés

- `src/features/programs/ProgramPlan.tsx`
- `src/features/programs/programPlanModel.ts`
- `src/features/programs/__tests__/ProgramScreens.test.tsx`
- `src/features/programs/__tests__/calendar.prog21.test.tsx` (nouveau)
- `_bmad-output/programmes-vues-descriptives/spec-programmes-vues-descriptives.md`
- `_bmad-output/programmes-vues-descriptives/doc-d633-calendrier-prog21-20261213.patch` (nouveau)
- `.github/orchestration/reports/2026-12-13_PROGRAMMES-CALENDRIER-PROG21.md` (ce rapport)

## Commit final et état Git

Commit de livraison unique (code, tests, spec, patch, rapport) sur `programmes/vues-descriptives-20261213`, poussé sur `origin`. Le hash, l'état Git final et l'arbre propre sont communiqués dans le compte rendu de livraison (un rapport ne peut pas contenir le hash du commit qui le contient).

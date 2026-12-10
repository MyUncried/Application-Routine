# 2026-12-10 — PROGRAMME-CALENDRIER-SPEC — Règles de calcul des repos et des phases

- **Mission** : spécifier, à partir des décisions actées, les règles de calcul du calendrier d'un programme (constats B03 et B04 de la revue indépendante du 10/12/2026), avec des exemples datés.
- **Demande** : Hermann, 10/12/2026 (enchaînement après la fusion de D-669).
- **Branche** : `docs/programmes-calendrier-20261210`, depuis `main` = `647c10ae`.
- **Livrable** : `docs/KODJO-Programme-calendrier-repos-phases-2026-12-10.md`, avec des renvois dans INDEX et dans le chapitre 10.

## Contenu

- Placement des repos commun aux deux modes (k-ième repos = r derniers jours du k-ième intervalle de c jours depuis le début du programme).
- Intégré : arrêt à la fin du programme. Inséré : arrêt au dernier jour actif.
- Alignement en calendaire + inséré, garanti par le multiple de 7 jours.
- Phases, transitions, fractions, mutations M1 à M8, modifications en cours de programme, rappel des règles de paliers.
- Chaque règle est marquée « Acté » (avec sa décision) ou « Proposé » (P1 à P9, à valider).

## Preuves

- Exemples E1 à E4 calculés par script (`scratchpad/cal.js`).
- E2 reproduit les deux exemples validés de D-631 : intégré, 8 semaines actives + 2 de repos = 10 ; inséré, 10 + 2 = 12.
- E1 reproduit la frise Figma, avec un premier repos après 8 jours actifs.

## Non traité

- Réconciliation de la PR #464.
- Agrégats et navigation (I02, I03).
- Mise à jour du plan.
- Figma PROG 18.

## Tests et fichiers

- **Tests** : aucun test applicable (documentation seule).
- **Fichiers** : le nouveau document, INDEX, chapitre 10, ce rapport.
- **Commit final et état Git** : voir le message de livraison.

## Complément du 10/12/2026 — validations et D-670

- P1 à P9 validées par Hermann (P5 après explication).
- Nouvelle règle : changer la durée d'une phase qui a une phase suivante, ou la terminer, demande à l'utilisateur de décaler la fin du programme ou de compenser sur la phase suivante. Elle remplace le décalage en bloc de D-633 (annoté dans le registre et le chapitre 10).
- Mise à jour du document : M6, M7, § 7 ; D-670 au registre ; ligne INDEX.
- Raccourcissement, dernière phase et « Terminer la phase » confirmés explicitement par Hermann (« Donc je valide ces trois points »).
- Aucun test applicable.

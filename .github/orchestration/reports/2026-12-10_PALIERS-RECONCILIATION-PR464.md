# 2026-12-10 — PALIERS-RECONCILIATION-PR464 — Réconciliation de la PR #464

- **Mission** : réconcilier décision par décision le contenu des paliers de la PR #464 avec les décisions de `main` (D-628 à D-635, D-668 à D-670), sans fusion telle quelle.
- **Demande** : Hermann, 10/12/2026 (suite des arbitrages D-669 : P1, P2, P3, A08).
- **Branche** : `docs/programmes-paliers-reconciliation-20261210`, depuis `main` = `d134dbf4`. Source : `origin/docs/conception-paliers-integ-20261204` (PR #464).

## Constats

- Les numéros D-650 à D-655 et D-666 de la PR #464 sont utilisés sur d'autres branches pour d'autres décisions : `feat/distance-lot-1-socle-exercice-libre`, `diag/tiroir-parametres-avances`, `docs/analyse-soubresaut-composition-20261210`, `recette/agenda-axe-20261124`. Par exemple, D-650 y désigne « Écran de fin de séance », et D-666 « Exercice libre en Distance ». Ils ne sont donc pas importés dans le registre ; leur contenu est porté par D-671.
- Statut des décisions de la PR #464 :
  - retenues : #464/D-653, D-654 et le référentiel de D-666 ;
  - second lot : #464/D-652 ;
  - modifiée : #464/D-655, franchissement ;
  - remplacées : #464/D-650, D-651, et D-666 pour la période et la fin ferme ;
  - reportés : démarrage différé, retour arrière, continuer hors programme.

## Modifications

- Nouveau document `docs/KODJO-Paliers-reconciliation-2026-12-10.md` : correspondance et règles retenues.
- Imports de la PR #464, à titre historique et inchangés, sauf une note d'en-tête :
  - la conception et la contre-revue du 04/12/2026 ;
  - leurs trois rapports de mission (04/12 et 08/12).
- Registre : D-671, et une annotation de D-669 sur les numéros cités en P1 et P2.
- Chapitre 13 : CE-PROG-04, la matrice, adaptée (sans confirmation, avec les natures de D-629).
- Chapitre 10 et INDEX : renvois.

## Non traité

- Figma : PROG 14 vérifié conforme (aucune carte de confirmation ; l’indication contraire du premier commit venait du contrat du 08/12, non de la maquette). PROG 18 : texte déjà corrigé dans Figma (« du 29 sept. au 12 oct. ») ; reste le recouvrement de la carte Paliers par le bouton « + » (D-634), à vérifier sur appareil.
- La fermeture de la PR #464, soumise à autorisation.
- Les agrégats et la navigation des vues du plan (I02, I03).
- La mise à jour du plan de développement.

## Tests

Aucun test applicable (documentation seule).

**Commit final et état Git** : voir le message de livraison.

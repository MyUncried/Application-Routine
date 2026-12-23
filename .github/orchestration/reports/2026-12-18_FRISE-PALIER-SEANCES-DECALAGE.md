# 2026-12-18 — FRISE-PALIER-SEANCES-DECALAGE (diagnostic, sans correction)

## Objectif
Constat de Hermann, captures du 18/12/2026 à 16 h 46 : « L'affichage du palier dans la frise est je pense décalé d'une séance dans ce scénario. »

Scénario : routine « Sauts 2 jambes », une séance par jour à partir du mardi 22 décembre. Paliers « Après N séances », P1 déclenché après 3 séances de la référence.

## Branche et commit de départ
`programmes/lot-5-paliers-20261214`, `9cf3f5cc6`. Aucun fichier applicatif modifié.

## Constats
- Agenda : 22, 23 et 24 décembre sans palier (référence) ; « Palier 1 » à partir du vendredi 25. C'est conforme à D-708 : P1 vient après 3 séances.
- Frise : l'étiquette « P1 » est posée sur le jeudi 24, c'est-à-dire sur la 3e séance de la référence. Elle a une séance d'avance sur l'agenda.

## Cause
Deux calculs différents :
- **Agenda** (`projectSlotLevels`) : le palier d'un créneau est celui en vigueur avant ce créneau. Le 24, la référence n'a que 2 séances, donc c'est encore la référence ; P1 commence au créneau du 25.
- **Frise** (`projectLevelStarts` → `deriveLevelPassages`) : le passage prend effet le jour où la N-ième séance est faite (`completionsAt(…, date)` inclut ce jour). P1 tombe donc le 24, jour de la 3e séance.

Le décalage vaut pour tout palier « Après N séances » de la frise, pas seulement pour P1 : c'est la convention du test D-703 du 17/12, qui place P2 sur le jour de la 2e séance de P1. Il n'est pas introduit par le correctif du jour (`bab943c01`). Ce correctif rend P1 visible et fait donc apparaître le décalage depuis la référence.

Attribution : **démontrée** par lecture des deux calculs, et par le test D-703, qui attend P2 le jour de la 2e séance.

## Correction proposée (non appliquée)
Sur la frise, en « Après N séances », placer l'étiquette d'un palier sur le premier créneau fait à ce palier, comme dans l'agenda (`projectSlotLevels`).
- Les passages enregistrés et les autres modes (durée, par phase) ne changent pas.
- Les tests D-703 et celui du 18/12 sont corrigés en conséquence.
- Classe A : alignement sur la règle de l'agenda, D-708.

## Tests
Aucun test lancé : diagnostic par lecture du code et des captures.

## Vérification sur iPhone
Après correction : le « P1 » de la frise est sur le 25 décembre.

## Fichiers modifiés
Ce rapport.

## État Git
Ce rapport est le seul changement, dans son propre commit.

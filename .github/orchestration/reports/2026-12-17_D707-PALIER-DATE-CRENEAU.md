# D-707 — palier appliqué : celui de la date du créneau

- **Mission** : appliquer D-707 (branche `docs/programmes-paliers-reconciliation-20261210`, commit `7f24d5874`, registre ch. 07). Décision de Hermann du 17/12/2026 : « Un palier passé devrait conserver ses paramètres ».
- **Branche / départ** : `programmes/lot-5-paliers-20261214`, `02f675846`.
- **Périmètre demandé** : la seule date de référence du palier appliqué au lancement ; tests ; cahier (rattrapage du point 62 v2, retrait « Barre de routine : séance déjà réalisée ») ; synchronisation (classe A sur D-707).

## Inventaire avant code

- **PRESERVE** : fenêtre Paliers, matrice, calcul des passages (`deriveLevelPassages`, `projectSlotLevels`, `projectLevelStarts`), comptage des séances (complétions et palier de l'exécution), frise, Journal, Agenda (`projectedRanks`, `projectedAssignments`), instantané figé au lancement, palier figé d'un créneau commencé (C36), lancement sans lien (`launchLevel(null)` → aucun palier), créneau du jour et à venir (palier projeté).
- **CHANGE** : `RoutineLevelService.launchLevel`, branche « créneau passé non commencé » : palier en cours à la date du créneau (dernier passage, enregistré ou dérivé, dont la date d'effet est au plus la date du créneau) au lieu du palier actif du jour.
- **FORBIDDEN** : toute autre règle de passage ou d'affichage ; aucune réécriture de composant ; aucune écriture de passage nouvelle.

## Réalisé

- `launchLevel` : créneau passé non commencé → `levelAtDate(view, date du créneau)` : dernier passage (enregistré puis dérivé) de date d'effet ≤ date du créneau ; date du créneau = date prévue (créneau déplacé), sinon date de la clé. Les autres branches (palier figé C36, créneau du jour et à venir, lancement sans lien) sont inchangées.
- Interprétation : un créneau antérieur au premier palier (aucun palier en cours à sa date) se lance avec la séance de référence — conforme à la lettre de D-707 et à la règle du 17/12/2026 « si la séance a été réalisée alors qu'il n'y avait pas de palier défini, on ne met rien ».
- « Séance sans créneau » : un lancement hors planification n'a pas de palier (comportement existant, inchangé) ; un créneau ajouté le jour même prend le palier du jour (branche « créneau du jour »).

## Constats et preuves

- Tests ajoutés (`routineLevels.persistence.test.ts`, describe « D-707 ») : mode par durée (rattrapage du 11 lancé le 15 → P1 ; créneau du 13 → P2 ; créneau déplacé : date prévue ; créneau antérieur au premier palier → aucun palier) ; mode Par phase (créneau de la phase A lancé en phase B → P1, valeurs de P1) ; mode Par séances (rattrapage sans écart ; rattrapage réalisé compté : passage à P2) ; lancement sans lien → aucun palier, créneau du jour → palier du jour. Test existant « Rattrapage … palier actif au lancement (Q5-2 A) » mis à jour (P1, règle remplacée).
- Exécutés : `routineLevels.persistence.test.ts` 16/16 ; `PlanningScreen.integration`, `RoutineLevelsSheet` 73/73 ; `tsc` propre ; `eslint` sans erreur sur les fichiers touchés.
- PRESERVE vérifié par le diff : seul `launchLevel` change (une branche ajoutée) et une fonction privée `levelAtDate` ; aucune modification des fonctions de passage, d'affichage, de l'Agenda, du Journal, de la frise.

## Cahier

- Point 62 v2, étape 3 : attendu remplacé par « les valeurs du palier en cours à la date du créneau ».
- « Barre de routine : séance déjà réalisée » (point 129, `barre-seance-realisee`) : déjà retiré lors du nettoyage du 17/12/2026 (liste des points retirés) ; rien à faire.

## À vérifier sur iPhone

- Routine à 2 paliers, passage « Après une durée définie » ; laisser passer un créneau en P1 sans le faire, attendre P2 ; lancer ce créneau depuis l'Agenda : « Avant la séance » et l'exécution montrent les valeurs de P1.

## Synchronisation

- Classe A (D-707 déjà écrite au registre, branche docs) ; `spec-d703.md` mis à jour ; aucune autre source à modifier.

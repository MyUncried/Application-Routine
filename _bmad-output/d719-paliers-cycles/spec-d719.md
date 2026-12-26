# D-719 — Paliers d'un programme en cycles : un schéma répété à chaque cycle

Règle : registre ch. 07, D-719 (branche `docs/programmes-paliers-reconciliation-20261210`, commit `077de1ca3`). Figma : « PROG 14c Paliers d'une routine — Cycles avec allègement » (`15491:28371`). Rapport : `.github/orchestration/reports/2026-12-26_D719-PALIERS-CYCLES.md`.

## Synchronisation code / documentation

- Classe **B** (évolution validée par Hermann, D-719 déjà écrite au registre sur la branche docs).
- Propagation nécessaire : D-711 point 6 (cycle ajouté / supprimé) et D-713 (« Cycles avec allègement : … Déclenchement « Charge 1 », « Charge 2 » ») annotés comme remplacés par D-719 — patch `integration-documentaire-registre.patch` (ce dossier), **préparé, non appliqué** (vérifié par `git apply --cached --check` sur un index temporaire à `077de1ca3` : APPLY_OK).
- Code : formulations remplacées annotées « [… — remplacé] » (D-711 un palier par charge, glissement du 22/12, condition « Par phase »).

## À CLARIFIER (ne bloquent aucune opération livrée)

1. **Agenda « Palier N/M »** : numérotation globale conservée (P3/6 pour le P1 du Cycle 2). D-719 renumérote dans la fenêtre Paliers ; la frise est renumérotée (recette, point 2). L'étiquette de l'Agenda n'est pas citée : inchangée.
2. **Synthèse « N paliers définis · Pk actif »** (planification, carte de routine) : nombre total de colonnes, rang global ; non cité, inchangé.
3. **Routines rattachées avant D-719** (paliers sans charge, par exemple « Tabata Burpee paliers ») : non converties, aucune migration — leurs paliers restent lus avec les règles d'avant. La conversion n'a lieu qu'au rattachement. Faut-il les convertir ?
4. **Critère Manuel ou Par phase d'une routine rattachée** : conversion faite (P1 au début de chaque charge), mais un palier suivant en Manuel ou Par phase n'a pas de déclenchement automatique dans le schéma (seuls « N séances » et « temps passé » sont cités) ; la fenêtre Paliers d'un programme en cycles ne propose que Séances et Durée.
5. **Suppression d'un palier du schéma** : retiré au même rang dans chaque cycle, sauf le palier actif et les paliers passés (règle existante § 2.2) — interprétation.
6. **Ajout d'un palier au schéma** : ajouté dans chaque cycle, sauf un cycle entièrement franchi (D-709) — interprétation.
7. **Mode par défaut** d'un schéma créé d'office (un seul palier, « Par phase ») quand un palier suivant est ajouté : « Après N séances » (pastille « Séances » de la maquette PROG 14c) — interprétation.
8. **Répétition et Jours** (section Planification) : une valeur modifiée se reporte à droite dans le même cycle seulement, comme les autres valeurs (recette : « seul le Cycle 2 change ») ; recopiés au cycle ajouté.
9. **Suppression d'un cycle** : D-719 (« un cycle supprimé emporte ses valeurs ») appliquée ; elle remplace le glissement des valeurs de D-711 du 22/12 (valeurs gardées, dernier palier « Non atteint »). Les deux textes disent « glissent » ; c'est le texte de D-719, plus récent et explicite, qui est suivi.

# Historique : même défilement et même tri que l'Agenda — 23/12/2026

## Mission
- Identifiant : HISTORIQUE-DEFILEMENT-ET-TRI-AGENDA. Branche `claude/zealous-feynman-kv9ge9`, départ `c3079b422`.
- Demande de Hermann (verbatim) : « Utilise la même logique de défilement et de tri des séances de l'agenda dans l'historique des séances ».
- Périmètre demandé et traité : ordre, sens de défilement, changement de semaine et jour placé en tête dans l'Historique.

## Constats
`5a8c5f000` avait donné à l'Historique une logique propre : ordre inversé, prolongement vers le passé, semaine précédente placée sur son dernier jour.

## Réalisé
- Ordre chronologique des jours et des heures ; liste depuis le lundi de la semaine affichée, suite vers les semaines suivantes ; semaine précédente ou suivante par les flèches, sur son lundi. Le code propre à l'Historique est supprimé.
- Deux adaptations (interprétation) : aucune semaine lue après aujourd'hui ; sans séance au jour choisi ni après, la dernière séance qui précède est placée en tête.
- Agenda inchangé. Présentation, couleurs, absence du bouton « + » et contenu (D-714, expirées comprises) inchangés.

## Preuves
- `tsc` et ESLint : aucune erreur. Écran, bas de carte et répartition Historique/Agenda : 51 PASS. Autres suites de planification : 282 PASS, 1 ignoré.
- `ProgramScreens` et `app/` : 115 PASS, 10 FAIL (`formatsWindowRoute`), déjà présents dans le passage de référence. Suite complète non relancée.
- Attentes de l'ancien ordre remplacées dans les tests ; nouveau test du jour placé en tête.

## Contrôle code / documentation
Classe B : DSF Agenda (« Listes ») mis à jour, ancienne règle marquée remplacée ; correctif du registre D-714 aligné, toujours préparé et non appliqué.

## Hypothèses, hors périmètre
Aucune mesure de fluidité sur iPhone. Rien d'autre modifié.

## À vérifier sur iPhone
Ouverture de l'Historique sur aujourd'hui, avec et sans séance du jour ; flèches ; défilement d'une semaine passée jusqu'à aujourd'hui.

## Fichiers modifiés
`CalendarWeekScreen.tsx`, `agendaCards.ts`, `agendaFooter.ts`, tests, DSF Agenda, `registre-d714.patch`, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.

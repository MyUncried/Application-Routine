# Cartes du calendrier : « Prévue le » en ligne 2, programme › phase, « Palier 1/2 » — 23/12/2026

## Mission
- Identifiant : CARTES-PREVUE-PHASE-PALIER. Branche `claude/zealous-feynman-kv9ge9`, départ `73566d0ac`.
- Demandes de Hermann (verbatim) : « Dans l'historique aussi il faut mettre "Prévue le ..." sur la deuxième ligne » ; « Agenda et Historique Retire le mot Phase, et sépare le nom du Programme et le nom de la phase avec un un "\" par exemple (si tu as une meilleure proposition, propose la). » ; « Le palier s'écrit "Palier 1/2" ».
- Périmètre demandé et traité : cartes de l'Agenda et de l'Historique, séances seules et parcours.

## Constats
Toutes les dates quittent le bas de carte : la phase n'a plus de raison d'y être masquée, et la date abrégée n'a plus d'usage.

## Réalisé
- Historique : « 10h42 · 5 min · Prévue le 24 déc. », sans l'heure, comme « Faite le … » ; dans un parcours, chaque séance porte sa date.
- Bas de carte : « Prépa Hyrox › Intensité · Palier 1/2 ». Séparateur « › » proposé à la place de « \ », à confirmer. Un nom de phase saisi avec le mot « Phase » reste tel quel.
- Palier : rang et nombre actuel de paliers de la routine (synthèse déjà utilisée par le Journal).
- Lecteur d'écran : « Prépa Hyrox, Intensité, Palier 1/2 ».
- Mesure et date abrégée du bas de carte retirées, devenues sans usage.

## Preuves
`tsc` et ESLint : aucune erreur. Écran et carte : 46 PASS. Autres suites de planification et textes : 355 PASS, 1 ignoré. Paliers et phases simulés à l'écran. Suite complète non relancée.

## Contrôle code / documentation
Classe B : DSF Agenda mis à jour, anciennes formulations marquées remplacées ; correctif du registre D-714 aligné (`git apply --check` conforme), préparé et non appliqué.

## Hypothèses, hors périmètre
Palier des séances passées toujours non affiché (question posée à Hermann). Figma non modifié.

## À vérifier sur iPhone
Lisibilité de « › » ; longueur de la ligne 2 dans un parcours ; routine avec paliers.

## Fichiers modifiés
`agendaFooter.ts`, `RoutineAgendaCard.tsx`, `CalendarWeekScreen.tsx`, textes français et anglais, tests, DSF Agenda, `registre-d714.patch`, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.

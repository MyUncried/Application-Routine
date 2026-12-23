# Cartes du calendrier : palier en bas de carte, zones selon la place — 23/12/2026

## Mission
- Identifiant : CARTES-PALIERS-ZONES. Branche `claude/zealous-feynman-kv9ge9`, départ `29f924250`.
- Demandes de Hermann (verbatim) : « Je ne vois plus les paliers qui étaient affichés et ni les phases. » ; « Il est écrit sur la troisième ligne "+" dès la deuxième zone corporelle affichée, mais si il y a de la place pour d'autres zones corporelles, il faut l'afficher. » ; « le palier était déjà calculé et affiché sur les anciennes listes. Il faut l'afficher lorsqu'il y en a sur la quatrième ligne en bas ».
- Ajout en cours de mission : « le texte "Fais le..." devrait être sur la deuxième ligne, séparé par un point et raccourcis sans l'heure. »
- Périmètre demandé et traité : cartes de l'Agenda et de l'Historique.

## Constats
- Palier : calcul conservé depuis les anciennes listes ; `5a8c5f000` l'avait déplacé de la ligne des zones à la suite de la durée. Il ne couvre que les créneaux du jour et à venir : les cartes passées, donc presque tout l'Historique, n'en ont pas (règle antérieure).
- Copie de la base du 23/12, 19 h 54 : aucun palier enregistré (`routine_levels` vide) ; les 7 programmes ont une seule phase, masquée et sans nom. Avec ces données, aucune carte ne peut afficher un palier ou une phase. Cause de la disparition vue par Hermann : indéterminée.
- Phase masquée quand la carte porte une date ou « Hors planification » (règle du 23/12, inchangée).
- Zones : « deux au plus, puis + » était écrit dans le code, sans mesure de la place.

## Réalisé
- Palier sur la quatrième ligne, après le programme et la phase, avant une date ; seul hors programme ; une fois par parcours ; lu par le lecteur d'écran.
- « Faite le 23 déc. » après la durée, sans l'heure ni le jour de la semaine, jamais tronqué. Dans un parcours, chaque séance faite porte sa date ; « Fait le » et « Commencé le » du bas de carte sont retirés [interprétation]. La phase reste donc affichée sur ces cartes. « Prévue le … » (Historique) inchangé.
- Zones : autant que la ligne en contient, mesurées par le système, puis « + ».

## Preuves
Résultats au compte rendu : `tsc`, ESLint, suites de planification. Nouveaux tests : palier (avec phase, avec date, seul), zones mesurées. Paliers et phases testés avec des données simulées à l'écran. Suite complète non relancée.

## Contrôle code / documentation
Classe B : DSF Agenda (lignes 2 et 3, bas de carte) mis à jour, anciennes formulations marquées remplacées.

## Hypothèses, hors périmètre
Palier des séances passées non affiché : extension de la règle, à décider. Figma non modifié.

## À vérifier sur iPhone
Une routine avec paliers dans un programme à phases nommées ; une séance à trois zones ou plus, seule et en parcours.

## Fichiers modifiés
`RoutineAgendaCard.tsx`, `agendaFooter.ts`, `agendaFormat.ts`, `CalendarWeekScreen.tsx`, textes français et anglais, tests, DSF Agenda, `registre-d714.patch`, ce rapport.

## Commit final et état Git
Commit contenant ce rapport ; hash et état donnés au compte rendu.

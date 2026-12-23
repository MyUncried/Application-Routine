# Historique et Agenda : développement des cartes, du parcours et de la navigation — 23/12/2026

## Mission
- Identifiant : HISTORIQUE-AGENDA-CARTES-DEVELOPPEMENT. Demande de Hermann (verbatim) : « Tu peux développer. », après la maquette Figma `15714:28800`, `15714:29221`, `15744:28825`.
- Branche `claude/zealous-feynman-kv9ge9`, départ `c5b9a4b74` (fusion locale de `programmes/recette-20261222`, qui apporte les listes D-714).

## Périmètre
- Demandé et traité : cartes, parcours, bas de carte, bande semaine / jours, onglets, ordre de l'Historique, pour les listes Historique et Agenda.
- PRESERVE : répartition D-714, lancement et rattrapage, glisser (Dupliquer, Supprimer, Rétablir), traces « Supprimée », filtre, icônes d'état D-599, calcul du Plan, navigation du Plan et de Routines.
- CHANGE : rendu de la carte et du parcours, bande, onglets du Calendrier, Agenda à l'heure prévue pour une séance faite en avance, Historique décroissant et prolongé vers le passé, « + » absent de l'Historique.
- FORBIDDEN, non touché : données, schéma, exécution, catalogue des séances (visuel seulement exporté).

## Constats
- D-714 n'est écrite que sur `origin/docs/programmes-paliers-reconciliation-20261210` ; absente du registre de cette branche.
- Les dix couleurs `agenda*Frame` / `agenda*Bar` de D-599 ne servent plus dans le code ; conservées, à retirer si le nouveau rendu est confirmé.

## Contrôle code / documentation
- Classe B : DSF Agenda (nouvelle section et formulations remplacées annotées), DSF Bouton flottant, chapitre 12 (trois couleurs).
- **Préparé, non appliqué** : `_bmad-output/historique-agenda-cartes/registre-d714.patch`, complément de D-714 pour la branche documentaire (`git apply --cached --check` réussi sur cette branche).
- Classe C, à clarifier (liste complète dans le DSF Agenda) : calendrier de l'iPhone sur « Semaine du … », photo = modifier et textes = déployer sans chevron, couleur et nombre des points, « Commencé le … », séance faite à une autre heure ou rattrapée après la date.

## Preuves et tests
- `npx tsc --noEmit` : aucune erreur. ESLint sur les fichiers modifiés : aucune alerte. `expo lint` du dépôt : 43 erreurs, 63 avertissements, aucun dans les fichiers modifiés.
- Suites ciblées (planning, jetons, i18n, programmes, onglets, carte de séance) : 46 suites, 434 tests PASS, 1 ignoré.
- Suite complète : 689 suites exécutées, 23 en échec, 48 tests en échec sur 8 706. Les 23 fichiers ont été rejoués sur le commit de départ : 46 tests y échouaient déjà (Composition, Exercice, persistance, contrôles). Deux échecs venaient de cette livraison (couleurs non documentées au chapitre 12) : corrigés et revérifiés. Des processus de test ont été arrêtés faute de mémoire pendant les passages parallèles ; aucune suite touchée par cette livraison n'est concernée.
- La suite complète n'a pas été relancée après la dernière correction (documentation seule), les suites concernées oui.
- Aucun rendu contrôlé automatiquement : Jest ne prouve ni la mise en page ni les gestes.

## Hypothèses non démontrées
- Date abrégée du bas de carte : déclenchée par la mesure de la ligne sur l'appareil, simulée seulement en test.
- Ombre, découpe des coins pendant le glisser, rail avec texte agrandi : non observés.

## Restant à vérifier sur iPhone
Lisibilité des quatre onglets ; hauteur des cartes ; position de l'icône d'état ; rail et repères ; glisser d'une carte et d'un parcours ; calendrier ouvert par « Semaine du … » ; « Aujourd'hui » et défilement dans l'Historique ; nom de programme long.

## Hors périmètre, non corrigé
Échecs de tests et erreurs de lint antérieurs ; Plan, Routines et catalogue des séances ; application du patch du registre.

## Fichiers modifiés
- `src/features/planning/` : `RoutineAgendaCard.tsx`, `CalendarWeekScreen.tsx`, `agendaCards.ts`, `agendaFooter.ts` (nouveau), `agendaFormat.ts`, `CalendarViewTabs.tsx` et tests.
- `src/features/programs/ProgramService.ts` (`cardPrograms`) et test ; `src/features/sessions/SessionCard.tsx`, `CatalogueNavigation.tsx` ; `src/shared/ui/TabbedScreen.tsx`, `tokens.ts` ; libellés FR et EN.
- Documents cités ci-dessus et ce rapport.

## Commit final et état Git
Le commit est celui qui contient ce rapport ; hash et état Git donnés au compte rendu.

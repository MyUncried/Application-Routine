# 2026-12-10 — TABATA-HIIT-3030-RESULTAT-MESURE

## Objectif

Hermann, 10/12/2026 : « Tabata, 30/30 et HIIT : remplacer Objectif de répétition par le champ "Résultat mesuré" (nommé dans Figma "Mesure du résultat") ».

- Branche : `feat/formats-presentation-champs` (PR #473, vers `recette/agenda-axe-20261124`)
- Commit de départ : `ed7399e24`
- Décision : D-676 (classe B)

## Sources

Figma « Format Tabata / 30/30 / HIIT déplié, mouvement déployé » (`13703:24378`, `13705:24401`, `13706:24547`) : sous le tableau, « Mesure du résultat » (Aucune) puis « Charge », « De chaque côté », « Cadence ». Règle de la mesure : D-659 (exercice libre) ; compatibilité des formats : `formatDistanceCompatibility.ts` (Tabata, 30/30, HIIT : mesure du résultat admise).

## Périmètre traité

- Feuille du mouvement (format déplié et page du format) du Tabata, du 30/30 et du HIIT : la ligne « Objectif de répétitions » est remplacée, à la même place, par « Résultat mesuré » (même contrôle que l’exercice libre : menu natif Aucun / Nombre de répétitions / Distance parcourue, bouton GPS). Elle s’affiche en Durée, sauf à l’échec (même règle que l’exercice libre).
- Libellé conservé : « Résultat mesuré » (D-666 (3)) ; Figma écrit « Mesure du résultat ».
- La mesure choisie passe par les paramètres du mouvement et reste dans l’exercice produit (le domaine reprend déjà les paramètres de l’exercice).
- La clé `repetitionsGoal` reste lue et écrite telle quelle, mais n’est plus saisie.

Hors périmètre, inchangés : autres formats ; place de « Charge », « De chaque côté », « Cadence » sous « Paramètres avancés » (D-673) ; exécution et saisie du résultat après l’exécution.

## Modifications

- `src/features/activities/ExecutionParametersSheet.tsx` : `quickResultMeasure` (remplace `quickRepetitionsGoal`) ; `resultMeasureShown` admis sans contexte de distance pour ces formats ; ligne « Résultat mesuré » à la place de l’objectif ; plus de champ clavier `repetitionsGoal` ; pas de doublon dans le cadre Exécution.
- Tests : `FormatModelScreen.d603` (ligne « Résultat mesuré », « Aucun », plus d’objectif), `CompositionScreen.mouvementsFormats0612` (lignes du mouvement déplié), `formatModels.c3` (mesure conservée dans l’exercice produit, trois formats).
- Documentation : registre ch07 (section D-676 ; D-607 (3) et D-608 (8) annotés) ; `KODJO-Formats-entrainement-2026-11-02.md` (4 passages annotés) ; ch12 (clé `repetitionsGoal`).

## Comparaison historique

Évolution arbitrée, pas une régression. L’objectif de répétitions venait de D-607 (3) / D-608 (8), le 26/11. Aucun succès antérieur n’a été reclassé.

## Preuves et tests

- `tsc --noEmit` : OK.
- `jest --maxWorkers=2 src/domain src/features/sessions src/features/activities` : 5937 réussis. Les 21 échecs se répartissent ainsi :
  - 3 dans `mouvementsFormats0612` : libellé attendu, test mis à jour puis repassé vert (33/33) ;
  - 18 déjà présents sur la base : les 8 fichiers du rapport D-673, plus `CompositionScreen.recette1` (vérifié en échec sur la base dans le rapport D-675).

## Hypothèses non démontrées

- Rendu du menu natif et largeur de son cadre dans la feuille du mouvement : vérifiables seulement sur iPhone.

## À vérifier sur iPhone

- Mouvement déployé d’un Tabata, d’un 30/30 et d’un HIIT : « Résultat mesuré — Aucun » avant « Charge ».
- Choix « Nombre de répétitions », puis « Distance parcourue » avec le bouton GPS.

## État Git

Le commit de livraison contient ce rapport ; il est poussé sur `feat/formats-presentation-champs`.

## Complément — recette iPhone du 10/12/2026 (22:30)

Constat de Hermann (captures HIIT, « Distance parcourue » et « Nombre de répétitions ») : « Reprendre la largeur de champ tel qu'on l'utilise dans l'exercice libre. » Le cadre du menu prenait pour largeur de référence celle des Séries sans cadre. Il prend maintenant `EXECUTION_OPTION_WIDTH`, comme l'exercice libre déplié : « Aucun » occupe une option, « Nombre de répétitions » deux options, « Distance parcourue » deux options moins le bouton GPS. Classe A, retouche de rendu sans règle nouvelle. Tests `d603` et `mouvementsFormats0612` verts (52/52) ; la largeur se vérifie sur iPhone.

## Complément — séparateur sous « Charge » (recette du 10/12/2026)

Demande de Hermann : « Mettre la ligne de séparation sous la ligne charge ». La ligne « Paramètres avancés » n'avait de séparateur au-dessus que lorsqu'une ligne « Récupération » la précédait, ce qui n'est pas le cas dans les formats. Le séparateur est maintenant affiché aussi pour le Tabata, le 30/30 et le HIIT ; les autres formats sont inchangés. Classe A (rendu). Le test `mouvementsFormats0612` contrôle sa présence pour ces trois formats et son absence pour les autres. Tests : 1124/1124, avec `src/features/activities`.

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

## Complément — cadre de la charge en saisie et ordre de Suivant (recette du 10/12/2026, 22:33)

Constats de Hermann (capture HIIT, champ « Charge » en saisie) :

- « La taille de ce cadre lors du focus n'est pas standard » : le champ de la charge gardait la hauteur des options en cadre, alors que les options sont compactes ici (sans cadre). Il prend maintenant `cadenceInputCompact`, comme la Cadence. Classe A.
- « La séquence du focus lorsqu'on appuie sur la flèche suivante n'est pas correcte : il faut objectif > charge > pause > pause entre les côtés > cadence (si ces deux derniers champs sont déjà sélectionnés avec une valeur) » — classe B, annotée dans D-676 et D-673 (4). Trois changements :
  - Tabata, 30/30 et HIIT dépliés : `tableCellOrder` parcourt le tableau mouvement par mouvement (objectif, charge, pause) ; les autres formats restent colonne par colonne.
  - Chaîne partagée : nouvelle prop `keyboardChain` de `ExecutionParametersSheet`. La feuille annonce ses champs affichés, sans « De chaque côté » ni Cadence quand les Paramètres avancés sont fermés. L'écran du format les insère dans son ordre avec `withSheetFields` : la Charge après l'objectif du mouvement déployé, à la place de sa case de charge, puis Pause entre les côtés et Cadence après sa pause. Les barres du clavier du format et de la feuille suivent cet ordre commun.
  - Page du format (modale) : inchangée.
- Tests : `formats.recette0611` (ordre mouvement par mouvement, Renforcement inchangé, fusion `withSheetFields`), `mouvementsFormats0612`, `d603` : 61/61.
- Non exécuté : la suite complète `src/domain`, `src/features/sessions` et `src/features/activities` a été lancée, puis arrêtée par le système faute de mémoire. Elle n'a pas été relancée.
- À vérifier sur iPhone : enchaînement Suivant / Précédent entre le tableau et la feuille ; hauteur du champ de charge en saisie.

## En attente

Hermann, 10/12/2026 : « Concernant ces deux points cela concerne tous les formats, on déploiera lorsque j'aurai validé sur ces trois formats. » Le champ de charge compact et l'ordre de Suivant (objectif > charge > pause > côtés > cadence) seront étendus aux autres formats après sa validation sur Tabata, 30/30 et HIIT. Rien n'est déployé d'ici là.

## Complément — charge de la carte mouvement dans la séquence

Hermann, 10/12/2026 : « Séquence : objectif -> charge : il faut que ce soit le champ sur la carte mouvement, pas sur la ligne Charge sous la carte ». La charge parcourue après l'objectif est la case de charge de la ligne du tableau, sous l'intervalle. Elle est dans l'ordre dès qu'elle est affichée (« Avec », `loadOn`), sans dépendre de la réponse `withLoad`. La ligne Charge de la feuille ne fait plus partie de la chaîne (`withSheetFields` reçoit `loads = []`). Pause entre les côtés et Cadence suivent toujours la pause. Tests `formats.recette0611` et `mouvementsFormats0612` : 42/42.

## Complément — focus de la charge sur la carte

Hermann, 10/12/2026 : « Lorsque la carte mouvement est déployée, le focus chargé se fait actuellement sur la ligne sous la carte, au lieu de sur la carte ». Dans le Tabata, le 30/30 et le HIIT dépliés, la ligne Charge de la feuille ne porte que Avec / Sans, sans champ dans l'option Avec (`keyboardChain.focusLoad`, `loadOnHost`). « Avec » donne le focus à la case de charge de la carte (`format-line-<n>-load`), une fois la case rendue. Test `mouvementsFormats0612` : ligne sans champ, case de la carte présente, focus donné ; tests 55/55 avec `d603`. À vérifier sur iPhone : appui sur Avec, puis clavier sur la carte.

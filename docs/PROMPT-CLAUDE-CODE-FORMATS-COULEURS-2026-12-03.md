# Claude Code — couleurs des tableaux, options, champs et sélection dans les formats et l'exercice libre (03/12/2026)

Mission : appliquer D-629 (chapitre 07 de `docs/Specifications-fonctionnelles/`, branche `docs/planification-grille-creneaux`, dernier commit, à lire sans la fusionner), précisions « Fond des tableaux », « Mouvement en cours de modification » et « Options, champs et sélection dans les formats et l'exercice libre ». Lis aussi `docs/AGENTS.md` (Expo v57) et `CLAUDE.md`. Commit dédié, sans fusion.

Écrans de référence (page Prototype MVP, rangée des écrans de Composition) : « Format Death By déplié » `13664:24286` (référence complète), puis tous les écrans « Format … déplié » (AMRAP, EMOM, For time, Tabata, 30/30, Renforcement, À l'échec, Progression, Superset, HIIT) et « Exercice libre déplié, séries variables / identiques » et « Paramètres avancés dépliés ».

**Autorisation expresse de Hermann.** Cette mission change la présentation (couleurs) de composants existants, c'est son objet : ne t'arrête pas pour « refonte ». Réutilise les composants existants (`SegmentedControl`, champ « Valeur modifiable », tableaux de `FormatTables.tsx`, `FormatModelScreen.tsx`) et ajoute-leur une **variante portée par une teinte de format**, sans dupliquer le composant. Ne touche ni aux données, ni aux calculs, ni aux règles, ni à l'exécution.

## À faire

1. **Jetons de teinte par format.** Ajoute, pour chaque modèle de `FormatModelKey` (et pour l'exercice libre), quatre jetons à côté de `formatModelColors` (`FormatsWindow.tsx`), sans modifier `background` ni `band` existants : `light` (fond du déroulé), `params` (fond des paramètres), `tint` (teinte de sélection, celle de l'icône du format), `dark` (chevron). Valeurs de la maquette (l'exercice libre a en plus un fond d'en-tête de carte `#EEE7E0`, jeton `header`, propre à lui) :

| Format (clé) | light | params | tint | dark |
|---|---|---|---|---|
| AMRAP | `#F7F9FE` | `#F1F4FD` | `#D0DAF7` | `#4D5898` |
| EMOM | `#F8FBFE` | `#F3F8FD` | `#D6E7F7` | `#347AB2` |
| Death By (DEATH_BY) | `#FDF7FB` | `#FBF1F7` | `#F2CFE4` | `#B13D84` |
| For time (FOR_TIME) | `#F9FCF7` | `#F4FAF0` | `#D9EFCC` | `#66A343` |
| Tabata | `#FEF6F6` | `#FDEEEE` | `#F8C6C6` | `#B03636` |
| 30/30 (INTERVALS_30_30) | `#F7FCFA` | `#F0F9F5` | `#CDEBDF` | `#4F9679` |
| Renforcement (STRENGTH) | `#FBF8FD` | `#F8F2FC` | `#E7D4F5` | `#77479E` |
| À l'échec (UNTIL_FAILURE) | `#FDF7FB` | `#FBF1F7` | `#F2CFE4` | `#A73E7C` |
| Progression | `#FEFBF6` | `#FCF7EE` | `#F6E6C8` | `#A9843D` |
| Superset | `#F6FBFC` | `#EFF8FA` | `#C9E9ED` | `#4E8D97` |
| HIIT | `#FAFCF5` | `#F6F9ED` | `#E1ECC2` | `#89A442` |
| Exercice libre | `#FAF8F6` | `#F4EFEA` | `#E3D8CC` | `#7A5C45` |

   Les valeurs de la maquette font foi pour ces nouveaux jetons. Là où une valeur diffère de `band` / `background` existants (par exemple « À l'échec » : le code est pêche, la maquette rose), ne change pas l'existant ; signale l'écart dans le rapport.
2. **Fond des tableaux de mouvements** (bande d'en-tête et lignes) : `light` du format, à la place du blanc. Dans l'exercice libre : `light` de l'exercice libre.
3. **Mouvement en cours de modification :** le mouvement ouvert et son bloc de paramètres forment un seul bloc **blanc**, sans filet entre la ligne du mouvement et ses paramètres ; les autres lignes gardent le fond `light`.
4. **Options (segmentés) et champs de valeur sélectionnables** dans les blocs de paramètres des formats dépliés et de l'exercice libre déplié :
   - aucun liseré ;
   - option inactive et champ de valeur : fond `light` ;
   - option sélectionnée : fond `tint`, texte bleu KODJO (`#0508E5`) en semi-gras, à la place du violet plein à texte blanc ;
   - chevron d'une option sélectionnée (par exemple « À la suite ») : `dark`.
   Applique-le par une variante du composant existant, activée par la teinte du format du bloc ; hors de ces blocs (autres modales), le segmenté garde son rendu actuel.
5. **Inchangés :** cellule active d'un tableau (fond bleu clair, trait bleu de 2 pt), photos, textes des valeurs (bleu, gras), filets, accessibilité (états sélectionné / désactivé annoncés comme aujourd'hui).

Baseline gelée :
- PRESERVE : données, calculs, règles de prescription, exécution, segmenté et champ hors des blocs de format et d'exercice libre, `background` et `band` existants, gestes, accessibilité.
- CHANGE : fond des tableaux, fond du bloc ouvert, couleurs des options, champs de valeur et chevron dans les blocs de format et d'exercice libre.
- FORBIDDEN : dupliquer le composant de segmenté ou de champ, couleurs en dur hors des jetons, toucher aux calculs ou au stockage, réécrire les tests en masse.

Tests : un test par variante (option inactive en `light`, sélectionnée en `tint` avec texte bleu, chevron en `dark`, aucun liseré), un test par format sur les jetons (douze lignes du tableau ci-dessus), un test que le segmenté hors bloc de format est inchangé. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : classe de synchronisation A (le code rejoint D-629). Rapport de mission dans `.github/orchestration/reports/` avec PRESERVE / CHANGE / FORBIDDEN démontrés, écarts signalés, commit, état Git. À vérifier sur iPhone : lisibilité de l'option sélectionnée en teinte, contraste du chevron, fond blanc du bloc ouvert sur chaque format, contraste des champs sur fond `light`.

# Mouvements des formats dans la Composition, repliés et dépliés : conformité à Figma — 06/12/2026

## Identifiant et objectif

Demande de Hermann (06/12/2026) : prompt `docs/PROMPT-CLAUDE-CODE-MOUVEMENTS-REPLIES-DEPLIES-2026-12-06.md` (branche `docs/planification-grille-creneaux` @ `0f8664529`, lu sans fusion). Il couvre la carte repliée et le bloc déplié de chaque mouvement d'un format dans la Composition : lignes, champs et règles.

Méthode : l'audit format par format vient d'abord, sans aucune correction avant le tableau. Ensuite, seuls les écarts relevés sont corrigés. Là où Figma et la liste D-604 / D-607 / D-610 diffèrent, rien n'est tranché : l'écart est consigné.

Sources :
- registre ch. 07 de la même branche (D-604, D-607, D-608, D-610, D-625, D-632, D-633) ;
- prompt D-607 du 04/12/2026 ;
- Figma `G6RY5Ebhgwb4AHIOYDwwvg`, écrans « Format Progression déplié, mouvement déployé — séries variables » (13844:24930) et « — séries identiques » (13844:25132), relus ;
- relevé Figma du prompt pour les autres formats.

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `5093143f4`, arbre propre. Aucune fusion, aucun rebase, aucun push.

## Méthode d'audit

Un banc d'écran (Jest, `CompositionScreen` réel) pose chaque format à deux mouvements : le 1er avec charge (« Avec », 20 kg), le 2e sans charge. Il déplie le format, relève dans l'ordre les textes de la carte repliée, puis déploie le 1er mouvement et relève les lignes de son bloc.

Ce qui suit vient de ce relevé, fait avant toute correction. Le banc a été converti en tests permanents.

Abréviations :
- « Fig. » = relevé Figma du prompt ;
- « liste » = D-604 / D-607 / D-610 ;
- statuts : présent, absent, en trop, ordre différent.

## Tableaux d'audit (avant correction)

### Règles communes (D-610, D-633)

| Règle | Constat dans le code |
|---|---|
| Charge sous la valeur, en petit, entre parenthèses, seulement si Charge « Avec » | **Conforme** pour les 11 formats. Le mouvement sans charge n'a aucune ligne, et jamais de « (— kg) ». Avec charge mais une cellule vide (EMOM au-delà des valeurs saisies), le champ à remplir montre « (—) » : c'est une case de saisie, pas une charge affichée. |
| Bloc déplié : Charge avant « De chaque côté » | **Conforme** pour les 11 formats. |
| « De chaque côté » par le menu natif iOS | Présent (`side-with-menu`, menu natif, inchangé). |

### AMRAP (Fig. « Format AMRAP déplié », modale « Paramétrage d'un exercice du format AMRAP », « Buy-in déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Condition d'arrêt (À l'échec / À l'objectif) ; durée ; « Repos après chaque tour de boucle » | Durée de chaque bloc ; Nombre d'AMRAP ; Repos après chaque tour de boucle | Condition d'arrêt globale **absente** (elle est par mouvement : colonne « À l'échec » et ligne du bloc) ; « Nombre d'AMRAP » **en trop** |
| Carte repliée | « + Buy-in », « + Mouvements » : Objectif, ± / tour ; charge sous la valeur | « + Buy-in », « + En boucle » : Objectif, ± / tour, À l'échec ; « (20 kg) » sous l'objectif | Intitulé « + En boucle » au lieu de « + Mouvements » ; colonne « À l'échec » **en trop** |
| Bloc déplié | Modale | Bloc en place : Mode, Condition d'arrêt, Rôle, Nombre de répétitions, Incrément par tour, Charge, De chaque côté | Conteneur différent (bloc en place, D-642). Champs conformes à D-604. |

### For time (Fig. « Format For time déplié », « mouvement du buy-in déployé », « mouvement en boucle déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Nombre de tours ; Exécution ; « Temps limite (optionnel) » ; pas de condition d'arrêt | Nombre de tours ; Temps limite ; Exécution | Ordre différent (Temps limite avant Exécution) ; libellé sans « (optionnel) » ; aucune condition d'arrêt (conforme) |
| Carte repliée | « + Buy-in », « + Mouvements », « + Buy-out » : Tour n ; charge sous la valeur | « + Buy-in », « + En boucle », « + Buy-out » : Tour 1..3 ; « (20 kg) » sous chaque tour | Intitulé « + En boucle » |
| Bloc déplié | Mode, Charge, De chaque côté | Mode, Rôle, Séries (Identiques / Variables) et son tableau, Charge, De chaque côté | Rôle et Séries **en trop** par rapport à Fig., mais prévus par D-604 (For time : Séries ; Rôle en circuit) |

### EMOM (Fig. « Format EMOM déplié dans un circuit », « … mouvement déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Nombre de tours ; Exécution ; Intervalle (Global / Variable) ; « Repos entre les tours » | Nombre de tours ; Intervalle ; Durée totale ; Exécution | Ordre différent ; choix Global / Variable **absent** ; « Repos entre les tours » **absent** ; Durée totale en plus (D-610 place la Durée totale dans le cadre) |
| Carte repliée | « + Mouvements », colonnes Tour 1..n : intervalle, valeur, charge | « + Mouvements », colonnes T1..T6 : valeur ; « (20 kg) » sous la valeur | En-têtes « T1 » au lieu de « Tour 1 » ; intervalle par cellule **absent** de la carte |
| Bloc déplié | Mode, Charge, De chaque côté, Intervalle | Mode, Condition d'arrêt, tableau par série (Répétitions, Intervalle, Charge), Charge, De chaque côté | Condition d'arrêt en trop par rapport à Fig. (prévue par D-604) ; ligne Intervalle remplacée par le tableau par série (D-607 point 6) |

### Death by (Fig. « Format Death By déplié »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Exécution ; Intervalle (Global / Variable) ; « Récupération entre les mouvements » | Intervalle ; Récupération entre les mouvements ; Condition d'arrêt (« à l'échec ») ; Exécution | Ordre différent ; Global / Variable **absent** ; Condition d'arrêt globale **en trop** |
| Carte repliée | « + Mouvements » : Départ, ± / tour ; charge sous la valeur | Idem ; « (20 kg) » sous Départ | Conforme |
| Bloc déplié | Mode, Charge, De chaque côté, Répétitions de départ, Incrément par intervalle, Intervalle | Mode, Condition d'arrêt, Nombre de répétitions, Incrément par intervalle, Intervalle, Charge, De chaque côté | Ordre différent (Fig. : Charge et De chaque côté avant les champs propres ; D-604 les énumère après) ; libellé « Nombre de répétitions » (D-604) au lieu de « Répétitions de départ » ; Condition d'arrêt en trop par rapport à Fig. (prévue par D-604) |

### Tabata, 30/30, HIIT (Fig. « Format … déplié, mouvement déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Nombre de séries ; Exécution ; « Récupération entre les mouvements » | Nombre de séries ; Exécution ; Récupération entre les mouvements (Tabata « À la suite ») ; Durée totale | Durée totale en plus (D-610 point 1 : dernière ligne du cadre) ; Récupération absente en 30/30 et HIIT « À la suite » |
| Carte repliée | « + Mouvements » : Intervalle, Pause ; charge sous la valeur | Idem ; « (20 kg) » sous l'intervalle | Conforme |
| Bloc déplié | Mode, Objectif de répétitions, Charge, De chaque côté, Cadence | Objectif de répétitions, Charge, De chaque côté, Cadence | Mode **absent** (D-604 / D-607 : format à départ rapide, Mode non listé) |

### Renforcement, À l'échec (Fig. « … déplié, mouvement déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Exécution | Exécution ; Durée totale (Renforcement) | Durée totale en plus pour le Renforcement (D-610 point 2) |
| Carte repliée | « + Mouvements » : Séries, Objectif, Pause ; charge sous la valeur | Idem ; « (20 kg) » sous l'objectif ; À l'échec : objectif « À l'échec » | Conforme |
| Bloc déplié (Renforcement) | Mode, Charge, De chaque côté, Cadence | Mode, Nombre de répétitions, Nombre de séries, Pause après chaque série, Charge, De chaque côté, Cadence | Nombre de répétitions, Nombre de séries et Pause en trop par rapport à Fig. (prévus par D-610 point 3) |
| Bloc déplié (À l'échec) | Mode, Charge, De chaque côté, Cadence | Mode, Nombre de séries, Pause après chaque série, Charge, De chaque côté | Cadence **absente** (D-607 point 2 ne la rétablit pas pour À l'échec) ; Nombre de séries et Pause en trop par rapport à Fig. (recette du 30/11, constat G) |

### Superset (Fig. « Format Superset déplié, mouvement déployé »)

| Élément | Attendu (Fig.) | Code | Statut |
|---|---|---|---|
| Paramètres globaux | Nombre de tours ; « Récupération après le tour » | « Circuit » (« 3 tours ») ; Récupération après le tour ; Durée totale | Libellé « Circuit » au lieu de « Nombre de tours » ; Durée totale en plus |
| Carte repliée | « + Mouvements », Tour 1..n ; charge sous la valeur | Idem ; « (20 kg) » sous chaque tour | Conforme |
| Bloc déplié | Mode, Charge, De chaque côté, Cadence | Mode, Séries (Identiques / Variables), Nombre de répétitions, Pause après chaque série, Charge, De chaque côté, Cadence | Séries, Nombre de répétitions et Pause en trop par rapport à Fig. (prévus par D-607 point 5 : tableau standard par tour) |

### Progression (Fig. 13844:24930 « séries variables », 13844:25132 « séries identiques » ; D-632)

| Élément | Attendu | Code avant correction | Statut |
|---|---|---|---|
| Paramètres globaux | Nombre de séries ; Exécution ; pas de pause | Nombre de séries ; Exécution ; Durée totale | Aucune pause globale (conforme) ; Durée totale en plus de Fig. (D-610 point 4 : « Progression : Durée totale après Exécution ») |
| Carte repliée | S1..Sn : répétitions, charge sous la valeur si « Avec », aucune pause | S1..S3, « (20 kg) » sous chaque valeur du mouvement avec charge, rien pour le mouvement sans charge, aucune pause | Conforme |
| Bloc déplié : ordre | Mode, Séries (Identiques \| Variables) et son tableau, Charge, De chaque côté, Cadence | Mode, tableau, Charge, De chaque côté, Cadence | Ligne Séries et choix Identiques / Variables **absents** |
| Tableau Variables | Série \| Répétitions \| Charge \| Pause ; ni ajout, ni croix, ni déplacement | Répétitions \| Pause \| Charge ; croix et poignées de déplacement présentes | **Ordre différent** (Pause avant Charge) ; croix et déplacement **en trop** |
| Tableau Identiques | Une ligne « Chaque série » (Répétitions, Charge, Pause) ; « — » si charge « Sans » | Inexistant (pas de régime Identiques) | **Absent** |
| Pause par série | Réglée dans le tableau, valeur propre à chaque série | À l'enregistrement, chaque série recevait la pause de l'Exercice (1re série) : une pause différente saisie pour la série 2 ou 3 était perdue | **Règle non respectée** (D-632 : « la pause se règle dans ce tableau ») |
| Nombre de séries | Commun, réglé par « Nombre de séries » seulement | Modifiable aussi depuis le bloc du mouvement (nombre porté par l'option sélectionnée) | **En trop** |

Anomalie de calcul d'affichage, Progression : le banc affiche « Durée totale ≥ 0″ », avec des pauses à 0 et des répétitions sans durée. La comparaison avec la durée de l'en-tête de la carte n'a pas été faite au banc. **À vérifier sur iPhone** (en-tête et Durée totale, même valeur minimale attendue). Aucun calcul n'a été modifié.

## Écarts entre Figma et la liste — consignés, non tranchés (Hermann)

1. **AMRAP**
   - Condition d'arrêt : globale selon Figma, alors que le code la porte par mouvement (colonne « À l'échec » et ligne du bloc). D-607 point 7 ne précise pas où elle se place. La déplacer changerait le stockage (`max` par mouvement) : `SCOPE_EXPANSION_REQUIRED` si Hermann la veut globale.
   - « Nombre d'AMRAP » : déjà annoncé comme appelé à disparaître (blocs portés par le circuit, décision du 05/12).
   - Bloc déplié : modale selon Figma, bloc en place selon D-642.
2. **AMRAP, For time** : « + En boucle » (D-629 : « Mouvements — « En boucle » pour AMRAP et For time ») au lieu de « + Mouvements » (Fig.).
3. **For time** : Rôle et Séries dans le bloc (D-604), absents de Fig. ; ordre Temps limite / Exécution ; libellé « (optionnel) ».
4. **EMOM** :
   - Condition d'arrêt (D-604) ;
   - tableau par série (D-607 point 6) au lieu de la ligne Intervalle (Fig.) ;
   - choix Global / Variable et « Repos entre les tours » absents ;
   - « T1 » au lieu de « Tour 1 » ;
   - intervalle par cellule absent de la carte.
5. **Death by** :
   - ordre du bloc : Fig. met Charge et De chaque côté avant les champs propres, D-604 les énumère après ;
   - libellé « Répétitions de départ » (Fig.) au lieu de « Nombre de répétitions » (D-604) ;
   - Condition d'arrêt : globale en trop, présente aussi dans le bloc ;
   - Global / Variable absent.
6. **Tabata, 30/30, HIIT** : Mode présent dans Fig., absent de la liste D-604 / D-607 (départ rapide).
7. **Renforcement** : Nombre de répétitions, Nombre de séries et Pause dans le bloc (D-610 point 3), absents de Fig.
8. **À l'échec** : Cadence dans Fig., non rétablie par D-607 point 2 ; Nombre de séries et Pause dans le bloc (constat G du 30/11).
9. **Superset** :
   - Séries, Nombre de répétitions et Pause dans le bloc (D-607 point 5) ;
   - libellé global « Circuit » au lieu de « Nombre de tours ».
10. **Durée totale** : présente dans les paramètres globaux de Tabata, 30/30, HIIT, EMOM, Renforcement, Superset et Progression (D-610), absente du relevé Figma.
11. **Progression** :
    - Mode « Distance » dessiné dans Fig., inexistant dans le code (Durée / Répétitions) ;
    - lignes du tableau numérotées « 1, 2, 3 » (numéro de ligne partagé avec l'exercice libre) au lieu de « Série 1… » (Fig.). Non changé : le composant partagé est hors du périmètre Progression.

## Corrections (uniquement les écarts relevés, Progression, D-632)

1. **Ligne Séries (Identiques | Variables)** dans le bloc déplié de la Progression :
   - placée entre Mode et Charge ;
   - option sélectionnée à droite, sans nombre dans l'option ni chevron de repli.
   - Code : `ExecutionParametersSheet.tsx`, `quickProgression`, contrôle `seriesTypeControl` existant.
2. **Variables** : tableau existant (`VariableTable`) avec l'option `fixedRows` :
   - colonnes Répétitions, Charge, Pause ;
   - aucune croix ;
   - lignes non déplaçables (`DraggableRow movable={false}`, primitive existante) ;
   - aucun ajout.
3. **Identiques** : tableau d'une ligne existant de l'exercice libre déplié (`inlineUniformTable`).
   - La 1re colonne affiche « Chaque série » au lieu du nombre de séries.
   - Répétitions et Pause se saisissent au clavier ; la Charge affiche « — » si « Sans ».
   - Libellé `eachSeries` (fr / en).
4. **Nombre de séries commun** : `FormatModelScreen.tsx` passe `inheritedSeriesCount` pour la Progression. C'est le mécanisme existant du nombre de séries imposé : ni réglage du nombre ni retrait de série dans le bloc.
5. **Pause par série et régime explicite** (domaine) :
   - `SeriesCell.pauseSeconds` (optionnel) ;
   - la construction de la Progression écrit la pause de chaque série, à défaut celle de l'Exercice comme avant ;
   - les séries identiques sont écrites `UNIFORM` quand le régime Identiques est choisi, même règle que le For time (FT-5) ;
   - la relecture (`formatReedit.ts`) reprend la pause de chaque série et le régime.
   - Aucun changement de schéma ni de calcul : `ExecutionParameters` porte déjà une pause par série et le type Identiques / Variables.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Calculs (`calculations.ts`, `planExpansion.ts` non modifiés), schéma de stockage, modale de sélection des mouvements, exécution, autres formats (lignes inchangées, vérifiées par les tests), exercice libre (options `fixedRows` / `progressionUniformTable` à faux par défaut), primitives natives (menu De chaque côté, SegmentedControl) | Bloc déplié et construction de la Progression (D-632) | Fusion, rebase, reset, push, stash ; remplacement de primitive ; réécriture de tests ; écarts Figma / liste tranchés |

Démonstration PRESERVE :
- les 11 formats gardent leurs lignes de bloc déplié, relevées avant correction et figées dans le test ;
- suites des feuilles de paramètres et des formats : voir « Tests ».

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur.
- `CompositionScreen.mouvementsFormats0612.test.tsx` (nouveau, 25 tests) :
  - par format, les lignes du bloc déplié dans l'ordre, avec Charge avant De chaque côté ;
  - par format, la charge sous la valeur seulement pour le mouvement « Avec », aucune pour le mouvement « Sans », jamais « (— kg) » ;
  - Progression : carte repliée (S1..S3, charge dessous, aucune pause), aucune pause globale ;
  - Progression, Variables : option à droite, colonnes Répétitions / Charge / Pause, ni croix ni action de déplacement, pas d'ajout ;
  - Progression, Identiques : ligne « Chaque série », régime enregistré `UNIFORM`, option à droite.
  - Les tests Progression du bloc déplié échouent sur le code de départ : ligne Séries absente, Pause avant Charge, croix présentes (relevé du banc ci-dessus).
- `formatModels.progressionD632.test.ts` (nouveau, 3 tests) : pause propre à chaque série écrite et relue ; Identiques écrit et relu ; sans pause saisie, comportement antérieur.
- Attendus remplacés, annotés et datés (texte d'origine conservé) : `FormatModelScreen.tableauUnique.test.tsx` et `FormatModelScreen.d603.test.tsx` (la Progression n'avait pas de ligne Séries).
- Suites ciblées :
  - `npx jest src/features/activities src/domain/sessions src/features/sessions/__tests__/FormatModelScreen* …` : 140 suites, toutes vertes après l'annotation de `d603`.
  - `npx jest src/features/sessions app` : 158 suites, dont 150 vertes et 8 en échec, 25 tests en échec. Ce sont des suites préexistantes de la liste connue (ExerciseScreen, CatalogueLifecycle E7, ExerciseRecovery, CompositionScreen R-7, compositionRail, compositionDeletion, CompositionScreen T01-S10, formatsWindowRoute). La 9e suite connue, `pre4Story11`, est dans `src/shared/ui` : avec son échec, cela fait les 26 préexistants. Aucun échec nouveau.
- Jest complet (569 suites) : interrompu, trop lent avec Metro actif. Il sera lancé après la mission suivante (lot 51) et couvrira les deux livraisons.

## Vérifications restant à faire sur iPhone

1. Progression dépliée, mouvement déployé :
   - Séries Identiques / Variables, option choisie à droite ;
   - en Variables, tableau Répétitions / Charge / Pause sans croix ni glisser ;
   - en Identiques, ligne « Chaque série » ;
   - une pause différente par série est conservée après fermeture et réouverture.
2. Progression : en-tête de la carte et Durée totale (anomalie signalée).
3. Cartes repliées de chaque format : charge sous la valeur seulement pour un mouvement « Avec ».

## Synchronisation code / documentation

- Classe A : conformité à D-607, D-608, D-610 et D-633 (constatée, aucun changement).
- Classe B : Progression (D-632), déjà écrite dans le registre ch. 07 de la branche docs. Aucune formulation nouvelle à reporter.
- Écarts Figma / liste : consignés ci-dessus pour arbitrage. Aucun document modifié.

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash : donné dans le compte rendu de livraison.

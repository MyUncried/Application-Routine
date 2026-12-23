# 2026-12-03 — FORMATS-COULEURS-D629 (D-629 → D-646 sur la recette)

## Identifiant et objectif

- Mission : appliquer D-629 (couleurs des tableaux, options, champs et sélection dans les formats et l'exercice libre).
- Mission de Hermann (03/12/2026, textuelle) :

> « Mission : appliquer D-629 (couleurs des tableaux, options, champs et sélection dans les formats et l'exercice libre). Sur la branche docs/planification-grille-creneaux, dernier commit e4e66b04, lis docs/PROMPT-CLAUDE-CODE-FORMATS-COULEURS-2026-12-03.md en entier, puis docs/AGENTS.md et CLAUDE.md. Référence : D-629 dans docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md, écran Figma « Format Death By déplié » 13664:24286.
> Hermann autorise expressément ce changement de présentation : ne t'arrête pas pour « refonte ». Réutilise SegmentedControl, le champ de valeur modifiable, FormatTables.tsx et FormatModelScreen.tsx en leur ajoutant une variante portée par la teinte du format ; ne duplique aucun composant ; ne touche ni aux données, ni aux calculs, ni aux règles, ni à l'exécution. Ajoute les quatre jetons par format (light, params, tint, dark) du tableau du prompt à côté de formatModelColors, sans modifier background ni band. Applique-les : fond des tableaux, bloc blanc du mouvement ouvert, options et valeurs sans liseré, option sélectionnée en teinte avec texte bleu KODJO, chevron en dark. Hors des blocs de format et d'exercice libre, le segmenté reste inchangé.
> Signale dans le rapport tout écart entre les valeurs de la maquette et les couleurs existantes (par exemple À l'échec). Livraison : un commit, rapport de mission dans .github/orchestration/reports/ avec PRESERVE / CHANGE / FORBIDDEN, tests, état Git. Une suite verte ne remplace pas la validation sur iPhone. »

## Branche et commit de départ

- Dépôt de travail : `C:\Dev\KODJO-SERVE`, branche `recette/agenda-axe-20261124` (servie par Metro), départ `ad56334eb`.
- Sources lues sans fusion : `origin/docs/planification-grille-creneaux` = `e4e66b047` — `docs/PROMPT-CLAUDE-CODE-FORMATS-COULEURS-2026-12-03.md` (en entier) et la section D-629 du registre ch07.
- Figma `G6RY5Ebhgwb4AHIOYDwwvg`, écran « Format Death By déplié » `13664:24286` (contexte de conception et capture).

## Périmètre demandé / traité

Demandé : points 1 à 5 du prompt. Traité :

1. Jetons `light`, `params`, `tint`, `dark` pour les onze `FormatModelKey` et l'exercice libre (`FREE_EXERCISE`) : `formatModelTint()` dans `FormatsWindow.tsx`, à côté de `formatModelColors` (inchangé). `formatModelLightColor` renvoie désormais le jeton `light` (la teinte calculée « moitié blanc » est retirée).
2. Fond des tableaux de mouvements : `light` du format (via `InlineTableContext`, déjà branché sur `formatModelLightColor`) ; tableaux des séries de l'exercice libre déplié (`formatLook`) : `light` de l'exercice libre.
3. Mouvement ouvert : la ligne du mouvement ouvert (fond de la ligne sur toute la largeur du bloc, nom compris) et ses réglages déployés sont blancs ; les autres lignes gardent `light` (`ForTimeBlocks.tsx`, `OpenedRowFill` / `OpenedAfter`, blocs à séries et à dimensions).
4. Options et champs (variante portée par la teinte, contexte `InlineFormatTintContext` fourni par l'hôte, comme `InlineSegmentedSizeContext`) :
   - `SegmentedControl` `inline` : option inactive `light`, option sélectionnée `tint`, texte `colors.primary` (#0508E5) semi-gras, chevron de l'option sélectionnée `dark` ; aucun liseré (inchangé : la variante `inline` n'en a pas). Contenus d'option sélectionnée repris par la feuille (« n phases », séries, charge commune, bip, notation de l'Enchainement) : hooks `useInlineSelectedLabelStyle` / `useInlineSelectedChevronColor`.
   - Champs de valeur : pastilles de la feuille en place (`frameless`) et champs des paramètres globaux du format (`TableCell` hors tableau) sur `light`.
   - « Exécution » (pastille `ExecutionMenu` du format déplié) : `tint`, texte bleu KODJO, chevron `dark`.
   - Fournisseurs : racine du format déplié en place (`FormatModelScreen`, branche `inline`) ; carte d'exercice dépliée de la Composition (`CompositionScreen`, teinte `FREE_EXERCISE`).
5. Fonds : zone dépliée de la carte de format et paramètres globaux sur `params` ; carte d'exercice dépliée sur `params` de l'exercice libre (`#EEF0F5`, au lieu de `#F3F4F8` en dur) ; déroulé sur `light`.

Hors périmètre / non traité :

- La ligne unique « + Buy-in / + Mouvements / + Buy-out » de D-629 était déjà livrée (commit antérieur) ; non retouchée.
- L'en-tête de la carte de format reste sur `background` (décision explicite de Hermann du 03/12/2026 : « la couleur du fond doit rester celle de la couleur du format ») ; la maquette le montre blanc — écart signalé ci-dessous, non tranché ici.
- Les options « Global · 1'00'' / Variable » de l'Intervalle dessinées sur la maquette Death By n'existent pas dans le code : non créées (rien de non demandé).

## Écarts maquette / couleurs existantes (signalés, existant non modifié)

| Format | `tint` (maquette) | `band` existant | `light` (maquette) | ancien clair calculé |
|---|---|---|---|---|
| AMRAP | #D0DAF7 | #D0DAF7 | #F7F9FE | #F3F5FD |
| EMOM | #D6E7F7 | **#D3E7F7** | #F8FBFE | #F4F9FD |
| Death By | #F2CFE4 | #F2CFE4 | #FDF7FB | #FDF5F9 |
| For time | #D9EFCC | #D9EFCC | #F9FCF7 | #F7FBF4 |
| Tabata | #F8C6C6 | **#FAD8D8** | #FEF6F6 | #FEF6F6 |
| 30/30 | #CDEBDF | #CDEBDF | #F7FCFA | #F3FAF7 |
| Renforcement | #E7D4F5 | #E7D4F5 | #FBF8FD | #F9F4FD |
| À l'échec | #F2CFE4 (rose) | **#F9DCC8 (pêche)** ; `background` #FDEFE6 (pêche) | #FDF7FB (rose) | #FEF7F3 (pêche) |
| Progression | #F6E6C8 | #F6E6C8 | #FEFBF6 | #FDF9F2 |
| Superset | #C9E9ED | #C9E9ED | #F6FBFC | #F1FAFB |
| HIIT | #E1ECC2 | **#EAF3C8** | #FAFCF5 | #FAFCF1 |

- **À l'échec** : maquette rose (mêmes `light` / `params` / `tint` que Death By, `dark` #A73E7C), code pêche (`background` #FDEFE6, `band` #F9DCC8, vignette pêche). Sur iPhone, l'en-tête de carte et la vignette restent pêche, la zone dépliée, les tableaux et la sélection deviennent roses. À arbitrer par Hermann (aligner `background`/`band` sur la maquette, ou les jetons sur le pêche).
- EMOM, Tabata, HIIT : `tint` de la maquette ≠ `band` existant (icône du format) ; écart faible pour EMOM, net pour Tabata et HIIT.
- Tous les `light` diffèrent légèrement de l'ancienne teinte calculée (sauf Tabata) : la maquette fait foi.
- Maquette Death By : en-tête de la carte blanc (code : `background`, décision du 03/12) ; filet présent entre la ligne du mouvement ouvert et sa première ligne de paramètres, alors que le texte de D-629 dit « sans filet » (point tranché ensuite par Hermann : voir « Suite »).
- D-629 : « Les champs de valeur du bloc qui étaient blancs passent à `#F8F9FC` » ; prompt (point 4) et maquette : champs sur `light` du format (#FDF7FB pour Death By). Appliqué : `light` du format (le prompt et la maquette concordent).

## PRESERVE / CHANGE / FORBIDDEN

Établi avant le code, démontré après :

| Élément | Statut | Démonstration |
|---|---|---|
| Données, stockage, calculs, règles de prescription, exécution | PRESERVE | Diff limité à des styles et à un contexte React ; aucun fichier `src/domain`, aucun service, aucune fonction de calcul touchés (`git diff --stat`). |
| Segmenté et champs hors blocs de format / d'exercice libre | PRESERVE | Variante active seulement sous `InlineFormatTintContext` ; sans fournisseur, rendu identique (test « hors bloc de format » ; `SegmentedControl.test` 31/31, `ExecutionParametersSheet.test` 278/278). Variantes `standard` / `parameters` ignorent la teinte (test). Feuille hors Composition et page du format hors place : aucun fournisseur. |
| `background` et `band` existants | PRESERVE | Valeurs inchangées (test `FormatsWindow.tints`, `formatModelColors`). |
| Gestes, accessibilité (états sélectionné / désactivé) | PRESERVE | Aucune prop d'accessibilité ni de geste modifiée ; suites existantes vertes. |
| Cellule active (fond bleu clair, trait bleu 2 pt), photos, textes des valeurs, filets | PRESERVE | Styles `active`, `FieldFocusFrame`, photos, séparateurs non touchés ; la teinte est posée avant les états actif / à vérifier / à compléter, qui priment. |
| Fond des tableaux, bloc ouvert, options, champs, chevron, pastille Exécution | CHANGE | Voir « Périmètre traité ». |
| Dupliquer le segmenté ou le champ | FORBIDDEN — respecté | Aucun nouveau composant de contrôle ; une variante par contexte dans les composants existants. |
| Couleurs en dur hors jetons | FORBIDDEN — respecté | Nouvelles couleurs uniquement dans `FORMAT_TINTS` ; ailleurs `formatModelTint(...)`, `colors.primary`, `colors.background`. `#F3F4F8` en dur remplacé par le jeton. |
| Toucher aux calculs ou au stockage ; réécrire les tests en masse | FORBIDDEN — respecté | Aucun test existant modifié ; deux suites ajoutées. |

## Tests

- `npx tsc --noEmit` : OK.
- Jest, une suite à la fois, `--maxWorkers=1` :
  - `src/shared/ui/__tests__/SegmentedControl.formatTint.test.tsx` (nouveau) : 6/6 — option inactive `light`, sélectionnée `tint` + texte bleu semi-gras, chevron `dark`, aucun liseré, segmenté hors bloc inchangé, variante standard inchangée.
  - `src/features/sessions/__tests__/FormatsWindow.tints.test.ts` (nouveau) : 13/13 — douze lignes de jetons, `background`/`band` inchangés.
  - `SegmentedControl.test` 31/31 ; `ExecutionParametersSheet.test` 278/278 ; `CompositionScreen.arbitrages0312` 18/18 ; `FormatModelScreen.tableauUnique` 48/48 ; `FormatsWindow.c2` 5/5 ; `FormatModelScreen.executionMenu0312` 1/1 ; `FormatModelScreen.d607-d608` 4/4 ; `CompositionScreen.forTimeRepetitions` 3/3 ; `FormatModelScreen.c3` 27 réussis (32 ignorés, préexistants).
- Non relancé : Jest complet (mémoire limitée, Metro actif). Échec connu non corrigé : CompositionScreen T01-S10.

## Hypothèses non démontrées

- Le rendu sur iPhone (contrastes, lisibilité) n'est pas prouvé par Jest. Aucune vérification visuelle automatique (règle du projet).

## Synchronisation code / documentation

Classe A (le code rejoint D-629). Report textuel de D-629 au registre de la recette sous **D-646**, avec mention de renumérotation et texte d'origine conservé, renvoi D-628 → D-645, et état d'implémentation.

## À vérifier sur l'iPhone

- Lisibilité de l'option sélectionnée (texte bleu sur la teinte) pour chaque format, notamment Tabata, HIIT, Progression.
- Contraste du chevron `dark` (« À la suite », « n phases », Enchainement).
- Fond blanc du mouvement ouvert sur chaque format (ligne et réglages d'un seul tenant), les autres lignes en `light`.
- Contraste des champs de valeur sur `light` dans le bloc blanc et dans les paramètres globaux (`params`).
- À l'échec : cohabitation en-tête pêche / zone dépliée rose.
- Exercice libre déplié : fond `#EEF0F5`, tableaux des séries `#F8F9FC`, sélection `#DDE4F8`.

## Fichiers modifiés

- `src/features/sessions/FormatsWindow.tsx`, `src/shared/ui/SegmentedControl.tsx`, `src/features/activities/ExecutionParametersSheet.tsx`, `src/features/sessions/FormatModelScreen.tsx`, `src/features/sessions/FormatTables.tsx`, `src/features/sessions/ForTimeBlocks.tsx`, `src/features/sessions/FormatCard.tsx`, `src/features/sessions/CompositionScreen.tsx`
- Tests ajoutés : `src/shared/ui/__tests__/SegmentedControl.formatTint.test.tsx`, `src/features/sessions/__tests__/FormatsWindow.tints.test.ts`
- Documentation : `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md` (D-646), ce rapport.

## Commit final et état Git

- Commit : celui qui contient ce rapport (`feat(composition): …`), hash communiqué dans la synthèse de mission.
- État Git attendu après commit : branche `recette/agenda-axe-20261124`, rien à committer hormis les fichiers non suivis préexistants ; aucun push, merge, rebase ni stash.

## Suite

D-629 point 3 précisé par Hermann le 03/12 (« Ajoute un trait de séparation entre la ligne du mouvement et la première ligne de ses paramètres ») : le bloc ouvert reste blanc et d'un seul tenant ; le filet existant du tableau est posé en haut des réglages déployés (`OpenedAfter`, `ForTimeBlocks.tsx`), pour tous les formats. Registre annoté (D-646). Traité dans un commit `style(composition):` séparé, après le commit de livraison `57235cd63`.

Recette iPhone du 03/12 (Hermann), commit `4ebd1ecb3` : déroulé de l'exercice intégré à la carte (repliée et dépliée), fond `light` de l'exercice libre, blocs à la nuance du premier mouvement du déroulé des formats ; en-tête de la carte d'exercice teinté — choix par analogie, faute d'équivalent de `background` pour l'exercice libre : jeton `params` (le plus proche du `background` d'un format, entre `params` et `tint`), remplacé ensuite (ligne suivante). Segmenté « Variables | Identiques » en place à la largeur totale du Mode et de la Condition d'arrêt (quand l'option choisie porte « n séries … » et son chevron, le total peut dépasser pour garder le libellé de l'autre option). Rail hors des cartes d'exercice (D-435 annoté au registre).

Teinte de l'exercice libre changée par Hermann le 03/12 (« Exercice libre, éventuellement dans les teintes marron ? », puis « oui » au brun-taupe) : light `#FAF8F6`, params `#F4EFEA`, tint `#E3D8CC`, dark `#7A5C45`, en-tête de carte `#EEE7E0` (`FREE_EXERCISE_HEADER`, remplace le choix `params`) ; texte des options sélectionnées inchangé (bleu KODJO). Registre D-646 annoté.

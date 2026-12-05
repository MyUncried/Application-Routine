# Claude Code — mouvements repliés et dépliés des formats : conformité à Figma (lignes, champs, règles) — 06/12/2026

Mission : mettre les **mouvements d'un format dans la Composition, repliés (carte) et dépliés (bloc de paramètres)**, en conformité avec les écrans Figma (D-625 : les écrans Figma sont la cible), pour les **lignes affichées, les champs et leurs règles de comportement**. Lis `docs/AGENTS.md` et `CLAUDE.md`. Fichier Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP », rangée des écrans de Composition.

Constat : des écarts existent entre le code et Figma sur les lignes et champs affichés, et sur leurs règles. La liste simplifiée des paramètres par format (D-604, D-607, D-608 ; voir `docs/PROMPT-CLAUDE-CODE-FORMATS-PARAMETRES-D607-2026-12-04.md`) reste la référence de **ce que chaque bloc doit contenir** ; Figma en donne la mise en page et les états.

## Écrans de référence (Figma, page « Prototype MVP »)
- **Progression** : « Format Progression déplié, mouvement déployé — séries variables » (nœud 13844:24930) et « … — séries identiques » (nœud 13844:25132). L'ancien écran « Format Progression déplié, mouvement déployé » (13705:25071), qui montre une ligne « Pause » globale, est **remplacé** : ne pas le suivre.
- **Exercice libre** : « Exercice libre déplié, séries variables » (13531:24738) et « … séries identiques » (13543:24368).
- **Autres formats** : les écrans « format déplié » et « mouvement déployé » de la même rangée (AMRAP, For time, EMOM, Death by, Tabata, 30/30, HIIT, Renforcement, Superset, À l'échec). Les valeurs d'exemple dessinées (20 kg, 1’00’’…) illustrent un état, elles ne sont pas des règles.

## Règles à respecter (décisions de Hermann)
Progression (D-632, D-607 point 2) :
- **Carte repliée du mouvement** : répétitions par série (S1, S2, S3) ; si la charge est « Avec », la **charge s'affiche sous la valeur de répétitions** de chaque série, en petit et entre parenthèses (« (20 kg) », comme les autres formats, D-610) ; **la pause n'est jamais affichée** sur la carte.
- **Bloc déplié du mouvement**, dans cet ordre : Mode ; Séries (Identiques | Variables, option sélectionnée à droite) et son tableau ; Charge (Avec | Sans) ; De chaque côté ; Cadence.
- **Aucune pause globale** au niveau du format. La pause se règle dans le tableau du mouvement déplié.
- **Identiques** : une seule ligne « Chaque série » (répétitions, charge, pause communes). **Variables** : une ligne par série (S1, S2, S3) avec Répétitions, Charge, Pause ; régime explicite, jamais déduit de l'égalité des valeurs ; la collection des valeurs est l'unique source de vérité (chapitre 04, séries identiques et variables).
- **Nombre de séries commun** à tous les mouvements du format, réglé par la seule ligne « Nombre de séries » : **pas de « Ajouter une série », pas de croix, pas de déplacement de série** dans le tableau variable.
- En identiques, la charge « Sans » affiche « — » dans la colonne Charge.
Tous les formats : « De chaque côté » par le menu natif iOS ; 5 mouvements au plus par format ; le clavier ne masque jamais le champ saisi ; formats et exercice libre sont des objets (D-631).

## Relevé Figma par format (cible de l'audit, relevé le 06/12/2026)
Lignes affichées dans la carte du format (paramètres globaux), dans son tableau de mouvements (carte repliée de chaque mouvement), et dans le bloc du mouvement déployé.

| Format (écran Figma) | Paramètres globaux | Tableau des mouvements (carte repliée) | Bloc du mouvement déployé |
|---|---|---|---|
| AMRAP (« Format AMRAP déplié », modale « Paramétrage d'un exercice du format AMRAP », « Buy-in déployé ») | Condition d'arrêt (À l'échec / À l'objectif) ; durée ; « Repos après chaque tour de boucle » | « + Buy-in », « + Mouvements » : Objectif, ± / tour ; charge sous la valeur | Modale |
| EMOM (« Format EMOM déplié dans un circuit », « … mouvement déployé ») | Nombre de tours ; Exécution ; Intervalle (Global / Variable) ; « Repos entre les tours » | « + Mouvements », colonnes Tour 1..n : intervalle, valeur, charge | Mode, De chaque côté, Charge, Intervalle |
| Death By (« Format Death By déplié ») | Exécution ; Intervalle (Global / Variable) ; « Récupération entre les mouvements » | « + Mouvements » : Départ, ± / tour ; charge sous la valeur | Mode, De chaque côté, Répétitions de départ, Incrément par intervalle, Charge, Intervalle |
| For time (« Format For time déplié », « mouvement du buy-in déployé », « mouvement en boucle déployé ») | Nombre de tours ; Exécution ; « Temps limite (optionnel) » ; pas de condition d'arrêt | « + Buy-in », « + Mouvements », « + Buy-out » : colonnes Tour n ; charge sous la valeur | Mode, De chaque côté, Charge |
| Tabata, HIIT, 30/30 (« Format … déplié, mouvement déployé ») | Nombre de séries ; Exécution ; « Récupération entre les mouvements » | « + Mouvements » : Intervalle, Pause ; charge sous la valeur | Mode, Objectif de répétitions, Charge, De chaque côté, Cadence |
| Renforcement, À l'échec (« … déplié, mouvement déployé ») | Exécution | « + Mouvements » : Séries, Objectif, Pause ; charge sous la valeur | Mode, Charge, De chaque côté, Cadence |
| Superset (« Format Superset déplié, mouvement déployé ») | Nombre de tours ; « Récupération après le tour » | « + Mouvements », colonnes Tour 1..n ; charge sous la valeur | Mode, Charge, De chaque côté, Cadence |
| Progression (les deux écrans « … — séries variables » / « … — séries identiques ») | Nombre de séries ; Exécution ; **pas de pause** | « + Mouvements », colonnes S1..Sn : répétitions, charge sous la valeur ; **pas de pause** | Mode, Séries (Identiques / Variables) et son tableau, Charge, De chaque côté, Cadence |

Dans tous les formats, la charge sous la valeur s'affiche en petit, entre parenthèses (D-610).

**Incohérences internes à Figma, à ne pas trancher (à signaler à Hermann dans le rapport)** : (1) « (— kg) » sous la valeur d'un mouvement sans charge apparaît en EMOM, Death By et For time, et n'apparaît pas dans les autres formats ; (2) l'ordre des lignes Charge / De chaque côté du bloc déplié diffère (EMOM, Death By, For time : De chaque côté avant Charge ; Tabata, HIIT, 30/30, Renforcement, À l'échec, Superset, Progression : Charge avant De chaque côté).

## À faire
1. **Audit d'abord** : pour chaque format, dresser dans le rapport un tableau pour la **carte repliée** et pour le **bloc déplié** : ligne ou champ attendu (écran Figma cité) | présent / absent / en trop / ordre différent | règle de comportement constatée dans le code. Aucune correction avant ce tableau. Signaler aussi, pour la Progression, toute anomalie de calcul d'affichage (par exemple l'en-tête et la durée totale qui ne donnent pas la même valeur minimale).
2. Corriger **uniquement** les écarts relevés, en réutilisant les composants et la logique existants (`FormatModelScreen.tsx`, le tableau Identiques / Variables de l'exercice libre, `planExpansion.ts`, `calculations.ts`). Pas de réécriture, pas de nouveau composant si un existant convient.
3. Là où Figma et la liste des paramètres (D-607) diffèrent, **ne tranche pas** : consigne l'écart et laisse Hermann arbitrer.
4. Baseline gelée : PRESERVE calculs, stockage, modale de sélection des mouvements, exécution, tout ce qui est conforme ; CHANGE les lignes, champs et règles de comportement des cartes repliées et des blocs dépliés relevés par l'audit ; FORBIDDEN remplacer une primitive native, réécrire les tests en masse. Tout besoin hors périmètre : `SCOPE_EXPANSION_REQUIRED`.

Tests : par format, les lignes affichées de la carte repliée et du bloc déplié ; Progression : charge sous les répétitions sur la carte (charge « Avec »), aucune pause sur la carte, aucune pause globale, Identiques / Variables, pas d'ajout / suppression / déplacement de série en Variables. Une suite verte ne remplace pas la validation sur iPhone.

Livraison : rapport de mission dans `.github/orchestration/reports/` (tableaux d'audit, PRESERVE / CHANGE / FORBIDDEN démontrés, commit, état Git). Synchronisation : classe A pour la conformité à D-607 et D-608, classe B pour la Progression (D-632). À vérifier sur iPhone : cartes repliées et blocs dépliés de chaque format.

---

# Texte à coller dans la session Claude Code

Les mouvements des formats dans la Composition (cartes repliées et blocs dépliés) présentent des écarts avec Figma sur les lignes, les champs et leurs règles de comportement. Lis docs/PROMPT-CLAUDE-CODE-MOUVEMENTS-REPLIES-DEPLIES-2026-12-06.md : fais d'abord l'audit format par format (tableau attendu / présent / absent / en trop, avec l'écran Figma cité), puis corrige uniquement les écarts en réutilisant les composants existants. Progression : charge sous les répétitions sur la carte repliée, aucune pause sur la carte ni globale, tableau Identiques / Variables (D-632). Ne tranche pas les écarts entre Figma et la liste D-607 : consigne-les. Commit dédié sans fusion, rapport de mission dans .github/orchestration/reports/.

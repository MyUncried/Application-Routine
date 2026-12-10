# Rapport de mission — D-634 : Récupération après l'exercice, vocabulaire Pause / Récupération / Repos

## Identifiant et objectif

- **Identifiant :** `D634-RECUPERATION-APRES-EXERCICE` (10/12/2026).
- **Type :** évolution validée (classe B de la règle de synchronisation code / documentation) ; documentation et écrans Figma, aucun fichier applicatif.
- **Objectif :** acter la décision de Hermann du 10/12/2026 — la Récupération après l'exercice est un paramètre global du format, exécutée une fois après le dernier mouvement, hors chronomètre, autorisée dans tous les formats ; vocabulaire Pause entre les séries / entre les côtés / entre les mouvements, Récupération après l'exercice, Repos entre les tours, Repos entre les blocs — puis reporter la règle dans la documentation et dans Figma.

## Branche et commit de départ

- Branche : `docs/planification-grille-creneaux` (poussée sur `origin`).
- Commit de départ : `c112fd13` (prompt d'audit écran par écran de la Composition).

## Périmètre demandé / traité

- **Demandé :** (1) documenter la règle ; (2) ajouter la ligne « Récupération après l'exercice » aux paramètres globaux de chaque format dans Figma ; (3) renommer « Récupération entre les mouvements » en « Pause entre les mouvements ».
- **Traité :** (1), (2), (3), plus le renommage « Repos entre les tours » (AMRAP, ancien « Repos après chaque tour de boucle » ; Superset, ancien « Récupération après le tour »), qui découle du vocabulaire validé.

## Constats

- Les écrans Figma Tabata, HIIT, 30/30 et Death By portaient « Récupération entre les mouvements » ; Renforcement, À l'échec, Progression, EMOM et For time n'avaient aucune ligne de récupération au niveau du format.
- La documentation faisait porter la Récupération par chaque exercice (décision du 01/11/2026) et faisait lire/écrire par le « Repos après chaque tour » (AMRAP) et la « Récupération après le tour » (Superset) la Récupération du dernier membre.
- Le « Nombre de Tabata » n'est pas un manque : il est porté par le nombre de tours du Circuit (D-631). La mention « absent du code et de Figma » d'un relevé antérieur est retirée.
- La règle « une récupération positive remplace la pause qui suit la dernière série » (§ 9.1 du document Formats) est conservée : 8 min 50 s pour deux Tabata à la suite.

## Modifications réalisées

- **Registre des décisions (ch07) :** section D-634.
- **Document Formats :** annotations datées sur les passages contraires (correspondance « À la suite », table AMRAP, Repos après chaque tour, buy-in/buy-out, Tabata à la suite, EMOM à la suite, § 9.1, Superset).
- **Contrats d'écran (ch13), Modèle fonctionnel (04), PRODUCT, INDEX, chapitres 08, 10, 11 :** annotations aux passages dépendants.
- **Prompt d'audit des écrans de Composition :** règle D-634 ajoutée aux règles communes.
- **Figma (fichier G6RY5Ebhgwb4AHIOYDwwvg, page Prototype MVP) :**
  - ligne « Récupération après l'exercice » (valeur « — », facultative) ajoutée aux écrans `13703:24378` (Tabata), `13706:24547` (HIIT), `13705:24401` (30/30), `13705:24627` (Renforcement), `13705:24858` (À l'échec), `13844:24930` et `13844:25132` (Progression), `13705:25289` (Superset), `13531:24564` et `13650:24348` (EMOM), `13664:24286` (Death By), `13677:24309`, `13685:1333`, `13685:1528` (For time), `13590:24362`, `13608:24324`, `13627:24347` (AMRAP) ; cadres, filets, fonds, rail et « Fin de séance » décalés de 40 px en conséquence ;
  - « Récupération entre les mouvements » → « Pause entre les mouvements » : Tabata, HIIT, 30/30, Death By et récapitulatifs `12455:26713`, `12455:27153`, `12455:27627` ;
  - « Repos après chaque tour de boucle » → « Repos entre les tours » (AMRAP, 9 écrans) ; « Récupération après le tour » → « Repos entre les tours » (Superset, écran déplié et récapitulatif `12445:27095`).

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE :** contenus et valeurs existants des écrans (seules les positions verticales sous la ligne ajoutée changent) ; exercice libre et sa ligne Récupération ; règles de calcul des durées ; décisions D-630 à D-633 ; originaux historiques des textes remplacés (annotation datée entre crochets).
- **CHANGE :** emplacement et portée de la Récupération après l'exercice ; trois libellés.
- **FORBIDDEN :** fichiers applicatifs, fusion de branche, suppression d'écrans Figma.

## Preuves et tests

- Aucun test automatisé applicable (documentation et Figma).
- Contrôle visuel Figma par capture : Tabata, Death By, Superset, EMOM, For time, AMRAP, Renforcement, Progression (séries identiques) — ligne présente, alignée, séparée par un filet ; la pastille reprend le fond propre à chaque format (corrigé après constat d'un fond rosé hérité du Tabata).
- Recherche des anciens libellés : `grep` sur `docs/` (hors `preparation/`, `sources/`, `archives/`) ; occurrences restantes = historique conservé avec annotation, ou documents hors périmètre listés ci-dessous.

## Hypothèses non démontrées

- La Récupération après l'exercice, appliquée après chaque passage du format lorsqu'un Circuit l'entoure, suppose que le Repos entre les tours s'ajoute après elle (ordre Récupération → Repos). Écrit dans D-634, non éprouvé sur appareil.
- Le stockage de la Récupération au niveau du format (et non plus de chaque mouvement) n'est pas spécifié ici : il relève du développement.

## Complément du 10/12/2026 (17:53)

Décision de Hermann : la Récupération après l'exercice et la Pause entre les mouvements sont facultatives, sans valeur par défaut, affichées « — ». Reporté : D-634 point 4 (registre), contrats d'écran, document Formats, prompt d'audit ; Figma : « — » à la place de « 0’’ » sur les 17 lignes Récupération après l'exercice. **Cascade Figma « Pause entre les mouvements » faite (validée « ok » par Hermann) :** valeur « — » sur Tabata, HIIT, 30/30, Death By et les trois récapitulatifs (P-Tabata, EMOM, Death by) ; totaux Tabata à la suite 8’50’’ → 8’00’’ (écran déplié et récapitulatif P-Tabata) et EMOM récapitulatif 13’ → 12’ ; case grise de récupération entre mouvements retirée des frises (déplié Tabata, 3 récapitulatifs), cellules recalées sur la largeur d’origine ; entrée de légende « Récupération » retirée (la légende « Pause » des pauses entre séries du Tabata est conservée). Archive d’origine du 15/11/2026 (`13109:*`) volontairement non modifiée. Vérification par relecture de la structure (le téléchargement des captures est bloqué par le réseau de la session).

## Éléments non corrigés ou hors périmètre

- Les écrans Renforcement, À l'échec, Progression, EMOM, For time et Superset n'ont pas de ligne « Pause entre les mouvements » alors que le document Formats prévoit une récupération entre les mouvements à la suite ; non ajoutée (non demandée).
- Légende « Récupération » : retirée des frises où plus aucune récupération n'est dessinée ; aucun renommage nécessaire.
- Ancien écran Progression `13705:25071` : conservé, déclaré remplacé.
- Documents `PROMPT-CLAUDE-CODE-MOUVEMENTS-REPLIES-DEPLIES-2026-12-06.md`, `PROMPT-CLAUDE-CODE-FORMATS-RECETTE-2026-11-25.md`, `PROMPT-CLAUDE-CODE-FORMATS-PARAMETRES-D607-2026-12-04.md` et copies sous `docs/preparation/`, `docs/sources/`, `docs/archives/` : non modifiés (remplacés, historiques ou instantanés).

## Vérifications restant à effectuer sur appareil réel

- Aucune : la livraison ne modifie pas le code ; la validation de l'écran sur iPhone relève du développement de D-634.

## Fichiers modifiés

`docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`, `04 – Modèle fonctionnel.md`, `08 – Conception fonctionnelle détaillée.md`, `10 – Processus métier et règles métier transverses.md`, `11 – API fonctionnelles.md`, `13 – Contrats d’écran.md`, `docs/KODJO-Formats-entrainement-2026-11-02.md`, `docs/PRODUCT.md`, `docs/INDEX.md`, `docs/PROMPT-CLAUDE-CODE-AUDIT-ECRANS-COMPOSITION-FIGMA-2026-12-07.md`, ce rapport.

## Commits

- Documentation : `f2cdb988` (D-634) et `0751ee1f` (propagation Superset).
- Rapport : commit documentaire final suivant, rattaché à ces deux commits (hash dans le compte rendu de clôture).

## Classe de synchronisation code / documentation

**B** — évolution validée de Hermann (10/12/2026) ; documents mis à jour : ceux listés ci-dessus ; aucune correction préparée mais non appliquée.

## État Git

Branche `docs/planification-grille-creneaux`, arbre propre après commit du rapport ; poussée sur `origin`.

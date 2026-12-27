# 2026-12-27 — FORMATS-PASTILLES-JOURNAL-PLANIF (Format sans vignette au Journal et à la sélection de la Planification ; réponses sur la grille des créneaux)

## Objectif

Appliquer trois réponses de Hermann du 27/12/2026.

1. Question : « Faut-il aussi remplacer les vignettes par des pastilles colorées dans ces deux feuilles ? » (feuille des filtres du Journal / Historique du Calendrier ; feuille de la sélection de la Planification). Réponse : « Oui remplacer les vignettes par des pastilles colorées dans ces deux feuilles ». Règle d'origine, feuille des Séances : « dans la feuille de filtre il ne faut pas de vignette pour les formats, uniquement leur titre dans la pastille avec leur couleur ».
2. Grille des créneaux, créneau vide qui ne peut pas être retiré, donc toutes les séances y sont jouées : « Oui, car le résultat est le même, A et B sont exécutés tout le temps ». La déduction est confirmée.
3. Planification enregistrée avec un seul créneau, affichée sur une colonne jusqu'à la première modification : « Pas la peine » d'afficher deux colonnes dès l'ouverture. Rien à coder.

## Branche et commit de départ

- Branche : `fix/formats-pastilles-journal-planif`, worktree `C:\Dev\KODJO-FMTPAST`.
- Départ : `origin/integration/fortime-programmes-20261211` = `7681e0945`.

## Périmètre demandé / traité

| Point | Traité |
|---|---|
| 1. Format en pastilles colorées dans les feuilles du Journal et de la sélection de la Planification | **Non codé : arrêt demandé par la consigne** (« si une de ces feuilles n'a pas de filtre de format réel, par exemple des vignettes décoratives, arrête-toi sur ce point »). Voir « Constats » et « À clarifier ». **Puis codé après l'arbitrage « A » : voir « Suite ».** |
| 2. Déduction confirmée | Oui : commentaire de `planningGrid.ts` et patch D-727. |
| 3. Une seule colonne à l'ouverture | Oui : commentaire de `planningGrid.ts` et patch D-727. Aucun code. |
| Patch documentaire classe B « formats sans vignette » pour ces deux feuilles | Non préparé au premier passage. **Préparé après « A » : voir « Suite ».** |

## Constats (point 1)

- Les deux écrans ouvrent la même feuille `SessionFilterSheet`, sans `catalogue` ni `routines` :
  - `JournalScreen` : `requestFilterSheet({ kind: "sessions", filters, statusLabels })` ;
  - `PlanningSelection` : `requestFilterSheet({ kind: "sessions", filters })`.
- Dans ce mode, la section Format est la grille `SESSION_FORMATS` (Q-E5, 28/10/2026) :
  - 12 vignettes : Tabata, Intervalles 30/30, EMOM, AMRAP, For time, Death by, Renforcement, **Gainage · Mobilité**, Superset, Progression, À l'échec, Libre. **Pas de HIIT**, qui n'est pas une `SessionFormatKey` ;
  - seule Libre est sélectionnable. Les 11 autres sont désactivées et annoncées « indisponibles » : elles sont **décoratives** ;
  - le critère porte sur `filters.formats`, comparé à `projection.format`, et `projection.format` vaut **toujours** `FREE` (`sessionCatalogueProjection.ts`, `const format = FREE_SESSION_FORMAT`). Choisir Libre retient donc toutes les séances. **Il n'y a pas de filtre de format réel** dans ces deux feuilles.
- Dans la feuille des Séances, les pastilles portent sur un autre critère : `movementFormats`, « au moins un mouvement joué dans ce format » (`matchesMovementFormats`), avec la liste `CATALOGUE_FORMATS` (11 formats et Libre, HIIT compris).
- Les deux consignes ne peuvent donc pas être tenues ensemble :
  - « les 11 formats et Libre, HIIT compris », comme la feuille des Séances, suppose le critère `movementFormats` ;
  - « sélection, état et filtrage inchangés » suppose de garder `formats`, avec Gainage · Mobilité, sans HIIT, et 11 pastilles désactivées.
- Passer au critère `movementFormats` change le filtrage :
  - `PlanningSelection` filtre avec `matchesSessionFilters`, qui le gère déjà ;
  - le Journal ne le compterait pas : `matchesRoutineSessionFilters` ne compte que `formats`, donc il faudrait aussi changer le filtrage du Journal ;
  - les libellés du résumé (`selectedSessionFilterLabels`) ne listent que `formats`.

  C'est une décision produit, qui n'est pas prise ici.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : `SessionFilterSheet` (les 3 modes), `JournalScreen`, `PlanningSelection`, filtrage, vignettes ailleurs (départs rapides, cartes), comportement de la grille (`normalizedGrid` et le reste de `planningGrid.ts`). Le diff ne touche aucun de ces fichiers ni aucune ligne de code exécutable.
- **CHANGE** : commentaire de `normalizedGrid` (`planningGrid.ts`) ; texte du patch D-727 préparé.
- **FORBIDDEN** (respecté) : aucun écran de l'autre agent (fiche mouvement, catalogue des Séances, composition, résumé du format, Profil) ; aucune fusion, aucun push ; aucun navigateur.

## Analyse historique

- `d0a0eaa18` (PRE-8, E.1) : projection du catalogue, format de séance toujours Libre (Q-E5).
- `ba9d66cfd` (D-722 / D-723) puis `1969d2470` (27/12, SPECIALITES-18-FICHE-AGENDA) : la feuille des Séances passe aux puces `movementFormats`. La feuille du Journal est explicitement préservée et signalée « À clarifier ».
- `302023af1` (D-727, GRILLE-CRENEAUX-INVARIANTS) : `normalizedGrid`, la déduction marquée « à confirmer » et l'ouverture sur une colonne signalée.

## Classe et documentation

- Points 2 et 3 : **classe B**, mise à jour du patch préparé, non appliqué : `_bmad-output/GRILLE-CRENEAUX-INVARIANTS/integration-documentaire-registre.apres-D725-grille.patch`.
  - D-727, « Aucun créneau vide » : la déduction est confirmée, avec la citation de Hermann, et l'ancienne mention « à confirmer » est annotée « remplacé ».
  - D-727, « Planifications enregistrées » : la grille reste sur une colonne jusqu'à la première modification (« Pas la peine »).
  - RM-254 : « [déduction, à confirmer] » devient « confirmée », avec la citation, et l'ancienne mention est annotée « remplacé ».
  - RM-253 (complément D-727) : « s'ouvre telle quelle, sur une seule colonne, jusqu'à la première modification ».
  - Vérification :
    - index temporaire `read-tree origin/docs/programmes-paliers-reconciliation-20261210` ;
    - `apply --cached` du patch D-725 (`_bmad-output/PLANIFIER-GRILLE-CRENEAUX/integration-documentaire-registre.patch`), lu depuis son blob committé ;
    - `apply --cached --check` du patch D-727, lu depuis son blob au commit de livraison ;
    - le résultat est consigné dans « Tests et résultats ».
- Point 1 : rien de codé, donc pas de patch documentaire. Le patch sera préparé avec le code, une fois le point clarifié.

## Tests et résultats

- `npx jest --maxWorkers=2 src/features/planning/__tests__/planningGrid.test.ts` : 1 suite, 22/22 réussis. Seul un commentaire a changé.
- `npx tsc --noEmit -p .` : 0 erreur.
- `npx eslint src/features/planning/planningGrid.ts` : 0 erreur, 0 avertissement.
- `rc.js ../KODJO-FMTPAST/src/features/planning/planningGrid.ts` : aucun composant (module sans React), aucun KO.
- Patch D-727 : vérifié sur un index temporaire, avec les blobs de `6317d8740` (`git show HEAD:<patch>`). Le patch D-725 a été appliqué, puis le patch D-727 a passé `git apply --cached --check` : **OK**.

## À clarifier

1. **Format au Journal et à la sélection de la Planification.** Ces feuilles n'ont pas de filtre de format réel : 11 vignettes désactivées, et Libre, qui retient tout parce que chaque séance est « Libre ». Deux choix :
   - **A** : faire comme la feuille des Séances. Ce sont les 11 formats et Libre, HIIT compris, en pastilles au titre coloré, sur le critère « au moins un mouvement joué dans ce format » (`movementFormats`). Le filtrage change : il devient réel, le Journal le compte, et le résumé affiche les formats choisis.
   - **B** : garder le filtre actuel et remplacer seulement l'apparence. Ce sont les 12 pastilles d'aujourd'hui : Gainage · Mobilité, pas de HIIT, 11 désactivées, Libre seule sélectionnable.

## Vérifications sur iPhone

- Aucune pour cette livraison : seuls des commentaires et un patch non appliqué ont changé.

## Fichiers modifiés

- `src/features/planning/planningGrid.ts` (commentaire).
- `_bmad-output/GRILLE-CRENEAUX-INVARIANTS/integration-documentaire-registre.apres-D725-grille.patch`.
- Ce rapport.

## Suite : arbitrage « A » de Hermann (27/12/2026)

Question posée : « A : comme dans la feuille des Séances. Les 11 formats et Libre, HIIT compris, deviennent des pastilles au titre coloré, et le filtre fonctionne réellement : une séance est retenue si un de ses mouvements est joué dans ce format. » Réponse : « A ». Classe B.

### PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - autres sections des deux feuilles (Statut et ses libellés « Actives / Terminées » au Journal, Catégories, Zones, Étiquettes, pied) ;
  - feuille des Séances (`catalogue`) et filtre par routine (`routines`) ;
  - `matchesSessionFilters` et `matchesMovementFormats`, non modifiés ;
  - vignettes ailleurs (`SESSION_FORMATS` reste utilisé par la projection et les cartes).
- **CHANGE** :
  - `SessionFilterSheet` : la section Format des puces `CATALOGUE_FORMATS` / `catalogueFormatColor` / `movementFormats` devient une seule section, partagée par la feuille des Séances et par celle du Journal / de la Planification. La grille de vignettes est retirée, avec ses styles et ses imports ;
  - `selectedSessionFilterLabels` : ajoute les libellés des formats choisis, dans l'ordre des puces. Le catalogue des Séances ignore ces libellés ; seuls le Journal et la Planification les affichent ;
  - `journal.ts`, `matchesRoutineSessionFilters` : compte `movementFormats`.
- **FORBIDDEN** (respecté) : aucune variante ni copie du composant ; ni rebase ni merge (la base a avancé jusqu'à `fdf1f957d` ; les fichiers modifiés ici n'y ont pas changé) ; aucun navigateur.

### Documentation

Patch préparé, non appliqué : `_bmad-output/FORMATS-PASTILLES-JOURNAL-PLANIF/integration-documentaire-registre.patch`.

- **Registre, ch. 07** :
  - Q-E5 (« vignettes Figma visibles ; Libre sélectionnable… ») est annoté « remplacé » ;
  - un bloc « Compléments du 27/12/2026 — Format sans vignette au Journal et à la sélection de la Planification » est ajouté après les compléments des spécialités des mouvements personnels. Il porte les deux questions et les réponses textuelles de Hermann.
- **DSF filtres § 8** : ajout d'une puce « Journal et sélection de la Planification ».
- **Vérification** :
  - index temporaire `read-tree e0c85ab33` (`origin/feat/composition-formats-rail-20261221`) ;
  - `apply --cached` des patchs FILTRES-CATALOGUES-PASTILLES, FILTRES-REFERENTIELS-RECETTE, SPECIALITES-18-FICHE-AGENDA et SPECIALITES-MOUVEMENTS-PERSONNELS, chacun lu depuis son blob de `origin/integration/fortime-programmes-20261211` ;
  - puis `apply --cached --check` de ce patch, lu depuis son blob committé : **OK**.

### Tests

- `npx jest --maxWorkers=2` sur `SessionFilterSheet*`, `PlanningSelection.test`, `journal.test`, `JournalScreen.integration`, `RoutineFilterSheet*` et `CatalogueScreen*` : 12 suites, 126 tests sur 126 réussis.
- Tests ajoutés ou modifiés :
  - `SessionFilterSheet.e6`, feuille sans `catalogue` (Journal, Planification) :
    - 12 puces dans l'ordre de `CATALOGUE_FORMATS`, HIIT compris ;
    - pas de Gainage · Mobilité, aucune image hors chevron ;
    - toutes les puces sont actives, le texte prend la couleur du format ;
    - HIIT et EMOM choisis → `movementFormats` transmis, `formats` vide, libellés « EMOM » et « HIIT » dans l'ordre des puces. Ce test remplace celui des 12 vignettes de Q-E5 ;
  - `journal.test` : une routine est retenue si un mouvement d'une de ses séances est en HIIT ; elle est écartée sinon, y compris par `isJournalRoutineVisible` ;
  - `PlanningSelection.test` : filtre HIIT appliqué → seule la séance dont un mouvement est en HIIT reste dans la liste.
- `npx tsc --noEmit -p .` : 0 erreur.
- ESLint sur les 5 fichiers modifiés : 0 erreur, 0 avertissement.
- `rc.js` : `SessionFilterSheet` et `Section` sont compilés, comme sur la base.

### Vérifications sur iPhone

- Agenda > Historique > Filtrer > Format : 12 pastilles au titre coloré, HIIT compris, sans vignette ni Gainage · Mobilité ; choisir HIIT ne garde que les routines dont une séance a un mouvement en HIIT, et le résumé affiche « HIIT ».
- Planifier > choix des séances > Filtrer > Format : même présentation ; choisir un format ne garde que les séances dont un mouvement est joué dans ce format.

### Fichiers modifiés (suite)

- `src/features/sessions/SessionFilterSheet.tsx`, `src/features/planning/journal.ts`.
- Tests : `SessionFilterSheet.e6.test.tsx`, `journal.test.ts`, `PlanningSelection.test.tsx`.
- `_bmad-output/FORMATS-PASTILLES-JOURNAL-PLANIF/integration-documentaire-registre.patch`.

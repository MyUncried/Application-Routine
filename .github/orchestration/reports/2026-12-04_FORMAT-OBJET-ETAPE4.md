# Lot « Format objet », étape 4 — circuit autour d'un format (D-631) ; réponses du 04/12/2026 — 04/12/2026

## Identifiant et objectif

Réponses de Hermann du 04/12/2026 à la clôture de la recette du 04/12 (rapport `2026-12-04_RECETTE-0412-ECARTS-ET-REMARQUES.md`) :

1. **Option complète** : terminer l'étape 4 du lot « Format objet » (D-631, registre ch. 07 de `origin/docs/planification-grille-creneaux`, lu sans fusion ; prompt `docs/PROMPT-CLAUDE-CODE-FORMAT-OBJET-ETAPE4-2026-12-04.md` de la même branche). Autorisation expresse pour ce seul périmètre (`CHANGE_REQUEST_REQUIRED` / `SCOPE_EXPANSION_REQUIRED` levés). Règle générale, sans liste de noms : un circuit ne contient jamais un autre circuit ; un format à un seul mouvement est un exercice formaté et entre dans un Circuit ; un format à plusieurs mouvements qui est un circuit standard n'y entre pas ; décider d'après la nature du format, jamais d'après son nom. Commit dédié sans fusion.
2. Exercice affiché comme un Death by (d) : « Pas besoin on laisse comme cela » — rien fait.
3. « Oui retire cela. Récupération et Repos entre les tours ont comme valeur par défaut un trait horizontal sur fond orange (vérifier) et aucune valeur héritée. Ils sont optionnels et ne bloquent rien. »
4. Vidéo du déplacement d'un format déplié (c) reposée : analyse image par image et correction.

## Branche et commit de départ

`recette/agenda-axe-20261124` (C:\Dev\KODJO-SERVE) @ `907cffd0e`, arbre propre. Lot « Format objet » étapes 1 à 3 déjà fusionnées (`d4fcfaf7e` ancêtre de HEAD).

## Périmètre demandé / réellement traité

| Point | Traité | Commit |
|---|---|---|
| 3 — Récupération et repos entre les tours : trait sur fond orange, aucune valeur héritée | Oui | `c6a9d43c8` |
| 4 — Vidéo c (déplacement) | Défauts 2 et 3 corrigés ; défaut 1 : décision nécessaire (À CLARIFIER) | commit « déplacement » (voir « Commit final ») |
| 1 — Étape 4 (D-631) | Modèle, conversion, stockage, exécution, validité, durée, création du Circuit autour d'une carte (désignation et périmètre), affichage et modification en place de la carte dans le Circuit, suppression | commit « étape 4 » |

## Constats et choix

### Point 3 (`c6a9d43c8`)
- Orange vérifié : la convention existante des valeurs « à vérifier » (`valueFieldColors.toVerify` = `toVerifyColors.surface`, `#FFF4EA`), déjà utilisée par les champs de valeur.
- Conversion vers le modèle à Formats : sans valeur du Circuit, aucun repos entre les passes (le repli sur la Récupération du dernier exercice est retiré) ; une valeur du Circuit est toujours portée (plus d'égalité laissée implicite). Le moteur joue donc l'absence de valeur comme « aucun repos ».
- Les séances existantes migrées par 046 portent leur valeur explicitement : déroulé inchangé pour elles.

### Point 4 — vidéo c (lue image par image, 60 i/s)
Analyse par un agent délégué, contrôlée et intégrée ici :
- **Carte coupée au lâcher** (ligne du mouvement absente une ou deux images) : la liste de la séance et celle d'un Cycle étaient des tableaux imbriqués (`map` renvoyant `[points, carte]`) ; React remontait l'élément déplacé, et la carte de format remontée relisait ses mouvements après un premier rendu vide. `flatMap` : liste à plat, l'élément déplacé n'est plus remonté.
- **Soubresaut** (la carte saisie recouvre « Compte à rebours initial » puis saute d'environ 25 pt au lâcher) : la translation du doigt n'était pas bornée. Nouvelle borne `layoutHighestLanding` (le plus haut emplacement réel), appliquée à la carte et au bloc pendant le geste.
- **Carte voisine qui disparaît ~0,5 s** quand une carte de format dépliée (très haute) la traverse : cause établie (`nearestLayoutDrop` sur le centre du cadre, voisine décalée sous la carte flottante opaque), **non corrigé** : il faut choisir entre une autre règle d'échange pour tous les déplacements ou replier la carte de format à la saisie (comme un Circuit déployé, COMP §6 G4). À CLARIFIER.
- Remarque annexe vue dans la vidéo : la ligne « Intervalle » du Death by est passée de « variable » à « 1'00'' » après un déplacement ; lien plausible avec le remontage (corrigé), à revérifier sur iPhone.

### Point 1 — étape 4 (D-631)
Représentation retenue (choix technique, classe D) : la disposition des écrans garde sa forme ; un Circuit porte ses formats dans `StructureCircuit.formats` (carte complète : Circuit porteur ou modèle d'origine, tous ses mouvements) et les représente dans `exercises` par une **ancre** (premier mouvement) à la place de la carte. Un format compte pour un rang, comme dans le modèle à Formats ; la conversion (`formatObjectConversion.ts`) en fait un membre `FORMAT` du circuit, et le moteur (étape 3) le joue à chaque passage.
- **Règle d'entrée** (`nestedFormatEntry`, d'après la nature, jamais le nom) : carte dont la conversion est un Format (AMRAP, For time, EMOM, Death by, quel que soit le nombre de mouvements), ou carte à un seul mouvement porteur d'un format → objet Format ; carte de circuit standard à un seul mouvement → son mouvement entre comme exercice ; circuit standard à plusieurs mouvements, Circuit sans origine format (« circuit autour d'un circuit ») ou AMRAP à blocs → refusé (non proposé, comme tout contenu inéligible).
- **Création** : Créer → Circuit propose ces cartes (désignation et périmètre étendu de part et d'autre, `envelopeCandidates`, `wrapSpansInContainers`) ; Circuit créé en séries groupées, 1 tour.
- **Séries alternées** refusées pour un Circuit qui contient un format (D-620, refus existant `blockedByFormattedMember`).
- **Enregistrement / relecture** : structure écrite par le modèle à Formats (tables de 046 : `formats.tour_id`), relue avec la carte dans le Circuit. Le circuit de blocs d'un AMRAP migré et le For time « à la suite » migré gardent leur abaissement (reconnus par le modèle d'origine du circuit, ou les identifiants de la reconnaissance).
- **Exécution** : instantané v2 (formats copiés dans l'instantané), validité contrôlée carte par carte, le format joué en entier à chaque tour.
- **Écran** : la carte est rendue dans le Circuit par `FormatCard` (même composant qu'au niveau Séance) : nom, résumé, durée, réglage de durée, barre de déroulé, dépliage et modification en place (`FormatModelScreen` en place, réédition `applyModelReedit` qui sait réécrire une carte imbriquée). Glisser à gauche : Supprimer (carte et mouvements). Durée du Circuit : la carte compte pour sa durée à chaque tour. Dupliquer ou supprimer le Circuit emporte ses cartes.

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE (vérifié) | CHANGE | FORBIDDEN (non touché) |
|---|---|---|
| Calculs, `planExpansion.ts`, moteur et « Passer » / « Fait » (aucun diff dans `src/domain/execution` hors tests) | `structure.ts` (champ `formats`, parcours), `nestedFormats.ts` (nouveau) | Primitives natives : aucune remplacée |
| Formats et paramètres, modale de sélection des mouvements (aucun diff) | `formatObjectConversion.ts`, `sessionSnapshot.ts`, `configurationValidity.ts`, `layoutOperations.ts`, `circuitActions.ts`, `formatReedit.ts`, `SessionDraft.ts`, `formatModels.ts` | Réécriture de tests en masse : 4 attentes « avant l'étape 4 » annotées, aucune autre |
| Éligibilité D-626 des exercices (inchangée) ; écrans existants (la carte de format est le composant existant) | `CompositionScreen.tsx` (carte imbriquée, recherches par identifiant, libellé VoiceOver), `FormatModelScreen.tsx` (recherche), `compositionLayout.ts`, `layoutDrop.ts` | Fusion, rebase, reset, push, `git stash` |
| Migration 046 et sa copie figée (aucun diff) ; données de recette (non touchées) | | |

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `src/domain/sessions/__tests__/formatObject.step4.test.ts` (17) : règle d'entrée sur AMRAP (1 et 2 mouvements), EMOM, For time, Death by, Renforcement (1 : exercice ; 2 : refusé), Tabata (1 : exercice ; 2 : refusé), Superset (refusé) ; circuit autour d'un circuit refusé ; AMRAP (1 et 2 mouvements) et EMOM (1 et 2 mouvements) : Circuit créé avec périmètre étendu à l'exercice voisin, deux tours, enregistré, relu (carte dans le Circuit), instantané v2, plan compilé (le format à chaque tour), durée ; séries alternées refusées ; Renforcement à un mouvement entré comme exercice.
- `src/features/sessions/__tests__/CompositionScreen.circuitAutourFormat0412.test.tsx` (4, écran) : Créer → Circuit, désignation de la carte (AMRAP 1 et 2 mouvements, EMOM 2 mouvements), Confirmer, carte de format rendue dans le Circuit, dépliage en place ; carte Tabata à deux mouvements non proposée.
- Déplacement : `CompositionScreen.deplacement0412.test.tsx`, `layoutDragShifts.recette0412.test.ts` (nouveaux) ; `CompositionScreen.recette2` (une assertion annotée).
- Suites `src/domain`, `src/infrastructure`, `src/features/execution` : 242 suites vertes (3 494 tests).
- Jest complet : voir « Complément — Jest complet ».

## Hypothèses non démontrées

- Rendu et gestes sur iPhone (carte dans le Circuit, rail, mesures, dépliage, clavier) : Jest ne les prouve pas.
- Repos entre les tours sans valeur : plus de repos joué entre les passes (règle de Hermann) ; non vérifié en exécution réelle.

## Éléments non corrigés ou hors périmètre

- **Glisser une carte de format dans un Circuit, ou l'en sortir** : non livré ; le refus d'imbrication existant s'applique (NESTING). La carte entre par Créer → Circuit. Une carte posée dans un Circuit ne se saisit pas encore par appui long.
- Carte dans un Circuit : Renommer et Dupliquer ne sont pas proposés au glisser (seulement Supprimer).
- Défaut 1 de la vidéo c (voisine cachée par une carte dépliée) : À CLARIFIER (voir plus haut).
- Vidéo p (lue après coup) : en mode « Déroulé », à l'appui long sur une carte d'exercice, seule sa ligne de synthèse est soulevée ; sa barre de déroulé reste sur place et recouvre la carte voisine (« carte coupée en deux »). Non corrigé ici. Vidéo a : non analysée.
- Point 2 (d) : rien fait, décision de Hermann.

## Vérifications restant à effectuer sur appareil réel

1. Créer → Circuit : désigner une AMRAP à un mouvement (remarque r), puis un EMOM à deux mouvements ; étendre le périmètre à un exercice voisin (cf-perimetre) ; Confirmer : la carte reste une carte de format dans le Circuit.
2. Déplier la carte dans le Circuit, modifier une valeur, replier ; réglage de durée sur la carte.
3. Enregistrer, rouvrir : même disposition. Lancer : le format est joué à chaque tour du Circuit.
4. Une carte Tabata, Superset ou Renforcement à deux mouvements n'est pas proposée ; à un mouvement, elle entre comme exercice.
5. Séries alternées refusées pour ce Circuit.
6. Repos entre les tours et Récupération de l'exercice libre : « — » sur fond orange, rien ne bloque ; sans valeur, aucun repos entre les tours à l'exécution.
7. Déplacement d'un format déplié : plus de saut au lâcher, plus de carte coupée.

## Synchronisation code / documentation

- Étape 4 : classe B déjà documentée (D-631, branche docs).
- Point 3 : classe B (décision explicite du 04/12) : D-638 et la Récupération de l'exercice libre (remarque m) à compléter sur la branche docs — **préparé, non appliqué** (branche docs non fusionnée).
- Déplacement : classe A.

## Fichiers modifiés

Commit point 3 (`c6a9d43c8`) : `ExecutionParametersSheet.tsx`, `CompositionSequence.tsx`, `formatObjectConversion.ts`, 6 tests.
Commit déplacement : `CompositionScreen.tsx` (blocs du glisser), `LayoutDragParts.tsx`, `layoutDragShifts.ts`, tests `CompositionScreen.recette2`, `CompositionScreen.deplacement0412` (nouveau), `layoutDragShifts.recette0412` (nouveau).
Commit étape 4 : `structure.ts`, `nestedFormats.ts` (nouveau), `formatObjectConversion.ts`, `sessionSnapshot.ts`, `configurationValidity.ts`, `layoutOperations.ts`, `circuitActions.ts`, `formatReedit.ts`, `SessionDraft.ts`, `formatModels.ts`, `CompositionScreen.tsx`, `FormatModelScreen.tsx`, `compositionLayout.ts`, `layoutDrop.ts`, tests `formatObject.step1`, `formatObject.step3`, `formatObject.step4` (nouveau), `CompositionScreen.circuitAutourFormat0412` (nouveau), ce rapport.

## Commit final et état Git

Voir le compte rendu de livraison (`git log -3`). Branche `recette/agenda-axe-20261124`, rien de poussé, aucune fusion.

## Complément — Jest complet
Jest complet (`npx jest --maxWorkers=3`) : 564 suites (553 vertes, 9 en échec, 2 ignorées) ; 7 563 tests (7 495 verts, 26 en échec, 42 ignorés). Les 26 échecs sont préexistants : les 16 déjà relevés (ExerciseScreen ×3, CatalogueLifecycle E.7, pre4Story11, ExerciseRecovery ×2, r7, compositionRail ×6, compositionDeletion, T01-S10) et `app/__tests__/formatsWindowRoute` (route de la fenêtre des formats, D-645) : 10 échecs sur HEAD vérifiés dans un worktree temporaire (retiré ensuite), 9 avec cette livraison. Aucun échec nouveau.

Commits : `c6a9d43c8` (point 3), `81e214b9d` (déplacement), puis le commit de l'étape 4 qui contient ce rapport.

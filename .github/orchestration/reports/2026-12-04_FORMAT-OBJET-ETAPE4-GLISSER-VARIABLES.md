# Étape 4 (suite) : glisser une carte de format dans / hors d'un Circuit ; repli à la saisie ; vidéos p et a ; « Variables » à une série — 04/12/2026

## Identifiant et objectif

Réponses de Hermann du 04/12/2026 au compte rendu de `2026-12-04_FORMAT-OBJET-ETAPE4.md` :
1. Carte voisine cachée pendant le déplacement d'un format déplié : **« Je choisis A »** (une carte de format dépliée se replie dès qu'on la saisit, comme un Circuit déployé).
2. Glisser une carte de format dans un Circuit et hors d'un Circuit : **« Oui »**.
3. Corriger la barre de déroulé de la vidéo p et analyser la vidéo a : **« Oui »**.
4. Nouvelle demande, textuelle : « Lorsqu'un exercice a 1 série identique, l'option "Variables" est grisée […]. Il faut rendre cette option active tout le temps et si le nombre de séries identiques est égal à 1, alors appuyer sur Variables fait apparaître le tableau des séries variables avec une deuxième série, et les champs à renseigner avec un trait sur fond rouge. Si rien n'est renseigné et qu'on repasse en Identiques, le tableau se remet en mode fixe avec une seule série. Le reste du comportement actuel ne change pas. »

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `03c8e2e24` (étape 4), arbre propre. Points 3 et 4 réalisés par deux agents délégués (aucun commit de leur part), intégrés et contrôlés ici.

## Constats et modifications

### 1 — Réponse A (repli à la saisie)
`grabFormatCard` (CompositionScreen) : à l'appui long sur une carte de format dépliée (niveau Séance, Cycle ou dans un Circuit), la carte est repliée, puis saisie deux images plus tard (mesures de la carte repliée reportées) ; repliée, elle est saisie tout de suite. La règle d'échange des déplacements est inchangée.

### 2 — Glisser une carte de format dans / hors d'un Circuit (D-631, étape 4)
- Domaine : `detach` sort une carte posée dans un Circuit avec tous ses mouvements ; `attach` pose une carte dans un Circuit selon la règle générale (`nestedFormatEntry` : objet Format → ancre + carte ; circuit standard à un mouvement → son mouvement ; sinon refus d'imbrication existant « NESTING ») ; jamais dans une autre carte, ni un objet Format dans un circuit alterné (D-620). `layoutItemLocation` situe une carte imbriquée au rang de son ancre ; `circuitOfExercise` rend la carte pour ses mouvements (aucune « sortie de format » au passage dans un Circuit).
- Écran : la carte imbriquée est saisie comme une carte du Circuit (par son ancre : mesure, décalage d'aperçu, translation du doigt) ; `moveLayoutItem` déplace la carte entière. Une carte du niveau Séance ou Cycle se voit proposer les emplacements des Circuits qui l'admettent (`layoutDropCandidates`, `cardEnters`).
- [Étape 4 livrée sans le glisser (« refus d'imbrication existant ») — remplacé le 04/12/2026 par cette livraison.]

### 3 — Vidéos p et a (agent)
- **p** (carte coupée à l'appui long, mode Déroulé) : la zone prolongeant la carte (barre de déroulé, paramètres dépliés) n'était pas transformée avec la carte soulevée ; elle suit désormais le doigt (`dragY`) à la largeur de la carte soulevée. Le balayage ne la déplace pas (remarque e).
- **a** (rail visible au dépliage d'un exercice libre — la vidéo montre le défaut au **dépliage**, pas au repli, ~11 images / 180 ms) : la queue du rail partait de `blockHeight + cardExtensionHeight`, hauteur relevée une image en retard ; elle traversait les paramètres dépliés. Les zones de prolongement sont rendues après le rail (fond opaque qui couvre la queue pendant la mesure) ; mesure inchangée.

### 4 — « Variables » à une série (agent)
- Constat : « Variables » était grisé à 1 série seulement (`disabled: single`, `isSingleSeries`), **disponible dès 2 séries** (et non « au-delà de 2 »).
- Modification : « Variables » actif ; à 1 série, Variables ajoute une 2e série dont la Cible est à renseigner (« — » sur `colors.dangerSurface`, convention existante) ; retour à Identiques sans saisie : une série ; avec saisie : conversion actuelle. Seule exception gardée : un Circuit qui impose 1 série (question ci-dessous).
- Enregistrement : règle actuelle inchangée (une Cible à renseigner bloque ✓ en modale ; en place, rien n'est appliqué tant qu'elle manque).
- Documentation : ch. 13 (Contrats d'écran), ligne annotée et datée, ancien texte conservé (classe B).

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Règle d'échange des déplacements, calculs, moteur, migration 046, primitives natives (SegmentedControl, KeyboardField), règle d'enregistrement des valeurs à compléter, conversion Identiques ↔ Variables à 2 séries et plus | `layoutTree.ts`, `layoutMoves.ts`, `layoutOperations.ts`, `layoutDrop.ts`, `CompositionScreen.tsx` (carte imbriquée saisissable, repli à la saisie, zones prolongeant la carte), `ExecutionParametersDraft.ts`, `ExecutionParametersSheet.tsx`, ch. 13 | Fusion, rebase, reset, push, stash |

## Preuves et tests

- `npx tsc --noEmit` : 0 erreur.
- `formatObject.step4.test.ts` (21 : + glisser dans / hors d'un Circuit, refus Tabata à deux mouvements, refus d'une carte dans une carte).
- `CompositionScreen.glisserFormat0412.test.tsx` (3, écran) : carte sortie d'un Circuit, carte déposée entre deux exercices d'un Circuit, repli à la saisie.
- `CompositionScreen.deplacement0412.test.tsx` (+3) : zone prolongeant la carte soulevée (Séance et Circuit), ordre de rendu rail / zones.
- `ExecutionParametersSheet.variablesN1.0412.test.tsx` (8, modale et en place) ; attendus remplacés annotés dans `ExecutionParametersSheet.test.tsx` et `.rc15.test.tsx`.
- Suites `src/domain`, `src/infrastructure`, `src/features/execution`, `layout*` : 249 suites vertes.
- Jest complet : voir « Complément ».

## Hypothèses non démontrées / à vérifier sur iPhone

1. Saisir une carte de format dépliée : elle se replie puis suit le doigt ; aucune carte voisine cachée.
2. Glisser une carte de format (AMRAP, EMOM) dans un Circuit entre deux exercices, puis la ressortir au niveau Séance ; une carte Tabata à deux mouvements est refusée (retour à sa place) ; les cartes voisines s'écartent correctement pendant l'aperçu (non prouvé par Jest).
3. Mode Déroulé : appui long sur une carte d'exercice — la barre de déroulé suit la carte.
4. Déplier un exercice libre : aucun trait de rail sur les paramètres.
5. Exercice à 1 série identique : Variables → 2 séries, la 2e « — » en rouge ; retour Identiques sans saisie → 1 série.

## À CLARIFIER (Hermann)

1. « Variables », 2e série : Pause et charge reprises de la 1re (seule la Cible a un état « à renseigner ») — faut-il les laisser vides ?
2. Circuit qui impose 1 série : « Variables » y reste grisé (ajouter une série changerait le nombre imposé). Attendu ?
3. La demande dit « supérieure à 2 » : le code l'autorisait déjà dès 2 séries ; rien changé à 2 et plus.

## Fichiers modifiés

Voir les commits ci-dessous (`git show --stat`).

## Commit final et état Git

Commits sur `recette/agenda-axe-20261124`, non poussés, aucune fusion : vidéos p et a ; « Variables » ; glisser des formats et repli à la saisie (ce rapport). Hashs : compte rendu de livraison.

## Complément — Jest complet
Jest complet (`npx jest --maxWorkers=3`) : 566 suites (555 vertes, 9 en échec, 2 ignorées) ; 7 581 tests (7 513 verts, 26 en échec, 42 ignorés). Les 26 échecs sont les préexistants relevés dans `2026-12-04_FORMAT-OBJET-ETAPE4.md` (mêmes 9 suites) ; aucun échec nouveau.

Commits : `3563361cd` (vidéos p et a), puis « Variables », puis le commit du glisser des formats qui contient ce rapport.

## Réponses de Hermann (04/12/2026) aux points À CLARIFIER

1. 2e série ajoutée par Variables : pause et charge reprises de la 1re série — « ok » (comportement livré confirmé).
2. Circuit qui impose une seule série : « Variables » reste grisé — « Ok » (comportement livré confirmé).

Aucune modification de code ; points clos.

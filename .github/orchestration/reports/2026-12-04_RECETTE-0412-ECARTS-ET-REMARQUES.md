# Mission — Recette du 04/12/2026 : écarts du cahier et « Autres remarques »

## Identifiant et objectif
`RECETTE-0412-ECARTS-ET-REMARQUES` : corriger les lignes KO du cahier « Recette Programmes » et mettre en œuvre les remarques a à s de la ligne « Autres remarques ». Demande de Hermann : « Tous les tests du cahier de recette sont réalisés, tu peux corriger les écarts et mettre en oeuvre les modifications de Autres remarques. »

## Branche et commit de départ
`recette/agenda-axe-20261124` (C:\Dev\KODJO-SERVE), départ `5eb87ca10`. Sources normatives lues sans fusion sur `origin/docs/planification-grille-creneaux` @ `fedd3641d` : prompt ABANDON-FORMAT du 02/12, registre ch. 07 (D-623, D-636, D-638, D-645).

## Périmètre demandé
- **Lignes KO** : ca-precedent, ca-visible, cf-creer, cf-perimetre, cf2-modifier-mvts, cf2-poser-format, me-glisse@v2 ; « À corriger » sur af-emom-dernier et af-emom-intervalle.
- **Remarques** : a à s (il n'y a pas de remarque h).

## Traité

| Point | Constat de Hermann (résumé) | Cause | Correction |
|---|---|---|---|
| b, cf2-poser-format | Exercice libre : l'ancienne page de paramètres s'ouvre au lieu de poser la carte dépliée | Le choix du mouvement ouvrait la page « Exercice libre » (D-608) ; D-645 n'avait été appliqué qu'aux formats | Le mouvement choisi est remis à la Composition, qui pose l'exercice en bas, déjà déplié (comme un format). `FreeExerciseScreen.openPage`, rappel `onFreeExercisePlaced` de `useMovementExerciseIntake`, dépliage dans `CompositionScreen` |
| m | Exercice libre : pas de Récupération par défaut ; un trait, non bloquant | 30″ proposés à la création ; la feuille affichait 0″ pour une Récupération absente | Création sans Récupération (`null`) ; la feuille affiche « — » (neutre, non bloquant) et n'applique rien tant que rien n'est saisi |
| l | Repos entre les tours : retirer la valeur par défaut, trait sur fond rouge | La ligne affichait la valeur de repli (Récupération du dernier exercice, Q8, ou 0) | Sans repos propre au Circuit : « — » sur `dangerSurface` (`EditableValuePill missing`) ; la saisie part d'une case vide |
| e | Glissé gauche : toute la carte de format glisse, seule la synthèse pour l'exercice libre | Deux composants différents : la carte d'exercice (`ActivityRow`, glissé sur sa rangée de synthèse) et la carte de format, rendue par le bloc Circuit (`SwipeActionsRow` autour de tout l'en-tête, carte dépliée comprise) | La carte de format n'enveloppe plus que sa ligne de synthèse (`FormatCard.wrapRow`) ; barre de déroulé et zone dépliée restent en place. Voir « Pourquoi deux comportements » |
| s | Retirer « Modifier le format » des options du glissé | — | Action retirée ; restent Renommer, Dupliquer, Supprimer |
| k | « Paramètres à vérifier » doit disparaître dès le dépliage | La marque n'était levée qu'à la fermeture de la feuille | La marque (phases et séries à vérifier) est levée au dépliage de la carte (`acknowledgeToVerify`) |
| n | Retirer le trait sous le tableau des séries | Séparateur avant la ligne Charge | Pas de séparateur sous un tableau des séries au rendu du format déplié |
| j, o, ca-visible, ca-precedent | Le champ Récupération fait disparaître le contenu ; focus incorrect, l'écran saute | En place, le corps de la feuille (ScrollView non défilable, mais défilé par programme) était encore défilé pour révéler le champ : son contenu sortait de la carte pendant que la liste de la Composition défilait aussi | En place, ni révélation ni défilement synchronisé du corps, ni marge de défilement ; seule la liste de la Composition défile (D-642). **Cause déduite du code, pas des vidéos, que je ne peux pas lire.** |
| f, af-emom-intervalle | EMOM « Dans l'intervalle » : Passer saute l'intervalle entier → A du tour suivant | `emomPilot.onSkip` cherchait un autre exercice dans la même fenêtre | Passer ferme toujours la fenêtre : A du tour suivant, ou l'élément suivant au dernier tour ; VoiceOver « Passer cet intervalle » |
| g, af-emom-dernier | Passer inactif : derrière le voile (Death by, AMRAP, For time, EMOM) | Style `aboveVeil` appliqué même grisé | `aboveVeil` seulement si actif |
| i | Vidéo plein écran : cadre flottant un peu transparent et déplaçable comme le bouton flottant | — | Fond à 80 % ; nouveau `FloatingFrameDrag`, vertical, mêmes constantes et même enchaînement que `FloatingCreateButton` (seuil, ressorts, élan, Réduire les animations), borné par la zone sûre et la barre média |
| me-glisse@v2 | Problème après le glissé droit | Démontré en Jest : positions intermédiaires après le premier glissé. Le pilote natif et les positions JS se mélangeaient, avec une remise à 0 et un échange de valeurs, et une interpolation recréée à chaque tick | Une seule position animée pour les deux pages, animation JS comme le geste, pas de remise à zéro. **Cause sur iPhone non démontrée.** |
| cf2-modifier-mvts | « + Modifier » : mouvements déjà choisis figés en tête de la modale | 1d5de0e41 (D-645) ouvrait la modale de sélection sans sélection initiale ni zone figée, et ajoutait au retour au lieu de remplacer | Zone figée de D-572 rebranchée dans `MovementSelectionScreen` (relais `markMovementsPinnedForSelection`, `withoutPinned`) ; au retour, la section est remplacée et les valeurs des mouvements gardés sont conservées |

### Pourquoi deux comportements de glissé (question de Hermann, remarque e)
Depuis D-645, une carte de format n'est pas une carte d'exercice : c'est un **Circuit** (`originModel`) dessiné comme une carte (`FormatCard`) par le bloc Circuit de la Composition. Il garde donc le glissé du Circuit : `SwipeActionsRow` autour de tout l'en-tête, et la carte dépliée faisait partie de cet en-tête. La carte d'exercice libre est rendue par `ActivityRow`, avec son propre geste sur sa rangée de synthèse. Ce sont deux composants distincts depuis l'origine (en-tête de Circuit et carte d'occurrence).

Correctif livré : même règle (seule la synthèse glisse). Les actions gardent leur rendu propre (blocs colorés côté format, Dupliquer clair et Supprimer rouge côté exercice). **Pour un composant unique**, il faudrait que la carte de format et la carte d'exercice partagent une même carte (synthèse, glissé, zone dépliée) : c'est une refonte des deux rendus, non engagée sans accord.

## Non traité : arrêt ou décision attendue

1. **cf-creer, cf-perimetre, r (circuit autour d'un format) : SCOPE_EXPANSION_REQUIRED.**
   - **Ce qui bloque** : depuis D-645, chaque format posé est enveloppé dans un Circuit d'origine format. `envelopeCandidates` ne propose que des exercices, et un Circuit ne peut pas contenir un Circuit, ni dans le modèle actuel ni dans le modèle cible.
   - **Pourquoi le lot 41 n'y change rien** : il a rendu éligible un « exercice formaté » posé au niveau Séance, forme que D-645 ne produit plus.
   - **Option 1, complète** : étape 4 du lot « Format objet ». Le brouillon porte des Formats, un Circuit peut réunir exercices et Formats, et le dépôt écrit sans abaissement. Le moteur et la migration 046 le permettent déjà.
   - **Option 2, partielle et avec pertes** : un format à un mouvement (un tour, séries groupées) devient un Circuit standard. On perd le modèle d'origine, le nom et la réédition en place, et cf-perimetre reste KO.
   - **Question annexe** : un Circuit d'origine format comme le Renforcement peut-il entrer dans un nouveau Circuit ?
2. **d (exercice libre affiché comme un Death by)** : c'est un « exercice formaté » de l'ancien modèle, enregistré avant D-645 au niveau Séance, avec `format` DEATH_BY sur l'exercice. La Composition le rend comme une carte d'exercice (teinte de l'exercice libre) avec les réglages de son format ; l'exécution suit le format.
   - **Migration proposée** : à la lecture de la séance (`toSessionDraft`), l'envelopper dans une carte de format (Circuit `originModel`), la forme que pose D-645.
   - **Pourquoi je ne l'ai pas faite** : elle change la structure enregistrée et rejoint la décision du point 1 (option 1 : la représenter comme un Format).
3. **a, c, p (rail qui apparaît au repli, soubresaut au déplacement d'un format déplié, carte coupée en deux à l'appui long)** : les vidéos ne sont pas lisibles ici (pas d'ffmpeg pour Windows ARM64). Hypothèse pour a : mesures d'une image en retard (`cardExtensionHeight`, longueurs des liens du rail mesurées) ; le lien de la carte suivante, peint après, passe une image sur la carte repliée. Rien n'a été modifié sans preuve. Il faudrait deux ou trois captures image par image, ou une description du moment exact.
4. **q (performance)** : noté, non traité. Il faut une séance de mesure sur l'appareil (catalogue des mouvements, Séances, Agenda ↔ Routines, changement de jour).
5. **cf-alternees** : à retester une fois le point 1 tranché.

## Arbitrages ouverts (À CLARIFIER)
- **l** : sans repos propre, l'exécution applique toujours la règle Q8 (Récupération du dernier exercice), alors que l'écran montre un trait. Faut-il aussi retirer le repos à l'exécution ? Le trait rouge doit-il bloquer l'enregistrement ? Aujourd'hui, il ne bloque pas.
- **i** : transparence de 80 %, valeur d'appréciation.
- **cf2-modifier-mvts** :
  - buy-in en sélection unique dans la modale (comportement existant) ;
  - limite de 5 mouvements par format (D-572) non appliquée dans la modale.

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** :
  - calculs, moteur d'exécution (hors EMOM « Dans l'intervalle ») et stockage ;
  - formats posés et dépliés ;
  - cartes d'exercice et leur glissé ;
  - catalogue du format non déplié (zone figée D-572 inchangée) ;
  - « + Ajouter » sur une section vide (modale habituelle) ;
  - modale et page de la feuille des paramètres (seul le mode « en place » change).
- **CHANGE** : les points du tableau « Traité ».
- **FORBIDDEN (respecté)** :
  - aucune migration de données ;
  - aucun changement de schéma ;
  - aucune primitive native remplacée.

## Preuves et tests
- Tests adaptés, ancien texte annoté et daté :
  - `FreeExerciseScreen.d608` (la page de réglage est remplacée par la pose directe) ;
  - `CompositionMovementFlow.integration` ;
  - `movementPhaseDurations.a2b.integration` ;
  - `CompositionScreen.circuitActions0411` (trois actions, glissé limité à la synthèse) ;
  - `ExecutionParametersSheet.recovery` (trait sans valeur par défaut).
- Tests ajoutés par les agents :
  - `CompositionScreen.cf2modifier` et `MovementSelectionScreen.cf2modifier` (7 tests) ;
  - domaine `passerEffort.emom.d635`, cas (a) ;
  - `ExecutionScreen.abandonFormat.d635` (annonce, voile) ;
  - `ExecutionMediaZone` (gauche, droite, droite ; plein écran : transparence et glisser borné).
- `tsc --noEmit` : OK. eslint sur les fichiers touchés : 0 erreur nouvelle. Restent 5 erreurs déjà présentes sur HEAD : 4 dans `ExecutionScreen.tsx` et 1 dans `ExecutionMediaFullscreen.tsx`.
- **Résultat des suites larges** (`src/features/sessions`, `src/features/activities`, `src/features/execution`, `src/domain/execution`, `src/shared`) : 3 762 réussis, 17 échecs dans 9 suites.
  - **16 échecs déjà présents** au départ (relevés au commit de départ de D-630) :
    - `ExerciseScreen` ;
    - `CatalogueLifecycle.e7` ;
    - `pre4Story11Controls` ;
    - `ExerciseRecovery`, 2 tests ;
    - `CompositionScreen.r7` ;
    - `compositionRail` ;
    - `compositionDeletion` ;
    - T01-S10 de `CompositionScreen.test`.
  - **1 échec nouveau** : `arbitrages0312`, « ligne à 0 », qui codait l'ancienne valeur par défaut. Il est aligné sur la remarque l et passe (18/18).

## Synchronisation code / documentation
- **A** : f (D-623 et point 3 du prompt ABANDON-FORMAT) ; cf2-modifier-mvts (D-572, Formats § 9.9).
- **B, évolutions demandées par Hermann le 04/12/2026** :
  - b : D-645 étendu à l'exercice libre (la page « Exercice libre » D-608 est remplacée) ;
  - m et l : plus de valeur par défaut pour la Récupération et le repos entre les tours ;
  - s : « Modifier le format » retiré du glissé ;
  - e : seul le résumé d'une carte glisse ;
  - k : marque levée au dépliage ;
  - g, i, n.
  - Les sources normatives sont sur `docs/planification-grille-creneaux` (non fusionnée). Report à faire dans le registre (D-645, D-608, D-638) et le DSF : **non appliqué, à préparer sur la branche docs**.
- **D** : j et o (défilement interne de la feuille en place) ; me-glisse@v2.

## Vérifications sur iPhone
1. **Exercice libre** : Créer → Exercice libre → choisir un mouvement → la carte est posée en bas, dépliée, sans Récupération (trait).
2. **Focus en carte dépliée** :
   - le champ Récupération reste visible et le contenu ne disparaît pas ;
   - Précédent et Suivant fonctionnent ;
   - pas de saut d'écran.
3. **Glissé gauche d'une carte de format** : seule la synthèse glisse ; Renommer, Dupliquer, Supprimer.
4. **Repos entre les tours** sans valeur : trait sur fond rouge ; saisie depuis une case vide.
5. **« Paramètres à vérifier »** : la mention disparaît dès le dépliage.
6. **EMOM et Passer** :
   - EMOM « Dans l'intervalle » : Passer sur A ou B lance A du tour suivant ;
   - Passer grisé sous le voile en fin de séance.
7. **Vidéo plein écran** : cadre transparent, déplaçable de haut en bas.
8. **me-glisse** : gauche, droite, droite, plusieurs cycles.
9. **« + Modifier » d'un format déplié** : mouvements figés en tête.

## Fichiers modifiés
- Composition :
  - `CompositionScreen.tsx`, `FormatCard.tsx`, `CircuitRestLine.tsx`, `CompositionSequence.tsx` ;
  - `FreeExerciseScreen.tsx`, `movementExercises.ts`, `useMovementExerciseIntake.tsx` ;
  - `FormatModelScreen.tsx`, `formatCatalogueSelection.ts`.
- Activités : `ExecutionParametersSheet.tsx`, `MovementSelectionScreen.tsx`, `MovementCatalogueList.tsx`.
- Exécution : `policies/emom.ts`, `ExecutionScreen.tsx`, `media/SwipeBetweenViews.tsx`, `media/ExecutionMediaFullscreen.tsx`.
- i18n : `frExecution.ts`, `enExecution.ts`.
- Tests : les fichiers cités ci-dessus.
- Ce rapport.

## Commit final et état Git
Voir le commit « fix(recette): écarts et remarques du cahier du 04/12/2026 » sur `recette/agenda-axe-20261124`, sans fusion ni push.

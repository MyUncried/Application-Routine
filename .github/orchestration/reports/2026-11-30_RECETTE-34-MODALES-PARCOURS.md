# Recette 34 — modale « Paramètres d'exécution », exercice libre, parcours, photo (30/11/2026)

## Identifiant et objectif

Demande de Hermann (30/11/2026) : « J'ai fais certains tests, tu peux corriger les écarts et les autres remarques ».
Sources : cahier de recette (artefact `DYbwwvFJZPq2HHKm2W8dAy`, collection `results`), relu le 30/11/2026 :

- `constats` (29/11/2026, 23:40) : points a à H, cités dans le registre ch07, D-609 ;
- tests KO : `r29-libelle-focus` (capture IMG_1275), `d577-parcours@v2`, `d578-photo@v2` (captures IMG_1276-1277).

Arbitrage du même jour : le constat H était coupé (« N'utiliser qu'un cadre »). Question posée, réponse de Hermann : un seul cadre
pour toutes les lignes, au lieu des cadres séparés.

## Branche et commit de départ

- Base : `recette/agenda-axe-20261124` @ `7bae1c163` (recette 33 intégrée).
- Branche : `fix/recette-34-modales-parcours` (worktree `C:\Dev\KODJO-R29`).

## Constats et diagnostic

| Point | Constat | Cause | Attribution |
|---|---|---|---|
| a | Page « Exercice libre » : flèche Retour | `cancelIcon: "back"` en page (D-608) | démontrée (code) |
| B | Clavier par-dessus « Pause entre les côtés » / « Récupération » | Hypothèse : dans la page (feuille native), `measureInWindow` peut rendre des positions relatives à la feuille, alors que le haut du clavier est en coordonnées écran ; les lignes du bas restent sous le clavier | plausible, non démontrée (pas d'appareil) |
| c, d | Ordre des lignes de l'exercice libre | D-608 point 5 (ordre de la maquette) | démontrée |
| E | Lignes de 38 dans l'exercice libre, 44 ailleurs | `rowFree` (D-608) | démontrée |
| F | Recherche puis sélection : fiche du mouvement | Hypothèse retenue : Entrée sur une recherche partielle (un résultat affiché) ouvrait la fiche de création, le nom n'étant pas exact | plausible |
| G | À l'échec sans Nombre de séries ni Pause | `quickValueRow` réservé au Renforcement ; `noPauseRow` pour tout départ rapide | démontrée |
| H | Plusieurs cadres séparés | FR-26 (cadres espacés de 8) ; D-608 (bandes espacées de 10) | démontrée |
| r29 | Cadre du focus caché par le trait, trop large | Case du tableau à la largeur de la colonne (`width: "100%"`) ; case agrandie (32 × 1,15) plus haute que la ligne (36), découpée par la ligne et recouverte par le trait suivant | démontrée (code) |
| parcours | Agenda visible entre deux séances ; écran d'exécution sous le voile | `router.replace` d'une modale plein écran (fermeture puis présentation) ; voiles translucides posés sur l'écran d'exécution | démontrée (code) ; rendu à vérifier |
| photo | Caméra arrière | `launchCameraAsync` sans `cameraType` | démontrée |

## Périmètre traité / modifications

- `ExecutionParametersSheet.tsx` :
  - G : `quickFailureRows` — À l'échec, « Nombre de séries » sous Mode (groupe Exécution), Pause dans le groupe Séries ; en variables, aucun des deux (le tableau les porte) ;
  - H : `frameStyle` / `frameDivider` — groupes joints (aucun écart, arrondi en haut du premier et en bas du dernier, trait en tête des suivants) ; messages (refus, EMOM, cycle des phases) sous le cadre ;
  - E : une seule hauteur de ligne (44), `rowFree` retiré ;
  - c : `loadRow` — dans l'exercice libre en identiques, Charge sous la valeur de la série, puis Pause ;
  - d : exercice libre — côté, Pause entre les côtés, Cadence, puis Durée de l'exercice (et signaux), puis Récupération (groupe propre, joint) ; ordre Précédent / Suivant aligné ;
  - a : page — croix (libellé « Fermer l'exercice libre ») ;
  - r29 : cases du tableau et libellé de phase ajustés à leur valeur (marge 12, centrés) ; ligne dont une case est en saisie au-dessus de ses voisines et sans découpe (`activeRow`) ;
  - B : `keyboardTopIn` (page) — haut du clavier exprimé dans le repère des mesures du corps.
- `useSheetKeyboard.ts` : `SheetKeyboardGlide.keyboardTopIn` (facultatif), utilisé par `reveal` et `planGlide` ; sans lui, comportement inchangé.
- `WorkPhasesTable.tsx` : ligne de la phase en saisie relevée et sans découpe.
- `FreeExerciseScreen.tsx` : croix → `onClose` ; Entrée : nom exact ou résultat unique → page ; sinon (aucun ou plusieurs résultats) → fiche de création, comme avant (constaté par le test d'intégration `CompositionMovementFlow` « Pomp », deux résultats).
- `ExecutionScreen.tsx` : séance suivante par `router.setParams` (même modale) ; paramètres facultatifs absents effacés.
- `BeforeSessionScreen.tsx` : séance suivante (`NEXT`) — fond blanc opaque sous les voiles.
- `SessionPhotoCamera.ts` : `cameraType: front`.

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : primitives natives (appareil photo natif, clavier natif, feuilles natives) ; stockage (aucun fichier `data/`) ; règles des
  formats (seuls les affichages cités changent) ; couleurs des cadres ; hauteur des lignes des tableaux (36) ; Renforcement, Superset,
  formats à écran (D-604) ; libellé « 2ème séance ».
- CHANGE : points a à H, focus, parcours, photo (ci-dessus).
- FORBIDDEN respecté : aucune primitive remplacée ; aucune donnée migrée.

## Classe documentaire

Classe B (demandes explicites de Hermann) :
- registre ch07 : nouvelle ligne D-609 (citations, règles, formulations remplacées) ;
- `docs/KODJO-Formats-entrainement-2026-11-02.md` (page « Exercice libre ») : annotation datée, formulations remplacées citées ;
- `docs/DSF-AGENDA-PLANNING-2026-11-19.md` : annotation datée (séance suivante).
B (clavier) et r29 relèvent de règles déjà écrites (D-607 point 1, standard unique du focus) : classe A.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- Nouveau : `src/features/activities/__tests__/ExecutionParametersSheet.recette3011.test.tsx` (6 tests : G, H, E, écran de la séance
  suivante).
- Tests mis à jour (annotés, ancienne attente en commentaire) : `ExecutionParametersSheet.test.tsx` (cadres joints, cases ajustées),
  `.libre.d608` (ordre, hauteurs, cadre unique), `.recovery`, `.phases` (trait de jonction), `FreeExerciseScreen.d608` (Entrée → page,
  nouveau test de recherche partielle, croix), `ExecutionScreen.chain` et `beforeSession.d577` (`setParams`), `SessionPhotoCamera.d578`
  (caméra avant).
- Suite complète : voir le message de livraison.
- Non couvert par Jest : constat B (`keyboardTopIn`, mesures natives) ; rendu du cadre unique, du focus, de l'écran de la séance
  suivante. Jest ne prouve pas le rendu sur iPhone.

## Hypothèses et éléments non traités (À CLARIFIER)

- H : couleur conservée (cadre gris, bandes de l'exercice libre) ; « blanc » n'a pas été appliqué.
- E : les lignes des tableaux (séries, phases) restent à 36 ; la carte du mouvement de l'exercice libre garde sa hauteur.
- a : la croix ferme l'exercice libre sans l'ajouter (« Changer » ramène au choix) — interprétation.
- F : cause retenue par hypothèse (touche Entrée) ; le toucher d'une carte dans les résultats choisit le mouvement (inchangé), puis
  « Ajouter ce mouvement ».
- B : hypothèse du repère des mesures ; si l'écart persiste, une mesure sur iPhone est nécessaire.
- Parcours : le bouton Retour reste sur l'écran de la séance suivante (il arrête le parcours) ; libellé « 2ème » conservé.
- Capture IMG_1276 : le bouton « Fermer » (violet) est à moitié recouvert par « Enregistrer » sur l'écran de fin — non cité, non modifié.
- Le cadre de focus agrandi (32 × 1,15) déborde de 0,4 pt la ligne de 36 du tableau (non découpé désormais).

## Vérifications restant à faire sur iPhone

1. Modale d'un exercice (Composition), puis d'un format : un seul cadre, traits entre les groupes, lignes de même hauteur.
2. À l'échec : « Nombre de séries » sous Mode, Pause après chaque série ; valeur reprise dans la colonne Séries de la page.
3. Exercice libre : croix ; Charge sous Nombre de répétitions ; Durée sous Cadence ; lignes de même hauteur ; recherche « contrac » + Entrée → page.
4. Focus d'une durée de phase, d'un libellé, d'une case du tableau : cadre ajusté au texte, non caché par le trait.
5. Pause entre les côtés et Récupération (page de l'exercice libre puis Composition) : ligne au-dessus du clavier.
6. Parcours de 2 séances : Enregistrer → écran vert opaque, cadre centré, sans Agenda.
7. Photo : caméra avant à l'ouverture.

## Commit final et état Git

Renseignés dans le message de livraison.

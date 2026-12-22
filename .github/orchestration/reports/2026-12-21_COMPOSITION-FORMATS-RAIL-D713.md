# 2026-12-21 — Composition : formats dans le rail (D-720) — état avant code

## Mission

- **Identifiant** : COMPOSITION-FORMATS-RAIL-D713.
- **Objectif** : appliquer D-720 et la spécification `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` en delta sur l'existant en test.
- **Branche** : `feat/composition-formats-rail-20261221`, au commit de départ `5cf313c73`. Ce commit contient `integration/fortime-programmes-20261211` @ `81b90523d`.
- **Worktree** : `C:\Dev\KODJO-FORMATS-RAIL`, créé pour cette mission. La branche existante est suivie, sans aucun changement de branche dans un autre worktree.
- **État** : analyse faite, **aucun fichier applicatif modifié**. Ce rapport consigne l'analyse et les ambiguïtés bloquantes, signalées avant le code comme le demande la mission.

## Sources lues

- La spécification (§1 à §10).
- Le prompt de mission.
- Le registre : D-720 et l'annotation de D-608.
- Figma (`G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP »), en captures :
  - « Exercice, format et circuit repliés (déroulé affiché) » ;
  - « Exercice libre et format AMRAP — exercices dans le rail — buy-in en tours » ;
  - « For time — paramètres globaux du format, option B (bouton Réglages) » ;
  - « For time — paramètres du mouvement déployé (tiroir) » ;
  - « Format Tabata — paramètres globaux (tiroir) » ;
  - « Format Superset — paramètres globaux et locaux (tiroir) » ;
  - « Format Renforcement — paramètres globaux et locaux (tiroir) » ;
  - « Exercice libre — paramètres du mouvement déployé (tiroir) ».
- Écrans restant à lire en détail au moment de leur lot :
  - Death by, Progression, À l'échec ;
  - Superset en tours variables ;
  - 30/30 et HIIT ;
  - EMOM ;
  - rails imbriqués ;
  - séries variables de l'exercice libre.

## Constats sur l'existant (baseline gelée)

- **Formats dépliés** : ils le sont déjà en place dans la Composition (D-642, D-645), avec `FormatModelScreen` en mode `inline`.
  - Les paramètres globaux s'y affichent toujours en lignes (`parameterRows`, 31 + 2 + 2).
  - Les mouvements s'affichent en tableaux : `DimensionBlock` et `SeriesBlock` de `ForTimeBlocks.tsx`.
  - Les paramètres d'un mouvement se déploient sous sa ligne : `ExecutionParametersSheet` en mode `inline`, présentation en lignes.
- **Liste / Déroulé** : le Déroulé affiche déjà la frise des formats (`CircuitFormatTimeline`, vue `TIMELINE`).
- **Données** :
  - [Constat initial — remplacé le 21/12/2026 après la remarque de Hermann, capture du Tabata : « Tabata, 30/30, HIIT : aucune valeur propre au mouvement », « Renforcement : séries et objectif globaux uniquement ». C'était une erreur : il avait été déduit des seules valeurs créées à l'ajout d'un mouvement (`initialMovementValues`), pas de ce que le tableau enregistre.]
  - Tabata, 30/30 et HIIT : intervalle et pause **propres à chaque mouvement**. Ce sont les colonnes Intervalle et Pause du tableau. La valeur globale (`answers.workSeconds`, `pauseSeconds`) sert à défaut.
  - Renforcement et À l'échec : séries, objectif et pause **propres à chaque mouvement** (colonnes Séries, Objectif et Pause). Les valeurs globales servent à défaut.
  - Progression : cellules par série, pour chaque mouvement.
  - Superset : cellules par tour (`cells`).
- **Taille des fichiers concernés** :
  - `CompositionScreen.tsx` : 12 719 lignes ;
  - `ExecutionParametersSheet.tsx` : 7 137 lignes ;
  - `FormatModelScreen.tsx` : 3 919 lignes ;
  - `ForTimeBlocks.tsx` : 1 160 lignes.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE**
  - Données et schéma : `SessionDraft`, structure, `formatModels`, réédition `applyModelReedit`.
  - Calcul des durées et exécution.
  - Valeurs par défaut et bornes de chaque champ.
  - Le nombre de tours propre du buy-in et du buy-out (For time, AMRAP).
  - Le relais de sélection des mouvements (modale de sélection existante, `handMovementsToFormat`).
  - La vue Déroulé et sa frise.
  - L'exercice hors format et les circuits, hors présentation de la récupération.
  - Les primitives natives : roulettes, contrôles segmentés natifs, clavier.
- **CHANGE**
  - Présentation de la carte d'un format dans la Composition :
    - en-tête : illustration, nom, pastilles, durée sur la surface Réglages ;
    - rail et cartes miroir ;
    - libellés de zone servant de bouton d'ajout ;
    - tiroir global en cadres de 173 × 76 ;
    - tiroir du mouvement en cadres de 152 × 76.
  - Exercice libre : tiroir du mouvement.
  - Retrait de la récupération après l'exercice, le format ou le circuit des paramètres affichés.
- **FORBIDDEN**
  - Toute nouvelle donnée ou règle de calcul.
  - Toute migration.
  - Tout remplacement de primitive native.
  - Toute modification hors de la présentation de la Composition : exécution, synthèse, catalogue, programmes.

## Ambiguïtés bloquantes (avant code)

Chacune ne bloque que le contrôle concerné.

1. [Retiré le 21/12/2026 : « Intervalle · Pause (Global | Personnaliser) » s'appuie sur les valeurs par mouvement existantes. Il n'y a pas d'ambiguïté.]
2. [Retiré le 21/12/2026 : les paramètres marqués « * » ont déjà leur valeur par mouvement. « Égaliser » remet la valeur commune. Il n'y a pas d'ambiguïté.]
3. **Ordre du choix de mode** : le Figma du For time montre « Durée | Distance | Répétitions » (Répétitions choisi, à droite). Celui de l'exercice libre montre « Distance | Répétitions | Durée » (Durée choisie, à droite). Faut-il réordonner les segments pour que l'option choisie soit toujours à droite, ou garder un ordre fixe avec Répétitions à droite (§4) ?
4. **« Récupération entre les mouvements » hors « À la suite »** : la spécification la note À clarifier (§6) ; le Figma du For time la montre grisée. Proposition : grisée, comme Figma, en attendant ta décision.
5. **Ampleur** : la mission touche presque toute la présentation de la Composition des formats. Découpage proposé, livré et recetté dans l'ordre :
   - (1) carte : en-tête, surface Réglages, rail, zones-boutons ;
   - (2) tiroir global, avec les steppers ;
   - (3) tiroir du mouvement, formats puis exercice libre, Superset en tableau ;
   - (4) retrait de la récupération.

## Étape 1 — carte du format (21/12/2026)

Décision renumérotée **D-720** le 21/12/2026 par la branche documentaire (D-713 était déjà pris) ; les références du code suivent.

### Réalisé

- **En-tête** (`FormatCard.tsx`) : pastilles sous le nom (`formatCardChips`) — séries ou tours, « 20″ / 10″ » (Tabata, 30/30, HIIT),
  « 15 rép. » (Renforcement), « Toutes les 1′00″ » (Death by), aucune à l'AMRAP ; le résumé texte ne sert plus qu'à VoiceOver.
- **Surface Réglages** : durée en noir gras sur la teinte du format (`tint`), signe « faders » dans un carré de 24 (`params`) ;
  « Sans limite » et « À l'échec » sur deux lignes (Figma `15453:28342`).
- **Tiroir global** : la surface ouvre et ferme les paramètres globaux ; carte repliée, elle déplie et ouvre. L'appui sur la carte
  la déplie ou la replie seulement (tiroir fermé). Format posé depuis la fenêtre Formats : tiroir ouvert.
- **Réglage de durée du porteur** (Temps limite, Durée de chaque bloc, Durée de chaque tour) : retiré de la carte, en tête du tiroir
  global, même saisie en place (`FormatCarrierSettingRow`). Présentation en ligne provisoire : cadres de 173 × 76 à l'étape 2.
- **Libellés de zone = bouton d'ajout** (`ZoneLabelContext`, `ForTimeBlocks.tsx`) : « 1× · + Buy-in · N tours » (For time, nombre de
  tours propre du bloc), « + En boucle · <mode d'exécution> », AMRAP « + En boucle · Jusqu'à la fin des <durée> ». Aucune autre ligne d'ajout.
- **Cartes miroir** : chaque mouvement sur une carte arrondie au fond argenté (Figma `15399:28306`, `experimental_backgroundImage`
  natif de React Native), traits du tableau retirés, cadre du bloc sans liseré. Cases et gestes inchangés (cartes posées sous les lignes).
- **Rail du bloc en boucle** : axe à gauche, flèche vers le bas, retour qui remonte sous la dernière carte (marge de 22).
  Recette du 21/12 (Hermann : « Le rail n'est pas bien positionné », « Les flèches non plus et il manque l'espace de discontinuité
  juste après les flèches ») : axe dans le prolongement du rail de la séance, retour à 33 de l'axe qui passe sous les cartes, U 4 sous
  la dernière carte, flèches dans l'intervalle qui précède la dernière carte (pointes au haut de celle-ci), coupure du trait de 3 après
  chaque pointe (Figma `15399:28303`). Classe A.
  Recette du 21/12, 13h11 (Hermann : « Le rail doit remonter jusqu'a la photo et repartir de la photo. La flèche qui remonte doit
  être centrée entre les deux photos ») : retour au centre des photos, du U à la photo de la dernière carte, puis de photo en photo
  jusqu'au libellé ; flèche vers le haut centrée entre les deux dernières photos, coupure au-dessus de sa pointe. Classe A.
  Recette du 21/12, suite (symbole de boucle, rail relié à l'illustration, axe de la boucle = rail de la séance) : symbole Figma
  `15399:28379` sur l'axe devant « + En boucle » ; rail de la séance jusqu'au haut de l'illustration et depuis son bas, prolongé sous
  les cadres du format déplié ; axe de la boucle au centre de l'illustration, trait du rail de la séance (constantes partagées).
  Classe B : spec §2 complétée, règle du 03/12 annotée « remplacé » pour la carte de format.
  Recette du 21/12, 14h15 et suite (« l'épaisseur du trait n'est pas identique sur toute la boucle ») — mesure pixel par pixel de la
  capture (3×) : rail de la séance 4 px ; rail dans la carte, axe, retour et U de la boucle 5 px ; diagonales (flèches) 7 px, normal pour
  un trait à 45°. Cause : 1,5 pt = 4,5 px, chaque bord arrondi au pixel selon la position. Corrections : (1) abscisse commune
  (`CardRailXContext`, liseré de la carte compris) ; (2) épaisseur du rail ramenée à un nombre entier de pixels (`RAIL_WIDTH` : 4 px
  sur 3×, 3 px sur 2×), pour tous les rails de la Composition ; test : tous les traits droits (séance, carte, format déplié, axe,
  retour, U) ont la même épaisseur. Classe D (rendu, aucune règle).
  Recette suivante (capture recadrée, mesure au pixel) : rail dans la carte et axe de la boucle 1 px à droite du rail de la séance
  (la mise en page arrondit la position de chaque vue par rapport à son parent : liseré de 0,5 = 1,5 px arrondi à 2) ; montant du U
  absent entre la photo et le bas de la carte miroir (caché par la carte, 7 px de vide) ; pointe de la flèche émoussée (chevron fait
  de deux bordures). Corrections : positions ramenées sur la grille des pixels (`snapToPixel`, bord gauche commun `RAIL_LEFT_IN_CARD`) ;
  chevrons en tracé SVG à angle vif (Figma 8 × 5), axe coupé dès la pointe ; montant du U dessiné au-dessus de la carte, de la photo
  au bas de la carte, arrondi du U ramené à 5 pour qu'il commence là. Classe D.
  Recette suivante (21/12) : « Éloigne de 4px les deux cartes de la boucle » (espace de 4 ajouté entre deux lignes du bloc en boucle
  déplié en place, cartes, flèches et glisser compris) ; « Écrit le texte "A la suite" de la boucle de la couleur des titres de
  colonne » ; « Homogénéise la taille du texte de la première ligne de la boucle ou du buy In / out (égale à celle du titre des
  colonnes) » (11 → 12) ; « Le rail en dehors de la boucle doit remonter sur l'autre rail, en respectant l'espace de séparation à la
  jointure » (rail repris sous le U, à 3 de son bas). Rendu demandé explicitement, sans règle métier : classe D.

### Mise à jour de la spec du 22/12/2026 (commits `4eefc3387`, `103587096`, `d593b7145` de la branche documentaire)

Branche avancée en avance rapide (`git merge --ff-only`) sur ces trois commits de documentation, puis appliqués :

- **Deux gestes indépendants** (spec §2 : « l'appui sur la carte ouvre et ferme uniquement les mouvements […] ; la surface Réglages
  ouvre et ferme uniquement le tiroir global, sans agir sur la carte. Les deux états se combinent librement ») : `inlineFormats`
  = mouvements affichés, `inlineFormatSettings` = tiroir global ouvert, chacun basculé par son seul geste ; contenu monté quand l'un ou
  l'autre est ouvert ; mouvements en tiroir propre dans `FormatModelScreen` (`movementsOpen`). Saisie pour un déplacement : les deux se
  ferment (réponse A du 04/12, inchangée). [« carte repliée, elle déplie et ouvre » ; « dépliée par la carte : tiroir global fermé »
  — remplacés.] Classe B.
- **Surface Réglages à deux états** : fond `settingsOpen` (teinte plus foncée, ton sur ton) tiroir ouvert, quelle que soit la carte ;
  durée noire dans les deux états. Valeurs relevées sur les écrans Figma des tiroirs ouverts (For time `#B3DF9A`, AMRAP `#93A8E6`,
  Tabata `#E69595`, Death by `#E9A2CD`, Superset `#95DDE6`, Renforcement `#C395E6`, Progression `#E6C995`) ; EMOM, 30/30, HIIT, exercice
  libre (aucun écran tiroir ouvert) et À l'échec (écran Figma encore rose, orange demandé le 21/12) : même écart de teinte depuis `tint`.
  Classe B.
- **Carte compacte** (Figma `15497:28233`) : mouvements repliés, sous l'en-tête, noms en gris (trois puis « +n mouvements ») et photos
  de 28 chevauchées (trois puis « +n ») en bas à droite ; affichage seul, l'appui ouvre les mouvements. Classe B.

### Preuve PRESERVE (étape 1)

- Données, schéma, calculs, exécution : aucun fichier de `src/domain` modifié (`git diff 4a16256de -- src/domain` vide).
- Valeurs par défaut et bornes : aucune modification des tables de bornes ni des valeurs initiales.
- Buy-in / buy-out : nombre de tours propre seulement lu (`forTimeBlockSeries`) pour le libellé.
- Relais de sélection des mouvements : le libellé de zone appelle le même `onAdd` que l'ancien lien « + Mouvements ».
- Déroulé (frise) : inchangé, toujours commandé par Liste / Déroulé.
- Primitives natives : aucune remplacée ; la saisie de durée reste la case en place existante.

### Écarts et points ouverts

- AMRAP : le buy-in s'affiche « 1× · + Buy-in », sans le nombre de tours dessiné par Figma (« 3 tours ») : ce nombre n'est pas porté
  par les réponses du format (il vient des séries de chaque mouvement). Non inventé ; à reprendre si Hermann le demande.
- Symbole de boucle devant « + En boucle » : ajouté le 21/12 (voir ci-dessus).
- Le rail et les cartes miroir gardent la géométrie des lignes existantes (48, For time variable) ; les hauteurs Figma (54) relèvent
  du tiroir du mouvement (étape 3), qui remplace le contenu déployé sous la carte.

## Tests

- `npx tsc --noEmit` : aucune erreur.
- Nouveaux : `FormatCard.d713.test.tsx` (en-tête, surface, appuis distincts, pastilles), `CompositionScreen.formatsRail0720.test.tsx`
  (dépliage sans tiroir, ouverture / fermeture par la surface, libellés de zone, cartes miroir, rail de boucle) : 10/10.
- Ajustés au comportement voulu : `CompositionScreen.arbitrages0312`, `auditFigma0712`, `mouvementsFormats0612`,
  `FormatModelScreen.blocRecup0712` (paramètres globaux ouverts par la surface ; pastilles à la place du résumé ; réglage de durée
  dans le tiroir).
- Suite `src/features/sessions` (`--maxWorkers=2`) : 2 216 réussis, 19 en échec, 40 ignorés. Les 19 échecs sont **identiques** sur le
  commit de départ `4a16256de` (même liste exacte, worktree temporaire retiré ensuite) : antérieurs, hors périmètre.

## Vérifications sur iPhone (Routine BMAD)

- [Appui sur la carte : déplie / replie seulement ; surface Réglages : ouvre / ferme les paramètres globaux, déplie une carte repliée
  — remplacé le 22/12/2026.] Appui sur la carte : mouvements seulement ; surface Réglages : tiroir global seulement, carte repliée
  comprise ; les deux se combinent.
- Temps limite et durées de bloc / de tour réglés dans le tiroir global.
- Libellés de zone : un appui ouvre la sélection des mouvements de la zone.
- Rendu des pastilles, de la surface, des cartes miroir et du rail (contrôle visuel de Hermann).

- 22/12 : `formatsRail0720` +4 (gestes indépendants dans les deux sens, surface claire / foncée et durée noire, carte compacte),
  `FormatCard.d713` +1 (« +n » au-delà de trois) ; aides de test de `auditFigma0712`, `mouvementsFormats0612`, `blocRecup0712` : appui
  sur la carte puis sur la surface (gestes dissociés).

## Fichiers modifiés

- `src/features/sessions/FormatCard.tsx`, `CompositionScreen.tsx`, `FormatModelScreen.tsx`, `ForTimeBlocks.tsx`.
- `src/shared/i18n/resources/fr.ts`, `enScreensComposition.ts`, `enScreensActivities.ts`.
- 22/12 : `SettingsSurface.tsx`, `FormatsWindow.tsx` (jeton `settingsOpen`), `FormatCard.tsx`, `CompositionScreen.tsx`,
  `FormatModelScreen.tsx`, `fr.ts`, `enScreensComposition.ts`.
- Tests listés ci-dessus ; ce rapport.

## Synchronisation code / documentation

Classe B (D-720, spec §2) : la spécification décrit déjà le comportement livré ; aucun document à modifier pour l'étape 1. Écart AMRAP
(buy-in sans nombre de tours) consigné ci-dessus, non promu en règle.

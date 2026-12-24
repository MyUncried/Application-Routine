# For time — tiroirs global et du mouvement selon Figma

## Identifiant et objectif

- **Identifiant :** `FORTIME-TIROIRS-FIGMA`.
- **Demande de Hermann (23/12/2026) :** « Reprends Figma pour les paramètres globaux et des mouvements du For Time et développe les conformément à ce qui est spécifié (Figma et documentation) ».
- **Contexte :** cette demande fait suite à sa question « Carte for Time : les cadres ne correspondent pas à Figma, pourquoi ? » :
  - « tour fixe / variable est à supprimer » ;
  - « charge, pause entre les séries ».

## Branche et commit de départ

- **Branche :** `feat/composition-formats-rail-20261221`.
- **Commit de départ :** `960d18237`.
- **Intégration :** `integration/fortime-programmes-20261211`, servie par Metro 8081.

## Sources

- **Figma, fichier `G6RY5Ebhgwb4AHIOYDwwvg` :**
  - `15316:28139` : paramètres globaux, option B ;
  - `15533:28309` : paramètres globaux, Mouvements exécutés « À la suite » (récupération) ;
  - `15170:27366` : paramètres du mouvement déployé.
- **Spec :** `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md` :
  - §3 (tiroir global, steppers, « Égaliser », carte « Mouvements exécutés ») ;
  - §4 (For time : Charge · Pause ; carte des deux côtés sans pause entre les côtés ; Cadence).
- **Consigne de Hermann du 10/12/2026 :** « respecte Figma pour la liste des champs, à retirer ou à conserver ».

## Pourquoi l'écart (cause)

Le Lot 1 avait rangé les champs de l'ancien tiroir dans les cadres de l'exercice libre, sans reprendre la liste de Figma :

- le Type de série a été traité comme une règle du format à préserver ;
- les contrôles existants (Sans | Avec) ont été repris tels quels ;
- le tiroir global, hors périmètre du Lot 1, restait l'ancien cadre à lignes.

## PRESERVE / CHANGE / FORBIDDEN

### PRESERVE

- Règles du For time :
  - valeurs par tour sur la carte ;
  - pas de pause au dernier tour ;
  - pas de pause avec un seul tour ;
  - Mouvements exécutés affichés dès deux mouvements en tour ;
  - bornes des réponses.
- Données existantes : séries Identiques déjà enregistrées, récupération entre les blocs déjà saisie.
- Autres formats, exercice libre, page du format (hors format déplié en place).

### CHANGE

1. Tiroir global du For time déplié :
   - cadres « Nombre de tours » et « Temps limite » (steppers) ;
   - carte « Mouvements exécutés ».
2. Tiroir du mouvement :
   - cadres Charge et Pause (steppers, « Égaliser ») ;
   - plus de Type de série ;
   - carte des deux côtés au format For time.

### FORBIDDEN

- Changer une règle d'exécution ou de durée.
- Toucher aux autres formats.
- Inventer la « Récupération entre les mouvements » du For time (voir À CLARIFIER).

## Réalisé

### Tiroir global (Figma `15316:28139`), `FormatModelScreen.tsx`

`forTimeGlobalFrames` remplace le cadre à lignes du For time déplié en place.

- **Cadres « Nombre de tours » | « Temps limite » :**
  - 173 × 76, titre centré ;
  - stepper de 146 (boutons gris argent) ;
  - la valeur reste la case existante, saisissable au clavier (`stepRow(..., { bare: true })`).
- **Temps limite :** pas d'une minute ; sous 1′00″, « Sans limite » ; + depuis « Sans limite » donne 1′00″.
- **Carte « Mouvements exécutés » :**
  - options À la suite | En alternance, pictogramme de l'ordre (A A B B, A B A B) ;
  - l'option choisie prend la teinte du format ;
  - liseré à la teinte du format.
- **Retirés :** menu Exécution et ligne « Récupération » (récupération entre les blocs). Figma ne les a pas.

### Tiroir du mouvement (Figma `15170:27366`), `ExecutionParametersSheet.tsx`

- **Nouvelle prop `forTimeTours`** : charges et pauses de chaque tour, fournies par `FormatModelScreen`. Une modification relit la feuille (`parametersRevision`), comme une saisie au tableau.
- **Cadre Charge :**
  - trait « — » (sans), valeur, ou « Égaliser » (pictogramme de la charge) quand les tours diffèrent ;
  - toucher « Égaliser » met tous les tours à la valeur du premier tour renseigné ;
  - − / + règlent tous les tours (pas de 1 kg) ;
  - toucher le trait active la charge et met le focus sur la case de la carte, comme le « Avec » existant.
- **Cadre Pause :**
  - mêmes règles que la Charge, sur la grille des pauses ;
  - absent avec un seul tour ;
  - − depuis une pause activée sans valeur ramène au trait (Sans).
- **Type de série « Tour fixe / variable » :** retiré au For time.
- **Carte « Exécution des deux côtés ? » :**
  - avec Oui, Par côté à gauche et Alterné à droite, à parts égales (spec §4) ;
  - jamais de pause entre les côtés, ni de point de pause.
- **Inchangés :** Mode, Bip de cadence, nombre de séries d'un Buy-in ou d'un Buy-out.

### Autres fichiers

- `MovementDrawerKit.tsx` : `DrawerFrame` reçoit `centered` (titre centré).
- Libellés : « Égaliser » / « Equalize », « Mouvements exécutés » / « Movements performed ».

## Synchronisation code / documentation

- **Classe B**, avec la consigne Figma du 10/12/2026 et la demande du 23/12/2026.
- **Spec §4 :**
  - ligne For time du tableau mise à jour ;
  - nouveau paragraphe « For time : tiroirs selon Figma » ;
  - les éléments remplacés sont annotés.
- **Registre, chapitre 07 :**
  - D-681 (2) annotée « remplacé le 23/12/2026 » pour le tiroir du mouvement ;
  - D-648 annotée : ligne « Récupération » retirée du tiroir global du For time déplié, valeur conservée.

## À CLARIFIER

**« Récupération entre les mouvements » avec À la suite** (Figma `15533:28309` ; spec §3 : « Pour le For time, le champ de récupération est un champ de saisie ») :

- le For time n'a plus aucun repos depuis le 17/11/2026 ;
- la construction du For time ne jouerait pas cette récupération.

Le champ n'est donc pas affiché, et la carte garde ses deux options côte à côte (pas de mise en page « bande + champ »). Il faut trancher : faut-il ajouter cette récupération à l'exécution du For time ?

## Tests

- `tsc --noEmit` : aucune erreur.
- `CompositionScreen.mouvementsFormats0612` :
  - tests mis à jour : liste des lignes du For time, steppers à la place de Sans | Avec, retour au trait par − ;
  - retirés, avec annotation : le test « séries Identiques », et le For time des « lignes de 31 » ;
  - deux tests ajoutés : tiroir global (cadres, − / +, Temps limite, options) et « Égaliser » des pauses.
- `FormatModelScreen.blocRecup0712` : For time retiré du test de la ligne « Récupération », avec annotation.
- Suites `sessions` et `activities` : voir la section « Résultats ».

## Résultats

- **Suites ciblées :**
  - `mouvementsFormats0612` et `blocRecup0712` : tous les tests passent ;
  - les deux nouveaux tests passent.
- **`src/features/sessions` et `src/features/activities` :** 14 suites en échec, 47 tests.
  - 12 suites de `sessions` (44 tests) échouaient déjà au départ du Lot 1, à l'identique.
  - `ExecutionParametersSheet.test` (activities, 2 tests) échouait déjà au départ du Lot 1.
  - `CompositionScreen.recette1` (« ancien modèle : carte à compléter… », exercice libre) : refait sur le commit de départ `960d18237` dans un dossier de travail temporaire, il échoue aussi, avec la même erreur. Cet échec n'est donc pas introduit par cette mission ; il est sensible à la minuterie de l'animation de fermeture.
- **Conclusion :** aucune régression introduite.

## Vérifications sur iPhone

- Tiroir global du For time : cadres, steppers, carte « Mouvements exécutés ».
- Tiroir d'un mouvement : Charge et Pause, « Égaliser », carte des deux côtés.

## Fichiers modifiés

- `src/features/sessions/FormatModelScreen.tsx`
- `src/features/activities/ExecutionParametersSheet.tsx`
- `src/features/activities/MovementDrawerKit.tsx`
- `src/shared/i18n/resources/fr.ts`, `enScreensActivities.ts`, `frExecutionParameters.ts`, `enExecutionParameters.ts`
- `src/features/sessions/__tests__/CompositionScreen.mouvementsFormats0612.test.tsx`
- `src/features/sessions/__tests__/FormatModelScreen.blocRecup0712.test.tsx`
- `docs/KODJO-Composition-formats-dans-le-rail-2026-12-20.md`
- `docs/Specifications-fonctionnelles/07 – Registre des décisions de conception.md`

## Reprise du 24/12/2026 — récupération entre les mouvements

- **Demande :** Hermann, 24/12/2026 : « La récupération entre les mouvements doit continuer d'exister, ce qui n'existe pas c'est la récupération après l'exercice ».
- **Classe B.** Le point À CLARIFIER est levé. La spec §4 et le registre (D-680 (2)) sont annotés.
- **Construction** (`formatModels.ts`) : avec « À la suite », chaque mouvement de la boucle, sauf le dernier, reçoit `recoveryBetweenSeconds` (0 sans valeur). Buy-in, Buy-out, dernier mouvement et « En alternance » restent à 0 : aucune récupération après l'exercice.
- **Réouverture** (`formatReedit.ts`) : la valeur est relue sur les mouvements de la boucle ; une valeur nulle laisse la case vide.
- **Tiroir global** (`FormatModelScreen.tsx`, Figma `15533:28309`) :
  - avec « À la suite », la miniature de l'autre mode (pictogramme seul, un appui la choisit), la carte du mode choisi et le cadre « Récupération entre les mouvements » (champ de saisie, sans stepper) ;
  - glissement en 500 ms et fondu en 600 ms (`motion.ts`) ;
  - le champ entre dans l'ordre du clavier, après le Temps limite.
- **Tests :**
  - `formatModels.forTimeRecovery2412` (nouveau, 3 tests) ;
  - test « tiroirs selon Figma » complété (champ présent seulement avec « À la suite », saisie de 30″).
- Titre du cadre « Temps limite » aligné sur Figma (« Temps limite (optionnel) » reste dans les autres écrans) ; `CompositionScreen.auditFigma0712` ajusté (annotation).
- **Résultats** (`src/domain` + `src/features/sessions`) : 14 suites en échec avant ajustement, dont `auditFigma0712` (titre, corrigé : 22/22) ; les 13 autres sont celles déjà en échec au départ (12 de la base du Lot 1 et `recette1`, vérifiée au commit `960d18237`). Aucune régression.

## Correction du 24/12/2026 — ligne « Temps limite » en doublon

- **Demande :** Hermann, 24/12/2026 : « Retirer la ligne Temps limite, elle fait doublon avec le cadre » ; « Pourquoi est-elle là ? ».
- **Cause :** la Composition ajoute en tête de tout tiroir global la ligne du réglage de durée du format porteur (`globalHead`, D-720 §3). Le cadre « Temps limite » ajouté le 23/12 la remplace pour le For time, mais cette ligne n'avait pas été retirée.
- **Correction** (`FormatModelScreen.tsx`) : la ligne n'est plus affichée quand les cadres du For time sont présents. AMRAP et EMOM sont inchangés.
- **Classe B.** La spec §4 est annotée.
- **Tests :** `arbitrages0312`, `auditFigma0712` et `mouvementsFormats0612` passent, sauf l'échec déjà présent avant la mission (`arbitrages0312`, exercice déplié D-642). `tsc` : aucune erreur.

## Correction du 24/12/2026 — paramètres globaux et des mouvements

- **Demandes de Hermann :** citées dans la spec §4. **Classe B** : spec §4 (tableau et paragraphe), registre (règle du 17/11 : « Pause de changement de côté » annotée).
- **Paramètres globaux :**
  - « Sans limite » rogné : il n'y a que 90 entre les boutons, et la marge du champ (10) faisait déborder le texte. `TableCell` reçoit `compact` (marge 4), utilisé seulement dans les steppers du For time.
  - Carte « Mouvements exécutés » : même mécanique que la carte des deux côtés de l'exercice libre :
    - En alternance à gauche, À la suite à droite ;
    - largeurs calculées sur la largeur mesurée de la carte : deux moitiés en alternance ;
    - À la suite : tuile de 44 pour En alternance, le reste de la moitié gauche pour À la suite, la moitié droite pour la récupération, du haut au bas de la carte (marges conservées) ;
    - changement de largeur en 500 ms, fondu en 600 ms.
- **Paramètres des mouvements :**
  - signe de la charge retiré devant « Égaliser » ;
  - titre du cadre : « Pause (séries) » ;
  - un seul tour : le cadre reste, avec un trait et les boutons − / + désactivés ;
  - pause entre les côtés : même rendu que l'exercice libre (`sideSettingsShown` ouvert au tiroir du mouvement d'un For time) — une ligne avec une seule série ; avec plusieurs séries, Par côté, le cadre de la pause et sa pastille. La pause reste dans les paramètres du mouvement, et l'exécution la joue comme pour tout exercice.
- **Tests (`mouvementsFormats0612`) :**
  - ordre des options et largeurs (162 / 162, puis 44 / 112, retour à 162 / 162) ;
  - titre « Pause (séries) » ;
  - un seul tour : trait et boutons désactivés ;
  - pause entre les côtés avec un tour et avec plusieurs tours.
- **Résultats** (`src/features/activities` et suites `CompositionScreen*` / `FormatModelScreen*`) : 6 suites en échec.
  - 5 échouaient déjà au départ : `ExecutionParametersSheet.test`, `arbitrages0312`, `deposeFormat0412`, `r7`, `CompositionScreen.test`.
  - `formatsRail0720` échoue seulement sous la charge de la suite complète : lancé seul, il passe deux fois (11/11).
  - Conclusion : aucune régression. `tsc` : aucune erreur.

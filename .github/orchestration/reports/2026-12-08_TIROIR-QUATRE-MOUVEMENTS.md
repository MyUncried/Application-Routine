# 2026-12-08 — TIROIR-QUATRE-MOUVEMENTS

## Identifiant et objectif

Demande de Hermann du 08/12/2026, pendant la recette iPhone, après la validation du tiroir de la carte d'exercice libre (`2026-12-08_TIROIR-SAUTS-OUVERTURE.md`) :

> « La même animation doit être appliquée pour les mouvements suivants :
> * Déploiement et repli des paramètres d'un mouvements
> * Déploiement et repli des paramètres avancés
> * Ajout / suppression d'un ligne de du tableau des séries
> * Affichage / Disparition de la ligne des résultats mesurés »

Précision de Hermann : « Paramètres d'un mouvement : Dans un format déplié, cliquer sur un mouvement pour faire apparaître ses paramètres, ou les cacher. »

## Branche et commit de départ

`feat/distance-lot-1-socle-exercice-libre` (worktree `C:\Dev\KODJO-DISTANCE`, servi par Metro à l'iPhone), départ `61d7347f1`. PR #468, sans fusion.

## Périmètre demandé / traité

Les quatre mouvements cités, et seulement eux. Les autres apparitions de la feuille des paramètres gardent la révélation par le bas.

## Constats

- **Paramètres d'un mouvement (format déplié)** et **paramètres avancés (exercice libre déplié)** : posés et retirés d'un coup, sans animation.
- **Lignes du tableau des séries** : révélation par le bas (`SheetMotionView`). Le contenu sortait de sous la barre du dessous ; c'est l'inverse du tiroir.
- **Ligne « Résultat mesuré »** : posée et retirée d'un coup.
- Contrainte technique : dans la feuille, les cadres voisins suivent les changements de place par des transitions de mise en page Reanimated (`LinearTransition`). Le proxy des animations de mise en page traite chaque mutation, celles de Reanimated comprises. Un tiroir qui change la mise en page à chaque image ferait relancer ces transitions à chaque image, et les voisins traîneraient derrière le bord du tiroir. Pour les deux éléments placés entre de tels voisins (lignes des séries, ligne « Résultat mesuré »), le tiroir est donc fait avec les animations de mise en page de la feuille : même durée et même courbe que la transition des voisins.

## Modifications

- `src/features/sessions/DrawerReveal.tsx` (nouveau) : zone en tiroir commune. Elle reprend `useCircuitCardsReveal` en mode tiroir, le mécanisme validé sur la carte d'exercice libre et la carte de format. Elle garde le dernier contenu pendant la fermeture et prévient l'appelant à la fin (`onClosed`).
- `FormatModelScreen.tsx` : les paramètres d'un mouvement du format déplié sont en tiroir. Un mouvement replié garde sa zone jusqu'à la fin du mouvement (`closingParameters`).
- `ExecutionParametersSheet.tsx` :
  - paramètres avancés de l'exercice libre déplié en tiroir (`advancedDrawer`) ;
  - lignes du tableau des séries : `SheetMotionView drawer` ;
  - ligne « Résultat mesuré » dans un `SheetMotionView drawer`.
- `SheetMotion.tsx` :
  - nouvelle option `drawer` : le contenu entre depuis le haut (`drawerContentEntering`, translation de −hauteur à 0) et sort vers le haut (`drawerContentExiting`) ;
  - le cadre de découpe s'ouvre toujours de haut en bas.
- Test : `ExecutionParametersSheet.test.tsx`.
  - Les fonctions de tiroir sont admises dans le contrôle « aucune opacité animée ».
  - Nouveau test `r0812 tiroir` : sens du contenu, et lignes du tableau des séries branchées sur le tiroir.

## Preuves et tests

- `src/features/activities` (sans la partie formats) : 1 225 réussis. Le seul échec relevé était le contrôle Q41, mis à jour pour admettre les nouvelles fonctions de tiroir. Après correction, `ExecutionParametersSheet.test.tsx` passe à 279 / 279.
- `src/features/sessions` : 2 132 réussis et 17 échecs, tous préexistants :
  - 3 déjà relevés (`r7`, `CompositionScreen.test` ×2) ;
  - 14 dans `CatalogueLifecycle.e7`, `ExerciseRecovery`, `ExerciseScreen`, `compositionDeletion`, `compositionRail` et `movementPhaseDurations.a2b`. Ces 14 ont été relancés sur le commit de départ, dans un worktree temporaire (retiré, jonction supprimée d'abord) : ils échouent aussi, 14 / 14.
- `npx tsc --noEmit -p .` : 0 erreur.

## Hypothèses non démontrées

- Aucun test automatique ne joue les animations.
- La synchronisation sur iPhone n'a pas été vérifiée : bord du tiroir et voisins, contenu natif hors du flux pendant l'ouverture.
- Dans la carte d'exercice libre dépliée, le bas de la carte et les cartes de la Composition situées dessous suivent la mise en page de la feuille. Pour les lignes des séries et la ligne « Résultat mesuré », ce déplacement reste celui d'aujourd'hui : il n'a pas été changé.

## Éléments non corrigés / hors périmètre

Les autres révélations de la feuille (Côtés, Phases, tableau à l'ouverture, etc.) ne sont pas citées et restent inchangées.

## Vérifications sur iPhone

Vérification de mouvement faite en direct par Hermann, sans ligne au cahier (règle « pas de test visuel ») :

- format déplié : toucher un mouvement, puis le toucher de nouveau ;
- exercice libre déplié : ouvrir et fermer « Paramètres avancés » ;
- séries variables : augmenter puis diminuer le nombre de séries, et retirer une ligne ;
- Distance : afficher et masquer la ligne « Résultat mesuré ».

Attendu : extension lente de haut en bas, contenu qui sort de sous l'élément du dessus ; repli de bas en haut, contenu qui disparaît dessous.

## Synchronisation code / documentation

Classe B : demande explicite de Hermann.

- `docs/Specifications-fonctionnelles/12 – Architecture technique.md` § « Animations de mise en page » : complément daté ajouté, texte d'origine conservé.
- Aucun autre document dépendant n'a été trouvé (recherche « révélation par le bas »). Les mentions restantes sont dans des artefacts PRE-4 historiques, non normatifs pour ce lot.

## Fichiers modifiés

`src/features/sessions/DrawerReveal.tsx`, `src/features/sessions/FormatModelScreen.tsx`, `src/features/activities/ExecutionParametersSheet.tsx`, `src/features/activities/SheetMotion.tsx`, `src/features/activities/__tests__/ExecutionParametersSheet.test.tsx`, `docs/Specifications-fonctionnelles/12 – Architecture technique.md`, ce rapport.

## Commit final et état Git

Voir le commit qui contient ce rapport (`git log`) ; branche poussée sur la PR #468.

## Complément — même jour : retours de Hermann sur iPhone

> « Paramètres avancés : ok pour le repli, pas pour le déploiement (voir la vidéo) ; Tableau des séries : ok pour l'ajout de série, pas pour la suppression ("+ Ajouter une série" chevauche la ligne supprimée) ; Ligne "Mesure du résultat" : Affichage : KO, la ligne de séparation apparaît à la fin. Elle doit être présente tout le temps, se dédoubler au début (l'une reste sur place, l'autre descend). […] Retrait : KO, la ligne de séparation sous "Condition d'arrêt" doit rester visible tout le temps et se confondre à la fin avec celle qui remonte vers elle. Paramètre des mouvements : Repli : ok ; Déploiement : KO, il n'y a pas d'effet tiroir, juste une apparition très rapide. »

### Constats et modifications

- **Paramètres d'un mouvement, déploiement** : la zone est montée au toucher, déjà ouverte ; le tiroir la posait ouverte, sans mouvement. `DrawerReveal` la voit d'abord fermée, puis l'ouvre au rendu suivant.
- **Suppression d'une série** : la zone « + Ajouter une série » n'avait pas de transition de place (`transition={false}`). Elle sautait à sa place pendant que la ligne retirée se refermait. Elle glisse désormais avec la même transition que le tableau.
- **Ligne « Mesure du résultat »** : son séparateur était dans le contenu qui glisse ; il sortait en dernier. Nouvelle option `fixedTop` de `SheetMotionView` : le séparateur reste immobile en haut du cadre de découpe, et la ligne du cadre suivant descend ou remonte avec le bord du tiroir.
- **Paramètres avancés, déploiement** : vidéo non reçue ; non traité.

### Tests

- `ExecutionParametersSheet`, `drawerSettle.r0812`, `FormatModel*` : 448 réussis, 0 échec.
- `npx tsc --noEmit -p .` : 0 erreur.

### Synchronisation

Classe A : le code rejoint la demande déjà consignée ci-dessus.

### Paramètres avancés, déploiement (vidéo `ScreenRecording_12-08-2026_18-19-45`)

- Lecture à 30 i/s : au toucher, la zone s'ouvre de quelques points ; puis le cadre de la carte s'allonge jusqu'à sa hauteur finale, vide, en 0,5 s environ, et le contenu (« De chaque côté », « Cadence ») descend ensuite dans cet espace. Le cadre devance le tiroir.
- Cause probable (non tracée sur l'iPhone) : dans la feuille, les cadres et le corps suivent les changements de place par des transitions de mise en page ; le tiroir de la carte (`DrawerReveal`), qui change la hauteur à chaque image, ne leur est pas synchronisé.
- Modification : paramètres avancés en tiroir de la feuille (`SheetMotionView drawer`), comme les lignes du tableau des séries, dont l'ajout est validé : le cadre de découpe et les voisins suivent la même transition. Le repli passe aussi par ce tiroir (même sens : bas vers haut, contenu sous la ligne « Paramètres avancés »).
- Tests : `ExecutionParametersSheet*`, `FreeExercise*` : 487 / 487 ; `tsc` : 0 erreur.

### Retours suivants (même jour)

> « Mesure de résultat : à aucun moment la ligne de séparation après la condition d'arrêt ne doit disparaître. Ajout d'une série : la ligne de séparation entre les deux dernières lignes apparaît en dernier, elle ne doit jamais disparaître (lorsque le bord bas descend, cette ligne le remplace immédiatement). Paramètres avancés : l'apparition n'a pas changé, le retrait a été changé et n'est plus correct (il faut remettre le retrait comme avant, c'était bien). »

- **Séparateurs** : le trait immobile (`fixedTop`) était un `Separator`, lui-même animé (cadre de 0 à 1 point sur 800 ms) : il n'apparaissait qu'à la fin. Il devient un trait simple, sans animation, posé par-dessus le contenu, hors du flux (aucune hauteur ajoutée). Même trait en tête de chaque ligne du tableau des séries (sauf ligne saisie) : le bord de la ligne glissait avec son contenu et n'arrivait qu'en dernier.
- **Paramètres avancés** : retour au tiroir de la carte (`DrawerReveal`), repli comme avant. L'ouverture n'a pas changé avec l'autre mécanisme : l'hypothèse « transitions non synchronisées » est donc écartée. Cause à établir : trace temporaire `[tiroir]` posée dans Metro (non committée).
- Test ajusté : `contre-recette du 30/10` ignore le trait de tête immobile (double du bord de ligne, pas un séparateur).
- Tests : `ExecutionParametersSheet*`, `FreeExercise*` : 487 / 487 après ajustement ; `tsc` : 0 erreur.

### Paramètres avancés, déploiement (suite)

> Hermann : « Tout est ok, sauf paramètres avancés lorsqu'on les déplie. Le contenu des lignes apparaît en décalé par rapport à l'extension de la carte, et n'apparaît pas de bas en haut. »

- Trace Metro (retirée) : la zone du tiroir s'ouvre régulièrement de 0 à 70 points en 800 ms, contenu mesuré une fois (70) ; le tiroir lui-même est correct.
- Vidéo `ScreenRecording_12-08-2026_19-09-09` : la carte s'allonge d'avance, vide, puis le contenu apparaît, découpé.
- Cause retenue (déduite, non tracée) : le corps défilant de la feuille (`SheetMotionScrollView`) a une transition de mise en page. Le tiroir change la hauteur à chaque image ; la transition repart à chaque image et le cadre du corps, qui découpe le contenu, reste en retard sur la carte de la Composition, qui suit la mise en page aussitôt.
- Modification : pendant le déploiement des paramètres avancés seulement (`DrawerReveal onMovingChange`), le corps n'a pas de transition propre (`SheetMotionScrollView transition={false}`). Le repli est inchangé.
- Essai abandonné (non livré) : contenu gardé monté tiroir fermé.
- Tests : `ExecutionParametersSheet`, `drawerSettle.r0812` : 282 / 282 ; `tsc` : 0 erreur.

### Paramètres avancés, déploiement (cause trouvée)

> Hermann : « le comportement n'a pas changé : chaque ligne semble se dévoiler de haut en bas indépendamment sur sa ligne, mais elles n'apparaissent pas de dessous la ligne Paramètres avancés. Ce que je cherche c'est que, comme pour l'apparition des paramètres des mouvements, les lignes déroulent de bas en haut en sortant de derrière la ligne des paramètres avancés. »

- Cause : les lignes et séparateurs du contenu sont des `SheetMotionView` avec leur propre révélation à l'entrée ; montés avec le tiroir, ils la jouaient chacun sur sa ligne, par-dessus le mouvement du tiroir.
- Modification : contenu du tiroir dans `SheetMotionGroupMount` (entrées ignorées au montage) ; seul le tiroir le dévoile.
- La modification précédente (corps sans transition pendant le déploiement, `56093f758`) est retirée : hypothèse démentie (« le comportement n'a pas changé »).
- Tests : `ExecutionParametersSheet` 279 / 279 ; `tsc` : 0 erreur.

### Paramètres avancés, déploiement (vidéo `ScreenRecording_12-08-2026_20-36-18`)

- Lecture à 30 i/s : au départ, la ligne « Cadence » (dernière) apparaît en haut de la zone, comme attendu ; elle sort ensuite par le bas, et « De chaque côté » se dévoile de haut en bas, la zone découpant le bas du contenu. Le contenu descend plus vite que le bord de la zone.
- Cause retenue : à l'ouverture, le contenu suit une translation (`transform`, appliquée aussitôt) ; la hauteur de la zone (`minHeight` / `maxHeight`, mise en page) passe par la validation de la mise en page de la feuille et de la Composition, et arrive en retard.
- Modification : option `anchorsBottom` de `useCircuitCardsReveal` / `DrawerReveal`, posée sur les paramètres avancés seulement. Pendant l'ouverture, le contenu hors du flux est accroché au bord bas de la zone (`bottom: 0`, même calcul de mise en page), sans translation. Fermeture, carte d'exercice libre et paramètres d'un mouvement inchangés.
- La modification `SheetMotionGroupMount` (lignes dévoilées par le seul tiroir) est conservée.
- Tests : `drawerSettle`, `CircuitHeader*`, `FormatCard*`, `ExecutionParametersSheet` : 334 / 334 ; `tsc` : 0 erreur.
- « Repos entre les tours » : alignement visible dans la même vidéo (pastille sur le bord droit des cadres de valeurs).

### Paramètres avancés, déploiement — analyse détaillée et reprise de la solution de la carte

> Hermann : « L'animation des paramètres avancés n'a pas du tout changé. Rien n'a changé. Peux tu d'abord analyser en détail la cause de cette animation ? La cible est déjà réalisée sur d'autres objets, ne peux tu pas reprendre la même solution ? »

Analyse :
- Trois essais sans effet visible (corps sans transition, `3c322c788` puis retiré ; tiroir de la feuille ; contenu accroché au bord bas, `3916ce6a7`, retiré) : la cause n'est ni la transition de mise en page de la feuille ni le calcul de la translation. Metro a bien servi les nouveaux paquets (lignes « iOS Bundled »), et la correction du « Repos entre les tours » est visible : les essais étaient bien chargés.
- La trace du 19:09 montre une zone qui grandit régulièrement (0 → 70 en 800 ms), alors que la vidéo montre un bord en retard sur le contenu : la hauteur posée par Reanimated est juste, mais elle est défaite entre deux images.
- Comparaison avec les deux tiroirs validés : la carte d'exercice libre avait exactement ce défaut à l'ouverture (« zone fermée / ouverte en alternance »). Cause démontrée alors par trace : la carte mesure sa hauteur à chaque image (`handleExtensionLayout` → `setCardExtensionHeight`, queue du rail) et en fait un rendu React par image ; ces rendus ramènent la zone animée à sa valeur React. Correctif validé : mesures gardées pendant le tiroir de la carte (`inlineDrawer.animating`), posées à la fin.
- Les paramètres avancés sont un tiroir DANS cette carte : pendant leur mouvement, la carte n'est pas en mouvement (`inlineDrawer.animating` faux) ; la hauteur de la carte change à chaque image, d'où un rendu React par image, ce qui reproduit le défaut corrigé pour la carte. Les paramètres d'un mouvement (page du format) n'ont pas de tel conteneur : ils fonctionnent.

Modification (même solution) :
- `DrawerReveal` prévient son conteneur de son mouvement (`DrawerMotionContext`) ; la carte d'exercice libre de la Composition garde ses mesures pendant le mouvement d'un tiroir qu'elle contient, comme pendant le sien, et les pose à la fin.
- Essai `anchorsBottom` (`3916ce6a7`) retiré : mécanisme de la carte validée rétabli à l'identique. `SheetMotionGroupMount` conservé.
- Tests : `drawerSettle`, `CompositionScreen.tdepli`, `.incident0111`, `.arbitrages0312`, `ExecutionParametersSheet` : 309 / 309 ; `tsc` : 0 erreur.
- Hypothèse non démontrée sur l'iPhone (pas de trace des rendus cette fois) ; à valider par Hermann.

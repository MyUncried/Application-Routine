# 2026-12-27 — REFONTE-PANNEAU-FILTRE

## Objectif

Refaire d'un bloc le panneau de filtre des catalogues : voile, fenêtre, pointe, pastilles hors voile, fondus. Il s'agit d'une refonte technique, sans changement de comportement voulu.

Décision de Hermann du 27/12/2026 :
- Hermann : « tu es certain de bien optimiser, plus de patchwork... » ;
- proposition : « Un seul composant pour le panneau de filtre. Voile, fenêtre, pointe, pastilles hors voile, fondu à l'ouverture, à la fermeture et d'une pastille à l'autre : tout serait conçu d'un bloc. Plus de couches empilées au fil des retouches. » ;
- réponse de Hermann : « oui ».

Demandes ajoutées pendant la mission (recette de 23:20, menu des spécialités d'une carte) :

> « Catalogue séance : le voile n'est pas bien positionné par rapport à la pastille, la fenêtre doit s'ouvrir vers le haut s'il n'y a pas la place en bas, le glissement doit s'arrêter avec ralenti et pas brutalement, la fenêtre peut être agrandi si nécessaire. »

## Branche et commit de départ

- Branche : `refonte/panneau-filtre`.
- Worktree : `C:\Dev\KODJO-PANNEAU`.
- Base : `origin/integration/fortime-programmes-20261211` au commit `199200e75`.

## Périmètre

**Demandé :**
- un seul voile, dans un seul repère ;
- une seule source pour la position de la pastille ;
- un seul orchestrateur des fondus ;
- suppression du code mort ;
- les quatre demandes de 23:20.

**Traité :** tout le périmètre demandé.

**Hors périmètre :** les écrans du Calendrier et les onglets de l'Agenda. Un autre agent travaille dessus et aucun de ces fichiers n'a été touché.

## PRESERVE / CHANGE / FORBIDDEN

**PRESERVE :**
- voile noir à 27 % sur tout l'écran, barre d'onglets et bouton « + » compris ;
- pastilles nettes et touchables :
  - une autre pastille ouvre son panneau ;
  - la même pastille le ferme ;
  - la croix efface ;
- un appui sur le voile ou sur le bouton rond voilé ferme le panneau et garde les choix ;
- menu d'une carte : tout est voilé sauf le menu et la pastille, et un appui n'importe où ferme le menu ;
- fenêtre :
  - titre centré, au pluriel ;
  - groupes en texte normal de 15, avec leurs marges ;
  - pied en noir, nombre en gras ;
  - ombre 0 / 12 / 24 à 28 % ;
- pointe : un seul contour, même fond, même liseré et même ombre que la fenêtre, sous le centre de la pastille, et elle suit le défilement ;
- fondus de `motion.ts` ;
- d'une pastille à l'autre : voile inchangé et fondu enchaîné des fenêtres ;
- rangée :
  - ordre de base ;
  - pastilles filtrées en tête à la fermeture, avec glissement ;
  - disparition en cercle derrière le bouton (cache rond) ;
  - retour au début après un réordonnancement.

**CHANGE :**
- architecture du voile, de la mesure et des fondus ;
- les quatre demandes de 23:20.

**FORBIDDEN :**
- Calendrier et Agenda ;
- primitives natives : le `ScrollView` reste natif, enveloppé par Reanimated, sans réimplémentation ;
- fusion, rebase ou push.

## Analyse historique

- **`123f09473`, `4f81e4ffd`** : premier voile, posé dans le panneau, puis voile du menu de la carte (tracé SVG percé, `veilWithHole`).
- **`c32d8f195`** : « tout sauf la fenêtre et les pastilles ». Trois mécanismes :
  - bandes au-dessus et au-dessous de la rangée (`FilterRowVeil`) ;
  - voile de la rangée sous les pastilles (`rowVeil`) ;
  - voile rond du bouton (`maskVeil`).
- **`c9c9a6261`** : le voile de l'hôte est sorti du panneau (`FadePresence`) et les panneaux passent en fondu enchaîné (`FadeCrossPresence`).
- **`31a789afe`** : repère de la couche (`useTabsOverlayTop`), puis nouvelle mesure de la pastille après l'appui (`onMeasurePill`). Le point touché (`pressedRect`) reste la première source.

**Cause démontrée par le code :**
- les trois voiles étaient calculés dans des repères différents et avec des fondus indépendants. C'est l'origine des bandes plus sombres ou plus claires ;
- la position venait de deux sources successives ;
- la carte restait sur `pressedRect`. Ce calcul est relatif à l'élément touché, ici le libellé intérieur, d'où le trou décalé d'environ 10 pt que Hermann a constaté à 23:20.

## Architecture retenue

### `DimensionPanelLayer` (`src/shared/ui/CatalogueDimensionFilters.tsx`)

C'est l'unique composant du panneau ouvert. Il est rendu par l'écran dans la couche des onglets.

**Voile :**
- un seul tracé SVG (`veilPath`), en règle « non nulle » :
  - l'écran est tracé en sens horaire ;
  - chaque pastille est un trou tracé en sens inverse ;
  - le cache rond du bouton est retracé en sens horaire : il revoile le bouton et les pastilles passées derrière lui ;
- le tracé est recalculé sur le fil UI (`useAnimatedProps`) :
  - au défilement de la rangée (`useAnimatedScrollHandler`) ;
  - pendant le glissement des pastilles : décalage animé avec la durée et la courbe de leur `LinearTransition` ;
- les trous sont coupés au bord gauche de la bande défilante, sous le cache.

**Appuis :**
- le voile ne prend aucun appui ;
- trois zones transparentes, calculées dans le même repère, ferment le panneau : au-dessus de la bande, au-dessous, et sur le bouton rond ;
- la bande des pastilles reste libre : on peut toucher les pastilles et faire défiler la rangée.

J'ai retenu cette technique parce que les deux options du brief ne conviennent pas :
- un voile qui intercepte tous les appuis bloquerait le défilement de la rangée ;
- poser les pastilles au-dessus du voile est impossible : le voile doit couvrir la barre d'onglets et se trouve donc dans une couche au-dessus de l'écran.

Pour le menu d'une carte, une seule zone couvre tout l'écran.

**Fondus :**
- voile : un état ouvert / en fermeture / retiré, porté par la couche ;
- contenu : `FadeCrossPresence` ;
- d'une pastille à l'autre, le voile n'est ni remonté ni modifié.

### Source unique de la position

Une seule mesure `measureInWindow`, prise à l'ouverture :
- pour la rangée, la mesure de la rangée, puis la mise en page des pastilles ;
- pour la carte, le cadre de la pastille.

La fenêtre ne s'affiche qu'une fois cette mesure connue, puis la hauteur de son contenu (opacité 0 avant).

### Demandes de 23:20

1. **Voile de la carte** : le trou suit le cadre mesuré de la pastille. `pressedRect` est supprimé.
2. **Ouverture vers le haut** :
   - la fenêtre s'ouvre sous la pastille si elle y tient, sinon au-dessus, pointe en bas ;
   - si aucun des deux côtés ne suffit, elle prend le côté le plus grand (`menuPlacement`) ;
   - la même règle s'applique au panneau de la rangée, qui partage le composant.
3. **Défilement qui ralentit** : la cause était `bounces={false}` sur le `ScrollView` de la fenêtre.
   - Sans rebond, un geste s'arrête net au bord, et le contenu dépassait de peu, ce qui donnait l'effet « s'arrête net ou revient sec ».
   - J'ai retiré `bounces={false}`. On retrouve le défilement iOS standard, avec élan et rebond (`decelerationRate` par défaut).
   - Aucun geste parent ne capte le défilement : la fenêtre est dans la couche des onglets, hors de la liste.
4. **Fenêtre agrandie** :
   - la hauteur peut aller jusqu'à toute la place du côté choisi, entre le bas de la zone de contexte et le haut de la barre d'onglets, moins 8 (`MENU_BOUNDS_MARGIN`) ;
   - le bas de la zone de contexte vient de la mesure du corps de l'écran ;
   - la fenêtre ne défile que si le contenu dépasse encore.
   - [Plafond « écran moins 140 » — remplacé.]

### Supprimé

- `FilterRowVeil`, `rowVeil`, `maskVeil` et `veilWithHole` ;
- `pressedRect` et `onMeasurePill` ;
- `onScrollPills`, `onPressVeil`, `pillsScroll`, `openPillsScroll` et `scrollAtOpen` ;
- `FadePresence`, devenu sans utilisateur, et ses tests.

Les mentions de décisions sont conservées et annotées « remplacé ».

## Écarts

- **Trou de la fenêtre** : le voile n'est pas percé au contour de la fenêtre. La fenêtre, opaque, est posée au-dessus du voile, dans la même couche.
  - Un trou changerait de forme pendant le fondu enchaîné de deux fenêtres de tailles différentes, ce qui contredirait « Il faut que le voile reste ».
  - Le rendu au repos est identique à l'actuel : le voile n'a jamais été percé à la fenêtre.
- **Bandes de 5 pt** au-dessus et au-dessous de la bande défilante, dans la rangée : un appui y ferme le panneau, comme avant avec `rowVeil`. Les écarts entre pastilles ne ferment pas, comme avant (le `ScrollView` les capte).
- **Panneau de la rangée** : sa hauteur maximale passe de « écran − 140 » à « jusqu'au haut de la barre d'onglets − 8 ». C'est l'application de la demande 4 au composant partagé.

## Classe documentaire

Classe **D** pour la refonte : aucun effet voulu sur les règles.

Les demandes de 23:20 portent sur le rendu et l'ergonomie du même panneau. Hermann avait classé ses demandes précédentes sur ce panneau en classe D (rapport `FILTRES-PANNEAU-VOILE`) ; je suis ce classement. Aucun patch documentaire.

## Tests

**`npx tsc --noEmit -p .`** : OK.

**ESLint** (fichiers modifiés) : 0 erreur, 0 avertissement.

**React Compiler** (`rc.js`) : tous les composants sont compilés :
- `CatalogueDimensionFilters` : 7 ;
- `CatalogueScreen` : 5 ;
- `SessionCatalogueCard` : 3 ;
- `Fade` : 11, soit `FadePresence` en moins.

**Jest** (`--maxWorkers=2`) : 26 suites et 219 tests, tous passés. Suites lancées :
- `CatalogueScreen*` ;
- `src/features/catalogue` ;
- `TabsOverlayHost` ;
- `AnchoredPanel` ;
- `SessionCatalogueCard` ;
- nouvelle suite `DimensionPanelLayer`.

**Tests ajoutés ou réécrits :**
- une seule couche voilée dans tout l'arbre. Le test échoue si on ajoute une bande ;
- tracé égal à `veilPath`, avec les trous des cinq pastilles et le cache rond ;
- trou de la carte égal au cadre mesuré, y compris quand l'appui tombe sur le libellé ;
- zones de fermeture : au-dessus, au-dessous et bouton rond ;
- défilement et glissement des trous, et coupure sous le cache ;
- d'une pastille à l'autre : voile non remonté, même tracé, aucun fondu de sortie ;
- ouverture vers le haut et hauteur maximale ;
- aucun affichage avant la mesure.

Échecs connus de la base, non lancés et non corrigés : voir la liste du brief.

## À vérifier sur iPhone

- Les trous suivent exactement les pastilles au repos, pendant le défilement rapide de la rangée et pendant le glissement qui suit un changement de libellé. Un retard d'une trame est possible au défilement : la forme est mise à jour par le fil UI.
- Le trou de la carte « Cross-training » et celui de « Calisthénie / Street workout +1 » sont à leur place.
- Une carte basse ouvre la fenêtre au-dessus, pointe en bas, avec un liseré sans trait de jonction.
- Le défilement dans la fenêtre a de l'élan et un rebond.
- La disparition en cercle derrière le bouton reste juste, voile ouvert.

## Fichiers modifiés

- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/SessionCatalogueCard.tsx`
- `src/shared/ui/Fade.tsx`
- `src/shared/ui/__tests__/DimensionPanelLayer.test.tsx` (nouveau)
- `src/shared/ui/__tests__/TabsOverlayHost.test.tsx`
- `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx`
- `src/features/sessions/__tests__/CatalogueScreen.e4.test.tsx`
- `src/features/sessions/__tests__/SessionCatalogueCard.test.tsx`
- ce rapport

## Commit final et état Git

Le commit unique sur `refonte/panneau-filtre` contient le code, les tests et ce rapport. Rien n'a été poussé ni fusionné. Le hash est communiqué dans la réponse finale.

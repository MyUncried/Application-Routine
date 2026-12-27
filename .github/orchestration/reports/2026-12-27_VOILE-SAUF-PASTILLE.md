# 2026-12-27 — VOILE-SAUF-PASTILLE

## Objectif

Demandes de Hermann du 27/12/2026, toutes en classe D :

1. « voile gris : il doit tout recouvrir sauf la fenêtre et la pastille sélectionnée », corrigée par « non : il doit recouvrir tout sauf la fenêtre et les pastilles ».
2. « à modifier : les pastilles qui ont un filtre doivent glisser et s'aligner vers la gauche, les pastilles non sélectionnée restant à droite. »
3. « à modifier : lorsqu'on glisse les pastilles vers la gauche, elles disparaissent derrière le bouton filtre global, mais la forme de la disparition doit être un cercle, pas une droite »
4. « ordre des pastilles : mouvements : spécialités, catégories, zones, matériel ; séances : format, spécialités, catégories, zones, matériel. Fenêtres de filtre : Retirer le titre ; écrire le nom de la famille en texte normal (pas de petites majuscules) ; augmenter l'espace avant les noms de 6px, et après de 4px ; écrire la dernière ligne en noir, en gras pour le nombre »
5. Puis : « ne pas retirer le titre des fenêtre de filtre ». Le titre du panneau reste donc affiché, comme avant.

## Branche et départ

- Branche : `fix/voile-sauf-pastille` (worktree `C:\Dev\KODJO-VOILE3`).
- Départ : `origin/integration/fortime-programmes-20261211` à `dd0f770f0`.

## Périmètre demandé / traité

| Demande | Traité |
| --- | --- |
| Voile des panneaux de filtre : tout sauf le panneau et les pastilles | Oui |
| Appuis : une autre pastille ouvre son panneau, la même le ferme, le voile ferme en gardant les choix | Inchangés. Le « comportement remplacé » d'abord envisagé est abandonné, comme le demande la correction |
| Menu des spécialités d'une carte : tout sauf le menu et la pastille de la carte | Oui |
| Fondu commun du voile et de la découpe | Oui (`FadePresence`) |
| Pastilles avec filtre en tête, glissement doux | Oui |
| Disparition des pastilles derrière le bouton rond, selon un cercle | Oui |
| Ordre de base des pastilles | Oui |
| Noms de famille en texte normal, marges +6 / +4, pied noir avec le nombre en gras | Oui |
| Retirer le titre | Fait, puis annulé (demande 5). Le titre est inchangé |

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** :
  - logique de filtrage et comptes ;
  - pointe, ombre, panneau, `AnchoredPanel` ;
  - bandes du voile au-dessus et au-dessous de la rangée ;
  - couche `TabsOverlayHost` ;
  - choix d'ouverture et de fermeture (`openPill`) ;
  - croix d'une pastille ;
  - bouton rond (plein : tout effacer ; sinon, feuille globale) ;
  - titre du panneau ;
  - enregistrement immédiat des spécialités ;
  - « Effacer (n) ».
- **CHANGE** :
  - voile de la rangée et du bouton rond ;
  - découpe autour de la pastille de la carte ;
  - ordre des pastilles ;
  - cache rond ;
  - titres de groupe ;
  - pied du panneau.
- **FORBIDDEN** :
  - nouvelle durée ou courbe d'animation ;
  - nouvelle règle métier ;
  - changement de la barre ou du bouton « + ».
- **Preuve PRESERVE** : 23 suites, 208 tests verts (`CatalogueScreen*`, `SessionCatalogueCard`, `TabsOverlayHost`, `AnchoredPanel`, `src/features/catalogue`). Les attentes existantes n'ont changé que pour l'ordre des pastilles, le pied et les marges, dont les nouvelles valeurs viennent des demandes.

## Analyse historique

- `ba9d66cfd` introduit les pastilles et le masque rond (`maskColor`). La bande partait alors du bord de l'écran, et les pastilles réapparaissaient à gauche du disque.
- `123f09473` (FILTRES-PANNEAU-VOILE) :
  - retire le masque et fait partir la rangée après le bouton (coupe droite) ;
  - ajoute le voile en deux bandes, rangée exclue, bouton rond compris.
- `4f81e4ffd` (MENU-SPECIALITES-CARTE-VOILE) ajoute la couche des onglets, le voile plein du menu de la carte (pastille sous le voile) et `FadePresence`.
- Aucune régression : ce sont des évolutions de présentation demandées.

## Techniques

### Voile de la rangée

- Les bandes du voile du panneau, au-dessus et au-dessous de la rangée de 44, ne changent pas.
- La rangée porte son propre voile (`onPressVeil`), en deux couches qui suivent le même `FadePresence`, avec la clé de la pastille ouverte (comme le panneau) :
  - **sous la bande défilante** : `…-veil`, d'un bord de l'écran à l'autre. Il voile le fond de la bande : écarts entre les pastilles, fin de bande et coins arrondis des pastilles. Les pastilles, au-dessus, restent nettes et défilent nativement ;
  - **au-dessus du bouton rond et de son cache** : `…-mask-veil`, un disque de 44. Aucune tache claire, et un appui sur le bouton ferme le panneau sans ouvrir la feuille.
- La pointe n'a pas changé : elle suit toujours le défilement.
- Limite : un appui dans un écart entre deux pastilles ou après la dernière tombe sur la bande défilante. Il ne ferme pas le panneau, comme avant.

### Menu de la carte

- Voile en SVG (`react-native-svg`, déjà installé) : un tracé plein avec un trou à la forme exacte de la pastille (coins de 11), en règle pair-impair (`veilWithHole`).
- Un appui n'importe où, pastille comprise, ferme le menu, comme avant.

### Ordre des pastilles

- `orderedPillKeys` place en tête les pastilles qui ont un filtre, puis les autres, chacune dans l'ordre d'origine.
- **Moment** : l'ordre est figé tant qu'un panneau est ouvert, y compris quand on passe d'une pastille à une autre. Il s'applique à la fermeture, ou tout de suite si on efface avec la croix panneau fermé. Une croix touchée panneau ouvert est appliquée à la fermeture. Ce choix évite que la pastille ouverte bouge sous sa pointe.
- Une pastille qui apparaît panneau ouvert (Famille gestuelle) prend sa place d'origine.
- **Mouvement** : `LinearTransition.duration(MOTION_MOVE_MS)` (500), mécanisme déjà utilisé dans le projet. « Réduire les animations » est respecté.
- **Défilement** : après un nouvel ordre, si la rangée avait défilé, elle revient au début par `scrollTo({ x: 0, animated: true })`. C'est le défilement animé natif d'iOS, dont la durée n'est pas tirée de `motion.ts`.

### Cache rond

- Masque `maskColor` (`palette.context`) repris de `ba9d66cfd` et adapté :
  - disque de 44 (bouton de 34 et marge de 5), centré sur le bouton ;
  - placé au-dessus des pastilles et sous le bouton.
- La bande défilante commence à 4 du bord gauche du bouton (`PILLS_FRAME_START`), là où le cercle coupe le haut et le bas des pastilles (17 − √(22² − 17²) ≈ 3,04). Plus aucune droite n'est visible.
- `paddingLeft` vaut 36 : au repos, la première pastille reste à 40, comme aujourd'hui.

### Ordre de base

- **Mouvements** : Spécialité, Catégorie, Zones, (Famille gestuelle), Matériel. **Choix à signaler** : Famille gestuelle n'est pas citée par Hermann ; elle reste juste après Zones.
- **Séances** : Format, Spécialité, Catégorie, Zones, Matériel.

### Panneaux

- Titres de groupe : texte normal, même police (Inter SemiBold 12, noir). `SmallCaps` et la première lettre agrandie sont retirés.
- Marges :
  - au-dessus : 12 → 18 (écart 8 + marge 10) ; sous le titre du panneau, 16 → 22 ;
  - au-dessous : 10 → 14 (écart 6 + marge 8).
- Pied : texte `textPrimary`, nombre en tête en Inter Bold 700, reste en Regular. « Effacer (n) » est inchangé.
- Le titre (`menuTitles`) reste affiché et centré, comme avant (demande 5).

## Classe et documentation

Classe D (Hermann). Aucun patch ni ligne au cahier. Les formulations remplacées sont annotées dans le code (`[… — remplacé]`).

## Tests

- `npx jest --maxWorkers=2 src/features/sessions/__tests__/CatalogueScreen src/features/sessions/__tests__/SessionCatalogueCard src/shared/ui/__tests__/TabsOverlayHost src/features/activities/__tests__/AnchoredPanel src/features/catalogue` : 23 suites, 208 tests, PASS.
- Nouveaux tests ou tests adaptés (`CatalogueScreen.cat1`) :
  - **Rangée, panneau ouvert** : les pastilles ne sont pas couvertes (voile de la rangée sous la bande défilante, voile du bouton en dernière couche) ; le bouton rond est voilé ; la recherche est sous la bande haute.
  - **Appuis** :
    - le voile du bouton ferme sans ouvrir la feuille, en gardant le choix ;
    - une autre pastille ouvre son panneau, la même le ferme ;
    - le voile du fond de la bande ferme.
  - **Menu de la carte** : trou à la pastille (mesures simulées), couleur à 27 %, règle pair-impair ; un appui ferme.
  - **Ordre** :
    - aucun réordonnancement panneau ouvert ;
    - Zones en tête à la fermeture ;
    - retour à la place d'origine après la croix ;
    - `scrollTo({ x: 0 })` après un défilement de 60.
  - **Ordre de base** des deux catalogues.
  - **Cache** : disque de 44 centré sur le bouton, couleur de la bande ; contenu défilant à 4 sous le bouton ; première pastille à 40.
  - **Panneau** :
    - titre présent, centré ;
    - groupes en texte normal, marges 10 / 8 ;
    - pied noir, nombre en gras.
- `npx tsc --noEmit -p .` : OK.
- ESLint sur les quatre fichiers : aucune erreur, aucun avertissement.
- `rc.js` : `CatalogueDimensionFilters.tsx` et `CatalogueScreen.tsx` sont compilés en entier, sans KO.
- Limite : Jest ne teste pas le toucher par position. Les tests prouvent l'ordre d'empilement et les zones ; le rendu et l'appui réels restent à voir sur l'iPhone.

## À vérifier sur iPhone

- Panneau ouvert :
  - les pastilles sont nettes ;
  - le bouton rond, les écarts entre pastilles, la recherche, la liste, la barre et le « + » sont voilés ;
  - aucune ligne plus claire ou plus sombre aux bords de la rangée (raccord entre le voile de la rangée et les bandes du panneau).
- Le défilement de la rangée reste possible panneau ouvert, et la pointe suit.
- Les pastilles qui défilent vers la gauche disparaissent selon un cercle autour du bouton. Le cache ne se voit pas au repos (fond uniforme, y compris si la rangée touche la partie fondue de la bande).
- À la fermeture du panneau, la pastille filtrée glisse en tête, et la rangée revient au début.
- Menu de la carte : seule la pastille de la carte (et le menu) est hors du voile.

## À clarifier

- Famille gestuelle n'est pas citée dans l'ordre demandé. Elle reste après Zones.
- Un appui dans un écart entre deux pastilles, panneau ouvert, ne ferme pas le panneau.

## Fichiers modifiés

- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/catalogue/catalogueDimensionMenus.ts`
- `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx`
- ce rapport

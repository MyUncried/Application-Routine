# 2026-12-27 — MENU-SPECIALITES-CARTE-VOILE

## Objectif

Demandes de Hermann du 27/12/2026, toutes en classe D :

1. « Il faut un voile pour le second menu, et assure toi que la pastille est sur une ligne, jamais sur deux ». Le second menu est celui des spécialités d'une séance, ouvert par la pastille de la carte de séance du catalogue (`SessionCatalogueCard`).
2. « Le bouton flottant doit se retrouver derrière la fenêtre de filtre, et si il est déjà en dehors, il doit être derrière le voile ».
3. « la fenêtre des filtres doit apparaître et disparaître en fondu ».

## Branche et départ

- Branche : `fix/menu-specialites-carte-voile` (worktree `C:\Dev\KODJO-VOILE2`).
- Départ : `origin/integration/fortime-programmes-20261211` à `d719b6909`.

## Périmètre demandé / traité

| Demande | Traité |
| --- | --- |
| Voile sur le menu des spécialités d'une carte | Oui : même voile noir à 27 %, sur tout l'écran ; un appui ferme le menu |
| Fermeture de ce menu | Inchangée : chaque choix est enregistré à l'appui (`setSessionSpecialties`). La fermeture n'enregistre rien et ne fige rien |
| Pastille de la carte sur une ligne | Oui : une ligne, largeur du texte ; le nom de la séance passe sur deux lignes, à 8 de la pastille |
| Spécialité longue avec « +N » | Le nom de la spécialité se termine par « … », « +N » reste toujours visible |
| Bouton flottant et barre derrière le voile | Oui : le menu et son voile sont rendus dans une couche des onglets, au-dessus de la barre et du bouton |
| Fondu d'apparition et de disparition | Oui : un seul fondu standard pour le voile et le panneau (pointe et ombre comprises) |
| Programmes | Le catalogue des Programmes n'a ni pastille ni menu ancré : rien à faire |

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE : chargement du catalogue (travail parallèle), logique des filtres et des choix, enregistrement immédiat des spécialités, « Recalculer », pointe, ombre, voile en deux bandes des panneaux de filtre, `AnchoredPanel`, comportement normal de la barre et du bouton flottant (déplacement, action, fondu propre au bouton), feuilles globales.
- CHANGE : voile du menu de la carte, mise en ligne du nom et de la pastille, z-order des menus ancrés, fondu des menus.
- FORBIDDEN : nouvelle durée ou courbe d'animation, nouvelle règle métier, changement de la barre des onglets.

Preuve PRESERVE : suites `CatalogueScreen*` (6), `SessionFilterSheet*`, `AnchoredPanel`, `FloatingCreate*`, `ScreenTransitionFade`, `TabsLayoutSearch.integration` et `src/features/catalogue` vertes. Seules exceptions dans `cat1` : cinq attentes de fermeture immédiate, qui attendent désormais la fin du fondu, et une lecture de libellé (testID `…-label-main`).

## Vérification du code (z-order)

- La barre de navigation est rendue par `BottomTabBar`, dans `Tabs` (`app/(tabs)/_layout.tsx`), par-dessus les écrans.
- Le bouton flottant est rendu par `FloatingCreateHost`, au niveau des onglets, après `Tabs`, dans une couche en `zIndex` 9 (`FLOATING_CREATE_LAYER`).
- Les menus ancrés étaient rendus dans l'écran, par l'hôte `catalogue-dimension-menu-host` de `CatalogueScreen`. Ils passaient donc sous la barre et sous le bouton, qui restaient nets et touchables.

## Techniques

- **Voile de la carte** : `DimensionMenu` reçoit `screenVeil` et pose un seul voile (`…-outside`) sur tout l'hôte, avec le même `VEIL_COLOR` que les panneaux de filtre. J'ai choisi la solution la plus simple : la carte et sa pastille restent sous le voile, assombries de 27 % mais visibles. La pointe blanche, au-dessus du voile, reste lisible et garde le lien avec la pastille.
- **Pastille** :
  - Le nom et la pastille forment une rangée (`nameRow`, écart 8).
  - Le nom prend `flex: 1`, `numberOfLines={2}` et une largeur d'au moins 88.
  - La pastille garde sa place (9,5 du haut, 15,5 du bord droit) grâce à des marges négatives. La ligne du nom ne grandit pas.
  - Le texte est découpé en deux : le nom de la spécialité, sur une ligne, qui se resserre et se termine par « … », et « +N », sur une ligne, qui ne se resserre pas.
  - Largeurs estimées en Inter 12 : « Calisthénie / Street workout +2 » ≈ 190 de texte, soit ≈ 208 de pastille ; « Sport Santé / Senior +1 » ≈ 171 de pastille. Avec un nom d'au moins 88, la place maximale de la pastille est d'environ 230 sur un écran de 390 et 215 sur un écran de 375. Les deux tiennent sans troncature.
  - D-723 § 1 (largeur suivant le texte, nom sur deux lignes) est maintenant appliqué. Auparavant, le nom était sur une ligne avec une réserve fixe de 88, et la pastille, plafonnée à 84, passait sur deux lignes.
- **Couche des onglets** : `TabsOverlayHost` (nouveau, `src/shared/ui/TabsOverlayHost.tsx`) est posé dans `app/(tabs)/_layout.tsx` autour de `FloatingCreateHost`. Il rend en dernier une couche absolue en `zIndex` 10, au-dessus de la barre et du bouton. `CatalogueScreen` y confie son menu par `TabsOverlaySlot`.
  - Sans hôte (tests, écran hors onglets), le menu est rendu sur place.
  - Le repère `hostTop` reste mesuré par l'hôte de l'écran : l'écran et la racine des onglets couvrent tous deux la fenêtre.
  - Un appui sur la zone du bouton ou de la barre touche le voile : il ferme le panneau, ne crée rien et ne change pas d'onglet.
- **Fondu** : `FadePresence` (nouveau, dans `Fade.tsx`) règle l'opacité sur le fil UI, avec `MOTION_FADE_MS` et la même configuration que l'arrivée d'un écran d'onglet. Il enveloppe le voile et le panneau, qui fondent donc ensemble.
  - À la fermeture, le dernier contenu reste affiché, sans réagir au toucher, pendant `MOTION_FADE_MS`, puis il est retiré.
  - D'une pastille à une autre, la clé change : l'ancien panneau est retiré aussitôt et le nouveau apparaît en fondu.
  - Avant, le voile (`FadePressable`) et le panneau (`FadeView`) avaient chacun leur fondu de mise en page. La sortie du panneau était imbriquée dans une vue retirée sans fondu, et il est plausible, sans que ce soit démontré, qu'elle n'ait jamais été jouée. Ces deux fondus sont remplacés. Il n'y avait aucune animation d'échelle ni de glissement.

## Analyse historique

- `ba9d66cfd` introduit la carte révisée (D-723) avec le nom sur une ligne, une réserve fixe de 88 et une pastille sur deux lignes au besoin, ainsi que les menus ancrés rendus dans l'écran.
- `e1238ea1c` ajoute la pastille « Sans spécialité ».
- `d719b6909` (fusion de `fix/filtres-panneau-voile`) ajoute le voile des panneaux de filtre, mais pas celui du menu de la carte. Le rapport `2026-12-27_FILTRES-PANNEAU-VOILE.md` signalait déjà la barre comme risque.
- Aucune régression : ce sont des évolutions de présentation demandées.

## Classe et documentation

Classe D (Hermann). Aucun patch et aucune ligne au cahier. Les commentaires de code annotent les formulations remplacées (`[… — remplacé]`).

## Tests

- `npx jest --maxWorkers=2 src/shared/ui/__tests__/TabsOverlayHost src/shared/ui/__tests__/ScreenTransitionFade src/shared/ui/__tests__/TabsLayoutSearch src/features/sessions/__tests__/CatalogueScreen src/features/sessions/__tests__/SessionCatalogueCard` : 10 suites, 105 tests, PASS.
- `npx jest --maxWorkers=2 src/shared/ui/__tests__/FloatingCreate src/features/sessions/__tests__/SessionFilterSheet src/features/activities/__tests__/AnchoredPanel src/features/catalogue` (avec les suites ci-dessus) : 18 suites, 164 tests, PASS.
- Nouveaux tests :
  - menu de la carte : voile à 27 % sur tout l'écran, sans bande basse ; un appui le ferme sans rien enregistrer (`cat1`) ;
  - pastille sur une ligne, sur les deux cas les plus défavorables : `numberOfLines` à 1, nom de la spécialité tronquable par la fin, « +N » à part et visible, nom de la séance sur deux lignes (`SessionCatalogueCard`) ;
  - `FadePresence` : opacité de départ 0 puis `withTiming(1, MOTION_FADE_MS)` ; à la fermeture, `withTiming(0, MOTION_FADE_MS)`, contenu toujours monté et sans toucher jusqu'à `MOTION_FADE_MS`, puis retiré ; une nouvelle clé retire l'ancien contenu aussitôt ;
  - z-order avec le vrai layout des onglets : la couche du voile vient après la barre et le bouton flottant, en `zIndex` 10 contre 9. Le voile couvre la couche entière, et un appui le ferme sans appeler l'action Créer.
- Limite : Jest ne fait pas de test de toucher par position. Le test prouve l'ordre d'empilement et la couverture du voile ; il ne prouve pas l'appui physique sur le bouton.
- `npx tsc --noEmit -p .` : OK. ESLint sur les fichiers modifiés : aucune erreur. `rc.js` : tous les composants des six fichiers sont compilés, aucun KO.

## À vérifier sur iPhone

- Menu des spécialités d'une carte : le voile assombrit tout l'écran, barre et bouton compris, et la pointe reste lisible. Un appui sur le voile ferme le menu.
- Panneau de filtre ouvert : la barre et le bouton « + » sont assombris. Un appui sur eux ferme le panneau, sans créer ni changer d'onglet.
- Le fondu d'ouverture et de fermeture est lisible, sans saut. Passer d'une pastille à une autre est sans superposition.
- Les pastilles longues tiennent sur une ligne, et le nom de la séance passe sur deux lignes sans chevauchement.

## À clarifier

- La spec D-723 § 1 indique une largeur de pastille égale au texte + 24. Le code donne texte + 18 (retrait de 8 et bord de 1 de chaque côté). Je n'ai pas modifié ce retrait, faute de demande explicite.

## Fichiers modifiés

- `app/(tabs)/_layout.tsx`
- `src/shared/ui/TabsOverlayHost.tsx` (nouveau)
- `src/shared/ui/Fade.tsx`
- `src/shared/ui/CatalogueDimensionFilters.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/SessionCatalogueCard.tsx`
- `src/shared/ui/__tests__/TabsOverlayHost.test.tsx` (nouveau)
- `src/features/sessions/__tests__/CatalogueScreen.cat1.test.tsx`
- `src/features/sessions/__tests__/SessionCatalogueCard.test.tsx`
- ce rapport

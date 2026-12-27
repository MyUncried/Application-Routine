# 2026-12-27 — FONDU-TRANSITIONS-ECRANS

## Objectif

Décision de Hermann du 27/12/2026, classe B, à propos du fondu de changement de segment du Catalogue (fusionné en `0b7ac6137`) :
« l'animation est la parfaite, elle est à utiliser pour toutes les transitions d'écrans ».
Règle générale existante (06/12/2026) : « rien ne doit jamais se faire brusquement mais toujours en fondu […] un composant fondu appliqué partout ».

Objectif : extraire ce fondu dans un composant commun, puis l'appliquer :
- aux onglets du haut d'écran (`TabbedScreen`) ;
- aux changements d'écran de la barre d'onglets du bas, routes cachées comprises.

## Branche et commit de départ

- Branche : `fix/fondu-transitions-ecrans`, dans le worktree `C:\Dev\KODJO-FTRANS`.
- Base : `origin/integration/fortime-programmes-20261211` @ `0b7ac6137`.

## Périmètre demandé / traité

| Point | Demandé | Traité |
|---|---|---|
| 1 | Composant commun avec une clé ; le Catalogue l'utilise | `ScreenTransitionFade` (`src/shared/ui/Fade.tsx`) : repris à l'identique (`LayoutAnimationConfig key skipExiting` + `Animated.View entering={FADE_ENTERING}`). Le Catalogue passe par `TabbedScreen`. |
| 2 | Fondu du corps de `TabbedScreen` à chaque changement d'onglet | `TabbedScreen` enveloppe `children` (clé = onglet affiché). Le fondu local du Catalogue est supprimé : un seul fondu. |
| 2 bis | Onglets qui changent de route | Onglets du Profil (`profile-edit`, `profile`, `profile-privacy`) : point 3. Calendrier : même route, vues rendues par des composants distincts. L'écran d'onglet garde la dernière clé, donc changer de vue déclenche le fondu du corps. |
| 3 | Fondu à l'affichage d'un écran de la barre du bas, sauf à la première ouverture | `fadeTabScreenLayout` et `ScreenTransitionsHost` : opacité Reanimated sur le fil UI, 0 → 1 en `MOTION_FADE_MS`, même courbe que `FadeIn`. L'écran quitté est masqué par le navigateur ; son opacité est remise à 0. Pas de démontage. `FadeScope` est conservé. |
| 4 | Hors périmètre : présentations natives et animations internes | Non modifiées. Les transitions restantes sont recensées plus bas. |
| 5 | Doublons | `listAppear` des Mouvements : fondu après une vraie lecture, conservé. Contenu qui change pendant l'arrivée d'un écran d'onglet (D-562 : segment ou vue d'arrivée) : pas de fondu propre, seul celui de l'écran joue. |

### Choix d'implémentation du point 3 (doc de la version installée)

- `expo-router` 57.0.16 embarque react-navigation (`build/react-navigation/bottom-tabs`). L'option `animation: "fade"` utilise `forFade`, un fondu croisé : l'interpolateur reçoit seulement `progress`, `[-1, 0, 1] → [0, 1, 0]`, et l'écran quitté reste `STATE_TRANSITIONING_OR_BELOW_TOP`, donc visible pendant la transition. Ce n'est pas le rendu demandé, l'option a été écartée.
- L'écran affiché est lu dans l'état du navigateur à onglets (`navigation.getState()` dans `screenLayout`), pas dans le focus. Sinon une feuille ou une modale posée par-dessus déclencherait un fondu à sa fermeture.
- Reanimated 4.5.1 : `LayoutAnimationConfig skipEntering` n'agit qu'au montage du conteneur (lu dans le source). L'imbrication sous `FadeScope` est donc sûre.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE.** Fondu du Catalogue : même composition, même durée, même `skipExiting`, même absence de fondu à l'ouverture. `FadeScope` sur chaque écran. Barre de navigation (cadre actif, verre). État des écrans et défilement (aucun démontage, vérifié par un test). `listAppear` après lecture. Présentations natives. Toutes les suites existantes vertes.
- **CHANGE.** Changement d'onglet du haut : le corps fond (Catalogue inchangé à l'œil ; Calendrier nouveau). Écran de la barre du bas qui devient affiché : il fond.
- **FORBIDDEN, respecté.** Modales, feuilles, `router.push` natifs, animations internes, `motion.ts`, durées.

## Analyse historique

- `51b1314fc` : effets propres à chaque liste, remplacés par `69d668525`.
- `69d668525` (fusion `0b7ac6137`) : fondu commun du segment du Catalogue, validé par Hermann le 27/12/2026.
- `fadeScreenLayout` / `FadeScope` : règle du 06/12/2026, pas de fondu interne à l'ouverture d'un écran.
- Avant cette mission, aucun fondu entre écrans d'onglets : changement instantané de `js-tabs`, `animation` par défaut à `none`.

Attribution : il n'y a pas de régression. C'est une évolution validée (classe B).

## Documentation (classe B)

- Patch préparé, **non appliqué** : `_bmad-output/FONDU-TRANSITIONS-ECRANS/integration-documentaire-registre.patch`. Il ajoute D-723 au chapitre 07 sur `origin/docs/programmes-paliers-reconciliation-20261210`.
- Vérification : `git apply --cached --check` sur un index temporaire (`read-tree` de cette branche). Résultat : OK.
- La règle générale du 06/12/2026 n'est pas écrite dans le registre de cette branche (aucune occurrence). L'annotation `[complétée le 27/12/2026 par D-723 …]` est donc portée dans D-723 lui-même.
- Le patch ajoute en fin de fichier, comme les patchs D-721/D-722 déjà préparés. À appliquer après eux ; son contexte de fin peut alors devoir être régénéré.

## Transitions non traitées (pour décision de Hermann)

| Transition | Animation actuelle |
|---|---|
| Feuilles natives (`formSheet` : filtres, planification, fiche mouvement, `movement`, `profile-sound`, `pain-consent`…) | Montée native iOS |
| Modales plein écran (`library-edit`, `library-mine`, `program-copy-source`, `program-sheet` hors format, Composition en modale) | Présentation modale native |
| `execution` | Modale plein écran, `animation: "fade"` natif |
| `program-new`, `program-sheet` depuis un format | `transparentModal` (fondu ou `none` selon paramètre) |
| **Écrans poussés en pile, non modaux** : `(creation)` hors modale (Composition), `(creation)/composition`, `(creation)/exercise`, routes racine sans options (`catalogue-load`, `library-add`, `library-available`, `library-connect`, `library-installed`, `library-invalid`, `library-preview`, `library-resume`, `library-send`, `library-share`, `library-sheet`, `diagnostic-sons`, `diagnostic-updates`) | Glissement latéral natif iOS (règle permanente du 06/11/2026) |

## Tests

- `npx jest --maxWorkers=2` sur `ScreenTransitionFade.test.tsx` (nouveau, 5 tests), `TabbedScreen.test.tsx`, `TabsLayoutSearch.integration.test.tsx`, `CatalogueScreen*` (6 suites), `CalendarWeekScreen.integration`, `JournalScreen.integration`, `PlanScreen.integration`, `ProfileScreen.test`, `app/__tests__/creationLayout.test.tsx` : **177/177 PASS**. `ProfileEditScreen.test.tsx` : **21/21 PASS**.
- Contrôle par mutation : en forçant le fondu pendant l'arrivée d'un écran, le test de dédoublonnage échoue. Le fichier a ensuite été restauré à l'identique.
- `npx tsc --noEmit -p .` : OK. ESLint sur les 6 fichiers touchés : 0 erreur.
- Compilateur React (`rc.js`) : `Fade.tsx` 8/8 (`ScreenTransitionFade`, `ScreenTransitionsHost`, `TabScreenTransition` compris) ; `TabbedScreen.tsx`, `app/(tabs)/_layout.tsx`, `CatalogueScreen.tsx` compilés, sans échec.
- Limite : sous Jest, l'opacité observée est la valeur de départ rendue par le simulacre de Reanimated. Le fondu réel se vérifie sur iPhone.

## À vérifier sur iPhone

- Barre du bas, Catalogues ↔ Calendrier ↔ Profil : le nouvel écran apparaît en fondu standard ; l'ancien disparaît sans trace derrière ; la barre reste fixe.
- Ouverture de l'application : aucun fondu.
- Profil › Compte / Préférences / Confidentialité : fondu à chaque onglet.
- Catalogue, Mouvements / Séances / Programmes : rendu identique à la version validée.
- Calendrier, Routines / Historique / Agenda / Plan : le corps fond ; l'en-tête reste en place.
- Fermeture d'une feuille (Filtres, Planifier) au-dessus d'un écran : aucun fondu de l'écran.
- Retour sur un écran : la position de défilement est conservée.
- Catalogue Programmes → Calendrier, arrivée sur le Plan : un seul fondu.

## À clarifier

- **Fondus propres des éléments d'une vue du Calendrier** (messages vide, erreur, chargement en `FadeText`) : ils se montent avec la nouvelle vue et fondent aussi. Le Catalogue validé le fait déjà, puisque `ScreenTransitionFade` ne pose pas `skipEntering` sur le contenu. Les supprimer modifierait le Catalogue validé, je n'y ai pas touché.
- **Message temporaire du Catalogue** (`PlanningNoticeHost`) : il est désormais dans le corps qui remonte à chaque changement de segment. Un message affiché pendant un changement de segment réapparaîtrait en fondu. Cas rare.

## Fichiers modifiés

- `src/shared/ui/Fade.tsx`
- `src/shared/ui/TabbedScreen.tsx`
- `app/(tabs)/_layout.tsx`
- `src/features/sessions/CatalogueScreen.tsx`
- `src/features/sessions/__tests__/CatalogueScreen.test.tsx`
- `src/shared/ui/__tests__/ScreenTransitionFade.test.tsx` (nouveau)
- `_bmad-output/FONDU-TRANSITIONS-ECRANS/integration-documentaire-registre.patch` (nouveau)
- `.github/orchestration/reports/2026-12-27_FONDU-TRANSITIONS-ECRANS.md` (ce rapport)

## Commit final et état Git

Voir le commit qui contient ce rapport, sur la branche `fix/fondu-transitions-ecrans`. Rien n'est poussé ni fusionné.

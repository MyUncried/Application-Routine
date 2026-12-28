# KODJO — Animation des listes (règle permanente)

> Décision de Hermann du 27/12/2026 (classe B). Proposition qui lui a été faite : « Une règle écrite pour les animations des listes. Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou au retrait d'une seule carte (duplication, archivage). Je l'appliquerais d'un coup aux listes des catalogues, de l'Agenda et du Journal, au lieu de les corriger une par une quand tu les vois. » Réponse : « oui ».
>
> Constats qui l'ont motivée :
> - vidéo 23:05, catalogue des Séances : « L'apparition des cartes n'est pas le standard attendu » (cartes revenues par le filtre qui glissaient et se chevauchaient) ;
> - vidéo 23:51, catalogue des Mouvements en liste, effacement du filtre Spécialité (cartes qui disparaissent en laissant des trous, puis d'autres qui arrivent en glissant et se chevauchent) : « Je veux une bonne fois pour toute une transition standard. Ça change à chaque fois. »
>
> Décisions de Hermann du 28/12/2026 (classe B) :
> - Question : « Mouvements avec le compteur « Mouvements » : une pile se déplie maintenant d'un seul fondu, sans que ses cartes glissent. On garde ça ? » Réponse : « Il y a une réapparition du contenu. » — déplier ou replier une pile est une action sur une seule carte ; le fondu d'ensemble ne montre jamais le nouveau contenu net avant de le faire apparaître (vidéo 00:29 : liste nette, puis transparente, puis nette).
> - Question : « Recherche : la liste refait son fondu à chaque lettre tapée. On garde ça, ou bien la liste se met à jour sans fondu pendant la frappe ? » Réponse : « La liste se mets à jour sans fondu pendant la frappe, le cartes disparaissent;, et les autres remontent ».
>
> Rapports : `.github/orchestration/reports/2026-12-27_REGLE-ANIMATION-LISTES.md`, `.github/orchestration/reports/2026-12-28_LISTES-RECHERCHE-PILES.md`. Cette règle s'applique à toute liste de cartes ou de lignes (catalogues, bibliothèques, Journal, Agenda, Historique, feuilles de sélection) : stories, corrections de recette, sous-agents. Elle est chargée par `CLAUDE.md`. Elle complète la règle générale des mouvements (`src/shared/ui/motion.ts`, 06/12/2026), les transitions d'écran (D-723, `ScreenTransitionFade`) et « Affichage en un temps » sans les remplacer.

## Principe

1. **Changement d'ensemble** — filtre, tri, segment ou compteur qui restreint la liste, vue (liste, grille, carrousel), effacement des filtres : toute la liste est remplacée d'**un seul fondu standard**. L'ancien contenu est retiré aussitôt, le nouveau apparaît en fondu, sans jamais être affiché net avant. Aucun effet d'entrée, de sortie ou de déplacement par carte ; aucun trou ; aucun chevauchement. [« filtre, recherche, tri, … » (27/12) — la recherche sort du changement d'ensemble le 28/12, point 2 bis — remplacé.]
2. **Une seule carte ajoutée ou retirée par une action de l'utilisateur** — duplication, archivage, restauration, suppression, pile dépliée ou repliée (action sur une seule carte : jamais de fondu de la liste, les cartes de la pile glissent comme avant), carte figée en tête d'une sélection : son animation propre, existante, est conservée.
2 bis. **Recherche (frappe)** — la liste se met à jour sans fondu d'ensemble : les cartes retirées disparaissent en fondu à leur place (`MOTION_FADE_MS`), puis les restantes glissent vers leur nouvelle place (`MOTION_MOVE_MS`). Lettres effacées : les restantes s'écartent, puis les cartes revenues apparaissent en fondu à leur place. L'effacement de la recherche (✕) suit la même règle. Aucune animation pour une carte hors de l'écran ; aucun trou ; aucun chevauchement.
3. **Premier affichage** : aucun fondu (règle « Affichage en un temps »).
4. **Défilement** : aucun effet.

## Mise en œuvre (choix technique)

5. **Un seul composant** pour le changement d'ensemble : `FadeOnKeyChange` (`src/shared/ui/Fade.tsx`). Durée : `MOTION_FADE_MS` (`src/shared/ui/motion.ts`), fondu de contenu commun, indépendant de la durée des onglets du haut. « Réduire les animations » : immédiat. L'opacité passe à 0 pendant le rendu qui porte la nouvelle clé (fil UI, avant le montage du nouveau contenu), jamais dans un effet ; le contenu remonté est sous un seul enfant de `LayoutAnimationConfig`. [Opacité remise à 0 dans un effet, après le montage — remplacé le 28/12.]
6. **Une seule clé** : `listContentKey({ filters, sort, scope, view })` (`src/shared/ui/listContentKey.ts`) — ensembles triés. Aucune signature locale. La recherche (`query`) n'entre dans la clé que pour les listes qui ne peuvent pas animer carte par carte (point 8 bis). [`listContentKey({ filters, query, sort, scope, view })` pour toutes les listes — remplacé le 28/12.]
6 bis. **Recherche animée carte par carte** : `useSearchListMotion` + `SearchMotionProvider` (`src/shared/ui/searchListMotion.tsx`) ; chaque carte de premier niveau est un `SearchMotionItem` (ou compose ses animations propres avec `useSearchComposedMotion`) ; une `FlatList` devient `SearchMotionFlatList`. Hors d'un changement de recherche, les cartes gardent leurs animations propres ou n'en ont aucune.
7. **Liste dont les cartes ont des animations propres** (entrée, sortie, glissement des voisines : catalogue des Mouvements en liste, catalogue des Séances) : `FadeOnKeyChange` remonte la liste à chaque nouvelle clé, sous `LayoutAnimationConfig` `skipEntering` / `skipExiting` — aucune carte ne joue son entrée ni l'ancienne sa sortie. Les animations d'une seule carte (même clé) restent actives.
8. **Liste sans animation par carte** (Programmes en liste, Journal, Agenda et Historique, feuilles de sélection) : `remount={false}` — même fondu, sans remontage ; position de défilement et ancrage natif (`maintainVisibleContentPosition`) inchangés. Dans un `ScrollView` à `gap`, le cadre du fondu reprend le même `gap`.
8 bis. **Grille des Mouvements et carrousel des Programmes** : les cartes sont regroupées en rangées ou en pages ; une carte qui change de rangée est remontée et ne peut pas glisser. La recherche y reste dans la clé (fondu d'ensemble), en attente d'arbitrage.
9. Interdit pour un changement d'ensemble : `entering` / `exiting` / `layout` / `itemLayoutAnimation` (Reanimated), `LayoutAnimation` (React Native), calcul des « cartes réellement ajoutées » par comparaison de listes quand la clé change. La comparaison des cartes affichées n'est permise que pour la recherche, à clé égale (point 6 bis).

## Contrôle

10. Chaque liste concernée a un test : au changement de filtre, la liste est sous un seul `FadeOnKeyChange` dont la clé change ; aucune carte n'y reçoit d'entrée ou de sortie non neutralisée ; pendant la frappe, la clé ne change pas et les cartes portent les animations de la recherche ; au premier affichage, aucun fondu ; l'action sur une seule carte garde son animation. Test de garde : `src/shared/ui/__tests__/animationDesListes.test.tsx` (dont : aucun rendu du nouveau contenu à une opacité supérieure à 0 au changement de clé). [« au changement de filtre ou de recherche » — remplacé le 28/12.]
11. Le rendu sur iPhone revient à Hermann ; une suite verte ne le prouve pas. Le cahier de recette ne contient pas de test visuel.

## Limites

- La règle ne change ni contenu, ni ordre, ni données, ni gestes, ni primitives natives.
- Les transitions d'écran (onglets du haut et du bas) relèvent de D-723 (`ScreenTransitionFade`), pas de cette règle.

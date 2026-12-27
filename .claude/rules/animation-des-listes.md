# KODJO — Animation des listes (règle permanente)

> Décision de Hermann du 27/12/2026 (classe B). Proposition qui lui a été faite : « Une règle écrite pour les animations des listes. Fondu commun quand le filtre ou la recherche change ; glissement réservé à l'ajout ou au retrait d'une seule carte (duplication, archivage). Je l'appliquerais d'un coup aux listes des catalogues, de l'Agenda et du Journal, au lieu de les corriger une par une quand tu les vois. » Réponse : « oui ».
>
> Constats qui l'ont motivée :
> - vidéo 23:05, catalogue des Séances : « L'apparition des cartes n'est pas le standard attendu » (cartes revenues par le filtre qui glissaient et se chevauchaient) ;
> - vidéo 23:51, catalogue des Mouvements en liste, effacement du filtre Spécialité (cartes qui disparaissent en laissant des trous, puis d'autres qui arrivent en glissant et se chevauchent) : « Je veux une bonne fois pour toute une transition standard. Ça change à chaque fois. »
>
> Rapport : `.github/orchestration/reports/2026-12-27_REGLE-ANIMATION-LISTES.md`. Cette règle s'applique à toute liste de cartes ou de lignes (catalogues, bibliothèques, Journal, Agenda, Historique, feuilles de sélection) : stories, corrections de recette, sous-agents. Elle est chargée par `CLAUDE.md`. Elle complète la règle générale des mouvements (`src/shared/ui/motion.ts`, 06/12/2026), les transitions d'écran (D-723, `ScreenTransitionFade`) et « Affichage en un temps » sans les remplacer.

## Principe

1. **Changement d'ensemble** — filtre, recherche, tri, segment ou compteur qui restreint la liste, vue (liste, grille, carrousel), effacement des filtres : toute la liste est remplacée d'**un seul fondu standard**. L'ancien contenu est retiré aussitôt, le nouveau apparaît en fondu. Aucun effet d'entrée, de sortie ou de déplacement par carte ; aucun trou ; aucun chevauchement.
2. **Une seule carte ajoutée ou retirée par une action de l'utilisateur** — duplication, archivage, restauration, suppression, pile dépliée ou repliée, carte figée en tête d'une sélection : son animation propre, existante, est conservée.
3. **Premier affichage** : aucun fondu (règle « Affichage en un temps »).
4. **Défilement** : aucun effet.

## Mise en œuvre (choix technique)

5. **Un seul composant** : `FadeOnKeyChange` (`src/shared/ui/Fade.tsx`). Durée : `MOTION_FADE_MS` (`src/shared/ui/motion.ts`), fondu de contenu commun, indépendant de la durée des onglets du haut. « Réduire les animations » : immédiat.
6. **Une seule clé** : `listContentKey({ filters, query, sort, scope, view })` (`src/shared/ui/listContentKey.ts`) — ensembles triés, recherche sans espaces de bord. Aucune signature locale.
7. **Liste dont les cartes ont des animations propres** (entrée, sortie, glissement des voisines : catalogue des Mouvements en liste, catalogue des Séances) : `FadeOnKeyChange` remonte la liste à chaque nouvelle clé, sous `LayoutAnimationConfig` `skipEntering` / `skipExiting` — aucune carte ne joue son entrée ni l'ancienne sa sortie. Les animations d'une seule carte (même clé) restent actives.
8. **Liste sans animation par carte** (grille des Mouvements, Programmes, Journal, Agenda et Historique, feuilles de sélection) : `remount={false}` — même fondu, sans remontage ; position de défilement et ancrage natif (`maintainVisibleContentPosition`) inchangés. Dans un `ScrollView` à `gap`, le cadre du fondu reprend le même `gap`.
9. Interdit pour un changement d'ensemble : `entering` / `exiting` / `layout` / `itemLayoutAnimation` (Reanimated), `LayoutAnimation` (React Native), calcul des « cartes réellement ajoutées » par comparaison de listes quand la clé change.

## Contrôle

10. Chaque liste concernée a un test : au changement de filtre ou de recherche, la liste est sous un seul `FadeOnKeyChange` dont la clé change ; aucune carte n'y reçoit d'entrée ou de sortie non neutralisée ; au premier affichage, aucun fondu ; l'action sur une seule carte garde son animation. Test de garde : `src/shared/ui/__tests__/animationDesListes.test.tsx`.
11. Le rendu sur iPhone revient à Hermann ; une suite verte ne le prouve pas. Le cahier de recette ne contient pas de test visuel.

## Limites

- La règle ne change ni contenu, ni ordre, ni données, ni gestes, ni primitives natives.
- Les transitions d'écran (onglets du haut et du bas) relèvent de D-723 (`ScreenTransitionFade`), pas de cette règle.

# 2026-12-09 — TIROIR-PARAMETRES-AVANCES-DIAGNOSTIC

## Identifiant et objectif

Recette iPhone du 08/12/2026 au soir. Hermann : « Paramètres avancés lorsqu'on les déplie : le contenu des lignes apparaît en décalé par rapport à l'extension de la carte » ; « seule la dernière ligne a un problème, la ligne de chaque côté fonctionne très bien » ; « comme un calque qui monte et descend sur la dernière ligne pendant son mouvement ». Défaut non résolu. Ce rapport fige l'état de diagnostic, poussé sur une branche dédiée pour une analyse externe (ChatGPT), à la demande de Hermann (« Pousse, et rédige moi un prompt autonome pour ChatGPT »).

## Branche et commit de départ

Départ : `feat/distance-lot-1-socle-exercice-libre` à `d5f3148c9` (PR #468). Branche de diagnostic : `diag/tiroir-parametres-avances`, jamais fusionnée.

## Périmètre

Ouverture du tiroir « Paramètres avancés » de l'exercice libre déplié dans la Composition. Fermeture, carte d'exercice libre et paramètres d'un mouvement : validés, hors périmètre.

## Constats (vidéos lues image par image, traces Metro)

- Vidéos de diagnostic coloré (vert : fond de la zone ; contour bleu : bloc de contenu ; rouge : cadre de la ligne Cadence) : pendant l'ouverture, le bas de la carte descend régulièrement ; la zone affichée n'en remplit que le haut ; une bande vide (≈ 20 pt, jusqu'à ≈ 25 pt, puis se résorbe) reste dessous ; la ligne Cadence est coupée au bas de la zone. Reproduit dans la séance la plus simple (un exercice, ni cycle ni circuit).
- Traces `onLayout` : la zone grandit de 0 à 70 pt en ~800 ms ; la carte grandit du même nombre de points à chaque image. Taille calculée cohérente, taille affichée en retard.

## Hypothèses testées et écartées (aucun effet visible)

1. Rendus React à chaque image (mesures `onLayout` → état) : réels, supprimés (mesures retenues pendant le mouvement, élément de la zone figé) ; défaut inchangé.
2. Animations d'entrée des lignes : neutralisées ; défaut inchangé.
3. Transitions de place des cadres du contenu : neutralisées pendant le mouvement ; défaut inchangé.
4. Transition de place du corps défilant de la feuille : supprimée en place ; défaut strictement identique.
5. Contenu accroché au bas de la zone (`bottom: 0`) : sans effet visible (testé quand les rendus par image existaient encore ; retiré).
6. Ouverture « dans le flux » (contenu remis dans le flux à hauteur fixée, `marginTop` animé, sans `minHeight` tenu) : défaut strictement identique.

## Contenu de la branche de diagnostic (non livrable)

- Traces temporaires `[tiroir]` (Metro) : rendus, hauteurs de zone et de carte, maintien des mesures.
- Couleurs temporaires (vert, bleu, rouge, jaune, orange).
- Mesures retenues pendant le mouvement d'un tiroir de carte (`holdLayoutMeasures`, `DrawerMotionContext`), élément de la zone figé pendant le mouvement, neutralisation des animations du contenu pendant le mouvement (`SheetMotionWithoutEntering active`), ouverture dans le flux (`flowOpening`), corps sans transition en place.

## Preuves et tests

`npx tsc --noEmit -p .` : 0 erreur. Tests ciblés (tiroir, feuille, carte de format, Composition) : réussis. Aucun test automatique ne joue l'animation.

## Hypothèses non démontrées

La cause du retard d'affichage de la zone n'est pas identifiée.

## Vérifications restant sur iPhone

Tout correctif futur : vidéo d'une ouverture des paramètres avancés (séance simple et séance avec cycle).

## Synchronisation code / documentation

Classe D (diagnostic) : aucun document modifié.

## Fichiers modifiés

`src/features/sessions/CircuitHeader.tsx`, `src/features/sessions/DrawerReveal.tsx`, `src/features/sessions/CompositionScreen.tsx`, `src/features/activities/ExecutionParametersSheet.tsx`, `src/features/activities/SheetMotion.tsx`, ce rapport.

## Commit final et état Git

Commit de la branche `diag/tiroir-parametres-avances` qui contient ce rapport ; branche poussée, sans PR ni fusion. La branche de la PR #468 n'est pas modifiée.

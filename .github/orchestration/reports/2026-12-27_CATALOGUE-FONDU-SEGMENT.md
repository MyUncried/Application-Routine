# 2026-12-27 — CATALOGUE-FONDU-SEGMENT

## Objectif
Recette iPhone du 27/12/2026 (vidéo de 13:39). Hermann :
- « Non non non et non. Bordel on parle d'une animation de base » ;
- « je n'ai plus de fondu sur aucune transition entre les catalogues. Ce devrait être du standard comme animation non ? ».

Branche `fix/catalogue-fondu-segment`, partie de l'intégration `24a950f0a`.

## Analyse historique
- **Règle applicable** : D-règle générale des mouvements, Hermann, 06/12/2026 : « rien ne doit jamais se faire brusquement mais toujours en fondu […] un composant fondu appliqué partout ». Le composant standard existe : `src/shared/ui/Fade.tsx` (`FADE_ENTERING`, `MOTION_FADE_MS`, `FadeScope`).
- **Avant aujourd'hui** : le changement de segment du Catalogue n'utilisait pas ce composant. Le seul « fondu » venait d'effets propres à chaque liste :
  - entrée des cartes de Séances au montage ;
  - fondu `listAppear` des Mouvements après la roue.
  - La grille et les Programmes n'avaient aucun fondu.
- **Régressions du jour** :
  - entrée des Séances perdue avec `0296ffcde` ;
  - fondu des Mouvements retiré avec `0e8586408` ;
  - sorties des cartes de Séances visibles derrière le segment suivant, aussi avec `0296ffcde`.
- **Corrections successives** :
  - `51b1314fc` a rétabli les effets par liste ;
  - `24a950f0a` a retiré les sorties au démontage de la liste des Séances.
  - La vidéo de 13:39 montre encore des transitions sans fondu et une trace des Séances.
  - Le bundle servi a été vérifié (il contient `51b1314fc`). Le contrôle du marqueur de `24a950f0a` n'a pas été concluant.
  - Les corrections liste par liste ne règlent pas une transition de segment. **Attribution : démontrée pour l'absence d'un fondu standard de segment.**

## PRESERVE / CHANGE / FORBIDDEN
- **PRESERVE** :
  - toutes les animations internes aux listes (filtres, archivage, familles, glisser-déposer) ;
  - la roue puis le fondu `listAppear` lors d'une vraie lecture des Mouvements ;
  - l'affichage immédiat depuis la mémoire ;
  - la virtualisation.
- **CHANGE** :
  - le changement de segment (Mouvements, Séances, Programmes, en Liste comme en Grille ou en Carrousel) fait apparaître le nouveau contenu avec le fondu standard ;
  - l'ancien segment disparaît aussitôt, sans sortie visible ;
  - à l'ouverture de l'écran, rien ne fond (`FadeScope`).
- **FORBIDDEN** : les autres écrans et les autres animations.

## Modifications
- `src/features/sessions/CatalogueScreen.tsx` : contenu du segment enveloppé dans `LayoutAnimationConfig key={activeSegment} skipExiting` puis `Animated.View entering={FADE_ENTERING}`.
- Retour sur `51b1314fc` (code et tests) : l'entrée des Séances au montage et le fondu des Mouvements depuis la mémoire sont remplacés par le fondu commun, sans quoi deux fondus se superposeraient.
- `SessionCatalogueList` garde `skipExiting` (`24a950f0a`).
- Test ajouté dans `CatalogueScreen.test.tsx` : fondu standard au premier contenu et à chaque changement de segment.

## Synchronisation documentaire
Classe A : mise en conformité avec la règle générale des mouvements du 06/12. Aucun document modifié.

## Tests
- `npx jest --maxWorkers=2` sur `CatalogueScreen*`, `SessionCatalogueList*` et `MovementCatalogueList*` : 157/157 PASS, plus le nouveau test (PASS).
- `tsc` OK, ESLint OK, compilateur React OK.
- Le double Jest de Reanimated ne joue pas les animations : le rendu se valide sur iPhone par Hermann, sans ligne de cahier (consigne du 27/12).

## À vérifier sur iPhone
Passer d'un segment à l'autre (Mouvements, Séances, Programmes ; Liste et Grille) : le nouveau contenu apparaît en fondu, sans trace de l'ancien.

## État Git
Propre après le commit.

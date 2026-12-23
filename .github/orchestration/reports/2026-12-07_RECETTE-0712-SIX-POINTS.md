# 2026-12-07 — RECETTE-0712-SIX-POINTS

## Identifiant et objectif

Six points de la recette iPhone du 07/12/2026 (textes de Hermann recopiés dans chaque commit) : 1 r0412-format-ouvert (D-649), 2 e4-deplacement v3, 3 cf2-modifier-mvts v4, 4 Déroulé d'un circuit contenant un format (constat a), 5 texte « Dernier exercice de la boucle… » (constat c), 6 « Valeurs saisies » (D-665, constat b — rapport propre : `2026-12-07_VALEURS-SAISIES-D665.md`).

## Branche et commit de départ

`recette/agenda-axe-20261124` (`C:\Dev\KODJO-SERVE`, servi par Metro) @ `33315755a`, arbre propre. Ni push, ni fusion, ni rebase, ni stash.

## Périmètre demandé / réellement traité

Ordre suivi : 5, 3, 6, 4, 1, 2. Points 5, 3, 6, 4 et 1 corrigés, un commit chacun. Point 2 : diagnostic et test de non-régression, **cause native non démontrée, aucune correction de code** (voir ci-dessous).

| Point | Commit | Classe (synchronisation) |
|---|---|---|
| 5 — texte « Dernier exercice de la boucle… » retiré | `ba3091385` | B — contrat 13 annoté |
| 3 — mouvements figés dès la première sélection | `f4bc6cc2a` | B — Formats § 9.9 (×2) et D-607 annotés |
| 6 — « Valeurs saisies » (D-665) | `73f1f37b0` | A — règle sur `docs/distance-gps-20261207` |
| 4 — Déroulé : format rangé dans le passage du circuit | `fb65bf296` | A — D-631 / D-630 |
| 1 — plus de déplacement exercice ↔ format (D-649) | `31031664f` | B — D-649 ajoutée, D-622 et Formats annotés |
| 2 — cartes qui disparaissent au lâcher | commit de ce rapport | — (test seul) |

## Point 2 — cartes qui disparaissent au lâcher (e4-deplacement v3)

Texte de Hermann : « Les cartes déplacées disparaissent et réapparaissent après que je lâche la carte. Si trois cartes sont déplacées par le mouvement, les trois disparaissent et réapparaissent. »

### Constats démontrés (Jest, arbre JS)

Test `CompositionScreen.lacherVoisines0712.test.tsx` (montée de e4 en tête sur trois cartes ; descente de e1 sous deux cartes), juste après le lâcher puis après la mise en place :
- les voisines décalées ne sont **ni démontées ni remontées** (même instance de bloc, mêmes vues hôtes, une à une) ;
- **aucune vue** des voisines ne passe par une opacité inférieure à 1 ;
- aucune vue n'apparaît ni ne disparaît dans les voisines (pas de `FadeView` rejoué).

Le clignotement ne vient donc ni d'une clé React qui change, ni d'un remontage de liste, ni d'un fondu (`Fade*`, entrée Reanimated) rejoué dans l'arbre. Il est **natif** (iOS, Fabric), invisible pour Jest.

### Historique (règle VNext : comparaison avant correctif)

- Dernière version comparable : `e4-deplacement@v2` (KO du 06/12 sur un autre écart : carte de format bloquée en montant, `0ae91729f`) — le clignotement n'y était pas signalé.
- Entre v2 et v3 : `b9a506c67` (butée haute), `0ac7db0e2` (règle générale : déplacement 320 → 500 ms, fondu 450 → 600 ms, point de lecture de la place visée), `e2d555282` et `aa008bc89` (composant de fondu commun, passes 1 et 2).
- Mécanisme du lâcher : `prepareLayoutCommit` (story 7.4, `7a9bf5178`, 22/10) met à 0 la **valeur JS** des translations des voisines avant le rendu de la nouvelle disposition ; le pilote natif n'est remis à 0 qu'ensuite (`apply` dans un effet de mise en page, à défaut un minuteur). Or le registre lui-même note (story 7.5, `8f79a1137`, `resyncNative`) que, sous Fabric iOS, la translation d'une vue animée par le pilote natif n'est pas appliquée par les commits. Liste à plat à clés (`81e214b9d`, 04/12) : depuis, une carte n'est plus remontée mais déplacée nativement.
- Attribution : **indéterminée**. Aucun des commits v2 → v3 ne touche au lâcher ; la durée de déplacement allongée (500 ms) et le rendu plus lourd peuvent avoir rendu perceptible un défaut plus ancien, sans preuve.

### Hypothèses non démontrées (classées)

1. **Translation native périmée au rendu de la nouvelle disposition** : chaque voisine est rendue à sa nouvelle place avec encore son décalage d'aperçu (une hauteur de carte), donc recouverte par la carte suivante (dessinée au-dessus), jusqu'à la remise à 0 native — « disparaît » puis « réapparaît ». Concerne toutes les voisines décalées, dans les deux sens.
2. **Déplacement natif des vues (retrait / insertion Fabric)** : en montant une carte au-dessus de trois autres, React déplace exactement ces trois vues (algorithme de réconciliation à clés) ; en descendant, seule la carte portée est déplacée. La lecture de `react-native-reanimated` 4.5.1 (`LayoutAnimationsProxy_Legacy`, vues « MOVED ») ne montre pas de fondu déclenché pour une vue déplacée ; non exclu côté UIKit.

### Vérification ciblée proposée (avant toute correction)

- Relire la vidéo jointe à `e4-deplacement@v3` image par image (8 i/s) : voisines **décalées et recouvertes** (hypothèse 1) ou **effacées en fondu** ?
- Sur iPhone : le clignotement se produit-il aussi en **descendant** une carte sous deux ou trois autres ? Oui pour toutes les voisines → hypothèse 1 ; seulement en montant → hypothèse 2.

Aucune correction n'est faite tant que la cause n'est pas observée : une remise à 0 native anticipée ferait revenir les voisines à leur ancienne place avant la nouvelle disposition (saut inverse), ce que la story 7.4 avait écarté.

## Preuves et tests (ensemble de la mission)

- Nouveaux : `ExecutionParametersSheet.format0711` (point 5), `FormatModelScreen.d572catalogue` et `MovementSelectionScreen.cf2modifier` (point 3), `endSession.d665` (point 6), `chronologyPresentation.formatDansCircuit0712` (point 4), `layoutMoves.d649` et `CompositionScreen.deposeFormat0412` (point 1), `CompositionScreen.lacherVoisines0712` (point 2).
- Attendus modifiés : annotés et datés `[Avant : … — remplacé le 07/12/2026.]`, anciens tests conservés en commentaire quand ils sont remplacés en entier (point 1).
- `npx tsc --noEmit -p .` : aucune erreur.
- `npx jest --maxWorkers=2 src/domain` : 135 suites, 2671 tests, tout PASS.
- `npx jest --maxWorkers=2 src/features/sessions` : 17 échecs, tous préexistants et connus (compositionRail ×6, compositionDeletion, ExerciseScreen ×3, ExerciseRecovery ×2, movementPhaseDurations.a2b, CatalogueLifecycle.e7, CompositionScreen.r7, CompositionScreen.test ×2).
- Suites ciblées des points 3, 5 et 6 (activities, execution, i18n) : PASS.

## Éléments non corrigés ou hors périmètre

- Point 2 : voir ci-dessus.
- Point 1 : la carte de format est reconnue par son `originModel` (critère de l'écran) ; un ancien Circuit porteur sans modèle d'origine (sans carte de format affichée) n'est pas concerné. Le Superset (`originModel` SUPERSET) est un format : un exercice libre n'y entre plus et un membre n'en sort plus (attendus du 08/11 annotés).
  - Réponses de Hermann du 07/12/2026, consignées dans D-649 : Superset — « oui, c'est un format comme un autre. » (rien à changer) ; anciens circuits For time / AMRAP sans modèle d'origine — « non, ce ne sont que des données de test. » (rien à changer).
- Point 6 : [les répétitions de séries validées sans saisie restaient affichées — tranché le 07/12/2026 :] réponse de Hermann « les retirer de la zone. » — D-650, commit `a471fbaf2` (voir le rapport D-665).

## Vérifications restant à effectuer sur appareil réel

Tous les points : rendu et gestes sur iPhone (Jest ne prouve que l'arbre JS) ; point 2 : la vérification ciblée ci-dessus.

## Fichiers modifiés

Voir chaque commit ; pour ce commit : ce rapport et `src/features/sessions/__tests__/CompositionScreen.lacherVoisines0712.test.tsx`.

## Commit final

Le commit `test(composition): …` qui contient ce rapport (hash dans le compte rendu de mission).

## État Git

Arbre propre après ce commit ; aucun push.

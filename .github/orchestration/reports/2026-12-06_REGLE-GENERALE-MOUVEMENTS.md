# Règle générale des mouvements, et carte voisine recouverte pendant un déplacement (06/12/2026)

## Identifiant et objectif

Demandes de Hermann (06/12/2026, conversation) :

1. « Il y a un saut lorsque je déplace une carte, ou plutôt une disparition / apparition. C'est très désagréable. Il faut vraiment que les déplacements et les mouvements soient lents et fluides. » (vidéo `ScreenRecording_12-06-2026_21-40-50_1.mp4`)
2. « Il faut une règle générale de vitesse pour tous les mouvements, je ne peux pas demander à chaque fois de régler la vitesse. Et c'est la même chose pour les apparitions et disparitions, rien ne doit jamais se faire brusquement mais toujours en fondu. Il faut absolument une règle générale, si possible paramétrer généralement, et qu'on s'y tienne pour toute la solution. »
3. Choix des valeurs (question posée) : « Trois niveaux » — déplacement 0,5 s, fondu 0,6 s, ouverture ou fermeture d'une zone 0,8 s.

## Branche et commit de départ

`recette/agenda-axe-20261124` @ `b9a506c67`, arbre propre. Aucune fusion, aucun rebase, aucun push.

## 1. Carte voisine recouverte (vidéo)

**Lecture de la vidéo** (planches à 2 puis 10 images par seconde) : SkiErg (4e) monté en tête recouvre entièrement HIIT, dont la place reste vide en dessous, puis HIIT et Progression glissent ensemble ; même chose avec Tabata montée sur Progression.

**Cause** : la place visée se lit au centre de la poignée de la carte portée ; la voisine ne s'écarte qu'une fois ce centre passé au-delà d'environ les trois quarts d'elle, quand elle est déjà presque entièrement recouverte. Elle « disparaît » sous la carte portée, puis « réapparaît » en glissant.

**Correction** (`layoutDragShifts.ts`, `layoutDragPointerY` ; `CompositionScreen.tsx`) : le point de lecture part du centre de la poignée et avance, à mesure que la carte s'éloigne de sa place, d'un quart de carte vers son bord avant (haut en montant, bas en descendant). La voisine s'écarte quand elle est à moitié recouverte. Au repos : centre, inchangé.

**Essai écarté** : l'avance jusqu'au bord avant entier cassait des places validées (recette n° 2 et contre-recette n° 3 du 31/10 : monter un exercice au-dessus du Point de tête de son Circuit le faisait sortir du Circuit ; l'arrêt sur un Circuit replié ne l'ouvrait plus). Avec un quart de carte, ces tests passent.

## 2. Règle générale des mouvements

**Source unique** : `src/shared/ui/motion.ts` — `MOTION_MOVE_MS` = 500, `MOTION_FADE_MS` = 600, `MOTION_ZONE_MS` = 800 ; décision de Hermann citée en tête du fichier, avec ses exceptions. « Réduire les animations » reste respecté.

**Raccordements** (chaque ancienne valeur annotée dans le code, « [Avant : … — remplacé.] ») :

| Niveau | Constante (fichier) | Avant |
|---|---|---|
| Déplacement | `MOTION_SHIFT_DURATION_MS` (`compositionMotion.ts`, donc glisser, suppression, actions glissées, Catalogue) | 320 |
| Déplacement | `SHEET_ROW_SHIFT_MS` (`SheetMotion.tsx`) | 280 |
| Déplacement | `UNIT_ANIMATION_MS` (`KeyboardAccessoryBar.tsx`) | 450 |
| Déplacement | `SETTLE_MS` (`SwipeBetweenViews.tsx`) | 180 |
| Déplacement | `COLUMN_SHIFT_MS` (`FormatTables.tsx`) | 450 |
| Déplacement | agrandissement d'un champ (`fieldFocus.tsx`) | 160 |
| Déplacement | indicateur du sélecteur segmenté (`SegmentedControl.tsx`) | 220 |
| Déplacement | indicateur des onglets (`app/(tabs)/_layout.tsx`) | 250 |
| Fondu | `MOTION_FADE_DURATION_MS` (`compositionMotion.ts`) | 450 |
| Fondu | `ROW_LABEL_CROSSFADE_MS` (`ExecutionParametersSheet.tsx`) | 350 |
| Fondu | fond de la feuille des filtres (`FilterSheetPrimitives.tsx`) | 600 |
| Fondu | `CHOSEN_FADE_MS` (`MovementScreen.tsx`) | 300 |
| Fondu | `BEFORE_SESSION_FADE_MS`, `FADE_OUT_MS`, `FADE_IN_MS`, `VEIL_FADE_MS` (`ExecutionScreen.tsx`) | 300, 500, 500, 250 |
| Fondu | `ARC_FADE_MS` (`ExecutionTimerRing.tsx`) | 450 |
| Fondu | `CREATE_MENU_FADE_IN_MS`, `FLOATING_FADE_MS` | 600, 600 |
| Fondu | Circuit qui vient d'être posé (`CIRCUIT_ENTERING`) ; conteneur vidé (`LAYOUT_VANISH_FADE_MS`) | 700, 900 |
| Fondu | fermeture du mode catalogue d'un format (`FormatModelScreen.tsx`) | 450 |
| Fondu | écran de démarrage (`app/_layout.tsx`) | 300 |
| Zone | `CIRCUIT_REVEAL_DURATION_MS`, `CIRCUIT_HIDE_DURATION_MS` (`CircuitHeader.tsx`) | 700, 900 |
| Zone | `SHEET_MOTION_MS` (`SheetMotion.tsx`), `CARD_SHEET_MOTION_MS`, `SHEET_ENTRY_DURATION_MS` (`ExecutionParametersSheet.tsx`) | 350, 450, 250 |
| Zone | feuille des filtres : montée, ancrée, sortie (`FilterSheetPrimitives.tsx`) | 300, 480, 380 |
| Zone | branches du Catalogue et mode catalogue d'un format (`CATALOGUE_MOTION_MS`) | 450 |

**Exceptions** (inscrites dans `motion.ts`) : suivi du doigt (ressorts), clavier du système, transitions natives des modales (`animationType`, primitive native), écoulement du temps de l'exécution (anneau, pulsation de chaque seconde du coin), durées d'affichage et temps d'attente.

## Non traité dans ce lot

- **Apparitions et disparitions brusques** : la règle fixe la durée de tout fondu existant, mais des éléments affichés ou masqués par une condition, sans animation, restent à recenser écran par écran et à passer en fondu. Ce recensement ne se fait pas par recherche automatique : c'est le lot suivant (primitive commune de fondu, appliquée écran par écran).
- Le fondu de fin d'étape de l'exécution passe de 0,5 s à 0,6 s : les textes s'effacent pendant les 0,6 dernières secondes d'un compte à rebours (règle du 12/11 : « dernière demi-seconde » — remplacée par la règle générale).

## PRESERVE / CHANGE / FORBIDDEN

| PRESERVE | CHANGE | FORBIDDEN |
|---|---|---|
| Places offertes (`layoutDrop.ts` inchangé), Point de tête, arrêt sur un Circuit replié, butée haute, courbes d'animation, « Réduire les animations », transitions natives des modales | Point de lecture de la place visée ; durées raccordées aux trois niveaux | Fusion, rebase, reset, push, stash ; remplacement de primitive native |

## Preuves et tests

- `npx tsc --noEmit -p .` : 0 erreur. ESLint sur les fichiers touchés : aucune nouvelle erreur (6 erreurs `react-hooks` préexistantes dans `ExecutionScreen.tsx` et `CompositionScreen.tsx`, lignes non touchées).
- Suites par dossier (`src/features/sessions`, `activities`, `execution`, `src/shared` + `app`) : échecs restants comparés au code de départ, rejoué dans une copie de travail temporaire (retirée) sur les 9 suites concernées : 26 tests en échec avant, les mêmes 26 après (`composition-save-action`, rail, couleurs R-7, empreinte de `tokens.ts`, D-605 de la fenêtre des formats, feuille de l'Exercice…), sans lien avec les durées.
- Attentes mises à jour, annotées et datées (ancienne valeur conservée) : `compositionMotion.test.ts`, `CircuitHeader.test.tsx` (repli = déploiement), `FormatModelScreen.r0711.test.tsx`, `beforeSession.d577.test.tsx`, `ExecutionParametersSheet.test.tsx` (4), `CompositionScreen.test.tsx` (story 7.5 : attente allongée), `CompositionScreen.b4.test.tsx` (2 : doigt à 445 au lieu de 465 pour viser la fin d'un Circuit).
- Après mises à jour : ces suites, `CompositionScreen.premierePlace0612`, `deposeFormat0412`, `recette2composition` : verts.
- Jest complet en une passe : non exécuté (mémoire du poste) ; couvert par les quatre passes par dossier.

## Vérifications restant à faire sur iPhone

1. Monter une carte de la 4e à la 1re place, doucement puis vite : aucune carte ne disparaît sous la carte portée ; chaque voisine s'écarte quand elle est à moitié recouverte.
2. Vitesse générale : glissements, fondus, ouverture et fermeture d'un Circuit, d'un format, d'une feuille.
3. Exécution : effacement des textes en fin d'étape (0,6 s).

## Synchronisation code / documentation

- **Classe B** (décision explicite de Hermann, citée ci-dessus) : règle générale des mouvements. Inscrite dans le code (`motion.ts`, source unique). À reporter dans la documentation normative (charte d'interface et registre des décisions, branche de documentation, absente de cette branche) : **à reporter**, non appliqué.
- **Classe A** : point de lecture de la place visée (règle existante : la place s'ouvre sous la carte portée, recette n° 2 du 31/10).

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit dédié sur `recette/agenda-axe-20261124`, non poussé, aucune fusion. Hash donné dans le compte rendu.

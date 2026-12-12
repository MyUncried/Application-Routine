# 2026-12-12 — RECETTE-PROGRAMME-MODALE-PERIODE — Corrections en direct : haut d'écran et modale de la période

## Mission

- **Identifiant** : RECETTE-PROGRAMME-MODALE-PERIODE.
- **Objectif** : corrections demandées en direct par Hermann sur l'écran « Créer / Modifier un programme », avant le cahier de recette (« On procède aux premières corrections en direct avant que je n'attaque le cahier de recette »).
- **Clôture** : Hermann, 12/12/2026 : « Ok ça me parait très bien, on peut clôturer la modale de choix du calendrier. »

## Branche et commit de départ

- Branche `programmes/lot-4-plan-programme-20261212`, départ `846f8f2ee` (lots 1 à 4 empilés).

## Périmètre demandé / traité

Demandes R1 à R7, citées textuellement dans `_bmad-output/programmes-lot-3/spec-programmes-lot-3.md` (section « Recette en direct du 12/12/2026 ») :

1. Zone de contexte au format standard : composant `NativeSheetTop` (en-tête, `ContextBand` fondue, halo sous la croix).
2. Début, Durée et Fin ouvrent la même modale (`PlanningPopover`), fond grisé, fermée par un toucher en dehors.
3. Calendrier ou roue en tiroir sous la ligne choisie, séparateur conservé.
4. Roue resserrée, unités écrites en entier.
5. « Enregistrer » inchangé tant que la modale est ouverte.
6. Marges, alignement et taille du texte du calendrier.
7. Stabilité des marges du calendrier d'une ouverture à l'autre.

## Constats (analyse des vidéos)

Images extraites des enregistrements d'écran avec le ffmpeg d'`imageio-ffmpeg` (`uv`, hors du dépôt).

- Le même mois s'affichait tantôt correctement, tantôt avec des semaines étirées et rognées (~83 à 90 px entre rangées au lieu de ~57 à 60 sur les captures). Un passage par le sélecteur d'applications ou l'arrêt de l'enregistrement d'écran rétablissait l'affichage.
- Cause retenue : le calendrier natif d'iOS fige l'espacement de ses semaines à sa création, d'après la taille qu'il voit à cet instant. Il ne le recalcule qu'à un changement d'environnement.
- Le tiroir générique (`DrawerReveal`) recréait le calendrier à chaque ouverture, pendant la mesure et le mouvement de la zone. Les premières ouvertures, créées avec la modale, étaient correctes ; les suivantes non (vidéos 12-18, 12-45, 12-47).
- Les corrections intermédiaires (hauteur figée, largeur, hauteur du conteneur, cadre SwiftUI) n'agissaient pas sur ce moment de création ; elles n'ont pas stabilisé l'affichage.
- Correction retenue : tiroir propre à la carte (`PeriodDrawer`), même mouvement que la composition. Le contenu est de hauteur connue, créé une fois à l'ouverture de la modale, puis seulement découvert. Validé par Hermann.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs src/features/planning src/shared/ui/SheetFixedTop.tsx` : aucune erreur.
- `npx jest -w 2 src/features/programs src/features/planning src/shared` : 669 réussis, 1 ignoré, 1 échec déjà présent (PRE4-1.1/AC25, empreinte de `tokens.ts`, fichier non modifié).
- Tests ajoutés ou adaptés (`ProgramScreens.test.tsx`) :
  - la modale se ferme par le fond grisé ;
  - « Enregistrer » est figé pendant la modale, actif à la fermeture, et les choix sont retrouvés à la réouverture ;
  - deux calendriers sont créés dès l'ouverture, seul celui de la ligne choisie est découvert, et les tiroirs fermés sont masqués à VoiceOver et aux touchers.

## Hypothèses non démontrées

- La cause du calendrier qui s'étire est déduite des vidéos (création pendant le mouvement, recalcul au changement d'environnement). Elle n'est pas observable sous Jest ; la correction est validée visuellement par Hermann.
- Mois de six semaines : ils tiennent dans la hauteur fixe (324), rangées un peu resserrées. Non vérifié sur iPhone.

## Modifications réalisées

- `src/features/programs/ProgramSheetScreen.tsx` : haut standard, carte de la période en modale, tiroirs, état d'« Enregistrer » figé pendant la modale, réglages du calendrier et de la roue.
- `src/features/programs/PeriodDrawer.tsx` (nouveau) : tiroir de hauteur connue, contenu créé une fois.
- `src/shared/ui/SheetFixedTop.tsx` : `NativeSheetTop` reçoit `topInset` (facultatif, défaut 0).
- `src/features/planning/PlanningWheelPopover.tsx` :
  - nouveau composant `PlanningWheel`, la roue seule ;
  - réglages facultatifs de largeur de colonne et de hauteur ;
  - le panneau garde ses mesures pendant le mouvement d'un tiroir.
- `src/features/planning/PlanningControls.tsx` : `DateCalendar` reçoit les réglages facultatifs `width`, `height` et `compact`.
- `src/features/programs/__tests__/ProgramScreens.test.tsx` : tests adaptés et ajoutés.
- `_bmad-output/programmes-lot-3/spec-programmes-lot-3.md` : décisions R1 à R7 et synchronisation.

## Synchronisation code / documentation

- Classe B pour R1 à R7 (évolutions validées du rendu de l'écran, citations dans la spec du lot 3) ; classe D pour les choix techniques.
- Aucun document normatif modifié. Le contrat CE-PROG-02-C est à compléter lors de l'intégration documentaire : **préparé, non appliqué**.

## PRESERVE

Planification, composition et Agenda inchangés : les réglages ajoutés aux composants partagés sont facultatifs et absents chez eux, et `DrawerReveal` n'est pas modifié. Enregistrement, raccourcissement de la période, phases et plan du programme (lots 1 à 4) inchangés ; leurs tests passent.

## Éléments non traités ou hors périmètre

- Taille d'un seul texte du calendrier (jours de la semaine) : le calendrier natif ne le permet pas ; seule la taille de tout son texte est réduite.
- La suite du cahier de recette.

## Vérifications restant à faire sur iPhone

- Un mois de six semaines (par exemple mars 2027) dans les calendriers de Début et de Fin.
- Réglage « Réduire les animations » activé : les tiroirs s'ouvrent sans mouvement.

## Suite de la recette (même jour, R8 à R12)

Douleur sans cadre entre deux séparateurs ; invitation du plan vide retirée ; titre des frises sans année ; cadres des phases blancs à liseré fin, sous la ligne de titre du plan, absents de la vue calendrier ; programme sans phase : cadre et bandeau au nom du programme. Détails et citations : spec du lot 3, R8 à R12. Tests : `npx jest -w 2 src/features/programs src/features/planning src/shared/i18n` — 457 réussis, 1 ignoré ; tsc et eslint sans erreur. Écart à Figma signalé (R9) ; point à clarifier (R12).

## Commit final et état Git

Voir le commit qui contient ce rapport sur `programmes/lot-4-plan-programme-20261212` (poussé, aucune PR, aucune fusion).

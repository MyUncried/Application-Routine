# 2026-12-14 — RECETTE-D697-CARTE-ROUTINE-CORRECTIONS

## Identifiant et objectif
Corriger les écarts de la recette iPhone du 14/12/2026 (cahier « Recette Programmes lot 2 ») : KO `d697-fin`, `d697-format`, `d697-rappel` et constats a à l (« Autres remarques »).

## Branche et commit de départ
`programmes/vues-descriptives-20261213`, `363a5f336`.

## Périmètre demandé
« j'ai réalisé les tests, corrige les écarts des cas de test et des autres remarques. » Vidéo ajoutée pour le constat e.

## Périmètre traité
Les 3 KO et les 12 constats (détail par point dans la spec du lot, section « Recette du 14/12/2026 — corrections D-697 et carte de routine dépliée »). Les cas OK n'ont pas été modifiés.

## Constats
- KO Fin : la borne « pendant » n'avait pas d'unité propre ; ajout d'une unité optionnelle et de la colonne `routines.end_unit` (migration 058).
- KO Format : le formulaire s'affichait avant la fin du chargement (nom du programme, synthèse et « Nom obligatoire » changeant pendant l'ouverture) ; la ligne Programme ouvrait une feuille au lieu d'un tiroir.
- Constat e (vidéo, images à 20 i/s) : pendant la montée de la feuille, vignettes, titres et compteurs apparaissent décalés puis glissent en place en ~150 ms. Aucune animation de mise en page trouvée dans ces feuilles ; le détent était posé par l'écran après montage. Correction : détent dans les options de route.
- Constat l : le contenu déplié était démonté ou fondu sur place pendant que les cartes suivantes remontaient (chevauchement).
- `.expo/types/router.d.ts` (généré, ignoré par Git) était corrompu, probablement par deux Metro écrivant en même temps (LAN 8082 et tunnel 8084 sur le même dossier) ; déplacé dans le scratchpad pour régénération.

## Preuves et tests
- `npx jest -w 2 app src/domain src/features/programs src/features/planning src/shared src/infrastructure/database src/features/sessions` : 6 519 tests, 6 437 réussis, 35 échecs, 47 ignorés ; 469 suites réussies, 15 en échec.
  - 13 suites session/persistance déjà en échec avant ce lot (24 tests).
  - `app/__tests__/formatsWindowRoute.test.tsx` (10 tests) : mêmes échecs avec les versions de `HEAD` de `nativeSheet.ts` et `app/_layout.tsx` ; antérieur.
  - `src/shared/ui/__tests__/pre4Story11Controls.test.ts` (1 test) : empreinte de `tokens.ts`, fichier non modifié ; antérieur.
- `PlanningScreen.integration` 43/43 ; Journal 41/41 ; nouveaux tests `migration058.endUnit`, `planningDraftRecette1412`, cas `forEndUnit` dans `journal.test.ts`.
- `npx tsc --noEmit -p .` : 0 erreur (après mise à l'écart du fichier généré corrompu).

## Hypothèses non démontrées
- Constat e/f : cause plausible (changement de détent pendant la présentation), non prouvée.
- Couleur du fond de la zone dépliée : bande de la carte, à confirmer.

## Modifications réalisées
Voir la spec du lot. Migration de base de données 058 (colonne nullable, aucune donnée existante modifiée).

## Non corrigé / hors périmètre
- Patch du registre D-697 préparé, non appliqué (`_bmad-output/programmes-vues-descriptives/patch-D697-recette-1412.patch`).
- Annotation de r21-j-deploye / D-695 sur la branche normative.
- Repli Android : la roulette « Pendant » n'affiche que le nombre.

## Vérifications sur appareil réel
1. Fin → Pendant : unité jours / semaines ; bascule Pendant ↔ Jusqu'au en fondu.
2. Rappel : 4 h, 24 h, sans « Autre ».
3. Ouverture d'une routine existante : rien ne bouge, pas de « Nom obligatoire ».
4. Programme : tiroir avec la liste ; Jours avant Fin ; aucun jour coché par défaut, validation grisée.
5. Catalogue des séances et choix du programme : ouverture sans effet « puzzle ».
6. Parcours : plein écran, pas de poignées, « Séances par créneau ».
7. Routines : dépliage / repli en tiroir sans chevauchement, bandes et fond colorés, nom non répété.
8. La migration 058 s'applique au lancement (base existante conservée).

## Fichiers modifiés
Voir `git show --stat` du commit de livraison (73 fichiers : planification, Journal, domaine Routine, base de données, i18n, feuilles natives, tests dont ~42 tests de migration passant de la version 57 à 58).

## Commit final et état Git
Commit de livraison indiqué dans le message final ; branche poussée sur origin.

## Complément — régression constatée sur iPhone (14/12/2026, 02:23)
- Constat (capture de Hermann) : « Catalogue des séances » ouvert sur toute la hauteur, la croix et le titre sous la barre d'état.
- Cause (attribution plausible) : le détent posé dans les options de route (`titleCappedSheetOptions`, commit `5a256bfa2`, constats e/f) n'est pas appliqué par la feuille native. Toutes les autres feuilles de l'app posent leur détent depuis l'écran (`Stack.Screen`), ce qui fonctionne, y compris au-dessus d'une modale plein écran.
- Correction : retour au détent posé par l'écran pour `planning-selection`, `planning-program` et `program-attach` ; `titleCappedSheetOptions` supprimé. Le préchargement des séances (constat f) est conservé.
- Conséquence : la correction e/f se réduit au préchargement ; l'effet « puzzle » peut subsister. À revérifier sur iPhone.
- Tests : `npx jest -w 2 src/features/planning src/features/programs src/shared/ui` : 697 réussis, 1 ignoré, 1 échec antérieur (`pre4Story11Controls`, empreinte de `tokens.ts`) ; `app/__tests__/rootLayoutGesture.test.tsx` 7/7 ; `tsc` 0 erreur.

## Complément 2 — catalogue toujours en haut de l'écran (14/12/2026, 02:40)
- Constat de Hermann : « Ouverture de la modale du catalogue des séances, lorsqu'on planifie une séance, elle monte tout en haut, le bouton annuler et valider ne sont plus atteignables » (après `a8d6362e0`).
- Analyse : la seule différence restante avec le dernier état correct (avant `5a256bfa2`) est le passage de « Planifier » en plein écran (constat h). Aucune autre feuille de l'app n'est posée sur une modale plein écran avec un détent ; la feuille du catalogue posée dessus monte jusqu'en haut. Attribution : plausible (seul changement restant), mécanisme natif non démontré.
- Correction : « Planifier » revient en feuille native (`NATIVE_SHEET_OPTIONS`), en-tête sans marge de zone sûre. Constat h rouvert, À CLARIFIER.
- Tests : `npx jest -w 2 src/features/planning app/__tests__/rootLayoutGesture.test.tsx` 267 réussis, 1 ignoré ; `tsc` 0 erreur ; eslint propre.

## Complément 3 — hauteur des cartes de la vue Routines (14/12/2026)
- Demande de Hermann : « Écran calendrier, vue Routines : diminue de 2px la hauteur des cartes en haut et en bas, laisse l'emplacement des cartes tel qu'il est, cela va augmenter l'espace entre de six cartes » (lu « entre les cartes »).
- Modification : `JOURNAL_ROW_HEIGHT` 84 → 80 (`JournalRoutineCard.tsx`, carte et actions glissées) ; élément de liste `item` (`JournalScreen.tsx`) : 2 au-dessus, 6 au-dessous (au lieu de 0 / 4). Pas de la liste inchangé (88) ; chaque carte reste centrée dans son ancien emplacement ; 8 entre deux cartes. Contenu de la carte toujours centré verticalement (marges internes inchangées).
- Effet de bord : 6 entre l'en-tête de groupe et la première carte au lieu de 4 (même emplacement de carte qu'avant).
- Synchronisation documentaire : classe B ; spec du lot (table D-695 révisée) ; registre D-695 « Hauteur : 84 » : `_bmad-output/programmes-vues-descriptives/patch-D695-hauteur-80.patch`, `git apply --check` OK sur un index temporaire — préparé, non appliqué.
- Tests : `npx jest -w 2 src/features/planning` 260 réussis, 1 ignoré (2 tests ajustés : hauteur 80, marges 2 / 6) ; `tsc` 0 erreur ; eslint propre.
- À vérifier sur iPhone : hauteur et espacement des cartes, glisser (actions de 80 de haut).

## Complément 4 — marge du bas de la zone dépliée (14/12/2026)
- Demande de Hermann : « Et en mode déployé réduis aussi la hauteur du cadre de manière à ce que la marge en bas soit égale à celle d'en haut ».
- Constat : la zone dépliée avait 8 de marge en haut et en bas, plus les marges propres de la composition (4 au-dessus, 8 au-dessous de ses lignes) : 8 ou 12 au-dessus du premier texte, 16 sous le dernier.
- Modification : `JournalRoutineExpansion` reçoit `bottomPadding` (8 par défaut) ; le Journal passe 0 quand le nom de séance ouvre la zone, 4 quand la composition l'ouvre. Marge du bas = marge du haut (8 ou 12). `SessionCompositionTree` inchangé (partagé avec les catalogues).
- Synchronisation documentaire : classe B ; spec du lot (table D-695 révisée) ; registre non concerné.
- Tests : `npx jest -w 2 src/features/planning` 260 réussis, 1 ignoré (assertions ajoutées sur les marges de la zone dépliée) ; `tsc` 0 erreur ; eslint propre.
- À vérifier sur iPhone : marges haut et bas de la zone dépliée (séance seule, nom personnalisé, parcours) ; ouverture et fermeture du tiroir.

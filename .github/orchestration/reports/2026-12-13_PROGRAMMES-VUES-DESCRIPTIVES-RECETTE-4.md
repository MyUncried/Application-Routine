# 2026-12-13 — PROGRAMMES-VUES-DESCRIPTIVES-RECETTE-4

## Identifiant et objectif

Recette n° 4 du plan du programme, avec trois captures d'iPhone. Demande de Hermann, recopiée dans la spec du lot :
1. frise au jour : conserver une marge sous le tableau figé ;
2. liste et tableau : conserver une marge sous le contrôle figé ; entre la zone de contexte et le contrôle, le fond reste coloré et rien de ce qui défile ne se voit ;
3. corriger le défaut d'affichage au début de la première période de la frise au jour.

## Branche et commit de départ

`programmes/vues-descriptives-20261213` @ `cfe83bf05` (recette n° 3).

## Périmètre demandé / réellement traité

- Points 1 et 2 : traités.
- Point 3 : cause entièrement établie. La partie affichage est corrigée (numéros collés) ; la partie calcul (jour isolé au début) attend une décision de Hermann (Q-R4).

## Constats

- Capture du tableau : entre la zone de contexte et la ligne figée, le contenu qui défile apparaissait (« 1 semaine »). Le fondu du bas de la zone de contexte laisse passer ce qui est dessous, et rien ne couvrait cette hauteur.
- Captures de la frise au jour, reproduites avec un calendrier construit comme celui de « Tester » :
  - Les modifications faites après le début créent une version datée du lendemain (P8).
  - `periodStarts` ajoutait un repère de période à chaque date d'effet qui changeait le réglage des repos. Avec des repos intégrés, ce changement ne modifie pas le découpage. D'où les numéros « 12 13 14 » collés.
  - Une modification faite le jour même du début prend aussi effet le lendemain, car `isProgramStarted` considère le programme commencé dès son premier jour. Le jour du début garde la phase de la version d'origine (invisible dans « Tester » ; petit cadre isolé le 11 dans « Rééducation du genou », dont le début a été reporté au 21). Les phases modifiées démarrent le lendemain, décalées d'un jour sur les périodes.

## Hypothèse de cause

Démontrée pour les numéros collés et pour le jour isolé, par reproduction sur des calendriers construits comme ceux des captures. La base de l'iPhone n'est pas accessible : les versions exactes de « Rééducation du genou » n'ont pas été relues.

## Hypothèses non démontrées

- « Liste Plan » désigne la frise au jour : les deux captures montrent cette vue.
- Marge de 12 (écart standard entre les cartes de l'écran).

## Modifications réalisées

- `stickyScroll.ts` : `STICKY_GAP` (12), opacité des fonds ajoutés une fois figé, hauteur `cover` (zone de contexte).
- `ProgramPlan.tsx` :
  - fonds pleine largeur ajoutés une fois figé, au-dessus de l'élément jusqu'en haut de l'écran et en marge de 12 dessous : sur la ligne de vue en liste et tableau, sur le plan en frise au jour et calendrier ;
  - intertitre de la liste et position à l'ouverture décalés de la marge.
- `ProgramSheetScreen.tsx` : hauteur de la zone de contexte transmise.
- `programPlanModel.ts` : `sameCutting` ne compare plus les repos en mode intégré.
- Tests :
  - `programPlanModel.test.ts` : repos intégrés modifiés après le début, sans repère ; repos insérés, avec repère ;
  - `ProgramScreens.test.tsx` : fonds et marge figés dans chaque vue ; formule du positionnement.
- Spec du lot : recette n° 4 et question Q-R4 (À CLARIFIER).
- Patch documentaire régénéré (recettes n° 1 à 4).

## PRESERVE / CHANGE / FORBIDDEN

- PRESERVE :
  - calcul du calendrier (`programCalendar.ts` inchangé) ;
  - règle P8 ;
  - repères des changements réels de découpage (ancrage, mode, durée de la période, repos insérés).
- CHANGE : marges et fonds figés ; repères des changements de repos intégrés.
- FORBIDDEN, respecté : aucune modification de la règle P8 sans décision ; aucune fusion.

## Preuves et tests

- `npx tsc --noEmit` : aucune erreur.
- `npx eslint src/features/programs` : aucune erreur.
- `npx jest -w 2 src/features/programs src/shared/i18n` : 29 suites, 273 tests, tous verts.
- Aucune vérification n'a été faite sur iPhone.

## Synchronisation code / documentation

- Classe B pour R4-1 et R4-2 : le patch `_bmad-output/programmes-vues-descriptives/doc-d692-precisions-20261213.patch` est régénéré (recettes n° 1 à 4) et vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**
- Classe A pour les repères de période (règle de la recette du 12/12/2026).
- Classe C pour le jour isolé : À CLARIFIER Q-R4.

## Éléments non corrigés ou hors périmètre

- Le jour isolé au début d'un programme modifié le jour de son début (Q-R4). Même avec la correction recommandée, les programmes déjà enregistrés garderaient ce jour.
- Les échecs de tests de sessions et de base de données déjà présents avant le lot ; non relancés ici.

## Vérifications restant à faire sur iPhone

1. Frise au jour et calendrier figés : une marge reste sous le tableau ; la carte de phase et les routines disparaissent à cette distance.
2. Liste et tableau figés :
   - une marge reste sous le contrôle ;
   - entre la zone de contexte et le contrôle, le fond est uni, sans rien de ce qui défile ;
   - en liste, l'intertitre se place sous la marge.
3. « Tester » : les numéros 13 et 14 n'apparaissent plus ; seuls 12, 19, 26… restent. Le jour 12 vide est toujours là (Q-R4).

## Fichiers modifiés

Voir `git show --stat` du commit de livraison.

## Commit final et état Git

Commit qui contient ce rapport, sur `programmes/vues-descriptives-20261213`, poussé vers `origin`. Aucune PR et aucune fusion. Le hash est donné dans le message de clôture.

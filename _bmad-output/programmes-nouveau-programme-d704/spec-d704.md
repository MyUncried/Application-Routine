# Spec BMAD — Programme, D-704 : page « Nouveau programme » (premier lot : Programme libre et Cycles avec décharge)

- **Branche** : `programmes/lot-5-paliers-20261214` (worktree `C:\Dev\kodjo-programmes-lot2`), empilée comme les lots précédents. Aucune fusion.
- **Source normative** : D-704, registre (chapitre 07) de la branche de documentation `docs/programmes-paliers-reconciliation-20261210` (absente de cette branche : annotations **préparées, non appliquées**). Figma : PROG 12 `14841:27036` (liste), PROG 12 jeux de photos `14856:27076`, PROG 13i `14870:27072`, PROG 13j `14870:27337`.
- **Ordre** : Hermann, 16/12/2026, « B » : constats rapides, puis D-704, puis le reste des paliers. Le 19/12/2026 : « je veux faire D-704 ».

## Demandes et réponses de Hermann (19/12/2026), recopiées

- « on peut développer ce qui existe (libre et décharge), et laisser désactiver le reste en attendant que je les spécifie. Cela donnera déjà la page, et l'accès aux deux formats existants. »
- « Je réponds aux questions mais attention, ne change rien de ce qui a été validé pour le programme libre en terme de comportements et de règle de gestion. Ce qu'on développé la c'est un point d'entrée vers le format libre, donc la première modale à les même règles que la modale actuelle de date. »
- Croix de la carte de création : « Retour aux formats (Recommandé) ».
- Rythme des phases à la création : « Oui, les deux (Recommandé) » (Hebdomadaire et Personnalisée).
- « Partir d'un de mes programmes » : « Liste au format du catalogue des programmes » (puis la fenêtre « Dupliquer le programme » existante, D-696).

## Périmètre

- Page « Nouveau programme » (plein écran, croix à gauche) ouverte par « Créer un programme » du catalogue des programmes.
- Cartes de format : Programme libre et Cycles avec décharge actives ; Blocs et Objectif date affichées grisées et inactives (en attente de spécification).
- « Ou partir de » : « Utiliser un modèle » grisé (D-704, D-570) ; « Partir d'un de mes programmes » : liste au format du catalogue, puis « Dupliquer le programme ».
- Carte de création : la carte des dates existante, coiffée de la photo du format (croix et coche sur la photo), ligne « Nom » en tête.
  - Programme libre : mêmes lignes et mêmes règles que la carte des dates actuelle (D-673, D-701, D-703) ; seuls la coiffe photo et la ligne Nom s'ajoutent (D-704).
  - Cycles avec décharge : Nom, Début, Nombre de cycles, Charge (« Suivie d'une semaine de décharge. »), Pendant et Fin calculés (gris), Date de fin fixe, Rythme des phases, Thème de couleurs, « Structure créée ».
- Photos : jeu homme ou femme selon la préférence « silhouette » du profil, homme sans préférence.

## Interprétations (à présenter)

- Cycles avec décharge : 3 cycles et 3 périodes de charge par défaut (maquette) ; nombre de cycles de 1 à 12, charge de 1 à 8 périodes ; décharge d'une période. Phases nommées « Charge N » et « Décharge N » (D-704) ; couleurs des phases selon la règle existante (couleur par rang dans le thème), la maquette montrant toutes les charges d'une couleur et toutes les décharges d'une autre.
- Croix : retour à la page des formats, rien n'est créé ; coche : la carte se ferme, l'écran du programme reste en création (« Enregistrer » inchangé).
- « Partir d'un de mes programmes » : après la copie, retour au catalogue des programmes.

## Inventaire PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : carte des dates et toutes ses règles (Début, Phases, Rythme des phases, Durée, Fin, Date de fin fixe, Thème, croix et coche) ; écran du programme en création et en configuration ; « Enregistrer » ; fenêtre « Dupliquer le programme » (D-696) ; carte du catalogue (`ProgramCard`) ; catalogue sauf l'action « Créer un programme » ; frise ; thèmes ; modèle de données du programme.
- **CHANGE** : « Créer un programme » ouvre la page « Nouveau programme » ; coiffe photo et ligne Nom sur la carte ouverte depuis un format ; lignes propres à Cycles avec décharge ; « Structure créée » ; huit photos importées.
- **FORBIDDEN** : nouvel objet de domaine « format » persistant ; lien gardé entre le programme et son format ; carrousel PROG 12b ; Blocs, Objectif date et modèles actifs ; tout changement de règle du programme libre.

## Étapes

| Étape | Contenu | État |
|---|---|---|
| 1 | Domaine : réglage « Cycles avec décharge » (`programFormats.ts`, fonction pure) et tests | fait |
| 2 | Page « Nouveau programme » (`ProgramNewScreen`), route `program-new`, entrée du catalogue | fait |
| 3 | Carte de création : coiffe photo (`ProgramFormatHeader`), ligne Nom, lignes de Cycles avec décharge, « Structure créée » | fait |
| 4 | « Partir d'un de mes programmes » (`ProgramCopySourceScreen`, route `program-copy-source`) | fait |
| 5 | Tests ciblés, rapport, synchronisation, cahier de recette (points 177 à 184) | fait |

## Recette du 20/12/2026, recopiée

« Création d'un nouveau programme : cliquer sur un format ouvre d'abord l'écran du programme vierge, puis la modale. Il faut ouvrir la modale sur l'écran du choix du format, puis basculer sur l'écran du programme formaté. »

Fait : depuis un format, `program-sheet` est présenté en modale transparente avec fondu (`app/_layout.tsx`, options selon le paramètre `format`) ; l'écran du programme est à l'opacité 0 sous la carte, puis apparaît en fondu (`MOTION_FADE_MS`) à la coche (`ScreenFade`). Croix : retour aux formats, inchangé. Ouverture depuis le catalogue (programme existant) : inchangée. Classe B ; annotation ajoutée au patch préparé de D-704 (préparé, non appliqué). Test : `ProgramNew.d704` « recette du 20/12/2026 ». Point de recette 185.

Suite (20/12/2026), recopiée : « Format > renseignement de la modale > création d'un programme libre > ouverture de la modale date > Annuler : on revient sur l'écran des formats. Quand on annule  la modale de date à partir de l'écran du Programme on doit retourner sur le programme, pas sur le format. »

Fait : croix de l'en-tête du format = retour aux formats seulement avant la première coche ; ensuite, `cancelCard` (fermeture et annulation des changements de la carte, comme la carte des dates d'origine). En-tête et lignes de la carte inchangés. Classe B ; patch D-704 complété. Point de recette 187.

Suite (20/12/2026), recopiée : « Retire le texte "structure cree" Réduit un peu la hauteur des lignes et Revois la taille de la modale pour que tout tienne ldàs la modale »

Fait (carte de création d'un format seulement ; carte des dates d'un programme existant inchangée) : libellé « Structure créée » retiré, frise conservée (interprétation : « le texte » = le libellé) ; lignes 44 → 40 ; `PlanningPopover` : prop `headerClearance` (défaut : RP-6 inchangé), à `false` pour cette carte — hauteur maximale = écran moins zone sûre et gouttière. Estimation sur un iPhone de 874 points : contenu Cycles avec décharge ≈ 581 pour une hauteur disponible ≈ 810. Classe B ; patch D-704 complété. Point de recette 188.

Suite (20/12/2026), recopiée : « Sur la modale, la photo avec les boutons ne dois jamais disparaître » ; « Les textes glissent dessous ».

Fait : `PlanningPopover` prop facultative `fixedHeader` (carte centrée : posée au-dessus de la zone qui défile) ; carte d'un format : photo, croix et coche dans cet en-tête fixe, les lignes défilent en dessous. Classe B (rendu de la carte). Point de recette 189.

## Synchronisation code / documentation

- **A — Conformité à D-704** (registre, branche de documentation) : page, cartes de format, photos selon la silhouette, carte de création coiffée de la photo, lignes de Cycles avec décharge, « Structure créée », « Partir d'un de mes programmes » (D-696). Programme libre : carte des dates inchangée (D-673, D-701, D-703).
- **B — Évolution validée** (Hermann, 19/12/2026) : Blocs, Objectif date et « Utiliser un modèle » affichés et inactifs ; croix de la carte = retour aux formats ; liste au format du catalogue. Annotation de D-704 **préparée, non appliquée** : `d704-premier-developpement.patch` (vérifiée par `git apply --check --cached` sur un index temporaire lu depuis `origin/docs/programmes-paliers-reconciliation-20261210`).
- **C — Interprétations à présenter** (rien n'est promu en règle) : bornes des roulettes (1 à 12 cycles, 1 à 8 périodes de charge) ; couleurs de la « Structure créée » par rang de phase (règle existante des thèmes, la maquette montrant une couleur pour les charges et une pour les décharges) ; retour au catalogue après une copie ; titre « Partir d'un programme » de la liste ; créé depuis un format, « Enregistrer » ferme aussi la page des formats.
- **D — Technique** : routes en plein écran, état initial calculé à la création (aucun effet au montage).

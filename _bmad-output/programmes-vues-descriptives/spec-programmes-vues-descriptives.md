# Spec BMAD — Écran du programme : vues descriptives liste et tableau, à titre d'essai (13/12/2026)

Branche `programmes/vues-descriptives-20261213`, créée depuis `bb54164f3` (`programmes/frise-jour-20261212`). Aucune fusion.

Sources :

- Documentation : branche `docs/programmes-paliers-reconciliation-20261210` (commit `8cd56337`), registre D-692, D-672 (navigation, annotée), D-633, contrat CE-PROG-02-C. Branche non fusionnée ; les règles utiles sont recopiées ci-dessous.
- Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page Prototype MVP : PROG 20d « Programme — Vue liste (semaines, exercices) » (`14613:26230`) et PROG 20f « Programme — Vue liste (tableau par phase) » (`14615:26381`), lus avant de coder (contexte de design et capture). PROG 20c et 20e écartés. Exercices, photos et volumes des maquettes fictifs.

## Demande de Hermann (13/12/2026), recopiée

> Développe deux vues descriptives du plan, à titre d'essai, à la place de la frise à la semaine (D-692 du 13/12/2026).
>
> Contrôle « Vue du plan »
> - Quatre vues : frise au jour, liste, tableau, calendrier. La frise à la semaine est retirée.
> - Les symboles de la liste et du tableau ne sont pas encore dessinés : propose deux symboles SF Symbols cohérents avec les deux existants et signale-les.
> - Vue à l'ouverture : la dernière vue choisie pour le programme (D-672) ; à défaut, frise au jour jusqu'à 6 semaines, liste au-delà, calendrier une fois le programme commencé.
>
> Règles communes à la liste et au tableau
> - Ce qui est prévu, sans aucun statut de réalisation.
> - Unité : l'exercice, toutes séances confondues ; un exercice présent dans plusieurs séances de la semaine voit ses volumes additionnés. Volume dans l'unité de l'exercice (« rép. », « min », « km »).
> - Une semaine = une période du programme ; aucune semaine à cheval sur deux phases.
> - Pas de fenêtre ni de flèches : la vue couvre tout le programme et défile ; à l'ouverture, positionnée sur la semaine en cours (sinon le début). Ligne de titre : période du programme entier.
> - Intertitre de phase : majuscules, gras, 16 points ; durée de la phase à droite (« 4 semaines »), sans dates.
> - Pas de palier affiché : sa variation se lit dans le volume.
> - Volume en bleu gras quand il change par rapport à la semaine précédente, pour le même exercice.
>
> Liste par semaine (PROG 20d)
> - Une carte par semaine : « Semaine N » à gauche, repère « Cette semaine » pour la semaine en cours, dates à droite.
> - Une ligne par exercice : photo de l'exercice, nom, nombre de séances de la semaine qui le contiennent dessous, volume à droite.
> - Repos en dernière ligne, en gris clair (« Repos · mar. 13 et mer. 14 »).
>
> Tableau par phase (PROG 20f)
> - Une carte par phase. Colonnes = semaines (« S5 », date de début dessous), semaine en cours sur fond bleu clair.
> - Lignes = exercices (photo, nom tronqué si nécessaire, unité dessous) ; volume par semaine.
> - Pied : lignes « Séances » et « Repos » (« 2 j », « – »).
> - Si les semaines dépassent la largeur, défilement horizontal, la colonne des exercices restant fixe.

(Sources, méthode et tests de la demande : voir le message du 13/12/2026 ; ils sont repris dans les sections ci-dessous.)

## Règles documentaires recopiées (branche de documentation, `8cd56337`)

D-692 (registre, 13/12/2026), extraits :

> - **Statut** : deux vues développées pour essai sur iPhone ; elles remplacent la frise à la semaine dans le contrôle « Vue du plan » (frise au jour, liste, tableau, calendrier). Le choix final entre liste et tableau se fera après essai.
> - **Contenu commun** : ce qui est prévu, sans aucun statut de réalisation. Unité : l'exercice, toutes séances confondues ; un exercice présent dans plusieurs séances de la semaine voit ses volumes additionnés. Volume dans l'unité de l'exercice (« rép. », « min », « km »). Une semaine = une période du programme ; une phase compte un nombre entier de périodes, donc aucune semaine n'est à cheval sur deux phases. Pas de fenêtre ni de flèches : la vue couvre tout le programme et défile ; à l'ouverture, elle est positionnée sur la semaine en cours (ou le début si le programme n'a pas commencé). Ligne de titre : la période du programme entier.
> - **Pas de palier affiché** : un changement de palier se lit par la variation du volume.
>
> Remplace : la frise à la semaine (D-633, D-672 navigation). Classe B, essai. Frise au jour et calendrier inchangés.

D-672 (navigation, annotée le 13/12/2026) :

> - Vue à l'ouverture : la dernière vue choisie pour ce programme ; à défaut, frise au jour si le programme dure jusqu'à 6 semaines, frise à la semaine au-delà, calendrier une fois le programme commencé. [Remplacé le 13/12/2026 par D-692 : la frise à la semaine est remplacée, à titre d'essai, par la liste par semaine et le tableau par phase.] Le choix de vue est mémorisé aussitôt ; ce n'est pas une modification du programme (ni « Enregistrer » ni « Annuler »).
> - Changement de vue : la nouvelle vue affiche la période qui contient le jour sélectionné, sinon le premier jour visible de la vue précédente.
> - Sélection : une phase ou une routine sélectionnée le reste en changeant de vue ou de fenêtre, et sa carte reste affichée ; un jour sélectionné n'existe qu'en calendrier.

CE-PROG-02-C, ligne de titre (précisée le 13/12/2026) : « contrôle « Vue du plan » = frise au jour, liste par semaine (PROG 20d 14613:26230), tableau par phase (PROG 20f 14615:26381), calendrier, à titre d'essai ; la frise à la semaine est retirée ; liste et tableau sans flèches, titre = période du programme. »

## Mesures relevées dans Figma

Ligne de titre et contrôle : inchangés (titre Inter Semi Bold 14 ; contrôle 130 × 38, trois options ; il en compte désormais quatre).

Commun : contenu à 24 des bords, largeur 354 ; intertitre de phase Inter Bold 16, `#141414`, interlettrage 0,64, majuscules ; durée à droite Inter Regular 13 `#737885` ; carte blanche, rayon 12, 29 sous le haut de l'intertitre ; 16 entre une carte et l'intertitre suivant (245 − 229) ; 10 entre deux cartes de semaine (510 − 500).

Liste (PROG 20d) :

- En-tête de carte : « Semaine N » Inter Semi Bold 15 `#141414` à 14 du bord et 12 du haut ; repère « Cette semaine » pastille `#E8EBFF` rayon 8, hauteur 19, texte Inter Medium 11 `#0508E5`, retrait 7, à 9 après le titre ; dates Inter Regular 13 `#737885` alignées à droite (14 du bord), 13 du haut.
- Séparateur `#E5E8ED` de 1, à 38 du haut, de 14 à 14 des bords.
- Lignes d'exercice : pas de 50, première à 48 ; photo 40 × 40 rayon 6 à 14 du bord ; nom Inter Regular 14 `#141414` à 64 du bord, 2 sous le haut de la photo ; « N séances » Inter Regular 12 `#737885` 19 sous le nom ; volume Inter Regular 13 `#737885` aligné à droite, centré sur la photo ; changé : Inter Semi Bold 13 `#0508E5`.
- Repos : Inter Regular 13 `#9EA3AD`, à 14 du bord, 10 sous la dernière photo ; 14 de marge basse ; sans repos, 12 de marge basse (200 = 148 + 40 + 12).

Tableau (PROG 20f) :

- En-tête : « S4 » Inter Semi Bold 13 `#141414` (semaine en cours : `#0508E5`), centré dans la colonne, 10 du haut ; date « 6/10 » Inter Regular 10 `#737885` 17 dessous. Séparateur `#E5E8ED` à 46 du haut, de 12 à 12 des bords.
- Colonnes : 38 de large jusqu'à 4 semaines, 34 au-delà ; elles s'alignent à droite (12 du bord) ; la colonne des exercices prend le reste (138 avec 4 semaines, 86 avec 6).
- Lignes : pas de 38, première à 54 ; photo 30 × 30 rayon 6 à 12 du bord ; nom Inter Regular 13 `#141414`, tronqué par « … », à 50 du bord ; unité Inter Regular 11 `#737885` 17 dessous ; volume Inter Regular 13 `#141414` centré, 7 sous le haut de la ligne ; changé : Inter Semi Bold 13 `#0508E5`.
- Pied : séparateur à 8 sous la dernière photo ; « Séances » et « Repos » Inter Regular 12 `#737885`, pas de 20 ; valeurs centrées, même style.
- Semaine en cours : colonne de fond `#E8EBFF`, 36 de large, rayon 8, de 6 du haut à 6 du bas de la carte.

## PRESERVE / CHANGE / FORBIDDEN

- **PRESERVE** : frise au jour (rendu, défilement, haptique), calendrier et sa carte du jour, cartes de phase et de routine, sélection, ligne de titre et flèches des vues à fenêtre, comptage D-672 (`count`, Volume de la carte de phase), stockage existant `programs.plan_view` (non modifié, toujours écrit pour la frise au jour et le calendrier).
- **CHANGE** : contrôle « Vue du plan » (quatre options, dont deux symboles nouveaux), vue par défaut, deux vues nouvelles, mémorisation des deux nouvelles valeurs, projection du Catalogue (champ facultatif des volumes d'exercice).
- **FORBIDDEN** : marque de statut ou « réalisées » dans la liste ou le tableau ; palier affiché ; fenêtre ou flèches dans ces vues ; modification de la frise au jour ou du calendrier ; fusion de la branche de documentation.

## Règles appliquées et choix

1. **Contrôle** : ordre frise au jour, liste, tableau, calendrier. Piste élargie à quatre options (pas de 42, comme les trois existantes).
2. **Symboles proposés** (à confirmer par Hermann) : SF Symbols `list.bullet` pour la liste et `tablecells` pour le tableau, redessinés en SVG au trait des deux symboles existants (18 × 18, même teinte, même épaisseur) pour rester homogènes avec eux, qui sont eux-mêmes dessinés.
3. **Vue par défaut** (D-672 annoté par D-692) : calendrier une fois le programme commencé ; sinon frise au jour jusqu'à 6 semaines, liste au-delà.
4. **Mémorisation** : la colonne `programs.plan_view` n'accepte que `DAY`, `WEEK`, `MONTH` (contrainte SQLite, modifiable seulement en reconstruisant la table, à laquelle d'autres tables sont liées). Choix technique : migration 056, colonne supplémentaire `plan_view_trial` (`DAY`, `LIST`, `TABLE`, `MONTH`), lue en priorité ; `plan_view` reste écrite pour la frise au jour et le calendrier. Une ancienne valeur `WEEK` est relue comme « aucune vue mémorisée » (vue par défaut). Classe D.
5. **Volumes** : par exercice (même Mouvement, copies comprises) et par unité ; un exercice prescrit dans deux unités différentes (répétitions dans une séance, durée dans une autre) fait deux lignes. Somme des cibles chiffrées de ses séries ; un Circuit en Tours multiplie par son compte, un Circuit de Séries joue la série i au passage i, un Cycle multiplie ses membres ; un Format posé dans un Circuit est joué à chaque passage. Une série « à l'échec » ou non renseignée n'a pas de volume : le total connu est précédé de « ≥ » ; sans aucune valeur, « – ». AMRAP et Death by (tours indéterminés ou progressifs) : un passage compté, total précédé de « ≥ ». Côtés (exercice bilatéral) : cible comptée telle que prescrite, sans doubler.
6. **Unités affichées** : liste « rép. », « min », distance dans l'unité lisible du système de l'exercice (m ou km ; yd ou mi), choisie une fois par ligne pour tout le programme. Tableau : unité sous le nom « rép. », « minutes » (Figma), « m », « km »… Durée en minutes, une décimale au plus (« 2,5 min »).
7. **Séances comptées** : occurrences prévues des routines du programme, hors occurrences supprimées (comme « prévues » de D-672), quel que soit leur état de réalisation (aucun statut affiché). La composition lue est celle de la séance aujourd'hui.
8. **Paliers** : non encore implémentés (lot 5). Le volume d'une séance passe par un résolveur unique (séance, routine, jour) : aujourd'hui la composition de la séance ; au lot 5, le palier en vigueur ce jour-là. Un palier qui change en cours de semaine est donc additionné séance par séance (test avec un résolveur de démonstration).
9. **Semaines** : une par période du programme (débuts de période du plan) ; une phase qui commence ouvre une nouvelle semaine ; les jours de repos rattachés à une période (intégrés, ou insérés après elle) restent dans sa semaine. Numérotation continue sur tout le programme (« Semaine 5 », « S5 »). Dates : premier et dernier jour de la période. Si la période ne fait pas 7 jours, libellé « Période N » / « P5 » (interprétation, à confirmer).
10. **Mise en évidence** : volume en bleu gras si la semaine précédente (période précédente, même à travers une transition de phase) contient le même exercice dans la même unité avec un autre volume. Un exercice nouveau n'est pas mis en évidence (Figma : « Squats 90 rép. » en semaine 5).
11. **Repos** : liste, dernière ligne « Repos · mar. 13 et mer. 14 » (au-delà de deux jours consécutifs : « du lun. 12 au dim. 18 ») ; tableau, « 2 j » ou « – ».
12. **Phases** : intertitre = nom de la phase en majuscules (phase sans nom : nom du programme, D-691) ; durée = nombre de semaines de la phase dans la vue.
13. **Positionnement** : [Remplacé le 13/12/2026 par la recette n° 1 (R1-3) : **Positionnement** : à l'ouverture et au changement de vue, la page défile jusqu'à la semaine qui contient le jour de référence (aujourd'hui si le programme est en cours, sinon le premier jour visible de la vue précédente, D-672) ; rien ne bouge si c'est la première semaine. La zone de contexte reste fixe en haut.] À l'ouverture de l'écran seulement ; un changement de vue au contrôle ne modifie pas la position verticale de la page.
14. **Tableau** : au-delà de la largeur, défilement horizontal natif (`ScrollView`) des colonnes de semaines, colonne des exercices fixe.

## Recette n° 1 du 13/12/2026 (demande de Hermann, recopiée)

> Remplacer les dates sous la ligne suivi par :
>  - vue liste : "exercices par semaines"Semaines planifiées"
>  - vue tableau : "Progression hebdo"
> Appuyer sur la photo ouvre la fiche de mouvement en modale iOS
> - quand on appuie sur le bouton de la vue liste ou de la vue tableau du contrôle segmenté, l'écran doit systématiquement s'ouvrir sans modification de la position verticale des éléments telles qu'elle est au moment où on appuie sur les boutons d'option

- **R1-1 Titre** : la « ligne suivi » est la ligne « Suivi de la douleur » ; les dates en dessous sont le titre du plan, à gauche du contrôle de vue. Liste : « Semaines planifiées » ; tableau : « Progression hebdo ». Le libellé de la liste a été écrit en deux versions, « exercices par semaines » puis « Semaines planifiées » ; le dernier est retenu (à confirmer). Anglais : « Planned weeks », « Weekly progression ».
- **R1-2 Photo** : toucher la photo d'un exercice, dans la liste ou dans le tableau, ouvre la fiche du Mouvement existante (route `/movement-sheet`, feuille iOS `formSheet`, consultation seule, la même que depuis la sélection des mouvements ou les Formats). Choix technique : une occurrence sans Mouvement (`sourceMovementId` absent) n'a pas de fiche ; sa photo n'est pas un bouton. Mouvement porté par `ExerciseVolume.movementId` et `WeekRow.movementId`.
- **R1-3 Position** : le défilement vers la semaine en cours ne se fait qu'à l'ouverture de l'écran. Dès que la vue est changée au contrôle (vers n'importe quelle vue), la page ne défile plus. Le contenu au-dessus du plan ne bouge donc pas. Seule exception : quand la nouvelle vue est plus courte et que la page ne peut plus défiler aussi bas, iOS remonte le bas de la page.

## Recette n° 2 du 13/12/2026 (demande de Hermann, recopiée)

> En fin de vue liste et de vue tableau, retire le cadre d'information sur les phases et la liste des routines
>
> Écrire le nom des phases en petite capital (Grande capitale pour la première lettre) sur les quatre vues

- **R2-1 Fin de vue** : en liste et en tableau, la carte de la phase sélectionnée et la liste des routines du programme ne sont plus affichées sous la vue. Elles réapparaissent en frise au jour et en calendrier (comportement inchangé). La carte d'une routine sélectionnée (barre touchée dans la frise au jour) n'est pas concernée et reste affichée.
- **R2-2 Petites capitales** : nom des phases dans les quatre vues (cadres de la frise au jour, bandeaux du calendrier, intertitres de la liste et du tableau). Inter, la police de l'application, n'a pas de petites capitales (aucune fonction OpenType `smcp` ni `c2sc`, vérifié sur Inter 400 et 700) : `fontVariant: ["small-caps"]` resterait sans effet. Choix technique : grande capitale initiale à la taille du texte, reste en capitales à 80 % (`PhaseName`). La grande capitale ne s'applique qu'à la première lettre du nom. VoiceOver lit le nom tel qu'il a été saisi (libellé d'accessibilité). L'intertitre de la liste et du tableau passe des majuscules aux petites capitales.

## Recette n° 3 du 13/12/2026 (demande de Hermann, recopiée)

> Les quatre écrans : le défilement vertical doit s'arrêter après le suivi de la douleur, au delà la ligne des boutons d'option de vue se fige
> - écrans plan et calendrier : le plan et la calendrier se figent aussi
> - écran liste : la ligne phase se fige aussi
> - écran tableau : rien d'autre ne se fige

- **R3-1 Ligne de vue** : quand la ligne « Suivi de la douleur » est passée sous la zone de contexte, la ligne du titre et du contrôle « Vue du plan » se fige juste sous la zone de contexte, dans les quatre vues.
- **R3-2 Frise au jour et calendrier** : tout le plan reste figé avec elle : ligne de vue, messages des phases, frise ou calendrier, carte du jour. La suite (carte de routine, carte de phase, liste des routines) continue de défiler et passe dessous.
- **R3-3 Liste** : l'intertitre de la phase en cours de lecture se fige sous la ligne de vue ; l'intertitre suivant le pousse vers le haut puis prend sa place. Les cartes des semaines passent dessous.
- **R3-4 Tableau** : seule la ligne de vue se fige ; les cartes des phases (intertitre compris) défilent dessous.
- **Choix techniques** :
  - Translation animée suivant le défilement de la page, pilotée nativement (`Animated.ScrollView` et `Animated.event` avec `useNativeDriver`), comme les en-têtes figés de React Native.
  - `stickyHeaderIndices` ne convient pas, pour deux raisons : il fige au haut de la ScrollView, donc derrière la zone de contexte superposée, sans décalage possible ; et il ne fige qu'un en-tête à la fois, alors que la liste empile ligne de vue et intertitre.
  - Les éléments figés prennent le fond de la page (`catalogueProgramsBackground`), opaque.
  - Le positionnement à l'ouverture place la semaine visée sous les éléments figés, sans marge.
- **Interprétation à confirmer** : « le défilement vertical doit s'arrêter » est compris comme « ce qui est au-dessus du plan ne défile plus au-delà », pas comme un arrêt complet de la page. En liste et en tableau, le contenu de la vue continue de défiler sous la ligne figée. En frise au jour et en calendrier, seul ce qui suit le plan défile encore.

## Recette n° 4 du 13/12/2026 (demande de Hermann, recopiée, avec trois captures)

> Écran Plan : il faut conserver une marge sous le tableau avant de figer le défilement
> Écrans Liste et Tableau : il faut aussi conserver une marge sous le contrôle segmenté avant de figer le défilement, et entre le contrôle segmenté et la zone de contrôle le fond doit resté coloré et on ne doit pas voir ce qui défile entre les deux (voir photo)
> Liste Plan : corriger le bug d'affichage (deux photos pour illustrer) en début de première période

- **R4-1 Marge figée** : 12 sous la ligne de vue figée (liste, tableau) et sous le plan figé (frise au jour, calendrier), sur le fond de la page ; le contenu qui défile disparaît à cette distance. En liste, l'intertitre se fige sous cette marge ; le positionnement à l'ouverture en tient compte.
- **R4-2 Fond entre la zone de contexte et l'élément figé** : une fois figé, le fond de la page couvre toute la hauteur au-dessus de l'élément, jusqu'en haut de l'écran, sous la zone de contexte ; le fondu de la zone de contexte se fond dans ce fond, sans rien de ce qui défile (capture : « 1 semaine » visible entre les deux). Pleine largeur de l'écran.
- **R4-3 Début de la frise au jour** (« Liste Plan » compris comme la frise au jour, les deux captures étant de cette vue). Deux causes, reproduites avec un calendrier construit comme celui de « Tester » :
  - *Numéros collés « 12 13 14 »* : les modifications faites après le début créent des versions datées du lendemain (P8) ; un changement de repos intégrés ajoutait un repère de période à chaque date d'effet, alors que ces repos ne déplacent pas le découpage. Corrigé : en repos intégrés, un changement de repos n'ajoute plus de repère (le repos reste comparé en repos insérés). Classe A : règle de la recette du 12/12/2026 « pas de repère de période à chaque version » (commit `56a2672f6`).
  - *Jour isolé au début* (« Tester » : jour 12 vide ; « Rééducation du genou » : petit cadre de la phase le 11, avant un début reporté au 21) : la modification a été faite le jour du début. Le programme est alors considéré comme commencé (`isProgramStarted` : début ≤ aujourd'hui), donc la nouvelle version ne prend effet que le lendemain (P8 : jours passés et aujourd'hui protégés). Le jour du début garde la phase de la version d'origine ; les nouvelles phases commencent le lendemain et sont décalées d'un jour sur les périodes (Mobilité du 13 au 19 pour une période du 12 au 18). **Non corrigé** : règle de calcul du programme, décision de Hermann nécessaire (voir À CLARIFIER).

## Recette n° 5 du 13/12/2026 (demande de Hermann, recopiée)

> Liste Plan : retirer les deux boutons de défilements, cela se fait maintenant par glisser droit gauche de l'écran.

- **R5-1** : la frise au jour (« Plan », comme en recette n° 4) n'a plus de flèches ‹ › ; on la fait défiler par glissement horizontal (défilement continu, arrêt sur un début de semaine). Le calendrier garde ses flèches, car la demande ne le cite pas (à confirmer). Liste et tableau n'en avaient déjà pas.

## Recette n° 6 du 13/12/2026 — réponse de Hermann à Q-R4 (recopiée)

> Non à la règle limitée au premier jour : corrige la cause. Le jour protégé (P8) porte sur les séances, pas sur la structure.
> - Structure (phases, périodes, repos) : appliquée immédiatement, toujours alignée sur les périodes (D-632), quel que soit le jour de la modification.
> - Séances du jour : inchangées, qu'elles soient faites ou non (P8). Les séances suivent la nouvelle structure à partir du lendemain.
> - Pas de reprise des programmes existants : la prochaine modification les réalignera.
> Vérifie aussi le cas d'une modification de phases un jour au milieu d'une période : même défaut, même correction. Mets la spec du lot à jour et ajoute les tests correspondants.

- **Cause** : la consommation des phases passait d'une version à la suivante, et le jour de la modification gardait l'ancienne structure (effet le lendemain, P8 appliqué aussi à la structure). Une phase remplacée ou modifiée commençait donc à la date d'effet, et non au début de la période : jour isolé au début (« Tester », « Rééducation du genou ») ou limite au milieu d'une période.
- **R6-1 Deux calendriers** :
  - *Structure* (`computeProgramStructure`) : pour chaque ancrage, le dernier réglage est appliqué depuis la première date d'effet de cet ancrage, donc tout de suite, passé et jour même compris, et alignée sur les périodes depuis le début. Elle sert au plan (les quatre vues), aux phases (durée, passée/en cours/à venir) et à leurs mutations.
  - *Séances* (`computeProgramCalendar`, inchangé dans son principe) : les versions enregistrées prennent effet le lendemain (P8). Les repos du jour, et donc ses séances, ne changent pas, qu'elles soient faites ou non.
  - Nouveau début (Q3-1) : les jours qui précèdent la modification ne changent pas. La structure change dès le jour de la modification, et les séances le lendemain. Un début reporté le jour même (« Rééducation du genou ») ne laisse donc plus de jour isolé dans le plan, mais ce jour garde ses séances.
- **R6-2 Alignement à chaque version** : quand une version garde l'ancrage, la consommation des phases repart de celle qu'aurait la nouvelle structure depuis l'ancrage. À partir du lendemain, les séances suivent ainsi exactement la structure. Les jours actifs restent ceux de la marche réelle (fin du programme, R2 inchangé).
- **R6-3 Programmes existants** : rien n'est migré.
  - Comme la structure est calculée et non enregistrée, l'affichage des programmes existants est réaligné dès leur ouverture, sans attendre une modification : « Tester » n'a plus de jour 12 isolé.
  - C'est plus large que « la prochaine modification les réalignera » : à confirmer.
- **R6-4 Milieu de période** : le défaut est le même et la correction aussi. Exemple : périodes de 7 jours, phases A 2 et B 2, passées à A 1 et B 3 le 10e jour.
  - Structure : B à partir du 8e jour (début de la période).
  - Séances : A jusqu'au 10e jour, B dès le 11e.
- [Traitée le 13/12/2026, recette n° 9, R9-1.] **Limite (repos insérés)** : si les repos insérés sont modifiés après le début, la fin de la structure, comptée depuis le début avec les nouveaux repos, peut différer de la fin des séances, comptée sur les jours actifs réels. Les autres cas ne sont pas concernés. Ce cas n'est pas traité ici.
- **Tests** :
  - `programCalendar.test.ts` :
    - « Tester » (structure alignée dès le premier jour, séances du jour inchangées, repos des séances) ;
    - milieu de période ;
    - repos insérés (séances = structure à partir de la date d'effet) ;
    - nouveau début (repos recalés dès le jour de la modification dans la structure) ;
    - début reporté le jour même.
  - `programPlanModel.test.ts` : plan lu sur la structure, sans jour isolé ni repère collé.

## Recette n° 7 du 13/12/2026 (demande de Hermann, recopiée)

> Textes "Semaines planifiées" et Progression hebdo" pas en gras
> Le bouton Enregistrer n'apparaît en fondu lent que si il est activé
> Contrôle segmenté : les boutons doivent glisser lentement d'une option à l'autre
> Texte Suivi de la douleur : de la même taille que le texte de synthèse de la structure du plan et que le texte de la ligne du dessous
> Vue Plan :
> - les barres verticales peuvent s'arrêter à hauteur du mois, pas à la ligne supplémentaire au dessus
> - symbole de la vue plan : mettre le symbole avec les traits pleins, pas en pointillés
> - augmenter de 1px en haut et en bas la hauteur des cadres de routine dans le plan
>  - Sélection de la phase : les informations en dessous doivent apparaître en fondu lent, idem pour leur disparition
> - Phase sélectionnée : quand on appuie sur la valeur du champ Nom, le champ doit monter en même temps, de manière parfaitement synchronisée, et rester au dessus du clavier

- **R7-1** : « Semaines planifiées » et « Progression hebdo » en Inter Regular. Les titres de la frise au jour et du calendrier restent en semi-gras.
- **R7-2** : le bouton « Enregistrer » est invisible tant qu'il est désactivé et hors de VoiceOver. Il apparaît en fondu lent (`MOTION_FADE_MS`) quand il s'active et disparaît de même. À l'ouverture de l'écran, il n'y a pas de fondu. Sa place reste réservée : le bouton flottant et la fin du défilement ne bougent pas. *Interprétation* : « n'apparaît que s'il est activé » = absent tant qu'il est désactivé.
- **R7-3** : la pastille blanche du contrôle de vue glisse d'une option à l'autre (`MOTION_MOVE_MS`, règle générale des mouvements). « Réduire les animations » est respecté.
- **R7-4** : « Suivi de la douleur » passe à 15, comme la phrase de réglage et le titre de la ligne du plan. [Précisé le 13/12/2026, Hermann : « Visuellement, je ne crois pas que le texte "Suivi de la douleur" soit identique en taille ou police au texte de dessus, tu peux vérifier » — la taille était déjà la même (15), mais la police était Inter Medium contre Inter Regular pour la phrase. Le libellé passe en Inter Regular 15 (`type.body`).]
- **R7-5** : les limites de mois de la frise au jour partent du haut du nom du mois (3) au lieu du haut du tableau (0). *Interprétation* : « la ligne supplémentaire au dessus » = la part de la ligne au-dessus du nom du mois. À confirmer.
- **R7-6** : symbole de la frise au jour en trois traits pleins arrondis, à la place des rangées de points.
- **R7-7** : cadres de routine de 24 au lieu de 22, même centre (1 de plus en haut et en bas). La hauteur du tableau est inchangée et le nom est recentré.
- **R7-8** : la carte de la phase sélectionnée apparaît et disparaît en fondu lent (`FadeView`). Le passage d'une phase à une autre ne refait pas de fondu.
- **R7-9** : champ Nom de la phase. La vue défilante de l'écran utilise la primitive iOS `automaticallyAdjustKeyboardInsets` (REWORK06 : primitive native) : iOS ajuste la réserve au clavier et amène le champ actif au-dessus du clavier, dans l'animation même du clavier.

## Recette n° 9 du 13/12/2026 (réponses et demande de Hermann, recopiées)

> - Pourquoi j'veux tu retirer les flèches du calendrier. Garde les.
> - je ne sais pas de quoi tu parles
> - traite le
>
> Et aussi :
> Vue tableau : mettre le nom de la phases et en dessous le nombre de semaine directement dans chaque tableau sur la première ligne d'en tête du tableau

- **Flèches du calendrier** : conservées, sans changement (R5-1 confirmé).
- **R6-3 (« je ne sais pas de quoi tu parles »)** : comportement inchangé, à réexpliquer. Rien n'est enregistré pour la structure : l'écran la recalcule à chaque ouverture depuis les réglages. Les programmes déjà enregistrés, comme « Tester », s'affichent donc déjà réalignés, sans qu'il faille les modifier. Aucune donnée n'a été reprise.
- **R9-1 Fin avec des repos insérés modifiés après le début (« traite le »)** : la structure pose les nouveaux repos depuis le début, mais sa fin est celle des séances (jours actifs réellement passés, R2). Sa durée est recalculée (`prescribedDaysForEnd`) pour finir à la même date. Exemple R2 (repos ajoutés le 5e jour) : fin le 12e jour pour les séances comme pour la structure, au lieu du 16e jour sans le recalcul. *Limite* : si la fin des séances tombe un jour de repos de la structure, la structure finit le dernier jour actif qui précède.
- **R9-2 Tableau** : le nom de la phase (petites capitales, semi-gras 13 [15 depuis la demande de Hermann du 13/12/2026 : « Augmente un peu la taille des noms de phase » — rendu, appliqué au nom dans l'en-tête du tableau, ajouté juste avant ; liste, frise et calendrier inchangés]), puis sa durée (« 4 semaines », 10, gris), occupent la première cellule d'en-tête de chaque tableau, sur les lignes du numéro et de la date des semaines. Il n'y a plus d'intertitre au-dessus du tableau. La liste garde son intertitre, qui reste figé.
- **Tests** : `programCalendar.test.ts` (fin R2 de la structure) ; `ProgramPlanDescriptive.test.tsx` (en-tête du tableau).

## Recette n° 11 du 13/12/2026 (demande de Hermann, recopiée)

> Affiche 4 phases maximum, avec un petit triangle à droite de la dernière colonne sur la ligne d'en tête et centré verticalement, on se déplace entre les semaine par glisser droite gauche fluide avec retour haptique à chaque colonne déplacée

- **Interprétation** : « 4 phases » compris comme 4 semaines (colonnes) visibles par tableau, puisque la suite parle de colonnes et de semaines. Le nombre de tableaux affichés ne change pas. À confirmer.
- **R11-1** : au plus 4 colonnes visibles par tableau, de 38 (34 si la colonne des exercices descendait sous 86). Au-delà de 4 semaines, les colonnes défilent horizontalement et la colonne des exercices reste fixe.
- **R11-2** : un petit triangle gris (5 × 8), à droite de la dernière colonne visible, centré sur la ligne d'en-tête, signale les semaines suivantes. Il disparaît en fondu à la dernière colonne et réapparaît de même.
- **R11-3** : glisser horizontal natif et fluide, avec arrêt sur une colonne (plusieurs si le geste est rapide ou ample, comme la frise au jour). Retour haptique à chaque colonne franchie pendant le geste (`WeekScrollTracker`, même retour que la frise au jour).
- **R11-4** : à l'ouverture, la semaine en cours est dans la dernière colonne visible (ou plus à gauche aux bornes).
- **Tests** : `ProgramPlanDescriptive.test.tsx` (4 colonnes, aimantation, triangle, retour haptique, pas de défilement à 4 semaines ou moins).

## Calendrier conforme à PROG 21 (demande de Hermann du 13/12/2026, recopiée)

> « Modifie la vue Calendrier de l'écran du programme, déjà développée, pour la rendre conforme à la maquette.
> Sources — Figma : fichier G6RY5Ebhgwb4AHIOYDwwvg, page Prototype MVP, PROG 21 « Programme en cours — Calendrier » (14259:25942). Documentation : branche docs/programmes-paliers-reconciliation-20261210 (commit 52cf0d95), D-633 partie « Calendrier » (précisions des 12 et 13/12/2026), D-672 (comptage). Ne fusionne pas cette branche. Lis le nœud avant de coder et reproduis-le fidèlement. Ne modifie que ce qui est listé ci-dessous ; le reste de l'écran est inchangé.
> 1. Semaines : chaque semaine est une bande blanche, séparée de la suivante par un espace de 8 points ; plus de filet horizontal. Les séparations verticales entre les jours restent à l'intérieur de la semaine et ne traversent pas l'espace.
> 2. Numéro du jour plus petit (9 points).
> 3. Une seule ligne par jour sous le numéro : les pastilles des séances sont dans la bande de phase, plus haute (20 points). La ligne de pastilles sous la bande disparaît.
> 4. Pastilles alignées à droite de leur case, cerclées de blanc ; la pastille « à venir » garde son contour gris. Une pastille reste toujours dans son jour.
> 5. Nom de la phase : petites capitales, 8 points, demi-gras, dans la bande, une seule fois par mois affiché, au début de la phase (ou à sa première apparition dans le mois si elle a commencé avant). Il ne recouvre jamais une pastille. S'il tombe sur des jours de repos, il s'écrit par-dessus les hachures avec un petit fond de la couleur de la bande.
> 6. Bandes de phase gris clair ; bande de la phase sélectionnée sur le fond bleu clair des valeurs actives (#E8EAFF).
>
> [Remplacé le 15/12/2026, Hermann : fond de la phase conservé, texte en bleu KODJO, liseré bleu de 2 — voir `programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.]
> 7. Repos : hachures diagonales sur la bande seulement (plus sur toute la case), ton sur ton : gris foncé sur une bande grise, violet foncé sur la bande de la phase sélectionnée. Numéro du jour inchangé.
> 8. Aujourd'hui : haut de la case (zone du numéro) en bleu clair, chiffre bleu. Jour sélectionné : haut de la case en bleu plein, chiffre blanc. La carte du jour sous le calendrier correspond au jour sélectionné.
> 9. Jours hors du programme (avant le début, après la fin) : atténués comme les jours des mois voisins, sans bande de phase.
> Point à me signaler sans trancher — Jour avec plus de séances que de place dans la case (environ 3 pastilles) : propose un rendu (par exemple « +2 ») avant de le coder. »

Mesures relevées dans PROG 21 (14259:25970, largeur utile 354, case 50,57) :

| Élément | Mesure appliquée |
|---|---|
| Semaine | bande blanche 40, arrondi 6, espace 8 entre deux semaines, sans filet |
| Séparation des jours | 0,5, `#ECE9F9`, hauteur de la semaine, centrée sur la limite des cases |
| Numéro du jour | Inter Regular 9, interligne 11, à 3 du haut ; `#141414` ; mois voisins et hors programme `#ADB0BA` |
| Haut de case | à 1 des bords, hauteur 13, arrondi 4 ; aujourd'hui `#DBDEFF` + chiffre `#0508E5` demi-gras ; sélectionné `#0508E5` + chiffre blanc demi-gras |
| Bande de phase | à 16 du haut, hauteur 20 ; `#F2F4F7` (sélectionnée `#E8EAFF` [Remplacé le 15/12/2026, Hermann : fond de la phase conservé, texte en bleu KODJO, liseré bleu de 2 — voir `programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.]) ; liseré 0,4 `#B2B8C4` ; côté fermé : retrait 1 et arrondi 4 ; côté ouvert : sans bord ni arrondi |
| Pastilles | 9, anneau blanc 1,5 (pas de 12), la dernière à 5 du bord droit de la case, centrées dans la bande ; « à venir » sans anneau |
| Hachures | traits 0,8 à 45°, pas de 5, sur la bande seulement ; `#6B707D` sur bande grise, `#6157B8` sur la phase sélectionnée |
| Nom de phase | petites capitales (composant `PhaseName`, grande capitale 8) Inter Semi Bold, `#595E66`, espacement 0,32 ; à 6 du bord de la case et 5 dans la bande ; sur des hachures : fond de la couleur de la bande, arrondi 3, hauteur 14, à 3 du bord, texte à 4 dans le fond |

Choix techniques (classe D) :

- **Placement du nom** (`monthPhaseNameDays`) : début de la phase s'il est dans la grille (jours des mois voisins compris, comme la maquette : « RENFORCEMENT » le 29/9 dans la grille d'octobre) ; sinon premier jour de la phase dans le mois ; une phase qui ne fait que finir sur des jours du mois voisin n'a pas de nom (Mobilité le 28/9 dans la maquette).
- **Le nom ne recouvre jamais une pastille** (`monthNamePlacement`) : largeur maximale jusqu'à 2 avant la première pastille de la phase dans la semaine, sinon jusqu'à la fin de la bande dans la semaine ; texte tronqué par « … » au-delà. En dessous de 8 de place (pastilles serrées le premier jour), le nom n'est pas écrit plutôt que de toucher une pastille. Le fond n'est posé que si un jour de repos est dans la place du nom.
- **Une pastille reste toujours dans son jour** (`monthDotsFit`) : nombre de pastilles qui tiennent, anneau compris (3 sur un écran de 402 comme de 375). Le surplus n'est pas encore signalé : voir Q-CAL1.
- Le nom est dessiné sur une couche de la semaine (il peut couvrir plusieurs jours), au-dessus des bandes et hachures, sans capter le toucher ; les cases restent les boutons des jours.
- Un jour de repos sans phase (repos inséré à une transition) garde ses hachures, grises, à la place de la bande.

Écarts de la maquette volontairement non appliqués (hors de la liste, « le reste de l'écran est inchangé ») :

- pastilles des jours des mois voisins à 45 % d'opacité ;
- couleur de la pastille partielle (`#BD620B` dans la maquette, `#F58C1A` dans l'application, couleurs de l'Agenda) ;
- lettres des jours de la semaine (11 dans la maquette, 12 dans l'application) et espacement de leur ligne.

Couleur des numéros atténués : `#ADB0BA` de la maquette, pour les mois voisins comme pour les jours hors programme (point 9 : « atténués comme les jours des mois voisins ») [`#8C919E` — remplacé].

Tests : `src/features/programs/__tests__/calendar.prog21.test.tsx` (14 tests) ; test du calendrier de `ProgramScreens.test.tsx` adapté (nom sur la couche de la semaine).

## Recette n° 12 du 13/12/2026 — calendrier (demande de Hermann, recopiée)

> « À noter que le nom de la séance peut être sur deux lignes si besoin
> Augmenter très légèrement l'espace entre les cadres des jours pour mieux marquer leur séparation
> Cette séparation doit exister aussi dans le cadre des phases, mais pas sur leur liseré qui doit rester continu
> Les cercles doivent être centrés horizontalement dans leur cadre
> Augmenter la taille du nom des phases, le mettre en gras, l'écrire par dessus le cercle et continuer le nom sur la ligne du dessous au début (lundi)
> Espacer un peu plus deux phases entre elles, on ne distingue pas la séparation »

Appliqué :

- Carte du jour : nom de la séance sur deux lignes au plus (`numberOfLines={2}`), puis « … ».
- Séparation des jours : 1,5 [0,5 — remplacé], `#ECE9F9`. Elle est dessinée par-dessus la bande de phase, entre ses deux liserés de 0,4, qui restent continus. Toujours limitée à la semaine.
- Pastilles centrées horizontalement dans leur case [alignées à droite, à 5 du bord — remplacé]. Au plus autant qu'il en tient avec 2 de marge de chaque côté (3 sur 402 comme sur 375). Q-CAL1 inchangé.
- Nom de phase : petites capitales grasses, grande capitale 10 (Inter Bold) [8 demi-gras — remplacé]. Il est écrit par-dessus les pastilles [« ne recouvre jamais une pastille » — remplacé] et va jusqu'à la fin de la bande dans la semaine.
  - S'il ne tient pas et que la phase continue la semaine suivante, la suite reprend le lundi, à 6 du bord, en petites capitales seulement.
  - Coupure au dernier espace qui tient, sinon dans le mot avec un trait d'union (« RENFO- » / « RCEMENT »). Moins de deux lettres : le nom entier part au lundi.
  - Si la phase finit dans la semaine, il n'y a pas de suite : le nom est tronqué par « … ».
  - VoiceOver lit le nom une fois, en entier.
  - Le petit fond sur les hachures est conservé.
- Deux phases voisines : retrait de 2,5 de chaque côté, soit 5 d'écart [1 de chaque côté — remplacé].

Choix techniques (D) :
- La place du nom repose sur une estimation majorée de sa largeur, Inter n'étant pas mesurable sans rendu : un nom estimé trop large passe plus tôt à la ligne, il n'est jamais coupé hors de sa bande.
- La taille 10 et la séparation de 1,5 traduisent « augmenter » et « très légèrement » ; elles sont à confirmer à l'essai.

Tests : `calendar.prog21.test.tsx` (17 tests). Tests ajoutés ou adaptés : nom par-dessus les pastilles ; suite au lundi pour une phase qui commence un dimanche ; coupure ; pastilles centrées ; séparations dans la bande ; écart de 5 entre deux phases ; carte du jour sur deux lignes.

## Recette n° 13 du 13/12/2026 — calendrier (demande de Hermann, recopiée)

> « Vue calendrier :
> - le cadre sous le calendrier ne doit pas être figé mais dérouler sous le calendrier lorsque celui ci est figé
> - retirer la liste des routines sous la liste des séances »

Appliqué :

- **Carte du jour** : elle sort du plan figé [elle était dans le plan figé — remplacé]. Elle défile avec la page et passe sous le calendrier figé, qui est au premier plan (`zIndex` 1 une fois figé). La marge figée de 12 sous le calendrier la masque à son passage.
- **Vue calendrier** : plus de liste des routines (`program-plannings`) sous la carte du jour. Elle reste sous la frise au jour, comme la carte de la phase sélectionnée ; liste et tableau sont inchangés (sans routines, recette précédente).

Tests :
- `calendar.prog21.test.tsx` : la carte du jour est hors du plan figé (18 tests).
- `ProgramScreens.test.tsx` : pas de liste des routines en vue calendrier ; plan figé au premier plan.
- Les sept tests des lots 2 et 3 qui manipulent la liste des routines d'un programme commencé (ouvert en calendrier) passent d'abord à la frise au jour (`showRoutineList`). Leurs requêtes sont limitées à la liste des routines, car la frise affiche aussi les noms des routines. Leur couverture est inchangée.

## Recette n° 14 du 13/12/2026 (demande de Hermann, recopiée, avec trois captures)

> À corriger :
> Vue Plan :
>  - appui sur la phase : réduire un peu la hauteur des lignes du cadre sous le plan
>   - appui sur la routine :
>      - réduire la taille du nom de la routine (utilisé la taille du nom fr la routine de la liste à supprimer).
>      - le nom de la routine, puis un trait de séparation, puis la ligne "Planning : " et le texte de synthèse, puis un trait de séparation, et la ligne suivante "Paliers : " et le texte du palier qui suit.
>       - texte de synthèse : pas de liste de jours, uniquement la durée d'une séance, le nombre de séances par semaine, et le total sur la période de la phase.
>     - retirer "modifier" appuyer sur la ligne de la séance ouvre la modale de planification
>      - glisser gauche sur la ligne : option retirer (pour le mouvement, reprendre ce qui existe déjà sur l'écran)
> - à la fin, retirer l'ancienne liste de routines qui s'affiche sous le cadre
>
> Vue liste :
>  - pas de liste de routines après la liste
>  - les durées / répétitions / distances à droite ne sont pas modifiables, donc en noir
>
> Vue Tableau / Calendrier :
>   - pas de liste de routines sous les tableaux / le calendrier
>
> Passage de vue tableau à vue calendrier par exemple, problème d'affichage du calendrier (voir 3 photos). Cela arrive dès qu'on arrive sur la vue calendrier à partir d'une vue qui a défilé avec une zone figée

Question posée sur le total de la synthèse, réponse de Hermann : « Phase en cours (Recommandé) » — total des séances de la routine sur la phase d'aujourd'hui ; avant le début du programme, la première phase où la routine a des séances (après la fin : la dernière ; repos inséré entre deux phases : la phase qui suit).

Mise en œuvre :
- Carte de la phase : lignes à 38 de haut (44 auparavant).
- Carte de la routine (`ProgramRoutineCard`) : nom en `type.listCardTitle` (15 demi-gras, la ligne compacte du Journal), trait, « Planning : » + synthèse « 40 min · 3 séances par semaine · 18 sur la phase Nom », trait, « Paliers : » + « Aucun ». Sans « Modifier » ; toucher la carte ouvre la planification ; glisser à gauche : « Retirer » (même rangée glissante, même confirmation, même action d'accessibilité que l'ancienne liste). Rythme : semaine toutes les k semaines → « N séances toutes les k semaines » ; jour tous les k jours → « N séances tous les k jours » ; sans répétition : omis. Total : `routinePhaseTotal` (programPlanModel).
- Carte de la routine affichée sous la frise au jour seulement ; liste `program-plannings` retirée de toutes les vues.
- Liste par semaine : volumes en noir ; demi-gras gardé pour la valeur qui change. Le tableau n'est pas modifié (non demandé).
- Calendrier après changement de vue : la page raccourcie n'émet pas d'événement de défilement, la position mémorisée du figé restait celle de l'ancienne vue. La position est ramenée dans la page (et la valeur animée avec elle) quand la taille du contenu ou de la page change ; sinon inchangée (règle du 13/12 : pas de déplacement vertical au changement de vue).

## Recette n° 15 du 13/12/2026 (demande de Hermann, recopiée)

> Mettre une pastille "Semaine prochaine" dans la vue liste

Mise en œuvre : pastille au format de « Cette semaine » (fond bleu clair, texte bleu 11) sur la première semaine qui commence dans les 7 jours suivant aujourd'hui ; avant le début du programme, la première semaine si elle commence dans les 7 jours ; une seule pastille. Champ `next` de `DescriptiveWeek` (planDescription.ts). Le tableau n'est pas modifié (demande limitée à la liste).

Q-CAL1 : proposition de Hermann du 13/12/2026 recopiée — « deux pastilles puis un ovale et ... ? » ; recommandation faite (ovale gris contenant « … »), en attente de sa confirmation (« … » ou « +N »). Rien n'est mis en œuvre.

## À CLARIFIER


- [Résolue le 13/12/2026 par Hermann (recette n° 6) : structure appliquée immédiatement, P8 limité aux séances ; recommandation ci-dessous non retenue.] **Q-R4 (bloque seulement la correction du jour isolé au début de la frise)** : une modification enregistrée le jour du début d'un programme doit-elle s'appliquer dès ce jour (remplacer la version d'origine) plutôt que le lendemain ? Recommandation : oui si aucune séance du programme n'a été réalisée ni commencée ce jour-là ; sinon, garder P8 (effet le lendemain). Les programmes déjà enregistrés (« Tester », « Rééducation du genou ») garderaient leur jour isolé : la correction ne vaut que pour les modifications futures.
[Aucun point bloquant — remplacé le 13/12/2026 par Q-R4.] Points à confirmer après l'essai : symboles (2), libellé des périodes qui ne durent pas 7 jours (9), défilement de la page à l'ouverture (13).
- **Q-CAL1 (ouvert, 13/12/2026)** — Jour qui a plus de séances que de place (3 pastilles par case). Proposition : afficher les 2 premières pastilles, puis, à la place de la troisième, « +N » (N = séances non affichées), Inter Semi Bold 8, `#595E66`, aligné à droite dans la bande comme les pastilles ; la carte du jour liste toutes les séances. En attendant : 3 pastilles au plus, sans indication du surplus (le reste n'est visible que dans la carte du jour).

## Synchronisation code et documentation

Contrôle fait le 13/12/2026 sur le diff réel de la livraison.

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Contrôle « Vue du plan » à quatre vues, frise à la semaine retirée, vue à l'ouverture (liste au-delà de 6 semaines) | B | D-692 (décision de Hermann du 13/12/2026), annotation de D-672 | Déjà écrits sur `docs/programmes-paliers-reconciliation-20261210` (`8cd56337` : registre, contrat CE-PROG-02-C, rapport de navigation). Règles recopiées ci-dessus. Aucun correctif supplémentaire : rien à préparer. |
| Liste par semaine et tableau par phase (contenu, volumes, repos, mise en évidence, défilement, position à l'ouverture) | B | D-692, Figma PROG 20d et 20f | Idem. Les choix 5 à 14 sont des interprétations techniques de ces règles, consignées ici (non promues en règles) ; les points à confirmer sont listés dans « À CLARIFIER ». |
| Migration 056 (`plan_view_trial`), ancienne vue « semaine » relue comme « aucune vue », `exerciseVolumes` dans la projection | D | — | Aucun. |
| Tests : sélection d'une phase vérifiée sur le fond bleu clair de la frise au jour (le liseré de 1,5 était celui de la frise à la semaine) | A | Recette du 12/12/2026 (fond #E8EAFF) | Aucun. |

Correction préparée mais non appliquée : aucune (livraison initiale).

Recette n° 1 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Titre « Semaines planifiées » ou « Progression hebdo » à la place de la période | B | Demande de Hermann ci-dessus | Registre D-692 et contrat CE-PROG-02-C : formulations annotées (remplacées, texte d'origine conservé). |
| Photo d'un exercice : fiche du Mouvement en modale iOS | B | Idem | Registre D-692 (puce ajoutée), contrat CE-PROG-02-C. |
| Position verticale inchangée au changement de vue | B | Idem | Registre D-692 (précision annotée), contrat CE-PROG-02-C. |
| `movementId` dans les volumes | D | — | Aucun. |

Source normative absente de la branche (D-692 n'existe que sur `docs/programmes-paliers-reconciliation-20261210`, non fusionnée) : patch `doc-d692-precisions-20261213.patch` dans ce dossier, vérifié par `git apply --cached --check` sur un index temporaire construit depuis `origin/docs/programmes-paliers-reconciliation-20261210` (`8cd563379`). **Préparé, non appliqué.**

Recette n° 2 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Ni carte de phase ni liste des routines sous la liste et le tableau | B | Demande de Hermann ci-dessus | Registre D-692 (puce « Fin de vue » ajoutée), contrat CE-PROG-02-C. |
| Nom des phases en petites capitales dans les quatre vues | B | Idem | Registre D-692 (« Phases » annotée, majuscules remplacées), contrat CE-PROG-02-C. |
| Petites capitales simulées (capitales à 80 %) | D | Police Inter sans `smcp` | Aucun. |

Le patch `doc-d692-precisions-20261213.patch` est régénéré et regroupe les recettes n° 1 et n° 2 (il remplace sa version précédente, qui n'avait pas été appliquée). Vérifié par `git apply --cached --check` sur un index temporaire construit depuis `origin/docs/programmes-paliers-reconciliation-20261210` (`8cd563379`). **Préparé, non appliqué.**

Recette n° 3 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Ligne de vue figée après le suivi de la douleur ; plan et calendrier figés ; intertitre de la liste figé ; rien d'autre dans le tableau | B | Demande de Hermann ci-dessus | Registre D-692 (puce « Défilement » ajoutée), contrat CE-PROG-02-C. |
| Translation animée native plutôt que `stickyHeaderIndices` | D | Zone de contexte superposée, empilement | Aucun. |

Le patch `doc-d692-precisions-20261213.patch` est régénéré et regroupe les recettes n° 1 à 3. Vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 4 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Marge figée sous l'élément figé ; fond de la page entre la zone de contexte et lui | B | Demande de Hermann ci-dessus | Registre D-692 (puce « Défilement » précisée). |
| Pas de repère de période aux dates d'effet d'un changement de repos intégrés | A | Recette du 12/12/2026, « pas de repère de période à chaque version » | Aucun. |
| Jour isolé au début (modification le jour du début) | C | P8, `isProgramStarted` | À CLARIFIER (Q-R4). |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 4), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 5 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Frise au jour sans flèches ; calendrier avec flèches | B | Demande de Hermann ci-dessus | Registre (ligne de titre du plan), contrats d'écran (ligne de titre, navigation) : formulations annotées comme remplacées. |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 5), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 6 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Structure appliquée immédiatement et alignée sur les périodes ; P8 limité aux séances | B | Décision de Hermann ci-dessus | Document du calendrier (ligne « Prospectif », P8), annotés comme précisés. |
| Réalignement immédiat de l'affichage des programmes existants | C | Conséquence technique, plus large que « la prochaine modification les réalignera » | À confirmer (R6-3), ne bloque rien. |
| Fin en repos insérés modifiés après le début | C | Limite connue | Non traité. |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 6, trois documents), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 7 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Bouton « Enregistrer » invisible tant qu'il est désactivé, fondu lent | B | Demande de Hermann ci-dessus | Contrats d'écran (D-633, bouton en bas) annotés. |
| Glissement de la pastille, fondu de la carte de phase | A | Règle générale des mouvements (06/12/2026, `motion.ts`) | Aucun. |
| Champ actif au-dessus du clavier | A | Règle d'usage du clavier (champ visible pendant la saisie) | Aucun. |
| Graisse des titres, taille de « Suivi de la douleur », symbole, limites de mois, hauteur des cadres de routine | B (rendu) | Demande de Hermann ci-dessus ; Figma définit le rendu, pas de règle métier | Aucun document fonctionnel (rendu) ; recopié ici. |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 7), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 9 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Fin de la structure = fin des séances (repos insérés modifiés après le début) | A | R2 (plan directeur) et décision du 13/12/2026 (structure immédiate) | Aucun. |
| Nom et durée de la phase dans l'en-tête du tableau | B | Demande de Hermann ci-dessus | Registre D-692 (puce « Phases ») annoté. |
| Flèches du calendrier conservées | A | Décision de Hermann ci-dessus | Aucun (déjà écrit en recette n° 5). |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 9), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Recette n° 11 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| 4 semaines visibles par tableau, triangle, glisser colonne par colonne avec retour haptique | B | Demande de Hermann ci-dessus | Registre D-692 (puce « Tableau par phase ») annoté. |

Patch `doc-d692-precisions-20261213.patch` régénéré (recettes n° 1 à 11), vérifié par `git apply --cached --check` sur `8cd563379`. **Préparé, non appliqué.**

Calendrier conforme à PROG 21 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Semaines espacées, numéro 9, pastilles dans la bande, nom une fois par mois, bandes claires, hachures sur la bande, haut de case aujourd'hui / sélectionné, jours hors programme | A | Registre D-633 « Calendrier », précision du 13/12/2026 (branche de documentation, `52cf0d95`) | Aucun. |
| Nom jamais sur une pastille, petit fond sur les hachures, pastille toujours dans son jour, aujourd'hui en haut de case, carte du jour = jour sélectionné | B | Demande de Hermann ci-dessus | Registre D-633 (puce « Calendrier ») annoté ; anciennes formulations (« nom au jour où la phase commence », « repos hachuré sur toute la case ; aujourd'hui teinté ; jour sélectionné sur fond blanc ») marquées remplacées. |
| Rendu du surplus de séances | C | Non arbitré | Q-CAL1 ci-dessus. |
| Couche du nom, calcul des places, ajustement au nombre de pastilles | D | — | Aucun. |
| Comptage (D-672) | — | Inchangé : aucune règle de comptage touchée | Aucun. |

Patch `doc-d633-calendrier-prog21-20261213.patch` (registre + journal du rapport de documentation), vérifié par `git apply --cached --check` sur la tête de la branche de documentation `7f03991cc`. **Préparé, non appliqué.** Le patch `doc-d692-precisions-20261213.patch` (base `8cd563379`) ne s'applique plus sur `7f03991cc` : la branche de documentation a avancé depuis (D-693 et les précisions du calendrier y ont été écrites) ; non régénéré dans cette mission.

Recette n° 12 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Pastilles centrées ; nom de phase 10 gras par-dessus les pastilles, continué le lundi ; séparations des jours dans la bande sans couper le liseré ; phases plus espacées ; nom de séance sur deux lignes | B | Demande de Hermann ci-dessus | Registre D-633 (puce « Calendrier ») annoté ; « alignées à droite » et « ne recouvre jamais une pastille » marqués remplacés. |
| Coupure du nom, estimation de sa largeur | D | — | Aucun. |

Patch `doc-d633-calendrier-prog21-20261213.patch` régénéré, vérifié par `git apply --cached --check` sur `7f03991cc`. **Préparé, non appliqué.**

Recette n° 13 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Carte du jour non figée, sous le calendrier figé ; plus de liste des routines en vue calendrier | B | Demande de Hermann ci-dessus | Registre D-633 (puce « Calendrier ») annoté. |

Patch `doc-d633-calendrier-prog21-20261213.patch` régénéré, vérifié par `git apply --cached --check` sur la nouvelle tête de la branche de documentation, `b7895449b` (son seul nouveau commit ne touche pas au calendrier). **Préparé, non appliqué.**

Recette n° 14 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Carte de la routine : nom, « Planning : » synthèse (durée, séances par semaine, total sur la phase en cours), « Paliers : » ; sans « Modifier » ; toucher : planification ; glisser : « Retirer » ; frise au jour seulement | B | Demande de Hermann ci-dessus, réponse « Phase en cours » | Registre D-633 (puce *Sélection*) annoté ; contrat 13, *Routine sélectionnée*, annoté. |
| Liste des routines du programme retirée de toutes les vues | B | Demande de Hermann ci-dessus | Registre D-578 annotée ; DSF Programmes § 2 annotée. |
| Liste par semaine : volumes en noir | B | Demande de Hermann ci-dessus | Registre D-692 (*Liste par semaine*) annoté. |
| Lignes de la carte de phase plus basses | B (rendu) | Demande de Hermann ci-dessus | Aucun (rendu, pas de règle écrite de hauteur). |
| Position de la page ramenée dans le contenu après changement de vue | D | — | Aucun. |

Patch `doc-d633-calendrier-prog21-20261213.patch` régénéré sur la nouvelle tête de la branche de documentation, `3944bf82c` (ses nouveaux commits, D-694, ne touchent pas les passages annotés), vérifié par `git apply --cached --check` sur un index temporaire. **Préparé, non appliqué.**

Recette n° 15 (13/12/2026) :

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Pastille « Semaine prochaine » dans la liste par semaine | B | Demande de Hermann ci-dessus | Registre D-692 (*Liste par semaine*) annoté. |

Patch `doc-d633-calendrier-prog21-20261213.patch` régénéré sur la nouvelle tête de la branche de documentation, `6bacc88f8`. Son nouveau commit (D-692, nom de phase dans l'en-tête du tableau) modifiait la ligne voisine du *Tableau par phase*. Conflit résolu en gardant le texte de la branche pour le tableau et nos annotations pour la liste. Patch vérifié par `git apply --cached --check` sur un index temporaire. **Préparé, non appliqué.**

## D-694 — couleurs des phases par thème (13/12/2026)

Demande de Hermann du 13/12/2026, recopiée textuellement :

> Développement — couleurs des phases par thème (D-694). Ce sont des modifications d'écrans déjà développés.
>
> Sources : registre des décisions, D-694 ; contrat CE-PROG-02-C (sélecteur de période) ; contrat du Catalogue des programmes (carte programme). Branche docs/programmes-paliers-reconciliation-20261210.
> Figma, fichier G6RY5Ebhgwb4AHIOYDwwvg, page « Prototype MVP » : respecte les maquettes ci-dessous.
> - Planche « Thèmes de couleurs des phases » 14656:26238 : valeurs de référence des couleurs
> - PROG 13e 14687:26238 : choix du thème dans la carte de période
> - PROG 19b 14566:1365 : frise au jour
> - PROG 21 14259:25942 : calendrier
> - PROG 20d 14613:26230 : vue liste
> - PROG 20f 14615:26381 : vue tableau
> - PROG 7 12848:47040 : carte programme dans le catalogue
>
> 1. Modèle
> - Ajoute un thème au programme. Valeur par défaut : Doux. Persiste le thème avec le programme.
> - Chaque thème compte 6 couleurs, dans cet ordre :
>   Doux       #E6E1FA #D5F0E3 #FCE3D3 #D7E9F8 #F4EBCF #F7DCE6
>   Nature     #D3E2CC #BFD6AE #E8D2BC #EEE5D0 #C3DDD7 #DCDBB4
>   Océan      #D3E6F5 #B9D6EC #B0DAD8 #CDCAF0 #A4C8E2 #9ED1CD
>   Bleu       #E8EDFC #D3DEFA #B9CBF5 #9CB4EE #7C99E3 #5B7BD6
>   Violet     #EFEAFB #E0D6F7 #CDBEF1 #B6A2E8 #9D84DC #8166CD
>   Rose       #FCEEF3 #F8DCE7 #F2C3D5 #EAA6C0 #DF88AA #CF6A93
>   Sauge      #EAF2E6 #D8E8D0 #C2DAB6 #A9CA99 #8FB87C #739F62
>   Ardoise    #EEF0F3 #DFE3E9 #CBD1DA #B3BBC8 #98A2B3 #7D889B
>   Terracotta #FBEDE6 #F6DACB #EEC2AA #E4A687 #D78A66 #C46E4A
> - Attribution : la phase de rang n prend la couleur n du thème. La couleur suit l'ordre des phases ; elle se redistribue quand on ajoute, supprime ou déplace une phase. Après la 6e phase, le thème reprend au début (phase 7 = couleur 1). Pas de choix manuel de couleur.
> - Texte posé sur une couleur de phase : prends la couleur, foncée ou blanche, qui donne le meilleur contraste.
> - Une seule source pour la couleur d'une phase (fonction ou hook), utilisée par tous les écrans.
>
> 2. Choix du thème (PROG 13e)
> - Ajoute une dernière ligne à la carte de période, après « Date de fin fixe » : « Thème de couleurs ».
> - Valeur de la ligne : les six pastilles du thème choisi, sans son nom.
> - Toucher la ligne la déploie comme les autres lignes de la carte : liste des 9 thèmes, chacun avec son nom et ses six couleurs. Le thème choisi a son nom en bleu et une coche bleue à droite. Toucher un thème l'applique tout de suite.
> - Ouverture et fermeture : mêmes règles que les autres lignes de la carte.
> - La carte de structure n'a pas de ligne de thème.
>
> 3. Rendu par écran
> - Frise au jour (PROG 19b) : fond de chaque cadre de phase = couleur de la phase.
> - Calendrier (PROG 21) : fond des bandes de phase = couleur de la phase. Hachures des jours de repos dans une version foncée de la même couleur, ton sur ton.
> - Vue liste (PROG 20d) : la première ligne de chaque carte de semaine (« Semaine N », dates) prend la couleur de sa phase. L'intertitre de phase ne change pas.
> - Vue tableau (PROG 20f) : l'en-tête de chaque carte de phase prend la couleur de la phase.
> - Phase sélectionnée : rendu inchangé, fond bleu clair des valeurs actives (#E8EAFF), sur tous les écrans.
>
> [Remplacé le 15/12/2026, Hermann : fond de la phase conservé, texte en bleu KODJO, liseré bleu de 2 — voir `programmes-periode-repos-d701-d702/spec-periode-repos-d701-d702.md`.]
>
> 4. Carte programme dans le catalogue (PROG 7)
> - Supprime la barre de progression et la ligne « N planifications · N séances ».
> - Ajoute une frise des phases, cadres de 42 pt de haut :
>   - largeur de chaque cadre proportionnelle à la durée de la phase, repos compris ;
>   - dans chaque cadre, sur la couleur de la phase : le nom de la phase en petites capitales, la durée dessous.
> - Aujourd'hui, si le programme est en cours : petit triangle sous la frise, pointe vers le haut, qui entre à moitié dans le cadre de la phase.
> - La frise tient toujours dans la largeur de la carte, sans défilement horizontal. Quand la place manque, dans cet ordre :
>   - durée abrégée (« 4 sem. ») ;
>   - puis nom tronqué ;
>   - puis texte masqué, la couleur restant visible.
>   Largeur minimale d'un cadre : 6 pt.
> - Dès qu'un nom est tronqué ou masqué, affiche une légende sous la frise : toutes les phases dans l'ordre, chacune avec sa pastille, son nom et sa durée (« Base 4 sem. »), sur autant de lignes que nécessaire. Si rien n'est tronqué, pas de légende.
>
> 5. Tests [...] Pas de contrôle visuel automatique. La validation du rendu se fait sur iPhone.
> Applique la règle de synchronisation code/documentation (classe B, D-694). Les sources normatives sont déjà à jour.

### Réalisation

- **Source unique** : `src/domain/programs/phaseThemes.ts` — thèmes, `phaseColor(theme, rang)` (modulo 6), `phaseColorMap(theme, identifiants dans l'ordre)`, `phaseTextTone` (contraste WCAG du texte foncé `#141414` contre le blanc), `phaseDarkColor` (hachures). Tous les écrans passent par `phaseColorMap`.
- **Persistance** : migration 057, colonne `programs.phase_theme` (`NOT NULL DEFAULT 'DOUX'`, CHECK des 9 thèmes) ; `Program.phaseTheme`, brouillon, duplication (le thème est repris), `SqliteProgramRepository`. `DATABASE_VERSION = 57`.
- **Carte de période** : ligne « Thème de couleurs » après « Date de fin fixe », tiroir `PeriodDrawer` comme les autres lignes (même ouverture et fermeture), liste `PhaseThemeList` (`PhaseThemePicker.tsx`). Le thème choisi s'applique au brouillon tout de suite ; « Enregistrer » suit la règle existante de la carte.
- **Rendu** : frise au jour (fond des cadres), calendrier (bandes, pastille de nom, hachures foncées), liste (ligne d'en-tête de la carte de semaine ; le trait sous l'en-tête est retiré quand la ligne est colorée), tableau (en-tête de la carte de phase). Phase sélectionnée : rendu inchangé.
- **Catalogue** : `ProgramCardFrieze.tsx` + mise en page pure `cardFriezeLayout.ts`. Les phases viennent de la structure du programme (`computeProgramStructure`, même calcul que l'écran du programme), via `ProgramSummary.phases`. La carte n'a plus de hauteur fixe (frise et légende).

### Interprétations techniques (à valider sur iPhone)

- Contraste : le calcul reproduit la planche (seule `#8166CD` reçoit un texte blanc).
- Hachures : même teinte, saturation × 0,55, luminosité − 20 points (bornée 20 %–48 %) ; `#E8D2BC` donne `#9D7B5A` pour `#9C7A5B` sur PROG 21.
- PROG 13e montre la phase unique encore grise : elle est colorée selon la règle (couleur 1 du thème).
- Durée sur la carte du catalogue : « 4 semaines » / « 10 jours », abrégée « 4 sem. » / « 10 j » ; dès qu'une durée entière ne tient pas dans un cadre, toutes les durées passent en abrégé (homogénéité). Largeurs de texte estimées (pas de mesure native), comme la frise au jour.
- Noms anglais des thèmes : Soft, Nature, Ocean, Blue, Violet, Pink, Sage, Slate, Terracotta.

### Synchronisation code / documentation

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Thème par programme, attribution par rang, texte au meilleur contraste, choix dans la carte de période, rendu des quatre vues, frise de la carte du catalogue | B | D-694, demande de Hermann ci-dessus | Déjà écrits sur `docs/programmes-paliers-reconciliation-20261210` (`6bacc88f8` : registre D-694, contrats CE-PROG-02-C et catalogue), selon Hermann. Aucun patch préparé. |
| Thème par défaut Doux | B | Demande de Hermann ci-dessus (« Valeur par défaut : Doux ») | Le registre D-694 (`6bacc88f8`) porte encore « À venir : thème par défaut (Doux proposé) » et « en conception ; aucun développement avant arrêt des thèmes ». Écart signalé à Hermann ; non corrigé (sources déclarées à jour). |
| Migration 057, `ProgramSummary.phases`, carte sans hauteur fixe | D | — | Aucun. |

## Recette n° 31 du cahier (13/12/2026) — carte de routine (D-695), copie d'un programme (D-696), Terminer un programme

Demande de Hermann, commentaire KO du point 31 (`d694-carte-geste`) du cahier « Recette Programmes lot 2 », résumée ; texte intégral dans le cahier. Sources : registre D-695 et D-696, contrat d'écran du catalogue (fenêtre de fin), branche `docs/programmes-paliers-reconciliation-20261210` (jusqu'à `eb45e2c5a`). Figma : « Carte routine » 14706:26801, PROG 7d 14724:26587, PROG 7c 12872:610.

Correction de Hermann, recopiée (même jour) :

> 3. Terminer un programme (PROG 7b, PROG 7c)
> - Action glissée de la carte du catalogue : « Terminer » au lieu de « Supprimer », comme pour les routines.
> - Fenêtre : titre « Terminer ce programme ? », sur une ligne, centré sur la ligne de la croix de fermeture en haut à gauche. Plus de bouton « Annuler » (la croix le remplace) ni de message.
> - Boutons « Avec ses routines » (rouge) et « En gardant ses routines » (violet clair, affiché seulement si des routines ont des créneaux à venir). Les effets sont inchangés (D-547, D-574, D-592) : programme Terminé s'il a un historique, supprimé sinon.

### Réalisation

- **Carte de routine** (`JournalRoutineCard`, variante complète ; `journal.ts`) : hauteur 84 ; colonne gauche date de début et « au » date de fin (année si différente) ; ligne 2 pastille du programme (couleur 1 du thème, `phaseColor(theme, 0)`) ou « Sans programme » gris, répétition à droite ; ligne 3 exercices « · », noms entiers puis « + » ; barre d'avancement 3 pt (#6F73E6 sur #D9DAF3) = créneaux complétés / créneaux planifiés. Tri par date de début, la plus récente en haut.
- **Noms** : contrôle d'unicité D-563 retiré (plus de « (2) », plus de « Ce nom est déjà utilisé ») ; une routine dupliquée garde son nom.
- **Copie** : feuille flottante `ProgramCopySheet` (en-tête `ModalHeader`, calendrier natif `DateCalendar` avec minimum aujourd'hui, `PhaseThemeList`) ; calcul pur `programCopy.ts` ; `ProgramService.duplicateProgram` en une transaction. Programme : structure, repos et phases de la dernière version du calendrier, réancrés au nouveau début, même durée. Routines : recréées (nouveaux identifiants), dates décalées de l'écart des débuts (« jusqu'au » décalé, « pendant N » inchangé), sans exclusions ni retouches. L'ancien chemin `duplicateOf` de la feuille du programme est retiré.
- **Terminer** : action glissée « Terminer » ; `DecisionDialog` variante `closeOnTop` (croix à gauche, titre centré sur sa ligne, sans message ni « Annuler »).

### Interprétations techniques (à confirmer)

- Répétition : « Tous les jours » (jour, ou semaine avec les 7 jours), « Tous les N j », « k×/sem. », « k×/N sem. » (toutes les N semaines, non prévu par la règle) ; « Une seule fois » pour un créneau unique ; « N×/mois » jamais affiché (unité Mois retirée, D-526).
- « sans fin » : le modèle n'a pas de routine sans fin ; la fin affichée est la dernière date possible de la routine.
- Avancement : un créneau supprimé ne compte ni au numérateur ni au dénominateur ; partiels, arrêtés et expirés restent au dénominateur.
- Exercices d'un parcours : un exercice déjà cité par une séance précédente n'est pas répété.
- Copie : début prérempli à aujourd'hui ; paliers non applicables (pas de modèle de paliers dans le code) ; en calendrier par semaines, un écart qui n'est pas un multiple de 7 décale la première semaine partielle.
- Chevron : les cartes dépliables (Journal, Agenda) suivent déjà la règle ; les en-têtes de Circuit et les contrôles de dévoilement ne sont pas des cartes et sont inchangés.

### Dates relatives (D-696) — proposition, non appliquée

Le modèle enregistre des dates absolues. La copie les décale ; le changement de date de début d'un programme garde le comportement du lot 2. Proposition de migration, à décider par Hermann : `offset_days` et `end_offset_days` relatifs au début du programme pour les routines rattachées (absolu conservé pour les routines sans programme), remplissage depuis les dates actuelles, dates absolues calculées à la lecture par le dépôt, conversion au rattachement et au détachement ; code touché : `SqliteRoutineRepository`, rattachement dans `ProgramService`, suivi des bornes du lot 2 (`followedRoutines`, `commitEdit`) ; les clés d'occurrence (`occurrenceKey`, date absolue) des exclusions et retouches seraient à recalculer.

### Synchronisation code / documentation

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Carte de routine, tri par date de début, noms sans suffixe | B | D-695, commentaire de Hermann | Déjà écrits sur `docs/programmes-paliers-reconciliation-20261210` (registre D-695, DSF Journal), selon Hermann. Aucun patch préparé. |
| Retrait de l'unicité des noms (D-563 nom) | B | « Noms des routines : aucun suffixe ni index. Retire le « (2) » ajouté aux routines dupliquées » | D-695 « Même nom » sur la branche de documentation ; la ligne D-580 du registre (ancien « D-563 nom ») n'y est pas annotée comme remplacée : patch `patch-D580-remplace-par-D695.patch` (annotation datée en tête de D-580), vérifié par `git apply --check` sur un index temporaire à `eb45e2c5a` — **préparé, non appliqué**. |
| Copie d'un programme | B | D-696 | Branche de documentation (registre D-696, contrat PROG 7d). |
| Terminer un programme | B | Correction de Hermann ci-dessus | Branche de documentation, `eb45e2c5a`. |
| Libellés « k×/N sem. », « Une seule fois », début prérempli | C | — | Interprétations ci-dessus, à confirmer. |
| `programCopy.ts`, `closeOnTop`, `journalData` avec exécutions | D | — | Aucun. |

## D-697 — planification d'une séance ou d'un parcours : format en lignes (13/12/2026)

Demande de Hermann du 13/12/2026, résumée (texte intégral dans la conversation ; registre D-697 et contrat CE-UI-12 sur `docs/programmes-paliers-reconciliation-20261210`, `c7e65804a`) : « Modification d'un écran existant : seul le format change, le contenu, l'ordre et les règles restent les mêmes. » Sections grises arrondies, une ligne par réglage (libellé à gauche, valeur bleue à droite, sans pastille), dépliage sur place, une seule ligne dépliée ; ordre Programme, Début ; Répétition, Fin, Jours ; Séance par créneau ; Paliers, Rappel. Répétition : roulette à trois colonnes (« Aucune » ou préfixe accordé, nombre, unité). Fin : contrôle segmenté natif « Pendant | Jusqu'au », calendrier ou roulette. Jours : pastilles dans la ligne, unité semaines seulement. Rappel : roulette Sans, 5 min, 15 min, 30 min, 1 h, 2 h, Autre… (roulette heures / minutes de D-524). Préserver : zone de contexte, bouton valider, validation, calculs, enregistrement, bloc Séance par créneau. Figma : 14734:26662, 14737:26984, 14737:27095, 14737:27245.

### Réalisation

- `PlanningScreen.tsx` : lignes et tiroirs (`PeriodDrawer`), calendrier intégré (`DateCalendar`), roulettes natives (`PlanningWheel`, `@expo/ui`), contrôle segmenté natif `Segmented` (exporté de `ProgramStructureCard.tsx`, sans changement pour le programme). État unique de la ligne dépliée. Pastilles, popovers et rangée de boutons du rappel retirés.
- `planningDraft.ts` : `everyPrefix`, `repetitionLabel`, `endLabel`, `reminderValueLabel`.
- `Routine.ts` : `REMINDER_PRESETS = [5, 15, 30, 60, 120]` (D-697, remplace [15, 30, 60] de D-524).
- Calculs, validation, bornes du programme et enregistrement inchangés.

### À CLARIFIER

- **Unité « mois »** : D-697 la cite, mais l'unité Mois a été retirée du modèle (D-526) et D-697 garde « le même contenu ». Non proposée (jours, semaines).
- **Ligne Paliers** : « ouvre la matrice existante », mais aucune matrice de paliers n'existe dans le code. Ligne non ajoutée.
- **Pendant** : la roulette compte dans l'unité de la répétition, comme avant (semaines ou jours), et non toujours en semaines.

### Interprétations techniques

- Changement d'unité à la roulette : le nombre est ramené dans les bornes de la nouvelle unité (20 jours → 12 semaines).
- « Autre… » : la roulette heures / minutes s'affiche dans la ligne Rappel dépliée ; une valeur personnalisée s'affiche telle quelle (« 45 min ») avec « Autre… » sélectionné.
- Contrôle segmenté en petite taille, comme celui du programme (Figma plus grand).
- Android : les roulettes Répétition et Rappel (préréglages) n'ont pas de rendu Android (`android={null}`, comme la carte de structure du programme) ; à reprendre si Android entre dans le périmètre.

### Synchronisation code / documentation

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Format en lignes de la planification | B | D-697 | Déjà écrits sur la branche de documentation (registre D-697, CE-UI-12, `c7e65804a`), selon Hermann. Aucun patch préparé. |
| Préréglages du rappel 5 min et 2 h | B | D-697 (« roulette Sans, 5 min, 15 min, 30 min, 1 h, 2 h, Autre… ») | Registre D-697. La formulation D-524 n'a pas été vérifiée sur la branche de documentation. |
| Mois, Paliers, Pendant | C | — | À CLARIFIER ci-dessus. |
| Bornage du nombre au changement d'unité, export de `Segmented` | D | — | Aucun. |

## D-695 révisée — vue Routines groupée par programme (14/12/2026)

Demande de Hermann du 14/12/2026, résumée (texte intégral dans la conversation ; registre D-695, contrat du catalogue des programmes, spécification du Journal § 3, branche `docs/programmes-paliers-reconciliation-20261210`) : routines groupées par programme (en-tête : pastille couleur 1 du thème, nom 15 Semi Bold, dates 12 gris ; « Sans programme » en dernier ; programmes par date de début décroissante ; groupe vide masqué) ; tri par date de début dans chaque groupe ; 4 pt entre les cartes ; carte de 84 : colonne des dates avec jauge, ligne 1 nom 14 Semi Bold, ligne 2 exercices, ligne 3 fréquence en toutes lettres ; pastille et barre pleine largeur retirées ; bloc des dates conforme au composant Figma 14706:26801.

Recette du 14/12/2026 (Hermann, capture iPhone), recopiée : « Pourquoi ne respectes-tu pas le format Figma pour le cadre des dates ? Pas d'année. Taille de la police. Augmente la hauteur de la jauge. »

### Réalisation

- `journal.ts` : `groupJournalByProgram`, `journalGroupColor`, `journalDateColumn` (début, « au », fin, sans année), `journalRepetitionLabel` en toutes lettres.
- `JournalRoutineCard.tsx` : cadre 80 × 84 (Figma), date de début 14 Semi Bold, « au » 10 + fin 12 Regular gris, tailles fixes (sans réduction automatique), jauge 54 × 6, rayon 3, 11 pt sous la fin, à 10 des deux bords du bloc, #6F73E6 sur #D2D3F2 ; corps centré (nom, +9 exercices, +3 fréquence).
- `JournalScreen.tsx` : en-têtes de groupe (32 de haut, pastille 10, dates au format de la carte du catalogue), écart de 4 entre les éléments.

### Interprétations techniques (à confirmer)

- Fréquence : « Tous les jours », « Tous les N jours », « k fois par semaine », « Toutes les N semaines » (un jour retenu), « k fois toutes les N semaines » (k jours) ; « Une seule fois » ; « 1 fois par mois » jamais rendu (unité Mois retirée, D-526).
- Jauge : 6 pt (demande « augmente la hauteur », valeur non précisée), au lieu de 4.
- Programme inconnu ou supprimé : groupe « Sans programme » ; deux programmes de même début : le plus récemment créé d'abord.
- En-tête : dates à 10 du bord droit, comme Figma.
- Chevron : les cartes dépliables (Journal, Agenda) suivent la règle ; `CircuitHeader`, `DisclosureControl` et `SegmentedControl` gardent leur chevron haut / bas (à confirmer : la règle vise-t-elle aussi ces contrôles ?).

### Synchronisation code / documentation

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Vue Routines groupée, carte révisée, fréquence en toutes lettres | B | D-695 (révision du 14/12/2026) | Branche de documentation, selon Hermann. Aucun patch préparé. |
| Pas d'année, tailles fixes, jauge plus haute | B | Recette du 14/12/2026 ci-dessus | La règle « année si différente » du registre D-695 (branche de documentation) contredit « Pas d'année » ; non corrigée ici (source normative sur la branche de documentation). |
| Hauteur 6 de la jauge, fréquences non listées | C | — | Interprétations ci-dessus. |
| Carte de 80 au lieu de 84, emplacements inchangés (2 au-dessus et 2 au-dessous, 8 entre les cartes) | B | Recette du 14/12/2026, Hermann : « Écran calendrier, vue Routines : diminue de 2px la hauteur des cartes en haut et en bas, laisse l'emplacement des cartes tel qu'il est, cela va augmenter l'espace entre de six cartes » | Registre D-695 « Hauteur : 84 » : `patch-D695-hauteur-80.patch`, `git apply --check` OK sur `origin/docs/programmes-paliers-reconciliation-20261210` — **préparé, non appliqué**. [14/12/2026 : devenu sans objet — D-638 remet le cadre à 84 dans une carte de 90 ; à ne pas appliquer.] Écart sous l'en-tête de groupe : 6 au lieu de 4 (conséquence des emplacements gardés). |
| Zone dépliée : marge du bas égale à celle du haut (8 sous la dernière ligne quand le nom de séance ouvre la zone, 12 quand la composition l'ouvre ; au lieu de 16) | B | Recette du 14/12/2026, Hermann : « Et en mode déployé réduis aussi la hauteur du cadre de manière à ce que la marge en bas soit égale à celle d'en haut » | Spec du lot seulement : le registre ne fixe pas ces marges. Marges internes de la composition (`SessionCompositionTree`, partagée avec les catalogues) inchangées. |

## Recette du 14/12/2026 — corrections D-697 et carte de routine dépliée

Source : cahier « Recette Programmes lot 2 » (KO `d697-fin`, `d697-format`, `d697-rappel` ; constats a à l ; vidéo du constat e lue image par image).

| Point | Correction | Classe |
|---|---|---|
| KO Fin | Pendant : nombre + unité jours ou semaines, indépendante de la répétition. Modèle : unité optionnelle de la borne « pendant » (`forEndUnit`), colonne `routines.end_unit` (migration 058, `DATABASE_VERSION` 58) ; sans valeur, unité de la répétition (routines existantes inchangées). | B |
| KO Format | Ouverture d'une routine : formulaire affiché une fois le programme et le catalogue chargés, « Nom obligatoire » seulement après une saisie. Ligne Programme : tiroir avec une ligne par programme (« Aucun » en tête) ; x18 et programme imposé conservés. | B (liste), A (affichage sans clignotement) |
| KO Rappel | Sans, 5, 15, 30 min, 1 h, 2 h, 4 h, 24 h ; « Autre… » et la roulette heures / minutes retirés de cet écran ; une valeur ancienne hors liste reste affichée et insérée à sa place dans la roulette. | B |
| a | Jours avant Fin. | B |
| b, c, k | Fondus (Aucune ↔ Tous les ; Pendant ↔ Jusqu'au, 600 ms, `MOTION_FADE_MS`) et tiroir de la ligne Jours ; instantané avec « Réduire les animations ». | B |
| d | Aucun jour coché à l'apparition de la ligne Jours ; validation grisée (NO_WEEKDAY). | B |
| e, f | Feuilles « Catalogue des séances » / choix du programme : séances déjà chargées transmises à la feuille. [Détent fixé dans les options de route (`titleCappedSheetOptions`) — retiré le 14/12/2026 à 02:30 : non appliqué sur iPhone, feuille sous la barre d'état ; retour au détent posé par l'écran.] Cause **plausible, non prouvée** : aucune animation de mise en page trouvée dans ces feuilles ; la feuille changeait de taille pendant sa présentation. À confirmer sur iPhone. | D |
| g | Plus de symbole de déplacement ; réordonnancement par appui long conservé, actions VoiceOver sur le nom. | B |
| h | **Rouvert (14/12/2026, 02:40)** : le catalogue des séances posé sur la modale plein écran montait jusqu'en haut de l'écran ; « Planifier » revient en feuille native. À CLARIFIER : plein écran du parcours sans casser les feuilles posées dessus. [Route `planning` en plein écran (même modale pour séance et parcours ; la présentation ne peut pas changer une fois ouverte, donc séance comprise). — retiré.] | À CLARIFIER |
| i | Valeurs des lignes alignées à droite. | A |
| j | « Séances par créneau » dès deux séances, « Séance par créneau » pour une. | B |
| l | Carte de routine dépliée : tiroir (`DrawerReveal`), bandes colorées et fond de la carte sur toute la zone dépliée, nom de séance masqué s'il est identique au titre de la carte (`isSameJournalName`), chevron animé avec le tiroir. Remplace la règle r21-j-deploye « nom de séance toujours affiché ». | B |

Documents : registre D-697 mis à jour par le patch `patch-D697-recette-1412.patch` (contrôlé par `git apply --check` sur un index temporaire à `cff35c7b4` de `docs/programmes-paliers-reconciliation-20261210`) — **préparé, non appliqué**. La règle r21-j-deploye et D-695 (carte dépliée) restent à annoter dans la documentation de la branche normative.

À CLARIFIER : couleur du fond de la zone dépliée (bande de la carte `rgba(227,236,255,0.18)` / `rgba(240,240,245,0.18)` retenue ; alternative plus marquée `#E3ECFF` / `#F0F0F5`) ; plein écran aussi pour « Planifier une séance » (conséquence technique de h).

## D-638 — Routines : séparation et code couleur des programmes, cartes en verre argenté (14/12/2026)

Source normative : registre D-638 et `docs/DSF-ROUTINES-PROGRAMMES-COULEURS-2026-12-14.md`, branche `docs/planification-grille-creneaux` (`912eb1d66`, non fusionnée ici). Figma « Calendrier — Journal — MVP » (mise en page).

### Réalisation

- En-tête de programme : bande pleine largeur de 42, angles droits, sans liseré, couleur 1 du thème (`journalGroupColor`, `PHASE_THEME_COLORS`) ; barres de 6 aux bords, teinte foncée `phaseDeepColor` (même teinte, saturation max(s, 60 %), luminosité 28 %) ; nom en petites capitales imitées (`smallCapsParts`, 15 / 12, +6 %) ; dates à droite ; plus de pastille.
- « Sans programme » : bande en dégradé #EEF0F4 → #DADEE6, barres argent foncé #96A0AA → #707989.
- Cartes complètes de la vue Routines : variante `glass` de `JournalRoutineCard` (et de `JournalRoutineExpansion`) — cadre, corps et jauge en verre argenté (`silverGlass.tsx`, `react-native-svg`) ; traits à la teinte foncée du programme. Variantes `compact` et `selection` (modales) inchangées.
- Espacements : éléments sans écart ; carte de 90 (3 + cadre 84 + 3) ; 12 au-dessus de la première bande, 28 au-dessus des suivantes, 12 au-dessous.

### Interprétations techniques (à confirmer sur iPhone)

- Contour à reflets : les boutons flottants développés ont un liseré blanc uniforme (pas de dégradé angulaire) ; repli du DSF § 6 : dégradé linéaire diagonal blanc 95 / 15 / 85 / 15 / 95 %.
- Ombres intérieures (reflet du bord haut, creux de la jauge ; décalage 1, flou 0 ou 1) : trait de 1 au bord haut, de la couleur et de l'opacité de l'ombre. Ombre portée du cadre : `shadowRadius` 4 (flou 8 / 2, convention de `FloatingCreateButton`).
- Jauge : 6 de haut en un seul dégradé (le « contour extérieur de 1 de même dégradé » donne le même rendu).
- Zone dépliée d'une carte en verre : fond = dégradé du corps de la carte, traits à la teinte foncée du programme (règle de la recette du 14/12/2026 : « fond de la carte », bandes continues).
- Écarts : suivis du tableau du DSF § 1 (élément d'en-tête 66 / 82, carte 90 avec 3 de marge interne) ; entre la bande et le cadre de la première carte : 12 + 3 = 15 visibles. Le registre dit « mesurés entre le bord d'une carte et la bande » : À CLARIFIER si 12 visibles sont attendus.
- Nom du programme : lu par VoiceOver dans sa casse d'origine (`accessibilityLabel`).

### Synchronisation code / documentation

| Comportement touché | Classe | Source | Documents |
|---|---|---|---|
| Bandes de programme, « Sans programme » argent, cartes en verre, traits à la teinte du programme, écarts | A | D-638 et DSF du 14/12/2026 (branche `docs/planification-grille-creneaux`) | Aucun : la source normative existe déjà. Les règles D-695 contraires (pastille, en-tête de 32, 4 entre les cartes, traits d'état) sont annotées par D-638 lui-même sur cette branche. |
| Cadre de 84 dans une carte de 90 | A | D-638 / DSF § 1 | Remplace la demande de recette du 14/12/2026 (cadre de 80 dans un emplacement de 84) ; `patch-D695-hauteur-80.patch` **devenu sans objet, à ne pas appliquer**. |
| Contour, ombres intérieures, fond de la zone dépliée | D / C | Interprétations ci-dessus | À confirmer sur iPhone. |
| Marge des cartes 1 (au lieu de 3) : 2 visibles entre deux cadres ; 20 au-dessus des bandes suivantes (au lieu de 28), 12 pour la première inchangé | B | Recette du 14/12/2026, Hermann : « Réduit de 2px en haut et en bas la marge des cartes » ; « Réduit de 8 px l'espace entre le programme et la carte du dessus » | Registre D-638 et DSF § 1 (branche `docs/planification-grille-creneaux`, valeurs 3 / 6 / 28) : à annoter sur cette branche — non fait ici (branche documentaire non fusionnée ; aucun patch préparé, D-638 étant en cours sur cette branche). |
| Verre de la carte posé sur un fond plein (blanc de l'écran) : les actions glissées ne transparaissent plus | A/D (anomalie) | Recette du 14/12/2026, Hermann : « Il y a une transparence quand on affiche et retire les options » | Aucun : rendu au repos identique (verre sur le même blanc), aucune règle modifiée. |
| Répétition dépliée : segmenté natif « Aucune \| Programmée » en tête ; roulette (préfixe accordé, nombre, unité) seulement avec « Programmée », sans « Aucune » ; bascule immédiate (latence de la roulette supprimée) | B | Recette du 14/12/2026, 14 h, constats a et b : « lorsqu'on passe de Aucune à Toutes les, la transition se fait après un temps de latence de presque 1 seconde » ; « Mettre un contrôle segmenté Aucune - Programmée, retirer Aucune de la roulette » | Registre D-697 (branche `docs/programmes-paliers-reconciliation-20261210`) : `patch-D697-repetition-segmente.patch`, à appliquer après `patch-D697-recette-1412.patch` ; `git apply --check` des deux à la suite sur un index temporaire à `cff35c7b4` — **préparé, non appliqué**. Libellé « Programmée » repris tel quel. |
| Carte dépliée, nom de la séance identique à celui de la carte : comparaison « à l'œil » (forme Unicode des accents, espaces multiples ou insécables) | A | Recette du 14/12/2026, 14 h, constat c (signalé de nouveau, règle déjà corrigée à `5a256bfa2`) | Aucun. Cas exact non reproduit (pas de capture) : à vérifier sur iPhone. |
| Carte dépliée d'un parcours : filet entre deux séances au-dessus du nom de la séance, plus sous le nom | B | Recette du 14/12/2026, 14 h, constat d : « la barre de séparation verticale doit être [au] dessus du nom de la séance, pas en dessous » | DSF Journal § 4 / r21-j-deploye (carte dépliée) : à annoter sur la branche normative, comme les règles D-695 de la carte dépliée — non fait ici. Interprétation : « verticale » lu comme le filet horizontal entre les séances (seule barre de séparation de la zone). |
| Ouverture d'une routine sans page blanche : le Catalogue déjà lu (Journal, Agenda…) est affiché d'emblée, puis relu | D (anomalie) | Recette du 14/12/2026, KO `d697-format` : « Ouvrir une routine existante : une page blanche s'ouvre avant d'afficher le contenu » | Aucun. La règle « rien ne change pendant l'ouverture » (KO « Format » du matin) est conservée. |
| Cartes de la vue Routines : 80 au lieu de 84 (2 de moins en haut et en bas), marge de liste 3 au lieu de 1 — emplacements inchangés, 6 entre deux cadres ; zone dépliée : marges haut et bas réduites de 2 (6 / 6 ou 10 / 10) | B | Recette du 14/12/2026, 15 h 40, Hermann : « Réduire de 20e la marge en haut et en bas des cartes des routines (déployées aussi), ne pas changer leur position pour augmenter l'espace entre les cartes » — « 20e » lu comme 2 (même demande que celle du matin, `a79059830`) | Registre D-638 et DSF § 1 (branche `docs/planification-grille-creneaux` : carte de 84, 3 / 6) : à annoter, comme la ligne « 1 et 20 » ci-dessus — non fait ici. |
| « Pendant » : roulette du nombre et de l'unité (jours, semaines, mois), 31 / 52 / 18 valeurs selon l'unité ; unité propre, indépendante de la répétition ; mois civils depuis celui du début (interprétation de Claude, analogie D-331) ; migration 59 (`routines.end_count_unit`) | B | Recette du 14/12/2026, 15 h 45, Hermann : « Il faut faire apparaître les unités jours, semaine, mois. Et les valeurs de la modale dépendent de l'unité : jours : 31, semaine : 52, mois : 18 » — remplace « roulette du nombre, de 1 à 520, sans unité » (PLANIF-PENDANT-JUSQUAU, RM-257 : unité de la répétition) | Registre D-697 (branche `docs/programmes-paliers-reconciliation-20261210`) : `patch-D697-pendant-unites.patch`, **préparé, non appliqué**, après les deux patchs D-697 du jour (`git apply --check` à la suite sur un index temporaire à `cff35c7b4` : OK). RM-257 / D-520 (ch10, ch06) : formulations « pendant » dans l'unité de la répétition à annoter — non fait ici. |
| Page blanche à l'ouverture d'une routine depuis Routines (2e signalement) : routine et programme déjà lus par le Journal, déposés pour « Planifier » (`routineOpeningRelay`) — formulaire dès la première image, sans lecture | D | KO `d697-format` ; vidéo du 14/12/2026, 15 h 40 : feuille montée vide environ 0,4 s | Aucun. |
| Carte dépliée : nom de la séance masqué aussi quand le nom de la carte finit par « (N) » (routine dupliquée avant D-695, suffixe de l'ancienne règle D-563, coupé sur la carte) | A | Recette du 14/12/2026, constat c (3e signalement) ; D-695 : « Retire le « (2) » ajouté aux routines dupliquées » ; cause relevée par une trace temporaire dans le journal de Metro (nom de carte « 30´´ Balancer genou puis 3x 15 contraction (2) ») | Aucun. [Noms déjà enregistrés avec « (2) » non modifiés — remplacé : retirés par la migration 60, ligne suivante.] |
| Noms des routines : « (N) » des copies antérieures à D-695 retiré (migration 60, N ≥ 2, ` (N)` en fin de nom ; `updated_at` inchangé ; noms des programmes inchangés, D-696) | A | D-695 : « Retire le « (2) » ajouté aux routines dupliquées » ; Hermann, 14/12/2026 : « Oui tu peux les retirer » (données existantes) | Aucun. |

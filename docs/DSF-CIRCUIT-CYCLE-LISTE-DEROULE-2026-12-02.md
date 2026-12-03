# DSF — En-têtes de Circuit et de Cycle, repos entre les tours, contrôle Liste / Déroulé, clavier de saisie des séries (02/12/2026, D-618 à D-622)

Décisions de Hermann du 02/12/2026 (classe B), prises sur les écrans Figma « Exercice, format et circuit repliés » (déroulé affiché / masqué), « Format EMOM déplié dans un circuit » (mouvement déployé ou non), « Nombre de séries : clavier numérique » et « Répétitions : clavier numérique » (page Prototype MVP, rangée des écrans de Composition ; ces écrans portaient auparavant le nom « Proposition 1a, 1b, 9a, 9b, 4 et 5 »), qui remplacent les anciens écrans de Composition (archivés dans la section « Archive — Composition et formats avant refonte »). Registre : ch07, « Composition — circuits, cycles, Liste / Déroulé et clavier (02/12/2026) ». Les règles de calcul des durées, des tours et des passages sont inchangées.

## 1. En-tête de Circuit (D-618)

- Ligne 1 : repère de Circuit sur le rail, chevron de repli, « Circuit » ; ligne 2 : la nature (« Séries groupées » / « Séries alternées »). La lettre de désignation n'est pas affichée (inchangé).
- À droite : « N tours » (le chiffre en Inter Bold 18 bleu, à la taille de la durée, centré verticalement sur la ligne de la durée ; l'unité « tours » en 13 pt) puis la durée du Circuit (§3). Les deux sont sur la première ligne.
- **Le repos entre les tours n'est plus une information de l'en-tête.** C'est un élément de type repos, affiché comme dernière ligne du Circuit : sablier encerclé centré sur le rail (rond de 20 pt, trait `#7A7A80`, sablier « Récupération » de 11 pt), libellé « Repos entre les tours » commençant à la même abscisse que le texte des cartes (x = 56 dans la séquence), trait horizontal de même style que le rail (1,33 pt, `#7A7A80`) puis, alignée à droite, la durée modifiable (« 1’00’’ », Inter SemiBold 13, bleu). La ligne est toujours présente quand le Circuit a plusieurs tours et un repos.
- Pas de troisième ligne dans l'en-tête : le nombre de tours est toujours affiché, la ligne coûterait de la hauteur pour une seule information.

## 2. Cycle (D-619)

- Un Cycle enveloppe les formats et le Circuit : il se place au-dessus d'eux (« Cycle A », puis les formats, puis le Circuit).
- Ligne du Cycle : anneau de repère sur l'axe du rail, « Cycle A » (pas de chevron : le Cycle ne se replie pas), « N passage(s) » à droite, puis la durée (§3).
- Espace avant la première carte du Cycle et du Circuit : 50 pt sous la bande du Cycle, 57 pt sous celle du Circuit ; espaces haut et bas des bandes réduits, lignes centrées verticalement.
- **Alignement.** « N passage(s) » (Cycle) et « N tours » (Circuit) ont le même bord gauche, sur le chiffre : x = 207 à la référence 402 (x = 183 dans la séquence), et non plus x = 148 (annotation ci-dessous). Le texte s'étend vers la droite quand le nombre passe à deux chiffres.

## 3. Durées des Circuits et des Cycles (D-620)

Les durées affichées dans les en-têtes de Circuit et de Cycle sont des totaux indicatifs ; elles ne s'additionnent pas avec celles des cartes (une durée de carte porte déjà un volume que le conteneur répète). Elles s'affichent donc en gris ton sur ton avec leur fond : `rgb(172,175,194)` sur le fond du Circuit, `rgb(150,154,182)` sur celui du Cycle, « ≥ » conservé, même taille qu'avant. Les durées des cartes restent en noir.

## 4. Zone de contexte : contrôle Liste / Déroulé (D-621)

Dans la zone de contexte de « Composer une séance », la puce Étiquette est remplacée par le contrôle segmenté **Liste | Déroulé** (composant `13733:24539`, 160 × 38), identique à celui de l'application réelle : « Liste » est l'option sélectionnée et se trouve à gauche (la règle « sélection à droite » des modales ne s'applique pas à ce contrôle de page). Dans l'option sélectionnée, une pastille blanche de 82 × 32 porte un cercle de 28 pt contenant le symbole de bascule (16 × 16) : toucher le symbole alterne entre la liste condensée (état `13733:24539`) et la liste avec les illustrations de déroulé affichées sur les cartes (état `13733:24547`). Le contrôle est présent sur tous les écrans de Composition des Propositions.

**À clarifier (Hermann) :** le point d'entrée de la sélection de l'Étiquette de séance n'est plus dans la zone de contexte ; l'emplacement de remplacement n'est pas décidé. Les contrats CE-T03-16 (« Étiquettes de Séance ») restent valables pour la modale elle-même.

## 5. Saisie des séries au clavier : Propositions 4 et 5 (D-622)

- Le clavier est le bloc déjà défini « Clavier natif avec barre de navigation » (clavier numérique iOS + barre Précédent / Suivant / Fermer), réutilisé tel quel. La feuille, le voile et la barre d'action du bas sont retirés de l'écran : le contenu est remonté de 56 pt pour que le champ saisi reste au-dessus de la barre du clavier. La hauteur de la zone de contexte n'est pas modifiée.
- « Nombre de séries : clavier numérique » : focus sur « Séries » ; « Répétitions : clavier numérique » : même écran, focus sur « Répétitions » (cellule de 62 × 28, fond `#E3E8FC`, trait bleu de 2 pt).
- Barre du clavier : quatre emplacements égaux de 94,5 pt ((402 − 24) / 4), marges de 12. « ← Précédent » occupe l'emplacement 2, « Suivant → » l'emplacement 3, « Fermer » l'emplacement 4 ; l'emplacement 1 reste vide. Ce quadrillage est celui du bloc de référence et des deux Propositions ; les barres des écrans de format (AMRAP, Progression), déjà développées, ne changent pas.
- Le choix définitif du clavier (iOS ou clavier propre) n'est pas arbitré ; on garde le clavier iOS.

## Inchangé

Rail et repères : rail `#7A7A80` de 1,33 pt, repères en rond de 9 pt (trait de 2 pt à l'extérieur, fond blanc, même gris). Règles de durée, de tours, de passages, de séries et de prescription. Gestes, appui long et accessibilité des en-têtes.

## 6. Portée des écrans de référence et réutilisation (D-625, corrigée le 03/12/2026)

Les écrans de Composition du Prototype MVP sont la cible à développer tels qu'ils sont dessinés, contenu des cartes et présentation des formats compris. On réutilise les composants, tableaux, règles, calculs et le stockage existants sans les réécrire, et on change leur présentation ou leur conteneur pour atteindre l'écran. Un écart entre l'écran et le code est un travail à faire, non une note ; aucun arrêt pour cause de refonte. La carte D-617 reste la carte repliée de référence là où l'écran ne la modifie pas.

## 7. Poser et définir un format sans quitter la composition (D-628, 03/12/2026)

Lorsqu'un format est choisi, il est posé sur la composition, déplié ; il fait alors définir ses paramètres globaux, choisir les mouvements puis définir leurs paramètres, dans la composition, sans en sortir.

Choix des mouvements depuis la carte de format : la modale de sélection d'un ou plusieurs mouvements est la même modale, sans aucun changement ; elle s'ouvre et le choix se fait strictement de la même manière ; à la sélection, la modale se ferme et le ou les tableaux de mouvements du format, dans la composition, sont mis à jour.

**Taille (03/12/2026).** Le contrôle fait 38 pt de haut, comme les boutons d'action ronds (cercle visuel de 38 pt, `dimensions.backAction.visualCircle`) : composant 160 × 38, rayon 19 ; pastille blanche 82 × 32 (marge de 3) ; cercle de bascule 28 ; symbole 16 × 16 ; libellés « Liste » et « Déroulé » en Inter 14 (Semi Bold / Regular). Remplace 146 × 30 (pastille 72 × 24, cercle 20, symbole 12, libellés 13).

## 8. Écran « Composition — Déroulé (chronologie de la séance) »

Écran Figma : « Composition — Déroulé (chronologie de la séance) » (page Prototype MVP, sous l'écran « Exercice, format et circuit repliés (déroulé affiché) »).

- Contrôle Liste | Déroulé en position Déroulé ; en-tête, zone de contexte et action « Enregistrer » inchangés ; durée totale de la séance à droite du contrôle (format sexagésimal).
- Corps : chronologie verticale. Un titre de bloc en capitales (exercice à séries, format, circuit avec son passage) puis une ligne par élément : barre de couleur (couleur du format), libellé (S1, I1…, Buy-in, Tours…) avec sa prescription, durée à droite en police chronomètre ; pauses et récupérations en gris.
- Aucune heure de début à gauche : elle n'a de sens que pour une occurrence planifiée.
- Pas de bouton flottant « + » dans cette vue.

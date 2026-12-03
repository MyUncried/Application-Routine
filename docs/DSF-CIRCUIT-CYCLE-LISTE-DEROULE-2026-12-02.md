# DSF — En-têtes de Circuit et de Cycle, repos entre les tours, contrôle Liste / Déroulé, clavier de saisie des séries (02/12/2026, D-638 à D-642)

[Renuméroté le 03/12/2026 : D-618 à D-622 et D-625 sur la branche docs/planification-grille-creneaux, numéros déjà pris ; ici D-638 à D-642 et D-643. Texte repris de cette branche (commit `9a41119cf`).]

Décisions de Hermann du 02/12/2026 (classe B), prises sur les écrans Figma « Exercice, format et circuit repliés » (déroulé affiché / masqué), « Format EMOM déplié dans un circuit » (mouvement déployé ou non), « Nombre de séries : clavier numérique » et « Répétitions : clavier numérique » (page Prototype MVP, rangée des écrans de Composition ; ces écrans portaient auparavant le nom « Proposition 1a, 1b, 9a, 9b, 4 et 5 »), qui remplacent les anciens écrans de Composition (archivés dans la section « Archive — Composition et formats avant refonte »). Registre : ch07, « Composition — circuits, cycles, Liste / Déroulé et clavier (02/12/2026) ». Les règles de calcul des durées, des tours et des passages sont inchangées.

## 1. En-tête de Circuit (D-638)

- Ligne 1 : repère de Circuit sur le rail, chevron de repli, « Circuit » ; ligne 2 : la nature (« Séries groupées » / « Séries alternées »). La lettre de désignation n'est pas affichée (inchangé).
- À droite : « N tours » (le chiffre en Inter Bold 18 bleu, à la taille de la durée, centré verticalement sur la ligne de la durée ; l'unité « tours » en 13 pt) puis la durée du Circuit (§3). Les deux sont sur la première ligne.
- **Le repos entre les tours n'est plus une information de l'en-tête.** C'est un élément de type repos, affiché comme dernière ligne du Circuit : sablier encerclé centré sur le rail (rond de 20 pt, trait `#7A7A80`, sablier « Récupération » de 11 pt), libellé « Repos entre les tours » commençant à la même abscisse que le texte des cartes (x = 56 dans la séquence), trait horizontal de même style que le rail (1,33 pt, `#7A7A80`) puis, alignée à droite, la durée modifiable (« 1’00’’ », Inter SemiBold 13, bleu). La ligne est toujours présente quand le Circuit a plusieurs tours et un repos. [Précisé le 03/12/2026 (D-638, tranché par Hermann : « Valeur propre au Circuit ») : la durée est le repos propre au Circuit, distinct de la Récupération de son dernier exercice ; plusieurs tours sans repos : ligne à 0′00″, modifiable (choix technique, À CLARIFIER).]
- Pas de troisième ligne dans l'en-tête : le nombre de tours est toujours affiché, la ligne coûterait de la hauteur pour une seule information.

## 2. Cycle (D-639)

- Un Cycle enveloppe les formats et le Circuit : il se place au-dessus d'eux (« Cycle A », puis les formats, puis le Circuit).
- Ligne du Cycle : anneau de repère sur l'axe du rail, « Cycle A » (pas de chevron : le Cycle ne se replie pas), « N passage(s) » à droite, puis la durée (§3).
- Espace avant la première carte du Cycle et du Circuit : 50 pt sous la bande du Cycle, 57 pt sous celle du Circuit ; espaces haut et bas des bandes réduits, lignes centrées verticalement.
- **Alignement.** « N passage(s) » (Cycle) et « N tours » (Circuit) ont le même bord gauche, sur le chiffre : x = 207 à la référence 402 (x = 183 dans la séquence), et non plus x = 148 (annotation ci-dessous). Le texte s'étend vers la droite quand le nombre passe à deux chiffres.

## 3. Durées des Circuits et des Cycles (D-640)

Les durées affichées dans les en-têtes de Circuit et de Cycle sont des totaux indicatifs ; elles ne s'additionnent pas avec celles des cartes (une durée de carte porte déjà un volume que le conteneur répète). Elles s'affichent donc en gris ton sur ton avec leur fond : `rgb(172,175,194)` sur le fond du Circuit, `rgb(150,154,182)` sur celui du Cycle, « ≥ » conservé, même taille qu'avant. Les durées des cartes restent en noir.

## 4. Zone de contexte : contrôle Liste / Déroulé (D-641)

Dans la zone de contexte de « Composer une séance », la puce Étiquette est remplacée par le contrôle segmenté **Liste | Déroulé** (composant `13733:24539`, 146 × 30), identique à celui de l'application réelle : « Liste » est l'option sélectionnée et se trouve à gauche (la règle « sélection à droite » des modales ne s'applique pas à ce contrôle de page). Dans l'option sélectionnée, une pastille blanche de 72 × 24 porte un cercle de 20 pt contenant le symbole de bascule (12 × 12) : toucher le symbole alterne entre la liste condensée (état `13733:24539`) et la liste avec les illustrations de déroulé affichées sur les cartes (état `13733:24547`). Le contrôle est présent sur tous les écrans de Composition des Propositions.

**À clarifier (Hermann) :** le point d'entrée de la sélection de l'Étiquette de séance n'est plus dans la zone de contexte ; l'emplacement de remplacement n'est pas décidé. Les contrats CE-T03-16 (« Étiquettes de Séance ») restent valables pour la modale elle-même. [03/12/2026, recadrage de Hermann (« aligne le contrôle sur le Figma ») : contrôle de 146 × 30, pastille 72 × 24 sous « Liste » portant le cercle et le symbole de bascule, « Déroulé » en texte ; la barre de déroulé s'affiche dans la carte de format (D-643 corrigée, D-645).] [Tranché le 03/12/2026 (D-641, Hermann : « Retire l'accès à l'étiquette pour l'instant ») : aucun accès à l'Étiquette depuis la Composition pour l'instant. En « Déroulé », l'illustration est celle de la page du format, sous l'en-tête des Circuits issus d'un format ; un Circuit composé à la main n'en a pas.]

## 5. Saisie des séries au clavier : Propositions 4 et 5 (D-642)

- Le clavier est le bloc déjà défini « Clavier natif avec barre de navigation » (clavier numérique iOS + barre Précédent / Suivant / Fermer), réutilisé tel quel. La feuille, le voile et la barre d'action du bas sont retirés de l'écran : le contenu est remonté de 56 pt pour que le champ saisi reste au-dessus de la barre du clavier. La hauteur de la zone de contexte n'est pas modifiée.
- « Nombre de séries : clavier numérique » : focus sur « Séries » ; « Répétitions : clavier numérique » : même écran, focus sur « Répétitions » (cellule de 62 × 28, fond `#E3E8FC`, trait bleu de 2 pt).
- Barre du clavier : quatre emplacements égaux de 94,5 pt ((402 − 24) / 4), marges de 12. « ← Précédent » occupe l'emplacement 2, « Suivant → » l'emplacement 3, « Fermer » l'emplacement 4 ; l'emplacement 1 reste vide. Ce quadrillage est celui du bloc de référence et des deux Propositions ; les barres des écrans de format (AMRAP, Progression), déjà développées, ne changent pas.
- Le choix définitif du clavier (iOS ou clavier propre) n'est pas arbitré ; on garde le clavier iOS.
- [Tranché le 03/12/2026 (D-642, Hermann : « Oui, dépliage en place ») : toucher une carte d'exercice la déplie dans la liste, plus de feuille ni de voile ; un second toucher la replie. Champs Séries et Répétitions (ou Durée) ; les autres paramètres restent dans la feuille, ouverte par « Tous les paramètres ». Cartes « à compléter », « à vérifier », à séries variables et membres d'un format : feuille inchangée.] [Remplacé le 03/12/2026 (D-644, ex-D-627 ; Figma `13531:24738`) : la carte déplie le contenu COMPLET de la feuille existante (toute carte d'exercice) ; un format est une carte qui se déplie en place avec ses réglages et ses tableaux, un mouvement se déployant dans la carte (D-645, ex-D-628).]

## Inchangé

Rail et repères : rail `#7A7A80` de 1,33 pt, repères en rond de 9 pt (trait de 2 pt à l'extérieur, fond blanc, même gris). Règles de durée, de tours, de passages, de séries et de prescription. Gestes, appui long et accessibilité des en-têtes.

## 6. Portée des écrans de référence et réutilisation (D-643, 03/12/2026)

Les écrans de Composition du Prototype MVP fixent la structure et les règles nouvelles (§1 à §5) ; ils ne commandent pas de redévelopper ce qui existe. Le composant standard KODJO déjà développé fait foi (carte d'exercice D-617, barre d'actions du clavier, en-têtes de Circuit et de Cycle, tableaux de format, contrôles segmentés, valeur modifiable, bouton primaire, bouton flottant, zone de contexte). Toute différence constatée sur un élément déjà développé est signalée dans le rapport de mission, sans modification. Le contenu des cartes dessinées dans les écrans de format (« 3 séries var. · 10 rép. · 2 côtés », durée estimée à droite) est illustratif ; la carte D-617 fait foi.


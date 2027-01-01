# DSF — Tableau de bord d'un programme (28/12/2026)

Décisions de Hermann du 27 et du 28/12/2026 (D-722, registre, chapitre 07 ; séances manquées : D-721). Écran Figma : « Programme · Suivi — Programme (proposition) » (page « Prototype MVP »). Il remplace, pour l'indicateur Programme, l'écran « Programme · Suivi — Programme ».

Principe : le tableau de bord ne montre que des mesures de séances exécutées, comparées, quand c'est utile, aux séances prévues. Aucune estimation.

## 1. Définitions

- **Séance réalisée** : terminée, partielle ou abandonnée (D-717, définition unique).
- **Séances prévues (N)** : séances prévues par les routines actuellement rattachées au programme, sur toute sa période, chacune une fois (D-717).
- **Séance manquée** : séance d'un créneau passé, non réalisée, dont le délai de rattrapage est écoulé (D-540), et qui n'a pas été remplacée par une séance replanifiée réalisée (D-721). Une séance encore rattrapable n'est pas manquée.
- **Catégories, zones, spécialités d'une séance** : celles de ses mouvements. Une séance compte dans chacune ; les totaux par catégorie ou par zone ne s'additionnent donc pas.
- **Semaine** : semaine du programme (S1 = semaine de son début), du lundi au dimanche.

## 2. Haut de l'écran

- **Titre** « Tableau de bord », bouton retour sans halo blanc.
- **Fond** : dégradé linéaire vertical, de `#EFE8FF` (couleur de contexte des Programmes) tout en haut, derrière la barre d'état et l'en-tête, à `#F4F5F8` (fond de KODJO) à 37 % de la hauteur de l'écran, puis `#F4F5F8` uni. Pas de bandeau de contexte coupé net ; l'en-tête est transparent.
- **Ligne du programme** (cadre blanc, figé avec les tuiles lors du défilement) : nom (18 Semi Bold) suivi d'un chevron ⌄, pastille « S7 / 12 · Phase 2/3 » sur la ligne suivante [28/12/2026, conforme au développement] ; un appui ouvre le menu déroulant natif iOS des programmes en cours (pas de modale) et affiche le tableau de bord du programme choisi. Pastille sans « Phase » pour un programme sans phases.
- **Rangée des quatre tuiles** (figée avec la ligne du programme) ; cet écran est celui de la tuile Programme (sélectionnée). Règles de Hermann du 28/12/2026 :
  - **Programme** : réalisées ÷ N, « 17 / 32 ».
  - **Adhérence** : réalisées ÷ (réalisées + manquées), « 18 / 20 » (sans autre mention) ; une séance encore rattrapable ne compte ni au numérateur ni au dénominateur.
  - **Complètes** : terminées ÷ réalisées (partielles et abandonnées non complètes).
  - **Douleur** (si le suivi de la douleur est actif, D-551) : moyenne des 8 derniers relevés de douleur avant la séance, « 2,4 / 10 » ; flèche : écart, en points, entre la moyenne des 4 derniers et celle des 4 précédents, ↓ vert si la douleur baisse, ↑ orange si elle monte ; pas de flèche s'il y a moins de 2 relevés de chaque côté ; sans relevé, « — / 10 » sans texte dessous.
  - **Ressenti** (à la place de Douleur si le suivi de la douleur est inactif) : moyenne du ressenti des 8 dernières séances réalisées et notées, exprimée par le libellé le plus proche (Très bien … Très mal) ; flèche : moyenne des 4 dernières comparée à celle des 4 précédentes, ↑ vert en hausse, ↓ gris en baisse ; mêmes seuils ; sans ressenti, « — » sans texte dessous.
  - Les 8 séances (ou relevés) sont les colonnes de la carte du programme dans le carrousel (D-717), qui affiche la même moyenne ; la flèche compare la moitié droite des colonnes à la moitié gauche.
  [Remplacé le 28/12/2026 : moyennes de la semaine en cours pour Douleur et Ressenti — les deux écrans ne mesuraient pas la même chose.]

## 3. Synthèse (carte sans titre)

- Deux tuiles : **durée cumulée** et **distance cumulée** des séances réalisées (valeurs 16 Semi Bold, libellés 10 Medium). La tuile distance est masquée si le programme n'a aucune distance mesurée ; la tuile durée prend alors toute la largeur.
- Dans chaque tuile :
  - **mini-histogramme** à droite de la valeur et de son libellé, aligné en haut (pas en dessous) [précisé le 28/12/2026, Hermann] des semaines, de S1 à la semaine en cours (12 dernières au plus), semaine en cours en bleu KODJO, autres en bleu pâle ;
  - **ligne « cette semaine »** : valeur réalisée depuis lundi, puis la variation par rapport à la semaine précédente au même jour (du lundi au même jour de la semaine), en % arrondi : vert si en hausse ou égale, gris si en baisse [28/12/2026 : l'orange reste réservé au manqué] ; sans % si la semaine précédente est à zéro.
- **Frise d'avancement** sur toute la largeur : une case par séance prévue (N cases), dans l'ordre chronologique des créneaux ; bleu si réalisée (y compris faite en avance, ou remplacée par une séance replanifiée réalisée, D-721), orange si manquée, gris sinon (à venir ou encore rattrapable). Les cases contiguës de même couleur forment un seul segment ; les manquées apparaissent à leur place dans le temps [28/12/2026, Hermann : remplace réalisées, puis manquées, puis reste]. Légende : « 18 réalisées · 2 manquées · 36 en fin de programme », en gris, « manquées » en orange [28/12/2026, conforme au développement] ; « · 0 manquée » n'est pas affiché.
- Pas de tuile de répétitions (total non significatif, tous mouvements confondus).

## 4. Cumul à ce jour

[Remplacé le 28/12/2026 (Hermann) : deux colonnes à barres, puis deux petits anneaux avec « Agrandir », remplacés par un seul anneau avec une bascule ; écran Figma de référence « Programme · Suivi — Programme (essai anneaux) ».]

- Une carte : titre « CUMUL À CE JOUR » seul sur sa ligne ; dessous, sur une même ligne, bascule texte **Catégories | Zones** à gauche et **Séances | Durée** à droite (même présentation que dans la Répartition dans le temps).
- **Un anneau** de 110 pt, aligné à gauche, épais (trou central de 30 % du diamètre), sans texte au centre. Chaque catégorie (ou zone) compte la totalité de ses séances réalisées (Séances) ou de leur temps (Durée) ; une séance compte dans chacune de ses catégories et de ses zones ; secteurs proportionnels à la somme de ces parts.
- **Valeur dans le segment** (blanc, 11 Semi Bold) : nombre de séances ou durée courte « 4h10 » ; omise si elle ne tient pas.
- **Légende à droite**, 12 pt, centrée verticalement sur l'anneau : pastille (7 pt), nom, puis le nombre de séances manquées de cette catégorie ou zone entre parenthèses en orange Medium (« Renforcement (1) ») ; valeur alignée à droite en gris. Pas de pourcentage. Ordre : valeur décroissante ; au-delà de six lignes, « Autres ».
- Couleurs : catégories comme dans la Répartition dans le temps ; zones dans une palette propre ; jamais d'orange.

## 5. Séances manquées (D-721)

- Carte « N SÉANCES MANQUÉES », chevron à droite ; un appui sur le titre la replie (titre seul) ou la déplie. Repliée à la première ouverture, puis dans le dernier état choisi. Masquée s'il n'y a aucune séance manquée.
- Une ligne par séance, sans cadre, séparées par un filet : photo 40 (coins 8) alignée à gauche, nom (13 Semi Bold), « N jours de retard » (orange texte) · durée, puis deux actions en toutes lettres (13) : **« Ignorer »** (gris) et **« Replanifier »** (Semi Bold, bleu), qui ouvre Planifier pré-rempli (la séance, le programme, sans répétition). « Ignorer » retire la séance de la liste ; elle reste comptée comme manquée (Hermann, 29/12/2026). Tri : la plus en retard en premier.

## 6. Évolution globale

- En-tête : titre « ÉVOLUTION GLOBALE » seul sur sa ligne ; dessous, la bascule **Séances | Durée** à droite [28/12/2026, Hermann : pas de ligne « Avancement » ni « Temps cumulé », déjà donnés par la tuile Programme et la Synthèse].
- **Mode Séances** : courbe du réalisé cumulé en % de N, semaine par semaine jusqu'à la semaine en cours ; courbe pointillée du prévu cumulé jusqu'à la fin ; mot « prévu » en gris 9 au bout de la ligne pointillée [29/12/2026] ; écart « −N séances » en gris dans le graphique, juste après la fin de la courbe du réalisé, si le réalisé est sous le prévu à cette date, rien sinon ; sans légende, sans repère de semaine en cours [28/12/2026, Hermann].
- **Mode Durée** : courbe des heures cumulées réalisées, sans courbe du prévu.
- Fond : axe des semaines S1 à la dernière semaine du programme ; bandes de phase nommées, la phase en cours légèrement plus marquée ; sans phases, pas de bandes. Teintes neutres, communes à l'Évolution et à la Répartition : bandes `#F9FAFC`, phase en cours `#F0F2FA`, noms de phase `#566173` [28/12/2026, Hermann : les couleurs de phase du programme, demandées le même jour, sont retirées].

## 7. Répartition dans le temps

- En-tête : titre seul sur sa ligne ; dessous, sur une même ligne, bascule texte **Catégories | Zones** à gauche et **Séances | Durée** à droite [28/12/2026 : sans Spécialités ; les deux bascules sur la même ligne, Hermann].
- Histogramme empilé par semaine du réalisé : séances (mode Séances) ou minutes (mode Durée). Axe vertical en nombres seuls ; unité dans la mention sous le graphique (« Séances réalisées par semaine et par catégorie » ou « … , en minutes »).
- Colonnes **alignées sur l'Évolution** : mêmes semaines (S1 à la fin du programme, semaines à venir vides), mêmes bandes et noms de phase, mêmes repères et styles de texte.
- Mention (« Séances réalisées par semaine et par catégorie ») au-dessus de la légende.
- Légende : une pastille par valeur, nom seul [28/12/2026 : totaux retirés, donnés par les anneaux du Cumul].
- Les séances manquées n'y figurent pas.

## 8. Unité Séances / Durée

- Un seul choix pour l'écran : les bascules du Cumul, de l'Évolution et de la Répartition en sont trois accès. Par défaut Séances, puis dernier choix conservé.
- La Synthèse ne change pas de mode.

## 9. Couleurs et textes

- Titres de carte en capitales, gris Medium ; sous-titres de colonne (« Par catégorie », « Par zone ») en noir Semi Bold.
- Bleu KODJO : réalisé. Orange : manqué, et seulement lui ; pour les barres l'orange des graphiques, pour les textes un orange foncé `#B45309`, lisible en petit sur fond blanc [29/12/2026, accessibilité] (une catégorie n'est jamais orange ; Étirements est violet `#8B5CF6`). Gris : à venir.
- Échelle : nom du programme 13 ; chiffres clés 16 Semi Bold ; titres de carte, lignes, options 11 ; légendes, mentions, libellés de tuiles 10 ; axes et repères 9. Action « Replanifier » 13 Semi Bold.

## 10. Écran Adhérence (tuile Adhérence)

Décision de Hermann du 29/12/2026 (D-728). Écran Figma : « Programme · Suivi — Adhérence (proposition) ». But : comprendre pourquoi des séances sont manquées, pour décider de déplacer une routine (jours, heure), de l'alléger, ou d'alléger le programme. Le rattrapage reste dans la carte « Séances manquées » de l'écran Programme.

- Même haut d'écran que le tableau de bord (ligne du programme, quatre tuiles, Adhérence sélectionnée). Mesure unique : le taux (pas de bascule Séances | Durée).
- Ordre des cartes (Hermann, 29/12/2026) : Adhérence par semaine, Par jour de la semaine, Par routine — du général (« suis-je régulier ? ») au détail (où ça coince) ; chaque carte portant sa propre action, l'ordre ne dépend pas des recommandations. [Remplace le 29/12/2026 : « Par routine, Par jour de la semaine, Adhérence par semaine »]
- **Action dans chaque carte** (Hermann, 29/12/2026 ; remplace la carte Suggestion du haut) : une décision par graphique, affichée seulement si le graphique montre un problème, dans un pied de carte lavande clair `#F4F3FF` : ampoule, phrase courte, lien bleu.
  - Par routine : une routine sous 80 % et au moins 2 manquées → « Étirements du soir n'est suivie qu'à 33 %. » → deux liens : **Modifier la séance →** (composition de la séance de cette routine, la plus manquée s'il y en a plusieurs) et **Espacer les séances →** (planification de la routine, ligne Répétition) ; l'utilisateur juge de la cause (séance trop lourde ou rythme trop dense) ; plusieurs routines : la plus basse. [« Alléger la routine → » remplacé le 29/12/2026]
  - Par jour : un jour sous 80 % et au moins 2 manquées ce jour-là → « Dimanche à 33 % : Étirements du soir souvent manquée. » → **Déplacer les séances du dimanche →** (planification de la routine qui a le plus de manquées ce jour-là, ligne Jours dépliée ; plusieurs routines concernées : l'Agenda filtré sur ce jour).
  - Par semaine : les 2 dernières semaines complètes sous 80 % → « L'adhérence baisse depuis 2 semaines. » → **Alléger le programme →** (écran du programme).
  - Sans problème, la carte n'affiche que son graphique.
- **Adhérence par semaine** : une colonne par semaine, alignée sur l'Évolution (mêmes semaines, bandes et noms de phase) ; hauteur = séances prévues de la semaine (100 %) ; réalisées en bleu en bas, puis manquées en orange, puis à venir ou encore rattrapables en gris clair (semaine en cours) ; semaines à venir vides. Axe 0 % et 100 %. Mention : « Séances réalisées, manquées et à venir… », « réalisées » en bleu et « manquées » en orange.
- **Par jour de la semaine** : sept cases L … D ; dans chaque case une jauge verticale remplie au taux (réalisées en bleu en bas, manquées en orange au-dessus), taux dessous (orange sous 80 %) ; sans séance prévue : simple trait gris et « — ».
- **Par routine** : une ligne par routine ayant des séances manquées, du taux le plus bas au plus haut : nom, « r / p séances », taux (orange sous 80 %), barre bleu / orange, chevron ; la ligne entière ouvre la planification de la routine. Les routines à 100 % sont regroupées sur une ligne repliée « N routines suivies à 100 % ⌄ », qui se déplie sur place (mêmes lignes) ; dépliée d'office si toutes les routines sont à 100 % [29/12/2026, Hermann].
- Par jour de la semaine et par routine : cumul depuis le début du programme (pas un filtre de la semaine), dit dans leur mention « … depuis le début du programme ».
- Retirés de l'ancien écran : la répartition dans le temps (déjà dans l'écran Programme) et le choix Volume / Taux.

## 11. Écran Complètes (tuile Complètes)

Décision de Hermann du 31/12/2026 (D-729). Écrans Figma : « Programme · Suivi — Complètes (proposition 3 — visuels) » (présentation de référence), contenu : « … (proposition 2 — causes) », état sous le seuil : « … (proposition 2 — sous le seuil) » ; liste des séances : « Programme · Suivi — Complètes (proposition) ». But : comprendre la nature et les causes des séances non terminées, pour ajuster l'exercice, la séance, le palier ou le rythme, sans culpabiliser : la complétion indique si le programme est calibré, ce n'est pas une note. Une carte = une décision.

**Définitions.** Séance non terminée = partielle (au moins un exercice non terminé, D-379) ou abandonnée. Exercice non terminé = exécution sous 80 % de sa cible (répétitions faites, temps fait, distance), ou passée, ou en cours lors de l'abandon ; les exercices non commencés d'une séance abandonnée ne comptent pas. Charge : charge prévue (la charge réelle n'est pas mesurée). Répétitions faites préremplies avec la cible, corrigées par l'utilisateur.

**Arrêts pour manque de temps.** Raison déclarée « Pas le temps » (D-733) : comptée dans la carte Nature et dans la liste, exclue des cartes Durée de la séance, Progression et Fatigue accumulée (un imprévu n'est pas un échec physique) ; mention « Hors arrêts pour manque de temps ».

**Seuils.**
- Cartes Durée de la séance, Progression et Fatigue accumulée : à partir de 5 séances non terminées (hors manque de temps).
- Carte Tolérance et douleur : dès 1 exercice interrompu désigné douloureux avec une douleur de 6 ou plus (D-723) — signal clinique immédiat ; sinon même seuil de 5.
- Carte Tolérance et douleur affichée par l'exception (sous le seuil) : pas de comparaison ; ligne de l'exercice interrompu (« Accélérations interrompu, désigné douloureux », « Douleur 7 / 10 » en orange foncé), date, routine et statut de la séance dessous, puis l'action.
- Sous le seuil : à la place des cartes non affichées, un seul encart neutre (fond `#F4F5F8`, sans contour, texte gris) : « Peu d'interruptions (2 sur 18). Les tendances apparaîtront si les arrêts se répètent. » Pas de jauge de progression vers le seuil.

**Ressenti des séances arrêtées.** Quand le programme suit la douleur, une séance arrêtée n'a pas de ressenti (D-733) : elle n'entre pas dans la tuile Ressenti ni le carrousel. Sans douleur suivie, elle garde son ressenti.

**Données suivies seulement.** Une ligne dont la donnée n'est pas suivie (douleur, effort) n'apparaît pas, sans message ; carte Tolérance et douleur sans douleur suivie : comparaison sur le ressenti « Mal » ou « Très mal ». Si les arrêts dépassent le seuil et que la douleur n'est pas suivie : ligne « Suivre la douleur pour comprendre ces arrêts → » (options du programme).

**Affichage conditionnel.** Les cartes Nature et Séances non terminées s'affichent toujours ; une carte de piste (Tolérance et douleur, Durée de la séance, Progression, Fatigue accumulée) ne s'affiche que si un écart net déclenche son action ; les pistes sans signal sont regroupées sur une seule ligne grise (« Rien de marquant côté durée et rythme. »).

**Une seule action à la fois.** On ne modifie qu'une variable d'entraînement à la fois. Ordre de priorité fixe des pistes : douleur, progression, durée, rythme. Seule la première carte en alerte porte ses liens d'action, avec une pastille pleine « Priorité » (fond bleu `#0508E5`, texte blanc 11 Semi Bold) alignée à droite sur la ligne du titre de la carte ; les autres cartes en alerte gardent leur constat, suivi en gris de « Priorité : régler d'abord <la douleur | la progression | la durée> », sans lien. Quand une cause en explique une autre, le pied le dit (« Revenir au palier 1 ramène les séances sous 25′. »).

**Fenêtre d'observation.** Quand l'utilisateur applique l'action prioritaire, la carte passe en observation : pastille « En observation » (fond `#EDF3FF`, texte `#2451BE`) à la place de « Priorité » ; pied sans lien : « <Action> le <date>. On observe les 6 prochaines séances avant de proposer autre chose. », puis en gris « Encore N séances ». Les autres cartes en alerte affichent en gris « En attente : observation de la douleur en cours ». Au bout de 2 semaines ou de 6 séances réalisées (le premier atteint), nouvelle analyse : piste résolue → la carte disparaît et la piste suivante dans l'ordre devient prioritaire ; problème persistant → action suivante de la même piste (ex. « Variante plus facile » après « Réduire la cible »). Rien n'est bloqué : l'utilisateur peut toujours modifier sa planification ou ses séances par les écrans habituels. Figma : « Programme · Suivi — Complètes (proposition 3 — action en observation) ».

**Mise en avant.** Une valeur passe en orange (`#B45309`, barre orange) et un pied d'action apparaît seulement si son taux vaut au moins le double de celui de la ligne comparée.

**Présentation** (Hermann, 31/12/2026 : pas une succession de listes ; à chaque donnée sa forme). Chaque carte : son titre, un seul visuel, puis, si la carte montre un problème, le pied lavande (comme l'écran Adhérence) qui réunit la conclusion en une phrase (« 3,5 fois plus d'arrêts quand la douleur dépasse 5 ») et l'action ; sans problème, ni phrase ni pied. Seule la carte Nature, sans action, garde en tête son constat chiffré (« 7 séances non terminées sur 28 ») :
- Nature : frise des séances réalisées (une case par séance, dans l'ordre chronologique : bleu terminée, orange clair `#F3C08A` partielle, orange `#E58C26` abandonnée ; sans repère de semaine ; légende « 21 terminées · 4 partielles · 3 abandonnées ») ; puis, sur une même ligne séparée par un filet : à gauche l'anneau « Raison déclarée » (64 pt, style du Cumul, nombre dans chaque segment, légende à droite ; un vrai tout : un arrêt = une raison) ; à droite « Famille gestuelle · taux d'échec » en barres horizontales triées (nom, « 4 / 12 » en gris, taux en gras, barre) — le taux d'échec de chaque famille ne s'additionne pas, d'où des barres et non un anneau ; 5 familles au plus. Couleurs de l'anneau, ni orange (réservé aux interruptions et alertes) ni gris : Fatigue `#8E5CD9`, Douleur `#D9467A`, Pas le temps `#5B7DB1`, Trop difficile `#1F9E89`, Autre `#8C6A55` ; barres des familles `#2A9DC4`. [Anneau des familles remplacé le 31/12/2026 : il mêlait nombres et taux.]
- Tolérance et douleur : on raisonne en séances (la douleur est notée une fois par séance, D-723 ; un point = une séance ; interrompue = partielle ou abandonnée ; l'exercice n'intervient que dans la ligne des exercices désignés douloureux). Deux zones nettement séparées, chacune sur son fond arrondi : « Douleur de 5 ou moins » (gris `#F4F5F8`) et « Douleur au-dessus de 5 » (`#FDF0E1`, textes orange foncé) ; sur l'abscisse, les graduations 0, 5 et 10 (gris clair) et, entre elles, le libellé de chaque zone : « Douleur ≤ 5 » (gris) et « Douleur > 5 » (orange foncé) ; sans flèche ni autre titre d'axe ; le seuil de 5 est fixe (modèle de suivi de la douleur ; même seuil que D-723), jamais calculé sur les données; pas d'autre titre d'axe ; en haut de chaque zone, centrés : taux en grand « 17 % d'arrêts » (18 Semi Bold), explication « 4 séances interrompues sur 23 » (10 pt) ; dessous, le nuage de points (bleu : terminée ; orange plein `#E58C26` : arrêtée avec la raison « Douleur » ; orange clair `#F3C08A` : arrêtée pour une autre raison ; points de même douleur empilés) ; légende, puis le pied. Les deux taux ne s'additionnent pas : chacun est calculé dans sa zone. **Hausse de la douleur** : une séance dont la douleur après dépasse de 2 points ou plus celle d'avant (même règle que D-723) compte comme alerte même sous 5 ; son point est cerclé d'orange, légende sur deux lignes (10 pt) : « ● Séances terminées  ◎ dont écart de douleur ≥ 2 sur la séance » ; « ● Séances interrompues à cause de la douleur  ● pour une autre raison ». Chaque zone a son propre tracé encadré, une colonne par niveau (0 à 5 ; 6 à 10), graduations sous le tracé, libellé de la zone dessous ; points empilés depuis le bas, au-delà de 6 par colonne « +N » au-dessus. Le graphique place toutes les séances interrompues, quelle que soit leur raison ; les taux d'arrêt de chaque zone portent sur toutes les interruptions ; la phrase du pied précise « N séances arrêtées, dont M pour douleur ».
- Durée de la séance : nuage de points — titre de l'ordonnée au-dessus de l'axe, aligné à gauche : « Moment de l'arrêt » ; titre de l'abscisse centré sous ses graduations : « Durée prévue de la séance » ; graduations 15′, 30′, 45′ ; diagonale pointillée « fin de séance » ; séances terminées en bleu translucide, sur la diagonale ; séances interrompues en orange, au moment de l'arrêt. Points orange alignés à l'horizontale → limite de capacité, repère pointillé orange avec sa valeur (« ≈ 25′ »), action **Raccourcir les séances à 25′ →** ; points orange le long de la diagonale → **Alléger la fin de séance →**. La phrase du pied ne conclut que si la forme est nette.
- Progression : graphique en haltères, une ligne par facteur (« Cible de l'exercice » inchangée → en hausse ; « Charge prévue » inchangée → en hausse ; « Palier » précédent → en cours), classées du plus marqué au moins marqué ; étiquettes des deux situations sous les points, facteur en orange à droite ; mention « Ces facteurs évoluent souvent ensemble : un passage de palier relève la cible, la charge et la durée. » Une seule action, la plus large qui s'applique : **Revenir au palier N →** si la routine a des paliers et que les arrêts suivent un passage ; sinon **Réduire la cible →** de l'exercice le plus concerné. Ailleurs, comparaisons en paire : deux cadres côte à côte (gris : référence ; orange clair : groupe concerné), dans chacun le pourcentage en grand chiffre à gauche et son libellé à droite, centrés verticalement (« 33 % Palier 2 · ×2,5 »).
- Fatigue accumulée : grille du programme, une ligne par semaine (S1…), une colonne par jour (L…D) ; carré bleu séance terminée, orange interrompue, contour orange manque de temps, gris clair sans séance ; légende ; puis comparaison en paire « Au moins un jour de repos · 11 % » / « Séance la veille · 50 % · ×4,5 » ; conclusion « Les arrêts suivent une séance la veille. » La charge des 7 jours n'est pas affichée : la grille et le repos disent mieux la récupération.
- Légendes des cartes Tolérance et douleur, Durée de la séance et Fatigue accumulée : « Séances », puis la pastille et « terminées », puis la pastille et « interrompues » (Fatigue : puis « manque de temps » ; Durée de la séance : « interrompues » suivi, en gris, de « (hors manque de temps) », à la place d'une mention séparée).
- Séances non terminées : les 2 plus récentes, puis « Voir les N séances ».

1. **Nature des interruptions** (toujours) : « N séances non terminées sur R · N partielles · N abandonnées » ; **raison déclarée** (Fatigue, Douleur, Pas le temps, Trop difficile, Autre), nombre et barre ; **par famille gestuelle** : exercices non terminés ÷ exécutions de la famille (« Sprints · 4 / 12 · 33 % »), du plus haut au plus bas, 5 au plus.
2. **Tolérance et douleur** : taux d'arrêt quand la douleur de la séance dépasse 5, contre 5 ou moins (douleur du lendemain si suivie : même comparaison) ; ligne des exercices interrompus désignés douloureux (« Accélérations (2), Fentes (1) »). Pied : « 3,5 fois plus d'arrêts quand la douleur dépasse 5. », puis une entrée par exercice interrompu et désigné douloureux (D-723) dans les séances au-dessus de 5 — dès une seule occurrence (signal clinique immédiat), classés par nombre de séances, 3 au plus puis « Voir les N exercices » : « <Exercice> · <séance> · N séances », dessous deux liens **Réduire la cible →** (routine à paliers : matrice des paliers, palier en cours, ligne de l'exercice ; sinon : paramètres d'exécution de l'exercice dans la composition de la séance) et **Variante plus facile →** (mouvements de la même famille gestuelle ; le mouvement choisi remplace l'exercice dans la composition de la séance). Modifications valables pour les prochaines occurrences (D-536). La ligne séparée « Désignés douloureux » n'existe plus.
3. **Durée de la séance** : moment de l'arrêt selon la durée prévue (tiers et minutes) ; action raccourcir les séances ou alléger la fin de séance.
4. **Progression** : cible de l'exercice (en hausse à partir de +10 % et d'au moins une unité, par rapport à la fois précédente du même exercice, dans son unité), charge prévue en hausse, palier ; facteurs présentés comme liés ; action unique (palier, sinon cible).
5. **Fatigue accumulée** : rang de la séance dans la semaine ; jours de repos avant ; charge des 7 jours précédents (durée, ou effort × durée si suivi) comparée à la moyenne des 4 semaines précédentes. Pas de ratio aigu/chronique ni de zone de risque. Action : **Espacer les séances →** (planification, ligne Répétition).
6. **Séances non terminées** (toujours) : liste détaillée, la plus récente en premier (date et routine, statut, exercice en cause : mouvement · famille · catégorie, fait sur cible et cible du palier précédent, étiquettes : palier, douleur, ressenti (s'il a été saisi), raison déclarée). La ligne ouvre la synthèse de la séance.

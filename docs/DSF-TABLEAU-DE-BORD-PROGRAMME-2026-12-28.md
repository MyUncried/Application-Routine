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

Décision de Hermann du 30/12/2026 (D-729). Écran Figma : « Programme · Suivi — Complètes (proposition) ». But : comprendre pourquoi des séances réalisées ne sont pas terminées (séance trop lourde, exercice qui coince, progression trop rapide), pour ajuster la séance, l'exercice ou le palier. Complètes = terminées ÷ réalisées ; non terminée = partielle (au moins un exercice écourté ou passé, D-379) ou abandonnée.

- Même haut d'écran que le tableau de bord, Complètes sélectionnée ; mesure unique : le taux. Même modèle que l'écran Adhérence (§ 10) : une action par carte, dans un pied lavande `#F4F3FF`, affichée seulement si la carte montre un problème.
- Ordre des cartes : par semaine, par routine, par exercice (du général au détail). Pas de carte par jour (le jour explique une séance manquée, pas une séance interrompue), ni par catégorie ou zone (l'exercice est la cause précise).
- **Séances complètes par semaine** : colonnes alignées sur l'Évolution ; hauteur = séances réalisées de la semaine (100 %) ; terminées en bleu en bas, non terminées (partielles et abandonnées) en orange au-dessus ; semaines sans séance réalisée vides. Mention : « Séances terminées et non terminées (partielles ou abandonnées), sur les séances réalisées de la semaine », « terminées » en bleu et « non terminées » en orange. Action : les 2 dernières semaines complètes sous 80 % → « Les séances sont moins souvent terminées depuis 2 semaines. » → **Alléger le programme →** (écran du programme).
- **Par routine** : une ligne par routine ayant des séances non terminées, du taux le plus bas au plus haut : nom, « t / r séances · N partielles · N abandonnées » (zéro non affiché), taux (orange sous 80 %), barre bleu / orange, chevron vers la planification de la routine ; routines toujours terminées regroupées sur une ligne repliée « N routines toujours terminées ⌄ ». Action : une routine sous 80 % et au moins 2 non terminées (la plus basse) →
  - si ces séances non terminées sont toutes postérieures au dernier passage de palier de la routine : « N séances non terminées depuis le palier 2. » → **Revenir au palier 1 →** (planification de la routine, ligne Paliers : le retour manuel à un palier précédent est toujours possible) et **Modifier la séance →** ;
  - sinon : « N séances non terminées sur R. » → **Modifier la séance →** seul (composition de la séance de la routine ; plusieurs séances : la plus souvent non terminée).
- **Par exercice** : une ligne par exercice ayant au moins une exécution non terminée, du taux le plus bas au plus haut : nom de l'exercice, routine, « écourté N fois · passé N fois · arrêt N fois » (arrêt : la séance a été abandonnée pendant cet exercice ; les exercices non commencés d'une séance abandonnée ne comptent pas), taux d'exécutions terminées, barre ; la ligne ouvre l'exercice dans la composition de sa séance. Au plus 5 lignes. Pas de ligne pour les exercices toujours terminés. Action : un exercice sous 80 % et au moins 2 exécutions non terminées (le plus bas) → « Accélérations n'est terminé que 2 fois sur 4. » → **Ajuster l'exercice →** (ses paramètres dans la séance : baisser la cible, ou le remplacer).
- Par routine et par exercice : cumul depuis le début du programme, dit dans leur mention.
- Seuils (80 %, 2, 2 semaines) en constantes nommées, communes avec l'écran Adhérence.

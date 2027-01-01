# Lot TABLEAU-DE-BORD-COMPLETES — écran Complètes du tableau de bord (31/12/2026)

Classe B (évolution validée). Branche de travail `wt/complètes-20261231`, issue de `integration/fortime-programmes-20261211` (`b85794539`).

## Demande de Hermann (31/12/2026) — elle fait foi

> Tableau de bord — écran Complètes (Hermann, 31/12/2026). Classe B. Règles : DSF-TABLEAU-DE-BORD-PROGRAMME § 11, registre D-729 et D-733 (branche docs/programmes-paliers-reconciliation-20261210). Figma : « Programme · Suivi — Complètes (proposition 3 — visuels) », états « … (proposition 2 — sous le seuil) » et « … (proposition 3 — action en observation) ».
>
> **0. Navigation** — La tuile Complètes sélectionne et affiche l'écran Complètes dans le même écran, comme Adhérence. En-tête et tuiles restent fixes.
>
> **1. Calculs** (fonctions pures, seuils en constantes nommées) — Séance non terminée = partielle ou abandonnée. Exercice non terminé = < 80 % de la cible (répétitions, temps, distance), ou passé, ou en cours lors de l'abandon ; les exercices non commencés sont exclus. « Pas le temps » (D-733) : compté dans Nature et la liste ; exclu de Durée, Progression et Fatigue. Seuil : Durée, Progression et Fatigue à partir de 5 séances non terminées ; Douleur dès 1 exercice interrompu désigné douloureux (D-723) avec une douleur ≥ 6, sinon même seuil ; sous le seuil, un seul encart neutre : « Peu d'interruptions (N sur R). Les tendances apparaîtront si les arrêts se répètent. » Une carte de piste n'apparaît que si un écart net déclenche son action (taux ≥ 2 × référence) ; sinon une ligne grise « Rien de marquant côté … ». Lignes limitées aux données suivies ; sans suivi de la douleur, comparaison sur le ressenti Mal / Très mal.
>
> **2. Cartes, dans l'ordre** — a) Nature (toujours) : « N séances non terminées sur R » ; frise : bleu terminée, `#F3C08A` partielle, `#E58C26` abandonnée ; légende avec les nombres ; une ligne de deux blocs séparés par un filet : anneau « Raison déclarée » (style du Cumul ; Fatigue `#8E5CD9`, Douleur `#D9467A`, Pas le temps `#5B7DB1`, Trop difficile `#1F9E89`, Autre `#8C6A55`) et barres « Famille gestuelle · taux d'échec » `#2A9DC4`, 5 au plus. b) Tolérance et douleur : zones ≤ 5 `#F4F5F8` ; > 5 `#FDF0E1`, textes `#B45309` ; dans chaque zone « 17 % d'arrêts » + « 4 séances interrompues sur 23 » ; nuage de points (bleu terminée, orange interrompue, empilés par niveau) ; axe 0 · Douleur ≤ 5 · 5 · Douleur > 5 · 10 ; douleur après ≥ douleur avant + 2 → anneau orange, légende « douleur +2 pendant la séance » ; pied : une phrase, puis une entrée par exercice désigné, 3 au plus (« Accélérations · Fractionné court · 2 séances »), chacune avec deux liens : « Réduire la cible → » (paliers → matrice des paliers, palier en cours, ligne de l'exercice ; sinon paramètres d'exécution dans la séance) et « Variante plus facile → » (même famille gestuelle, la remplace dans la composition). c) Durée : nuage x = durée prévue 15′…45′, y = moment de l'arrêt ; diagonale pointillée « fin de séance » ; terminées bleu translucide, interrompues orange ; alignement horizontal → repère « ≈ 25′ » et « Raccourcir les séances à 25′ → » ; le long de la diagonale → « Alléger la fin de séance → » ; légende « Séances · terminées · interrompues (hors manque de temps) ». d) Progression : haltères classés par écart — Cible (inchangée → en hausse : +10 % et ≥ 1 unité par rapport à la fois précédente), Charge prévue, Palier (précédent → en cours) ; mention « Ces facteurs évoluent souvent ensemble… » ; une action : « Revenir au palier N → », sinon « Réduire la cible → ». e) Fatigue : grille semaines × jours (bleu terminée, orange interrompue, contour orange manque de temps, gris aucune) ; paire « Au moins un jour de repos · 11 % » / « Séance la veille · 50 % · ×4,5 ». f) Séances non terminées (toujours) : les 2 plus récentes (date · routine et statut ; exercice · famille · catégorie ; fait / cible et cible du palier précédent ; étiquettes palier, douleur, ressenti, raison), puis « Voir les N séances » ; une ligne ouvre la synthèse de la séance.
>
> **3. Une action à la fois** — Ordre douleur > progression > durée > rythme. Seule la première carte en alerte porte ses liens et la pastille « Priorité » (`#0508E5`, blanc) à droite du titre ; les autres : « Priorité : régler d'abord <…> », gris, sans lien. Après application de l'action prioritaire (horodatée) : pastille « En observation » (`#EDF3FF` / `#2451BE`) ; pied « <Action> le <date>. On observe les 6 prochaines séances… » + « Encore N séances » ; les autres : « En attente : observation … en cours ». Nouvelle analyse après 2 semaines ou 6 séances.
>
> **4. Données D-733** (collecte, aucune question pendant l'exécution) — Fenêtre de confirmation d'abandon : « Abandonner » remplacé par Pas le temps · Douleur · Fatigue · Trop difficile · Autre (chacune abandonne et enregistre la raison) ; « Continuer la séance » conservé. Synthèse : pour chaque exercice écourté ou passé, « Pourquoi as-tu écourté <exercice> ? » facultatif, mêmes choix en puces. Option du programme « Effort de la séance » (désactivée par défaut) : roulette 0–10, Foster CR-10, sur l'écran de synthèse, à côté du ressenti. Douleur du lendemain : ne PAS développer.
>
> **PRESERVE** : écran Programme et Adhérence, tuiles, D-540, ressenti et D-724, échelle de douleur et D-723. **FORBIDDEN** : modale nouvelle, ratio aigu/chronique, seuil de douleur calculé.
>
> **Recette iPhone** : tuile Complètes ↔ Programme ; abandon avec raison ; exercice écourté puis raison en synthèse ; < 5 arrêts sans douleur forte → encart neutre ; un arrêt douleur 7 → carte Douleur avec Priorité ; appliquer « Réduire la cible » → carte en observation. « Pas de test de migration, pas de contrôle du rendu. »

(Texte recopié depuis la demande transmise à la session de travail ; mise en forme en paragraphes par point.)

## Synchronisation code / documentation

| Comportement | Classe | Documents |
|---|---|---|
| Écran Complètes (navigation, calculs, cartes, priorité, observation) | B | DSF du tableau de bord § 11 et registre D-729 : annotation d'application **préparée, non appliquée** (`integration-documentaire-main.patch`, `git apply --check` OK sur `docs/programmes-paliers-reconciliation-20261210`) |
| Raison d'un exercice écourté, Effort de la séance (D-733) | B | Contrat d'écran CE-UI-08 (chapitre 13) **appliqué** ; registre D-733 : annotation préparée, non appliquée (même patch) |
| Option « Effort de la séance » de la feuille du programme | B | idem D-733 |
| Tables `execution_stop_reasons`, `execution_exercise_reasons`, `execution_efforts`, `program_completion_actions`, colonne `programs.effort_tracking` (migration 085) | D | — |

## Interprétations techniques (sans décision produit)

- L'appui sur le lien de l'action prioritaire vaut « action appliquée » : horodatage enregistré, puis ouverture de la destination.
- Formes de la carte Durée : arrêts alignés à l'horizontale (écart ≤ 20 % autour de la médiane, au moins 3 points, 2/3 des arrêts) → repère arrondi à 5 minutes ; sinon, arrêts dans le dernier tiers de la séance → « Alléger la fin de séance ».
- Fenêtre d'observation : 6 séances réalisées après l'action, ou 14 jours.
- Ligne « Suivre la douleur pour comprendre ces arrêts → » (DSF § 11, règle citée par la demande) : seuil dépassé et douleur non suivie ; ouvre la feuille du programme.
- L'effort est collecté, non affiché dans Complètes (non demandé).

## À CLARIFIER

[Résolus le 31/12/2026 par les réponses de Hermann — section suivante. Texte d'origine conservé.]

1. **Raison de l'arrêt** : « Arrêter la séance » arrête sans fenêtre de confirmation ; en créer une serait une modale nouvelle (FORBIDDEN). Non réalisé. En attendant, la raison d'une séance est celle du premier exercice écourté (l'exercice en cours lors de l'arrêt reçoit la question en synthèse). Stockage prêt (`execution_stop_reasons`).
2. **Destinations des liens** : matrice des paliers sans présélection du palier ni de la ligne ; composition de la séance sans ouverture directe des paramètres de l'exercice ni catalogue filtré sur la famille.
3. **Ligne de la liste** : aucun écran de synthèse d'une séance passée n'existe ; la ligne ouvre le Calendrier au jour de la séance.

## Réponses de Hermann (31/12/2026) — elles font foi (classe B)

Texte transmis, recopié textuellement :

> - une fenêtre de confirmation avec les choix proposés chacun dans une tuile, en gros, et avec un symbole pour chacun

[Remplacé le 01/01/2027 par la correction de Hermann ci-dessous : plus de fenêtre, choix sur la synthèse d'abandon.]

> - OK pour la version simplifiée, avec deux ajustements :
> 1. « Réduire la cible » : la matrice des paliers s'ouvre sur la colonne du palier en cours (pas besoin d'aller à la ligne de l'exercice).
> 2. « Variante plus facile » est renommé « Changer de mouvement → » : il ouvre la composition de la séance, défilée jusqu'à l'exercice concerné et mis en évidence brièvement. La proposition de mouvements de la même famille est reportée.
> - OK : une ligne ouvre le Calendrier au jour de la séance, avec la séance concernée mise en évidence brièvement (défilement jusqu'à elle si besoin).

Cette réponse lève le FORBIDDEN « modale nouvelle » pour cette seule fenêtre.

Ajout du même lot (Hermann, 31/12/2026) : « Je ne peux ni visualisé les différents écrans ni tester s'il n'y a pas de scénarios et de données de test ». Demande transmise : données de test de l'écran Complètes, uniquement dans la variante de développement, un programme par état (a à g), créés par les services existants, sans modifier ni supprimer de données.

| Comportement | Classe | Documents |
|---|---|---|
| Fenêtre « Arrêter la séance ? » : cinq tuiles à symbole (Pas le temps, Douleur, Fatigue, Trop difficile, Autre), « Continuer la séance » ; raison enregistrée avec l'arrêt, prioritaire sur celle de l'exercice | B | Contrat d'écran CE-UI-08 **appliqué** (puce « Raison de l'arrêt de la séance », ancien texte annoté remplacé) ; DSF § 11 et registre D-733 : annotation **préparée, non appliquée** (patch régénéré) |
| « Réduire la cible » → matrice des paliers sur la colonne du palier en cours | A | Comportement existant de la feuille des paliers (colonne du palier en cours amenée à l'écran et teintée, recette du 18/12/2026) : aucun code ; DSF § 11 : annotation préparée |
| « Changer de mouvement → » (renommage) : composition défilée jusqu'à l'exercice, mise en évidence brève | B | DSF § 11 : annotation préparée ; libellés fr/en (ancien libellé annoté remplacé) |
| Ligne des séances non terminées → Calendrier au jour, séance mise en évidence brièvement | B | DSF § 11 : annotation préparée |
| Mise en évidence brève (voile teinté apparu puis retiré en fondu commun, `RevealHighlight`) | D | Mécanisme commun nouveau (aucun n'existait) : Composition et Agenda |
| Programmes de test Complètes (Profil → Développement, Routine BMAD seulement) | D | Outil de développement, hors produit |

Interprétations techniques :

- Symboles : icônes du projet quand il en existe une (chronomètre, suivi de la douleur, niveau plus difficile), symboles système iOS sinon (batterie faible pour Fatigue, points de suspension pour Autre). Aucun dessin à la main.
- Titre de la fenêtre : « Arrêter la séance ? ». Pendant le compte à rebours initial, l'arrêt efface la séance (recette du 01/12/2026) : pas de fenêtre. For time et EMOM en cours : le chrono continue derrière la fenêtre (comme la feuille des répétitions partielles) ; séance standard : la fenêtre s'ouvre depuis la pause.
- « Changer de mouvement → » enregistre l'action « VARIANT » existante ; le libellé de l'action appliquée devient « Mouvement changé pour … ».
- Mise en évidence : 600 ms d'attente (apparition de l'écran), défilement seulement si l'élément est hors de la zone visible (sous la zone de contexte en Composition), voile bleu léger affiché 1,2 s entre ses fondus (`MOTION_FADE_MS`).
- Données de test : sept programmes de 8 semaines commencés le lundi d'il y a 6 semaines ; séances des semaines écoulées seulement ; mouvements propres aux jeux (« Squat (test) »…, famille gestuelle saisie) ; chaque appui crée de nouveaux exemplaires.

## Correction et réponses de Hermann (01/01/2027) — elles font foi (classe B)

Textes transmis, recopiés textuellement :

> Attention, le nouvel écran de choix est superflu, les options de cause d'arrêt doivent être présentées dans l'écran de synthèse d'abandon… il suffit y remettre les quatre blocs et leur logo à la place.

Remplace la réponse du 31/12/2026 « une fenêtre de confirmation avec les choix proposés chacun dans une tuile, en gros, et avec un symbole pour chacun ».

Réponses aux trois questions du 31/12 :

> les icônes sont ok

> oui c'est ok

(titre « Arrêter la séance ? » — sans objet : la fenêtre disparaît.)

> Pour le troisième n'y point, non le chrono ne doit pas continuer car l'écran ne doit pas exister, les choix doivent être proposés sur l'écran de synthèse d'abandon.

[Réponse « oui » du même jour sur le chrono qui continue — remplacée par cette précision.]

> Cinq causes

> Pour les icônes, mettre une flamme pour "trop difficile" et une jauge remplie au rouge pour la fatigue

| Comportement | Classe | Documents |
|---|---|---|
| « Arrêter la séance » arrête aussitôt (comportement d'avant le 31/12), sans fenêtre ; la synthèse d'abandon propose cinq blocs à symbole, facultatifs, enregistrés avec la séance | B | CE-UI-08 **appliqué** (puce « Raison de l'arrêt de la séance », texte du 31/12 annoté remplacé) ; DSF § 11 et D-733 : annotations **préparées, non appliquées** (patch régénéré sur `origin/docs/programmes-paliers-reconciliation-20261210` @ `03890e96a`, qui contient une précision du 01/01 sur la fenêtre : marquée remplacée dans l'annotation) |
| Symboles : chronomètre et suivi de la douleur (icônes du projet), flamme (Trop difficile) et jauge au maximum teintée du rouge du projet (Fatigue), points de suspension (Autre) — symboles système iOS, aucune icône du projet ne les représentant | B | idem |

Interprétations :

- « à la place » : sur la synthèse d'abandon, les cinq blocs remplacent les questions par exercice « Pourquoi as-tu écourté <exercice> ? » (un arrêt = une raison) ; ces questions restent sur les synthèses terminée et partielle. Intitulé : « Pourquoi as-tu arrêté la séance ? ».
- La feuille des répétitions partielles du For time et de l'EMOM (décisions des 16 et 18/11/2026 : « le chrono continue derrière la modale ») n'est pas la fenêtre des raisons : inchangée.

- Symboles des causes d'arrêt (Hermann, 01/01/2027) : question « on garde la jauge rouge, ou en blanc avec le rouge une fois choisie ? » — réponse : « Il faudrait que chaque symbole soit dans un cadre blanc ce qui résous le problème ». Chaque symbole, de la couleur de la carte (jauge Fatigue : rouge du projet), dans un cadre blanc arrondi, quel que soit l'état du bloc. Présentation (classe D), aucune ligne de cahier.
- Blocs des causes (Hermann, 01/01/2027) : « Mettre le texte à droite du symbole, réduire la hauteur d'autant » — cadre du symbole puis texte sur la même ligne, hauteur réduite (présentation, classe D).
- Cause obligatoire (Hermann, 01/01/2027) : « La cause est obligatoire. » — classe B. Séance arrêtée : « Enregistrer » reste désactivé tant qu'aucune cause n'est choisie (libellé d'accessibilité « Choisissez d’abord pourquoi vous avez arrêté la séance ») ; un nouvel appui sur le bloc choisi le garde. [Facultative, nouvel appui qui retire le choix — remplacé.] Contrat d'écran et patch DSF/registre à annoter de même : préparé, non appliqué pour le DSF et le registre.

## Écran de fin d'une séance arrêtée : ordre et allègement (Hermann, 01/01/2027) — classe B

Texte de Hermann, recopié :

> Écran de fin d'une séance arrêtée : ordre et allègement (Hermann, 01/01/2027).
> 1. « Pourquoi as-tu arrêté la séance ? » en premier, en pastilles compactes sur une ou deux lignes (Pas le temps · Douleur · Fatigue · Trop difficile · Autre), choix unique — à la place des grandes cartes.
> 2. « Comment s'est passée la séance ? » (ressenti) : retiré pour une séance arrêtée.
> 3. « Douleur ressentie » : inchangée, seulement si le programme suit la douleur ; « Quand as-tu eu mal ? » seulement au-dessus de 5 (inchangé).
> 4. « Des commentaires ? » : replié derrière un lien « Ajouter un commentaire ».
> Enregistrer : visible et actif dès qu'une raison est choisie (et la douleur si elle est suivie), pas affiché sinon. 
> PRESERVE : écran de fin d'une séance terminée ou partielle (inchangé), durée réelle, exercices terminés, suppression.

Application :
- Ordre (séance arrêtée) : en-tête, durée, exercices terminés, valeurs ; cause en pastilles ; effort (option, inchangé) ; douleur (option, inchangée) ; lien « Ajouter un commentaire » avec l'appareil photo à sa droite (retenu par Claude : la photo reste accessible sans ouvrir le commentaire). Un appui sur le lien fait apparaître en fondu le champ « Des commentaires ? », qui prend le focus.
- Pastilles : mêmes mesures que les puces « Pourquoi as-tu écourté … ? » ; symbole réduit (13) dans un petit cadre blanc rond (20), conformément à « chaque symbole soit dans un cadre blanc ». Choix unique, obligatoire (un nouvel appui garde le choix).
- Ressenti enregistré vide pour une séance arrêtée : migration 086 (`execution_feedback.feeling` facultatif, table reconstruite, lignes recopiées). Ressenti moyen (tuile, carte, carrousel) : séances sans ressenti écartées ; leur douleur reste lue.
- Enregistrer (séance arrêtée) : absent tant que la cause (et la douleur si suivie, et les exercices de « Quand as-tu eu mal ? » au-dessus de 5) manque ; apparaît en fondu dès que c'est complet.
- PRESERVE vérifié par les tests : synthèse terminée et partielle inchangées (ressenti, questions par exercice, commentaire, Enregistrer grisé avec son libellé).
- À CLARIFIER : écran Complètes, carte Tolérance et douleur sans douleur suivie — la comparaison de repli sur le ressenti Mal/Très mal ne voit plus les séances arrêtées (sans ressenti). Question posée à Hermann.
  [Résolu le 01/01/2027 — Hermann : « Oui je l'accepte ». Sans douleur suivie, les séances arrêtées restent hors de la comparaison Mal / Très mal de la carte Tolérance et douleur. Aucun changement de code.]

## Carte Tolérance et douleur : défauts du graphique (Hermann, 01/01/2027)

> « Tolérance et douleur : liste les problèmes du graphique et corrige les »

- Anneaux « douleur +2 » qui se chevauchaient d'un niveau à l'autre, avec un double contour : pas d'empilement porté à 11, un seul anneau fin (D).
- Les deux nuages n'avaient ni la même hauteur ni la même ligne de base (points collés au titre dans la zone > 5) : hauteur commune aux deux zones (D).
- Pile très haute quand beaucoup de séances ont la même douleur : au-delà de 6, la pile passe sur deux colonnes (D, empilement par niveau conservé).
- Zone > 5 tracée de 6 à 10 alors que l'axe met la limite à 5 : tracée de 5 à 10 (D).
- « Douleur ≤ 5 / > 5 » écrit deux fois (zone et axe) : retiré des zones quand l'axe est affiché, conformément au § 2 b (« axe 0 · Douleur ≤ 5 · 5 · Douleur > 5 · 10 ») — A. Conservé pour le ressenti (pas d'axe).
- Couleurs des points non expliquées : légende « Séances · terminées · interrompues » ajoutée, comme la carte Durée — B (demande de correction de Hermann ci-dessus).
- Double point « 24 déc.. » dans la phrase d'observation : un seul point (A).

### Retour après correction (Hermann, 01/01/2027)

> « la position des points sur l'abscisse ne sont pas être alignée avec une échelle équitablement répartie » ; « on ne comprends pas à quel niveau de douleur est de que chaque colonne appartient »

- Échelle régulière : 11 niveaux (0 à 10) de même largeur sur toute la carte, 6 dans la zone ≤ 5, 5 dans la zone > 5 (zones de largeurs proportionnelles) ; chaque point centré sur la colonne de son niveau — B.
- Graduation 0 à 10 sous chaque colonne, nom de la zone (« Douleur ≤ 5 », « Douleur > 5 ») dessous. [Axe « 0 · Douleur ≤ 5 · 5 · Douleur > 5 · 10 » sous les zones (§ 2 b) — remplacé le 01/01/2027.] — B.
- Ressenti (douleur non suivie) : inchangé, deux moitiés sans graduation.

### Deuxième retour (Hermann, 01/01/2027)

> « les deux points de la colonne 4, ne doivent ils pas être empilés sur une colonne ? » ; « Pour éviter les colonnes trop hautes ne faut il pas écrire +N au bout d'un certain nombre » ; « Remplacer pendant par sur dans la légende »

- Une seule pile par niveau, centrée sur sa colonne. [Deux colonnes au-delà de 6 séances — remplacé.] — B.
- Pile limitée à 6 rangs : au-delà, 5 points puis « +N » (N = séances non dessinées). Séances interrompues puis « douleur +2 » en bas de pile, jamais résumées dans « +N » (choix de présentation) — B.
- Légende : « douleur +2 sur la séance ». [« douleur +2 pendant la séance » (§ 2 b) — remplacé.] — B.

### Légende et couleurs (Hermann, 01/01/2027)

> « Mets à jour le graphique. Pour la légende, sur deux lignes : Séances terminées (bleu) Dont l'écart de douleur est >=2 sur la séance / Séances interrompues à cause le douleur (orange foncé) Pour une autre raison (orange clair) »

- Points interrompus colorés selon la raison de l'arrêt : douleur → orange foncé `#E58C26`, autre raison ou raison inconnue → orange clair `#F3C08A` (couleurs de la frise Nature). — B.
- Anneau « écart de douleur ≥ 2 » réservé aux séances terminées (« Dont » se rapporte aux séances terminées). [Anneau sur toute séance, interrompues comprises — remplacé.] — B.
- Légende sur deux lignes : « ● Séances terminées  ○ Dont l’écart de douleur est ≥ 2 sur la séance » / « ● Séances interrompues à cause de la douleur  ● Pour une autre raison ». [Légende « Séances · terminées · interrompues · douleur +2 sur la séance » — remplacée.] — B.
- Bas de pile : interrompues pour douleur, autres interrompues, terminées avec anneau, puis terminées.

### Légende et pied (Hermann, 01/01/2027, DSF § 11)

> « Carte Tolérance et douleur — légende (Hermann, 01/01/2027, DSF § 11). Sur deux lignes, 10 pt : 1. « ● Séances terminées » (bleu) puis « ◎ dont écart de douleur ≥ 2 sur la séance » (cercle orange) ; 2. « ● Séances interrompues à cause de la douleur » (orange foncé #E58C26) puis « ● pour une autre raison » (orange clair #F3C08A). Points des séances interrompues : orange foncé si la raison déclarée est « Douleur », orange clair sinon. Phrase du pied : ajouter « N séances arrêtées, dont M pour douleur. » Tracé par zone et « +N » inchangés. Pas de test de migration, pas de contrôle du rendu. »
> « Mettre la troisième ligne sur la deuxième ligne »

- Libellés de légende repris mot pour mot ; chaque ligne tenue sur une ligne (texte réduit jusqu'à 75 % si la place manque) — B.
- Pied : « N séances arrêtées, dont M pour douleur. » ajouté après la phrase, singulier pour 1, absent s'il n'y a aucun arrêt dans les zones — B.
- DSF § 11 : mise à jour par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (commit 02ae8a5ba), non reprise ici.

## Cartes d'analyse repliables (Hermann, 01/01/2027, D-729, DSF § 11)

> Écran Complètes — cartes d'analyse repliables (Hermann, 01/01/2027, D-729, DSF § 11). Classe B.
> 1. Les cartes Tolérance et douleur, Durée de la séance, Progression et Fatigue accumulée sont toujours présentes, à leur place. Elles sont dépliées d'office si elles signalent un écart net ou si une action est en observation sur leur piste. Sinon elles sont repliées : titre, chevron vers le bas à droite, verdict sur une ligne grise (ex. « Rien de marquant : les arrêts ne dépendent pas du repos avant la séance. »). Un toucher déplie ou replie la carte ; dépliée, elle montre son graphique et son constat, sans pied d'action ni pastille. L'état n'est pas mémorisé. Supprimer la ligne « Rien de marquant côté … ».
>
> 2. Sous le seuil (moins de 5 séances non terminées) : en tête, l'encart neutre « N séances sur M non terminées. » suivi de « C'est beaucoup, mais trop peu pour en identifier la cause : la comparaison commence à 5. » si N/M ≥ 1/3 et N ≥ 2, sinon de « Trop peu pour en identifier la cause : la comparaison commence à 5. ». Nature et Séances non terminées dépliées ; les quatre analyses repliées avec « Pas encore assez de séances pour comparer », dépliables, sans action. Exception douleur inchangée.
> PRESERVE : contenu des cartes, ordre des cartes, règle de priorité et fenêtre d'observation.
> Recette iPhone : une carte sans signal est repliée et se déplie ; sous le seuil, le constat s'affiche en tête.
> Pas de test de migration, pas de contrôle du rendu.

| Comportement | Classe | Documents |
| --- | --- | --- |
| Quatre analyses toujours présentes, à leur place ; dépliées d'office si alerte ou observation, sinon repliées (titre, chevron, verdict gris) ; toucher = déplier / replier ; dépliée sans signal : graphique + constat, sans pastille ni pied d'action ; état non mémorisé. Ligne « Rien de marquant côté … » supprimée | B | DSF § 11 et registre D-729 déjà mis à jour par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (commits 7d05396da, 9ee06431c) : rien à préparer ici |
| Sous le seuil : encart en tête « N séances sur M non terminées. » + « C’est beaucoup, … » (N/M ≥ 1/3 et N ≥ 2) ou « Trop peu … » ; quatre analyses repliées « Pas encore assez de séances pour comparer », dépliables, sans action ; exception douleur inchangée | B | idem |

- Verdicts des cartes repliées (au-delà du seuil, sans signal) :
  - Tolérance et douleur : « Rien de marquant : les arrêts ne sont pas plus fréquents quand la douleur dépasse 5. » (reprise du constat existant « Les arrêts ne sont pas plus fréquents quand la douleur dépasse 5. ») ; sans suivi de la douleur : « … quand le ressenti est Mal ou Très mal. » (reprise du constat du ressenti).
  - Durée de la séance : « Rien de marquant : les arrêts ne dépendent pas de la durée de la séance. » (aucun constat « sans écart » existant ; formulation sur le modèle de l'exemple).
  - Progression : « Rien de marquant : les arrêts ne suivent pas une hausse de la cible, de la charge ou du palier. » (idem, modèle des constats « Les arrêts suivent … »).
  - Fatigue accumulée : exemple de Hermann, mot pour mot.
- Dépliée sans signal, le constat est le verdict (douleur : suivi de « N séances arrêtées, dont M pour douleur. »).
- Sous le seuil, les calculs des analyses ne sont pas faits (inchangé) : dépliée, la carte affiche seulement « Pas encore assez de séances pour comparer ». [La DSF du 01/01 écrit « dépliables pour voir les points » : non réalisé, signalé à Hermann.]
- Cartes en alerte ou en observation : inchangées (pastille, pied d'action, « Priorité : régler d'abord … »), non repliables.
- L'encart compte toutes les séances non terminées (manque de temps compris), comme l'ancien encart ; le seuil de 5 compte hors manque de temps (inchangé).

## Carte Nature des interruptions (Hermann, 01/01/2027)

> « Graphique nature des interruptions : retirer la phrase sous le titre ; raison déclarées : mettre des pourcentage plutôt que des valeur absolues, la légende de la même taille / grasse que pour les familles gestuelles ; retirer "taux d'échec" ; laisser un peu plus d'espace après la légende de la frise ; la taille de police de titre de graphique est-elle standard parmi les graphiques des différents indicateurs ? »

- Phrase « N séances non terminées sur M » retirée. [§ 2 a « N séances non terminées sur R » — remplacé.] — B.
- Anneau des raisons : pourcentages (part des séances à raison déclarée) à la place des nombres. Légende au style des familles (nom 11 régulier) avec le pourcentage à droite (11 Semi Bold), pour que chaque part reste lisible quand le pourcentage ne tient pas dans son secteur. — B.
- Titre du bloc : « Famille gestuelle ». [« Famille gestuelle · taux d'échec » — remplacé.] — B.
- 8 points de plus entre la légende de la frise et les deux blocs (D).
- Titres de cartes : style commun `cardTitle` (11 Semi Bold, gris, capitales) sur tous les indicateurs — aucun changement.

### Suite (Hermann, 01/01/2027)

> « Retirer le % de la légende. Écrire le % dans l'anneau en plus petit. Réduire le cercle blanc dans l'anneau si besoin » ; « Remplacer "0 partielles" par "0 partiellement terminée" » ; « Le % n'est pas centré dans son segment »

- Légende des raisons : nom seul. [Pourcentage à droite — remplacé.] — B.
- Pourcentages de l'anneau en 8 pt (au lieu de 11), centrés dans l'épaisseur du secteur ; trou central réduit à 20 % du diamètre (au lieu de 30 %) ; un pourcentage qui ne tient pas dans son secteur n'est pas écrit (règle existante de l'anneau). Options propres à cet anneau, anneau du Cumul inchangé (D).
- Légende de la frise : « N partiellement terminée » pour 0 et 1, « N partiellement terminées » au-delà. [« N partielles » — remplacé.] — B.
- Légende de la frise (Hermann, 01/01/2027 : « Écrire "0 partiellement exécutées" ») : « 1 partiellement exécutée », sinon « N partiellement exécutées » (0 au pluriel, comme « 0 abandonnées »). [« partiellement terminée(s) » — remplacé.] — B.

## Carte Fatigue accumulée — semaine type (Hermann, 01/01/2027, DSF § 11)

> Carte Fatigue accumulée — semaine type (Hermann, 01/01/2027, DSF § 11). Classe B.
> Remplacer la grille des semaines (S1…, une ligne par semaine) par une seule rangée L…D :
> - mention « Arrêts sur séances, par jour · 7 dernières semaines » ;
> - jour de séance habituel : pastille ronde 34 pt avec arrêts/séances de ce jour, hors manque de temps (ex. « 3/6 »), fond #EDF0FF et texte #0508E5 ; jour en alerte (lendemain de séance, taux le plus élevé) : fond #FCE3C8, contour #E58C26, texte #B45309 ;
> - jour sans séance : point gris #DCDFE6 de 6 pt ;
> - deux jours de séance consécutifs reliés par une bande #FDF1E4 derrière leurs pastilles, « lendemain de séance » en #B45309 sous le second ;
> - conclusion nommant le jour : « Les arrêts tombent le <jour>, lendemain de la séance du <jour>. »
> Supprimer la légende terminées / interrompues / manque de temps de cette carte. Paire 11 % / 50 % et action inchangées.
> Pas de test de migration, pas de contrôle du rendu.

Classe B. Réalisation :

- Fenêtre : les 7 dernières semaines du programme (semaines max(1, S−6) à S, S = semaine en cours), comptées depuis le lundi de la semaine de début. Séances « Pas le temps » exclues (D-733), comme la paire de taux.
- **Jour de séance habituel** : jour de la semaine où au moins une séance réalisée (hors manque de temps) tombe dans la fenêtre. Pastille « arrêts/séances » de ce jour.
- **Lendemain de séance** : jour habituel dont la veille, dans la rangée L…D, est aussi un jour habituel (pas de lien dimanche → lundi, la rangée commence le lundi). Bande derrière les deux pastilles, « lendemain de séance » sous le second.
- **Jour en alerte** : parmi les lendemains de séance ayant au moins un arrêt, le taux arrêts/séances le plus élevé (à égalité : le plus d'arrêts, puis le premier de la semaine) ; un seul, et seulement quand la carte est en alerte.
- Conclusion (pied, carte en alerte avec un jour en alerte) : « Les arrêts tombent le <jour>, lendemain de la séance du <jour>. » Sinon la phrase existante « Les arrêts suivent une séance la veille. » reste ; verdict de la carte repliée inchangé.
- PRESERVE : paire « Au moins un jour de repos » / « Séance la veille » (× ratio), action « Espacer les séances → », règle d'alerte, priorité, observation.
- Supprimé : grille S1… et légende terminées / interrompues / manque de temps de cette carte. [Remplacé le 01/01/2027.]
- DSF § 11 : déjà intégrée par l'autre session sur `docs/programmes-paliers-reconciliation-20261210` (commit 136c08945) ; aucun patch préparé ici.

### Semaine type — réponses (Hermann, 01/01/2027)

> « lendemain de séance sur deux ligne c'est ok » ; « lundi à connecter au dimanche »

- « lendemain de séance » sur deux lignes : conservé.
- Le lundi est le lendemain de séance du dimanche : bande coupée aux deux bords de la rangée (après le dimanche, avant le lundi), conclusion « … le lundi, lendemain de la séance du dimanche. ». [Pas de lien dimanche → lundi — remplacé.] — B.

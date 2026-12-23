# 2026-12-23 — FIGMA-HISTORIQUE-AGENDA-CARTES

## Identifiant et objectif
Dessiner dans Figma les listes de l'Historique et de l'Agenda (D-714), à partir de la proposition V2 fournie par Hermann.
Demande du 23/12/2026 (verbatim) : « Prendre la V2, et ajouter comme pour la proposition initiale un trait de séparation permettant d'écrire si besoin la date réelle d'exécution pour l'historique . Je suis ouverts aux recommandations ».

## Branche et commit de départ
`claude/zealous-feynman-kv9ge9` @ `a8f26fe`.

## Périmètre
- Demandé : deux écrans Figma, Historique et Agenda.
- Traité : deux écrans et leurs composants. Aucun écran existant modifié, aucun fichier applicatif modifié.

## Modifications réalisées (Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page Prototype MVP)
- « P-Calendrier — Historique (proposition) » : `15714:28800`.
- « P-Calendrier — Agenda (proposition) » : `15714:29221`.
- Composants, planche `15714:28347` (section Hors écrans) : État de séance (six états D-599), Ligne de séance, Pied de carte, Carte de séance, Carte de parcours.

## Constats
- La V2 est proche de la carte du catalogue des séances (D-602) : vignette 64, trois lignes, icône ronde. La carte en reprend les réglages.
- D-714 prévoit « mêmes cartes » et « aucun nouvel écran Figma » : la présente proposition fait évoluer cette présentation minimale.
- Dans l'Historique, la date réelle est déjà l'en-tête du jour ; le pied y porte donc la date prévue (D-714, « prévue le »). La date réelle est au pied dans l'Agenda (« faite le »).

## À clarifier (classe C, aucun document normatif modifié)
1. Lecture du pied de l'Historique ci-dessus.
2. Heure affichée dans l'Agenda pour une séance faite en avance : prévue (maquette) ; le code de `feat/historique-agenda-d714-20261223` affiche l'heure réelle.
3. Historique du plus récent au plus ancien.
4. Bouton flottant absent de l'Historique.
5. « Hors planification » en toutes lettres au pied, à la place de l'astérisque (D-560).
6. Cadre de gauche teinté et chevron absents (V2) : gestes « modifier le créneau » et « déplier » à replacer.
7. Largeur des onglets selon leur texte ; points des jours à la couleur de l'état ; séance faite en avance atténuée dans l'Agenda.

## Preuves et tests
Captures Figma des deux écrans et de la planche relues. Aucun test applicatif applicable.

## Hypothèses non démontrées
Noms, heures et zones des séances sont des exemples. Les vignettes sont les cinq photos déjà présentes dans le fichier ; elles ne correspondent pas aux mouvements nommés.

## Non traité, hors périmètre
Code, registre (D-714 non présent sur cette branche), actions glissées, vue filtrée, états vides.

## Vérifications restant sur appareil réel
Lisibilité des quatre onglets et de la carte sur iPhone, après développement.

## Fichiers modifiés, commit final, état Git
Ce rapport seul. Le commit est celui qui le contient ; hash et état Git donnés au compte rendu.

## Complément du 23/12/2026 — navigation semaine / jour
Demande de Hermann (verbatim) : « Reprend la présentation de la navigation semaine / jour de la proposition initiale ».
- Appliqué aux deux écrans : « Semaine du 21 au 27 déc. » entre deux flèches, filet, sept jours sur toute la largeur, filet. Jour sélectionné sur fond clair (vert dans l'Historique, blanc dans l'Agenda).
- Conséquences : mois et doubles flèches de mois retirés, points des jours retirés (le point « points des jours » du § À clarifier, 7, devient sans objet).
- Conservés, absents ou différents dans la proposition initiale : bouton « Aujourd'hui », entonnoir, fond lilas de la zone de contexte.
- Diverge de D-538 / D-555 (rangée et ligne du mois) : proposition, aucun document normatif modifié. À clarifier : saut de mois en mois ; extension éventuelle au Plan.
- Preuve : captures Figma relues. Aucun test applicatif applicable.

## Complément du 23/12/2026 — points des jours
Demande de Hermann (verbatim) : « ReMets les points sous les jours de la semaine ». Points remis sur les deux écrans, un par séance ; remplace « points des jours retirés » ci-dessus. Couleur de l'état de la séance : proposition, à clarifier. Aucun test applicatif applicable.

## Complément du 23/12/2026 — durée sans horloge
Demande de Hermann (verbatim) : « La combinaison d'une heure (10h42) et d'une durée (5') rend l'icône d'horloge redondante. Écrire simplement 10h42 · 5 min (ou 10h42 · 5') est plus fluide à lire ».
- Icône retirée du composant « Calendrier / Ligne de séance » (`15714:28376`), donc de toutes les cartes des deux écrans.
- Durées écrites « 5 min », « 2 min 09 » (choix parmi les deux formes proposées).
- À clarifier : le catalogue des séances garde l'icône et la forme « 6’ » (D-602), non modifié. Aucun test applicatif applicable.

## Complément du 23/12/2026 — étiquette retirée
Demande de Hermann (verbatim) : « Retire l'information de l'étiquette ».
- Lecture retenue : étiquette = spécialité (« Kiné », « Hyrox », « Cardio »), nom du calque « Classement — Étiquette et catégories » des cartes du catalogue. La troisième ligne ne porte plus que les zones corporelles.
- Propriété du composant `15714:28376` renommée « Zones corporelles ».
- Diverge du DSF Agenda § 5 (ligne 2 « Spécialité · zones corporelles ») : proposition, aucun document normatif modifié. Aucun test applicatif applicable.

## Complément du 23/12/2026 — espacements, trait retiré
Demandes de Hermann (verbatim) : « Passer le padding externe de la carte à 14 px et l'espace entre la photo et le texte à 12 px • Ajouter 4 px d'espacement entre le titre en gras et la ligne d'heure/durée, et garder la 3e ligne dans un gris légèrement plus doux (#64748B) » ; puis « Retire la séparation horizontale ».
- Marge intérieure 14, photo-texte 12, titre-heure 7 (3 + 4), troisième ligne #64748B (valeur directe, aucune variable de couleur existante).
- Trait retiré des cartes ; la mention reste dessous. Remplace la demande initiale du trait de séparation. Lecture retenue : le trait des cartes, pas les filets de la navigation.
- Hauteurs : carte 93, avec mention 118, parcours 226 (72, 104, 206 auparavant) : moins de séances visibles par écran.
- Preuve : mesures et captures Figma relues. Aucun test applicatif applicable.

## Complément du 23/12/2026 — rail du parcours
Demande de Hermann (verbatim) : « Fais descendre la ligne verticale du parcours jusqu'au milieu de la dernière photo, mets un petit cercle gris sur le rail au niveau du milieu de chaque photo ».
- Composant « Carte de parcours » (`15714:28421`) : rail jusqu'au milieu de la dernière photo, cercle gris de 8 px au milieu de chaque photo. Repris par les deux écrans. Aucun test applicatif applicable.

## Complément du 23/12/2026 — centrage des icônes d'état
Demande de Hermann (verbatim) : « Bien centrer verticalement l'icône du statut avec sa photo ».
- Mesure sur les dix lignes des deux écrans : écart entre le centre de l'icône et celui de la photo = 0,00 px avant toute correction.
- Corrigé : coche « Complétée » 0,5 px trop basse dans son disque ; ombre du bouton de lecture rognée dans la carte de parcours.
- À confirmer par Hermann : l'écart perçu est-il celui-là ? Aucun test applicatif applicable.

## Complément du 23/12/2026 — rail jusqu'au cercle du parcours
Demande de Hermann (verbatim) : « Faire remonter le rail sur le cercle du parcours ». Rail du composant `15714:28421` prolongé vers le haut jusqu'au bord du cercle Ⓟ. Aucun test applicatif applicable.

## Complément du 23/12/2026 — programme en bas de carte
Demande de Hermann (résumé fidèle) : séance d'un programme faite à l'heure → icône et nom du programme, phase possible ; faite en avance → « Prépa Hyrox · Prévue le jeu. 24 déc. à 8h00 » sur une seule ligne, date abrégée si le nom est long ; hors programme → « Prévue le… », ou rien si faite comme prévu ; hors planification → « Hors planification » en gris doux.
- Composant « Pied de carte » (`15714:28394`) : icône calendrier KODJO 14 px, programme, séparateur, mention, chacun affichable. Mentions en #64748B.
- Planche des six cas : `15744:28825`. Écrans : Push press (les deux), Cardio léger (Agenda), carte « Force du bas du corps » ajoutée à la veille dans l'Historique.
- Choix de Claude : date abrégée plutôt que badge (l'icône d'état occupe la droite) ; phase affichée seulement sans mention de date ; nom tronqué en dernier recours, jamais la date ; même règle appliquée à l'Agenda.
- À clarifier : séance faite le jour prévu à une autre heure ; séance rattrapée après la date prévue. Aucun document normatif modifié. Aucun test applicatif applicable.

## Complément du 23/12/2026 — position de l'icône d'état
Demande de Hermann (verbatim) : « Centre le symbole du statut entre La deuxième et la troisième ligne ». Remplace le centrage sur la photo. Appliqué au composant « Ligne de séance » (`15714:28376`), donc à toutes les cartes et aux séances de parcours. Aucun test applicatif applicable.

Précision de Hermann (verbatim) : « Seulement pour le parcours ». Icône entre les lignes 2 et 3 dans les cartes de parcours (`15714:28421`) ; centrée sur la photo sur les cartes simples.

Précision de Hermann (verbatim) : « Pour les autres, une seule carte, centre le sur la carte B ». Cartes simples : icône centrée verticalement sur toute la carte (composant `15714:28398`). Suite : développement, voir `2026-12-23_HISTORIQUE-AGENDA-CARTES-DEVELOPPEMENT.md`.

# Conception de synthèse — Médias pendant l’Exécution

Date de conception : 25 septembre 2026  
Baseline documentaire de départ : `main@5be88b695771566459fdcba61441cfeae7bce284`  
Décision : **D-203**  
Statut fonctionnel : **conception validée**  
Statut produit : **consultation des médias pendant l’Exécution incluse au MVP**, pour les états représentés par `4997:6113` et `5009:6069`. L’ajout/import dans l’éditeur reste hors périmètre de D-203.

## 1. Objet

Permettre à l’utilisateur de consulter les images et vidéos associées à l’Exercice en cours sans perdre le contexte ni le contrôle de l’Exécution.

Cette évolution introduit une carte d’Exécution à deux faces :
- **face Information** : informations d’Exécution ;
- **face Média** : média de l’Exercice.

La consultation du média ne suspend pas l’Exécution et ne modifie pas le Plan d’Exécution.

## 2. Évidences Figma

Figma courant — page `Prototype MVP` (`510:101`) :
- `4997:6113` — **Exécution d'un exercice — Initial — Bascule basse (média) avec Cercle** ;
- `5588:4363` — **Exécution d'un exercice — Initial — Bascule haute avec média** ;
- `5009:6069` — **Exécution d'un exercice — Média plein écran** ;
- `5021:5994` — **Exécution d'un exercice — Initial - Cercle avec Texte** ;
- `5581:4257` — **Exécution d'un exercice — Démarré —  Bascule haute avec texte** ;

Ces frames matérialisent les états visuels. Les règles fonctionnelles ci-dessous proviennent des décisions de conception validées ; un détail purement graphique de Figma n’est pas transformé en règle métier.

## 3. Bascule Information / Média

- Le bouton de changement de face est placé en haut à droite de la carte concernée. [Remplacé le 26/11/2026, D-611 : plus de bouton de changement de face ; la permutation se fait par glissé horizontal.]
- Son icône représente un **changement de face**. [Remplacé le 26/11/2026, D-611 (2) : plus de bouton de changement de face ; la permutation se fait par glissé horizontal.]
- Le bouton n’est affiché que si l’Exercice possède au moins un média. [Remplacé le 26/11/2026, D-611 (2) : plus de bouton de changement de face ; la permutation se fait par glissé horizontal.]
- L’appui déclenche un **retournement 3D horizontal**. [Remplacé le 02/12/2026, décision de Hermann (annotation de D-611) : « glissement horizontal qui suit le doigt, pas de retournement 3D ».]
- Information → Média et Média → Information utilisent des sens de rotation opposés. [Remplacé le 02/12/2026, décision de Hermann (annotation de D-611) : « glissement horizontal qui suit le doigt, pas de retournement 3D ».]
- Le changement de face s’effectue uniquement avec ce bouton ; le swipe horizontal n’est pas utilisé pour retourner la carte. [Remplacé le 26/11/2026, D-611 : un glissé horizontal sur la zone concernée change de vue (cadran ↔ gros chiffres en haut ; infos ↔ média en bas) ; les boutons de bascule restent.] [Précisé le 02/12/2026 : aucun bouton de bascule ne reste (D-611 (2)) ; la vue suit le doigt pendant le glissé, à gauche comme à droite. La permutation de la zone du haut est hors du lot du 02/12/2026.] [Précisé le 03/12/2026, recette du lot 39 (me-glisse b, Hermann : « Une seule photo, mais le glissé droit passe de la photo à l’information, à la photo, etc. ») : les deux vues sont deux pages côte à côte, Information à gauche, Média à droite ; glisser vers la gauche passe d’Information à Média, vers la droite de Média à Information ; dans l’autre sens, rien ne bouge. Recette me-glisse c (« L’image doit prendre au maximum la surface du cadre gris ») : la vue Média occupe toute la zone, image entière, ratio conservé.]
- Le bouton reste visible sur la face Média, au même emplacement fonctionnel. [Remplacé le 26/11/2026, D-611 (2) : plus de bouton de changement de face ; la permutation se fait par glissé horizontal.]
- Les deux faces occupent la même zone et leur bascule ne doit pas déplacer le reste de l’écran.

## 4. Mémoire de l’état pendant une séance

La mémorisation est limitée à la séance d’Exécution courante :
- pour chaque Exercice déjà affiché, KODJO mémorise la dernière face utilisée ; [Remplacé le 03/12/2026, remarque c de la recette du lot 39, décision de Hermann (classe B) : « lorsqu’on sélectionne le mode photo pour un exercice d’une séance, les exercices suivants doivent se dérouler avec le mode photo aussi. Et inversement avec le mode information. » La face (Information ou Média) est celle de la séance : la dernière face choisie s’applique aux Exercices suivants qui ont un média ; un Exercice sans média reste sur Information ; une nouvelle séance commence sur Information.]
- si la dernière face était Média, KODJO mémorise également le média courant ; [Précisé le 03/12/2026 (remarque c) : le média courant reste mémorisé par Exercice.]
- lorsqu’on revient sur cet Exercice dans la même séance, ces deux états sont restaurés ; [Précisé le 03/12/2026 (remarque c) : au retour, le média courant de l’Exercice est restauré ; la face affichée est celle de la séance.]
- entre deux séances, l’état est réinitialisé : la face Information est affichée par défaut.

Cet état est transitoire et ne constitue pas une préférence utilisateur persistante.

## 5. Galerie média

- Les médias sont présentés dans **l’ordre exact défini dans la galerie de l’Exercice**, sans réordonnancement par type.
- Un seul média est visible à la fois.
- Le passage au média précédent ou suivant se fait par **swipe horizontal simple, de type Tinder**. [Remplacé le 26/11/2026, D-611 : le glissé horizontal change de vue, jamais de média ; le changement de média se fait avec les flèches gauche/droite.]
- Un geste ne change que d’un seul média.
- Des indicateurs de pagination discrets signalent le nombre de médias et la position courante.
- La galerie n’est pas circulaire.
- Au premier ou au dernier média, un swipe au-delà de la borne produit un léger effet de résistance puis revient sur le même média. [Remplacé le 26/11/2026, D-611 : à la borne, la flèche correspondante est inactive.]
- Image et vidéo sont affichées intégralement en conservant leur ratio ; aucun recadrage ne doit couper le contenu. Des marges sont admises.

## 6. Vidéo

- Une vidéo ne démarre jamais automatiquement lorsqu’elle apparaît dans la galerie.
- Elle présente un état fixe / poster avant lecture.
- La lecture démarre uniquement après une action explicite de l’utilisateur.
- La vidéo se lit directement dans la face Média. Un bouton Lecture central est affiché avant démarrage ; dès que la lecture commence, ce bouton central disparaît afin de ne pas masquer la vidéo.
- Le son de la vidéo est actif par défaut.
- L’Exécution continue normalement pendant la lecture : chrono, progression, transitions, Série et Tour ne sont pas suspendus.
- Lors d’une annonce vocale KODJO, le volume de la vidéo est temporairement abaissé puis restauré après l’annonce.
- Si l’utilisateur retourne sur la face Information pendant la lecture, la vidéo est mise en pause. Un retour immédiat sur la face Média, sans avoir quitté l’Exercice, permet de reprendre la lecture.
- Si l’utilisateur quitte l’Exercice puis y revient plus tard dans la même séance, la face et le média sont restaurés mais la vidéo ne redémarre pas automatiquement ; une nouvelle action Lecture est requise.
- Un changement de média (flèche ; [swipe remplacé le 26/11/2026, D-611]) met en pause la vidéo en cours ; le média atteint ne démarre pas automatiquement.

## 7. Plein écran média

Le média reste affiché à la taille du demi-écran tant que l’utilisateur n’appuie pas sur le bouton d’extension (coin bas droit du média) ; ce bouton ouvre le mode plein écran. [Remplace le 26/11/2026 : « Un appui simple sur le média ouvre le mode plein écran. »]

Règles :
- images et vidéos peuvent être affichées en plein écran ;
- le média reste affiché intégralement, ratio conservé ;
- l’orientation suit l’appareil et peut passer en paysage si l’utilisateur le tourne ;
- la rotation n’est pas forcée ;
- fermer le plein écran revient à la face Média sur le même média ;
- pour une vidéo, les contrôles plein écran sont limités à **Lecture/Pause**, **barre de progression** et **Fermer** ; [Précisé le 03/12/2026, recette du lot 39 (me-plein-ecran g, h, i), citations de Hermann : « on ne peut pas revenir en arrière de la vidéo ou en avance, en déplaçant la barre horizontale de progression » → la barre de progression se déplace au doigt et positionne la vidéo ; « appuyer sur la vidéo devrait l’arrêter, appuyer de nouveau devrait la relancer » → toucher la vidéo équivaut à Lecture/Pause ; « lorsque la vidéo va au bout, on ne peut pas la relancer sans quitter la vidéo et revenir » → arrivée au bout, Lecture repart du début (aussi en demi-écran).]
- les flèches gauche/droite de changement de média sont présentes en plein écran, avec les mêmes règles qu’en demi-écran (un média par appui, ordre de la galerie, non circulaire, flèche inactive à la borne) ;
- l’Exécution continue pendant le plein écran.
- une vidéo en cours de lecture continue sans coupure à l’ouverture du plein écran et garde son état (lecture ou pause) à la fermeture ; une vidéo à l’arrêt le reste (D-627, 02/12/2026).
- [Précisé le 02/12/2026, décision de Hermann (annotation de D-627)] le plein écran est un écran KODJO plein écran, fond `#0A0A0C`, qui contient le lecteur natif (le même lecteur que la zone du bas) pour lui superposer le cadre flottant. Rendu (Figma `5009:6069`, sans règle nouvelle) : « Fermer » est le bouton de réduction, à l’emplacement du bouton d’extension.
- [Précisé le 03/12/2026, recette du lot 39 (me-plein-ecran a, c, d), conformité à la décision ci-dessus] citations de Hermann : « cadre flottant : il n’est pas flottant, mais au dessus du média » ; « la vidéo n’est pas en plein écran » ; « les boutons annonce vocale et bip doivent être décalés vers les bords ». Le média occupe tout l’écran (ratio conservé, marges sur le fond `#0A0A0C`) ; le cadre flottant et la barre média sont superposés au média ; dans le cadre flottant, Son et Voix sont aux bords, les autres commandes groupées au centre. La rotation suivie (D-627) n’est pas encore réalisée : l’application est déclarée en portrait (`app.json`) et la rotation demande `expo-screen-orientation` et une nouvelle version installée (rapport `2026-12-03_EXEC-MEDIA-RECETTE-LOT39-CORRECTIONS`).

## 8. Cadre flottant d’Exécution en plein écran

Le plein écran affiche un cadre flottant superposé au média afin de conserver le suivi et le contrôle de l’Exécution.

Il présente au minimum :
- nom de l’Exercice ;
- côté courant lorsqu’il est applicable, suivi de la phase courante séparée par un point centré (ex. « Côté droit · Contracter ») ;
- chrono courant ;
- Série courante / total ;
- Tour courant / total ;
- commandes principales d’Exécution visibles dans le modèle Figma ;
- commandes son / vocal de l’Exécution.

Le cadre flottant et les contrôles du lecteur média sont deux couches fonctionnelles distinctes :
- le cadre flottant pilote et renseigne l’Exécution ;
- la barre média pilote uniquement la consultation du média.

## 9. Fin d’Exercice et transitions

Si l’Exercice courant se termine alors que la face Média ou le plein écran est actif :
- le média de l’Exercice terminé est fermé ;
- le mode plein écran est fermé le cas échéant ;
- le moteur poursuit sa transition normale vers l’étape suivante ;
- aucun média de l’Exercice précédent ne reste affiché.

## 10. Média indisponible

Si un média référencé ne peut pas être chargé ou lu :
- la face Média reste disponible ;
- un état d’erreur discret est affiché à la place du média concerné ;
- l’Exécution continue ;
- la navigation vers les autres médias reste disponible ;
- KODJO ne masque pas silencieusement le média défaillant et ne force pas le retour à la face Information.

## 11. Modèle fonctionnel et données

L’évolution s’appuie sur la collection ordonnée de médias associée à l’Exercice.

Elle ajoute uniquement un **état d’interface transitoire de l’Exécution** :
- face courante ;
- index du média courant ;
- état de lecture de la vidéo courante.

La face et l’index sont mémorisés pendant la séance courante uniquement. Ils ne sont pas persistés comme préférence durable et ne modifient ni les Instantanés d’Exécution ni les résultats historiques.

## 12. Contraintes techniques attendues

Sans imposer une bibliothèque particulière, l’implémentation devra garantir :
- lecture image/vidéo locale compatible avec l’architecture média existante ;
- conservation de l’ordre des médias ;
- animation 3D de bascule sans effet sur le moteur ; [Remplacé le 02/12/2026, décision de Hermann (annotation de D-611) : « glissement horizontal qui suit le doigt, pas de retournement 3D ». Glissement sans effet sur le moteur.]
- état de galerie borné et déterministe ;
- pause/reprise vidéo conforme aux transitions d’interface ;
- audio ducking pendant les annonces vocales KODJO ;
- plein écran avec rotation autorisée ;
- cadre flottant alimenté par l’état courant du moteur d’Exécution ;
- fermeture automatique du plein écran lors du changement d’Exercice.

## 13. Périmètre produit

La consultation de plusieurs médias déjà associés à un Exercice pendant l’Exécution fait partie du MVP, conformément à D-203. La conception ne définit pas leur ajout/import dans l’éditeur ni les détails de stockage, qui restent gouvernés par D-066/D-068.

L’affectation à une tranche de réalisation reste distincte du périmètre MVP confirmé ; aucun nouveau mécanisme d’acquisition n’est implicitement activé.

## 14. Critères de validation fonctionnelle

La conception est satisfaite lorsque :
1. aucun bouton de bascule n’apparaît sans média ; [Précisé le 02/12/2026 : plus aucun bouton de bascule (D-611 (2)) ; sans média, la zone du bas n’a ni geste ni vue média.]
2. la face Information est l’état initial d’une nouvelle séance ;
3. face et média courant sont mémorisés uniquement pendant la séance ;
4. [remplacé le 26/11/2026, D-611] la flèche change exactement d’un média ;
5. l’ordre de galerie est respecté ;
6. les bornes ne bouclent pas ;
7. une vidéo n’autodémarre jamais ;
8. le retour Information met une vidéo en pause ;
9. les annonces vocales restent intelligibles grâce à la baisse temporaire du volume vidéo ;
10. le plein écran conserve l’Exécution active et affiche le cadre flottant ;
11. la fin de l’Exercice ferme le média de l’Exercice terminé ;
12. un média défaillant n’interrompt ni l’Exécution ni la navigation vers les autres médias.


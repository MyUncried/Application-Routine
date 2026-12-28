# Mouvement — création et modification : périmètre documentaire


> **Recette A/B du 27/10/2026 (Hermann).** F07 : depuis le Catalogue des Mouvements, une fiche existante s'ouvre directement en édition (plus de consultation préalable ni de crayon ; brouillon, abandon et dialogues C03 conservés ; archivé : consultation seule ; lecture seule depuis une Séance inchangée). F01/F02 : média prolongé derrière la zone de contexte sans bande blanche, zone média fixe au défilement, gabarit toujours présent. F03–F05 : « Description du mouvement » et « Phases du mouvement (pour minuter l'exécution) » en 11, mêmes marges ; phases en liste d'étapes textuelles, sans durée [31/10/2026, A.2b : une durée facultative par phase s'y ajoute, décision de Hermann du 30/10 — voir §2]. F06 (MVT-09) : libellé de phase limité à 20 points de code (`WORK_PHASE_LIMITS.labelMaxLength`). A01 : marges de 16. Catalogue : carte selon `Carte — Mouvement` (deux premières étapes de description), « Ajouter un niveau » remplace « Créer une variante », réordonnancement par appui long dans une pile déployée, glissé réservé aux piles déployées. Détail : chapitre 07, « Recette A/B du 27/10/2026 ».
> **C08 — actualisation du 28/10/2026.** La [composition des familles depuis le catalogue](DSF-FAMILLES-CATALOGUE-MOUVEMENTS-2026-10-28.md), règles A à E et CE-MVT-03, est désormais définie : rattacher, détacher et dissoudre une famille par geste. Les mentions antérieures « C08 différé » restent historiques pour ces opérations ; elles ne sont plus une restriction active. La suppression définitive d'un mouvement reste distincte et n'est pas clôturée par ce lot.

Date : 27 octobre 2026. Statut : référence cible du lot documentaire demandé par Hermann ; aucun développement produit ni modification Figma effectué par cette mise à jour.

## 1. Autorité et périmètre

Sources : décisions D-445 et D-449 ; règles arrêtées du 26/10/2026, troisième version reçue (`KODJO-Regles-arretees-2026-10-26(2).md`), sections 1, 3.9 et 3.10 ; lecture directe du fichier Figma `G6RY5Ebhgwb4AHIOYDwwvg`, page Prototype MVP `510:101`. La source reçue comporte encore des propositions sur la composition : elles ne sont pas validées par ce report ciblé.

Objectif : depuis le catalogue des mouvements, créer, retrouver, consulter et modifier un mouvement ; créer une variante explicitement reliée à sa famille. Un mouvement peut exister sans exercice. Aucun exercice ni séance n'est créé comme effet secondaire de cette fiche.

Inclus : accès minimal au catalogue et ouverture de la fiche, recherche au fil du nom, unicité, contenu, référentiels, médias, structure des phases, niveau et variante, brouillon, sauvegarde, persistance et tests automatiques. Les règles et composants déjà livrés sont réutilisés.

Hors de ce lot : refonte complète des piles et filtres du catalogue, réordonnancement des familles, partage/archivage/suppression des mouvements, fusion des catalogues de séances, composition et reprise des séances, paramètres d'exécution, planification et moteur. Les entrées de catalogue hors lot ne doivent pas conduire à des actions factices ; leur livraison relève du découpage technique. La refonte complète du catalogue reste hors lot ; les états Actions glissées et Ajouter un niveau sont intégrés par le complément du 27/10 ci-dessous. [précisé par les arbitrages de Hermann du 27/10/2026 sur le Catalogue des Mouvements (chapitre 07) : piles et déploiement, recherche, filtres, création de variante par action glissée, archivage, restauration et suppression définitive font désormais partie du lot ; « Partager » et « Trier » restent présents mais grisés ; le réordonnancement des familles reste hors lot] [Réordonnancement et composition des familles intégrés ensuite : B08 (recette A/B du 27/10/2026) et lot Familles de PRE-8 (28/10/2026).]

## 2. Contenu et invariants

- Le mouvement porte son nom principal unique, ses alias existants, catégorie, zones corporelles, description en étapes, médias, structure ordonnée des phases et rattachement éventuel à une famille.
- L'exercice porte les paramètres d'exécution : mode, cibles, séries, durées des phases, pauses, charge et côtés. Aucun de ces paramètres n'apparaît dans la fiche Mouvement. [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : les durées des phases peuvent faire partie du Mouvement ; renseignées, elles sont reprises par défaut dans la Séance et modifiables ; absentes, elles sont à renseigner dans la Séance — story A.2b ; voir ch07 « Contre-recette PRE-9 n° 1 ».]
- Une phase du mouvement possède une identité stable et un libellé ; sa durée n'est pas une propriété du mouvement [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : les durées des phases peuvent faire partie du Mouvement ; renseignées, elles sont reprises par défaut dans la Séance et modifiables ; absentes, elles sont à renseigner dans la Séance — story A.2b ; voir ch07 « Contre-recette PRE-9 n° 1 ».] [31/10/2026, A.2b réalisée (Hermann, 31/10 : modification ultérieure des durées du Mouvement → Exercices existants « Inchangés ») : durée facultative par phase sur la fiche (1..3535 s), simple valeur par défaut d'un NOUVEL Exercice, reprise par identité stable de phase ; voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] [31/10/2026, recette iPhone n° 2 (Hermann, a2b-creer) : sur la fiche, Entrée sur le libellé d'une phase place le curseur sur sa durée (clavier numérique), Entrée sur la durée passe à la ligne suivante, le clavier restant ouvert ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 ».] [31/10/2026, contrôle de la recette n° 2 (Hermann, cr2-phases) : plus de touche « Next » ni de barre du clavier ; depuis la durée, l'utilisateur touche lui-même le champ suivant.] [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e (Hermann) : une valeur par défaut AJOUTÉE (ou changée) sur un Mouvement remplit les durées VIDES de phase de même identité des Exercices liés — occurrences des Séances enregistrées et Exercices du Catalogue —, marqués « Paramètre à vérifier » (orange) jusqu'à l'ouverture de leur feuille des paramètres ; une durée déjà renseignée reste inchangée ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 — contrôle (phases, feuille des paramètres, valeurs par défaut) ».]. Dans une correction, conserver les `WorkPhase.id` des phases conservées, même déplacées. Ne pas recycler une identité supprimée, ni inventer des durées pour les exercices liés.
- Une correction conserve l'identité du mouvement et les paramètres locaux des exercices. Leur contenu courant est lu par référence ; les instantanés passés et l'exécution en cours restent figés. Une nouvelle phase peut rendre un exercice incomplet : conserver le signalement existant avant lancement.
- Le groupe de niveaux est une classification ; il n'est pas l'identité de regroupement des records. Le rang est dérivé et n'est jamais stocké dans les relevés.
- Aucun rapprochement automatique, fusion rétroactive ni reconstitution d'identité par le nom. La suppression du dernier exercice ne supprime pas son mouvement.

## 3. Parcours et règles de saisie

### Création indépendante et recherche

Le formulaire initial est vierge et sa pastille affiche « Niveau ». [Hermann, 23/12/2026, nouvelle présentation : remplacé — un mouvement indépendant n'a ni pastille ni ligne Niveau tant qu'il n'a pas de rang ; Description et Phases vides tiennent chacune sur une ligne avec « + Ajouter » ; voir « Présentation de la fiche — 23/12/2026 » ci-dessous.] Saisir un nom déclenche les suggestions ; aucune sélection n'est implicite. Sans sélection, enregistrer crée un mouvement indépendant sans groupe, sous réserve d'un nom disponible. [Portée historique du 27/10 supersédée par CAT.2 le 30/10 : l'action « Utiliser ce mouvement » figurait sur ces cartes.] Dans les résultats de **création de Mouvement**, les cartes Résultat ne présentent plus ce bouton : « Ajouter un niveau » reste leur seule action interne. La reprise d'un Mouvement existant par les autres parcours prévus conserve son identité, sans créer de duplicata ni d'Exercice.

Conserver R01–R08 de la [spécification v7](KODJO-Niveaux-Recherche-Parcours-Regles-v7.md), dont corpus automatique R07, paramètres de classement et recherche par nom/alias. Rechercher aussi les mouvements créés localement dans une séance. Un seul résultat par identité de mouvement, même si plusieurs alias correspondent ; retenir sa meilleure correspondance. Au plus cinq résultats dans le panneau [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : « Ne pas limiter à 5 le nombre de résultats » — tous les résultats sont listés ; voir ch07 « Contre-recette PRE-9 n° 1 ».] et pas de réordonnancement pendant un appui. Entrée valide la saisie, sans sélectionner un résultat ni enregistrer la fiche.

Nom unique après normalisation des espaces, casse et accents : contrôle pendant la saisie et à l'enregistrement, en excluant l'identité éditée. La normalisation de recherche n'autorise pas à fusionner des noms. Les alias peuvent être partagés. L'erreur indique « Ce nom est déjà utilisé. Reprenez ce mouvement ou choisissez un autre nom. » et conserve le brouillon.

### Variante et niveau

### Résultats de recherche des Mouvements — rendu PRE-9

**Référence finale active :** [Résultats de recherche des Mouvements — PRE-9](KODJO-Resultats-recherche-mouvements-PRE9-2026-10-30.md), contrat CE-MVT-RESULT-01. La **carte Résultat** du parcours « Créer un Mouvement » conserve « Ajouter un niveau » à droite (66 × 32 pt à x264, deux lignes), description 179 pt et zone tactile 78 × 36 pt à x258/y31 ; **aucun bouton Utiliser** sur ces cartes. La **carte Composition** du parcours « Créer un Exercice » n'a aucun bouton (338 × 73 pt, description 253 pt tronquée à deux lignes avec « … »), dans tous ses emplois. Les familles conservent leur filet bleu x3, largeur 2 pt, de centre à centre des cartes affichées. L'état « Niveau, plus facile ou plus difficile » utilise un cadre unique 338 × 104 pt et une quatrième ligne « Plus facile | Plus difficile », sans « Utiliser ce mouvement », deuxième cadre ni symboles d'arbre. Les conditions métier de création et le choix de sens demeurent ceux déjà validés.

### Ajouter un niveau — glissé du catalogue et résultats proches (27/10/2026)

Le libellé utilisateur **Ajouter un niveau** remplace **Créer une variante** dans les actions du catalogue des mouvements et dans les cartes de résultats. L'opération reste la création d'un mouvement distinct dans la même famille ; aucun changement d'identité ou de filiation de la source. La décision ne crée pas une quatrième action glissée.

| Entrée | Choix du sens | Destination |
| --- | --- | --- |
| Catalogue : glissé sur un mouvement → Ajouter un niveau | Deux boutons **Plus facile ↓** et **Plus difficile ↑** se déploient sous les trois actions, dans la liste, sans navigation | Après choix, formulaire du nouveau niveau `10415:21980`, directement |
| Liste des mouvements proches en création de Mouvement : Ajouter un niveau | État `10415:21939`, « Mouvement — Niveau, plus facile ou plus difficile » ; **aucun bouton « Utiliser ce mouvement » dans la carte** ; choix Plus facile / Plus difficile présenté sur la quatrième ligne | Formulaire du nouveau niveau après choix du sens |
| Menu Niveau de la fiche | Ajouter un niveau → Plus facile / Plus difficile, selon D-448 point 9 | Formulaire du nouveau niveau |

Dans le catalogue, les trois actions restent **Partager / Ajouter un niveau / Archiver**. L'ouverture du choix est un état de la carte, pas un écran de navigation : ne pas router vers `10415:21939`, ne pas ajouter de barre de retour ou de commande Utiliser ce mouvement à cette étape. Les cartes suivantes descendent pour libérer l'espace nécessaire ; le filet de la famille s'allonge d'autant. Aucun recouvrement, aucun changement d'ordre ou de rang. Refermer le choix restitue la disposition sans créer de mouvement.

Plus facile signifie insertion avant la source dans l'ordre de difficulté ; Plus difficile signifie après. Les flèches décrivent la difficulté, pas une position de dépose dans la liste (qui peut présenter le niveau le plus élevé en premier). La sélection du sens prépare le brouillon ; seul l'enregistrement crée le nouveau niveau. Préremplissage, nom unique, annulation et sauvegarde directe restent ceux de CE-MVT-01. La création de niveau depuis une séance n'est pas réintroduite.

Nouvel état : **Mouvement — Catalogue — Ajouter un niveau**, `10579:21580`, après Actions glissées `10475:47634`. Le relevé du 27/10 comptait 12 états ; celui du 28/10 en compte 13 avec la création d’une famille. Le lot du 27/10 comporte 12 états, dont ces deux états intégrés au présent dossier ; cela ne clôt pas les règles de partage ou d'archivage. La livraison ciblée inclut cette entrée d'ajout de niveau, sans imposer la refonte complète du catalogue.

Le relevé utilisateur signale huit libellés visibles et seize noms de calques renommés. Le relevé direct et les captures actualisées sont conservés dans `figma-mouvements-2026-10-27/ajout-niveau-glisse.json`. « Variante » reste un terme explicatif du modèle, pas le libellé de l'action. La frame `10415:21939` conserve actuellement « Moins difficile » dans son contenu : cela signifie Plus facile et ne justifie pas une troisième direction.


Depuis un résultat du catalogue ou « Ajouter un niveau », choisir une variante plus facile/moins difficile, puis ouvrir un formulaire vierge : reprendre uniquement catégorie, zones corporelles et nom commencé ; description, médias et phases restent à saisir. L'invite grise « (compléter le nom) » disparaît à la reprise de saisie et ne fait jamais partie du nom enregistré. Le nom final doit rester unique.

La variante reçoit une nouvelle identité et s'insère avant/après le mouvement de référence selon la difficulté choisie. Si la source n'avait aucun niveau, créer le groupe au deuxième membre ; les deux rangs sont alors dérivés. Les exercices qui référencent ces mouvements affichent la classification actuelle sans réécriture des instantanés. Annuler ne laisse ni mouvement ni groupe provisoire. L'enregistrement d'une variante explicitement choisie ne demande pas une seconde confirmation de correction.

« Changer de niveau » dans cette fiche permet de consulter un autre mouvement de la famille ; ce n'est pas le reclassement du mouvement courant. Préserver la protection du brouillon avant de quitter une fiche modifiée. Le réordonnancement reste un autre parcours, hors lot.

### Consultation et modification

Depuis le catalogue, la fiche consultée permet le passage explicite en édition par le crayon. Depuis une séance, le mouvement repris reste en lecture seule : pas de crayon ni de création de variante dans ce contexte. Cette restriction remplace C04/v7 sur ce point seulement ; elle ne verrouille pas les paramètres locaux de l'exercice.

Le verrouillage depuis une séance concerne uniquement un mouvement existant ou repris. Lors de la création d'un nouvel exercice, le mouvement nouveau reste éditable tant qu'il n'est pas enregistré ; choisir un mouvement existant fait passer son contenu en lecture seule. La création de variante depuis une séance reste exclue de ce parcours cible.

La photo occupe toute la largeur, derrière le contexte ; description puis phases suivent. [Hermann, 23/12/2026, nouvelle présentation : remplacé — plus de zone de contexte ; voir ci-dessous.] Aucun accordéon Médias en bas et aucune carte Paramètres. L'invite d'étape suivante apparaît seulement lorsque le champ de description est actif. Une description au repos s'arrête à sa dernière étape. Le bloc média adopte uniquement l'emplacement et les dimensions du nouveau gabarit Figma. Tous les comportements existants sont conservés : ajout/import, consultation/lecture, retrait et réordonnancement. La disparition de l'accordéon inférieur ne supprime aucune de ces commandes et n'introduit aucun nouveau parcours. Aucun écran ni arbitrage média supplémentaire n'est un prérequis de PRE-8. Les parcours de gestion des catégories/zones restent inchangés ; retirer une catégorie ou zone des propositions ne retire pas les valeurs déjà affectées.

### Présentation de la fiche — 23/12/2026

Refonte de la présentation seule, demandée par Hermann : « c'est une refonte de sa présentation, il n'y a pas d'information supplémentaire qui n'existe déjà » ; « les mécanismes de création, d'ajout de médias, d'ajout d'une catégorie et des zones corporelles existe déjà, on ne change pas ces mécanismes ». Figma : `15763:28943`, `15763:29145`, `15767:29149`, `15763:29427`, `15771:29058`. Portée, Hermann, 23/12/2026 : « La nouvelle fiche sera affichée non seulement à la création et du catalogue, mais partout où on affiche la fiche de mouvement (composition de séance, catalogue de sélection) ». La même présentation sert donc aussi aux fiches en lecture seule ouvertes par la photo d'une carte : Composition (« Fiche de l'exercice », avec une carte « Dans cette séance » avant la Classification ; la zone de contexte gardée le 04/11/2026 y est remplacée), sélection de mouvements, formats, exercice libre, programmes. L'éditeur d'un Exercice (`/exercise`) garde la sienne.

Règles décidées :

- Photo sur toute la largeur en haut de la fiche, boutons posés dessus ; le contenu commence dans un panneau à coins arrondis qui recouvre le bas de la photo. [« Tout défile ensemble. » — remplacé le 23/12/2026, corrections de recette :] la photo reste en place ; le panneau glisse par-dessus et la recouvre. Aucune pastille de phase sur la photo.
- Catégorie, zones corporelles et matériel : étiquettes sur une seule ligne, qui défile à gauche et à droite si la place manque ; une étiquette par zone, sans silhouette.
- Consigne de sécurité : symbole et texte, sans titre ; aucun cadre sans consigne.
- Niveau : numéro du rang dans la famille, jamais de libellé de difficulté.
- Description et Phases vides : une ligne chacune, avec « + Ajouter », qui active la liste des étapes ou le tableau des phases existants.
- Création : aucune commande d'enregistrement en haut à droite ; « Créer le mouvement », en bas, est la seule [libellé et affichage remplacés le 24/12/2026, voir plus bas]. [La coche en haut à la création (m-valider, r-creer, 05/11/2026) est remplacée ; elle reste la commande de la modification.]
- Carte Classification : Catégorie et Zones corporelles ouvrent les choix existants. Matériel, Spécialité et Familles gestuelles sont affichés grisés, sans action, « pour l'instant » (pas encore développés). [24/12/2026, Hermann : Matériel développé — la ligne ouvre une feuille à choix multiple, facultatif ; Spécialité et Familles gestuelles restent grisées.]

Corrections de recette, Hermann, 23/12/2026 : « la photo ne doit pas glisser vers le haut, c'est la zone de texte qui doit glisser au dessus de la photo » ; « l'affichage des numéros de liste est différent entre une fiche créée et une fiche importée, garder à l'affichage le format de la fiche importée » ; « il faut une ombre autour des boutons pour qu'ils ressortent de la photo » ; « les modales de catégorie et de zone corporelle ne doivent remonter que de la hauteur nécessaire à l'affichage du contenu, ne pas laisser de large espace vide dessous. » ; « retirer du cadre déplié des données techniques les champs qui sont affichés sur la fiche : matériel, consigne de sécurité, spécialité, famille gestuelle ». Règles :

- Photo fixe : seul le contenu défile, par-dessus la photo.
- Étapes de la description numérotées par une pastille ronde bleue, en consultation, modification et création ; phases sans numéro partout sur la fiche [phases : remplacé le 24/12/2026, numérotées par la même pastille, voir plus bas]. [Numéros « 1. » hors consultation — remplacés.]
- Boutons de l'en-tête (fermer ou retour, crayon, livre, coche) ombrés tant qu'ils sont posés sur la photo ; rendu habituel sur la barre pleine [remplacé le 24/12/2026 : plus de barre pleine, boutons toujours ombrés].
- Feuilles Catégorie et Zones corporelles : hauteur du contenu, sans espace vide ; au-delà de la hauteur disponible, la liste défile. Règle valable aussi depuis l'éditeur d'un Exercice, qui ouvre les mêmes feuilles. Feuille native iOS conservée [remplacé le 24/12/2026, voir plus bas].
- Cadre d'informations du livre : Matériel, Consignes de sécurité, Spécialités et Familles gestuelles n'y figurent plus, ils se lisent sur la fiche. Cibles anatomiques et problématiques cliniques y restent.

### Corrections de recette — 24/12/2026

Demandes de Hermann, recopiées textuellement au registre (« Fiche Mouvement et choix de la catégorie — 24/12/2026 »). Règles :

- Aucun titre visible sur la fiche, ni en haut ni quand le contenu monte ; en création non plus. Le titre reste lu par VoiceOver. [Titre rendu avec la barre pleine ; « Nouveau mouvement » en création — remplacés.]
- En-tête sans fond ni filet, aussi quand le contenu monte : il passe sous les boutons, qui restent ombrés (Hermann, seconde recette du 24/12/2026 : « l'ancien titre ne réapparaît plus mais une zone blanche apparaît toujours lorsqu'on déplace le contenu vers le haut »). [Barre pleine une fois la photo recouverte — remplacée ; elle ne subsiste que pour l'erreur de chargement.]
- Zone « Ajouter un média » : hauteur d'un média chargé (329 pour 402 de large), en création et en modification (même recette : « la hauteur du gabarit "Ajouter un média" est plus petite que celle qui est prise lorsque le média est chargé »). [212 — remplacé.]
- Phases : numéro avant le libellé, dans la même pastille ronde bleue que les étapes, en consultation, modification et création ; ligne « Phase suivante » en pastille grise (même recette : « il manque le numéro de le phase avant le libellé »). [Phases sans numéro — remplacé.]
- Fiche tirée vers le bas depuis la photo : elle se ferme vers le bas (Hermann, 24/12/2026 : « quand on déplace la modale vers le bas à partir de la zone de la photo, la modale doit se fermer vers le bas. »). Vaut pour toutes les fiches de mouvement en modale (Catalogue, création, Composition, lecture seule). Modifications non enregistrées : confirmation d'abandon habituelle. Choix technique : geste natif des modales iOS, qui agit aussi depuis le reste de la fiche quand elle est en haut de sa course. Fiche d'un mouvement choisi posée sur une création : geste inactif, le bouton Retour ramène à la création. [Geste désactivé, fermeture par ✕ ou ✓ seulement — remplacé pour ces fiches.]
- Rebond vers le bas : la photo s'étire depuis son bord bas et reste collée au haut de la fiche ; sans photo, le fond de la zone média est prolongé. Aucune zone vide.
- Création : photo ou zone « Ajouter un média » de même taille et à la même place que sur la fiche en modification ; le contenu la recouvre de la même façon. [Cadre pointillé de 172 dans la page — remplacé.]
- Nom en création : dès le premier caractère, taille, graisse et couleur du nom de la fiche ; champ vide, invite inchangée.
- « Enregistrer » [« Créer le mouvement » — remplacé] : absent tant que le nom, la catégorie et au moins une zone corporelle ne sont pas renseignés, ou que le nom est déjà pris ; il apparaît et disparaît en fondu. En contexte de Séance, même règle d'affichage ; son libellé « Créer un exercice » est inchangé.
- Choix de la catégorie : sans coche ; toucher une catégorie la choisit et ferme. Appui long inchangé (modifier, supprimer). Une catégorie créée rejoint la liste, où un toucher la choisit. Même feuille depuis l'éditeur d'un Exercice.
- Choix des zones corporelles : inchangé (plusieurs zones, puis coche).
- Ces deux feuilles se posent sur la fiche, qui ne bouge plus ; elles montent une fois leurs pastilles en place, à la hauteur de leur contenu, voile en fondu (durées générales de l'application). Choix technique : couche transparente au lieu de la feuille native iOS, qui abaisse toujours la feuille ouverte dessous. [Fiche de mouvement : feuilles montées du bas — remplacées le 28/12/2026 par une fenêtre centrée en fondu, voir « Fenêtres de la Classification au centre de l'écran » ; éditeur d'un Exercice inchangé.]

Choix de mise en œuvre de ces corrections, à confirmer sur iPhone : photo du formulaire de création, dans un cadre sous l'en-tête, toujours défilée avec le formulaire ; phases sans numéro aussi en saisie [remplacé le 24/12/2026] ; pastille Niveau et compteur de photos sans ombre ; feuille agrandie, si elle est courte, le temps du menu d'appui long ; feuille Étiquette inchangée.

Choix de mise en œuvre, non décidés par Hermann, à confirmer sur iPhone : menu Niveau porté par la pastille de la photo ; Classification affichée en plus du livre ; titre masqué tant que la photo est visible, puis barre pleine ; blocs vides absents en consultation ; photo réduite sans média ; valeurs connues d'un mouvement importé affichées en gris dans les trois lignes ; bloc activé puis laissé vide replié ; fiche ramenée sur le Nom pendant les suggestions.

### Sélecteurs de la Classification au format des fenêtres de filtre — 27/12/2026

Demande de Hermann du 27/12/2026 : « Nouvelle fiche de mouvement : Zone corporelles / Matériel / : le contenu et le format de la modale ne correspond pas à celui du filtre zone corporelle. Spécialité / Familles gestuelles : adopter le même format que la fenêtre du filtre, taille des pastilles, supprimer la ligne "N sélectionnées", retirer Optionnel et remplacer par Définir ». Règles (fiche en création et en modification) :

- Feuilles Zones corporelles, Matériel et Spécialité : groupes de la fenêtre de filtre de la même dimension (mêmes familles, même ordre, mêmes libellés ; valeurs créées par l'utilisateur ensuite, sans titre), titres de groupe et puces de cette fenêtre, sans compteur ni pied. Seules les valeurs enregistrables sur un mouvement sont proposées. [Zones et Matériel : liste unique ; Spécialité : titres de groupe gris de 12 ; pastilles de la feuille des Zones — remplacés.]
- Ligne « N sélectionnés » / « N sélectionnées » retirée (Matériel, Spécialité). Limite de trois spécialités et ligne grise « 3 spécialités au plus » conservées. Cadre (✕, titre, ✓), création, appui long et valeurs retirées affectées inchangés [cadre : feuille montée du bas — remplacée le 28/12/2026 par la fenêtre centrée, ✕, titre et ✓ conservés]. [« Choix des zones corporelles : inchangé (plusieurs zones, puis coche) » ci-dessus : toujours vrai pour le choix, la présentation change.]
- Lignes Spécialité et Familles gestuelles vides : « Définir » au lieu de « Optionnel », comme les autres lignes ; Familles gestuelles reste grisée, sans action. Consultation inchangée. [« Optionnel » — remplacé.]
- Feuille Zones corporelles de l'éditeur d'un Exercice : inchangée.

### Fenêtres de la Classification au centre de l'écran — 28/12/2026

Question posée à Hermann le 28/12/2026 : « Fiche mouvement : les fenêtres Zones, Matériel et Spécialité montent toujours du bas, avec ✕ et ✓. Faut-il plutôt le cadre de la fenêtre de filtre, ancrée à la ligne et validée par un appui à l'extérieur ? » Réponse : « faire apparaître / disparaitre toutes les fenêtre de classification dans une fenêtre en fondu au centre de l'écran avec voile grisé ». Règles (fiche de mouvement, création et modification) :

- Fenêtres concernées : Catégorie, Zones corporelles, Matériel et Spécialité (lignes de la carte Classification qui ouvrent une fenêtre). Familles gestuelles n'ouvre rien. Niveau (création) reste le menu natif iOS ancré à sa ligne : primitive native, non remplacée.
- Fenêtre au centre de l'écran, aux marges latérales standard, sur un voile grisé couvrant tout l'écran (même voile que les panneaux de filtre) ; coins, liseré, ombre et fond de la fenêtre de filtre. Fenêtre et voile apparaissent et disparaissent ensemble en fondu, à la durée standard des fondus ; aucun glissement. [Feuilles montées du bas, à la hauteur du contenu, voile en fondu (24/12/2026) — remplacées.]
- Hauteur au plus celle de l'espace disponible, marges comprises ; au-delà, le contenu défile. Clavier ouvert (création ou modification d'une valeur) : la fenêtre reste au-dessus du clavier.
- Contenu et contrôles inchangés : titre, ✕ (annuler) et ✓ (valider) en tête de la fenêtre ; Catégorie : toucher d'une catégorie qui la choisit et ferme ; création, appui long (Modifier, Supprimer), limite de trois spécialités et ligne grise, valeurs retirées affectées. [Un appui sur le voile ne fait rien, comme l'appui hors des anciennes feuilles — remplacé le 28/12/2026, voir ci-dessous.]
- Fenêtre modale pour VoiceOver.
- Éditeur d'un Exercice : feuilles Catégorie et Zones corporelles inchangées (montées du bas).
- Appui sur le voile (28/12/2026). Question posée à Hermann : « Dans les fenêtres de classification centrées, un appui sur le voile ne fait rien. Faut-il qu'il ferme la fenêtre sans enregistrer, comme ✕ ? » Réponse : « non un appui sur le voile valide ». Zones corporelles, Matériel et Spécialité : l'appui sur le voile fait exactement ce que fait ✓ (sélection enregistrée, puis fermeture en fondu). Formulaire de création ou de modification ouvert : comme ✓, la sélection est enregistrée et le nom en cours n'est ni créé ni renommé (↑ et « Enregistrer » le font). Catégorie (pas de ✓, le toucher d'une catégorie la choisit et ferme) : l'appui sur le voile ferme la fenêtre, la catégorie reste en place. Menu d'appui long (Modifier, Supprimer) ou confirmation de suppression ouverts : l'appui sur le voile ne fait rien. Pendant le fondu de sortie, le voile ne répond plus. Éditeur d'un Exercice inchangé.

### Sauvegarde — application de C03 depuis le catalogue

| Condition | Résultat |
| --- | --- |
| Nouveau mouvement indépendant ou variante explicitement choisie | Création directe après validation ; pas de dialogue de correction |
| Mouvement existant, nom modifié | Toujours proposer Mettre à jour / Créer un nouveau mouvement / Annuler, sans présélection, même avec zéro exercice et zéro exécution |
| Nom inchangé, contenu modifié, au moins un exercice lié ou une exécution passée | Confirmer la mise à jour / Annuler |
| Nom inchangé, contenu modifié, aucun exercice lié et aucune exécution passée | Mise à jour silencieuse de la même identité |
| Aucun changement | Aucune écriture ni dialogue de portée |

Dans le catalogue autonome, aucun exercice n'est l'objet édité : compter tous les exercices liés une seule fois, sans multiplier séries, tours ou planifications. L'existence d'exécutions se vérifie par identité, indépendamment de ce compteur. Afficher le nombre réel ; si seul l'historique existe, expliquer que l'identité est conservée sans annoncer une modification des exécutions passées.

Mettre à jour conserve l'identité. Créer un nouveau mouvement conserve l'original et crée une entrée indépendante ; depuis le catalogue, aucun exercice n'est réaffecté. Pas de rattachement automatique à la famille de l'original (arbitrage Q10 de v7). Annuler revient au brouillon sans écriture. Le choix doit être explicite avant confirmation ; un renommage en doublon reste interdit.

### Clarifications de clôture — 27/10/2026

Le rang est calculé dans la famille complète, avant filtrage de la vue. Filtrer ne reclasse pas les mouvements. Retirer ou supprimer un membre peut modifier le rang et le total affichés des autres (MFN-05), sans changer leur identité, leur contenu ou leurs instantanés. Ne pas appliquer la formule erronée « supprimer un membre ne modifie jamais le rang des autres ». Le traitement de l'archivage reste à décider dans son lot : il n'est pas assimilé ici à une suppression. [décidé par Hermann le 27/10/2026 (Q5) : un membre archivé conserve son appartenance et sa position dans la famille ; l'archivage ne recalcule aucun rang ; les rangs affichés restent ceux de la famille complète, membres archivés compris, quel que soit le filtre] [Rangs remplacés par b8-3, confirmé le 28/10/2026 (ch07) : les rangs affichés des actifs sont recalculés sur les seuls actifs ; un archivé garde son rang dans la famille complète ; appartenance et position inchangées]

Dans le menu Niveau d'un exercice, un changement effectif de mouvement conserve les durées locales des phases de rang commun ; les durées manquantes restent vides, sans valeur inventée ni remise à vide générale. Les autres paramètres sont conservés selon les règles existantes. Une correction du même mouvement conserve les durées par identité stable de phase. Dans la cible D-449, aucun Exercice autonome du Catalogue n'est à sélectionner pour fournir des durées : ne pas recréer cet objet ni déduire des durées par défaut du mouvement [31/10/2026, A.2b — réponse de Hermann : « les durées par défaut de toutes les phases sont reprises ». Lecture appliquée : lors d'un changement de niveau, toute phase du mouvement choisi qui porte une durée par défaut la reçoit (elle remplace la durée locale du même rang) ; une phase sans durée par défaut suit la règle ci-dessus (durée locale du même rang, sinon vide). Voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : les durées des phases peuvent faire partie du Mouvement ; renseignées, elles sont reprises par défaut dans la Séance et modifiables ; absentes, elles sont à renseigner dans la Séance — story A.2b ; voir ch07 « Contre-recette PRE-9 n° 1 ».]. Cette clarification de D-448 ne fait pas entrer la refonte des paramètres dans le lot PRE-8.

La revue du document de clôture ne valide pas ses décisions A à D (formats, nombre de séries imposé, archivage et partage), qui restent hors de ce lot. La distinction entre troncature et réserve de séries est rappelée au chapitre 10 ; elle ne change pas le fonctionnement des circuits.

## 4. Contrat, captures et design system

Contrats normatifs **CE-MVT-01** et **CE-MVT-02**, chapitre 13 ; inventaire/captures, chapitre 06 ; composants et correspondances tokens, chapitre 12. Les 25 états sont conservés comme preuves visuelles, sans devenir 25 écrans de navigation à implémenter.

Relevés : [écrans et textes](figma-mouvements-2026-10-27/ecrans.json), [composants et tokens de la fiche](figma-mouvements-2026-10-27/composants-tokens.json), [manifeste des captures](figma-mouvements-2026-10-27/captures.json).

## 5. Écarts du prototype à ne pas transcrire en règles

| Référence | Écart constaté | Consigne documentaire |
| --- | --- | --- |
| `10415:22524`, `10415:22566`, `10415:22786` | « Uniquement pour cet exercice » dans une sauvegarde du catalogue Mouvement | Libellé à adapter à une création indépendante ; aucun exercice n'est réaffecté. Figma n'a pas été modifié par ce report. |
| `10415:22524`, `10415:22786` | Confirmer absent avant sélection | Conserver la règle de sauvegarde existante : confirmation visible mais indisponible avant choix. |
| `10453:23030` | Texte Niveau 3 mais instance d'icône relevée `Niveau=1` (`9925:41235`) | Choisir la variante correspondant au rang réel ; ne pas figer l'instance de démonstration. |
| États de saisie portant « Niveau 1 » avant rattachement | Valeur de démonstration héritée | Mouvement indépendant : « Niveau », sans rang ; ne pas créer implicitement un groupe. |
| Fiche/sauvegarde montrant Terminer grisé et compteur « 2 autres exercices » | États statiques | Activation et nombre dépendent du brouillon valide et des relations effectives. |
| Planche `10419:23030` | Plusieurs traitements d'icônes et trois rangs d'exemple | Planche de comparaison, pas un choix de style supplémentaire dans l'application ; utiliser les composants de la fiche et le rang réel. |
| 25 états | Aucun état spécifique de saisie des alias ni d'erreur de persistance | Les alias et erreurs existants ne sont pas supprimés. Réutiliser les contrôles/patterns livrés ; aucun nouveau layout de ces états n'est prétendu validé par Figma. |

## 6. Recette du lot

| Cas | Résultat attendu |
| --- | --- |
| MVT-01 — créer puis rouvrir | Identité persistée, contenu retrouvé, aucun exercice créé, pastille Niveau |
| MVT-02 — doublon | Erreur pendant la saisie et à l'enregistrement, y compris doublon concurrent ; identité courante exclue en édition |
| MVT-03 — recherche R07 | Corpus automatique existant complet, noms/alias, dédoublonnage, mouvements locaux, aucun rattachement implicite |
| MVT-04 — reprise | Même identité, lecture seule puis crayon depuis catalogue ; aucun duplicata |
| MVT-05 — variante inférieure/supérieure | Nouvelle identité, contenu vierge sauf données reprises, invite non persistée, rangs dérivés, annulation sans résidu |
| MVT-06 — sauvegarde | Toutes les branches de la table C03, notamment renommage sans usage et historique seul |
| MVT-07 — nouveau mouvement depuis catalogue | Original et exercices liés inchangés, nouvelle entrée indépendante, pas de groupe implicite |
| MVT-08 — correction partagée | Contenu courant actualisé, paramètres locaux conservés, instantanés/exécution en cours inchangés |
| MVT-09 — phases | Identités stables au déplacement, nouvelle phase sans durée inventée ; aucune durée ni cible de série sur la fiche [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : les durées des phases peuvent faire partie du Mouvement ; renseignées, elles sont reprises par défaut dans la Séance et modifiables ; absentes, elles sont à renseigner dans la Séance — story A.2b ; voir ch07 « Contre-recette PRE-9 n° 1 ».] [31/10/2026, A.2b réalisée (Hermann, 31/10 : modification ultérieure des durées du Mouvement → Exercices existants « Inchangés ») : durée facultative par phase sur la fiche (1..3535 s), simple valeur par défaut d'un NOUVEL Exercice, reprise par identité stable de phase ; voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e (Hermann) : une valeur par défaut AJOUTÉE (ou changée) sur un Mouvement remplit les durées VIDES de phase de même identité des Exercices liés — occurrences des Séances enregistrées et Exercices du Catalogue —, marqués « Paramètre à vérifier » (orange) jusqu'à l'ouverture de leur feuille des paramètres ; une durée déjà renseignée reste inchangée ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 — contrôle (phases, feuille des paramètres, valeurs par défaut) ».] [Cible de série : toujours absente de la fiche.] |
| MVT-10 — brouillon et erreur | Annulation de dialogue conserve la saisie ; abandon confirmé ne persiste rien ; erreur d'enregistrement conserve les valeurs pour réessayer |
| MVT-12 — ajout de niveau dans le glissé | Déploiement sans navigation ; boutons et flèches ; cartes suivantes décalées et filet allongé ; Plus facile/difficile ouvre directement le formulaire ; fermeture sans création ; entrée depuis résultats proches conservée |
| MVT-11 — UI | Photo/contexte, description/phases, clavier, scroll, safe areas, titres/pastilles et accessibilité conformes au contrat ; ajout/consultation/retrait/réordonnancement des médias inchangés |

Exécuter les tests automatiques pertinents existants et étendre leur couverture au nouveau parcours ; ne pas recréer les algorithmes de recherche ou le modèle de mouvement. La revue documentaire ne constitue pas une recette du produit. Aucune migration de données historiques n'est exigée pour cette refonte, conformément à l'autorisation de repartir d'une base vierge ; ne pas réinitialiser une base pendant une simple mise à jour documentaire.

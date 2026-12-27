# Règles métier et calculs

> **Cible actualisée le 17/11/2026 :** les dispositions antérieures concernant les champs retirés, les accès après suppression et les arbitrages désormais clos sont supersédées par les [décisions consolidées](../KODJO-Mouvements-Etape2-Modele-cible-et-migrations-2026-11-11.md). Voir aussi la section finale de ce document.

## Arbitrages confirmés — Mouvement, auteur et médias (11/11/2026)

**MOUV-D1 à MOUV-D4 — règle applicable.** Auteur unique `author: ActorRef | null` (pas de `authors[]`) ; métadonnées médias conservées, référence distante, chargement à la demande/cache local, téléchargement hors ligne explicite reporté, aucune diffusion sans droits confirmés ; **fiche importée non modifiable et non duplicable**, redistribution seulement si autorisée dans un futur lot ; paramètres des Exercices restent personnalisables. Les adaptations historiques des 60 fiches sont préservées pour la reprise CA-3. Les anciennes dispositions **BIB-06/BIB-07** autorisant modification ou copie des **fiches importées** sont supersédées sur cette portée ; **BIB-08 reste applicable** aux paramètres d'Exercice. [Contrat de l'étape 2](../KODJO-Mouvements-Etape2-Modele-cible-et-migrations-2026-11-11.md).

## Processus transverse — catalogue autonome et Bibliothèques KODJO

**Administration et services :** fiche complète créée/éditée dans l'administration Web ; fichier exporté via contrats communs ; services CA-3 valident source, identité, provenance, médias et révision ; l'import compare les éléments et réconcilie les 60 Mouvements existants sans doublon, perte ni rupture des Séances. **Utilisateur :** Profil sélectionne/installe les Bibliothèques génériques puis propose la mise à jour **volontaire** ; Catalogue expose les Mouvements et contenus propres. Édition locale et adaptation d'une fiche installée ne doivent pas modifier la source publiée. **Canaux distincts :** accepter/refuser/reporter une fiche dans le pilote de recette ne crée pas des actions accepter/refuser/reporter pour la mise à jour utilisateur de Bibliothèque. Garanties de reprise et conflits à tester. Le partage entre utilisateurs et les permissions de destinataires sont reportés, mais pas la conservation des permissions éditoriales/de médias des fiches. Phasage en six étapes au registre.

## Bibliothèques génériques KODJO — premier lot (BIB-19 à BIB-23, 10/11/2026)

Le **premier lot Bibliothèques** couvre exclusivement les collections génériques éditées par KODJO (ex. Fitness, Hyrox, Pilates, Yoga) : découverte, sélection et installation depuis le **Profil**, puis contrôle et application volontaire de leurs mises à jour. Les Mouvements, Séances et Programmes restent accessibles et personnalisables dans le **Catalogue** ; le bloc redondant « Mes données » du Profil est à supprimer. Les compositions et fiches publiées par KODJO ne sont pas directement modifiables. Une Bibliothèque conserve une identité distincte des catégories du Catalogue. La création de Bibliothèques personnelles/de coach, la publication, le partage, les droits de destinataires, l'Espace en étoile, la modération de diffusion et le commerce sont des **évolutions ultérieures**, non le premier lot. Conserver les données et relations nécessaires à l'extensibilité sans introduire maintenant les mécanismes serveur de partage. La désinstallation suit désormais MOUV-ACC-20261117 ; les adaptations locales sont interdites selon A-2, hors reprise historique CA-3 ; aucun écran Figma n'est déclaré validé par cette décision. [Précisé le 11/11/2026 par les décisions A-2 et A-4 (registre, chapitre 07) : aucune adaptation locale d'une fiche importée n'est autorisée — seules les adaptations historiques éventuelles des 60 Mouvements sont réconciliées par CA-3 ; la désinstallation est reportée hors du premier lot. Des écrans Figma Bibliothèques existent désormais (A-4), sans validation UX complète.] Voir [registre BIB-19 à BIB-23](07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md).


> **C08 — actualisation du 28/10/2026.** La [composition des familles depuis le catalogue](../DSF-FAMILLES-CATALOGUE-MOUVEMENTS-2026-10-28.md), règles A à E et CE-MVT-03, est désormais définie : rattacher, détacher et dissoudre une famille par geste. Les mentions antérieures « C08 différé » restent historiques pour ces opérations ; elles ne sont plus une restriction active. La suppression définitive d'un mouvement reste distincte et n'est pas clôturée par ce lot.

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

<a id="composition-menu-creer"></a>

### Composition — menu Créer

Le menu Créer propose trois options, dans cet ordre : **Créer un exercice**, **Créer un circuit**, **Créer un cycle**. Créer un exercice ouvre la modale commune « Créer un exercice » : Exercice libre, puis grille Formats d’entraînement. Les mouvements existants se sélectionnent dans la fiche de création ; aucun accès distinct « Utiliser des mouvements existants » ou « Utiliser un format d’entraînement » dans ce menu. Le bouton + devient Annuler, croix grise 34 px au même emplacement ; voile, axe jusqu’à Créer un cycle et fermeture sont conservés. Créer un circuit/un cycle conserve le choix d’emplacement existant.

À l’ouverture, le bouton + « Ajouter une activité » devient Annuler : croix standard sur fond gris, 34 px, à l’emplacement exact du + et au-dessus du voile. Le toucher ferme le menu sans action ; la fermeture rétablit +. Le bouton Pause / Ajouter un arrêt conserve sa place à gauche, sous le voile. [Précisé le 01/11/2026 — recette iPhone PRE-9 de Hermann : « la zone de contexte doit être sous le voile grisé, seuls le bouton créer -> annuler, et les options doivent être visible dessus » : toute la zone de contexte est sous le voile ; seuls Annuler (le + transformé), l’axe et les options sont au-dessus.] Un axe vertical, au-dessus du voile et sous les options, relie Annuler aux icônes et s’arrête à Ajouter un cycle. Aucune option Annuler n’est ajoutée à la liste.

L’écran ouvert par « Créer un exercice » porte ce même titre. Le bouton de confirmation du mouvement sélectionné porte « Créer un exercice ». Les cartes de suggestion conservent les composants et règles du parcours de recherche existant ; ce libellé ne renomme pas les actions distinctes de correction ou de création d’un Mouvement dans les autres contextes.

**MENU-FMT-01 — remplacée :** le parcours actif est celui de la fenêtre Formats et du menu à trois options ci-dessus.

<a id="recuperation-exercice-et-defauts-profil"></a>

## Récupération de l’Exercice et défauts du Profil

La Récupération après exercice appartient directement à l’Exercice dans le modèle cible de Séance. La ligne Récupération de la modale Paramètres d’exécution est son unique accès de saisie et de modification ; la Composition affiche exactement cette même valeur, sans objet Récupération autonome ni valeur concurrente. Le bouton Pause / Ajouter un arrêt ne propose que les Points d’arrêt : aucun ajout, réglage ou retrait de récupération par Placement.

À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible.

Toute valeur initialisée depuis un défaut du Profil est présentée dans son cadre à fond orange dans Paramètres d’exécution jusqu’au premier ✓ validant les paramètres de cet Exercice. La règle est générale : elle vise chaque défaut du Profil effectivement repris, pas seulement Récupération. Ouvrir ou fermer la feuille ne vaut pas validation ; ✕ annule les changements et conserve l’état antérieur. ✓ applique les valeurs et leur état validé au brouillon parent ; une réouverture après ce ✓ utilise le rendu normal. La sauvegarde définitive reste celle de la Séance ; abandonner le brouillon restaure l’état enregistré. Changer ultérieurement le Profil ne réinitialise pas les paramètres d’un Exercice existant. Les constantes imposées par un Format ne sont pas des défauts Profil. Le fond orange n’altère ni la valeur ni les règles de calcul, ni les couleurs du texte éditable/verrouillé.

## Application ciblée des règles — Mouvement autonome

Le verrouillage depuis une séance concerne uniquement un mouvement existant ou repris. Lors de la création d'un nouvel exercice, le mouvement nouveau reste éditable tant qu'il n'est pas enregistré ; choisir un mouvement existant fait passer son contenu en lecture seule. La création de variante depuis une séance reste exclue de ce parcours cible.

Dans le menu Niveau d'un exercice, un changement effectif de mouvement conserve les durées locales des phases de rang commun ; les durées manquantes restent vides, sans valeur inventée ni remise à vide générale. Les autres paramètres sont conservés selon les règles existantes. Une correction du même mouvement conserve les durées par identité stable de phase. Dans la cible D-449, aucun Exercice autonome du Catalogue n'est à sélectionner pour fournir des durées : ne pas recréer cet objet ni déduire des durées par défaut du mouvement. [31/10/2026, A.2b — réponse de Hermann : « les durées par défaut de toutes les phases sont reprises ». Lecture appliquée : lors d'un changement de niveau, toute phase du mouvement choisi qui porte une durée par défaut la reçoit (elle remplace la durée locale du même rang) ; une phase sans durée par défaut suit la règle ci-dessus (durée locale du même rang, sinon vide). Voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] Cette clarification de D-448 ne fait pas entrer la refonte des paramètres dans le lot PRE-8.

Le rang est calculé dans la famille complète, avant filtrage de la vue. Filtrer ne reclasse pas les mouvements. Retirer ou supprimer un membre peut modifier le rang et le total affichés des autres (MFN-05), sans changer leur identité, leur contenu ou leurs instantanés. Ne pas appliquer la formule erronée « supprimer un membre ne modifie jamais le rang des autres ». Archiver ou restaurer conserve l’appartenance et la clé de tri : le membre archivé reste pris en compte dans le calcul des niveaux de la famille complète. Ces opérations ne changent pas les niveaux ; seule la visibilité change. Supprimer définitivement peut modifier les rangs et le total affichés, sans réécriture des clés de tri des autres membres (clarification validée par Hermann le 27/10/2026, chapitre 09, règle 8). Cette précision ne clôt pas les autres parcours de cycle de vie de C08. [Recette A/B du 27/10/2026, B08 : depuis le Catalogue des Mouvements, l'appui long sur une carte d'une pile déployée réordonne la famille ; quand un filtre de Statut masque des membres (archivés), ceux-ci gardent leur place et seules les places des membres affichés sont redistribuées — choix de mise en œuvre à valider.] [Rangs après archivage et restauration remplacés par b8-3, confirmé par Hermann le 28/10/2026 (registre, chapitre 07) : le rang affiché d'un membre actif est dérivé de l'ordre des seuls membres actifs ; un membre archivé garde son rang dans la famille complète ; appartenance, clé de tri et identités inchangées ; filtrer ne recalcule toujours pas.]

Une conversion confirmée de circuit à séries groupées vers circuit à séries alternées tronque définitivement les séries excédentaires ; elles ne sont pas gardées dans la réserve du brouillon. La diminution du compteur sans changement de nature conserve au contraire temporairement les lignes retirées pendant l'édition de la séance. Annuler la conversion conserve l'état initial. Ces règles existantes restent distinctes ; aucune levée du nombre de séries imposé n'est décidée par cette correction.

La spécification ciblée du 27/10 applique C01/C02/C03 et R01–R08 à une création de mouvement sans exercice. Depuis le catalogue, le compteur de portée inclut tous les exercices liés ; il n'existe pas d'exercice courant à exclure. Nom modifié : dialogue toujours. Nom inchangé et contenu modifié : confirmation si au moins un exercice lié ou une exécution passée. La création distincte conserve l'original sans réaffectation d'exercices et sans groupe automatique. La création de variante explicite crée un mouvement et son rattachement, sans exercice et sans dialogue de correction. Les cas MVT-01 à MVT-11 constituent la recette de ce lot. La restriction de modification/variante depuis une séance remplace l'ancienne autorisation C04, sans modifier la lecture partagée ni les paramètres locaux.

> **Référence ciblée — parcours Mouvement, 27/10/2026.** [Création et modification des mouvements](../DSF-MOUVEMENTS-CREATION-EDITION-2026-10-27.md) remplace, sur ce périmètre seulement, les anciens écrans de création d’exercice : nouveau gabarit, structure des phases sans durées [31/10/2026, A.2b : plus une durée par défaut facultative par phase — voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».], modification et variante depuis le catalogue des mouvements. Le crayon et la création de variante depuis une séance ne sont plus des parcours cibles. Les règles de recherche R01–R08 et de sauvegarde C03 restent applicables. Les autres lots de la simplification ne sont pas déclarés documentés ou livrés par cette mise à jour.

> **Cible validée D-449 — 26/10/2026.** [Six décisions closes](../KODJO-Seance-Objet-Unique-Decisions-2026-10-26.md). Les dispositions ci-dessous sur l’exercice autonome de catalogue, le lancement `ACTIVITY`, le cycle technique unique et les catalogues séparés par nature décrivent le modèle antérieur et sont remplacées sur ces seuls points. Les autres règles restent applicables. La réalisation et les visuels Figma ne sont pas déclarés livrés.

## Règles de simplification — D-449

| ID | Règle cible |
| --- | --- |
| SU-01 | Mouvement partagé ; Exercice avec paramètres dans la composition ; Séance comme seul contenu enregistré, lançable et planifiable. |
| SU-02 | L’identité et la nature Séance ne changent pas avec le nombre d’exercices. |
| SU-03 | Reprendre une séance copie sa composition au niveau principal ; paramètres indépendants, mêmes mouvements, aucune synchronisation ; début/fin de la destination conservés. |
| SU-04 | Plusieurs cycles successifs, chacun composé de circuits et d’exercices directs et muni de son compte ; aucun cycle dans un cycle, circuit dans un circuit ni séance imbriquée (D-451). |
| SU-05 | Lancement de la séance entière uniquement ; aucun lancement isolé d’exercice ajouté. |
| SU-06 | Une collection de séances, vues filtrées un/plusieurs exercices ; compte sans développement des répétitions. |
| SU-07 | Contenu courant pour les occurrences futures, instantané figé au démarrage ; pas de nouveau dialogue général de modification. |
| SU-08 | Circuits Tours/Séries conservés ; cibles par série ; aucune table de cibles bouclée par passage. |

RM-028 et les dispositions imposant un cycle technique unique fixé à 1, ainsi que la limitation au circuit unique, sont remplacées dans la cible par SU-04. Les clauses d’exécution autonome ACTIVITY sont remplacées par SU-05. Les règles de paramètres, de mouvement partagé et d’historique restent applicables.

**D-445 — décisions validées le 25/10 :** C01–C07 et C09 sont clos ; C08 seul reste différé sur le périmètre MVP. [Spécification consolidée v7](../KODJO-Niveaux-Recherche-Parcours-Regles-v7.md).


Ce chapitre réunit les règles métier testables et les calculs, identifiés ou non, dans l’ordre du plan de domaine commun. Le chapitre 08 décrit les enchaînements qui les appliquent ; les contrats du chapitre 13 en décrivent l’effet à l’écran.

> Planification à plusieurs contenus (08/10) : les règles antérieures d’archivage supprimant les Routines associées restent décrites pour le cas à contenu unique. Leur extension à une Routine contenant d’autres contenus est **non définie** ; ne pas supprimer ces autres planifications par généralisation. Voir la chapitre 08, Planification.
>
> [Remplacé le 26/12/2026 par D-718 (registre ch. 07, commit a8169325e ; appliqué le 27/12/2026) : si l’archivage touche au moins une routine active (de programme ou non), une confirmation native nomme chaque routine concernée et ce qui lui arrive (« terminée » ou « continue sans <séance> »), avec Confirmer / Abandonner ; Abandonner n’archive rien. Une routine à séance unique est terminée (créneaux à venir retirés ; créneaux passés, historique et rattachement conservés) — jamais supprimée. Dans un parcours, la séance archivée reste, grisée « archivée », sautée au lancement et hors de la durée, du décompte et du « N » du tableau de bord (D-717) ; le parcours n’est terminé que si toutes ses séances sont archivées. Restaurée, elle redevient disponible dans le parcours ; une routine terminée le reste.]

## Sommaire

- [Objet et organisation du chapitre](#objet-et-organisation-du-chapitre)
  - [Objet](#objet)
- [Séances](#séances)
  - [Gestion du Catalogue et des Séances](#gestion-du-catalogue-et-des-séances)
  - [Parcours principal — Créer et exécuter une séance — Points d'attention](#parcours-principal--créer-et-exécuter-une-séance--points-dattention)
  - [Parcours complémentaire 1 — Créer une séance à partir d'une référence — Points d'attention](#parcours-complémentaire-1--créer-une-séance-à-partir-dune-référence--points-dattention)
  - [Parcours complémentaire 3 — Archiver puis supprimer une Séance — Points d'attention](#parcours-complémentaire-3--archiver-puis-supprimer-une-séance--points-dattention)
  - [Catalogue des séances — Suppression d’une Séance](#catalogue-des-séances--suppression-dune-séance)
  - [Catalogue des séances — Archivage](#catalogue-des-séances--archivage)
  - [Catalogue des séances — Séance vide](#catalogue-des-séances--séance-vide)
  - [Archives et références hors prototype actif](#archives-et-références-hors-prototype-actif)
  - [Cycle de vie d'une séance — Suppression d'une séance](#cycle-de-vie-dune-séance--suppression-dune-séance)
  - [Étiquettes de la séance — Règles fonctionnelles](#étiquettes-de-la-séance--règles-fonctionnelles)
- [Exercices](#exercices)
  - [Mouvement, filiation et niveaux](#mouvement-filiation-et-niveaux)
  - [Exercices, Séries et Récupérations](#exercices-séries-et-récupérations)
  - [Créer ou modifier un exercice — Parcours, données et validation](#créer-ou-modifier-un-exercice--parcours-données-et-validation)
  - [Règles transverses de l’éditeur d’Exercice](#règles-transverses-de-léditeur-dexercice)
  - [Exercice — Règles fonctionnelles](#exercice--règles-fonctionnelles)
- [Paramètres d’exécution](#paramètres-dexécution)
  - [Saisie des paramètres d’exécution](#saisie-des-paramètres-dexécution)
  - [Cadence — règles transverses complémentaires](#cadence--règles-transverses-complémentaires)
  - [Charge, côtés, cadence et condition d’arrêt — règles du 18/10/2026](#charge-côtés-cadence-et-condition-darrêt--règles-du-18102026)
  - [Calculs et cas de recette des cibles mixtes](#calculs-et-cas-de-recette-des-cibles-mixtes)
  - [Créer ou modifier un Exercice — Déroulement d’un Exercice](#créer-ou-modifier-un-exercice--déroulement-dun-exercice)
  - [Déroulement d’un Exercice](#déroulement-dun-exercice)
  - [Phrase de synthèse des paramètres — Grammaire française v15](#phrase-de-synthèse-des-paramètres--grammaire-française-v15)
  - [Phrase de synthèse des paramètres — Côtés et durée](#phrase-de-synthèse-des-paramètres--côtés-et-durée)
  - [Conventions communes d’interface — Contrôles et bornes v13](#conventions-communes-dinterface--contrôles-et-bornes-v13)
- [Composition des séances](#composition-des-séances)
  - [Création et modification d’une Séance](#création-et-modification-dune-séance)
  - [Composition, Circuit et Cycle](#composition-circuit-et-cycle-technique)
  - [Avertissement non bloquant d’enchaînement (D-301)](#avertissement-non-bloquant-denchaînement-d-301)
  - [Périmètre fonctionnel du MVP — Création et composition](#périmètre-fonctionnel-du-mvp--création-et-composition)
  - [Extension du contenu planifiable — Parcours — Récupération après exercice portée par l’occurrence](#extension-du-contenu-planifiable--parcours--récupération-après-exercice-portée-par-loccurrence)
  - [Composer une séance / Modifier une séance — Validation de la Composition](#composer-une-séance--modifier-une-séance--validation-de-la-composition)
  - [Composer une séance / Modifier une séance — Enregistrement](#composer-une-séance--modifier-une-séance--enregistrement)
  - [Composer une séance / Modifier une séance — Composition — Récupération après exercice — D-208 révisée sur l’affichage](#composer-une-séance--modifier-une-séance--composition--récupération-après-exercice--d-208-révisée-sur-laffichage)
  - [Composition d'une séance — Validation](#composition-dune-séance--validation)
  - [Composition d'une séance — Principes de conception](#composition-dune-séance--principes-de-conception)
  - [Placement des récupérations et des points d’arrêt — Positions, ordre et retrait](#placement-des-récupérations-et-des-points-darrêt--positions-ordre-et-retrait)
  - [Consultation média pendant l’Exécution — MVP — Récupérations — conception détaillée D-208](#consultation-média-pendant-lexécution--mvp--récupérations--conception-détaillée-d-208)
  - [Cadence — comportements communs complémentaires — Avertissement d’enchaînement sans pause (D-301)](#cadence--comportements-communs-complémentaires--avertissement-denchaînement-sans-pause-d-301)
  - [Champs et comportements des fonctionnalités — Pauses et symboles](#champs-et-comportements-des-fonctionnalités--pauses-et-symboles)
- [Circuits](#circuits)
  - [Règles transverses — circuits](#règles-transverses--circuits)
  - [Extension validée du modèle — Développement des circuits](#extension-validée-du-modèle--développement-des-circuits)
  - [Composition d'une séance — Circuit et compte](#composition-dune-séance--circuit-et-compte)
  - [Composition d'une séance — Cycle](#composition-dune-séance--cycle-technique)
  - [Composition d'une séance — Circuits de tours et de séries](#composition-dune-séance--circuits-de-tours-et-de-séries)
- [Formats de séances](#formats-de-séances)
  - [Formats — règles métier transverses](#formats--règles-métier-transverses)
  - [Cas de recette des formats](#cas-de-recette-des-formats)
  - [Phrase de synthèse des paramètres — Raccordement aux formats de séance](#phrase-de-synthèse-des-paramètres--raccordement-aux-formats-de-séance)
  - [Formats de séances — comportements consolidés — Concepts et invariants](#formats-de-séances--comportements-consolidés--concepts-et-invariants)
  - [Formats de séances — comportements consolidés — Tabata et Intervalles](#formats-de-séances--comportements-consolidés--tabata-et-intervalles)
  - [Formats de séances — comportements consolidés — EMOM : fenêtres et borne](#formats-de-séances--comportements-consolidés--emom--fenêtres-et-borne)
  - [Formats de séances — comportements consolidés — AMRAP, For time et départs rapides](#formats-de-séances--comportements-consolidés--amrap-for-time-et-départs-rapides)
  - [Formats de séances — comportements consolidés — Death by](#formats-de-séances--comportements-consolidés--death-by)
- [Bilatéralité](#bilatéralité)
  - [Catalogue des Exercices — cycle de vie d’un Exercice persistant — MVP T03 — Bilatéralité](#catalogue-des-exercices--cycle-de-vie-dun-exercice-persistant--mvp-t03--bilatéralité)
- [Exécution](#exécution)
  - [Exécution d’une Séance](#exécution-dune-séance)
  - [Arrière-plan, verrouillage et sécurité temporelle](#arrière-plan-verrouillage-et-sécurité-temporelle)
  - [Règles métier — Exécution directe d’un Exercice — MVP T03](#règles-métier--exécution-directe-dun-exercice--mvp-t03)
  - [Périmètre fonctionnel du MVP — Exécution guidée](#périmètre-fonctionnel-du-mvp--exécution-guidée)
  - [Parcours complémentaire 3 — Gérer une séance interrompue ou partiellement réalisée — Points d'attention](#parcours-complémentaire-3--gérer-une-séance-interrompue-ou-partiellement-réalisée--points-dattention)
  - [Exécution — séance ou exercice — Séries](#exécution--séance-ou-exercice--séries)
  - [Exécution — séance ou exercice — Récupérations](#exécution--séance-ou-exercice--récupérations)
  - [Règles générales d’interface — Clarification — Préparation et fin dans une Séance](#règles-générales-dinterface--clarification--préparation-et-fin-dans-une-séance)
  - [Informations affichées — Temps écoulé et durée réelle](#informations-affichées--temps-écoulé-et-durée-réelle)
  - [Informations affichées — Barre de progression globale](#informations-affichées--barre-de-progression-globale)
  - [Exécution d'une séance — Passage à l'exercice suivante](#exécution-dune-séance--passage-à-lexercice-suivante)
  - [Exécution d'une séance — Reprise](#exécution-dune-séance--reprise)
  - [Arrêt anticipé — Pause prolongée](#arrêt-anticipé--pause-prolongée)
  - [Exécution d'une séance — Fin de séance](#exécution-dune-séance--fin-de-séance)
  - [Exécution d'une séance — Principes de conception](#exécution-dune-séance--principes-de-conception)
  - [Exécution d'une séance — Bip de cadence, progression et sécurité](#exécution-dune-séance--bip-de-cadence-progression-et-sécurité)
  - [Exécution d'une séance — Cibles et relevés d’exécution](#exécution-dune-séance--cibles-et-relevés-dexécution)
  - [Exécution d'une séance — Sons et annonces](#exécution-dune-séance--sons-et-annonces)
- [Médias pendant l’Exécution](#médias-pendant-lexécution)
  - [RM-203 — Consultation média pendant l’Exécution](#rm-203--consultation-média-pendant-lexécution)
- [Planification](#planification)
  - [Planification et Calendrier](#planification-et-calendrier)
  - [Notifications et rappels](#notifications-et-rappels)
  - [Planification multi-contenus](#planification-multi-contenus)
  - [Vision cible — médias pendant l’Exécution — Cible de planification commune](#vision-cible--médias-pendant-lexécution--cible-de-planification-commune)
  - [Synthèse des parcours du MVP — Principes communs](#synthèse-des-parcours-du-mvp--principes-communs)
  - [Cycle de vie d'une séance — Planification d’un contenu](#cycle-de-vie-dune-séance--planification-dun-contenu)
  - [Planification des créneaux et de leurs contenus — La fréquence d'un contenu : « x fois sur n »](#planification-des-créneaux-et-de-leurs-contenus--la-fréquence-dun-contenu---x-fois-sur-n-)
  - [Planification des créneaux et de leurs contenus — La répétition du créneau](#planification-des-créneaux-et-de-leurs-contenus--la-répétition-du-créneau)
  - [Champs et comportements des fonctionnalités — Calendrier](#champs-et-comportements-des-fonctionnalités--calendrier)
  - [Planifier une Séance ou un Exercice — Règles liées à la couleur](#planifier-une-séance-ou-un-exercice--règles-liées-à-la-couleur)
- [Suivi et synthèse](#suivi-et-synthèse)
  - [Synthèse, Suivi et historique](#synthèse-suivi-et-historique)
  - [Périmètre fonctionnel du MVP — Suivi](#périmètre-fonctionnel-du-mvp--suivi)
  - [Parcours complémentaire 4 — Consulter le suivi des séances — Points d'attention](#parcours-complémentaire-4--consulter-le-suivi-des-séances--points-dattention)
  - [Historisation](#historisation)
  - [Synthèse — séance ou exercice — Statut](#synthèse--séance-ou-exercice--statut)
  - [Suivi et historique des séances — Statut d'une exécution](#suivi-et-historique-des-séances--statut-dune-exécution)
  - [Suivi et historique des séances — Conservation des historiques](#suivi-et-historique-des-séances--conservation-des-historiques)
  - [Suivi et historique des séances — Principes de conception](#suivi-et-historique-des-séances--principes-de-conception)
  - [Synthèse de séance — Règles fonctionnelles](#synthèse-de-séance--règles-fonctionnelles)
  - [Suivi - Séances — Règle fonctionnelle liée à la couleur](#suivi---séances--règle-fonctionnelle-liée-à-la-couleur)
- [Profil et préférences](#profil-et-préférences)
  - [Préférences, sons, voix et vibrations](#préférences-sons-voix-et-vibrations)
  - [Profil — Règles fonctionnelles](#profil--règles-fonctionnelles)
- [Référentiels](#référentiels)
  - [Contrat d’affichage commun aux écrans du MVP — Gestion des référentiels dans les modales de sélection](#contrat-daffichage-commun-aux-écrans-du-mvp--gestion-des-référentiels-dans-les-modales-de-sélection)
  - [Créer ou modifier un exercice — Sélections, créations de référentiels et confirmation d’abandon](#créer-ou-modifier-un-exercice--sélections-créations-de-référentiels-et-confirmation-dabandon)
  - [Règles communes aux sélections et réglages](#règles-communes-aux-sélections-et-réglages)
  - [Exercice — Gestion commune des référentiels de classification](#exercice--gestion-commune-des-référentiels-de-classification)
- [Calculs transverses](#calculs-transverses)
  - [Calculs et progression](#calculs-et-progression)
  - [Calculs des durées et ordre des phases](#calculs-des-durées-et-ordre-des-phases)
  - [Résultats temporels et agrégation du circuit](#résultats-temporels-et-agrégation-du-circuit)
  - [Composition d'une séance — Estimation](#composition-dune-séance--estimation)
  - [Phrase de synthèse des paramètres — Format d'affichage des durées](#phrase-de-synthèse-des-paramètres--format-daffichage-des-durées)
  - [Conventions communes d’interface — Générateur de phrase de synthèse v13](#conventions-communes-dinterface--générateur-de-phrase-de-synthèse-v13)
- [Interface transverse](#interface-transverse)
  - [Navigation principale et articulation des écrans — Enregistrement automatique](#navigation-principale-et-articulation-des-écrans--enregistrement-automatique)
  - [Composer une séance / Modifier une séance — Retour haptique des roulettes](#composer-une-séance--modifier-une-séance--retour-haptique-des-roulettes)
- [Sujets transverses](#sujets-transverses)
  - [Langue, terminologie et accessibilité structurelle](#langue-terminologie-et-accessibilité-structurelle)
  - [Règles RM-213 à RM-221 — consolidation](#règles-rm-213-à-rm-221--consolidation)
  - [Extension validée du modèle — Consolidation du modèle — D-209 à D-217](#extension-validée-du-modèle--consolidation-du-modèle--d-209-à-d-217)
  - [Champs et comportements des fonctionnalités — Règles communes — D-209 à D-217](#champs-et-comportements-des-fonctionnalités--règles-communes--d-209-à-d-217)

## Objet et organisation du chapitre

### Objet

Ce chapitre rassemble les règles fonctionnelles qui s’appliquent à plusieurs écrans ou parcours. Les interactions écran par écran sont définies par les contrats du chapitre 13 ; la navigation et les conventions d’interface communes, par le chapitre 06 ; le rendu visuel, par Figma.

## Séances

### Gestion du Catalogue et des Séances

| ID | Règle |
| --- | --- |
| RM-001 | Une Séance possède un identifiant unique et un nom obligatoire. Son Étiquette est facultative ; lorsqu’elle existe, sa couleur devient la couleur affichée de la Séance. |
| RM-002 | Le Catalogue des séances est l’écran d’accueil après le splash. |
| RM-003 | Une Séance est soit active, soit archivée. Les vues actives excluent les Séances archivées. |
| RM-004 | Toucher le corps d’une carte de Séance active ouvre cette Séance en mode modification. |
| RM-005 | Le glissement sur une Séance active expose uniquement les actions prévues pour ce contexte : `Planifier`, `Dupliquer` et `Archiver`. |
| RM-006 | La duplication crée une copie indépendante de la Séance et de sa Composition. Elle ne crée ni Routine ni Exécution. |
| RM-007 | Une Séance active ne peut pas être supprimée. Elle doit d’abord être archivée, puis supprimée depuis le résultat du filtre `Archivées`. |
| RM-008 | L’archivage supprime les Routines futures dont la Séance est l’unique contenu (D-023) et conserve les Exécutions et leurs Instantanés historiques. Sans Routine associée, l’archivage est immédiat et sans confirmation, puis un snackbar `Séance archivée` propose temporairement `Annuler`. Si au moins une Routine est associée, une confirmation explicite est requise avant l’archivage ; après confirmation, aucun snackbar d’annulation n’est affiché. L’effet sur une Routine à plusieurs contenus reste `À CLARIFIER` (D-328) : ne pas généraliser la suppression à ses autres contenus. [Remplacé le 26/12/2026 par D-718 (registre ch. 07, commit a8169325e ; appliqué le 27/12/2026) : si l’archivage touche au moins une routine active (de programme ou non), une confirmation native nomme chaque routine concernée et ce qui lui arrive (« terminée » ou « continue sans <séance> »), avec Confirmer / Abandonner ; Abandonner n’archive rien. Une routine à séance unique est terminée (créneaux à venir retirés ; créneaux passés, historique et rattachement conservés) — jamais supprimée. Dans un parcours, la séance archivée reste, grisée « archivée », sautée au lancement et hors de la durée, du décompte et du « N » du tableau de bord (D-717) ; le parcours n’est terminé que si toutes ses séances sont archivées. Restaurée, elle redevient disponible dans le parcours ; une routine terminée le reste.] |
| RM-009 | Une Séance archivée peut être restaurée. La restauration ne recrée aucune ancienne Routine. |
| RM-010 | Après restauration, un message `Séance restaurée` propose temporairement `Annuler`. |
| RM-011 | Une Séance archivée peut être supprimée définitivement après confirmation explicite. Cette suppression ne supprime pas ses Exécutions historiques. |
| RM-012 | Le glissement gauche déplace visiblement la carte avec le geste et révèle progressivement les actions placées derrière. Une fois ouverte, la carte se referme uniquement par un glissement droit commencé sur cette même carte ; un glissement droit ailleurs, un appui sur le fond ou un appui sur sa surface principale hors options n’a aucun effet de fermeture. Une seule carte peut exposer simultanément ses actions, sans désactiver les autres contrôles de l’écran. |
| RM-013 | Retirée par v5 R06 : recherche des gestes et du sélecteur d’insertion ; champ de recherche des listes Catalogue non réalisé à ce stade. |
| RM-014 | L’état vide du Catalogue permet de lancer la création de la première Séance. |

### Parcours principal — Créer et exécuter une séance — Points d'attention

- Une séance décrit uniquement son contenu.
- Une séance peut être exécutée immédiatement, sans être planifiée.
- Les modifications d'une séance n'altèrent jamais les exécutions déjà enregistrées.
- La planification des séances est gérée par les routines, décrites dans le parcours dédié.
### Parcours complémentaire 1 — Créer une séance à partir d'une référence — Points d'attention

- La séance créée est totalement indépendante de la séance d'origine.
- Les modifications apportées à l'une n'ont aucun impact sur l'autre.
- La duplication reprend l'intégralité de la structure de la séance et de ses paramètres.
### Parcours complémentaire 3 — Archiver puis supprimer une Séance — Points d'attention

- Une Routine ne modifie jamais le contenu de sa source.
- *Texte identique à celui de la section [« Synthèse des parcours du MVP — Principes communs »](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#synthèse-des-parcours-du-mvp--principes-communs) ; il n’est pas recopié ici.*
- La suppression d'une Routine ne supprime jamais sa source.
- Les exécutions déjà réalisées sont toujours conservées.
- L’archivage d’une Séance supprime les Routines dont elle est l’unique contenu. Une confirmation est requise lorsqu’au moins une Routine est associée ; sans Routine, l’archivage est immédiat avec snackbar `Séance archivée` et `Annuler`. Après une confirmation ayant entraîné une suppression de Routines à contenu unique, aucun snackbar d’annulation n’est affiché et leur restauration n’est pas automatique. Pour les Routines à plusieurs contenus, l’effet reste `À CLARIFIER` (RM-008) ; aucun autre contenu ne peut être supprimé par simple généralisation.
### Catalogue des séances — Suppression d’une Séance

Une Séance non archivée ne peut pas être supprimée. Elle doit d’abord être archivée.

Depuis le résultat du filtre `Archivées`, un glissement gauche déplace la carte et révèle l’action `Supprimer` placée derrière. L’action ouvre une modale de confirmation sur le fond de la liste archivée.

La suppression demande toujours une confirmation explicite. Les Routines à contenu unique associées ont déjà été supprimées lors de l’archivage ; pour une Routine à plusieurs contenus, l’effet de l’archivage reste `À CLARIFIER` (avertissement en tête de chapitre) (D-023). [Remplacé par D-718 (26/12/2026) : aucune Routine n’est supprimée par l’archivage — voir RM-008.]

Après confirmation :

- la Séance est supprimée ;
- les occurrences futures cessent d’être calculées ;
- les Exécutions déjà enregistrées restent conservées dans le Suivi grâce à leur Instantané.

### Catalogue des séances — Archivage

L’archivage retire la Séance de la liste principale.

Si aucune Routine n’est associée, l’archivage est immédiat et ne demande pas de confirmation. Un snackbar `Séance archivée` est affiché avec l’action `Annuler`. `Annuler` restaure immédiatement la Séance dans la liste active.

Si au moins une Routine est associée, une confirmation explicite est demandée avant l’archivage ; après confirmation, les Routines à contenu unique dont elle est la seule source sont supprimées. Pour les Routines multicontenus, l’effet reste `À CLARIFIER` et aucune suppression de leurs autres contenus n’est déduite. Aucun snackbar `Séance archivée` avec `Annuler` n’est affiché après confirmation.

La restauration d’une Séance archivée ne restaure aucune ancienne Routine.

Une Séance archivée est consultable mais ne peut être ni modifiée, ni exécutée, ni planifiée. Elle peut être restaurée ou supprimée depuis le résultat du filtre `Archivées`.

### Catalogue des séances — Séance vide

Le MVP ne comporte pas de statut `Brouillon`.

Une nouvelle Séance n’est enregistrable qu’avec un nom et au moins un Exercice valide ; l’Étiquette est facultative et porte seule la couleur affichée lorsqu’elle est choisie (RM-001, RM-017). Aucun statut `Brouillon` persistant n’est introduit.

Une Séance déjà enregistrée qui se retrouve sans Exercice reste conservée et peut être ouverte pour modification, archivée puis supprimée conformément au cycle de vie. Elle ne peut être ni exécutée ni enregistrée après modification tant qu’au moins un Exercice valide n’a pas été ajouté (RM-017).

### Archives et références hors prototype actif

L’écran/arbre intermédiaire `Une nouvelle exercice / Une séance / Un parcours / Annuler` est supprimé par D-187.

Dans chaque Catalogue, `Créer` ouvre directement la création de l’objet correspondant au Catalogue courant :
- `Catalogue des Exercices` → création d’un Exercice persistant ;
- `Catalogue des Séances` → création d’une Séance ;
- `Catalogue des Parcours` : ancienne cible retirée (D-328) ; le segment Parcours n’existe plus (D-324).

Cette règle n’active pas les Parcours dans T03/MVP. Les anciennes frames Figma `3787:5148` et `3841:8375`, ainsi que leurs captures physiques, sont conservées uniquement pour traçabilité et ne constituent plus des états fonctionnels à implémenter.

### Cycle de vie d'une séance — Suppression d'une séance

Une séance active ne peut pas être supprimée : elle doit d'abord être archivée, puis supprimée depuis le résultat du filtre `Archivées` (RM-007, D-121).

La suppression est définitive.

La suppression d'une séance archivée demande une confirmation explicite (RM-011).

Les Routines à contenu unique associées ont déjà été supprimées lors de l’archivage (RM-008) ; le cas multicontenu reste `À CLARIFIER`.

Les exécutions déjà enregistrées restent conservées dans l'historique.

### Étiquettes de la séance — Règles fonctionnelles

- Étiquette et couleur de Séance désignent la même classification visuelle : il n’existe pas de couleur indépendante de l’Étiquette ;
- l’ouverture de la modale ne modifie pas les autres données de Composition ;
- la création d’une nouvelle Étiquette se fait depuis la modale sans écran autonome ;
- les valeurs `Marathon`, `Hyrox`, `Vacances d'été` et `Challenge groupe` sont des exemples Figma et non un référentiel statique imposé ;
- les Catégories sont réservées aux Exercices et ne doivent plus être utilisées comme classification de la Séance.

## Exercices

### Mouvement, filiation et niveaux

D-437 à D-440, validées le 23/10/2026. Cette section intègre les règles normatives de la spécification v0.4 et remplace, sur les points explicitement indiqués, les règles antérieures. Les identifiants MFN sont désormais les références de ces règles dans ce chapitre ; ils ne remplacent pas les identifiants RM existants. La livraison du code reste à réaliser. D-445 actualise ces règles : mouvement est utilisé dans le modèle et dans l’interface.


### 1. Finalité et concepts

#### MFN-01 — Séparer le mouvement de ses paramètres

**Règle normative.**

Un Exercice associe un Mouvement à des paramètres d’exécution. Plusieurs exercices peuvent partager le même mouvement avec des paramètres différents. Le mouvement n’est ni une séance imbriquée ni une étape supplémentaire de la composition : la structure autorise des exercices directs de séance ou de cycle et des circuits facultatifs (D-451).

| Concept | Responsabilité |
|---|---|
| Mouvement | Identité du geste ou de sa variante précise, nom, description en étapes, médias, catégorie, zones corporelles et structure ordonnée des phases |
| Exercice du Catalogue, `ActivityDefinition` | Mouvement associé à des paramètres d’exécution ; objet sélectionnable, planifiable et exécutable |
| Exercice de séance, `SessionActivity` | Occurrence avec identifiant propre, référence directe au mouvement et paramètres locaux indépendants |
| Instantané d’exécution | Données figées au démarrage ; les résultats sont rattachés à l’exécution et à ses occurrences/séries/passages |
| Groupe de niveaux | Relation de progression entre plusieurs mouvements ; aucun objet « niveau » autonome |

Exemples : squats 3 × 10 et squats 4 × 8 partagent un mouvement ; pompes classiques et pompes sur les genoux peuvent être deux mouvements d’un même groupe de niveaux. Planche 30 s, 45 s et 60 s ne crée pas trois mouvements : seuls les paramètres changent.

### 2. Répartition des propriétés

| Propriété | Portée cible | Statut / précision |
|---|---|---|
| Nom, description en étapes, médias | Mouvement | Règle normative |
| Catégorie, zones corporelles | Mouvement | Catégorie proposée depuis le niveau d’origine, librement modifiable ; aucune égalité imposée |
| Nature, libellés et ordre des phases | Mouvement | Structure et libellés portés par le mouvement |
| Durées des phases, répétitions réglables | Paramètres d’exécution | Validé ; ne crée pas de nouveaux réglages de répétition de phase dans cette version |
| Mode Durée / Répétitions et cible chiffrée / À l’échec | Paramètres d’exécution | Vocabulaire aligné sur le code actuel : À l’échec est une cible, pas un troisième mode |
| Nombre de séries, séries variables, charge, pauses | Paramètres d’exécution | Règle normative |
| Changement de côté, ordre des côtés, pause entre côtés | Paramètres d’exécution | Modifiables dans la Composition selon les contraintes existantes |
| Cadence, compte à rebours et fin propres à l’exercice | Paramètres d’exécution | Maintien du modèle existant |
| Récupération après exercice | Occurrence de séance | Règle existante conservée ; ne devient pas un attribut du mouvement ou de la définition Catalogue |
| Identité de provenance | Occurrence puis instantané | Filiation figée vers le mouvement |

#### MFN-02 — Phases

**VALIDÉ** : la structure du geste appartient au mouvement ; les valeurs temporelles et répétitions réglables appartiennent aux paramètres d’exécution. Une différence portant uniquement sur ces valeurs ne crée pas un niveau de mouvement.

Modifier la structure des phases peut constituer une variante du mouvement. Une simple correction de libellé peut conserver son identité. L’application ne déduit pas automatiquement la portée sémantique du changement.

**Éligibilité corrigée — PHC-20261026 :** Les phases forment un motif cyclique de guidage : un passage complet correspond à une répétition guidée. Chaque phase conserve une durée en secondes. La somme des phases est la durée du motif, jamais la durée cible de la série. [Remplacé le 09/11/2026 pour une série en Durée chiffrée — D-514 (Hermann, recette PRE-10) : la durée de la série doit être au moins égale à la durée du motif et en être un multiple ; plus courte, elle est signalée et bloque l’enregistrement ; non multiple, l’utilisateur choisit l’arrondi au multiple inférieur ou supérieur.] Les modes Durée et Répétitions, avec cible chiffrée ou À l’échec, sont compatibles ; seules les séries variables restent incompatibles avec les phases. [remplacé par D-446 du 26/10/2026 : les phases sont aussi compatibles avec les séries variables ; une seule séquence de phases et de durées, commune à toutes les séries] La condition d’arrêt appartient à la série. En Durée chiffrée, la cible indépendante termine la série à échéance, même au milieu d’une phase. À l’échec, le guidage boucle jusqu’à Suivant. En Répétitions chiffrées, R motifs donnent une durée nominale R × somme des phases ; Suivant conserve la validation manuelle existante. Chaque nouvelle série recommence à la première phase. Les cycles guidés ne prouvent pas les répétitions effectivement réalisées.

**Structure modifiable au Catalogue, y compris après utilisation.** Les corrections de contenu ou de découpage restent possibles au travers du dialogue MFN-08. Depuis une occurrence, le crayon ouvre la correction du mouvement partagé selon MFN-08 ; l’instantané déjà démarré reste figé.

Le comportement antérieur de normalisation des phases est délibéré (FR-3, FR-9, AD-20, D-371), et non une simple facilité d’éditeur. Ses trois effets sont traités séparément :

1. **Phase à durée 0 ou vide :** la suppression silencieuse disparaît. La phase reste présente avec une durée non renseignée. L’enregistrement de l’exercice édité est refusé tant que la durée manque. Retirer une phase exige le geste explicite de retrait. Le cas particulier des exercices frères incomplets après correction partagée est défini en MFN-08.
2. **Retrait jusqu’à une phase :** retirer l’avant-dernière phase efface la structure ; la cible de série reste inchangée (PHC-20261026). La règle de phase unique D-371 est conservée mais déclenchée au mouvement de retrait, et non par nettoyage silencieux des durées. Le contrôle de retrait doit permettre cette transition.
3. **Libellé vide d’une phase ajoutée :** le nommage par défaut reste inchangé. Il intervient sur une phase ajoutée, dans un changement structurel déjà couvert par le dialogue, puis le nom est stocké comme un libellé ordinaire.

Dans les paramètres locaux, ces transformations de structure ne se déclenchent pas ; elles relèvent de l’édition du mouvement partagé. Une durée vide empêche simplement d’enregistrer ; une contrainte de format ne permet pas de supprimer silencieusement une phase.

**Identité des phases :** réutiliser `WorkPhase.id`, entier ≥ 1, unique dans la structure, persisté et conservé par clonage. La clé complète est mouvement + identifiant de phase. Un **compteur monotone porté par le mouvement** attribue les identifiants ; retirer une phase ne permet jamais de réutiliser son identifiant. Le déplacement conserve les associations structure/valeurs.

Le modèle actuel initialise le prochain identifiant depuis le maximum présent ; cette méthode peut réutiliser un identifiant supprimé après réouverture et doit être remplacée. La réutilisation du mécanisme d’identité existant ne dispense donc pas de corriger sa stratégie d’allocation.

Les types sont séparés : structure et libellés sur le mouvement ; paramètres Catalogue contenant des couples `{ phaseId, durationSeconds }` ; représentation résolue de l’instantané contenant le libellé et les valeurs nécessaires à l’exécution. Aucun libellé Catalogue ne devient une seconde source modifiable dans les paramètres.

### 3. Filiation vers le mouvement

#### MFN-03 — Identité statistique

Une `ActivityDefinition` référence directement un mouvement et porte ses paramètres propres. Une `SessionActivity` possède son identifiant et référence **directement le mouvement**, sans dépendance de contenu envers l’exercice Catalogue ; elle porte une copie locale complète des paramètres au moment de l’insertion, puis les conserve indépendamment. Elle ne conserve pas une copie modifiable du nom, de la description, des médias, de la catégorie, des zones ni de la structure des phases.

Les corrections du Mouvement local, partagé entre les Exercices et Séances d'une même installation, sont visibles à la prochaine lecture ; aucune propagation de copies entre ces objets locaux n’est nécessaire. Pour une fiche distribuée entre utilisateurs, la révision reste non appliquée tant que le destinataire n'a pas choisi « Mettre à jour » (BIB-12). Modifier les paramètres Catalogue ne modifie pas ceux des séances. Supprimer ou archiver la définition Catalogue ne casse pas les occurrences.

Au démarrage, résoudre le contenu courant avec les paramètres de l’exercice puis construire un instantané autonome. Cet instantané, l’exécution déjà démarrée et les historiques ne changent plus avec le mouvement. Leur `sourceMovementId` conserve l’identité exécutée, sans rang stocké ; la classification actuelle peut être résolue séparément à la lecture.

Les relations actives vers le mouvement doivent rester intègres, depuis les définitions **et les occurrences de séance**. L’absence de contrainte référentielle et la tolérance d’orphelins concernent la filiation des instantanés, pas le contenu vivant. La suppression explicite d’un mouvement encore référencé par un exercice est interdite ; son parcours reste dans C08. La suppression du dernier exercice ne supprime jamais le mouvement : un mouvement peut exister sans exercice et reste recherchable.

La référence `movementId` est obligatoire sur les objets vivants Catalogue et séance. L’identité du mouvement d’une occurrence n’est pas réécrite en place pour simuler un autre mouvement : remplacer cette occurrence. L’instantané porte `sourceMovementId` obligatoire, sans cascade ni jointure obligatoire, et conserve sa filiation même après suppression permise du mouvement. Aucun rang dans ces identifiants. Deux paramètres différents sur le même mouvement peuvent se regrouper ; deux niveaux restent deux identités, sous réserve des conditions de comparabilité.

#### MFN-04 — Création directe et cycle de vie du mouvement

Un mouvement enregistré peut exister sans exercice. Supprimer son dernier exercice Catalogue ou sa dernière occurrence de séance ne le supprime pas ; aucun ramassage automatique. Le catalogue d’entretien peut le présenter et la recherche de création le proposer, y compris lorsqu’il a été créé localement.

Créer localement dans une séance ne publie pas automatiquement une définition Catalogue. Enregistrer la création du mouvement et son occurrence dans la transaction du brouillon ; annuler ne laisse aucun résidu. Le maintien d’un mouvement isolé concerne les créations enregistrées, pas les brouillons abandonnés. La suppression explicite reste distincte et son périmètre relève de C08 ; l’intégrité active MFN-03 doit être conservée.

### 4. Niveaux et progression

#### MFN-05 — Progression linéaire

**VALIDÉ :** un mouvement appartient au maximum à un groupe de niveaux. Le groupe présente une progression linéaire ordonnée explicitement par l’utilisateur, sans branchement.

Le niveau suivant est le membre suivant de cet ordre. Il ne constitue ni une recommandation automatique ni un passage automatique. Les conditions de passage et le niveau courant de l’utilisateur restent hors périmètre.

Le groupe n’est pas présenté comme un objet autonome nommé. Le mouvement porte l’appartenance et une clé de tri. Le rang et le total affichés sont dérivés. Aucun objet Niveau et aucun numéro de rang persistant ne sont nécessaires au Catalogue.

Règles :

- Un mouvement neuf commence sans groupe ; le groupe est créé lors du rattachement explicite d’une seconde variante.
- Tous les exercices partageant un mouvement partagent son niveau.
- Le nom principal est unique selon la clé canonique espaces/casse/accents ; les alias peuvent être partagés.
- L’appartenance est toujours choisie par l’utilisateur. Une suggestion ne crée aucun rattachement automatique.
- Retirer un membre ne modifie pas le contenu ni l’identité des autres. Leur rang et le total affichés peuvent changer.
- Un déplacement dans le groupe n’est pas une modification du geste et ne déclenche pas le dialogue de correction.

Un niveau créé s’insère avant ou après son origine selon le choix Plus facile que X / Plus difficile que X. L’ordre se modifie par glissement. Un groupe réduit à un membre par disparition subie (archivage ou suppression) conserve son identifiant et masque rang et total. La sortie explicite du dernier couple efface au contraire groupe et clé de tri des deux membres (D2–D4 du 28/10). Le groupe étant un identifiant partagé sans contenu propre, retirer son dernier membre ne demande aucun nettoyage.

La catégorie est reprise depuis le niveau d’origine puis reste librement modifiable, sans contrainte d’égalité entre niveaux.

Le retrait, le rattachement ou la réorganisation d’un groupe ne fusionne jamais des identités de mouvement. Le rapprochement de doublons identiques est une autre opération.

#### Comptage et combinaison des critères dans les Catalogues — PRE-9

[Spécification fonctionnelle finalisée des zones de contexte](../KODJO-Zones-contexte-catalogues-PRE9-2026-10-30.md) ; contrat CE-CAT-CTX-01.

- **Mouvements** : deux compteurs de première ligne « N familles · N mouvements », activables exclusivement, désélectionnables au deuxième appui, intégrés au filtrage avec recherche et autres filtres. Le compte Familles désigne les familles ayant **au moins une carte effectivement affichée** ; le compte Mouvements désigne **les cartes effectivement affichées**, pas les membres masqués d'une pile repliée. Les deux comptes se recalculent depuis le résultat affiché.
- **Séances** : « Un exercice N | Plusieurs N ». Chaque N reflète le nombre réel de Séances correspondant à cette vue ; les nombres ne sont pas interactifs. Le comportement mutuellement exclusif et désélectionnable de la bascule reste inchangé.
- **Résultats** : sur les écrans filtrés ou archivés, « N résultats » représente le nombre d'éléments de liste après combinaison de la recherche et des filtres actifs. La mise à jour est immédiate ; singulariser uniquement « 1 résultat ».
- Ces données dérivées ne deviennent pas de nouvelles propriétés persistées des Mouvements, familles ou Séances ; le tri, l'archivage et les identités conservent leur portée actuelle.

#### Réordonnancement des niveaux depuis le catalogue des mouvements — 27/10/2026

**Actualisation du 28/10/2026.** Les [règles A à E](../DSF-FAMILLES-CATALOGUE-MOUVEMENTS-2026-10-28.md) étendent le même geste à la composition des familles. Les anciennes règles 2 à 4 et la proposition alors différée restent dans l'annexe Historique des consolidations ; elles ne bornent plus les règles actuelles. Numérotation 1 à 9 conservée ; règles 6 à 8 au chapitre 09. Contrat CE-MVT-03.

##### Règle 1 — geste, précisé par A et C5

Un appui long sur une carte arme son déplacement en place, sans écran ni panneau intermédiaire. Une famille repliée se déplie avant de choisir la position ou à l'approche d'un mouvement entrant [à l'arrêt de la carte portée sur la famille, recette du 28/10/2026]. Les pastilles se recalculent pendant le geste.

##### Règle 2 — portée du déplacement, reformulée le 28/10

Le dépôt entre les membres de sa propre famille en modifie l'ordre. Sortir de l'emprise verticale du filet détache le mouvement (B) ; le dépôt d'un mouvement sans famille sur une carte crée ou rejoint une famille (C). Un membre ne peut pas être lié directement à une autre carte : il doit d'abord sortir librement puis être lié lors d'un second geste. Aucun rattachement automatique ni fusion rétroactive.

##### Règle 3 — application immédiate, reformulée le 28/10

Toute opération de ce geste s'applique au relâchement, sans état provisoire persistant. Le simple réordonnancement ne produit aucun message. Le changement d'appartenance donne un message temporaire au-dessus de la navigation, avec Annuler pendant 3 secondes (E). La prévisualisation pendant le geste ne constitue pas une sauvegarde.

##### Règle 4 — aucun mode, aucun bouton, reformulée le 28/10

Ni mode d'organisation ni bouton de validation. Aucun menu de retrait ou de suppression de famille. Les validations des formulaires de création/modification et les choix Plus facile / Plus difficile de l'action Ajouter un niveau restent inchangés.

##### Règle 5 — ordre affiché, inchangé

Le niveau le plus élevé figure en haut. Le filet vertical est l'unique indicateur de famille : longueur inchangée pour réordonner, raccourcie pour sortir, allongée pour entrer, naissance pour créer et disparition pour dissoudre le dernier couple. Aucun anneau, teinte d'acceptation ou invite textuelle pendant le geste ; pastilles et reflux des cartes complètent la lecture.

##### Règle 9 — cohabitation avec le menu existant, inchangée

D-448 point 9 maintient Réordonner les niveaux à la racine du menu Niveau, dans les trois contextes. Le menu et le geste de réordonnancement depuis le catalogue produisent le même résultat. Les opérations de composition B à D ne créent pas de nouvelles actions de menu.

#### Composition des familles depuis le catalogue — règles A à E, 28/10/2026

Référence normative complète : [spécification des familles](../DSF-FAMILLES-CATALOGUE-MOUVEMENTS-2026-10-28.md). A : ordre interne ; B : sortie prévisualisée puis validée au relâchement, même en tête de liste, position finale donnée par le tri ; C : liaison d'un mouvement sans famille à la position choisie, y compris entre membres d'une famille de trois ou plus ; D : dissolution par sortie du dernier couple, deux appartenances effacées ; E : application immédiate, message uniquement si appartenance changée, Annuler, 3 secondes. C08 est clos pour ces opérations ; la suppression d'un mouvement reste une opération distincte.

### 5. Création et sélection

#### MFN-06 — Créer un exercice

**Portée précisée le 28/10 :** l’insertion avant/après origine selon Plus facile / Plus difficile relève de la création par Ajouter un niveau (MFN-07), pas du dépôt d’un mouvement existant ; pour ce dépôt, la position détermine le rang, même dans une famille de trois membres ou plus (C3/C7).

La saisie du nom déclenche le rapprochement défini par R02–R07 de la spécification v7 ; les tests de référence sont automatiques. Noms principaux uniques après normalisation espaces/casse/accents : contrôler à la frappe et à la sauvegarde ; exclure le mouvement édité de sa propre collision. Les alias peuvent être communs à plusieurs mouvements ; un seul résultat par identité.

Le panneau sous le nom propose au plus cinq résultats [30/10/2026, contre-recette PRE-9 n° 1 (Hermann) : « Ne pas limiter à 5 le nombre de résultats » — tous les résultats sont listés ; voir ch07 « Contre-recette PRE-9 n° 1 ».], sans réordonnancement sous appui. **Dans le parcours Créer un Mouvement**, la carte Résultat porte uniquement l'action visible « Ajouter un niveau » ; elle n'affiche pas de bouton « Utiliser ce mouvement ». **Dans le parcours Créer un Exercice depuis la Composition**, la carte Composition ne porte aucun bouton. Le choix du Mouvement conserve les interactions de sélection prévues par le contexte d'ouverture ; la présence ou l'absence du bouton ne modifie pas les règles d'identité. Entrée valide le nom, jamais une sélection. L’accès explicite à la recherche reste disponible ; elle inclut tous les mouvements disponibles, même sans exercice ou créés dans une séance. Voir CE-MVT-RESULT-01 et la spécification PRE-9 des résultats de recherche. Sélection explicite, jamais fusion ni écrasement silencieux des informations saisies.

Utiliser reprend le contenu courant du mouvement et laisse définir les paramètres. Variante suit MFN-07 ; indépendant crée sans groupe. L’unicité interdit deux créations homonymes mais ne détecte pas deux noms différents pour le même mouvement. Aucun rapprochement rétroactif des records ; relier deux mouvements comme niveaux ne fusionne pas leurs performances.

#### MFN-07 — Créer un niveau

Depuis un résultat de recherche ou Ajouter un niveau, choisir Plus facile / Plus difficile : insertion avant / après l’origine ; première variante = groupe de deux membres. Créer ensemble le mouvement distinct et l’exercice associé.

Description et médias vierges ; catégorie et zones reprises, modifiables selon les règles existantes. Conserver le nom commencé et afficher l’invite grise (compléter le nom), non persistée ; elle disparaît à la reprise de saisie sans effacer le nom. La similarité est désactivée après choix de variante ; l’unicité reste contrôlée à la sauvegarde. Aucune seconde question de correction de l’origine.

Commande Niveau active hors crayon ; Changer / Ajouter / Réordonner sont distincts. Dans le Catalogue, naviguer vers le mouvement choisi puis désigner explicitement un exercice si plusieurs paramètres existent. L’ancienne quatrième action glissée Nouveau niveau n’est pas réintroduite.

### 6. Modification du contenu partagé

#### MFN-08 — Édition directe, correction partagée et nouvelle identité

Les paramètres restent directement modifiables. Le crayon ouvre un brouillon du **mouvement partagé** depuis le Catalogue, une reprise en création ou une occurrence de séance. Nom, alias, description, médias, catégorie, zones et structure des phases sont du contenu ; la commande Niveau reste active indépendamment du crayon.

À l’enregistrement d’une modification d’un mouvement existant :

| Condition | Dialogue / résultat |
|---|---|
| Nom modifié, avec ou sans autre exercice et avec ou sans historique | Toujours : Mettre à jour ce mouvement / Créer un nouveau mouvement / Annuler ; choix explicite, sans présélection |
| Nom inchangé, contenu modifié, au moins un autre exercice lié ou une exécution enregistrée | Confirmation de mise à jour uniquement : Annuler / Confirmer |
| Nom inchangé, contenu modifié, ni autre exercice lié ni exécution enregistrée | Sauvegarde silencieuse du même mouvement |
| Aucun changement de contenu ; paramètres seuls ; reclassement seul | Aucun dialogue de mouvement |

Le changement de nom est une modification du nom effectivement enregistré ; une variation de casse ou d’accent peut donc être une correction à confirmer, même si la clé d’unicité reste identique. Le contrôle d’unicité exclut l’identité en cours d’édition ; une création distincte doit disposer d’une clé différente des mouvements existants.

« Autre exercice » couvre les définitions Catalogue et les occurrences persistées de séance utilisant le mouvement, hors objet édité ; les lignes sont comptées une fois, sans multiplication par les séries, tours ou planifications. Les occurrences historisées sont traitées par la condition d’existence d’une exécution, pas ajoutées au compteur d’exercices. L’existence se recherche par identité de mouvement, pour SESSION comme ACTIVITY, et non par nom. Une séance simplement enregistrée n’est pas une exécution passée. Aucun indicateur d’utilisation irréversible déclenché par insertion n’est requis.

Le dialogue indique la portée réelle et le nombre d’autres exercices concernés ; zéro autre exercice ne masque pas l’enjeu historique. Un renommage corrigé conserve l’identité : les anciens et nouveaux noms peuvent légitimement partager leurs performances. Créer un nouveau mouvement conserve l’original et rattache l’exercice édité à la nouvelle identité. Depuis une séance, ce choix remplace l’occurrence par une nouvelle occurrence dans le brouillon ; les exécutions antérieures gardent leur filiation. Le rattachement éventuel à un groupe reste explicite. [arbitrage de Hermann du 26/10/2026 (Q10) : aucun rattachement automatique au groupe après « Créer un nouveau mouvement » ; rattachement ultérieur par C08, différé]

Annuler conserve le brouillon et ne persiste rien. Confirmer reste visible mais indisponible avant sélection lorsqu’un choix est requis. Une variante explicitement choisie et un mouvement neuf sont des créations : pas de seconde question sur la correction de l’origine. Aucun bouton additionnel de création distincte dans l’édition n’est ajouté ; la recommandation antérieure de ce second mécanisme est retirée. L’application ne déduit pas la différence sémantique entre correction et nouveau mouvement.

La structure des phases appartient au mouvement ; les valeurs restent propres à chaque définition et occurrence. Dans une **correction du même mouvement**, conserver les valeurs des phases conservées par `WorkPhase.id` stable ; ne pas réutiliser un identifiant supprimé. Une nouvelle phase n’hérite d’aucune durée inventée. [31/10/2026, A.2b (Hermann, 30 et 31/10) : la durée par défaut facultative d’une phase du mouvement n’est reprise qu’à la création d’un NOUVEL exercice ; elle ne modifie jamais les valeurs d’une définition ou d’une occurrence existante (« Inchangés »).] [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e (Hermann) : une valeur par défaut AJOUTÉE (ou changée) sur un Mouvement remplit les durées VIDES de phase de même identité des Exercices liés — occurrences des Séances enregistrées et Exercices du Catalogue —, marqués « Paramètre à vérifier » (orange) jusqu'à l'ouverture de leur feuille des paramètres ; une durée déjà renseignée reste inchangée ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 — contrôle (phases, feuille des paramètres, valeurs par défaut) ».] Les exercices concernés peuvent rester explicitement incomplets après la correction partagée ; les signaler et demander la complétion avant leur prochain lancement. L’exercice directement édité reste soumis à sa validation normale. Ne pas imposer la complétion immédiate de tous les autres exercices.

Dans un **changement de mouvement/niveau**, transférer par rang, jamais par égalité d’identifiants entre mouvements : sans→sans, durée reprise ; sans→phases, durées vides ; phases→sans, cible de série conservée (jamais remplacée par la somme) ; phases→phases, rangs communs repris, surplus source abandonné, surplus cible à compléter. [31/10/2026, A.2b — réponse de Hermann : « les durées par défaut de toutes les phases sont reprises ». Lecture appliquée : lors d'un changement de niveau, toute phase du mouvement choisi qui porte une durée par défaut la reçoit (elle remplace la durée locale du même rang) ; une phase sans durée par défaut suit la règle ci-dessus (durée locale du même rang, sinon vide). Voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] Mode, séries, cibles, pauses, charge, côtés, récupération et position sont conservés sous les contraintes existantes. Annuler restitue intégralement l’occurrence précédente.

La lecture partagée supprime la synchronisation du contenu, pas la vérification de compatibilité des paramètres. Le moteur ne lance pas un exercice incomplet et ne relit aucun mouvement après création de l’instantané.

### 7. Composition, Catalogue et historique

#### MFN-09 — Composition et exception de création locale

L’occurrence lit le mouvement courant et garde ses paramètres locaux, sa position et sa récupération. [appliqué intégralement dans PRE-7 : arbitrage de Hermann du 26/10/2026 (Q1), aucune copie persistante du contenu partagé ; voir l’annotation de D-445 au chapitre 07] Le contenu est initialement en lecture seule ; le crayon permet sa modification partagée selon MFN-08, y compris depuis une séance. Ce n’est pas une modification locale silencieuse d’une copie de contenu. Paramètres et commande Niveau restent actifs hors crayon.

Un changement de niveau ou une création distincte remplace l’occurrence par une nouvelle identité d’occurrence dans le brouillon, référençant le mouvement choisi ; validation atomique, annulation intégrale. Aucun exercice Catalogue n’est créé automatiquement par le remplacement. Les anciennes exécutions gardent leur identité et leur contenu.

Duplication : nouvel identifiant d’occurrence, même référence au mouvement, copie indépendante des paramètres. Le suffixe système de duplication (copie) reste une distinction locale de présentation [arbitrage de Hermann du 26/10/2026 (Q3) : attribut d’occurrence non éditable, le numéro de copie, affiché après le nom du mouvement ; libellé inchangé ; ni nom propre de l’occurrence ni nouveau mouvement] ; il ne modifie pas le nom unique du mouvement. [09/12/2026, recette iPhone (Hermann : « lorsqu'on copie un exercice, il faut retirer l'information "(copie N)" dans le titre de l'exercice. Il n'est plus nécessaire de changer le nom. ») : remplacé pour la duplication d'un Exercice de Séance — la copie garde le titre de sa source, sans suffixe ni numéro de copie ; les copies existantes gardent le leur. Duplication de Séance inchangée.] Les contraintes existantes de mode, côtés et format restent inchangées.

La structure des phases appartient au mouvement ; les valeurs restent propres à chaque définition et occurrence. Dans une **correction du même mouvement**, conserver les valeurs des phases conservées par `WorkPhase.id` stable ; ne pas réutiliser un identifiant supprimé. Une nouvelle phase n’hérite d’aucune durée inventée. [31/10/2026, A.2b (Hermann, 30 et 31/10) : la durée par défaut facultative d’une phase du mouvement n’est reprise qu’à la création d’un NOUVEL exercice ; elle ne modifie jamais les valeurs d’une définition ou d’une occurrence existante (« Inchangés »).] [Remplacé en partie le 31/10/2026, recette iPhone n° 2, constat e (Hermann) : une valeur par défaut AJOUTÉE (ou changée) sur un Mouvement remplit les durées VIDES de phase de même identité des Exercices liés — occurrences des Séances enregistrées et Exercices du Catalogue —, marqués « Paramètre à vérifier » (orange) jusqu'à l'ouverture de leur feuille des paramètres ; une durée déjà renseignée reste inchangée ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 — contrôle (phases, feuille des paramètres, valeurs par défaut) ».] Les exercices concernés peuvent rester explicitement incomplets après la correction partagée ; les signaler et demander la complétion avant leur prochain lancement. L’exercice directement édité reste soumis à sa validation normale. Ne pas imposer la complétion immédiate de tous les autres exercices.

Dans un **changement de mouvement/niveau**, transférer par rang, jamais par égalité d’identifiants entre mouvements : sans→sans, durée reprise ; sans→phases, durées vides ; phases→sans, cible de série conservée (jamais remplacée par la somme) ; phases→phases, rangs communs repris, surplus source abandonné, surplus cible à compléter. [31/10/2026, A.2b — réponse de Hermann : « les durées par défaut de toutes les phases sont reprises ». Lecture appliquée : lors d'un changement de niveau, toute phase du mouvement choisi qui porte une durée par défaut la reçoit (elle remplace la durée locale du même rang) ; une phase sans durée par défaut suit la règle ci-dessus (durée locale du même rang, sinon vide). Voir ch07 « A.2b et B.4b — précisions de Hermann du 31/10/2026 ».] Mode, séries, cibles, pauses, charge, côtés, récupération et position sont conservés sous les contraintes existantes. Annuler restitue intégralement l’occurrence précédente.

La lecture partagée supprime la synchronisation du contenu, pas la vérification de compatibilité des paramètres. Le moteur ne lance pas un exercice incomplet et ne relit aucun mouvement après création de l’instantané.

#### MFN-10 — Catalogue et duplication

Le catalogue des mouvements est un contexte d’entretien ; la recherche et la sélection restent dans le parcours de création, y compris depuis une séance. Les groupes peuvent être présentés en piles ; un mouvement seul ne constitue pas une pile. Ne pas confondre famille de niveaux et exercices ayant le même mouvement. [précisé par les arbitrages de Hermann du 27/10/2026, chapitre 07 : rang le plus haut en tête de pile, pile dépliée au toucher ; filtres et recherche selon la règle Q3 définitive ; un Mouvement utilisé par un Exercice persisté ne s'archive pas ; un membre archivé garde sa place et son rang ; un archivé n'est pas proposé à la création d'un Exercice] [b8-3, 28/10/2026 : les rangs affichés des membres actifs sont recalculés sur les seuls actifs ; le rang conservé est celui de l'archivé dans la famille complète.]

Dupliquer une ActivityDefinition crée une nouvelle définition avec le même mouvement et une copie de ses paramètres, sans créer un niveau. Les résumés de paramètres distinguent les exercices ; aucun choix implicite de paramètres pour une ligne regroupée. Aucun alias propre à l’exercice ; les alias du mouvement participent à la recherche.

Affichage : Niveau N dans une pastille ; commande vide Niveau ; sans pastille, suffixe - Nn auprès du nom, absent sans groupe. Rang et suffixe dérivés ; aucun suffixe dans le nom ni dans la clé unique. Nombre de niveaux non plafonné ; accessibilité et choix donnent le rang/total réels. Les lignes compactes historiques restent sans rang.

C08 est différé : ne pas déclarer rattachement, détachement ou suppression hors MVP. Retirer du groupe ne supprime pas le mouvement ; supprimer le dernier exercice le laisse survivre.

#### MFN-11 — Présentation historique


**Historique :** contenu, nom copié, paramètres et relevés restent figés. Aucun rang ni total n’est stocké. La classification actuelle se résout à la lecture par filiation selon D-445 / MFN-11 ; les lignes compactes du Suivi 1992:8996 restent sans rang affiché.

### 8. Base vierge et records

#### MFN-12 — Démarrage sur base vierge

**VALIDÉ :** aucune reprise des données de l’installation précédente n’est requise. Le nouveau schéma est initialisé vide de données utilisateur, avec les seuls référentiels et valeurs initiales nécessaires au fonctionnement. L’utilisateur reconstruira ses exercices et séances.

**Assouplie par Hermann les 23 et 24/10/2026 (D-440 annotée) :** la conservation des données est privilégiée quand elle est simple et fiable ; les préférences du Profil, les Catégories et les Zones corporelles sont conservées avec leurs personnalisations (précision de Hermann du 24/10/2026) ; les Exercices, les Séances et leurs associations sont réinitialisés une seule fois, par la migration qui installe le nouveau schéma (migration 012), en préservant l’intégrité référentielle, avec un avis à l’utilisateur et une information préalable de Hermann avant le premier chargement sur l’iPhone de recette ; aucune réinitialisation aux démarrages suivants. La filiation des occurrences existantes n’étant pas reconstituable (aucun lien occurrence → définition), leur conversion n’est pas retenue. Le paragraphe précédent vaut donc pour les Exercices et les Séances ; les préférences du Profil, les Catégories et les Zones corporelles ne sont pas réinitialisées.

**Annotation du 26/10/2026 (arbitrage de Hermann, Q1 et Q2) :** C05 étant appliqué intégralement dans PRE-7 (annotation de D-445 au chapitre 07), une migration 013 de réinitialisation ponctuelle, distincte de la migration 012 qui reste inchangée, conserve le Profil, les Catégories, les Zones corporelles et les Étiquettes, avec leurs personnalisations, et réinitialise les Mouvements, les groupes de Niveaux, les Exercices et les Séances, ainsi que leurs associations devenues obsolètes. Aucune autre donnée n’est supprimée sans nécessité réelle ; la migration s’exécute une seule fois, sans réinitialisation aux démarrages suivants. Elle est testée sur une copie de base, et Hermann est prévenu avant l’installation de la version qui l’exécute sur son iPhone de recette.

Aucune conversion, reconstitution de filiation, conservation d’identifiants antérieurs, déduplication historique ou lecture des anciens formats n’est exigée pour cette transition. Toute occurrence créée dans le nouveau modèle porte sa filiation, y compris en création locale. `movementId` et `sourceMovementId` sont non nuls ; aucune exception de migration ne subsiste.

La procédure de réinitialisation de l’installation existante doit être explicite et limitée à cette transition. Le simple redémarrage de la nouvelle version conserve les données recréées. Les paramètres locaux et instantanés produits ensuite sont conservés selon D-445 ; les références actives au mouvement restent intègres, les instantanés restent autonomes.

#### MFN-13 — Frontière du calcul de records

La filiation constitue la clé de regroupement, pas une garantie de comparabilité. Charge, côté, volume, fenêtre temporelle et protocole sont des dimensions de comparaison séparées. Les mesures réalisées doivent être distinguées des paramètres prévus.

Hors périmètre : saisie généralisée des résultats chiffrés, charge réelle distincte, moteur et affichage des records, niveau courant de l’utilisateur, passage automatique de niveau, progressions ramifiées, contenus livrés, fusion rétroactive d’identités. Les records de circuits nécessitent une définition propre du circuit comparable ; ils ne sont pas rendus calculables par le seul mouvement.

D-403 n’est pas réouvert automatiquement : l’usage de la charge pour calculer une performance nécessitera une décision explicite.


#### Scénarios d’acceptation MFN

Les identifiants AC ci-dessous sont à citer sous la forme MFN/AC pour les distinguer des autres recettes du dépôt. Ces scénarios sont des exigences, pas des tests déclarés exécutés.


| ID | Situation | Résultat attendu |
|---|---|---|
| MFN/AC01 | Deux exercices du même mouvement avec 3 × 10 et 4 × 8 | Identifiants d’exercice distincts, identité de mouvement commune |
| MFN/AC02 | Nouvelle variante rattachée | Nouvelle identité de mouvement ; même groupe ; records séparés |
| MFN/AC03 | Durée de planche modifiée | Identité et niveau inchangés |
| MFN/AC04 | Duplication de séance | Nouvelles occurrences, filiations conservées |
| MFN/AC05 | Correction du mouvement puis suppression de son exercice Catalogue | Les occurrences lisent le contenu corrigé, conservent leurs paramètres et ne dépendent pas de la définition supprimée ; instantanés inchangés |
| MFN/AC06 | Exécution directe et en séance | Identité statistique commune, rattachements des résultats distincts |
| MFN/AC07 | Réordonnancement de niveaux | Rang courant recalculé, aucune fusion de performances |
| MFN/AC08 | Groupe à un seul mouvement | Identifiant de groupe conservé, rang et total masqués ; aucune perte de contenu |
| MFN/AC09 | Modification limitée à charge ou durée | Pas de dialogue de correction du mouvement |
| MFN/AC10 | Nom modifié, sans autre exercice ni historique | Dialogue toujours présent : mettre à jour / créer / annuler |
| MFN/AC11 | Correction partagée depuis une séance | Contenu courant visible dans définitions et séances ; aucune réécriture des instantanés ni de l’exécution démarrée |
| MFN/AC12 | Création locale puis annulation de séance | Aucune publication Catalogue implicite ni création persistante résiduelle dans la transaction du brouillon |
| MFN/AC13 | Première initialisation puis redémarrage après création de données | Nouveau schéma initialisé sans reprise ; données recréées conservées au redémarrage |
| MFN/AC14 | Phase déplacée | Association structure/valeur conservée par WorkPhase.id existant dans le contexte du mouvement, sans second identifiant |
| MFN/AC15 | Phase à 0 s | Phase conservée, durée non renseignée ; enregistrement de l’exercice édité refusé ; aucun retrait silencieux |
| MFN/AC16 | Passage à un autre niveau avec plusieurs exercices | Choix explicite des paramètres, sans invention d’une valeur par défaut |
| MFN/AC17 | Suppression d’un mouvement référencé par définition ou occurrence | Refus tant que référence active ; un instantané peut conserver une filiation orpheline après suppression permise |
| MFN/AC18 | Consultation historique après réordonnancement des niveaux | Nom copié inchangé ; classification actuelle résoluble, aucun rang stocké ; vue compacte sans rang |
| MFN/AC19 | Recherche d’un mouvement créé localement | Mouvement disponible proposé et réutilisable, sans entrée Catalogue créée automatiquement |
| MFN/AC20 | Nom inchangé et contenu modifié, une exécution enregistrée et aucun autre exercice | Confirmation de mise à jour ; zéro autre exercice ne masque pas le dialogue |
| MFN/AC21 | Nom principal déjà utilisé, casse/accents/espaces équivalents | Création refusée ; correction de sa propre identité autorisée ; alias partagés possibles |
| MFN/AC22 | Mouvement local enregistré puis dernière séance supprimée | Mouvement et contenu conservés, recherchables ; aucun ramassage automatique |
| MFN/AC23 | Phase ajoutée à un mouvement partagé | Nouvelles durées non inventées ; autres exercices incomplets signalés avant lancement, sans complétion immédiate obligatoire |
| MFN/AC24 | Exercice édité complet, frère avec nouvelle durée non complétée | Correction enregistrée ; frère conservé incomplet, valeur manquante explicite ; pas de valeur inventée |
| MFN/AC25 | Durée manquante dans l’exercice directement édité | Enregistrement refusé ; phase conservée |
| MFN/AC26 | Retrait de l’avant-dernière phase au Catalogue | Structure effacée ; cible de série conservée sans transfert de durée (PHC-20261026) |
| MFN/AC27 | Phase ajoutée avec libellé vide | Nommage par défaut existant appliqué et stocké ; ajout couvert par le dialogue structurel |
| MFN/AC28 | Crayon dans une occurrence de séance | Édition du mouvement partagé, paramètres locaux et commande Niveau accessibles ; portée annoncée |
| MFN/AC29 | Séance enregistrée sans exécution, un seul exercice et nom inchangé | Modification de contenu silencieuse ; l’enregistrement de séance seul ne vaut pas exécution passée |
| MFN/AC30 | Suppression de la phase au plus grand ID, fermeture puis ajout | Compteur du mouvement strictement croissant ; identifiant supprimé non réutilisé |
| MFN/AC31 | Duplication Catalogue avec paramètres identiques | Nouvelle définition, même movementId ; aucun alias ; indiscernabilité visuelle acceptée |
| MFN/AC32 | Duplication de Composition | Nouvel ID d’occurrence, même mouvement, paramètres copiés indépendamment ; suffixe système local sans renommer le mouvement |
| MFN/AC33 | Nouveau niveau puis réordonnancement | Placement avant/après origine selon difficulté déclarée, glissement ; catégorie initiale reprise mais modifiable |
| MFN/AC34 | Créer un nouveau mouvement depuis le dialogue | Nom unique, original conservé ; exercice édité rattaché au nouveau mouvement ; occurrence remplacée en séance, historique inchangé |
| MFN/AC35 | Insertion Catalogue puis changement de ses paramètres | Occurrence directement liée au mouvement avec paramètres locaux initiaux ; modifications des paramètres Catalogue sans effet |
| MFN/AC36 | Écriture d’une définition, occurrence ou instantané dans le nouveau modèle | Identité de mouvement non nulle, aucune branche de compatibilité ancienne requise |
| MFN/AC37 | Contrôle des textes d’interface | Mouvement / exercice / niveau ; état vide Niveau ; suffixe de rang non persisté |

| MFN/AC38 | Nom inchangé, contenu modifié, autre occurrence persistée sans historique | Confirmation ; les occurrences de séance comptent parmi les autres exercices |
| MFN/AC39 | Nom inchangé, contenu modifié, aucun autre exercice ni historique | Sauvegarde silencieuse ; pas d’état durable d’utilisation à cause d’une insertion |
| MFN/AC40 | Paramètres seuls, historique et autres exercices présents | Aucun dialogue de mouvement |
| MFN/AC41 | Variante depuis recherche | Description/médias vierges, catégorie/zones reprises, nom et invite non persistée ; création sans dialogue de correction |
| MFN/AC42 | Dernier exercice supprimé | Mouvement conservé, visible/recherchable, réutilisable |
| MFN/AC43 | Mouvement corrigé pendant une exécution | Exécution en cours inchangée ; prochaine exécution résout le contenu courant |
| MFN/AC44 | Commande Niveau sans crayon | Accessible ; choisir remplace/navigue selon contexte, ne reclasse pas l’origine |
| MFN/AC45 | Renommage choisi comme mise à jour | Identité conservée ; anciens et nouveaux noms regroupés légitimement, instantanés inchangés |

Tous ces scénarios sont normatifs. Leur présence ne signifie pas qu’ils ont déjà été exécutés.


### Exercices, Séries et Récupérations

| ID | Règle |
| --- | --- |
| RM-033 | Deux modes communs à l’Exercice : Durée et Répétitions. Chaque Série porte une cible chiffrée dans l’unité du mode ou une cible À l’échec. Cette dernière n’est ni un troisième mode, ni une cible manquante. Aucun type Exercice/Récupération ne revient. |
| RM-034 | Uniforme : cible/Pause communes ; variable : paramètres ordonnés propres à chaque Série. PC intrinsèque ; R contextuelle à l’occurrence. |
| RM-035 | Toute Exercice possède un nombre entier de Séries de 1 à 99 (D-092) ; la valeur initiale est 1. |
| RM-036 | Une Série est une définition cible/Pause subordonnée à l’Exercice ; N1..99 par côté, modes non mélangés. Pi est stockée et exécutée après chaque Série, dernière comprise. À la frontière des côtés successifs, PN puis PC se cumulent. Par paire, Pi suit chaque paire, dernière comprise, et PC reste dans chaque paire. Seule la toute dernière Pause est remplacée par la récupération positive qui suit l’occurrence ; aucune récupération en direct. N=1 normalisé uniforme/par côté. Formules et séquences : chapitre 10, Calculs des durées et ordre des phases. |
| RM-037 | L’ordre d’exécution vient du paramètre Ordre des côtés : Un côté après l’autre (défaut) ou Les deux côtés à chaque série. En bilatéral N est toujours par côté, paramètres communs aux deux côtés. Les successions et pauses sont celles de chapitre 08, paramètres d’exercice ; aucun repli de PC vers la Pause. Les cibles et Pauses variables proviennent de la ligne courante. |
| RM-038 | Récupération ajoutée explicitement à l’occurrence ; 0 sans phase ; positive après l’Exercice à chaque Tour concerné. R positive remplace seulement la dernière Pause ; sa suppression la rétablit. |
| RM-039 | Un nouvel Exercice valide est associé à une ou plusieurs Zones corporelles ; la sélection reste multiple. |
| RM-040 | Les Zones corporelles constituent un référentiel utilisateur administrable : sélection multiple sur un Exercice, création, renommage et suppression sont autorisés dans le MVP. Une suppression utilisée demande confirmation, retire la valeur des choix futurs, conserve les associations des Exercices existants et préserve les Instantanés/Exécutions historiques. |
| RM-200 | Dans les modales de sélection des Étiquettes, Catégories et Zones corporelles, en sélection simple (Catégorie, Étiquette), l’appui court marque la valeur sans fermer et ✓ confirme puis ferme (D-343, D-355) [Catégorie : remplacé le 24/12/2026 (Hermann) — le toucher choisit et ferme, sans coche ; voir registre, « Fiche Mouvement et choix de la catégorie — 24/12/2026 ».] ; en sélection multiple, l’appui court sélectionne/désélectionne (D-222) ; l’appui long ouvre, sans modifier la sélection, le dialogue `Modifier` / `Supprimer` (D-259, D-354), `Supprimer` demandant une confirmation de suppression. Toutes les valeurs sont supprimables, initiales comme personnalisées. `Annuler` ne modifie rien ; `Supprimer` retire la valeur des nouveaux choix, conserve les affectations existantes sur les objets déjà enregistrés, puis conserve la modale de sélection ouverte. L’historique reste inchangé. |
| RM-041 | Dans le MVP, le média associé à un Exercice est affiché dans la gouttière permanente de sa carte Catalogue, sans déploiement (D-260/D-261). L’import/ajout local et les associations ordonnées sont inclus au MVP dans PRE-3 (D-333), sans activation implicite de la caméra. |
| RM-042 | L’action de validation de l’édition d’un Exercice est libellée `Terminer`. |
| RM-129 | Durée intrinsèque calculable : unilatéral Σ(Ti+Pi) ; succession des côtés 2Σ(Ti+Pi)+PC ; par paire 2ΣTi+ΣPi+N×PC. N=1 normalisé succession. Occurrence calculable To=T−PN+R si R>0, sinon To=T. Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. Travail + pause après chaque série, dernière comprise ; seule la dernière Pause est remplacée par la Récupération positive qui suit. Compte à rebours/Fin exclus du total intrinsèque. Aucun calcul issu de Figma ou d’Excel. |
| RM-130 | En Durée uniforme seulement, saisie Tv recalcule N1..99 au plus proche, égalité vers le haut, avec normalisation N=1 ; réafficher T(N), message si différent. En variable aucune inversion ; chapitre 08, paramètres d’exercice. |
| RM-131 | La ligne active de roulette/segmenté porte le contour ; les steppers restent permanents sans contour pilote. Le total variable/Répétitions est en lecture seule ; aucun état pilote persisté. |
| RM-132 | Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. |

### Phases internes d’un exercice

<a id="regles-phases"></a>

Les [règles détaillées des phases](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#phases-exercice) appliquent D-370 à D-375, amendées par D-438. PHC-20261026 remplace l’éligibilité et le passage unique : un motif complet est une répétition guidée ; aucun troisième mode ni objectif supplémentaire à saisir.

| Règle | Comportement |
|---|---|
| Éligibilité | Durée ou Répétitions, cible chiffrée ou À l’échec, séries identiques [et variables depuis D-446 du 26/10/2026 : une seule séquence de phases et de durées commune à toutes les séries], jusqu’à 6 phases, libellés de 20 caractères maximum. |
| Séquence | Une série boucle le motif ; un passage complet = une répétition guidée ; aucune pause entre phases. |
| Durée | D = cible de durée indépendante ; unilatéral N × (D + P), dernière pause comprise. Répétitions : R × somme des phases = durée nominale. Préparation/fin exclues du total intrinsèque. |
| Formats | Durée de travail imposée à la série, sans modification des durées de phase ; pas de dernière phase calculée. [D-446 du 26/10/2026 (Q9) : phases compatibles avec tous les formats ; les contraintes du format portent sur le mode, la cible et les séries seulement] |
| Intégration au format | Durées des phases conservées, quelle que soit la durée imposée à la série ; aucune adaptation proportionnelle. Ne pas assimiler fenêtre EMOM et durée de travail. |
| Validation D-438 | Durée nulle ou vide à renseigner, sans retrait ; enregistrement de l’exercice édité bloqué. Nommage par défaut des phases ajoutées conservé. Structure verrouillée dans une occurrence. |
| Guidage | Cadence continue ; transition prioritaire ; annonce au début sans attente, interruption de la précédente. [D-446 du 26/10/2026 : Cadence réglable et sonore sans changement (Q6) ; chaque libellé annoncé à chaque cycle, sans annoncer une phase non exécutée (Q7), avec le moteur T04] |
| Reprise et commandes | Périmètre de série/côté inchangé ; position de phase conservée en pause ; reset repart de la première phase du périmètre réinitialisé ; Suivant ne devient pas phase suivante. |
| Progression | Une subdivision ne change pas le poids global de la série ; conserver son unité contributive dans les plans mixtes plutôt qu’augmenter M pour chaque phase. |

Les durées manquantes restent à renseigner. Les arrondis d’adaptation sont sans objet : aucune adaptation proportionnelle (PHC-20261026). Les règles de Récupération positive, de pause terminale, de bilatéralité et de compte de circuit ne sont pas remplacées.

### Créer ou modifier un exercice — Parcours, données et validation

Créer depuis Catalogue ouvre le formulaire ; Modifier reprend les données existantes. Nom, une Catégorie et au moins une Zone sont requis pour un nouvel Exercice. Carte Paramètres → feuille transactionnelle ; ✕/retour annule son brouillon, ✓ applique au parent ; Terminer seul persiste. Abandon du formulaire modifié ouvre la confirmation existante. Ouvrir un référentiel conserve les paramètres, même variables.

Section [Paramètres et brouillon d’un exercice](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#paramètres-et-brouillon-dun-exercice) : mode unique, N séries par côté, cibles/Pauses propres à chaque ligne en variable, Changement de côté (Avec / Sans) et Ordre des côtés (D-406), charge facultative (RM-235 à RM-241). N=1 effectif uniforme/Un côté après l’autre ; restauration temporaire avant✓. Déplacement cible/Pause conjoint ; nouvelle première reprise à désactivation, nouvelle dernière Pause stockée et exécutée, sauf substitution par récupération positive. Total variable readonly ; ligne Durée de l’exercice (D-409) toujours affichée, dans tous les modes et tous les états de saisie, y compris à N = 1 (D-396, D-433), avec « — » lorsqu’une donnée nécessaire au calcul manque (D-384) ; Répétitions : ≈ avec cadence, omission sans bip à l’Exercice ; À l’échec aucun total. Dans la feuille, une durée omise s’affiche « Non calculable », prioritaire sur « — », et le symbole ≈ ou ≥ précède immédiatement la valeur (D-433).

### Règles transverses de l’éditeur d’Exercice
Les écrans Exercice placent le champ Nom en premier dans la zone bleue et suppriment le contexte de Séance. Aucun type d’Exercice n’est affiché. Le mode d’exécution propose `Durée` et `Répétitions`. `À l’échec` est un type de cible de série, choisi par la Condition d’arrêt en séries identiques et dans la cellule du tableau en séries variables (RM-248 à RM-250), et non un troisième mode. Dans le MVP, la zone Média suit les frames courantes et la carte d’Exercice du Catalogue conserve sa gouttière permanente avec premier média ou icône de nature, sans déploiement (D-260/D-261/D-264). Les capacités d’import/capture restent régies par leur périmètre propre. Les accès `Catégorie` et `Zones corporelles` utilisent une icône `+` séparée de leur libellé.

La frame historique `3561:7802` illustrait l’état À l’échec : ordre `Séries` → cadre informatif `à l’échec` → `Pause`, seconde rangée `Changement de côté / Récupération / Durée totale >=`, sans cible chiffrée. Cette ancienne disposition ne définit plus l’éditeur actif : la feuille ([Feuille et contrôles](13%20%E2%80%93%20Contrats%20d%E2%80%99%C3%A9cran.md#feuille-et-contrôles)) utilise les contrôles de CE-UI-10 et aucun total d’Exercice en À l’échec ; la ligne Durée de l’exercice y affiche « Non calculable » (D-433). Les roulettes de cette feuille restent inline ; les contrôles de durée du Profil sont des steppers. Dans les états renseignés, `Renforcement du genou` est une donnée de démonstration ; seul `3943:6064` conserve `Nom de l’exercice` comme placeholder de l’état vide.

### Exercice — Règles fonctionnelles

| Règle             | Description                                                                                                                                                                                                                                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mode Durée        | Affiche le sélecteur de durée.                                                                                                                                                                                                                                                                                                                                                             |
| Mode Répétitions  | Affiche le champ "Nombre de répétitions".                                                                                                                                                                                                                                                                                                                                                  |
| Cible À l’échec   | Cible de Série et non troisième mode (D-111) ; n’affiche aucune cible chiffrée ; conserve l’ordre `Séries` → cadre informatif transparent bordé `à l’échec` → `Pause`. |
| Séries            | Un Exercice possède un nombre de Séries propre, de 1 à 99 (D-092). En bilatéral autonome, ce nombre s’entend par côté. Une Série exécute la cible du mode ; chaque Série porte sa Pause, y compris la dernière, selon les successions de [Calcul, pauses et périmètres](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#calcul-pauses-et-périmètres), Pause terminale comprise. |
| Changement de côté | Réglage propre Avec / Sans (RM-242, D-406) ; `UNILATERAL` correspond à Sans, les valeurs historiques `RIGHT_LEFT` et `LEFT_RIGHT` sont lues Avec (RM-244). Aucun réglage de côté n’est exposé au niveau Circuit. |
| Pause entre les côtés | Durée intrinsèque facultative `sideRecoverySeconds`, uniquement en bilatéral. Elle intervient selon l’Ordre des côtés. Sa valeur initiale lors de l’activation bilatérale provient du défaut global **Pause entre les côtés** du Profil (`10 s` dans le Figma de référence) et reste modifiable dans l’éditeur de l’Exercice. |
| Charge | Paramètre facultatif et informatif en kilogrammes [complété le 23/11/2026 : dans l'unité du profil, kg ou lb, voir « Gestion des langues » (chapitre 07)], Avec / Sans, commun aux séries identiques ou propre à chaque série variable : RM-235 à RM-241 (D-403 à D-405). |
| Durée totale calculée | Durée intrinsèque calculable : unilatéral Σ(Ti+Pi) ; succession des côtés 2Σ(Ti+Pi)+PC ; par paire 2ΣTi+ΣPi+N×PC. N=1 normalisé succession. Occurrence calculable To=T−PN+R si R>0, sinon To=T. Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. Travail + pause après chaque série, dernière comprise ; seule la dernière Pause est remplacée par la Récupération positive qui suit. Compte à rebours/Fin exclus du total intrinsèque. Aucun calcul issu de Figma ou d’Excel. |
| Durée totale pilotée | Voir RM-130 (calcul inverse en Durée uniforme) et [Durées, affichage et inversion](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#durées-affichage-et-inversion). |
| Sélection de ligne | Dans CE-UI-10, le contour désigne uniquement la ligne de roulette/segmenté activée (les lignes Mode, Type de série et Changement de côté sont des contrôles segmentés, les popovers de D-377 étant remplacés par D-413 ; rendu à vérifier dans Figma). Aucun contour sur Séries/stepper. Si T(N)≠Tv, message sous Durée de l’exercice (D-409) ; sinon aucun message. |
| Modes non chronométrés | Voir RM-129 et [Durées, affichage et inversion](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#durées-affichage-et-inversion). |
| Zones corporelles | Sélection multiple dans un référentiel utilisateur administrable. Le référentiel est initialisé avec dix valeurs par défaut ; l’utilisateur peut créer, renommer et supprimer une Zone corporelle. Une suppression retire la valeur des choix futurs après confirmation et conserve les affectations existantes ainsi que l’historique. |
| Validation        | Impossible tant que les champs obligatoires ne sont pas renseignés. Un contrôle ou champ obligatoire sans valeur est signalé par son fond rouge pâle, qui redevient normal dès qu’une valeur valide est renseignée ; aucun message supplémentaire (D-389).                                                                                                                                                                                                                                                                                                                        |
| Retour            | Si des modifications non enregistrées existent, une confirmation est demandée.                                                                                                                                                                                                                                                                                                             |
| Synthèse          | Cadre immuable, indépendant du déploiement des sections et placé en bas du contenu à `spacing/24` de l’action finale. Style `KODJO / Body` (`14/20`). La phrase commence par le nombre de Séries et ne répète pas le mode. Sans mode sélectionné, elle est vide. Elle suit les fragments conditionnels de la [phrase de synthèse des paramètres](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#phrases) (RM-232, D-298), inclut la mention de charge selon RM-240, se régénère à chaque modification et exclut nom d’Exercice, Compte à rebours, Fin d’exercice et Récupération post-activité.

## Paramètres d’exécution

### Saisie des paramètres d’exécution

La référence active est [Paramètres et brouillon d’un exercice](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#paramètres-et-brouillon-dun-exercice), contrats CE-T03-04/CE-UI-10. Elle intègre Séries variables, Ordre des côtés, pauses terminales et récupération de l’occurrence. Feuille transactionnelle : ✕ annule, ✓ applique au parent, Terminer persiste. Les calculs et comportements sont normatifs dans les spécifications ; Figma définit le layout seulement. Les anciens textes v11 sont historiques. Charge, Changement de côté, Cadence, Durée de l’exercice, chevrons, Condition d’arrêt et roulettes de durée : [RM-235 à RM-250](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#charge-côtés-cadence-et-condition-darrêt--règles-du-18102026) ci-dessous (D-403 à D-413).

### Cadence — règles transverses complémentaires

CAD-01 à CAD-30 sont transcrites sans doublon dans D-268 à D-297 ; appliquer [Exécution d'une séance — Bip de cadence, progression et sécurité](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#exécution-dune-séance--bip-de-cadence-progression-et-sécurité). Intervalles sonores et progression sont distincts de la fin métier. Pause abandonne la fraction pour progression seulement ; reset n’efface pas le temps réel. Arrière-plan n’est pas Pause, aucun rejeu de signal manqué. Cadence commune à toutes les Séries dans l’éditeur, aucun défaut ni préférence Profil ; choix Autre, 5 s, 2 s, 1 s et Sans selon RM-245. Les formules de pauses/Récupération de RM-129 restent inchangées hors Ti.

### Charge, côtés, cadence et condition d’arrêt — règles du 18/10/2026

Décisions D-403 à D-421 du [registre](07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md#parametres-execution-20261018). Les règles existantes de saisie, de validation, de séries identiques et variables, de pauses, d’enchaînement, de cadence et de calcul s’appliquent sans changement lorsqu’elles ne sont pas nommées ci-dessous ; les valeurs des captures Figma sont illustratives.

#### RM-235 — Charge : nature

La charge est une valeur numérique facultative en kilogrammes, informative. [Complété le 23/11/2026 : la charge est exprimée dans l'unité unique du profil (kg ou lb) ; conversion des valeurs seulement au changement d'unité — « Gestion des langues » (chapitre 07).] Elle représente exactement la valeur saisie : aucune convention liée au matériel, aucun doublement par côté ou par nombre d’haltères. Kodjo n’en déduit ni durée, ni performance, ni instruction de sécurité. Elle ne modifie ni minuteurs, ni répétitions cibles, ni cadence, ni pauses, ni ordre d’exécution, ni condition d’arrêt, ni calcul de durée, ni phases, ni formats de séance ; elle ne crée aucune combinaison interdite avec le mode, la condition d’arrêt ou le changement de côté. Aucune valeur distincte par côté. Hors périmètre : résistance d’élastique ou niveau de machine, autres unités, convention par haltère ou poids total, tonnage, estimation de force ou de calories, recommandations de charge, saisie d’une charge réalisée distincte de la charge prévue, nouveaux rapports de suivi (D-403).

#### RM-236 — Charge : activation et conservation

La charge est désactivée par défaut : Sans est sélectionné. Un Exercice qui ne porte pas ce paramètre, notamment s’il est antérieur à cette évolution, est lu sans charge ; il n’est jamais converti en charge de 0 kg. L’état activé et les valeurs sont distincts : Sans désactive la charge sans effacer la dernière valeur commune ni les dernières valeurs par série ; Avec les restaure (RM-239 pour les cas à zéro). Les valeurs conservées d’une charge désactivée ne sont ni une consigne d’exécution ni une mention de la synthèse. Elles suivent le cycle normal d’enregistrement des paramètres (brouillon de la feuille, ✓, Terminer), y compris après réouverture de l’Exercice enregistré ; la copie, la duplication et l’instantané transportent l’activation et ces valeurs (D-403).

#### RM-237 — Charge : séries identiques

Une seule charge s’applique aux séries identiques. La ligne Charge (Avec / Sans) suit la Pause dans le groupe Séries. Activer la charge ouvre directement sa saisie, sans écran préalable de choix de matériel ou de type de résistance. Après saisie, la valeur et son unité remplacent Avec, par exemple « 20 kg », et restent modifiables (D-404).

#### RM-238 — Charge : séries variables

La ligne Charge (Avec / Sans) reste sous le tableau. Avec affiche la colonne Charge, Sans la masque sans effacer ses valeurs [remplacé par D-447 du 24/10/2026 : en Sans, la colonne Charge reste affichée, en-tête et largeur conservés, chaque cellule portant un tiret gris non éditable ; Charge activée, valeurs et champs s’affichent dans la même colonne, sans suppression ni recréation ; valeurs conservées sous Sans inchangées] ; le titre de colonne n’est pas interactif. Chaque série porte sa charge ; la charge est une valeur de la série au même titre que sa cible et sa Pause : elle la suit lors d’un déplacement et suit les règles communes de remplissage initial, de champ vide, d’ajout et de retrait, de suppression et de restauration et de passage identiques/variables ([Paramètres et brouillon d’un exercice](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#paramètres-et-brouillon-dun-exercice), D-249, D-389). Aucune autorisation particulière de cellule de charge vide ; aucune propagation automatique d’une nouvelle charge aux autres cellules hors de ces règles communes ; l’initialisation commune à 0,25 kg de RM-239 est le seul cas propre à la charge. Colonnes de référence : Durée ou Répétitions, Pause, Charge (D-404).

#### RM-239 — Charge : saisie, pas et zéro

- **Saisie** : clavier numérique avec séparateur décimal, saisie directe dans le champ ou la cellule, sans fenêtre intermédiaire ; le séparateur suit la langue de l’interface ; la valeur est normalisée avant enregistrement ; « kg » est une unité d’affichage, pas une partie du nombre enregistré. Cette saisie au clavier ne s’étend pas aux autres paramètres numériques (D-405) [remplacé par D-434 le 19/10/2026 pour les cellules Durée et Pause du tableau des séries variables et les durées de phase, saisies au clavier numérique en MMSS ; hors tableaux, inchangé]. Dans une cellule de charge, la sélection native de texte n’est pas utilisée et la première frappe remplace la valeur (D-434).
- **Pas** : 0,25 kg ; première valeur positive 0,25 kg ; aucun plafond métier. Une valeur positive hors pas est arrondie au multiple de 0,25 kg immédiatement supérieur, sans message, à la sortie du champ ou à la validation, jamais pendant la frappe : 1,3 → 1,5 ; 0,01 → 0,25 ; 1,25 et 2,5 inchangés ; 0 inchangé.
- **Valeur négative** : ce n’est pas une charge valide ; le comportement standard des champs numériques s’applique (refus, sans correction silencieuse).
- **Zéro** : en séries variables, zéro vaut pour la seule série ; tant qu’une autre série a une charge positive, la charge reste activée. Un zéro saisi n’est jamais remplacé par une ancienne charge positive. Exemple : [0 ; 10 ; 15] laisse la seule première série sans charge. Charge Avec sans aucune valeur positive (champ commun vide ou à 0, toutes les séries à 0) : charge à renseigner — « — » sur fond rouge, ✓ de la modale indisponible jusqu’à la saisie ; seul « Sans » retire la charge (décision de Hermann du 16/11/2026). [Remplacé le 16/11/2026 : « En séries identiques, zéro désactive la charge de l’Exercice » ; « si toutes les séries passent à zéro, l’Exercice passe automatiquement à Sans ».]
- **Première activation**, sans valeur mémorisée : la charge commune, ou chaque série variable, est à renseigner (« — » sur fond rouge) et la saisie s’ouvre directement (décision de Hermann du 16/11/2026). [Remplacé le 16/11/2026 : initialisée à 0,25 kg.]
- **Réactivation après Sans** : les valeurs mémorisées sont restaurées telles quelles, zéros compris ([0 ; 10 ; 15] → Sans → Avec redonne [0 ; 10 ; 15]). Si toutes valent zéro, la charge est à renseigner ([0 ; 0 ; 0] → Avec : « — » sur fond rouge dans chaque série). [Remplacé le 16/11/2026 : chaque série initialisée à 0,25 kg, [0 ; 0 ; 0] passant à Sans puis Avec donnant [0,25 ; 0,25 ; 0,25].]

#### RM-240 — Charge : phrase de synthèse

Lorsque la charge est active et valide, la phrase de synthèse inclut une mention de charge entre parenthèses, dans les formes de D-414, placée après la valeur par série (D-422) :

| Cas | Mention |
|---|---|
| Charge commune (séries identiques) | `(charge : 20 kg)` |
| Charges variables, jusqu’à trois séries | `(charges : 20, 12, 13 kg)` |
| Charges variables, plus de trois séries | `(charges : 20, 12 kg, ...)` |
| Sans charge | Aucune mention |

Les valeurs sont celles des séries, dans leur ordre, avec le séparateur décimal de la langue ; une charge unique n’est jamais présentée comme commune si les séries ont des charges différentes. Aucune autre règle de compaction ou de calcul n’est appliquée. Une série à zéro apparaît dans la liste avec sa valeur 0, par exemple `(charges : 0, 10, 15 kg)` (D-423) ; elle reste sans charge pour cette série (RM-239). La phrase reste produite en segments structurés (valeurs en gras), recalculée depuis les paramètres et non persistée. La charge ne change ni le statut des durées ni leurs symboles (D-403, D-414).

#### RM-241 — Charge : exécution

Lorsque la charge est active, l’exécution affiche la charge de la série courante : la valeur commune en séries identiques, la valeur de la série courante en séries variables ; une série à zéro n’affiche pas de charge. Aucun acquittement ni confirmation de charge n’est ajouté ; aucune modification de charge en cours d’exécution. L’emplacement et le traitement visuel relèvent de Figma ; aucun emplacement « à côté de la cible » n’est arrêté (D-403).

<a id="parametres-execution-etat-cible"></a>

#### Organisation de la feuille Paramètres d’exécution

six blocs successifs (D-413) : 1 Exécution — Mode, Condition d’arrêt ; 2 Phases du mouvement — ligne Avec / Sans et, lorsqu’il est déployé, tableau Libellé/Durée dans ce même bloc ; 3 Séries — ligne Séries avec nombre et type identiques/variables, cible commune et Pause ou tableau des séries variables, puis Charge ; 4 Côtés — ligne « De chaque côté », puis Enchaînement et Pause entre les côtés selon les règles de déploiement ; 5 Cadence et durée — Cadence, Durée de l’exercice toujours présente, puis signaux lorsqu’ils sont déployés et applicables ; 6 Récupération — seule ligne « Récupération » après le bloc Cadence et durée. Le bloc Séries commence par la ligne Séries et ne contient pas les phases.

En séries identiques et mode Durée, la cible commune est intitulée « Objectif de durée ». Les en-têtes Durée/Répétitions du tableau des séries variables ne changent pas.

La Récupération après exercice appartient directement à l’Exercice dans le modèle cible de Séance. La ligne Récupération de la modale Paramètres d’exécution est son unique accès de saisie et de modification ; la Composition affiche exactement cette même valeur, sans objet Récupération autonome ni valeur concurrente. Le bouton Pause / Ajouter un arrêt ne propose que les Points d’arrêt : aucun ajout, réglage ou retrait de récupération par Placement. À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible. Toute valeur initialisée depuis un défaut du Profil est présentée dans son cadre à fond orange dans Paramètres d’exécution jusqu’au premier ✓ validant les paramètres de cet Exercice. La règle est générale : elle vise chaque défaut du Profil effectivement repris, pas seulement Récupération. Ouvrir ou fermer la feuille ne vaut pas validation ; ✕ annule les changements et conserve l’état antérieur. ✓ applique les valeurs et leur état validé au brouillon parent ; une réouverture après ce ✓ utilise le rendu normal. La sauvegarde définitive reste celle de la Séance ; abandonner le brouillon restaure l’état enregistré. Changer ultérieurement le Profil ne réinitialise pas les paramètres d’un Exercice existant. Les constantes imposées par un Format ne sont pas des défauts Profil. Le fond orange n’altère ni la valeur ni les règles de calcul, ni les couleurs du texte éditable/verrouillé.

#### RM-242 — Changement de côté : Avec / Sans

Le contrôle du concept Changement de côté, intitulé « De chaque côté » dans la feuille Paramètres d’exécution, présente Avec à gauche et Sans à droite. L’utilisateur choisit lui-même le côté par lequel il commence ; Kodjo ne le qualifie pas anatomiquement. Avec rend disponibles Enchainement, avec les deux stratégies existantes (un côté après l’autre, les deux côtés à chaque série, RM-037), et Pause entre les côtés ; le chevron intérieur à Avec replie ou déploie ces lignes (RM-247). Sans masque ces lignes selon le comportement existant. Avec / Sans ne crée aucune restriction selon le nombre de séries et reste disponible à N = 1. À N = 1, la ligne Enchainement n’est pas affichée ; la normalisation existante (un côté après l’autre effectif) s’applique (D-250, D-415). La désignation du côté de départ et l’enchaînement des séries sont deux informations distinctes ; seule la première est supprimée (D-406).

#### RM-243 — Côtés : désignation neutre

Les descriptions, phrases de synthèse, instructions, affichages d’exécution et annonces vocales désignent les côtés par « côté 1 », celui par lequel l’utilisateur commence, et « côté 2 », sans imposer de côté anatomique de départ. Les options d’Enchaînement affichent `DD… → GG…` (un côté après l’autre, par défaut) et `DG → DG → …` (les deux côtés à chaque série) dans l’option Avec sélectionnée et dans le déroulant, à la taille standard des options, sans réduction de police. D et G sont des signes graphiques désignant respectivement le côté 1, choisi au départ par l’utilisateur, et le côté 2 ; ils ne désignent jamais la droite et la gauche. Les libellés d’accessibilité sont « Chaque série d’un côté, puis chaque série de l'autre » et « Les deux côtés à chaque série ». Le champ épouse son contenu ; l’option Avec portant la notation et le déroulant mesurent environ 104 px dans la maquette de référence. La ligne visible s’intitule « De chaque côté », sur une ligne ; le concept, le modèle et RM-242 à RM-244 restent nommés Changement de côté. À N = 1, conserver les règles de D-415 : pas de choix d’Enchaînement, Avec / Sans reste disponible. L’indicateur de carte bilatérale reste sans direction (D-407).

#### RM-244 — Côtés : compatibilité des données

Une donnée historique qui encode Droite puis gauche ou Gauche puis droite (`RIGHT_LEFT`, `LEFT_RIGHT`) vaut Avec. Elle n’est pas réinterprétée comme un choix d’enchaînement : l’Ordre des côtés enregistré est conservé, ainsi que la Pause entre les côtés. Les historiques ne sont pas réécrits sans nécessité ; les résultats déjà enregistrés par côté restent lisibles. La stratégie technique de compatibilité suit le schéma réel (D-406).

#### RM-245 — Cadence : choix rapides

La ligne Cadence propose, dans cet ordre, Autre, 5 s, 2 s, 1 s et Sans. 5 s, 2 s et 1 s fixent directement l’intervalle du bip ; Sans désactive la cadence (valeur 0) ; Autre permet de saisir une autre valeur avec le mécanisme numérique existant du paramètre, dans les bornes et au pas existants (0..10 s, pas de 1 s, D-308, D-312). L’option sélectionnée reflète la valeur courante. Le modèle reste la valeur de cadence et son activation : aucun champ par raccourci. L’affichage de la valeur personnalisée suit le contrôle existant ou sa référence Figma, sans nouvel état [précisé par D-447 du 24/10/2026 : la valeur personnalisée remplace « Autre » dans l’option, par exemple « 3 s » ; un nouvel appui sur l’option rouvre le stepper ; la valeur est conservée à la fermeture et à la réouverture selon le brouillon existant]. Aucune valeur personnalisée n’est mémorisée en plus de la valeur courante : Sans puis Autre ne restaure pas une valeur personnalisée antérieure (D-420). Les règles de bip, son influence selon les modes, la durée estimée et la condition d’arrêt sont inchangées (D-408).

#### RM-246 — Durée de l’exercice et signaux

« Durée de l’exercice » est le libellé visible de la ligne de durée de la feuille des paramètres ; « Durée totale » n’y est pas rétabli. Un chevron placé à côté du libellé indique l’état de la section : replié (état initial), chevron vers le bas, Compte à rebours et Fin d’exercice masqués ; déployé, chevron vers le haut, deux lignes visibles. Masquer ne désactive pas : les valeurs et leur activation sont conservées. Ouvrir la section est indépendant de l’édition de la durée. La durée affichée conserve son périmètre de calcul et n’inclut pas les signaux du fait de leur position. Depuis D-433 (19/10/2026), la ligne Durée de l’exercice est toujours affichée dans la feuille, dans tous les modes et tous les états de saisie, et reste à la même place lors des transitions entre ses trois états : « — » lorsque des données nécessaires au calcul manquent (D-384) ; « Non calculable » lorsque la configuration exclut le calcul (Répétitions sans cadence, À l’échec, combinaison dont une partie empêche le calcul), cet état primant sur « — » ; sinon la valeur calculée, précédée immédiatement, dans la même zone d’affichage, du symbole prévu (« ≥ » borne inférieure, « ≈ » estimation, aucun symbole si la durée est déterminée), jamais placé à côté du libellé (ex. « ≥ 5 min 30 s », « ≈ 5 min 30 s »). « — » et « Non calculable » ne valent jamais zéro. Formules, attribution des symboles, conditions de modification et validation sont inchangées. Texte remplacé par D-433, la ligne n’étant plus jamais absente : « Lorsqu’aucune ligne Durée de l’exercice n’est affichée (D-397), Compte à rebours et Fin d’exercice restent directement visibles lorsqu’ils sont applicables, sans faux total ni autre contrôle de repli. » Dans un Exercice ouvert depuis une Séance, les signaux propres restent absents (RM-218) ; le chevron ne les réintroduit pas et ne crée aucun réglage d’activation (D-409).

Quand la Durée de l’exercice est calculée et non modifiable, notamment en séries variables, sa valeur utilise Inter 13 px Semi Bold, en noir, sans pastille. Le bleu désigne les valeurs modifiables ; le gris désigne les valeurs verrouillées par un Format. Le rendu d’une durée modifiable, les calculs, les symboles ≈/≥, les états « — »/« Non calculable » et le chevron gardent leurs règles existantes.

#### RM-247 — Chevrons intégrés aux options

Le chevron du tableau de séries variables est à l’intérieur de l’option Variables du contrôle Type de série ; celui du changement de côté, à l’intérieur de l’option Avec ; pour les phases d’exercice, à l’intérieur de l’option Avec du contrôle Phases du mouvement, à droite du nombre de phases, visible même quand le stepper du nombre est replié (D-432). Le chevron est graphique, jamais une flèche ni un caractère (D-432). Le chevron est vers le haut si le contenu est déployé, vers le bas s’il est replié. Replier un tableau conserve ses valeurs et son mode actif ; le chevron ne crée aucune étape de configuration. Les conditions d’activation et les incompatibilités existantes ne changent pas. Une option non modifiable conserve sa valeur réelle avec l’état visuel correspondant (D-410).

#### RM-248 — Condition d’arrêt : séries identiques

La ligne Condition d’arrêt propose « À l’échec » (à gauche) et « À l’objectif » (à droite) [libellé D-447 du 24/10/2026, qui remplace « À la cible »]. En séries identiques, les deux options sont sélectionnables et le choix s’applique à toutes les séries, selon le mode de l’Exercice : À l’objectif donne une cible chiffrée commune (durée ou répétitions), À l’échec une cible À l’échec commune, sans nombre prescrit. La condition n’est pas définie à un second endroit (RM-250). À la création, la Condition d’arrêt vaut À l’objectif (D-416). Lorsque la condition commune est À l’échec, la saisie de la durée numérique (Objectif de durée) est masquée (D-419) ; aucune cible chiffrée n’est affichée, selon la règle existante de la cible À l’échec. Le type de cible par série reste la seule donnée (D-411).

#### RM-249 — Condition d’arrêt : séries variables

En séries variables, la ligne Condition d’arrêt est un résultat dérivé des séries, actualisé à chaque modification et non modifiable à cet endroit :

| Détail des séries | Résultat présenté |
|---|---|
| Toutes à cible chiffrée | Deux options visibles, À l’objectif sélectionnée automatiquement |
| Toutes à l’échec | Deux options visibles, À l’échec sélectionnée automatiquement |
| Au moins une série à cible chiffrée et une à l’échec | Une seule option : « À l’objectif et à l’échec » (libellé D-447) |
| Aucune série renseignée (16/11/2026) | Deux options visibles, À l’objectif sélectionnée automatiquement (Hermann, recette du 16/11/2026, constats a et b : « la condition d'arrêt devrait être "à l'objectif". Alors que là il n'y a qu'un trait horizontal ») [remplacé : « — », annoncé « aucune valeur »] |

Trois résultats possibles, jamais trois boutons ni un choix manuel Mixte ; dès que le détail redevient homogène, les deux options réapparaissent avec la sélection correspondante. Le résultat n’est pas un paramètre persisté et ne peut pas diverger des séries. Il est présenté comme une valeur déterminée par le détail, non modifiable, avec un libellé et une sémantique accessibles ; cette présentation ne signifie pas que la condition d’arrêt est sans effet. Tableau incomplet : une cellule vide n’est comptée ni à la cible ni à l’échec ; la convention des résultats calculés incomplets s’applique (D-384), sans validation supplémentaire (D-411).

#### RM-250 — Roulettes de durée selon le type de série

- **Séries identiques** : la roulette Objectif de durée propose uniquement une durée numérique et la roulette Répétitions ne propose plus « Aucune répétition, à l’échec » (D-418) ; À l’échec se règle par la Condition d’arrêt. Lorsque celle-ci vaut À l’échec, la saisie de la durée numérique est masquée (D-419).
- **Cellules du tableau de séries variables** : chaque cellule utilise le sélecteur existant de son champ, pour cette seule cellule : roulette de durée, roulette Répétitions (avec « Aucune répétition, à l’échec » en tête), stepper de Pause, clavier décimal de la charge (RM-239) ; aucun pied commun ± ni stepper permanent (D-413, D-417). [Remplacé par D-434 le 19/10/2026 : cellules Durée et Pause saisies au clavier numérique MMSS dans la cellule, sans roulette ni stepper ; affichage « 5 s », « 1 min 5 s », « 12 min », « 0 s » sans focus, « MM:SS » avec focus ; barre « À l’échec | ← Précédent | Suivant → | Fermer » ; la cellule Répétitions n’est pas visée (question ouverte QD-434-1).] [D-666 (Hermann, 07/12/2026) : « ← Précédent » et « Suivant → » remplacés par les chevrons iOS ⌃ ⌄, côte à côte ; la place gagnée reçoit, à gauche, « À l’échec » et le bouton d’unité d’une distance.]
- **Séries variables, mode Durée** : la roulette ouverte depuis une cellule propose une durée numérique ou « À l’échec », pour la seule série éditée [roulette remplacée par D-434 le 19/10/2026 : la cellule se saisit au clavier numérique MMSS et « À l’échec » est la commande de gauche de la barre du clavier, qui bascule entre cible numérique et À l’échec pour cette seule série ; le reste de la règle est inchangé] ; le tableau affiche alors « à l’échec ». À l’échec n’est pas une durée nulle : il n’a pas de cible temporelle et 00:00 n’en est jamais le code. Chaque modification d’une cellule actualise immédiatement la Condition d’arrêt (RM-249), sans modifier les pauses ni les autres paramètres de la série.
- **Retour d’À l’échec vers une durée** : conventions existantes de conservation et de saisie des valeurs ; aucune borne ni durée par défaut supplémentaire.
- La roulette propre à une phase d’exercice n’est pas modifiée par cette règle [remplacée par D-434 le 19/10/2026 : durée de phase saisie au clavier numérique MMSS, sans « À l’échec »]. Les calculs des séries à l’échec sont inchangés (D-412).

#### RM-251 — Points d’arrêt : non-consécutivité

Deux Points d’arrêt ne se suivent jamais dans l’ordre structurel d’une Séance sans Exercice entre eux ; une Récupération n’est pas un séparateur. Le contrôle porte sur la séquence fonctionnelle, non sur la proximité graphique, et s’applique à quatre opérations : insertion d’un Point, déplacement d’un Point, déplacement d’un Exercice, suppression d’un Exercice. Une insertion ou un déplacement de Point qui produirait deux Points consécutifs, ou un Point à une position interdite, est refusé sans mutation du brouillon : ni réorganisation, ni suppression, ni déplacement automatique d’autres éléments. **Déplacement d’un Exercice (D-442, qui remplace sur ce point le refus de D-441).** Le déplacement est appliqué ; le ou les Points qu’il laisserait à une position non autorisée (juste après le Compte à rebours, juste avant la Fin, ou consécutif à un autre Point) sont retirés, sans message ; pour deux Points devenus consécutifs, le premier est conservé. **Suppression d’un Exercice (D-442, recette J6 du 22/10, qui remplace le refus doux de D-441).** La suppression suit la même règle : elle est appliquée et le ou les Points en cause sont retirés, sans message ; la carte supprimée disparaît en fondu et les éléments suivants glissent pour combler sa place (D-442), plus lentement et sans arrêt brutal depuis D-443. Les restrictions existantes sont conservées : aucun Point immédiatement après le Compte à rebours initial ni immédiatement avant la Fin de séance (RM-219, sous réserve de l’exception de début et de fin de Tour ci-dessous). La position en tête de Circuit, avant son premier Exercice (début de Tour), est autorisée et proposée, comme la fin de Tour (D-442, qui remplace la non-proposition de D-441). Aux frontières du Circuit, sont consécutifs au sens structurel : « après le dernier Exercice du Circuit » et « après le Circuit » ; « avant le Circuit » et « après le Circuit » lorsque le Circuit est vide. **Début et fin de Tour à N ≥ 2 (D-442).** Lorsque le Circuit est exécuté plusieurs fois (N ≥ 2 Tours ou Séries), un Point de début de Tour et un Point de fin de Tour se suivraient entre deux Tours : l’application demande alors lequel conserver (« Début de tour » ou « Fin de tour »), ou Annuler l’action qui créerait les deux. Cela vaut pour le placement, le déplacement d’un Point, le déplacement d’un Exercice et le passage de N = 1 à N ≥ 2. À N ≥ 2, un Point de début ou de fin de Tour reste autorisé même si le Circuit ouvre ou clôt la Séance : l’exécution omet seulement l’arrêt qui suivrait le Compte à rebours ou précéderait la Fin. À N = 1, les restrictions de RM-219 s’appliquent ; un Point devenu interdit par le passage à N = 1 est retiré sans message. À l’exécution, dans un Circuit à séries alternées, un passage partiel (la série du dernier Exercice vaut zéro) peut encore faire se suivre deux Points dans le plan développé : le plan d’exécution n’en exécute qu’un, un seul arrêt, sans rien retirer de la Séance enregistrée. Aucun changement de schéma ni d’API technique (D-441, D-442). [31/10/2026, PRE-9 B.6 — ARB-02, ARB-02a, ARB-02b (Hermann, 29/10/2026, registre ch07 « Arbitrages PRE-9 ») : ces règles s’évaluent sur la séquence fonctionnelle de toute la structure — niveau Séance, Cycles, Circuits du niveau Séance ou d’un Cycle. Les frontières ci-dessus valent pour chaque conteneur, Circuit ou Cycle, et pour les conteneurs emboîtés (fin d’un Circuit placé en fin de Cycle, fin du Cycle). Un Point à l’intérieur d’un Cycle est rencontré à chaque répétition ; un Point au niveau Séance, une fois. Un Cycle répété (k ≥ 2) suit les règles du Circuit à N ≥ 2 : Point de début ou de fin de répétition admis même si le Cycle ouvre ou clôt la Séance ; demande de choix entre Point de début et Point de fin de répétition, ou Annuler, quand ils se suivraient entre deux répétitions (placement, déplacement d’un Point, d’un Exercice ou d’un conteneur, suppression d’un Exercice, passage de 1 à k ≥ 2) ; Point devenu interdit au retour à 1 retiré sans message. Un seul mécanisme (ARB-02b).]

<a id="cibles-mixtes"></a>
### Calculs et cas de recette des cibles mixtes

#### Calcul de la durée prévisionnelle

Pour une série i :

- Durée chiffrée : travail connu Ti = durée prescrite.
- Répétitions chiffrées, bip b > 0 : travail estimable Ti = Ri × b.
- À l’échec : travail inconnu, quel que soit le mode ou le bip.
- Répétitions sans bip : travail inconnu, même avec cible numérique.

Les pauses et répétitions de passages proviennent du plan développé, sans réintroduire les phases propres d’un exercice dans une séance. Compte à rebours/Fin sont exclus du total intrinsèque de l’exercice selon les règles existantes.

| Configuration de l’exercice | Résultat prévisionnel | Affichage |
|---|---|---|
| Durée, toutes cibles chiffrées | exact | Durée sans symbole |
| Durée, mélange chiffré/échec | lowerBound | ≥ suivi du total partiel |
| Répétitions avec bip, toutes cibles chiffrées | estimated | ≈ suivi du total |
| Répétitions avec bip, mélange chiffré/échec | lowerBound | ≥ suivi du total partiel |
| Répétitions sans bip, toutes configurations de cibles | omitted | Aucun total d’Exercice |
| Toutes séries à l’échec, dans les deux modes | omitted | Aucun total d’Exercice |

Pour un mélange calculable, le total partiel comprend les contributions de travail connues ou estimables et les pauses réellement prévues. Le travail inconnu n’est pas remplacé par une estimation arbitraire.

Comme dans l’agrégation existante, ≥ sur des répétitions cadencées exprime un total prévisionnel partiel intégrant une estimation. Il ne garantit pas une borne mathématique du temps réel si l’utilisateur accélère ou abrège.

L’omission à l’Exercice ne supprime pas ses pauses du total Circuit/Séance. Ceux-ci conservent le traitement de travail inconnu et de contributions connues déjà spécifié. Une saisie invalide reste une erreur de validation et n’est pas assimilée à omitted.

Dès qu’une cible est À l’échec, aucun calcul inverse depuis un total saisi n’est disponible. Le total applicable est en lecture seule ; omitted reste absent. Le verrouillage déjà imposé par un circuit à séries alternées reste également applicable.

#### Recettes déterministes à intégrer

| ID | Situation | Attendu |
|---|---|---|
| R01 | Durée : 30 s, 45 s, échec ; pause 10 s après chaque série, unilatéral direct | ≥ 1 min 45 s ; total non éditable |
| R02 | Répétitions : 10, 12, échec ; bip 2 s ; mêmes pauses | ≥ 1 min 14 s prévisionnel partiel, incluant du travail estimé |
| R03 | Même exercice avec bip 0 | Aucun total d’Exercice |
| R04 | Trois cibles à l’échec, pauses positives, dans chaque mode et avec/sans bip | Aucun total d’Exercice ; pauses conservées dans le plan et l’agrégat |
| R05 | Durée à l’échec avec bip | Pas de fin automatique ni de nominal estimé ; Suivant termine |
| R06 | 12 bips proposés, utilisateur poursuit | 12 conservé comme estimation, enchaînement non bloqué |
| R07 | 12 proposés, confirmation | 12 déclaré |
| R08 | 12 proposés, correction à 10 | 10 déclaré ; origine et proposition distinguables |
| R09 | Répétitions à l’échec sans bip, pas de saisie | Relevé absent, pas zéro ; suite autorisée |
| R10 | Temps 20 s, reset, 35 s, Suivant | Temps cumulé 55 s ; relevé 35 s |
| R11 | Pause/Reprendre et sons désactivés | Pas de répétitions issues des pauses ; proposition fondée sur intervalles logiques, indépendante du son |
| R12 | Bilatéral et circuit à plusieurs passages | Relevés distincts par côté et occurrence ; séquences de pauses inchangées |
| R13 | Reprise ou double événement de fin | Pas de double comptage ni double relevé ; qualification préservée |
| R14 | Cible vide/invalide | Validation bloquée selon règle existante, pas conversion en échec |
| R15 | Ancien mode À l’échec | Lecture/migration vers Répétitions + cibles échec ; historique sans valeur inventée |
| R16 | Phrase à 2/3/>3 cibles mixtes | Énumération puis compaction actée, segments/gras corrects ; calcul indépendant du corpus |

Ces recettes sont des obligations de la future réalisation, pas des tests exécutés sur l’application.

### Créer ou modifier un Exercice — Déroulement d’un Exercice

Lorsqu’elle est exécutée, l’Exercice suit son propre enchaînement intrinsèque : Compte à rebours d’Exercice éventuel → Séries et Pause entre les côtés éventuelle selon l’Ordre des côtés (D-247) → Fin d’exercice éventuelle. La Pause est exécutée après chaque Série, dernière comprise ; à la frontière des côtés successifs, PN puis PC se cumulent ; dans une occurrence de Séance, seule la dernière Pause est remplacée par une Récupération après exercice positive (D-248). Dans une Séance, la Récupération après exercice de l’occurrence est exécutée ensuite ; en Exécution directe, elle n’existe pas.

### Déroulement d’un Exercice

L’ordre d’exécution vient du paramètre Ordre des côtés : Un côté après l’autre (défaut) ou Les deux côtés à chaque série. En bilatéral N est toujours par côté, paramètres communs aux deux côtés. Les successions et pauses sont celles de chapitre 08, paramètres d’exercice ; aucun repli de PC vers la Pause. Les cibles et Pauses variables proviennent de la ligne courante.

Pi est stockée et exécutée après chaque Série, dernière comprise. À la frontière des côtés successifs, PN puis PC se cumulent. Par paire, Pi suit chaque paire, dernière comprise, et PC reste dans chaque paire. Seule la toute dernière Pause est remplacée par la récupération positive qui suit l’occurrence ; aucune récupération en direct. N=1 normalisé uniforme/par côté. Formules et séquences : chapitre 10, Calculs des durées et ordre des phases.

Le Compte à rebours propre précède les passages et la Fin propre reste unique à l’Exercice complet. En Durée chiffrée, Ti est chronométrée ; en Répétitions et pour toute cible À l’échec, Suivant termine la Série. Construire le plan depuis les paramètres effectifs de chaque Série. Les phases terminales sont substituées avant sommation ; ne jamais ajouter une récupération déjà comprise dans To. Le plan de Séance conserve ses phases structurelles et ses Points d’arrêt.

### Phrase de synthèse des paramètres — Grammaire française v15

Ordre : nombre de séries → contenu → mention de charge éventuelle, après la valeur par série (RM-240, D-422) → pause → côtés → durée applicable. Ponctuation et accords conformes aux 276 cas ; série/séries, menée/menées. Les espaces et unités font partie du texte. Mode affiché à part, absent du début de phrase.

| Cas | Forme |
|---|---|
| Durée uniforme | `{N} séries de {durée}` |
| Durée variable, jusqu’à 3 | `{N} séries de durée variable ({d1}, {d2} puis {d3})` ; à 2, séparer par « puis » |
| Durée variable, plus de 3 | `{N} séries variables, de {min} à {max}` |
| Répétitions uniformes | `{N} séries de {R} répétitions` |
| Répétitions variables, jusqu’à 3 | `{N} séries de {r1}, {r2} puis {r3} répétitions` |
| Répétitions variables, plus de 3 | `{N} séries variables, de {min} à {max} répétitions` |
| Bip positif en Répétitions | Accoler `cadencées toutes les {bip}` aux répétitions |
| À l’échec | `1 série menée jusqu’à l’échec` / `{N} séries menées jusqu’à l’échec` |
| Uniforme, pause positive, N≥1 | `, avec {pause} de pause après chaque série` |
| Uniforme, pause nulle, N>1 | `, enchaînées sans pause` |
| Uniforme, pause nulle, N=1 | Aucune clause de pause |
| Séries variables, tous modes | Clause de pause omise conformément aux 276 cas, même À l’échec ; aucune liste de pauses ajoutée |
| Charge active | `(charge : {c} kg)` en séries identiques, `(charges : {c1}, {c2}, {c3} kg)` jusqu’à trois séries variables, `(charges : {c1}, {c2} kg, ...)` au-delà ; rien sans charge ; accolée à la valeur par série ; une série à zéro figure avec 0 (RM-240, D-414, D-422, D-423) |

N=1 est normalisé uniforme avant génération. Les min/max viennent des cibles actives, pas de la première et dernière ligne. Aucune ellipse après les trois premières valeurs des cibles ; la mention de charge suit ses propres formes, ellipse comprise (D-414). L’omission rédactionnelle des pauses variables ne les retire jamais du plan ni du calcul. La grammaire du classeur dit « la pause figure dans l’énumération », mais ses 276 phrases variables n’énumèrent pas les pauses : conserver exactement leurs formulations, sans inventer cette énumération.

En Durée et À l’échec, le bip n’ajoute aucune clause. En Répétitions, le suffixe cadencé n’existe que pour b>0. Le texte n’explique pas les règles audio.

### Phrase de synthèse des paramètres — Côtés et durée

Sans changement de côté : aucune clause. N=1 bilatéral : « en faisant le côté 1 puis le côté 2 ». N>1 par paire : « en alternant le côté 1 puis le côté 2 à chaque série ». N>1 par côté : « en faisant d’abord toutes les séries du côté 1, puis du côté 2 ». Le côté 1 est celui par lequel l’utilisateur commence ; aucune clause ne désigne un côté anatomique (RM-243, D-407). PC>0 ajoute « , avec {PC} de pause au changement de côté » ; PC=0 omet le suffixe. Les modèles exacts de ponctuation sont ceux des 276 cas.

Après le point final, afficher « Durée totale : {total}. » sans symbole en Durée ; « Durée totale : ≈ {total}. » en Répétitions avec bip. Omettre intégralement en Répétitions sans bip et À l’échec. Le mélange de cibles chiffrées et À l’échec affiche ≥ lorsque sa durée partielle est calculable ; aucun zéro ni tiret de remplacement pour une durée omise. **Redondance : omettre le total seulement pour une Série Durée sans côté ET sans pause.** Avec une pause positive, même une seule Série possède son total affiché. Cette exception rédactionnelle ne masque pas la durée de la carte Catalogue.

La pause après chaque série, dernière comprise, fait partie du calcul intrinsèque. Une récupération positive qui suit l’Exercice remplace seulement la dernière pause dans le plan de Séance ; la phrase intrinsèque demeure descriptive des paramètres de l’Exercice.

### Conventions communes d’interface — Contrôles et bornes v13

Séries : stepper `1..99`. Répétitions : roulette native à une colonne, `1..100` [0..999 depuis le 08/12/2026, D-666 (6)] ; « Aucune répétition, à l’échec » en tête dans une cellule de séries variables seulement (décision PRE-4 Q8 du 16/10, D-385 ; retirée en séries identiques par D-418). Dans le tableau de séries variables, chaque cellule utilise le sélecteur de son champ, pour cette seule cellule (D-417) ; depuis D-434 (19/10/2026), les cellules Durée et Pause et les durées de phase se saisissent au clavier numérique MMSS, la charge au clavier décimal, hors tableaux rien ne change. Durée par Série : roulette `0 s..58 min 55 s` (minimum 0 pour la cible depuis le 28/10), pas de 1 s (D-430) ; en séries identiques, durée numérique seule, À l’échec se réglant par la Condition d’arrêt ; dans une cellule de séries variables en mode Durée, durée numérique ou « À l’échec » (RM-250, D-412). Pause après chaque série et Pause entre les côtés : stepper dans la feuille Exercice, `0..5 min`, tap 1 s et maintien accéléré 1/5/10 selon DSF Bip (D-313) ; stepper pour les réglages du Profil. Cadence : choix Autre, 5 s, 2 s, 1 s et Sans, Autre conservant les bornes et le pas existants (RM-245, D-408). La Pause après chaque série est initialisée à `0 s` dans la feuille ; la Pause entre les côtés copie la valeur courante du Profil. Au changement de mode, les paramètres communs et les dernières valeurs spécifiques de chaque mode sont conservés pendant l’édition. Après la première sélection, le mode ne peut plus revenir à l’état vide. `Terminer` est désactivé avant cette première sélection.

## Composition des séances

### Création et modification d’une Séance

| ID | Règle |
| --- | --- |
| RM-015 | La création s’effectue dans un écran unique `Composer une séance` ; il n’existe plus d’écran préalable réservé au nom. |
| RM-016 | La palette de 12 couleurs organisée en 4 × 3 sert au choix de la couleur d’une Étiquette. La Séance ne possède pas de couleur indépendante : son Étiquette est facultative et fournit sa couleur affichée lorsqu’elle est renseignée (D-188, D-212, RM-001, RM-022). |
| RM-017 | `Continuer` [Libellé remplacé le 26/11/2026 : « Enregistrer » ; en modification, « Fermer » tant que rien n'est modifié — recette de Hermann, remarques b et g ; voir D-123 au registre.] reste désactivé tant que le nom est vide, qu’aucun Exercice valide n’est présent ou qu’un Exercice comporte une cible obligatoire non renseignée : une telle Séance ne peut pas être enregistrée (D-380, D-123). Un contrôle ou champ obligatoire sans valeur est signalé par son fond rouge pâle, qui redevient normal dès qu’une valeur valide est renseignée ; le signalement concerne le contrôle, pas la carte entière, et aucun message d’erreur supplémentaire n’est affiché (D-389). L’Étiquette est facultative ; lorsqu’elle est renseignée, sa couleur devient celle de la Séance. |
| RM-018 | Retour pendant une création commencée ouvre un dialogue flottant centré. `Annuler`, action neutre, conserve les données ; `Confirmer`, action destructive rouge, supprime le brouillon et revient au Catalogue. |
| RM-019 | La Composition expose un seul bouton global `+ Ajouter un exercice`. |
| RM-020 | Le premier Exercice créé est insérée après le Compte à rebours initial et avant le Circuit. Les suivantes sont insérées après le dernier Exercice existant de la Composition ; toutes peuvent ensuite être déplacées manuellement avant, dans ou après le Circuit. |
| RM-021 | Toucher brièvement une carte d’Exercice ouvre directement son édition. Un appui long amorce son déplacement ; l’ordre et la position structurelle ne sont modifiés qu’à la dépose dans une destination valide. La duplication et la suppression sont accessibles par glissement gauche dans la Composition. Dupliquer crée une copie indépendante avec un nouvel identifiant, le suffixe de nom `(copie)` puis numéroté si nécessaire, tous les paramètres locaux et la référence au mouvement de la source ; la copie est placée immédiatement après la source dans la même zone structurelle et ne crée aucun Exercice dans le catalogue. [09/12/2026, recette iPhone (Hermann : « lorsqu'on copie un exercice, il faut retirer l'information "(copie N)" dans le titre de l'exercice. Il n'est plus nécessaire de changer le nom. ») : remplacé pour la duplication d'un Exercice de Séance — la copie garde le titre de sa source, sans suffixe ni numéro de copie ; les copies existantes gardent le leur. Duplication de Séance inchangée.] Cette règle d’appui long ne s’applique pas au Compte à rebours initial ni à la Fin de séance, qui ne sont pas déplaçables. D-445 : l’occurrence lit le mouvement partagé ; le crayon permet sa correction, paramètres et Niveau restent actifs. Duplication conserve le mouvement et copie les paramètres. Aucun indicateur irréversible d’utilisation n’est écrit à l’insertion. [29/10/2026, recette PRE-9 n° 1 (Hermann) : une carte d’Exercice « Paramètres à compléter » ouvre directement la feuille des paramètres d’exécution ; une carte complète ouvre l’Exercice dans le gabarit Mouvement (CE-MVT-01) — voir ch07 « Recette PRE-9 n° 1 — décisions de Hermann du 29/10/2026 ».] [31/10/2026, recette iPhone n° 2 (Hermann, constat c) : remplacé — l’appui court sur toute carte d’Exercice ouvre la feuille des paramètres d’exécution ; l’appui sur sa photo ouvre l’Exercice dans le gabarit Mouvement ; voir ch07 « Recette iPhone n° 2 du 31/10/2026 — lot 3 ».] [04/11/2026, recette iPhone du 04/11 (Hermann) : remplacé pour la photo — l’appui court sur la photo ouvre la fiche de l’Exercice en lecture seule (sans bouton d’action ni modification des paramètres), en modale iOS par le bas ; voir ch07 « Recette iPhone du 04/11/2026 — décisions de Hermann ».] |
| RM-022 | La Séance est classée par Étiquette ; la couleur affichée de la Séance est celle de cette Étiquette. |
| RM-023 | Une Catégorie qualifie un Exercice et porte sa couleur sémantique ; les Zones corporelles restent distinctes. |
| RM-024 | L’enregistrement des Catégories termine la création ou la modification et revient au `Catalogue des séances`, segment `Séances` sélectionné. |
| RM-124 | Dans le MVP, la création d’une Catégorie personnalisée attribue automatiquement l’icône officielle KODJO, persistée et non modifiable par l’utilisateur. Sa couleur est choisie dans la palette de 12 couleurs à la création (D-344) et reste modifiable par l’action `Modifier` (D-259). La couleur de la Séance reste choisie indépendamment de ses Catégories. |

<a id="composition-circuit-et-cycle-technique"></a>
### Composition, Circuit et Cycle

| ID | Règle |
| --- | --- |
| RM-025 | Une Séance contient une suite ordonnée d’exercices, de circuits et de cycles visibles facultatifs ; plusieurs de chaque sont autorisés dans le MVP (D-451). |
| RM-026 | Le Circuit est le conteneur ordonné d’Exercices ; un Tour est une exécution complète. Le nombre de Tours vaut de 1 à 99, avec 1 par défaut (D-209). |
| RM-027 | Dans un en-tête de conteneur, toucher le nombre révèle le stepper. L’unité est non interactive ; l’adjectif du circuit ouvre le choix de nature. Remplace sur ce point D-442 ; voir la référence du 28/10. |
| RM-028 | Le Cycle est visible, compte propre de 1 à 99 répétitions, défaut 1 ; contient des circuits et des exercices directs, sans cycle imbriqué (D-451). |
| RM-029 | Un Exercice appartient directement à la séance, à un cycle ou à un circuit ; ordre persistant. Son nombre d’exécutions dépend de ses conteneurs (D-451, RM-252). |
| RM-030 | Le Compte à rebours initial et la Fin de séance sont structurellement présents. Une valeur de 0 seconde rend la phase instantanée sans la supprimer. Ces deux cartes structurelles ne sont pas déplaçables et n’acceptent aucun appui long de déplacement. |
| RM-031 | Les valeurs initiales de l’application sont de 10 secondes pour le Compte à rebours initial et de 5 secondes pour la Fin de séance. |
| RM-032 | Une modification des valeurs globales s’applique aux nouvelles Séances ; elle ne modifie pas une Séance existante ni une Exécution en cours. |

### Avertissement non bloquant d’enchaînement (D-301)

**Retiré par D-442 (22/10/2026) :** la Composition n’affiche plus aucun message lorsque deux Exercices s’enchaînent sans pause ; aucun autre avertissement ne le remplace. Texte historique : lorsque deux Exercices consécutifs n’ont ni pause effective de transition ni Récupération positive après son occurrence, la Composition affichait l’avertissement non bloquant : « Attention, les exercices vont s’enchaîner sans pause. » Il concerne l’enchaînement entre Exercices ; aucun avertissement distinct entre Séries n’est ajouté. Il n’empêche ni l’enregistrement ni l’exécution et ne modifie aucun paramètre. La condition concerne la frontière entre deux Exercices dans leur ordre d’exécution, y compris aux transitions du Circuit ; elle utilise les paramètres de l’occurrence, sans modifier les règles de substitution R/PN de [Calculs des durées et ordre des phases](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#calculs-des-durées-et-ordre-des-phases). [Remplacé le 06/11/2026 pour la Composition uniquement — D-511 à D-513 : carte 72 pt, photo à 4/rayon 8 ; niveau en ligne 1, prescription en ligne 2 sans chronomètre, récupération conditionnelle en ligne 3 ; chevron de Circuit avant le nom ; placement réservé aux Points d’arrêt. Voir la spec Catalogues, cartes et modales du 06/11 §11.]

### Périmètre fonctionnel du MVP — Création et composition

La création est réalisée dans un écran unique `Composer une séance`. Une Séance possède obligatoirement un nom et une couleur choisie dans une palette prédéfinie de 12 couleurs. Elle devient validable lorsqu’elle contient au moins un Exercice valide et qu’aucun de ses Exercices ne comporte de cible obligatoire non renseignée (D-380).

Une Séance contient :

1. un Compte à rebours initial ;
2. des Exercices éventuellement placées avant le Circuit ;
3. zéro ou plusieurs circuits et cycles visibles, avec leur compte propre, contenant des membres existants (D-451) ;
4. des Exercices éventuellement placées après le Circuit ;
5. une Fin de séance.

Un Exercice peut également porter son propre Compte à rebours et sa propre Fin d’exercice. La Composition peut contenir un Point d’arrêt déplaçable ; son attente n’est pas comptabilisée dans la durée d’exécution.

Le cycle visible contient des circuits et des exercices directs et répète sa séquence de 1 à 99 fois, défaut 1 ; aucun cycle technique implicite (D-451, RM-252).

Un Exercice est une action exécutée en mode Durée ou Répétitions, avec cible chiffrée ou À l’échec par série. Elle comprend au moins une Série et peut inclure une Pause après chaque série. Un Exercice bilatéral peut en outre définir une **Pause entre les côtés**, exécutée selon l’Ordre des côtés. La **Récupération après exercice** n’est pas intrinsèque à l’Exercice : elle appartient à son occurrence lorsqu’elle est placée dans une Séance.

Durée intrinsèque calculable : unilatéral Σ(Ti+Pi) ; succession des côtés 2Σ(Ti+Pi)+PC ; par paire 2ΣTi+ΣPi+N×PC. N=1 normalisé succession. Occurrence calculable To=T−PN+R si R>0, sinon To=T. Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. Travail + pause après chaque série, dernière comprise ; seule la dernière Pause est remplacée par la Récupération positive qui suit. Compte à rebours/Fin exclus du total intrinsèque. Aucun calcul issu de Figma ou d’Excel.

Les valeurs initiales de l’application sont de 10 secondes pour le Compte à rebours initial et de 5 secondes pour la Fin de séance. L’utilisateur peut choisir 0 seconde, ce qui rend la phase instantanée sans la supprimer du modèle. Ces deux cartes structurelles ne sont pas déplaçables.

### Extension du contenu planifiable — Parcours — Récupération après exercice portée par l’occurrence

La récupération est une durée propre à l’Exercice, affichée sans duplication dans la Composition et réglée uniquement dans Paramètres d’exécution. À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible.

### Composer une séance / Modifier une séance — Validation de la Composition

L’écran ne comporte pas de bouton `Démarrer`.

L’action `Continuer` valide la Composition. [Libellé remplacé le 26/11/2026 : « Enregistrer » ; en modification, « Fermer » tant que rien n'est modifié — recette de Hermann, remarques b et g ; voir D-123 au registre.] Elle reste désactivée tant que le nom n’est pas renseigné, que la Composition ne contient pas au moins un Exercice valide ou qu’un de ses Exercices comporte une cible obligatoire non renseignée (D-380, D-123). Le contrôle ou champ obligatoire sans valeur est signalé par son fond rouge pâle, sans message supplémentaire (D-389). L’Étiquette est facultative ; lorsqu’elle est sélectionnée, sa couleur devient celle de la Séance. [Remplacé le 06/11/2026 pour la Composition uniquement — D-511 à D-513 : carte 72 pt, photo à 4/rayon 8 ; niveau en ligne 1, prescription en ligne 2 sans chronomètre, récupération conditionnelle en ligne 3 ; chevron de Circuit avant le nom ; placement réservé aux Points d’arrêt. Voir la spec Catalogues, cartes et modales du 06/11 §11.]

En création comme en modification, l’Étiquette de la Séance est gérée depuis la Composition par la modale `Étiquettes`. L’Étiquette sélectionnée est affichée sous le nom de la Séance et porte sa couleur.

La Séance n’est exécutable que si elle contient au moins un Exercice valide.

### Composer une séance / Modifier une séance — Enregistrement

Les modifications internes sont conservées au fur et à mesure dans le brouillon de la Composition, sous réserve des validations explicites prévues par les écrans d’édition ; seule l’action `Continuer` les enregistre (D-388). [Libellé remplacé le 26/11/2026 : « Enregistrer » ; en modification, « Fermer » tant que rien n'est modifié — recette de Hermann, remarques b et g ; voir D-123 au registre.]

### Composer une séance / Modifier une séance — Composition — Récupération après exercice — D-208 révisée sur l’affichage

En Composition, la récupération après occurrence n’a plus de ligne structurelle propre : sa valeur, si elle est affichable, apparaît dans la troisième ligne de la carte de l’Exercice qui la précède, avec son sablier. Un sablier de présentation sans valeur sur une maquette ne crée aucune récupération ; une récupération absente est distincte d’une récupération existante à `0 s`, dont la valeur reste masquée. La donnée reste solidaire de chaque occurrence lors du déplacement, de la duplication et de la suppression. Son exécution après l’occurrence (y compris fin de Tour/Séance) et les calculs restent ceux de D-208. Changement de présentation uniquement, selon D-435.

L’éditeur conserve `Pause entre les côtés`, exposée uniquement avec changement de côté (Avec, D-406) ; aucune récupération post-exercice n’est ajoutée à la synthèse intrinsèque.

### Composition d'une séance — Validation

Une séance est considérée comme valide lorsqu'elle contient au minimum un Exercice.

Un exercice est valide lorsque toutes les informations obligatoires correspondant à son type sont renseignées.

Lorsqu’un contrôle obligatoire ne possède aucune valeur renseignée, son fond habituellement gris devient rouge pâle ; pour un stepper, les cercles des boutons − et + conservent strictement leurs couleurs normales ; aucun contour orange n’est appliqué (D-398) ; la valeur absente reste représentée par « — ». Un champ obligatoire vide suit le même principe. Le fond redevient normal lorsque le contrôle possède une valeur valide ; les champs facultatifs vides ne sont pas concernés. Le signalement concerne le contrôle, pas la carte entière (CIR-09 : aucun marqueur d’incomplétude sur la carte) ; aucun message d’erreur supplémentaire n’est affiché (D-389).

Une séance dont un Exercice comporte une cible obligatoire non renseignée ne peut pas être enregistrée (D-380).

### Composition d'une séance — Principes de conception

La composition d'une séance repose sur les principes suivants :

- chaque exercice est indépendante ;
- l'utilisateur garde en permanence la maîtrise complète de la structure de sa séance ;
- les modifications de la Composition restent dans le brouillon jusqu’à l’action `Continuer`, seule action qui les enregistre ; les règles d’annulation et de restitution applicables sont conservées (D-388) [Libellé remplacé le 26/11/2026 : « Enregistrer » ; en modification, « Fermer » tant que rien n'est modifié — recette de Hermann, remarques b et g ; voir D-123 au registre.] ;
- toute séance peut être modifiée ultérieurement sans impact sur les exécutions déjà enregistrées.

### Placement des récupérations et des points d’arrêt — Positions, ordre et retrait

En Composition v2, aucun trait de démarcation autonome ne subsiste entre les cartes : seul le rail segmenté et les connexions des points d’arrêt matérialisent l’enchaînement. Les références historiques à un trait maintenu hors placement (D-303) sont remplacées sur ce rendu par D-435, arbitrage D1 du 21/10. En mode placement, les cartes restent visuellement grisées afin d'indiquer leur indisponibilité au toucher (arbitrage D6), sans griser les zones d'insertion ni masquer les commandes accessibles.

Le mode Placement ne porte que sur les Points d’arrêt. Les cartes restent grisées, les emplacements autorisés restent actionnables et défilants jusqu’à la dernière position. Un Point existant apparaît sélectionné ; sa désélection programme son retrait. Confirmer applique le sous-brouillon atomiquement, Annuler le restitue ; l’enregistrement final reste celui de la Séance. Les contraintes de position, de non-consécutivité et de déplacement des Points restent celles de RM-251. Aucune zone d’ajout ou de retrait de Récupération n’est proposée.

Récupération uniquement après une occurrence, y compris la dernière ; aucune récupération avant le premier Exercice. Point d’arrêt : frontières existantes conservées, interdit juste après le compte à rebours initial et juste avant Fin de séance (sauf début ou fin de Tour à N ≥ 2, D-442), permis avant/après Circuit, en tête de Circuit (D-442) et entre ses Exercices ; deux Points d’arrêt ne se suivent jamais dans l’ordre structurel sans Exercice entre eux, une récupération n’étant pas un séparateur (RM-251, D-441). Les deux types ont donc un parcours commun sans devenir interchangeables à toutes les frontières. [31/10/2026, PRE-9 B.6 — ARB-02a/b : mêmes règles à tous les niveaux de la structure — tête et fin de chaque Cycle comprises (début ou fin de répétition à k ≥ 2) ; voir RM-251.]

À un emplacement partagé : Exercice → récupération positive → Point d’arrêt → suite. Les éléments internes au Circuit s’exécutent à chaque Tour. Circuit désigne le groupe, Tour sa répétition. [Remplacé le 06/11/2026 pour la Composition uniquement — D-511 à D-513 : carte 72 pt, photo à 4/rayon 8 ; niveau en ligne 1, prescription en ligne 2 sans chronomètre, récupération conditionnelle en ligne 3 ; chevron de Circuit avant le nom ; placement réservé aux Points d’arrêt. Voir la spec Catalogues, cartes et modales du 06/11 §11.]

Le mode Placement ne porte que sur les Points d’arrêt. Les cartes restent grisées, les emplacements autorisés restent actionnables et défilants jusqu’à la dernière position. Un Point existant apparaît sélectionné ; sa désélection programme son retrait. Confirmer applique le sous-brouillon atomiquement, Annuler le restitue ; l’enregistrement final reste celui de la Séance. Les contraintes de position, de non-consécutivité et de déplacement des Points restent celles de RM-251. Aucune zone d’ajout ou de retrait de Récupération n’est proposée.

### Consultation média pendant l’Exécution — MVP — Récupérations — conception détaillée D-208

L’éditeur d’Exercice porte `sideRecoverySeconds` uniquement pour un Exercice bilatéral. Le passage du Changement de côté à Sans rend ce paramètre sans objet. Lors du passage de Sans à Avec (D-406), la valeur initiale provient du défaut global **Pause entre les côtés** du Profil (`10 s` dans le Figma de référence) et reste modifiable dans l’éditeur de l’Exercice.

La récupération est une durée propre à l’Exercice, affichée sans duplication dans la Composition et réglée uniquement dans Paramètres d’exécution. À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible.

### Cadence — comportements communs complémentaires — Avertissement d’enchaînement sans pause (D-301)

**Retiré par D-442 (22/10/2026) :** la Composition n’affiche plus aucun message lorsque deux Exercices s’enchaînent sans pause ; aucun autre avertissement ne le remplace. Texte historique : lorsque deux Exercices consécutifs n’ont ni pause effective de transition ni Récupération positive après son occurrence, la Composition affichait l’avertissement non bloquant : « Attention, les exercices vont s’enchaîner sans pause. » Il concerne l’enchaînement entre Exercices ; aucun avertissement distinct entre Séries n’est ajouté. Il n’empêche ni l’enregistrement ni l’exécution et ne modifie aucun paramètre.

### Champs et comportements des fonctionnalités — Pauses et symboles

La récupération est une durée propre à l’Exercice, affichée sans duplication dans la Composition et réglée uniquement dans Paramètres d’exécution. À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible.

## Circuits

### Règles transverses — circuits

- Nature tours : développement historique conservé. Nature séries : boucle i=1..N, puis exercices dans l’ordre, série i seulement.
- Passage bilatéral unique : côté de départ → PC → autre côté → Pi. Aucun Pi ajouté avant PC ; réglage propre non réécrit. R positive remplace seulement Pi terminale.
- Conversion tours→séries : extension par dernière ligne active ; troncature au-delà de N. Confirmation si au moins un exercice perd des séries. Annuler préserve intégralement l’état précédent. Séries→tours : aucun message, valeurs conservées.
- Diminution de N sans conversion : immédiate, sans message, réserve jusqu’à enregistrement de la séance ; augmentation restaure d’abord, puis préremplit.
- Ajout catalogue avec perte : confirmer ou abandonner l’ajout, sans modification du catalogue. Sortie : conserver nombre et paramètres. Multicircuit dans le MVP depuis D-451.
- Régime identiques/variables indépendant de la nature. Normalisations et validations existantes conservées, sauf déroulement contextuel bilatéral explicitement défini ci-dessus.
- Préparation/fin : séance uniquement en SESSION, exercice uniquement en autonome ; aucun booléen.
- Points/récupérations internes répétés ; externes non répétés. R0 ne supprime pas Pi. Ne jamais compter une récupération deux fois.
- Durée et progression suivent le plan effectif. lowerBound prime sur estimated, qui prime sur exact dans les agrégats ; omitted reste propre à l’exercice concerné.

### Extension validée du modèle — Développement des circuits

Zéro, un ou plusieurs circuits par composition MVP (D-451). Tours : répéter N fois le bloc contenant toutes les séries de chaque exercice. Séries : pour i=1..N, exécuter série i de A, série i de B, etc. A/B à 3 séries et compte 3 : 18 occurrences en tours,6 en séries, avant côtés et pauses.

Le régime n’est pas contraint par le circuit. Conversion vers séries adapte chaque copie locale à N, avec confirmation uniquement si des valeurs sont perdues ; retour tours conserve les valeurs actives. Le nombre hérité et le total affichable sont en lecture seule dans l’exercice. La sortie du circuit conserve N et les paramètres actifs. Ajout catalogue et déplacement/sortie ne modifient jamais la définition source.

Les récupérations et points internes sont développés à chaque passage à leur position ; extérieurs au circuit, ils ne se répètent pas. Compte à rebours/Fin propres exclus en SESSION sans booléen. Bilatéral dans un circuit à séries alternées : premier côté → PC → second côté → Pi ; récupération positive remplace seulement Pi terminale.

### Composition d'une séance — Circuit et compte

Le MVP accepte plusieurs circuits par composition, directement dans la séance ou dans un cycle (D-451). Sa nature est Tours ou Séries ; le compte vaut de 1 à 99, par défaut 1, dans la composition libre. Un circuit à séries groupées répète les exercices complets ; un circuit à séries alternées entrelace leurs séries de même indice. Les contraintes propres aux formats sont détaillées dans la section Formats.

<a id="composition-dune-séance--cycle-technique"></a>
### Composition d'une séance — Cycle

Le cycle visible répète sa séquence de circuits et d’exercices directs de 1 à 99 fois, défaut 1 (D-451). Aucun cycle technique implicite ; les exercices directs de la séance ne sont pas répétés par un cycle.

<a id="circuits"></a>
### Composition d'une séance — Circuits de tours et de séries

#### Un circuit est *de tours* ou *de séries*

##### La règle

Un circuit porte désormais une **nature**, qui prend deux valeurs. L’ordre des exercices est conservé, mais le développement de leurs séries et le nombre d’occurrences exécutées diffèrent. La nature détermine aussi **d’où vient le nombre de séries de chaque exercice**.

| | circuit **de tours** | circuit **de séries** |
|---|---|---|
| exemple : compte 3, A et B à 3 séries | (A1 A2 A3 B1 B2 B3) × 3 | A1 B1 A2 B2 A3 B3 |
| nombre de séries par exercice | propre à chaque exercice, **indépendant** d'un exercice à l'autre | **identique pour tous**, hérité du circuit |
| ce qu'un passage exécute | toutes les séries de chaque exercice | **une et une seule** série de chaque exercice |
| statut | comportement actuel, inchangé | nouveau |

Le circuit à séries groupées **est** le comportement existant : rien n'y change. Le circuit à séries alternées **ne crée pas de paramètre**, il **contraint** un paramètre existant — le nombre de séries de chaque exercice du circuit vaut N, le nombre porté par l'en-tête.

C'est le circuit à séries alternées qui rend exprimable le **circuit à volumes progressifs** : X exercices qui s'enchaînent, dont les volumes croissent d'un passage au suivant.

##### Le contrôle

Le compteur affiche « N tours · groupées » ou « N tours · alternées ». Toucher le nombre révèle le stepper ; l’unité tour(s) n’est pas interactive ; toucher l’adjectif ouvre le choix Séries groupées / Séries alternées. Ce rendu remplace D-442 sur la permanence du stepper et D-443 sur son alignement. La durée figure à droite. Voir [Composition : circuits, cycles et création](../KODJO-Composition-conteneurs-2026-10-28.md). [29/10/2026, recette PRE-9 n° 1 (Hermann) : « l’unité tour(s) n’est pas interactive » remplacé : nombre et unité contigus, en gras, forment une seule cible qui révèle le stepper — voir ch07 « Recette PRE-9 n° 1 — décisions de Hermann du 29/10/2026 ».]

##### La conversion entre les deux natures

Le nombre et l’unité ne changent pas : « 3 tours · groupées » devient « 3 tours · alternées ».

**Séries → tours ne perd rien.** La contrainte disparaît, chaque exercice garde son compte et ses valeurs. Aucune confirmation.

**Tours → séries force tous les exercices à N.** Un exercice qui a moins de N séries en gagne, **préremplies en répétant sa dernière valeur** ; un exercice qui en a plus **perd les séries au-delà de N, avec leurs valeurs**.

**L'aller-retour n'est donc pas réversible**, et c'est ce qui justifie une confirmation.

##### La règle de déclenchement de la confirmation

Une fenêtre de confirmation — Annuler / Confirmer — s'affiche **si et seulement si au moins un exercice perd des valeurs**.

Un exercice qui en gagne ne la déclenche pas : rien n'est détruit, et la valeur ajoutée est visible et corrigible à l'écran suivant.

**Les séries tronquées par une conversion confirmée ne sont pas mémorisées.** Un retour vers « tours » ne les restitue pas. Annuler abandonne toute la conversion : nature, compte et exercices restent inchangés. La diminution du compte sans changement de nature suit une règle distincte de brouillon, définie dans [Nombre imposé et diminution](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#nombre-imposé-et-diminution).

##### Ce que le circuit ne contraint pas

**Une correction d'une formulation antérieure.** La définition du circuit à séries alternées a été écrite une première fois comme « les exercices ont des séries variables, leur nombre est identique d'un exercice à l'autre et il est hérité ». **Le mot « variables » n'a pas lieu d'y être.**

**Le circuit contraint le nombre de séries, jamais leur régime.** Le régime — séries identiques ou séries variables — est un réglage propre à chaque exercice, et il existe déjà dans les écrans (contrôle « Type de série » de la modale des modalités d'exécution, D-413). Basculer de tours à séries ne change que le compte.

**Le défaut d’un exercice nouvellement créé et ajouté à un circuit est « identiques ».** Un exercice existant provenant du catalogue conserve son régime (voir [Ajout et sortie du circuit](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#ajout-et-sortie-du-circuit)). Il naît à une série ; le circuit porte son compte à N ; le préremplissage répète la même valeur. Sa carte lit alors « 3 × 30 s ».

---

#### Le régime des séries d'un exercice

##### Deux valeurs

| régime | signification |
|---|---|
| **identiques** | toutes les séries ont la même valeur |
| **variables** | chaque série a sa propre valeur |

Le réglage est porté par le contrôle segmenté « Type de série » (Variables / Identiques), qui remplace le champ de la ligne « Séries » et son popover à deux entrées (D-413).

##### Trois états d'affichage, pas deux

Le régime et le repli de la liste sont **deux informations distinctes**, portées par l’option sélectionnée du contrôle Type de série pour le régime et par le chevron intégré à l’option Variables pour le repli (RM-247, D-410).

| état | Type de série | chevron intégré à Variables |
|---|---|---|
| séries identiques | `Identiques` | **absent** — il n'y a pas de liste |
| variables, liste visible | `Variables` | déployé (vers le haut) |
| variables, liste masquée | `Variables` | replié (vers le bas) |

##### Le préremplissage, et la disparition du marqueur d'incomplétude

**Une série validée satisfait les paramètres requis par son mode.** Durée et Répétitions exigent une cible valide ; À l’échec n’exige pas de cible numérique. Une nouvelle série copie les paramètres de la dernière ligne active dans l’ordre courant, après restauration prioritaire des lignes temporairement retirées lorsque celle-ci s’applique. Cette règle existe déjà dans paramètres d’exercice du chapitre 08; elle comprend la cible et la Pause. Le Bip reste commun à l’exercice.

Conséquence directe : **il n'y a pas d'état « volume manquant » à signaler sur une carte de composition.** Le marqueur d'incomplétude envisagé pour la carte n'a plus d'objet et ne doit pas apparaître dans la documentation.

Depuis le 28/10, une nouvelle ligne ajoutée manuellement porte un tiret et exige une saisie ; elle n’est pas initialisée à zéro. L’extension forcée par conversion conserve la copie de la dernière valeur prévue par le contrat de conversion. Si cette valeur est zéro et que l’adaptation ne laisse aucun volume, la validation de l’exercice tout nul s’applique.

---

#### Compléments normatifs issus des arbitrages du 12 octobre

##### Périmètre et plan d’exécution

Le MVP accepte plusieurs circuits et cycles depuis D-451. Les règles de déplacement inter-circuits ci-dessous entrent donc dans le périmètre courant.

Circuit à séries alternées : pour chaque indice i de 1 à N, parcourir les exercices dans l’ordre de composition et exécuter leur série i. Chaque passage d’un exercice bilatéral réalise ses deux côtés avant de passer à l’exercice suivant. Le côté de départ est conservé. **Le circuit n’écrit pas le réglage Ordre des côtés de l’exercice et ne le rend pas en lecture seule.** Le déroulement est unique : premier côté → Pause entre les côtés → second côté → Pause après la série → exercice suivant. Le réglage enregistré « Un côté après l’autre » ne crée pas de seconde variante de passage dans un circuit à séries alternées.

Une récupération interne suit son emplacement de composition à chaque passage. Exemple, récupération après B : A1 → B1 → R → A2 → B2 → R → A3 → B3 → R. Si R>0, elle remplace uniquement la pause terminale du passage de B ; les pauses de A sont conservées. R=0 n’ajoute aucune phase et ne remplace aucune pause. La pause configurée reste dans les données de l’exercice.

Un point d’arrêt **interne** suit également son emplacement à chaque passage. Conserver l’ordre existant : Exercice → Récupération positive éventuelle → Point d’arrêt → suite. Les points extérieurs au circuit restent extérieurs : ils ne sont pas dupliqués avec ses passages. Leur attente reste exclue des durées prévues. Si un passage partiel (la série du dernier exercice vaut zéro) fait encore se suivre deux points dans le plan développé, le plan d’exécution n’en exécute qu’un, sans rien retirer de la séance enregistrée (RM-251, arbitrage de Hermann du 22/10/2026).

**Préparation et fin :** un exercice seul utilise son Compte à rebours et sa Fin d’exercice une fois. Dans une séance, ces paramètres propres ne sont jamais exécutés : seuls ceux de la séance s’appliquent, par substitution, une fois aux frontières de la séance. Cette décision explicite remplace pour la cible de cette évolution les mentions contraires du référentiel (voir §10). Aucun compte à rebours supplémentaire à chaque série ou passage. **Clarification du 12/10 à 09h28 : aucun booléen de Séance, même désactivé par défaut, ni contrôle correspondant. La règle est inconditionnelle. Figma est confirmé aligné par le propriétaire.**

Le déplacement d’une série conserve le comportement de paramètres d’exercice du chapitre 08 : ses paramètres se déplacent ensemble, l’ordre est renuméroté et les autres exercices restent inchangés. Aucun nouvel arbitrage ni redesign.

##### Nombre imposé et diminution

Dans un circuit à séries alternées, le nombre de séries de chaque exercice est N, porté par l’en-tête. Dans la feuille de l’exercice, il reste visible avec sa valeur réelle, non modifiable. La mention discrète de son origine et un éventuel astérisque seront positionnés dans Figma. Pas de tiret à la place du nombre. **Ce nouvel état de lecture seule ne concerne pas l’Ordre des côtés.** Le régime reste celui de l’exercice, sous réserve des règles existantes de N=1.

Diminuer N, sans changer la nature du circuit, est immédiat et sans message. Les lignes retirées sont conservées pendant **l’édition de la séance** ; réaugmenter les restaure avec leurs paramètres et leur ordre. L’enregistrement ne conserve que les lignes actives. Une augmentation postérieure copie la dernière ligne persistée. Une ouverture/validation de la feuille d’un exercice ne doit pas purger à elle seule la réserve créée par le compteur du circuit : cette réserve appartient au brouillon de séance.

Cette réserve est une exception limitée au brouillon, pas un historique persistant. Elle est distincte de la troncature définitive d’une conversion confirmée. Les lignes retirées ne participent ni aux cartes, ni à la grille, ni au calcul, ni au plan.

Hors héritage du circuit, conserver la frontière existante de la feuille : restauration avant ✓ ; après ✓ les lignes retirées de cette feuille ne sont plus conservées. Aucun allongement implicite de leur durée de vie à toute la séance.

##### Ajout et sortie du circuit

Un exercice du catalogue ajouté au circuit conserve son régime et ses paramètres, puis son exemplaire de séance est adapté à N. S’il manque des séries, copier la dernière ligne ; s’il faut en retirer, confirmation avant application. Annuler abandonne l’ajout ; confirmer applique l’ajout et l’adaptation atomiquement. **L’exercice du catalogue n’est jamais modifié.**

Sortir l’exercice du circuit conserve le nombre actif et les paramètres actuels. Le nombre redevient modifiable ; aucun ancien nombre n’est restauré et aucun message n’est nécessaire.

Dans le MVP depuis D-451 : déplacement vers un autre circuit à séries alternées selon la même adaptation. Annuler conserve emplacement et données d’origine ; confirmer réalise déplacement et adaptation ensemble.

##### Régime et validation : règles existantes conservées

Variables → identiques reprend la première ligne dans l’ordre actuel : cible **et Pause**, déjà définies dans paramètres d’exercice du chapitre 08. Aucun nouveau message. La réactivation avant ✓ retrouve le tableau variable ; validation en uniforme ne persiste pas les alternatives cachées.

Ajouter une série restaure d’abord une ligne récupérable, sinon copie la dernière ligne active. Les pauses et cibles suivent la règle existante. Changer de mode ne convertit pas arbitrairement les cibles : les validations et la conservation temporaire propres aux modes restent celles de [Paramètres et brouillon d’un exercice](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#paramètres-et-brouillon-dun-exercice).

L’absence de marqueur d’incomplétude sur la carte de composition **ne supprime pas les erreurs de saisie dans la feuille**. Un changement de mode peut exiger une nouvelle cible ; ✓ reste interdit tant qu’une cible requise est invalide. À l’échec ne demande jamais de volume numérique.

##### Grille des volumes

- Colonnes S1…Smax, où Smax est le nombre maximal de séries des exercices ; circuit à séries alternées : Smax=N.
- Série inexistante : `—`, sans signifier zéro ou erreur de saisie.
- Répétitions : nombres dans les cellules ; `rép.` en dernière colonne.
- Durées : `min:ss` dans toutes les cellules, par exemple `0:45`, `1:00`, `1:30` ; `min:ss` en dernière colonne.
- À l’échec : `✓` dans chaque cellule existante, `À l’échec` en dernière colonne. Dans cette vue de composition, le symbole signifie série prévue, jamais résultat réalisé. Libellé accessible : « Série N, à l’échec ».
- La grille Volumes devra conserver l’unité du mode pour les cibles mixtes. (transféré du [DSF — Deux modes et cible À l’échec du 13/10/2026](../DSF-DEUX-MODES-ECHEC-2026-10-13.md), § « Accessibilité et limites », G4.)
- Bilatéral : cible **par côté**, sans doublement ; pastille de côté près du nom. Une cible de 10 répétitions par côté affiche 10.
- Lecture seule ; aucune pause ou récupération dans cette grille. Les durées `min:ss` sont des cibles de travail et non des totaux incluant les pauses.
- Conserver défilement horizontal des séries, colonne Exercice et colonne Unité/mode fixes ; contenu vertical accessible et défilant.

##### Suppression et interactions

Croix de suppression : retirer immédiatement, sans confirmation ; message discret « Série supprimée — Annuler ». Annuler restaure les paramètres et la position. Toute modification du brouillon de la feuille (Cible, Pause, N, Mode, Régime, Bip, Pause commune, réordonnancement, autre retrait) invalide Annuler ; seules l’ouverture et la fermeture d’un popover ou du sélecteur, sans application, ne l’invalident pas (décision PRE-4 Q29 du 16/10, D-385). Réutiliser la convention existante de notification ; ne pas inventer une durée ou un nouvel écran. Les bornes de validité existantes restent applicables.

Dans un circuit à séries alternées, le nombre se règle dans l’en-tête : pas de suppression locale permettant de rompre l’invariant N dans un seul exercice. Le déplacement de lignes reste possible.

Un appui extérieur sur une cible destructive range d’abord l’outil sans déclencher la destruction. Un appui sur une cible inoffensive peut fermer et agir en un seul geste.

La pastille de nature et le chiffre sont deux cibles distinctes ([Le contrôle](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#le-contrôle) corrigé). Le régime et le repli restent deux informations distinctes ; le chevron est intégré à l’option Variables (RM-247, D-410). Leur position, la couleur de la suppression et l’indication de lecture seule sont des finitions DSF/Figma, pas de nouveaux choix métier.

## Formats de séances

**Cible Formats active — 02/11/2026 :** [Formats d’entraînement — référence active du 2 novembre](../KODJO-Formats-entrainement-2026-11-02.md). Quatre Formats spécialisés (AMRAP, EMOM, For time, Death by) ; Tabata et cinq départs rapides standards modifiables (30/30, Renforcement, Superset, Progression, À l’échec). L’Exercice autonome ou le Circuit porte le Format selon le temps commun et la fin coordonnée ; le Circuit expose Format d’origine non modifiable et sa nature fixée, ses réglages applicables restant modifiables. Death by alterné : Format au Circuit, intervalle propre à chaque membre, aucune durée d’en-tête. Le portage exclusivement Exercice, les verrous Tabata/30/30 et le départ Libre dans la grille ne sont plus des règles actives.

<a id="formats-regles"></a>
### Formats — règles métier transverses

<a id="fmt-01"></a>
#### RM-FMT-01

**FMT-01.** Quatre Formats spécialisés : AMRAP, EMOM, For time et Death by. Exercice autonome porteur ou Circuit porteur selon le partage temporel et la fin coordonnée ; Format d’origine du Circuit hérité et non modifiable, nature fixée. Tabata et 30/30 sont des préconfigurations standards.

<a id="fmt-02"></a>
#### RM-FMT-02

**FMT-02.** Origine de création de la Séance distincte du Format. Tabata et cinq départs rapides (30/30, Renforcement, Superset, Progression, À l’échec) restent librement modifiables ; aucune entrée Libre ni Gainage · Mobilité dans la grille active.

<a id="fmt-03"></a>
#### RM-FMT-03

**FMT-03 — Identité du format.** Le format est fixé à la création et ne devient pas un autre format par édition ordinaire. Les constantes restent imposées. [29/10/2026, ARB-03 : le Format est fixé à la création de l’élément formaté (Circuit ou Exercice).] [30/10/2026, décision de Hermann du 30/10/2026, correction PRE-9 C.1 : « (Circuit ou Exercice) » remplacé par « (Exercice) ».]

<a id="fmt-04"></a>
#### RM-FMT-04

**FMT-04.** Les réglages effectivement portés par l’Exercice ou le Circuit restent modifiables selon le Format, identité conservée. En Death by alterné, intervalle local au membre et aucune durée d’en-tête ; groupé coordonné, intervalle commun du Circuit.

<a id="fmt-05"></a>
#### RM-FMT-05

**FMT-05 — Valeurs dérivées.** Toute modification d’un réglage ou de la composition met à jour les valeurs calculées et la synthèse courante. Une valeur calculée n’est pas un second réglage concurrent.

<a id="fmt-06"></a>
#### RM-FMT-06

**FMT-06 — Historique.** Modifier la séance ne modifie pas rétroactivement les paramètres ni les résultats de ses exécutions passées. Cette préservation réutilise l’exigence générale d’instantané ; elle n’invente pas un nouvel historique parallèle.

<a id="fmt-07"></a>
#### RM-FMT-07

**FMT-07 — Présentation et synthèse.** Le texte descriptif du modèle peut rester fixe ; la synthèse de la séance décrit ses paramètres effectifs. Une synthèse ne disparaît pas au seul motif que la séance a été composée ou modifiée.

<a id="fmt-08"></a>
#### RM-FMT-08

**FMT-08 — Indexation explicite.** Une échelle de valeurs est indexée sur l’unité nommée par le paramètre. Une liste numérique ne change pas d’unité par simple changement de libellé ou réinterprétation technique.

<a id="fmt-09"></a>
#### RM-FMT-09

**FMT-09.** Circuit standard et Circuit porteur utilisent les conteneurs existants. Compatibilité standard : AMRAP/For time groupés admis et alternés refusés ; EMOM groupé/alterné admis ; Death by autonome groupé admis avec fin locale et redémarrage, standard alterné refusé. Tabata/30/30 suivent les règles standards sans restriction N=8.

<a id="fmt-10"></a>
#### RM-FMT-10

**FMT-10.** Tabata préconfigure 8 séries de 20 s et Pause 10 s par Exercice ; ce sont des valeurs modifiables, pas des constantes imposées.

<a id="fmt-11"></a>
#### RM-FMT-11

**FMT-11.** Tabata avec plusieurs mouvements : À la suite ou En alternance. Le Nombre de séries désigne les séries de chaque mouvement, pas un total réparti entre eux.

<a id="fmt-12"></a>
#### RM-FMT-12

**FMT-12.** Tabata À la suite : Circuit standard groupé à un tour dès deux Exercices ; A1…A8 puis B1…B8. La récupération remplace la Pause terminale : avec 60 s entre mouvements, 530 s = 8 min 50 s.

<a id="fmt-13"></a>
#### RM-FMT-13

**FMT-13.** Tabata en alternance : Circuit standard à N tours ; une série de chaque membre par tour, chaque mouvement gardant ses N séries. À 8 séries de 20/10 pour A et B, 8 min sans autres phases ; aucun verrouillage métier N=8.

<a id="fmt-14"></a>
#### RM-FMT-14

**FMT-14.** Questionnaire et récapitulatif Tabata : Nombre de séries, compte de chaque mouvement ; synthèse et déroulé actualisés selon les réglages courants.

<a id="fmt-15"></a>
#### RM-FMT-15

**FMT-15.** Le contrôle « Exécution » est en dernière ligne du bloc Paramètres, après Durée totale, avec séparateur. Son libellé et les options sont alignés sur la même ligne ; la taille de texte est celle des paramètres voisins. Le layout précis relève du DSF et du Figma courant.

<a id="fmt-16"></a>
#### RM-FMT-16

**FMT-16.** Dans la composition par exercice, la carte affiche le volume `8 × 20 s`, sans afficher la pause dans cette expression.

<a id="fmt-17"></a>
#### RM-FMT-17

**FMT-17.** Modale Tabata standard : Mode, Condition d’arrêt, Séries, Objectif de durée et Pause sont modifiables. Répétitions, À l’échec et Variables ne sont pas verrouillés à cause de l’origine Tabata.

<a id="fmt-18"></a>
#### RM-FMT-18

**FMT-18.** Les 10 secondes constituent la pause après chaque série. Une récupération de séance n’est pas créée pour rendre cette pause visible. Aucune récupération supplémentaire n’est ajoutée par défaut. Si une récupération positive est explicitement ajoutée là où le modèle l’autorise, sa substitution à la dernière pause suit SRC-04/05, sans double comptage.

<a id="fmt-19"></a>
#### RM-FMT-19

**FMT-19.** 30/30 est un départ standard modifiable : 6 séries identiques, effort 30 s, Pause 30 s, durée 6 min, récupération 0 s initialement. Pause de série et récupération de l’Exercice sont distinctes ; aucune constante propre 30/30.

<a id="fmt-20"></a>
#### RM-FMT-20

**FMT-20.** **EMOM — tableau et validation du 5 novembre.** Tableau Unité | S1…Sn, quatre colonnes visibles au plus, nom et unité fixes ; chaque série porte sa cible et sa charge. Pas de champ d’incrément d’objectif ni de charge. Création : valeurs de S1 reprises initialement ; nouvelles séries ajoutées après coup à compléter selon les règles existantes ; réouverture sans réinitialisation. Pour chaque rang/fenêtre, travail connu en Durée incluant deux côtés et pause entre côtés applicable ; somme des membres dans un intervalle commun, intervalle local sinon. Atteinte ou dépassement de l’intervalle bloque la validation (message et cadres rouges), y compris après modification en Composition ; aucune durée inventée pour les membres en Répétitions.

<a id="fmt-21"></a>
#### RM-FMT-21

**FMT-21.** EMOM autonome : N×W ; À la suite avec E membres : E×N×W et récupérations configurées ; alterné standard : E×N×W ; dans chaque intervalle : Circuit groupé porteur, intervalle commun W et durée N×W. Aucune double multiplication.

<a id="fmt-22"></a>
#### RM-FMT-22

**FMT-22 — Composition.** Ajouter ou retirer un exercice conserve le nombre de tours et recalcule la durée. La durée n’entraîne aucun arrondi du nombre de tours ni dernier tour tronqué.

<a id="fmt-23"></a>
#### RM-FMT-23

**FMT-23 — Fenêtre.** Chaque fenêtre va jusqu’à son terme ; la suivante commence à l’échéance. Terminer l’objectif avant l’échéance ne raccourcit pas la fenêtre. Ne pas terminer l’objectif ne prolonge pas la fenêtre.

<a id="fmt-24"></a>
#### RM-FMT-24

**FMT-24 — Appui.** L’appui sur le cadran indique que le travail de la fenêtre est terminé et révèle le repos restant. Il ne passe pas à la fenêtre suivante.

<a id="fmt-25"></a>
#### RM-FMT-25

**FMT-25 — Repos.** Le repos de la fenêtre est le temps qui reste entre la fin effective du travail et son échéance. Il est variable, non réglable et inclus dans la fenêtre ; il ne s’ajoute pas une deuxième fois à la durée totale. Sans fin de travail signalée avant l’échéance, aucune durée de repos positive n’est inventée.

<a id="fmt-26"></a>
#### RM-FMT-26

**FMT-26.** AMRAP : blocs chronométrés indépendants et tours de boucle distincts ; départ et durée réinitialisés à chaque bloc. Plusieurs buy-in s’enchaînent une seule fois dans le premier bloc. Buy-in À l’échec admis, résultat saisi à la clôture du bloc sans retarder la boucle ; pas de buy-out AMRAP. Incrément par tour en Répétitions ou Durée, grisé pour Buy-in et À l’échec. Tours dessinés illustratifs. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.] [Remplacé le 30/11/2026 (D-619) : le buy-in placé dans l'AMRAP est refait à chaque passage ; un buy-in unique se pose comme exercice avant le circuit — référence Formats §0.]

<a id="fmt-27"></a>
#### RM-FMT-27

**FMT-27.** Le compte fini des préconfigurations standards et de l’EMOM est distinct des tours de boucle AMRAP et du régime ouvert Death by. Les comptes réalisés et objectifs calculés ne sont pas plafonnés par les bornes de saisie.

<a id="fmt-28"></a>
#### RM-FMT-28

**FMT-28.** Renforcement 3×15, Progression 10/12/14, À l’échec 3 séries, 30/30 : valeurs initiales propres conservées. Superset : deux mouvements choisis, Circuit standard alterné à trois tours par défaut, paramètres par tour et récupération du dernier membre ; réouverture conservant plus de deux membres. Exercice libre est une entrée de création, pas un nouveau modèle de Format.

<a id="fmt-29"></a>
#### RM-FMT-29

**FMT-29.** Progression : séries variables, 10/12/14 initialement ; tableau Unité et séries, charges facultatives via commandes locales lorsque Avec charge est activé au questionnaire. Clavier et Suivant : objectifs, puis charges, puis ligne suivante. Réouverture avec valeurs effectives, aucune uniformisation. **Charge des modèles — cible du 5 novembre.** Les dix questionnaires proposent Avec charge, Sans par défaut. L’activation globale rend les commandes locales disponibles sans charger tous les mouvements ; (+ kg)/(− kg) pilote chaque Exercice. Charges facultatives : Progression/For time/Superset/EMOM par série ou tour ; autres modèles fixes par mouvement. Affichage entre parenthèses et unité kg. Masquer puis réactiver retrouve états et valeurs dans le même brouillon avant sauvegarde ; vider efface réellement. Une réouverture lit l’état enregistré, sans nouvelle obligation de mémorisation de réponses historiques. Aucun incrément de charge EMOM ; seules les charges effectives par série font référence.

<a id="fmt-30"></a>
#### RM-FMT-30

**FMT-30.** For time autonome : séries identiques ou variables. Dans le Circuit porteur, série i au tour i [en alternance ; « À la suite » (14/11/2026) : séries 1 à N de chaque exercice à la suite, avant l'exercice suivant] ; Répétitions ou Durée admises avec au moins un Exercice de la boucle (Rôle Tour) en Répétitions, buy-in et buy-out exclus (Hermann, 16/11/2026, recette mp-duree-refusee) [remplacé le 16/11/2026 : « au moins un Exercice en Répétitions sur l’ensemble du Circuit, buy-in/out compris »]. En Circuit standard groupé, un For time autonome rejoue l’échelle entière à chaque passage.

<a id="fmt-31"></a>
#### RM-FMT-31

**FMT-31.** For time multi-mouvements ou buy-in/out : Circuit porteur, mode d’exécution « En alternance » (défaut, Circuit alterné : A, B, A, B…) ou « À la suite » (Circuit groupé : toutes les séries de A, puis toutes celles de B) ; le choix est proposé au récapitulatif dès deux Exercices de rôle Tour, la ligne est masquée sinon. En « À la suite », les libellés « Nombre de tours » et « Repos entre les tours » deviennent « Nombre de séries » et « Repos entre les séries » [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] ; le nombre de séries de chaque Exercice Tour reste égal à N dans les deux modes, et Buy-in/Buy-out restent exécutés une seule fois. Rôle explicite Buy-in/Tour/Buy-out, zones et duplications selon la référence Formats §3. Conserver un membre Tour ; au moins un membre en Répétitions dans l’ensemble du Circuit. Changer N conserve les séries existantes, ajoute des cases à compléter et retire le surplus sans conversion ni confirmation de perte.

<a id="fmt-32"></a>
#### RM-FMT-32

**FMT-32.** For time : travail fixé, temps mesuré ; borne temporelle optionnelle, Sans limite au questionnaire/récapitulatif, Aucune sur la durée maximum autonome. La borne héritée est rappelée grisée au membre. À l’atteinte, résultat incomplet sans fin forcée de toute la Séance. La phrase suit les valeurs effectives (3×21 ne devient pas 21-15-9). [15/11/2026 : For time sans questionnaire ; Sans limite au récapitulatif — registre ch07, « For time — tableau unique, sans questionnaire (15/11/2026) ».] [Complété le 13/11/2026 — décision de Hermann (PRE-11) : « Rôle « Tour » en For time : Aucun affichage de phase, aucun bip, aucune annonce vocale de phase ». Les membres de Rôle Tour d'un Circuit For time sont exécutés sans guidage des phases ; buy-in et buy-out gardent leur guidage.]

<a id="fmt-33"></a>
#### RM-FMT-33

**FMT-33.** Le rang de fenêtre est déduit de l’horloge, jamais déclaré à chaque passage. Le départ et l’incrément positifs calculent l’objectif dans son unité Répétitions ou Durée. **Death by — cible du 5 novembre.** Répétitions ou Durée, Objectif de départ et Incrément ≥ +1 dans l’unité. [Remplacé le 09/12/2026 (D-667) : Incrément signé (« ± » au clavier), jamais nul ; cible jamais sous 1 répétition ou 1 seconde, la séance continue jusqu’à l’échec.] Seul un premier rang dont le travail connu atteint ou dépasse l’intervalle déclenche un avertissement non bloquant ; sauvegarde autorisée si les autres champs sont valides. À l’exécution, ne pas lancer un rang dont ce travail atteint ou dépasse la fenêtre : arrêt après le précédent, résultat « limite de l’intervalle atteinte », aucun échec ni tentative fictifs. En Durée : deux côtés et pause applicable, somme des membres en fenêtre commune ou intervalle du membre en alternance. Rangs acquis et rang courant distincts ; durée partielle renseignée seulement pour une fenêtre réellement tentée et non tenue. Les autres règles de fin et d’achèvement Death by restent applicables ; aucune fenêtre prolongée. Exemple 10 s puis +10 s / 60 s : cinq rangs réussis, arrêt avant le rang 6. La progression future compatible au départ ne déclenche pas d’avertissement.

<a id="fmt-34"></a>
#### RM-FMT-34

**FMT-34.** Death by : échec de l’Exercice autonome termine cet élément seulement ; dans Circuit standard groupé, poursuite puis redémarrage au départ au passage suivant. Death by coordonné groupé ou alterné porte le Format au Circuit ; premier échec termine ce Circuit, puis la Séance poursuit. À la suite : Exercices indépendants et récupération configurée entre eux.

<a id="fmt-35"></a>
#### RM-FMT-35

**FMT-35.** Un tour est acquis lorsque l’objectif de sa fenêtre est accompli, signalé par l’appui sur le cadran. Cet appui révèle le repos restant ; il ne fait pas avancer la fenêtre et ne compte pas les mouvements individuellement.

<a id="fmt-36"></a>
#### RM-FMT-36

**FMT-36.** Une fenêtre entamée sans appui n’est pas un tour acquis. Son échéance ne vaut pas confirmation implicite. Le rang courant et le nombre de tours acquis sont deux données distinctes. Un appui répété dans la même fenêtre ne peut acquérir deux tours.

<a id="fmt-37"></a>
#### RM-FMT-37

**FMT-37.** Lorsqu’une dernière fenêtre est entamée sans être achevée, elle ne compte pas comme tour. La confirmation d’arrêt demande le nombre de répétitions réalisées dans cette fenêtre, prérempli à zéro. La validation confirme la valeur affichée. Avant validation, ce zéro est une valeur proposée dans le formulaire, pas une mesure constatée.

<a id="fmt-38"></a>
#### RM-FMT-38

**FMT-38.** Le résultat associe les tours acquis et les répétitions partielles, par exemple « 12 tours + 5 répétitions ». Le motif est « limite atteinte » ou « abandon ». Dans les deux cas, l’état d’achèvement reste **incomplet**, conformément à la décision du 14/10 à 17:13.

<a id="fmt-39"></a>
#### RM-FMT-39

**FMT-39.** Conserver les données effectives nécessaires à l’historique selon les règles générales existantes. Ne pas définir maintenant les critères de comparaison, classements ou rapports de suivi.

<a id="fmt-40"></a>
#### RM-FMT-40

**FMT-40.** Les séances existantes sans format conservent leur comportement libre. Ne pas leur attribuer un format d’après un titre « Tabata » ou une coïncidence numérique ; ne pas leur imposer de nouveaux verrouillages.

<a id="fmt-41"></a>
#### RM-FMT-41

**FMT-41.** Les phases Compte à rebours d’exercice et Fin d’exercice restent exclues des séances dans tous les cas. Les seules phases propres de séance s’exécutent selon les règles existantes ; aucun booléen d’activation n’est ajouté.

<a id="fmt-42"></a>
#### RM-FMT-42

**FMT-42.** Phrases générées depuis les paramètres effectifs, non persistées comme prescription. Guidage facultatif AMRAP/For time Sans par défaut : aucun effet sur durée, estimation, cible, progression, transitions ou comptage réel. Death by garde Cadence Sans.

<a id="formats-parcours-et-tableau-progression"></a>
### Formats — parcours et édition du tableau Progression

**D-499 — précision validée par Hermann le 06/11/2026 :** « Valider les paramètres » apparaît uniquement lorsqu’une seconde étape est nécessaire et ouvre le récapitulatif sans enregistrer dans la séance. Dans ce cas, la coche du questionnaire reste grise et inactive. Sans seconde étape, la coche enregistre dans la séance lorsque les données sont complètes et cohérentes. Dans le récapitulatif, elle devient bleue et active lorsque les données sont complètes et cohérentes, puis enregistre dans la séance. Death by à un mouvement : questionnaire → coche → Composition, sans récapitulatif ; à deux mouvements : questionnaire → « Valider les paramètres » → récapitulatif → coche → Composition. L’enregistrement reste un ajout au brouillon de Composition, sans sauvegarde définitive de la Séance. Cette précision supersède la suppression générale du bouton dans les questionnaires ; les autres validations par coche restent applicables.

Tous les récapitulatifs utilisent Retour vers le questionnaire du modèle, réponses conservées et titre inchangé ; tous les questionnaires gardent la croix vers Composition. Enregistrer dans la séance ajoute au brouillon ; la Composition sauvegarde définitivement. Fenêtre Formats : croix ou voile ferme la fenêtre. Écart cadre Déroulé → bouton d’action : 25 px sur la rangée Formats ; hauteur 874 px en référence. [06/11/2026 : enregistrement porté par la coche ; bouton « Valider les paramètres » conservé uniquement si une seconde étape est nécessaire, coche du questionnaire alors grise — D-499 précisée le 06/11/2026.]

Entrée dans Circuit porteur : paramètres compatibles repris, reste à compléter sans conversion arbitraire ni confirmation de perte. Sortie : Conserver le format / Adopter un format libre / Annuler ; buy-in/out sortent libres directement et sont duplicables dans leur propre zone, une seule exécution par copie. Boucle vide invalide. Pause ou Point d’arrêt suspend les horloges, reprise sans remise à zéro. [Précisé le 01/12/2026 (Hermann, D-622) : un Format est un conteneur (D-618) ; « Circuit porteur d'un Format » s'entend du conteneur de Format. Un exercice ajouté ou déplacé dans un format, libre ou venant d'un autre format, prend les paramètres d'exécution du format et reprend ses valeurs propres compatibles ; les valeurs incompatibles ou ambiguës sont à renseigner (champ rouge, trait horizontal) et l'exercice reste « Paramètres à compléter » tant qu'il en manque. Les valeurs reprises ne sont pas signalées (le principe actuel est conservé).] [Remplacé le 01/12/2026 (Hermann, D-622) : plus de choix de sortie ni de confirmation. Un exercice sorti d'un format devient un exercice libre, avec tous ses paramètres : paramètres compatibles repris, autres à compléter (« Paramètres à compléter », rouge, si une valeur manque). Il n'existe plus d'exercice autonome portant un format (D-618). Le dernier exercice sorti supprime le format vide, comme pour un circuit (§6.7). Un buy-in ou buy-out sorti devient libre, inchangé. Les circuits d'exercices EMOM « À la suite » / « En alternance » restent régis par §0.4 (validation en attente).]

Progression : même collection de séries variables que l’Exercice ; saisie des objectifs S1→Sn, puis charges S1→Sn, puis mouvement suivant ; numérique ou décimal (D-405), clavier laissant la case visible, Charge Avec/Sans local via la modale ; interrupteur Avec charge au questionnaire, Sans par défaut. Le tableau blanc arrondi de rayon 8 est inséré dans le bloc gris sous Nombre de séries, avant Pause/Durée totale/Exécution ; trait séparateur sous Nombre de séries, en-tête 28 px et ligne avec charge 44 px dans l’exemple, 12 px avant Déroulé. Les chiffres de charge du Figma sont des exemples, pas des défauts universels.

<a id="recette-formats"></a>

<a id="formats-reedition-roles-charges"></a>
### Formats — Rôles, charges et réédition depuis la Composition

**Création et Formats — décisions du 5 novembre 2026.** Modale de création commune au Catalogue et à la Composition, nouveau brouillon prérempli à l’arrivée, sauvegarde uniquement dans la Composition ; fermeture vers le point de départ sans mutation. Menu à trois options, œil et CE-CIR-03 retirés ; photo de l’Exercice ouvrant une fiche en lecture seule avec « Dans cette séance ». Superset alterné trois tours ; EMOM prescrit par série ; Death by en Durée avec avertissement au seul premier rang impossible et arrêt avant un rang incompatible. Règles complètes dans la référence Formats actualisée, §§7/7.6/7.7/9.4/10/12.

**Contrôle EMOM des durées — seuil inclusif :** le travail prévu d’un Exercice en Durée est sa cible, multipliée par deux s’il est fait de chaque côté, plus la pause entre les côtés applicable. En simple, alternance et À la suite, travail prévu ≥ intervalle propre bloque la validation ; Dans chaque intervalle, somme du travail prévu des membres ≥ intervalle commun bloque la validation. Les membres en Répétitions contribuent pour 0 à ce contrôle de durée connue, sans garantie que le travail total tiendra dans la fenêtre. Message sous le tableau, cadres des valeurs concernées et de l’intervalle rouges ; validation bloquée dans le récapitulatif, la modale et lors de l’édition de l’intervalle du Circuit. À 60 s : 40 s d’un seul côté admis, 40 s de chaque côté refusés ; 30 s + 30 s refusés ; 10 répétitions + 30 s ne déclenche pas ce seul contrôle.

**Rôles et garde-fous.** Le Rôle explicite fixe la zone : Buy-in puis Tour puis Buy-out (For time). Changer en Buy-in/out place en fin de zone ; revenir Tour place en tête de boucle. Glisser réordonne dans la zone. Plusieurs buy-in/out autorisés ; copie après l’original dans sa zone, une exécution. Au moins un Tour ; dernier Tour ni supprimable, ni sortant, ni convertible en buy-in/out si un prélude/postlude subsiste. For time : au moins un membre en Répétitions dans tout le Circuit, contrôle aussi lors de suppression/sortie/changement de mode. Récupération buy-in/out à 0 verrouillée, incrément inactif ; valeurs conservées et rétablies au retour Tour. For time buy-in/out : À l’objectif ; passage depuis À l’échec laisse la cible à renseigner. AMRAP buy-in À l’échec : Terminé poursuit immédiatement, résultat saisi à la clôture du premier bloc.

**Charges.** Progression, For time, Superset et EMOM : valeurs effectives par série/tour, sans formule d’incrément EMOM. Autres modèles : charge commune par mouvement. Avec charge rend disponibles les commandes locales, sans imposer une charge à tous les mouvements. Charge vide facultative, aucune valeur zéro créée. Masquer puis réactiver restaure les valeurs dans le même brouillon non sauvegardé ; vider les efface réellement. À la réédition, reprendre l’état effectif enregistré, Avec charge actif si au moins un membre est effectivement Avec ; aucune mémorisation concurrente du questionnaire. Les charges inactives déjà persistées par les paramètres standards conservent leur contrat existant, sans créer un nouvel historique de réponses.

**Réédition.** Modèle d’origine non modifiable renseigné sur les Circuits issus d’un modèle, y compris standards ; distinct de Format d’origine, vide sur un Circuit standard. Aucun modèle déduit d’un nom ou de valeurs. Sans cette provenance, pas d’action Modifier le format. Réouvrir le récapitulatif à partir de l’état actuel ; Retour vers questionnaire ; Enregistrer les modifications met à jour en place les seuls champs modifiés, conserve nom/position/identifiants des membres conservés et autres réglages. Hétérogénéité : « variable », pas une valeur manquante ; remplacement sur modification explicite du champ commun avec confirmation d’écrasement. Changement de structure : compatibilité appliquée, reste à renseigner, validation bloquée si incomplet ; pas de confirmation supplémentaire de perte. Fermeture sans enregistrement : aucun effet. Instantanés déjà figés et résultats passés inchangés. [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]

**Recettes prescrites, non exécutées sur application.** Vérifier charge Sans avec valeurs mémorisées ; suite EMOM personnalisée puis réouverture ; champ commun variable puis modification explicite ; changement d’organisation EMOM commun → À la suite ; conservation du nom et des identifiants ; fermer sans enregistrer ; For time boucle en Durée avec buy-in en Répétitions ; suppression/changement du dernier membre en Répétitions ; copie d’un buy-in/out ; plusieurs buy-in AMRAP et résultat différé au premier bloc.

### Cas de recette des formats

#### Recettes fonctionnelles et preuves attendues

Ces recettes sont prescrites, **non exécutées sur l’application**. Elles constituent des unités de recette à rattacher aux exigences dans le futur dossier VNext.

| Repère | Situation | Attendu | Exigences |
|---|---|---|---|
| REC-01 | Créer une séance via Renforcement puis modifier ses valeurs | Origine conservée, aucun format contraignant ni verrouillage ajouté | 01–03, 28 |
| REC-02 | Modifier un réglage autorisé après composition | Même séance, synthèse et calculs actualisés ; format conservé | 03–07 |
| REC-03 | Reconsulter une exécution antérieure après cette modification | Paramètres et résultats passés inchangés | 06, 39 |
| REC-04 | Tabata A/B, par exercice, un tour | A1…A8 puis B1…B8 ; 16 efforts | 10–12 |
| REC-05 | Même Tabata en alternance | A1 B1…A8 B8 ; même volume | 10–11, 13 |
| REC-06 | Tabata unilatéral sans autres phases | 480 s pour A/B avec toutes les pauses ; aucune récupération ajoutée | 10, 18 |
| REC-07 | Ouvrir la composition par exercice | Cartes 8 × 20 s ; aucune pause incorporée au libellé de volume | 16 |
| REC-08 | Ouvrir la modale Tabata | Valeurs standards modifiables ; aucun verrouillage dû au Tabata | 17 |
| REC-09 | Tabata avec un exercice | Pas de question d’organisation inutile | 11 |
| REC-10 | EMOM 2 exercices, 6 tours, fenêtre 60 s | 12 min calculées, aucune saisie de durée totale | 20–21 |
| REC-11 | Ajouter un troisième exercice | 6 tours conservés ; 18 min | 22 |
| REC-12 | Fin de travail à 35 s d’une fenêtre de 60 s | 25 s de repos ; pas de transition avant 60 s | 23–25 |
| REC-13 | Échéance EMOM sans signal de fin du travail | Fenêtre suivante ; pas d’allongement ni de repos positif inventé | 23, 25 |
| REC-14 | Intervalles : modifier le compte | Durée recalculée ; aucune durée globale saisie | 19, 27 |
| REC-15 | AMRAP atteint sa durée | Arrêt selon borne temporelle, non selon nombre prédéfini de tours | 26 |
| REC-16 | Progression A/B 10 · 12 · 14, changer organisation | Ordre modifié, valeurs toujours indexées par série | 08–09, 29 |
| REC-17 | For time A/B 21 · 15 · 9 | A21 B21 A15 B15 A9 B9 ; aucun sélecteur d’organisation | 30–31 |
| REC-18 | Phrase For time | Texte exact validé ; segments/gras conformes au générateur existant | 32, 42 |
| REC-19 | Death by, fenêtre 13, départ 1/incrément 1 | Objectif 13 calculé ; aucune saisie du rang | 33 |
| REC-20 | Death by : appui puis second appui dans la même fenêtre | Un seul tour acquis ; repos révélé ; échéance inchangée | 35–36 |
| REC-21 | Fenêtre Death by sans appui | Pas de tour acquis, même si l’échéance passe | 36 |
| REC-22 | 12 tours acquis puis arrêt après 5 répétitions dans la fenêtre 13 | Formulaire initial à 0, saisie 5 ; résultat 12 tours + 5 répétitions | 37–38 |
| REC-23 | Clôture Death by par limite puis cas séparé par abandon | Motifs différents ; état incomplet dans les deux cas | 34, 38 |
| REC-24 | Valider 0 répétition partielle | Zéro déclaré ; aucun objectif automatiquement substitué | 37 |
| REC-25 | Charger une ancienne séance sans format | Comportement libre inchangé ; aucun classement inféré depuis le nom | 40 |
| REC-26 | Exercice doté de compte à rebours/fin, utilisé en séance | Phases propres non exécutées ; seules phases de séance applicables | 41 |
| REC-27 | Reprise, événement d’échéance répété, son désactivé | Pas de double acquisition ; fenêtre déterminée temporellement, pas par audio | 23, 33, 36 |
| REC-28 | Contrôle visuel du récapitulatif | Alignement, séparateurs, proportions et couleurs conformes aux sources DSF/Figma retenues | 14–15 |

Preuves : tests fonctionnels pour calculs et transitions ; analyse statique pour types, compatibilité et propagation ; comparaison visuelle et contrôle d’accessibilité pour les contrats UI ; contrôle sur appareil pour horloge, reprise et interactions. Un test de calcul ne prouve pas le layout. Aucun résultat de ces preuves n’est déclaré obtenu par ce document.

<a id="formats-raccordement"></a>
### Phrase de synthèse des paramètres — Raccordement aux formats de séance

Le générateur reste une fonction des paramètres produisant des segments {texte, gras} ; aucune phrase persistée. For time : « 21 répétitions au premier tour, 15 au deuxième, 9 au troisième. Le plus vite possible. » L’échelle est indexée par tour ; Progression conserve les répétitions par série. Tabata : pause après chaque série, jamais récupération substituée comme simple artifice de présentation. EMOM : fenêtre et objectif distincts, repos résiduel. Le corpus historique v15 reste conservé ; les nouvelles phrases ne permettent pas de recalculer une durée ni de requalifier ses 276 cas comme un modèle de formats.

### Formats de séances — comportements consolidés — Concepts et invariants

#### 3.1 Format, origine et paramètres

- **FMT-01.** Quatre Formats spécialisés : AMRAP, EMOM, For time et Death by. Exercice autonome porteur ou Circuit porteur selon le partage temporel et la fin coordonnée ; Format d’origine du Circuit hérité et non modifiable, nature fixée. Tabata et 30/30 sont des préconfigurations standards.
- **FMT-02.** Origine de création de la Séance distincte du Format. Tabata et cinq départs rapides (30/30, Renforcement, Superset, Progression, À l’échec) restent librement modifiables ; aucune entrée Libre ni Gainage · Mobilité dans la grille active.
- **FMT-03 — Identité du format.** Le format est fixé à la création et ne devient pas un autre format par édition ordinaire. Les constantes restent imposées.
- **FMT-04.** Les réglages effectivement portés par l’Exercice ou le Circuit restent modifiables selon le Format, identité conservée. En Death by alterné, intervalle local au membre et aucune durée d’en-tête ; groupé coordonné, intervalle commun du Circuit.
- **FMT-05 — Valeurs dérivées.** Toute modification d’un réglage ou de la composition met à jour les valeurs calculées et la synthèse courante. Une valeur calculée n’est pas un second réglage concurrent.
- **FMT-06 — Historique.** Modifier la séance ne modifie pas rétroactivement les paramètres ni les résultats de ses exécutions passées. Cette préservation réutilise l’exigence générale d’instantané ; elle n’invente pas un nouvel historique parallèle.
- **FMT-07 — Présentation et synthèse.** Le texte descriptif du modèle peut rester fixe ; la synthèse de la séance décrit ses paramètres effectifs. Une synthèse ne disparaît pas au seul motif que la séance a été composée ou modifiée.

#### 3.2 Trois dimensions à distinguer

| Dimension | Question traitée | Exemples |
|---|---|---|
| Organisation / parcours | Dans quel ordre les efforts sont-ils exécutés ? | Par exercice ; en alternance ; circuit à séries groupées ou de séries selon les règles du format |
| Indexation des objectifs | À quelle unité chaque valeur se rapporte-t-elle ? | Répétitions par série ; volume par tour |
| Borne | Qu’est-ce qui termine l’exécution prévue ? | Compte atteint ; durée écoulée ; travail accompli ; arrêt déclaré |

- **FMT-08 — Indexation explicite.** Une échelle de valeurs est indexée sur l’unité nommée par le paramètre. Une liste numérique ne change pas d’unité par simple changement de libellé ou réinterprétation technique.
- **FMT-09.** Circuit standard et Circuit porteur utilisent les conteneurs existants. Compatibilité standard : AMRAP/For time groupés admis et alternés refusés ; EMOM groupé/alterné admis ; Death by autonome groupé admis avec fin locale et redémarrage, standard alterné refusé. Tabata/30/30 suivent les règles standards sans restriction N=8.

« Exécution » sur un contrôle d’organisation ne remplace pas le mode Durée/Répétitions de l’exercice. À l’échec reste une cible par série, pas un troisième mode ni un format supplémentaire.

### Formats de séances — comportements consolidés — Tabata et Intervalles

#### 4.1 Tabata

- **FMT-10.** Tabata préconfigure 8 séries de 20 s et Pause 10 s par Exercice ; ce sont des valeurs modifiables, pas des constantes imposées.
- **FMT-11.** Tabata avec plusieurs mouvements : À la suite ou En alternance. Le Nombre de séries désigne les séries de chaque mouvement, pas un total réparti entre eux.
- **FMT-12.** Tabata À la suite : Circuit standard groupé à un tour dès deux Exercices ; A1…A8 puis B1…B8. La récupération remplace la Pause terminale : avec 60 s entre mouvements, 530 s = 8 min 50 s.
- **FMT-13.** Tabata en alternance : Circuit standard à N tours ; une série de chaque membre par tour, chaque mouvement gardant ses N séries. À 8 séries de 20/10 pour A et B, 8 min sans autres phases ; aucun verrouillage métier N=8.
- **FMT-14.** Questionnaire et récapitulatif Tabata : Nombre de séries, compte de chaque mouvement ; synthèse et déroulé actualisés selon les réglages courants.
- **FMT-15.** Le contrôle « Exécution » est en dernière ligne du bloc Paramètres, après Durée totale, avec séparateur. Son libellé et les options sont alignés sur la même ligne ; la taille de texte est celle des paramètres voisins. Le layout précis relève du DSF et du Figma courant.
- **FMT-16.** Dans la composition par exercice, la carte affiche le volume `8 × 20 s`, sans afficher la pause dans cette expression.
- **FMT-17.** Modale Tabata standard : Mode, Condition d’arrêt, Séries, Objectif de durée et Pause sont modifiables. Répétitions, À l’échec et Variables ne sont pas verrouillés à cause de l’origine Tabata.
- **FMT-18.** Les 10 secondes constituent la pause après chaque série. Une récupération de séance n’est pas créée pour rendre cette pause visible. Aucune récupération supplémentaire n’est ajoutée par défaut. Si une récupération positive est explicitement ajoutée là où le modèle l’autorise, sa substitution à la dernière pause suit SRC-04/05, sans double comptage.

Exemple normatif unilatéral, sans récupération ni autre phase : deux exercices × huit séries × (20 + 10) secondes = **480 secondes, soit 8 minutes** dans les deux organisations. Il s’agit du total de ces efforts et pauses, pas du total incluant le compte à rebours et la fin de séance.

À la suite crée des Exercices dans un Circuit standard groupé à un tour ; En alternance un Circuit standard. Les noms de frames ne créent aucune propriété métier.

#### 4.2 Intervalles 30/30

- **FMT-19.** 30/30 est un départ standard modifiable : 6 séries identiques, effort 30 s, Pause 30 s, durée 6 min, récupération 0 s initialement. Pause de série et récupération de l’Exercice sont distinctes ; aucune constante propre 30/30.

La généralisation aux formats cadencés porte sur la borne par compte. Elle ne suffit pas à créer, à elle seule, un sélecteur d’organisation pour tous les formats : ce sélecteur est explicitement décidé pour Tabata, EMOM et Progression, et explicitement exclu pour For time.

### Formats de séances — comportements consolidés — EMOM : fenêtres et borne

- **FMT-20.** **EMOM — tableau et validation du 5 novembre.** Tableau Unité | S1…Sn, quatre colonnes visibles au plus, nom et unité fixes ; chaque série porte sa cible et sa charge. Pas de champ d’incrément d’objectif ni de charge. Création : valeurs de S1 reprises initialement ; nouvelles séries ajoutées après coup à compléter selon les règles existantes ; réouverture sans réinitialisation. Pour chaque rang/fenêtre, travail connu en Durée incluant deux côtés et pause entre côtés applicable ; somme des membres dans un intervalle commun, intervalle local sinon. Atteinte ou dépassement de l’intervalle bloque la validation (message et cadres rouges), y compris après modification en Composition ; aucune durée inventée pour les membres en Répétitions.
- **FMT-21.** EMOM autonome : N×W ; À la suite avec E membres : E×N×W et récupérations configurées ; alterné standard : E×N×W ; dans chaque intervalle : Circuit groupé porteur, intervalle commun W et durée N×W. Aucune double multiplication.
- **FMT-22 — Composition.** Ajouter ou retirer un exercice conserve le nombre de tours et recalcule la durée. La durée n’entraîne aucun arrondi du nombre de tours ni dernier tour tronqué.
- **FMT-23 — Fenêtre.** Chaque fenêtre va jusqu’à son terme ; la suivante commence à l’échéance. Terminer l’objectif avant l’échéance ne raccourcit pas la fenêtre. Ne pas terminer l’objectif ne prolonge pas la fenêtre.
- **FMT-24 — Appui.** L’appui sur le cadran indique que le travail de la fenêtre est terminé et révèle le repos restant. Il ne passe pas à la fenêtre suivante.
- **FMT-25 — Repos.** Le repos de la fenêtre est le temps qui reste entre la fin effective du travail et son échéance. Il est variable, non réglable et inclus dans la fenêtre ; il ne s’ajoute pas une deuxième fois à la durée totale. Sans fin de travail signalée avant l’échéance, aucune durée de repos positive n’est inventée.

Avec deux membres : EMOM À la suite ou alterné = 12 min pour N6/W60 ; dans chaque intervalle = 6 min, selon FMT-21.

Exemple : 6 tours × 2 exercices × 60 s = **12 min**. Ajouter C donne **18 min**, toujours avec 6 tours. Fin du travail à 35 s dans une fenêtre de 60 s : **25 s de repos**. La durée de la fenêtre n’est pas le paramètre « Bip de cadence » de l’exercice ; ce sont deux informations distinctes.

### Formats de séances — comportements consolidés — AMRAP, For time et départs rapides

#### 6.1 AMRAP

- **FMT-26.** AMRAP : blocs chronométrés indépendants et tours de boucle distincts ; départ et durée réinitialisés à chaque bloc. Plusieurs buy-in s’enchaînent une seule fois dans le premier bloc. Buy-in À l’échec admis, résultat saisi à la clôture du bloc sans retarder la boucle ; pas de buy-out AMRAP. Incrément par tour en Répétitions ou Durée, grisé pour Buy-in et À l’échec. Tours dessinés illustratifs. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.] [Remplacé le 30/11/2026 (D-619) : le buy-in placé dans l'AMRAP est refait à chaque passage ; un buy-in unique se pose comme exercice avant le circuit — référence Formats §0.]
- **FMT-27.** Le compte fini des préconfigurations standards et de l’EMOM est distinct des tours de boucle AMRAP et du régime ouvert Death by. Les comptes réalisés et objectifs calculés ne sont pas plafonnés par les bornes de saisie.

SRC-01 ([Formats de séance — analyse d’impacts V2](../sources/formats-2026-10-14/concept-V2.md)) exclut pour l’AMRAP le circuit à séries alternées et les séries variables : ne pas lui appliquer le sélecteur de Progression par généralisation. Les objectifs par exercice restent les valeurs prescrites du format.

#### 6.2 Départs rapides et Progression

- **FMT-28.** Renforcement 3×15, Progression 10/12/14, À l’échec 3 séries, 30/30 : valeurs initiales propres conservées. Superset : deux mouvements choisis, Circuit standard alterné à trois tours par défaut, paramètres par tour et récupération du dernier membre ; réouverture conservant plus de deux membres. Exercice libre est une entrée de création, pas un nouveau modèle de Format.
- **FMT-29.** Progression : séries variables, 10/12/14 initialement ; tableau Unité et séries, charges facultatives via commandes locales lorsque Avec charge est activé au questionnaire. Clavier et Suivant : objectifs, puis charges, puis ligne suivante. Réouverture avec valeurs effectives, aucune uniformisation. **Charge des modèles — cible du 5 novembre.** Les dix questionnaires proposent Avec charge, Sans par défaut. L’activation globale rend les commandes locales disponibles sans charger tous les mouvements ; (+ kg)/(− kg) pilote chaque Exercice. Charges facultatives : Progression/For time/Superset/EMOM par série ou tour ; autres modèles fixes par mouvement. Affichage entre parenthèses et unité kg. Masquer puis réactiver retrouve états et valeurs dans le même brouillon avant sauvegarde ; vider efface réellement. Une réouverture lit l’état enregistré, sans nouvelle obligation de mémorisation de réponses historiques. Aucun incrément de charge EMOM ; seules les charges effectives par série font référence.

Les exemples 3 × 15, postures, deux exercices enchaînés, 10 · 12 · 14 et trois séries à l’échec sont des préremplissages de leurs modèles respectifs, pas des constantes du moteur. La charge par série est admise dans la Progression ; une entrée Pyramide distincte reste hors périmètre.

#### 6.3 For time

- **FMT-30.** For time autonome : séries identiques ou variables. Dans le Circuit porteur, série i au tour i ; Répétitions ou Durée admises avec au moins un Exercice de la boucle (Rôle Tour) en Répétitions, buy-in et buy-out exclus (Hermann, 16/11/2026, recette mp-duree-refusee) [remplacé le 16/11/2026 : « au moins un Exercice en Répétitions sur l’ensemble du Circuit, buy-in/out compris »]. En Circuit standard groupé, un For time autonome rejoue l’échelle entière à chaque passage.
- **FMT-31.** For time multi-mouvements ou buy-in/out : Circuit porteur, mode d’exécution « En alternance » (défaut, Circuit alterné : A, B, A, B…) ou « À la suite » (Circuit groupé : toutes les séries de A, puis toutes celles de B) ; le choix est proposé au récapitulatif dès deux Exercices de rôle Tour, la ligne est masquée sinon. En « À la suite », les libellés « Nombre de tours » et « Repos entre les tours » deviennent « Nombre de séries » et « Repos entre les séries » [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] ; le nombre de séries de chaque Exercice Tour reste égal à N dans les deux modes, et Buy-in/Buy-out restent exécutés une seule fois. Rôle explicite Buy-in/Tour/Buy-out, zones et duplications selon la référence Formats §3. Conserver un membre Tour ; au moins un membre en Répétitions dans l’ensemble du Circuit. Changer N conserve les séries existantes, ajoute des cases à compléter et retire le surplus sans conversion ni confirmation de perte.
- **FMT-32.** For time : travail fixé, temps mesuré ; borne temporelle optionnelle, Sans limite au questionnaire/récapitulatif, Aucune sur la durée maximum autonome. La borne héritée est rappelée grisée au membre. À l’atteinte, résultat incomplet sans fin forcée de toute la Séance. La phrase suit les valeurs effectives (3×21 ne devient pas 21-15-9). [15/11/2026 : For time sans questionnaire ; Sans limite au récapitulatif — registre ch07, « For time — tableau unique, sans questionnaire (15/11/2026) ».] [15/11/2026 : For time sans questionnaire ; Sans limite au récapitulatif — registre ch07, « For time — tableau unique, sans questionnaire (15/11/2026) ».]

Avec A et B : A21, B21, A15, B15, A9, B9. Les trois valeurs décrivent trois tours. Le modèle doit garantir la cohérence entre nombre de tours et valeurs applicables, sans inventer un objectif pour une entrée manquante. La mécanique exacte de l’éditeur d’échelle sera raccordée au contrat d’écran courant, sans recopier automatiquement la règle des séries variables si elle change l’unité.

« Le plus vite possible » exprime l’objectif du format, pas l’interdiction de faire une pause ni une détection automatique des mouvements. Les commandes générales non remplacées restent applicables.

**D-19 — Acquisition de tour AMRAP et For time (29/10/2026).** Dans chacun de ces deux Formats, l'appui « Tour terminé » acquiert au plus un tour complet ; un appui répété ne peut en acquérir plusieurs et un tour inachevé n'est pas compté comme tour complet. Pour l'AMRAP, les répétitions du tour partiel à l'échéance suivent RM-PRE5-02 (D-20). Ces commandes et résultats sont à raccorder en exécution PRE-10/11 et ne bloquent pas la configuration PRE-9.

### Formats de séances — comportements consolidés — Death by

#### 7.1 Fenêtres, objectif et acquisition

- **FMT-33.** Le rang de fenêtre est déduit de l’horloge, jamais déclaré à chaque passage. Le départ et l’incrément positifs calculent l’objectif dans son unité Répétitions ou Durée. **Death by — cible du 5 novembre.** Répétitions ou Durée, Objectif de départ et Incrément ≥ +1 dans l’unité. [Remplacé le 09/12/2026 (D-667) : Incrément signé (« ± » au clavier), jamais nul ; cible jamais sous 1 répétition ou 1 seconde, la séance continue jusqu’à l’échec.] Seul un premier rang dont le travail connu atteint ou dépasse l’intervalle déclenche un avertissement non bloquant ; sauvegarde autorisée si les autres champs sont valides. À l’exécution, ne pas lancer un rang dont ce travail atteint ou dépasse la fenêtre : arrêt après le précédent, résultat « limite de l’intervalle atteinte », aucun échec ni tentative fictifs. En Durée : deux côtés et pause applicable, somme des membres en fenêtre commune ou intervalle du membre en alternance. Rangs acquis et rang courant distincts ; durée partielle renseignée seulement pour une fenêtre réellement tentée et non tenue. Les autres règles de fin et d’achèvement Death by restent applicables ; aucune fenêtre prolongée. Exemple 10 s puis +10 s / 60 s : cinq rangs réussis, arrêt avant le rang 6. La progression future compatible au départ ne déclenche pas d’avertissement.
- **FMT-34.** Death by : échec de l’Exercice autonome termine cet élément seulement ; dans Circuit standard groupé, poursuite puis redémarrage au départ au passage suivant. Death by coordonné groupé ou alterné porte le Format au Circuit ; premier échec termine ce Circuit, puis la Séance poursuit. À la suite : Exercices indépendants et récupération configurée entre eux.
- **FMT-35.** Un tour est acquis lorsque l’objectif de sa fenêtre est accompli, signalé par l’appui sur le cadran. Cet appui révèle le repos restant ; il ne fait pas avancer la fenêtre et ne compte pas les mouvements individuellement.
- **FMT-36.** Une fenêtre entamée sans appui n’est pas un tour acquis. Son échéance ne vaut pas confirmation implicite. Le rang courant et le nombre de tours acquis sont deux données distinctes. Un appui répété dans la même fenêtre ne peut acquérir deux tours.

Pour une fenêtre de durée W et un temps actif t depuis le départ du bloc, hors traitement exact de la frontière d’échéance : `rang = floor(t / W) + 1`. Pour un départ q0 et un incrément d : `objectif(rang) = q0 + (rang − 1) × d`. Ces expressions décrivent la logique temporelle ; les événements de frontière doivent être traités une seule fois par le moteur.

La fenêtre n’attend pas une déclaration de rang pour démarrer. La progression temporelle et la confirmation du travail sont séparées. La confirmation du travail est déclarative, pas une mesure de répétitions par capteur.

#### 7.2 Dernière fenêtre et résultat

- **FMT-37.** Lorsqu’une dernière fenêtre est entamée sans être achevée, elle ne compte pas comme tour. La confirmation d’arrêt demande le nombre de répétitions réalisées dans cette fenêtre, prérempli à zéro. La validation confirme la valeur affichée. Avant validation, ce zéro est une valeur proposée dans le formulaire, pas une mesure constatée.
- **FMT-38.** Le résultat associe les tours acquis et les répétitions partielles, par exemple « 12 tours + 5 répétitions ». Le motif est « limite atteinte » ou « abandon ». Dans les deux cas, l’état d’achèvement reste **incomplet**, conformément à la décision du 14/10 à 17:13.

Cette règle remplace explicitement la V2 et l’interprétation antérieure selon lesquelles une limite atteinte produisait l’état « terminée ». Un arrêt après acquisition d’une fenêtre ne doit pas compter une seconde fois cette même fenêtre comme répétitions partielles.

Le formulaire de répétitions partielles est propre à cette clôture Death by. Il ne généralise pas une saisie obligatoire à toutes les cibles À l’échec des exercices. L’absence d’appui ne doit pas être transformée rétrospectivement en objectif accompli.

## Bilatéralité

### Catalogue des Exercices — cycle de vie d’un Exercice persistant — MVP T03 — Bilatéralité

`sideMode` (changement de côté Avec / Sans ; valeurs historiques : RM-244) est indépendant du mode Durée ou Répétitions, avec cible chiffrée ou À l’échec par série. Un Exercice de référence et sa copie portent chacune leur valeur. L’insertion et la duplication copient cette valeur, puis les objets évoluent indépendamment. La charge et son activation suivent le même mécanisme de copie (RM-236).

Un Exercice bilatéral exécute ses Séries selon son Ordre des côtés : avec `Un côté après l’autre` (défaut), toutes les Séries du premier côté puis toutes celles du second ; avec `Les deux côtés à chaque série`, les deux côtés à chaque Série (D-247). Aucun changement de côté n’est exposé au niveau du Circuit dans la version actuelle. Les résultats restent séparés par côté.

### RM-PRE5-01 — Parcours d'évaluation (D-427)
Par défaut, aucune évaluation avant exécution ; après, Ressenti obligatoire à cinq niveaux [27/11/2026, D-614 : remplace « trois choix »]. Parcours enrichi uniquement lorsque le lancement intervient dans le contexte d'un Programme dont l'option est active ; un lancement indépendant reste standard, même pour un contenu appartenant au Programme. Enrichi avant : douleur 0–10 obligatoire, choix explicite, aucune localisation, Commencer bloqué sans réponse. Enrichi après : douleur 0–10 obligatoire et sans présélection (indépendante de la valeur avant) et effort perçu 1–10 obligatoire, en remplacement du Ressenti ; Enregistrer bloqué tant que les valeurs requises manquent. Si douleur finale supérieure à zéro : au moins une localisation choisie parmi les zones corporelles KODJO avec latéralité si pertinente, sélection multiple admise ; aucune localisation imposée à zéro. Zéro n'est jamais déduit d'une absence de réponse. Configuration précise de l'option Programme : À CLARIFIER.

### RM-PRE5-02 — Répétitions partielles (D-428)
Modale « P-Modale — Répétitions partielles » (Figma 8928:15098). Formats imposés : interruption ou série achevée sous la cible. **AMRAP (D-20, 29/10/2026) :** à l'échéance du bloc, les répétitions réalisées dans le tour inachevé sont saisies dans cette modale ; ce tour n'est pas acquis comme complet. Ce déclencheur est distinct de la fenêtre partielle du Death by (FMT-37/38). Valeur initiale proposée 0, minimum 0, dépassement de la cible autorisé. Zéro proposé n'est pas une mesure avant validation. Valider enregistre le résultat réel et poursuit automatiquement le plan (récupération, série suivante ou fin) ; fermer sans valider n'enregistre aucun résultat et revient à l'étape courante sans progression. L'exécution spécialisée reste à qualifier en PRE-10/11.

### RM-PRE5-03 — Résultat de série (D-429)
Modale « P-Modale — Résultat de série » (Figma 8937:35362). Valeur initiale proposée 0, minimum 0, dépassement de cible autorisé. Valider enregistre le résultat réel indépendamment de la cible et poursuit automatiquement le plan ; fermer sans validation n'enregistre rien, conserve l'état et revient à l'étape courante sans progression. Le déclencheur exact non encore arbitré reste À CLARIFIER.

## Exécution

### Exécution d’une Séance

| ID | Règle |
| --- | --- |
| RM-055 | Chaque démarrage crée une Exécution distincte fondée sur un Instantané immuable de la Séance. |
| RM-056 | L’entrée dans l’Exécution ne démarre pas immédiatement le décompte. L’utilisateur déclenche explicitement le démarrage. |
| RM-057 | Une Exécution peut être `En cours`, `Suspendue`, `Terminée`, `Partielle` ou `Interrompue`. Le statut `Partielle` d’une Séance close découle d’au moins un Résultat d’Exercice `Partielle` ; une récupération écourtée ne suffit pas (D-379). |
| RM-058 | Bip commun entier 0..10 dans les deux modes, 0 = Sans (RM-245). Périodique pendant Série ; ne termine aucune Série. Durée chiffrée : minuteur ; Répétitions et toute cible À l’échec : Suivant. Aucun nominal pour une cible À l’échec. En Répétitions à l’échec, nombre de bips logiques proposé comme relevé estimé, confirmé/corrigé explicitement pour devenir déclaré. |
| RM-059 | Suivant termine normalement toute Série en Répétitions et toute Série à cible À l’échec, y compris en Durée, sans confirmation de fin. Il ne confirme pas implicitement un relevé estimé. |
| RM-060 | Pour un Exercice chronométré non arrivée à zéro, `Exercice suivant` demande confirmation. Si elle est confirmée, le Résultat d’Exercice est `Partielle` et l’Exécution continue. [Remplacé le 14/11/2026 — classe B, recette iPhone PRE-11, Hermann : « exercice en durée : appuyer sur suivant doit mener directement l'exercice suivant, sans message intermédiaire de confirmation » : `Exercice suivant` passe directement à l’étape suivante, sans confirmation ; l’Exercice quitté avant son terme reste `Partielle`.] |
| RM-061 | Un Exercice chronométré arrivée à zéro se termine automatiquement. |
| RM-062 | `Réinitialiser l’exercice` recommence la Série courante en unilatéral ou le bloc du côté courant en bilatéral, dans les deux ordres (D-029/D-150, chapitre 08, paramètres d’exercice). L’autre côté et le temps actif réel cumulé sont conservés ; seule la progression du périmètre est remise à zéro. Pendant `SIDE_RECOVERY` ou `POST_ACTIVITY_RECOVERY`, l’action devient `Réinitialiser la récupération` et recommence uniquement la phase courante ; les Séries déjà acquises et les Résultats antérieurs restent inchangés. |
| RM-063 | Aucun retour à un Exercice précédent et aucune sélection libre d’un autre Exercice ne font partie du MVP. |
| RM-064 | Après une interruption technique d’une Exécution en cours, l’utilisateur doit choisir `Reprendre la séance` ou `Arrêter la séance` avant d’en démarrer une nouvelle. |
| RM-065 | Le bouton Retour de l’Exécution revient au contexte réel de lancement. Dans le prototype de démonstration, il revient au Catalogue des séances non vide. |
| RM-065a | Pendant `SIDE_RECOVERY` ou `POST_ACTIVITY_RECOVERY`, un passage anticipé avant zéro demande confirmation. [Remplacé le 09/11/2026 — recette iPhone PRE-10 (Hermann) : « Il ne doit pas y avoir de message de confirmation pour les pauses ni la récupération. » `Exercice suivant` pendant une Pause entre séries, une Pause entre les côtés ou une Récupération passe directement à l’étape suivante, sans confirmation.] Si elle est confirmée, la durée partielle de la phase courante est enregistrée et le Plan poursuit vers son étape suivante ; les Séries déjà acquises ne sont pas rejouées. Un arrêt de la Séance pendant une phase de récupération produit le statut `Interrompue`. |

### Arrière-plan, verrouillage et sécurité temporelle

| ID | Règle |
| --- | --- |
| RM-066 | Une Exécution chronométrée ne se fige pas lorsque l’application passe en arrière-plan ou que l’écran se verrouille. |
| RM-067 | L’état temporel est fondé sur des horodatages de référence ; au retour, l’application recalcule la position qui aurait dû être atteinte. |
| RM-068 | Sans interaction, une pause de sécurité intervient 30 minutes après la fin théorique d’un Exercice chronométré ou la fin nominale recalculée d’une Série cadencée. |
| RM-069 | Toute cible À l’échec, avec/sans bip et dans les deux modes, ainsi que Répétitions chiffrées sans bip : pause de sécurité après 2 h sans interaction. Répétitions chiffrées avec bip :30 min après nominal recalculé. Durée chiffrée conserve ses transitions chronométrées. |
| RM-070 | Les limites des mécanismes natifs en arrière-plan doivent être validées sur appareils iOS et Android réels conformément au chapitre 12. |

### Règles métier — Exécution directe d’un Exercice — MVP T03

| ID | Règle |
|---|---|
| RM-096 | `Exécuter` est disponible uniquement pour une `ActivityDefinition` valide. |
| RM-097 | Le lancement crée un instantané autonome d’origine `ACTIVITY` sans Séance artificielle. |
| RM-098 | La préparation directe dure exactement `5 s` et n’est pas persistée dans la définition de l’Exercice. |
| RM-099 | Le plan applique les règles communes de mode, Séries, Pauses, bilatéralité et Récupération, sans Tour, Cycle visible ni `SESSION_END`. |
| RM-100 | La dernière phase achevée déclenche le signal de fin puis la Synthèse. |
| RM-101 | Le Ressenti reste obligatoire lorsque la Synthèse est présentée ; `Enregistrer` reste désactivé avant sa sélection. |
| RM-102 | Le Suivi conserve l’origine `ACTIVITY` et les statistiques compatibles, sans incrémenter le nombre de Séances. |
| RM-103 | La finalisation restaure l’état antérieur du Catalogue des Exercices pour l’aller-retour courant ; cet état n’est pas persisté après une fermeture/reprise complète de l’application. |
| RM-162 | Dans le Catalogue des Exercices, un appui sur la carte hors bouton Lecture ouvre l’Exercice en consultation ou modification ; le bouton Lecture lance uniquement l’Exécution directe. Aucun `Déployer` n’est accessible, avec ou sans média ; le média associé est affiché dans la gouttière permanente de la carte (D-260, D-261). Un swipe gauche sur un Exercice actif expose `Planifier / Dupliquer / Archiver`; dans les archives il expose `Supprimer`. |
| RM-163 | À la validation d’une sélection multiple d’Exercices existants, `CompositionService` copie les Exercices sélectionnés dans l’ordre où ils sont présentés par la liste filtrée à cet instant. L’ordre des actions de sélection n’est pas conservé comme ordre métier. |
| RM-188 | Un filtre de Catalogue persiste uniquement pendant la session applicative courante. Au relaunch, aucun filtre n’est appliqué ; l’état étendu affiche `Filtres / Aucun` jusqu’à sélection d’un critère. |
| RM-189 | Toutes les roulettes des écrans actifs s’ouvrent dans une modale basse standardisée avec `Annuler / Confirmer`. |
| RM-190 | Un Exercice peut porter un Compte à rebours propre et une Fin d’exercice propre, distincts des phases structurelles de Séance. |
| RM-191 | Un Point d’arrêt suspend l’enchaînement jusqu’à reprise explicite et son attente est exclue de la durée de la Séance. |
| RM-192 | Le parcours de composition exposé sélectionne les Exercices dans le Catalogue ; la création locale de SessionActivity reste techniquement et fonctionnellement disponible mais non exposée dans cet enchaînement. |
| RM-164 | Lorsqu’une roulette est ouverte, le voile grisé bloque l’arrière-plan. Le bouton principal fixe inférieur reste visuellement inchangé mais devient fonctionnellement désactivé et non déclenchable via VoiceOver/TalkBack jusqu’à fermeture de la roulette. |

### Périmètre fonctionnel du MVP — Exécution guidée

L’Exécution d’une Séance présente l’Exercice en cours, la Série, le Tour, l’Exercice suivant, le temps et la progression. Le contrat visuel d’exécution antérieur ne montre pas le cycle ; son adaptation au cycle visible D-451 reste à qualifier, sans inventer un écran dans ce lot.

L’Exécution continue à progresser lorsque l’application passe en arrière-plan ou que l’écran se verrouille. Au retour, l’état est recalculé à partir d’horodatages de référence. Une pause de sécurité intervient après 30 minutes sans interaction au-delà de la fin théorique d’un Exercice chronométré ou de la fin nominale recalculée d’une Série cadencée, ou après 2 heures sans interaction pour un Exercice en Répétitions sans cadence ou À l’échec.

### Parcours complémentaire 3 — Gérer une séance interrompue ou partiellement réalisée — Points d'attention

- Une fermeture accidentelle de l'application ne doit pas faire perdre la séance en cours. Au retour dans l’application, si une Exécution était `En cours`, l’utilisateur doit choisir **Reprendre la séance** ou **Arrêter la séance** avant de pouvoir démarrer une nouvelle Exécution.
- Les données déjà enregistrées doivent pouvoir être restaurées.
- L'application ne doit pas obliger l'utilisateur à justifier chaque exercice passé avant son terme.
- La différence entre une séance suspendue, terminée et abandonnée doit rester compréhensible.
- La règle permettant de reprendre une séance après une très longue interruption est définie comme suit :
	- Si une Séance reste en pause pendant au moins 30 minutes consécutives, l'application demande à l'utilisateur s'il souhaite reprendre son Exécution.
	- Si l'utilisateur confirme, la séance reprend à l'exercice où elle avait été interrompue.
	- En l’absence de réponse, la Séance reste suspendue avec son état conservé ; aucun arrêt automatique supplémentaire (chapitre 13 R-03).
	- Dans une version ultérieure, cette durée maximale pourra être configurée dans les préférences utilisateur.
### Exécution — séance ou exercice — Séries

Lorsqu’un Exercice possède plusieurs Séries :

- `Série x/y` indique la Série en cours ;
- chaque Série exécute la durée cible, les répétitions cibles ou se poursuit jusqu’à l’échec selon le mode ;
- *Texte identique à celui de la section [« Structure d'un Exercice »](04%20%E2%80%93%20Mod%C3%A8le%20fonctionnel.md#structure-dun-exercice) ; il n’est pas recopié ici.*
- si l’Exercice est bilatéral, la Pause entre les côtés éventuelle est exécutée selon l’Ordre des côtés.
- si la charge est active, la charge de la Série courante est affichée, sans acquittement (RM-241).

T04 développe toutes les Séries, les répétitions de Tour et les passages de côté dans le Plan d’Exécution avant le démarrage.

### Exécution — séance ou exercice — Récupérations

Deux phases distinctes peuvent exister. `SIDE_RECOVERY` matérialise la Pause entre les côtés d’un Exercice bilatéral et intervient entre le premier et le second côté. `POST_ACTIVITY_RECOVERY` matérialise la Récupération après exercice portée par l’occurrence de Séance ; elle intervient après l’occurrence, y compris après le dernier Exercice avant `SESSION_END` et après chaque passage dans le Circuit à chaque Tour.

La valeur `postActivityRecoverySeconds = 0` ne crée pas de phase chronométrée positive. En Composition, une récupération présente et de valeur positive est affichée dans la troisième ligne de sa carte (D-435) ; absence et récupération à zéro n’affichent pas de valeur. La zone `À suivre` prépare l’élément qui succède à la phase courante. Les données de résultat distinguent la Pause entre les côtés de la récupération après occurrence.

### Règles générales d’interface — Clarification — Préparation et fin dans une Séance

Dans une Séance, les Compte à rebours d’exercice et Fin d’exercice ne sont jamais exécutés ; seuls le Compte à rebours initial et la Fin de séance s’appliquent, une fois, par substitution. Aucun booléen ni contrôle d’activation n’existe à cet effet. Les valeurs propres restent conservées pour l’exécution de l’Exercice seul. Aucun contrôle correspondant n’est à ajouter à la Composition ou à l’Exécution. Figma est confirmé aligné par le propriétaire ; cette correction documentaire ne demande aucune nouvelle maquette.

### Informations affichées — Temps écoulé et durée réelle

Le **temps total écoulé** correspond au temps actif réellement passé dans l'Exécution depuis son démarrage effectif, en excluant les périodes pendant lesquelles l'utilisateur a placé la Séance en Pause.

Il inclut notamment :

- le temps réellement passé dans les Séries en mode Répétitions ou à cible À l’échec (D-111) ;
- les Exercices chronométrés ;
- les Pauses entre Séries effectivement exécutées ;
- les phases `SIDE_RECOVERY` et `POST_ACTIVITY_RECOVERY` effectivement exécutées ;
- les phases chronométrées du Compte à rebours initial et de la Fin de séance.

La **durée réelle** enregistrée à la fin de l'Exécution suit la même règle : les périodes de Pause utilisateur en sont exclues.

### Informations affichées — Barre de progression globale

La barre couvre le Plan d’Exécution complet : le Compte à rebours initial et la Fin de séance `SESSION_END` participent à son avancement. Elle ne peut atteindre `100 %` qu’à l’achèvement de `SESSION_END`. [Remplacé le 14/11/2026, recette, Hermann : « Barre de progression : elle ne doit pas intégrer le compte à rebours ni la fin de séance » — Compte à rebours initial et Fin de séance sans poids : la barre est vide pendant le Compte à rebours et pleine dès la fin du dernier exercice ; la valeur `100 %` reste publiée à l’achèvement de `SESSION_END`.] Dans T04, les étapes chronométrées sont pondérées proportionnellement à leur durée planifiée ; les occurrences en Répétitions non cadencées ou à cible À l’échec suivent la pondération de RM-077 et leur part est acquise lorsque l’utilisateur touche `Suivant` ; les Répétitions chiffrées cadencées progressent continûment sans fin automatique, `Suivant` n’acquérant que leur reste (RM-077, RM-126, D-241). Les Pauses manuelles n’augmentent pas le remplissage.

La progression mathématique de la barre est continue. Sa piste est toutefois structurée visuellement par Tours conformément au prototype Figma. Ces séparations sont uniquement des repères de lecture et ne modifient ni les poids ni le calcul de l’avancement global.

Le calcul porte sur le plan développé et conserve la piste existante. M compte les étapes contributives ; R compte les Séries Répétitions sans cadence et À l’échec ; T somme les durées des phases chronométrées positives et les Ri×Ci des Séries cadencées. Chaque Série sans durée déterminable pèse 1/M ; chaque étape temporelle de durée d pèse(1−R/M)×d/T. Sans R, poids d/T ; sans T, poids 1/M. Phases 0 s, Pause manuelle et attente de point n’ont aucun poids. Les non-cadencées/À l’échec acquièrent leur part à Suivant ; les Répétitions avec bip progressent continûment, Suivant acquiert leur reste. À fin nominale, part de Série 100% mais Série active. Pause abandonne la fraction d’intervalle pour la progression, conserve le temps réel ; reprise sur intervalle complet. Aucun100% global publié avant finalisation du plan. Poids figés au départ ; reset remet à zéro son périmètre seulement. Aucun nouveau composant de progression par Série.

La barre représente donc l'**avancement global dans le plan d'Exécution**. Elle n'est pas le simple rapport entre le temps total écoulé et la durée estimée d’exécution.

Répétitions et À l’échec : chronomètre croissant ; sans bip périodique, rotation et bip minute selon règles existantes. Répétitions cadencées : chronomètre croissant, intervalles sonores et signal périodique maintenu après nominal sans signal final distinct ; aucun bip minute ajouté et aucune fin automatique. Pause/Reprise suit la chapitre 08, Bip de cadence, progression et sécurité.

### Exécution d'une séance — Passage à l'exercice suivante

*Texte identique à celui de la section [« Déroulement »](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#déroulement) ; il n’est pas recopié ici.*

L’action **Suivant** a deux comportements selon le mode de l’Exercice :

- pour un Exercice chronométré utilisée avant son terme, une confirmation est demandée ; après confirmation, l'Exercice est enregistrée avec le statut **Partielle** ;
- pour une Série en mode Répétitions ou à cible À l’échec (D-111), l’action constitue la fin normale de la Série courante et ne crée pas de statut Partielle.

Dans les deux cas, l'Exécution poursuit ensuite le plan normal.

### Exécution d'une séance — Reprise

La reprise conserve le plan et les résultats. Pour les décomptes, elle reprend le temps restant. Exception Cadence : la fraction incomplète a été abandonnée pour la progression ; un nouvel intervalle complet démarre, et le temps réel déjà dépensé est conservé ([Progression, sécurité et arrière-plan](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#progression-sécurité-et-arrière-plan)).

#### Arrière-plan et verrouillage

Le passage en arrière-plan ou le verrouillage de l’écran ne constitue pas une mise en pause utilisateur. Le Plan d’Exécution continue selon ses horodatages de référence. Au retour, l’application reconstitue l’Exercice et la position temporelle qui auraient dû être atteintes ; elle ne reprend pas un compteur figé.

Une pause de sécurité est appliquée si aucune interaction n’a eu lieu :

- 30 minutes après la fin théorique d’un Exercice chronométré ou la fin nominale recalculée d’une Série cadencée ;
- 2 heures après le démarrage d’un Exercice en Répétitions sans cadence ou À l’échec.

La pause de sécurité conserve l’état recalculé au moment de son déclenchement et demande à l’utilisateur de reprendre ou d’arrêter la Séance.

### Arrêt anticipé — Pause prolongée

Lorsqu'une Séance reste en pause pendant au moins 30 minutes consécutives, l'application demande à l'utilisateur s'il souhaite poursuivre l'Exécution.

L'utilisateur peut :

- reprendre la séance ;
- arrêter la séance.

En l’absence de réponse, la Séance reste suspendue avec son état conservé, sans délai d’arrêt automatique (chapitre 13 R-03).

La durée de 30 minutes pourra devenir un paramètre utilisateur dans une version ultérieure.

### Exécution d'une séance — Fin de séance

Lorsque le dernier Exercice est terminée, la phase chronométrée `SESSION_END` démarre. Lorsqu’elle est configurée à `0 s`, elle s’achève immédiatement. Ce n’est qu’après son achèvement que :

- l’Exécution est clôturée et enregistrée dans l'historique ;
- son statut est déterminé automatiquement ;
- l'écran de Synthèse est affiché.

Le statut de l'exécution est déterminé selon les règles suivantes :

> **Formats :** cette grille antérieure n’encode pas à elle seule l’achèvement incomplet du Death by. Conserver séparément motif, résultat et achèvement selon FMT-38 ; aucun mapping implicite vers Terminée.

| Statut      | Description                                                                                      |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Terminée    | Toutes les Exercices ont été terminées normalement et `SESSION_END` a été achevée. |
| Partielle   | `SESSION_END` a été achevée et au moins un Résultat d’Exercice est `Partielle` ; une récupération écourtée ne suffit pas (D-379). |
| Interrompue | L’Exécution a été arrêtée avant l’achèvement de `SESSION_END`, y compris pendant cette phase. |

### Exécution d'une séance — Principes de conception

L'exécution d'une séance repose sur les principes suivants :

- une séance s'exécute toujours à partir d'un instantané ;
- les modifications ultérieures d'une séance n'ont aucun impact sur son historique ;
- l'utilisateur peut interrompre ou reprendre une séance à tout moment ;
- chaque exercice est enregistrée indépendamment afin de garantir la fidélité de l'historique ;
- les indicateurs de progression sont recalculés automatiquement pendant toute l'exécution.

<a id="bip-execution"></a>
### Exécution d'une séance — Bip de cadence, progression et sécurité

#### Paramètre commun aux deux modes

**Bip de cadence** : signal périodique pendant une Série, en Durée ou Répétitions, avec cible chiffrée ou À l’échec par série. Intervalle entier de 0 à 10 secondes, défaut 0, présenté **Sans** ; 1..10 affiche la valeur et l’unité s. Libellé visible : Cadence. Présentation : choix Autre, 5 s, 2 s, 1 s et Sans ; Autre saisit les autres valeurs avec le mécanisme numérique existant, dans ces bornes et au pas de 1 s ; sans interrupteur (RM-245, D-408, qui remplace la présentation par stepper seul). Aucun nouveau réglage Profil. Zéro est une valeur valide, pas une erreur ou une cible manquante.

Nom logique cible : `cadenceBeepIntervalSeconds`. L’ancien nom limité aux répétitions est abandonné. Le réglage reste commun à toutes les Séries de l’Exercice : il est copié/modifié sur toutes les entrées de la collection effective ; aucune édition indépendante par ligne ni surcharge concurrente. Les deux modes acceptent ce champ ; changer de mode ne le masque ni ne l’efface. ✓ applique atomiquement au brouillon parent ; ✕ annule ; Terminer persiste. Déplacement/duplication/copie/instantané le conservent. Ancien objet sans champ : 0, aucun tempo implicite.

#### Exécution et son

Le bip n’incrémente aucun compteur de répétitions réalisées, ne déclenche aucune transition et ne termine aucune Série. Durée chiffrée garde sa fin automatique au zéro du minuteur ; Répétitions et toute cible À l’échec se terminent par Suivant. « C’est l’utilisateur qui termine » ne désactive donc pas le minuteur Durée.

Premier bip après un intervalle complet, puis périodiquement tant que la Série est active, dans les deux modes. Conséquence de la nouvelle définition : en Répétitions, le nominal Ri×b n’arrête plus le bip et n’émet plus un signal final distinct. À 10 répétitions et b=4 s, bips à 4,8,…40,44… jusqu’à fin/Pause. Le nominal est seulement une estimation. Le temps cible estimé utilise la ligne de temps existante ; pas de nouvelle maquette d’exécution dans ce lot. Pour Répétitions à l’échec, les intervalles logiques proposent un relevé estimé, jamais un comptage détecté de mouvements.

Les bips s’arrêtent hors des phases de Série (Pause de série, changement de côté, récupération, point d’arrêt, préparation et fin) ; les signaux de ces phases restent distincts. Les préférences Sons existantes contrôlent l’audibilité ; les désactiver ne change ni la valeur du paramètre ni le calcul. Avec bip périodique, ne pas superposer le bip minute ; sans bip, les règles antérieures de signal minute restent celles des modes concernés. Si une fin de phase coïncide avec un bip, la transition et son signal priment ; aucun double signal.

Pause manuelle suspend le bip et conserve le temps réellement actif. Reprise : intervalle complet avant le prochain bip, sans rattrapage. Cette reprise audio ne réinitialise pas le minuteur Durée. Réinitialiser conserve sa portée métier : Série en unilatéral, côté courant en bilatéral, phase courante en récupération ; autre côté et temps cumulé conservés. Consulter les médias ne crée pas de Pause.

#### Progression, sécurité et arrière-plan

Conserver la progression existante par plan : Durée chiffrée selon minuteur ; Répétitions chiffrées avec bip selon nominal estimé et plafond 100% sans transition ; Répétitions sans bip/À l’échec acquièrent leur poids à Suivant. Le bip en À l’échec ne rend pas la durée calculable. Aucun nouvel indicateur par Série. Les intervalles sonores supplémentaires après nominal ne créent pas de progrès supplémentaire ; aucun100% global avant fin du plan.

En Répétitions chiffrées avec bip, Pause abandonne la fraction en cours pour la progression, mais pas pour le temps réel ; reprise sur un intervalle entier. En Durée, progression et temps restant suivent les règles du minuteur, indépendamment du nombre de bips. Les autres règles de progression du chapitre 13 restent applicables aux phases effectivement générées.

Arrière-plan/verrouillage ne sont pas une Pause volontaire. Ordonnancement par ancres temporelles monotones, retour sans rejouer les signaux manqués, reprise idempotente après suspension système et absence de doublon. Qualifier le métronome sur appareil dans les deux modes, sur plusieurs minutes, avec écran verrouillé, interruptions audio et suspension ; aucune fiabilité native n’est déclarée acquise par la documentation.

Sécurité existante conservée là où elle a un sens : Répétitions chiffrées avec bip,30 min après nominal recalculé ; Répétitions sans bip et toutes cibles À l’échec (les deux modes, avec ou sans bip),2 h sans interaction ; Durée chiffrée conserve ses transitions chronométrées. Aucun arrêt définitif automatique si l’utilisateur ne répond pas à Reprendre/Arrêter.

<a id="releves-execution"></a>
### Exécution d'une séance — Cibles et relevés d’exécution

#### Exécution et plan développé

| Mode | Cible | Mesure pendant l’effort | Fin normale |
|---|---|---|---|
| Durée | Chiffrée | Minuteur de la durée prescrite | Fin automatique existante |
| Durée | À l’échec | Temps d’effort écoulé | Suivant, sans confirmation |
| Répétitions | Chiffrée | Comportement existant, nominal estimé si bip positif | Suivant, sans confirmation |
| Répétitions | À l’échec | Temps d’effort et proposition de répétitions si bip positif | Suivant, sans confirmation |

La cible À l’échec n’est pas une durée infinie ni une durée zéro. Elle n’a pas de fin nominale. L’appui sur Suivant termine l’effort prescrit ; il ne prouve pas à lui seul un échec physiologique détecté par l’application.

Les règles existantes de Pause/Reprendre, Retour, réinitialisation, abandon et arrière-plan restent applicables. Chaque phase effective connaît le mode, la nature de cible, l’occurrence de série, le côté, le passage, le circuit éventuel et, lorsqu’elle est active, la charge de la série (RM-241).

##### Pauses, côtés et circuits

Aucune modification des règles déjà actées : pause après chaque série, traitement bilatéral, substitution de la toute dernière pause par une récupération positive, points d’arrêt et phases propres de séance. Le plan développé demeure la base de calcul.

Dans un circuit à séries alternées, le passage bilatéral reste : premier côté → pause de changement de côté → second côté → pause de série ou récupération substituée → exercice suivant. Il n’y a pas de pause de série supplémentaire avant la pause de changement de côté. La nouvelle cible ne crée aucune exception.

##### Progression et sécurité

La classification doit porter sur la série effective :

- Cible À l’échec, dans les deux modes et avec ou sans bip : travail sans durée nominale ; poids acquis à Suivant selon le principe existant des étapes indéterminées.
- Durée chiffrée : progression temporelle existante.
- Répétitions chiffrées avec bip : progression selon le nominal estimé, sans fin automatique ; bips supplémentaires sans progression supplémentaire.
- Répétitions chiffrées sans bip : progression existante acquise à Suivant.

Les formules de pondération ne changent pas ; les prédicats de RM-077/RM-126 doivent être réécrits. « Mode Durée » ne suffit plus à reconnaître une phase chronométrée à fin automatique.

La sécurité existante sans fin nominale (2 h sans interaction selon la règle actuelle) s’applique à toute cible À l’échec. Les 30 min après nominal recalculé restent réservées aux répétitions chiffrées avec bip. Les transitions de Durée chiffrée restent celles du minuteur. Pas de nouveau seuil.

#### Relevés d’exécution

Le relevé est distinct de la prescription et des totaux temporels de l’exécution. Il concerne les séries prescrites À l’échec ; cette évolution n’étend pas la saisie de répétitions réalisées à toutes les séries chiffrées.

##### Origine et qualification

| Cas | Valeur | Qualification |
|---|---|---|
| Durée à l’échec terminée | Temps actif de la dernière tentative terminée | Chronométrée |
| Répétitions à l’échec avec bip, sans confirmation | Nombre de bips proposé | Estimée |
| Même cas, confirmation sans correction | Nombre confirmé | Déclarée |
| Même cas, correction | Nombre corrigé | Déclarée |
| Répétitions à l’échec sans bip, saisie | Nombre renseigné | Déclarée |
| Répétitions à l’échec sans bip, aucune saisie | Absence de valeur | Non renseignée |

Ni Suivant, ni le passage à l’exercice suivant, ni l’enregistrement global de la séance ne constituent implicitement une confirmation de l’estimation. Le relevé n’est pas requis pour poursuivre. Absence de saisie et zéro sont distincts ; zéro peut notamment être la proposition après une fin avant le premier bip.

Le bip ne détecte pas le mouvement. La confirmation produit une déclaration de l’utilisateur, pas une mesure automatique certifiée. Une série à l’échec ne devient pas temporellement calculable parce qu’un relevé de répétitions lui est associé après exécution.

##### Comptage de la proposition

Réutiliser la chronologie logique des intervalles du bip ; ne pas faire dépendre la donnée du volume, de l’activation du son ou du nombre de fichiers audio effectivement joués. Le premier bip est après un intervalle complet, conformément à la spécification existante. Les signaux de préparation, pauses, changements de côté et fin ne comptent pas comme répétitions.

Une Pause suspend les intervalles selon la mécanique existante. Le comptage conserve les intervalles acquis ; une fraction abandonnée à la Pause ne devient pas une répétition complète. Ne pas remplacer cette logique par une division globale du temps cumulé lorsque des pauses ou réinitialisations sont intervenues. La priorité existante de la transition évite de compter deux fois une échéance à la fin d’une série. La reprise et les événements répétés doivent rester idempotents.

##### Réinitialisation

Le temps actif cumulé conserve les tentatives antérieures. Le relevé correspond à la dernière tentative terminée pour l’occurrence concernée ; une tentative remplacée par réinitialisation n’est pas additionnée à sa performance.

Exemple validé : 20 s → Réinitialiser → 35 s → Suivant donne 55 s de temps actif cumulé et 35 s de relevé. Les pauses manuelles n’entrent pas dans le temps actif de cette tentative. Une simple Pause/Reprendre ne constitue pas une réinitialisation.

Pour les répétitions proposées, le compteur de la tentative est réinitialisé dans le même périmètre que la tentative concernée. Les résultats hors du périmètre réinitialisé restent conservés conformément aux règles existantes.

##### Identité et historique

Le rattachement utilise l’occurrence exécutée : exécution, exercice de l’instantané, série, côté et passage/circuit applicables. Deux tours ou deux côtés n’écrasent pas le même relevé.

Conserver au minimum la valeur facultative, son unité, son origine (chronomètre, proposition issue du bip, saisie utilisateur), sa qualification (chronométrée, estimée, déclarée ou absente) et son rattachement à la tentative. Conserver la proposition source lorsqu’elle est corrigée permet de distinguer calcul et déclaration. Ce modèle est fonctionnel ; il ne prescrit pas encore des noms de colonnes SQL.

Un abandon conserve les données partielles selon les règles existantes ; une tentative interrompue ne doit pas être présentée comme une performance terminée à l’échec. Le contrat détaillé de saisie et de correction, notamment après la séance, sera conçu dans le chantier d’écran prévu séparément. Cette spécification n’ouvre pas implicitement une édition illimitée de l’historique.

### Exécution d'une séance — Sons et annonces

- bip pendant les trois dernières secondes d’un Exercice chronométré selon les règles audio ;
- annonce vocale du nom de l’Exercice au démarrage ;
- pour un Exercice en Répétitions sans cadence ou À l’échec, bip fixe à chaque minute écoulée dans le MVP.

## Médias pendant l’Exécution

### RM-203 — Consultation média pendant l’Exécution

- **RM-203.1** — Sans média, aucun bouton de changement de face n’est affiché.
- **RM-203.2** — Le changement de face ne met jamais l’Exécution en pause.
- **RM-203.3** — La galerie respecte l’ordre défini pour l’Exercice et un swipe ne change que d’un média.
- **RM-203.4** — La galerie est bornée et non circulaire.
- **RM-203.5** — Une vidéo exige une action Lecture et ne démarre jamais automatiquement.
- **RM-203.6** — Le son vidéo est actif par défaut ; une annonce vocale KODJO déclenche une baisse temporaire de son volume.
- **RM-203.7** — Retour Information ou changement de média met la vidéo en pause.
- **RM-203.8** — Face et média courant sont mémorisés uniquement pendant la séance courante et réinitialisés entre séances.
- **RM-203.9** — Le plein écran n’interrompt pas le moteur et conserve un cadre flottant d’Exécution.
- **RM-203.10** — La fin de l’Exercice ferme son média / plein écran avant la transition normale.
- **RM-203.11** — Un média indisponible n’interrompt ni l’Exécution ni l’accès aux autres médias.

Ces règles relèvent du périmètre MVP (D-203, confirmation du 28/09/2026).

| ID | Règle |
|---|---|
| RM-208 | Ancienne extension à une source Parcours autonome retirée. La planification multi-contenus utilise les sources SESSION/ACTIVITY de chaque entrée. |
| RM-209 | La Récupération après exercice appartient directement à l’Exercice dans le modèle cible de Séance. La ligne Récupération de la modale Paramètres d’exécution est son unique accès de saisie et de modification ; la Composition affiche exactement cette même valeur, sans objet Récupération autonome ni valeur concurrente. Le bouton Pause / Ajouter un arrêt ne propose que les Points d’arrêt : aucun ajout, réglage ou retrait de récupération par Placement. À la création d’un nouvel Exercice, sa Récupération reprend « Récupération après un exercice » du Profil ; 30 s n’est pas une constante. [Remplacé le 14/11/2026 — correction de Hermann : « Retirer l'enregistrement par défaut de la valeur Récupération du Profil dans les paramètres d'exécution (plus de valeur par défaut pour la récupération) ». Un nouvel Exercice naît sans Récupération (0 s affiché, aucune exécutée) ; la ligne Récupération n’est plus un défaut du Profil et n’a jamais le fond orange.] Modifier un Exercice conserve sa valeur ; un ancien Exercice sans récupération affiche 0 s sans recevoir le défaut du Profil. Déplacement et duplication conservent la récupération de l’Exercice. À 0 s, aucune récupération n’est exécutée ; les règles existantes de Pause terminale, d’ordre avant Point d’arrêt et de répétition dans un Circuit restent applicables. Les anciens instantanés, exécutions et données historiques restent lisibles sans réécriture ; la règle historique « aucune récupération post-exercice en ACTIVITY » reste limitée à cet ancien parcours, sans réintroduire un Exercice autonome dans la cible. |
| RM-210 | La récupération après exercice se déplace avec l’occurrence, est copiée lors de sa duplication et supprimée avec elle ; aucun recalcul ne dépend de l’adjacence. Le Point d’arrêt ne suit pas l’occurrence : il garde sa position lors du déplacement et n’est pas copié lors de la duplication (D-441, RM-251). |
| RM-211 | Une Exécution directe d’`ActivityDefinition` n’exécute jamais de récupération post-exercice ; elle peut uniquement exécuter la Pause entre les côtés si l’Exercice est bilatéral. |
| RM-212 | `sideRecoverySeconds` est initialisé depuis le défaut global **Pause entre les côtés** du Profil (`10 s` dans le Figma de référence) lorsque le Changement de côté d’un Exercice passe de Sans à Avec (D-406) ; la valeur reste modifiable dans l’éditeur de l’Exercice. |

## Planification

### Planification et Calendrier

| ID | Règle |
| --- | --- |
| RM-043 | Une Routine porte une liste ordonnée de références SESSION/ACTIVITY ; chaque contenu filtre les occurrences générées par le créneau (D-328/D-329). |
| RM-044 | Routine unique ou répétée,0..1 rappel. Le repère visuel mono-source reste défini par sa source ; l’agrégation visuelle d’un créneau mixte n’est pas déduite arbitrairement. |
| RM-045 | Les vues Jour, Semaine et Mois du Calendrier font partie du MVP ; la vue Jour est la vue initiale. |
| RM-046 | En vue Semaine, la liste et le sélecteur de jour sont synchronisés : le jour en tête de liste devient le jour sélectionné, et sélectionner un jour positionne sa section en tête. |
| RM-047 | Pour l’unité Semaine, la semaine contenant le début est l’ancrage ; fréquence N semaines, jours sélectionnés, bornes inclusives. Ne définit pas les règles Jour/Mois. |
| RM-047a | Les deux bornes de fin se convertissent l’une en l’autre : « pendant N semaines » couvre les N semaines civiles comptées depuis celle du début (RM-047) ; la date « jusqu’au » équivalente est le dimanche de la N-ième semaine, et une date de fin donne le nombre de semaines civiles qui la contiennent. Basculer de l’une à l’autre affiche la valeur convertie. (Demande de Hermann, recette du 17/11/2026 : « Convertir la date de fin en nombre de semaines, et le nombre de semaines en date de fin ».) [Remplacé le 18/12/2026 — Hermann : « Pourquoi est-ce que la modale affiche deux semaines, et pas dans ce cas le nombre de jours exact ? À corriger. » ; « Toujours » ; « Au-delà de 31 jours, si la durée ne fait pas un nombre entier de semaines : afficher « N semaines et J jours » (ex. « 6 semaines et 3 jours »), comme la ligne d’information de la carte du programme. La roulette s’ouvre alors en semaines sur N ; la tourner donne un nombre entier de semaines. Jusqu’à 31 jours : le nombre de jours. Pas de semaines civiles. » : « pendant N semaines » = N × 7 jours depuis « Début le » compris ; une date de fin donne la durée exacte, début compris — « N semaines » pour N × 7 jours, sinon le nombre de jours jusqu’à 31, au-delà « N semaines et J jours » ; les mois restent des mois civils. Routines enregistrées en « pendant N semaines » hors lundi : passées en « jusqu’au » leur date de fin actuelle (migration 069), sans changer leurs créneaux.] [« les mois restent des mois civils » remplacé le 19/12/2026 — Hermann : « un mois se compte à partir de la date de début (19/12 + 1 mois → 18/01), jamais jusqu'à la fin du mois calendaire ; dans un programme, la fin est ensuite ramenée au multiple du rythme des phases le plus proche (7 jours en hebdomadaire, N jours en personnalisé) ; en cas d'égalité, le plus long » ; « Pendant » affiche ensuite la durée réelle ; hors programme, seule la correction du décompte des mois s'applique. « Pendant N mois » = même quantième N mois plus tard moins un jour (quantième absent : dernier jour du mois d'arrivée, comme D-543). Routines enregistrées en « pendant N mois » : passées en « jusqu'au » leur date de fin actuelle (migration 071).] |
| RM-048 | Une occurrence future peut être exécutée en avance depuis l’action contextuelle disponible sur sa carte. Elle n’est ensuite pas reproposée à son horaire initial. |
| RM-049 | Une occurrence passée sans Exécution disparaît de l’interface et n’est pas ajoutée au Suivi du MVP. [Remplacé le 18/11/2026, D-525 : une occurrence passée sans Exécution ne disparaît pas et peut être rejouée ; son ajout au Suivi du MVP reste exclu.] |
| RM-050 | Supprimer une Routine demande une confirmation et ne supprime ni sa source planifiée ni les Exécutions historiques. |
| RM-123 | Dupliquer une Routine prépare un brouillon avec la liste ordonnée des contenus, leurs motifs et les paramètres ; aucune persistance avant Enregistrer. |
| RM-206 | Un Exercice persistant actif peut être planifié directement. Son archivage met fin aux occurrences futures de ses Routines selon la même règle de conservation historique que pour une Séance : les occurrences historisées, Exécutions et Instantanés restent conservés. Sa restauration ne recrée pas automatiquement les anciennes Routines. |
| RM-207 | Dans les Catalogues des Séances et des Exercices, la prochaine planification n’est pas affichée sur les cartes (D-238) ; la prochaine occurrence future reste calculée et conservée dans les données (D-206). |

### Notifications et rappels

| ID | Règle |
| --- | --- |
| RM-051 | Les notifications ne sont pas autorisées ni activées par défaut par l’application. |
| RM-052 | La demande d’autorisation système est déclenchée dans le contexte de la première activation d’un rappel pendant une planification. |
| RM-053 | En cas de refus ou d’indisponibilité de l’autorisation, le rappel reste désactivé ; la planification peut néanmoins être enregistrée. [Précisé le 19/11/2026, recette iPhone du 19/11/2026 (k14, e3) : le rappel reste sur « Sans », sans texte d’information ; choisir de nouveau un délai ouvre un message natif proposant d’autoriser les notifications (iOS ne repose pas sa demande après un refus : « Autoriser » ouvre la page des notifications de l’application dans Réglages).] |
| RM-054 | Les notifications locales sont planifiées selon la stratégie technique définie au chapitre 12. |
| RM-054d | Textes des notifications de rappel : accroche du catalogue en titre (30 caractères au plus), corps commençant toujours par le nom réel et complet ; au-delà de 40 caractères, le corps est le nom complet seul, jamais tronqué ; familles éligibles en rotation, sans répéter un même modèle sur deux notifications consécutives ; ni sous-titre ni photo. Détail : [spécification des notifications de rappel](../KODJO-Specification-notifications-rappels-seance-2026-11-18.md). [Ajouté le 19/11/2026, recette iPhone du 19/11/2026 (t6) : Hermann fournit la spécification (« Voici la spécification concernant les notifications. »). Remplace le titre « nom de la séance » et le corps « Séance prévue à 8 h. ».] |
| RM-054a | Rappel par interrupteur ; activé :5 min/15 min/30 min/1 h/Autre, options de même largeur. Aucun n’est plus une option. [Remplacé le 18/11/2026, D-520 et D-524 : plus d’interrupteur ; options Sans / 15 min / 30 min / 1 h / Autre, « Sans » désactive le rappel ; « 5 min » retirée.] |
| RM-054b | Toucher un rappel ouvre l’écran d’Exécution (CE-EXEC-SESSION-01) de la première Séance prévue à cette occurrence, dans l’ordre de la liste et compte tenu des motifs « x fois sur n ». L’écran s’ouvre sans rien exécuter : seul « Démarrer » lance la séance. Une Exécution déjà ouverte n’est pas quittée. (Décision de Hermann du 18/11/2026.) |
| RM-054c | [Remplacé en partie le 18/11/2026, D-520 et D-524 : plus d’activation ; « Sans » désactive le rappel ; « Autre » ouvre une roulette native en popover près du champ, sans titre, bouton ni unité.] Activer le rappel présélectionne 15 min. Un appui sur « Autre » ouvre la roulette native heures / minutes (pas de 5 min, 24 h au plus) dans le voile des sélecteurs ; la valeur validée remplace le libellé « Autre » ; choisir ensuite un délai standard rend le libellé « Autre ». Tant que le rappel est activé sans délai, la planification ne peut pas être enregistrée (coche inactive). (Demandes de Hermann, recette du 18/11/2026 : k12 « Remettre 15' par défaut. » ; k13 « Appuyer sur Autre doit ouvrir la modale, la valeur choisi doit remplacer Autre, sélectionner un rappel standard fait repasser la valeur à Autre ».) [17/11/2026 : « Activer le rappel ne présélectionne aucun délai » ; « Autre » réglé par les roues d’heure du `DatePicker` dans la ligne « Rappel personnalisé » — remplacés le 18/11/2026. Avant le 17/11 : 15 min présélectionnées ; « Autre » dans une feuille « Rappel personnalisé ».] |

### Planification multi-contenus

Contenu identique à la section [« Règles de planification »](09%20%E2%80%93%20Mod%C3%A8le%20de%20donn%C3%A9es%20fonctionnel.md#règles-de-planification) : il n’est pas recopié ici.

### Vision cible — médias pendant l’Exécution — Cible de planification commune

Une Routine planifie une liste ordonnée de Séances et/ou Exercices persistants. Les contenus filtrent les occurrences du créneau ; parcours est un libellé sans entité autonome (D-328).

### Synthèse des parcours du MVP — Principes communs

- Une Séance ou un Exercice persistant définit un contenu pouvant être exécuté directement.
- Une Routine porte une liste ordonnée de références SESSION/ACTIVITY ; API-ROU définit le contrat cible multi-contenus (D-328).
- Une Exécution conserve le déroulement réel de la source exécutée.
- Une Séance ou un Exercice persistant peut être exécuté sans être planifié.
- Une Séance ou un Exercice persistant peut être associé à plusieurs Routines.
- La modification de la source planifiée ou d'une Routine n'altère jamais les Exécutions déjà enregistrées.
- La suppression d'une Routine ne supprime jamais sa source associée ni les Exécutions déjà enregistrées.
- Les données du MVP sont conservées localement sur l'appareil de l'utilisateur.
### Cycle de vie d'une séance — Planification d’un contenu

Une Séance **ou un Exercice persistant** peut être associée à zéro, une ou plusieurs Routines.

Chaque Routine possède sa propre règle de créneau et une liste ordonnée de références SESSION/ACTIVITY (D-328).

La suppression d'une Routine n'a aucun effet sur sa source. La modification de la source est prise en compte par les occurrences futures ; au démarrage d’une Exécution, un Instantané immuable de la source est créé.

### Planification — grille de créneaux et rotation (D-519 à D-522)

| ID | Règle |
| --- | --- |
| RM-253 | La Répétition génère les créneaux. Le cycle de rotation compte 1 à 7 créneaux (#1 à #7) ; au départ seul #1 est actif. Sa longueur se règle en touchant un numéro de colonne (D-519). |
| RM-254 | [Précisé le 22/11/2026 (D-556) : « aucune séance sans point » vaut pour la grille de la routine, pas pour la modification d’un seul créneau ; « aucun créneau vide » vaut partout.] Chaque séance du parcours occupe une ligne ; un point dans une colonne signifie qu’elle est jouée dans ce créneau du cycle. Au moins un point par colonne et par ligne (aucune séance sans point, aucun créneau vide). |
| RM-255 | La mention de fréquence d’une séance (« à chaque fois » ou « x fois sur n ») est calculée en direct à partir de ses points ; elle n’est pas saisie. |
| RM-256 | Plusieurs séances dans un même créneau forment un seul lancement, à l’heure de début, dans l’ordre des lignes ; l’ordre des lignes est celui de la sélection. |
| RM-257 | Répétition : valeur « toutes les » / « tous les » (accord avec l’unité) / « aucune », nombre, unité, « jusqu’au » date. Unités : jours et semaines (« mois » retiré, D-526). « aucune » = planification unique. La rangée des jours n’existe que pour l’unité semaines (D-520). [Précisé le 19/11/2026, recette iPhone du 19/11/2026 (d4) : pour l’unité semaines, « jusqu’au » date bascule vers « pendant » N semaines (D-331), conversion dans les deux sens ; l’unité jours garde « jusqu’au » seulement — remplacé ci-après.] [Modifié le 19/11/2026 au soir, recette iPhone (Hermann : « avec l'option "jour", l'option "pendant" n'est pas disponible, c'est à corriger ») : pour l’unité jours aussi, « jusqu’au » date bascule vers « pendant » N jours, comptés depuis « Début le » compris, conversion dans les deux sens. Changer d’unité garde la forme de la borne et sa date de fin ; le nombre est recompté dans la nouvelle unité.] |
| RM-258 | [Remplacé le 21/11/2026 (D-553) : nom généré par défaut, personnalisable, non unique ; voir complément du 21/11/2026 ci-dessous.] Nom de la planification : texte libre, unique, non hérité. Copie automatique du nom de la séance quand la planification vient de son action « Planifier » ou quand une seule séance est sélectionnée ; sinon vide et obligatoire (D-522). [Remplacé le 23/11/2026 (D-580) : nom unique parmi les Routines actives, suffixe proposé à la création ; une Routine terminée garde son nom.] |
| RM-259 | Synthèse : durée en premier, sans point final ni majuscule initiale, sans « Prochain créneau » ; « X jours par semaine » quand les jours ne tiennent pas sur la ligne (D-521). |
| RM-260 | Longueur du cycle. Raccourcir : les colonnes retirées disparaissent avec leurs points ; une séance restée sans point est jouée dans toutes les colonnes restantes. Allonger : chaque nouvelle colonne reçoit un point pour toutes les séances (« à chaque fois »). Au départ, #1 seul, tous les points posés. Aucun cas n’efface le reste de la grille. |
| RM-261 | [Remplacé le 21/11/2026 (D-553) : plus d’unicité du nom de Routine ; un nom vide bloque toujours l’enregistrement (« Nom obligatoire »).] Unicité du nom : parmi les planifications de l’utilisateur, sans distinguer majuscules/minuscules ni espaces de bord ; la planification en cours de modification n’est pas comparée à elle-même. Un nom vide ou déjà pris bloque l’enregistrement, avec le message « Ce nom est déjà utilisé » ou « Nom obligatoire » sous le champ. [Remplacé le 23/11/2026 (D-580) : nom unique parmi les Routines actives, suffixe proposé à la création ; une Routine terminée garde son nom.] |
| RM-262 | Avec une seule colonne active, la mention de chaque séance est « à chaque fois » ; le point ne peut pas être retiré (au moins un point par colonne). |
| RM-263 | Planifications existantes : celles réglées par séance en « x fois sur n » (n ≤ 7) s’affichent dans la grille avec les positions retenues ; si n > 7, le cycle reste calculé comme enregistré et l’ouverture en modification demande de le ramener à 7 au plus. Aucune occurrence passée ou future déjà produite n’est réécrite. |
| RM-264 | Planifications existantes en unité mois : elles continuent de produire leurs occurrences jusqu’à leur fin ; la modification impose de choisir jours ou semaines. Les planifications sans nom reçoivent un nom vide à compléter à la première modification. [Remplacé le 21/11/2026 (D-553) : nom généré par défaut ; nom vidé bloquant ; mécanisme pour les Routines existantes : spécification du 21/11/2026, § 2.] |
| RM-265 | EMOM en durée : l’anneau unique suit les 60 secondes du tour ; l’appui au centre suspend et reprend seulement le compteur d’effort cumulé. Le temps de pause intra-série n’est pas ajouté à l’effort et ne décale pas la minute suivante. |
| RM-266 | L’effort cumulé est borné par l’objectif. À l’objectif atteint, l’écran passe seul en Repos pour les secondes restantes de la minute ; l’appui au centre est alors sans effet. |
| RM-267 | Fin de minute avec effort inférieur à l’objectif : la minute se ferme, la suivante démarre, et le tour est enregistré en effort partiel (cumul réalisé sur objectif). |
| RM-268 | Guidage sonore EMOM en durée : bips selon l’anneau de la minute (trois dernières secondes) ; signal au passage en Repos. |
| RM-269 | Annonce des tours : voir D-530. Interrupteur « Annonce des tours » du Profil activé par défaut ; annonce ou bip à chaque début de tour, jamais les deux ; objectif de répétitions du tour qui démarre. |
| RM-270 | « Max » : mouvement sans objectif de répétitions, fait jusqu’à l’échec ; le résultat est un nombre de répétitions (D-531). [Terme remplacé le 26/11/2026 par D-607 point 7 : « Max » disparaît au profit du terme unique « À l'échec ».] |
| RM-271 | « Max » est autorisé pour le buy-in de l’AMRAP, pour l’AMRAP à un seul mouvement et pour la cellule « à l’échec » de la Progression ; il est interdit, grisé avec un message court, pour un mouvement d’une boucle de plusieurs mouvements en AMRAP ou en For time, où le tour n’aurait plus de longueur définie. Pas de buy-out en Max. [Remplacé le 26/11/2026 par D-607 point 7 pour l'AMRAP : la Condition d'arrêt se choisit librement, « À l'échec » ou « À l'objectif », l'option n'est plus grisée dans une boucle de plusieurs mouvements ; le terme « Max » disparaît au profit du terme unique « À l'échec ». For time inchangé : toujours à l'objectif, ligne non affichée.] |
| RM-272 | Exécution d’un mouvement en Max : le chronomètre du bloc continue ; Suivant à l’échec. Buy-in : enchaînement avec le bloc, répétitions saisies à la clôture. AMRAP à un seul mouvement : saisie de chaque série au clavier, score cumulé en direct (coin bas droite), ni « +Tour » ni annonce de tour. Progression : saisie des répétitions puis repos ou fin de l’exercice. |

### Planification des créneaux et de leurs contenus — La fréquence d'un contenu : « x fois sur n »

> [Remplacé le 18/11/2026, D-519 : le réglage « x fois sur n » par contenu est remplacé par la grille créneaux × rotation (RM-253 à RM-256). Texte d’origine conservé ci-dessous ; l’invariant « le créneau produit les occurrences, le contenu ne fait que les filtrer » reste valide.]

#### La forme retenue

La fréquence d'un contenu au sein d'un créneau s'exprime **exclusivement** sous la forme :

> **x fois sur n**

Exemples : « à chaque fois », « 1 fois sur 2 », « 2 fois sur 3 ».

#### Pourquoi cette forme, et pas « tous les 2 jours »

Une formulation comme « 2 fois tous les 3 jours » décrit une **périodicité**, qui est l'affaire du créneau. Le contenu, lui, ne connaît pas les jours : il ne voit qu'une suite d'occurrences produites par le créneau, et il en retient certaines.

**Conséquence majeure à documenter : la fréquence d'un contenu n'a pas d'unité.** Changer le créneau de « tous les jours » à « toutes les semaines » ne modifie pas la fréquence du contenu — seule change la nature des occurrences filtrées.

#### Le cas par défaut

Quand x = n, la fréquence s'écrit **« à chaque fois »**, en minuscule. C'est la valeur par défaut d'un contenu ajouté à un créneau.

#### Le réglage : combien, puis lesquelles

L'écran de réglage comporte deux niveaux :

1. **Deux steppers** — le premier pour x, le second pour n — reliés par le mot « fois sur », en corps plus grand que les libellés voisins.
2. **n pastilles numérotées** de 1 à n, dont l'utilisateur sélectionne celles qu'il retient.

Cela rend exprimables des motifs que le seul couple (x, n) ne permettait pas : « la 1re et la 3e sur 3 » (●○●) se distingue de « les deux premières sur 3 » (●●○).

**Règle de réinitialisation :** modifier l'un des deux steppers **remet toutes les pastilles au gris**. Les paramètres définissent le cadre, la sélection le remplit. Il n'y a donc aucune règle de troncature à écrire quand n diminue.

**Nombre de pastilles affichées :** n. Une variante à 2n avec un séparateur visuel (un point) entre les deux cycles a été envisagée comme repli si n est petit ; elle n'est pas retenue pour l'instant.

**Aucun texte explicatif** n'accompagne le réglage. La forme « x fois sur n » et les pastilles se suffisent.

#### Ce que montre la liste

Dans la liste des contenus du créneau, la fréquence s'affiche sous sa **forme générique** — « à chaque fois », « 2 fois sur 3 ». Le motif détaillé (quelles occurrences) n'apparaît que :

- dans la feuille de réglage de la fréquence ;
- dans le calendrier, qui montre les occurrences réelles.

#### Point ouvert à consigner comme tel

Le x du premier stepper et le nombre de pastilles sélectionnées expriment la même information. Deux comportements sont possibles et ne sont pas tranchés :

- le stepper **plafonne** la sélection (on ne peut pas cocher plus de x pastilles) ;
- ou le stepper **se met à jour** quand l'utilisateur coche.

À clarifier avant de finaliser l’implémentation concernée ; aucun choix implicite n’est autorisé.

---

### Planification des créneaux et de leurs contenus — La répétition du créneau

> [Précisé le 18/11/2026, D-520 : ligne Répétition à valeur modifiable sans interrupteur, jours de la semaine pour l’unité semaines seulement, roulettes natives en popover ; voir RM-257.]

#### Un interrupteur, puis une unité

La ligne de section « Répétition » porte à droite un **interrupteur** et, **à côté du titre**, un **chevron de repli**.

- Interrupteur sur **Non** → la section est repliée, rien à régler.
- Interrupteur sur **Oui** → le paramétrage apparaît.

**L'option « Aucune » n'existe plus.** Elle appartenait à un contrôle binaire `Aucune / Périodique` qui est supprimé. C'est désormais l'état de l'interrupteur qui porte l'absence de répétition.

#### L'unité de récurrence

Un **contrôle segmenté à trois éléments** : **Jour · Semaine · Mois**.

Une quatrième unité « Heure » a été étudiée et **écartée pour l'instant**. Raisons à consigner, car elles resserviront :

- elle est la seule unité qui ne borne pas le nombre d'occurrences par jour ;
- la rangée L M M J V S D devient inopérante et appellerait un contrôle d'heures distinct ;
- le volume d'occurrences explose (≈ 1 000 sur trois mois contre 13 en hebdomadaire), ce qui pèse sur le stockage, la vue Jour, le Suivi et le calcul d'appartenance à un programme ;
- un rappel par occurrence dépasse rapidement le plafond de notifications programmables du système ;
- la borne « jusqu'au », qui est une date, ne suffirait plus.

**Alternative identifiée si le besoin revient** (rééducation, mobilisation pluriquotidienne) : ne pas ajouter d'unité, mais permettre **plusieurs heures dans une journée** sur l'unité Jour — « tous les jours à 8 h, 12 h et 16 h ». Ensemble borné, occurrences bornées, et cela reste un filtre, donc compatible avec l'invariant ([L'invariant, qui ne bouge pas](04%20%E2%80%93%20Mod%C3%A8le%20fonctionnel.md#linvariant-qui-ne-bouge-pas)). À défaut, **plusieurs créneaux le même jour** répondent déjà au besoin sans rien changer au modèle.

#### La phrase éditable

La phrase de récurrence se compose sur **deux lignes** :

```
Toutes les
[2]  semaines  [jusqu'au]  [23 août 2026]
```

- **« Toutes les »** est un libellé libre, seul sur sa propre ligne, en **Medium 12**.
- **[2]** est une valeur modifiable (le multiplicateur), en **16**.
- **« semaines »** est un libellé libre accordé à l'unité sélectionnée, en **Medium 12**.
- **[jusqu'au]** est une **valeur modifiable à deux valeurs**, en **16** — voir [`jusqu'au` / `pendant` : un paramètre, pas un mot fixe](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#jusquau--pendant--un-paramètre-pas-un-mot-fixe).
- **[23 août 2026]** est la borne, en **16**.

**Pourquoi deux lignes.** L’exemple mesuré dans le brief — « Toutes les 12 semaines jusqu'au 23 septembre 2026 » — mesure **410 px** au corps des titres de section, pour une largeur utile de **354 px**. Détacher « Toutes les » sur sa propre ligne ramène la ligne porteuse à **352 px**, sur le gabarit de référence. Les autres tailles d’écran et le texte agrandi doivent rester lisibles sans réduire la police. La règle à écrire est donc : *la phrase tient sur une seule ligne porteuse, le préfixe est posé au-dessus*.

#### `jusqu'au` / `pendant` : un paramètre, pas un mot fixe

C'est un point de modèle à documenter explicitement.

> La borne de fin est introduite par un **paramètre à deux valeurs** : **`jusqu'au`** et **`pendant`**.

| valeur | ce que porte la borne | exemple |
|---|---|---|
| `jusqu'au` | une **date** | Toutes les 2 semaines **jusqu'au** 23 août 2026 |
| `pendant` | un **nombre d'unités** | Toutes les 2 semaines **pendant** 12 semaines |

Le même emplacement porte donc deux types de valeur selon le paramètre choisi. La bascule devra assurer une conversion dans les deux sens ; sa formule et ses cas limites restent à spécifier avant développement.

#### Les jours de la semaine

La rangée **L M M J V S D** filtre les occurrences d'une récurrence. Elle n'a de sens que sous l'unité **Semaine**. Son comportement sous les unités Jour et Mois reste à définir : masquée, ou remplacée par un filtre adapté.

#### Accord grammatical

Le préfixe s'accorde à l'unité : « **toutes les** 2 semaines », « **tous les** 3 jours », « **tous les** 2 mois ». Règle déjà consignée, rappelée ici parce que le contrôle segmenté la rend systématique.

---

### Champs et comportements des fonctionnalités — Calendrier

#### Règles liées à la couleur

- Les occurrences affichées dans le calendrier utilisent la couleur de la séance comme repère visuel.
- Une routine ne possède pas de couleur propre.
- La modification de la couleur de la Séance est immédiatement reflétée par toutes les Routines existantes qui lui sont associées, celles-ci héritant de la couleur de la Séance.

### Planifier une Séance ou un Exercice — Règles liées à la couleur

- À contenu unique, la Routine reprend le repère visuel de sa source ; la représentation agrégée de plusieurs contenus reste à préciser : couleur d’Étiquette pour une Séance ; couleur de Catégorie pour un Exercice lorsqu’elle existe.
- Le champ couleur n’est pas affiché dans l’écran de planification.
- La couleur n’est jamais modifiée depuis la planification ; elle provient de la source.

## Suivi et synthèse

### Synthèse, Suivi et historique

| ID | Règle |
| --- | --- |
| RM-078 | Le Ressenti est obligatoire lorsque l’écran de Synthèse est présenté. Il peut être absent après une interruption technique sans passage par la Synthèse. |
| RM-079 | Le Commentaire de Synthèse est facultatif et limité à 200 caractères. |
| RM-080 | `Enregistrer` reste désactivé tant qu’aucun Ressenti n’est sélectionné, puis enregistre la Synthèse et ouvre le Suivi. |
| RM-081 | La cible Formats ajoute l’achèvement fonctionnel incomplet du Death by avec motif/résultat distincts ; son mapping physique reste à qualifier ; sa représentation sera définie dans le chantier Suivi (D-381, D-365). Le Suivi conserve les Exécutions `Terminées`, `Partielles` et `Interrompues`. |
| RM-082 | Les commandes `Vue d’ensemble`, `Filtrer` et `Trier` sont visibles mais désactivées dans le MVP. |
| RM-083 | Chaque Résultat d’Exercice conserve les informations nécessaires à sa restitution, notamment sa position, ses indices de Série et de Tour, son statut et sa durée réelle. Le contexte de cycle doit rester restituable pour une séance D-451 ; le rendu d’exécution et de suivi n’est pas redessiné par ce lot. |
| RM-084 | Toute modification, archivage ou suppression ultérieure de la Séance source est sans effet sur les Instantanés existants. |

### Périmètre fonctionnel du MVP — Suivi

Le Suivi conserve les Exécutions terminées, partielles et interrompues. Chaque Exécution repose sur un instantané immuable de sa source au démarrage afin que l’historique demeure fidèle après une modification, un archivage ou une suppression de la source.

Les commandes `Vue d’ensemble`, `Filtrer` et `Trier` sont visibles mais désactivées dans le MVP ; leurs fonctions sont prévues après le MVP.

### Parcours complémentaire 4 — Consulter le suivi des séances — Points d'attention

- Le Suivi présente uniquement les Exécutions enregistrées ; les occurrences planifiées passées non exécutées n'y apparaissent pas.
- Les informations affichées correspondent toujours à la version de la Séance utilisée lors de son Exécution.
- Une modification ultérieure d'une Séance ou d'une Routine n'altère jamais les informations enregistrées dans le Suivi.
- La structure des données doit permettre d'ajouter ultérieurement une vue détaillée, des tableaux de bord, graphiques et indicateurs de progression sans modifier le modèle métier.
### Historisation

L'application distingue systématiquement la définition d’un contenu et son Exécution réelle.

Chaque Exécution conserve son propre instantané immuable correspondant à son origine. Ainsi :
- une modification d'une source ou d'une Routine n'affecte jamais les Exécutions passées ;
- les données prévues restent distinctes des données réellement exécutées ;
- l'historique demeure fidèle à ce qui s'est réellement déroulé ;
- la suppression définitive d’une `ActivityDefinition` ne supprime jamais les Exécutions d’Exercice historiques.

### Synthèse — séance ou exercice — Statut

Une Exécution terminant normalement son Plan peut être `Terminée` ou `Partielle` ; elle est `Partielle` lorsqu’au moins un Résultat d’Exercice est `Partielle`, une récupération écourtée ne suffisant pas (D-379).

Une Exécution arrêtée volontairement depuis la modale de pause est enregistrée avec le statut `Interrompue`.

### Suivi et historique des séances — Statut d'une exécution

**Portée formats :** les fenêtres EMOM/Death by, la borne AMRAP et la clôture Death by suivent la [section Formats](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#formats-conception). La transition générique et le statut ci-dessous ne les remplacent pas.

Chaque exécution possède un statut.

Le MVP distingue les statuts suivants :

> **Formats :** cette grille antérieure n’encode pas à elle seule l’achèvement incomplet du Death by. Conserver séparément motif, résultat et achèvement selon FMT-38 ; aucun mapping implicite vers Terminée.

|Statut|Description|
|---|---|
|Terminée|Toutes les Exercices ont été terminées normalement et `SESSION_END` a été achevée.|
|Partielle|La séance est arrivée à son terme et au moins un Résultat d’Exercice est `Partielle` ; une récupération écourtée ne suffit pas (D-379).|
|Interrompue|La séance a été arrêtée avant la fin de son exécution.|

Le statut est déterminé automatiquement lors de la fin de la séance.

### Suivi et historique des séances — Conservation des historiques

Les historiques sont conservés indépendamment :

- des modifications apportées à une séance ;
- de la suppression d'une routine ;
- de la suppression d'une séance.

Une exécution enregistrée n'est jamais modifiée automatiquement.

### Suivi et historique des séances — Principes de conception

Le suivi repose sur les principes suivants :

- chaque exécution constitue un enregistrement indépendant ;
- chaque historique est construit à partir d'un instantané immuable ;
- les historiques ne sont jamais modifiés par les évolutions ultérieures des séances ;
- le suivi privilégie une consultation rapide grâce à des cartes à deux lignes, sans déploiement (D-262) ; `Vue d’ensemble`, `Filtrer` et `Trier` restent visibles mais désactivés ;
- les données affichées correspondent toujours à l'état exact de la séance au moment de son exécution.

### Synthèse de séance — Règles fonctionnelles
| Règle               | Description                                                                      |
| ------------------- | -------------------------------------------------------------------------------- |
| Durée affichée      | Toujours la durée réellement exécutée.                                           |
| Tours / Cycles      | Non affichés dans le MVP.                                                        |
| Exercices partiellement réalisées | Affichées uniquement si leur nombre est supérieur à zéro ; `Partielle` reste le terme métier. |                        |
| Ressenti            | Obligatoire dès lors que la Synthèse est présentée ; peut être absent après une interruption technique sans Synthèse.                                            |
| Commentaire         | Facultatif, **200 caractères maximum**.                                                                      |
| Validation          | Le bouton **Enregistrer** reste désactivé tant qu'aucun ressenti n'est sélectionné. |
| Navigation          | Appui sur **Enregistrer** → écran **Suivi**.                                        |
| Sauvegarde          | Le ressenti et le commentaire sont enregistrés avec la séance.                   |
| Séance interrompue  | Même écran, avec un statut et une icône adaptés.                                 |
### Suivi - Séances — Règle fonctionnelle liée à la couleur

La couleur affichée dans le Suivi est celle enregistrée dans l’instantané de l’exécution. Une modification ultérieure de la couleur de la séance ne modifie pas les exécutions passées.

## Profil et préférences

### Préférences, sons, voix et vibrations

| ID | Règle |
| --- | --- |
| RM-085 | Les Préférences MVP sont Annonces vocales, sons et vibrations par événement, Compte à rebours initial, Fin de séance et Notifications, ainsi que les valeurs par défaut Pause entre les côtés, Compte à rebours d’un exercice, Fin d’exercice et Récupération après exercice (D-240). |
| RM-086 | Les Préférences sont sauvegardées immédiatement. |
| RM-087 | Le Profil propose six interrupteurs d’annonce et, pour neuf événements, un choix de son et un interrupteur de vibration. Chaque réglage est indépendant. La liste de chaque son inclut « Aucun », qui désactive uniquement ce son. La validation depuis la Composition porte uniquement sur la séance en cours.  [Complété le 18/11/2026, D-530 : sept interrupteurs d’annonce avec « Annonce des tours ».] |
| RM-088 | La voix utilisée est celle du système et son volume dépend du téléphone. |
| RM-089 | La valeur initiale des vibrations par événement est activée. |
| RM-090 | Le feedback haptique léger émis à chaque changement effectif de valeur d’une roulette est systématique dans le MVP et indépendant des vibrations par événement. |

### Profil — Règles fonctionnelles

| Règle                    | Description                                                                                                                              |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Sauvegarde               | Toute modification est enregistrée immédiatement.                                                                                        |
| Paramètres par défaut    | Les valeurs définies ici sont utilisées lors de la création d'une nouvelle séance.                                                       |
| Surcharge                | Une séance peut remplacer les valeurs par défaut (compte à rebours initial et fin de séance).                                            |
| Sons                     | Permet de choisir un son pour chacun des neuf événements.                                                                                                |
| Annonces vocales         | Un interrupteur pour chacune des six annonces.                                                                            |
| Vibration                | Active ou désactive la vibration de chaque événement. Ce réglage n'affecte pas le feedback haptique des roulettes numériques.     |
| Compte à rebours initial | Définit la durée proposée par défaut lors de la création d'une nouvelle séance. Une valeur de 0 s rend la phase instantanée sans la supprimer de la structure. |
| Fin de séance            | Définit la durée proposée par défaut lors de la création d'une nouvelle séance. Une valeur de 0 s rend la phase instantanée sans la supprimer de la structure.            |
| Langue du MVP            | Le MVP est disponible uniquement en français. [Remplacé le 23/11/2026 : multilingue engagé — « Gestion des langues » (chapitre 07).] Tous les textes utilisateur, pluriels, variables, formats locaux, notifications et libellés d’accessibilité utilisent des clés de traduction centralisées afin de permettre l’ajout d’autres langues sans modifier les composants. |
| Voix                     | La voix utilisée est toujours celle du système d'exploitation. Aucun choix de voix n'est proposé dans le MVP. La langue de synthèse vocale pourra être sélectionnable lors d'une évolution multilingue. [Remplacé le 23/11/2026 par « Gestion des langues — décisions de Hermann du 23/11/2026 » (chapitre 07) : la langue de la voix est celle de l'interface, sans réglage séparé.] |
| Volume                   | Le volume des annonces dépend exclusivement du réglage du téléphone.                                                                     |
| Notifications            | Active ou désactive les rappels locaux des Séances planifiées, sous réserve de l’autorisation accordée par le système d’exploitation. |
| Profil                   | Les informations personnelles n'ont aucune incidence sur les séances existantes.                                                         |
| Retour                   | Quitter l'écran ne demande aucune confirmation, les modifications étant enregistrées automatiquement.                                    |

## Référentiels

### Contrat d’affichage commun aux écrans du MVP — Gestion des référentiels dans les modales de sélection

Les modales `Étiquettes`, `Catégorie` et `Zones corporelles` utilisent la même règle de gestion :

- appui court sur une option : sélectionner ou désélectionner selon le contexte ;
- appui long sur une option : ne pas modifier sa sélection et ouvrir le dialogue `Modifier` / `Supprimer` (D-259, D-354) ; `Supprimer` ouvre la confirmation de suppression ;
- toutes les options sont supprimables, y compris celles fournies initialement par KODJO ;
- la modale de confirmation affiche le nom de l’option et propose `Annuler` à gauche et `Supprimer` à droite dans le ton destructif ;
- si l’option est utilisée, le message indique qu’elle disparaît des nouveaux choix mais reste attachée aux objets existants, avec son nom et sa dernière couleur éventuelle ; l’historique reste inchangé ;
- `Annuler` ferme la confirmation et restitue la modale de sélection sans changement ;
- `Supprimer` retire la valeur des nouveaux choix, conserve les affectations existantes ainsi que son nom et sa dernière couleur, puis restitue la modale de sélection actualisée ;
- aucune restauration automatique d’une valeur initiale supprimée n’est effectuée.

### Créer ou modifier un exercice — Sélections, créations de référentiels et confirmation d’abandon

Catégorie marquée au toucher puis confirmée par ✓ ; ✕ conserve la Catégorie précédente (D-343, 12/10, remplace pour la Catégorie la validation au toucher de D-222) [Catégorie : remplacé le 24/12/2026 (Hermann) — le toucher choisit et ferme, sans coche ; voir registre, « Fiche Mouvement et choix de la catégorie — 24/12/2026 ».] ; Zones multiples avec✓. Création avec clavier et suppression avec confirmation préservent le brouillon d’Exercice. Abandon Annuler conserve le formulaire ; Confirmer le quitte sans sauvegarder.

#### Ajouter un exercice — Catégories

[Source Figma — `8328:35810`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-35810)

![Ajouter un exercice — Catégories](images/niveaux-2026-10-25/8328-35810.png)

#### Ajouter un exercice — Catégorie — Appui long — Confirmation suppression

[Source Figma — `8328:35932`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-35932)

![Ajouter un exercice — Catégorie — Appui long — Confirmation suppression](images/niveaux-2026-10-25/8328-35932.png)

#### Ajouter un exercice — Nouvelle catégorie

[Source Figma — `8328:36056`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-36056)

![Ajouter un exercice — Nouvelle catégorie](images/niveaux-2026-10-25/8328-36056.png)

#### Ajouter un exercice — Zones corporelles

[Source Figma — `8328:36348`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-36348)

![Ajouter un exercice — Zones corporelles](images/niveaux-2026-10-25/8328-36348.png)

#### Ajouter un exercice — Zones corporelles — Appui long — Confirmation suppression

[Source Figma — `8328:36441`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-36441)

![Ajouter un exercice — Zones corporelles — Appui long — Confirmation suppression](images/niveaux-2026-10-25/8328-36441.png)

#### Ajouter un exercice — Nouvelle zone corporelle

[Source Figma — `8328:36536`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-36536)

![Ajouter un exercice — Nouvelle zone corporelle](images/niveaux-2026-10-25/8328-36536.png)

#### Création exercice — Abandon (confirmation)

[Source Figma — `8328:36781`](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=8328-36781)

![Création exercice — Abandon (confirmation)](images/niveaux-2026-10-25/8328-36781.png)

### Règles communes aux sélections et réglages

#### Supprimer une valeur de référentiel
Cette famille de modales est ouverte par l’action `Supprimer` du dialogue d’appui long (`Modifier` / `Supprimer`, D-259, D-354) sur une option dans les sélecteurs `Étiquettes`, `Catégorie` ou `Zones corporelles`.

Références Figma :
- Étiquette : `4861:6145 — Composition séance — Étiquettes — Appui long — Confirmation suppression` ;
- Catégorie : `4861:6259 — Ajouter un exercice — Catégorie — Appui long — Confirmation suppression` ;
- Zone corporelle : `4861:6348 — Ajouter un exercice — Zones corporelles — Appui long — Confirmation suppression`.

Le dialogue utilise la variante destructive à deux actions de `Overlay / Decision Dialog`. Le titre reprend la valeur concernée sous la forme `Supprimer « {nom} » ?`. Le message précise, lorsque la valeur est utilisée, qu’elle disparaît des nouveaux choix mais reste attachée aux objets existants, avec son nom et sa dernière couleur éventuelle ; l’historique reste inchangé.

Actions :
- `Annuler` : ferme la confirmation sans modifier le référentiel ni la sélection ;
- `Supprimer` : retire la valeur des nouveaux choix et conserve ses affectations existantes, son nom et sa dernière couleur, puis restitue la modale de sélection actualisée.

Cette règle s’applique aux valeurs initiales comme aux valeurs créées ensuite par l’utilisateur.

#### Contrôles à roulette – Compte à rebours et fins
Les anciennes modales basses de durée restent des références historiques. Dans la feuille ([Feuille et contrôles](13%20%E2%80%93%20Contrats%20d%E2%80%99%C3%A9cran.md#feuille-et-contrôles)), les roulettes s’ouvrent inline sous la ligne active ; dans le Profil, les durées utilisent les steppers validés. Les autres contextes suivent leur contrat propre. Les entiers simples `Nombre de Séries` et `Nombre de Tours` utilisent des steppers inline conformément à D-219 ; la cible `Nombre de répétitions` utilise une roulette native à une colonne, 1 à 100, avec « Aucune répétition, à l’échec » en tête dans une cellule de séries variables seulement (décision PRE-4 Q8 du 16/10, D-385 ; retirée en séries identiques par D-418). Les sélections d’objets utilisent leurs modales dédiées.

Dans le Profil, les contrôles `Compte à rebours initial`, `Fin de séance`, `Compte à rebours d’exercice` (ancien nœud `4179:9550`, historique supprimé ; le contrôle fonctionnel reste prescrit) et `Fin d’exercice` (ancien nœud `4179:9556`, historique supprimé ; le contrôle fonctionnel reste prescrit) servent de préférences proposées à la création de nouveaux contenus. Ces valeurs suivent la validation des contrôles du Profil (CE-UI-07), sans importer la confirmation des anciennes roulettes.

Les valeurs initiales de l’application sont `10 s` pour le Compte à rebours initial et `5 s` pour la Fin de séance. Une durée de `0 s`, lorsqu’elle est choisie par l’utilisateur, rend la phase instantanée sans supprimer l’élément structurel.

### Exercice — Gestion commune des référentiels de classification

Dans les modales de sélection `Étiquettes`, `Catégorie` et `Zones corporelles`, en sélection simple (Catégorie, Étiquette), un appui court marque la valeur sans fermer et ✓ confirme puis ferme (D-343, D-355) [Catégorie : remplacé le 24/12/2026 (Hermann) — le toucher choisit et ferme, sans coche ; voir registre, « Fiche Mouvement et choix de la catégorie — 24/12/2026 ».] ; il sélectionne/désélectionne une option dans une sélection multiple (D-222). Un appui long ouvre, sans modifier la sélection, le dialogue `Modifier` / `Supprimer` (D-259, D-354) ; `Supprimer` ouvre une confirmation destructrice. Toutes les valeurs, initiales comme ajoutées ensuite, sont supprimables. Après confirmation, la valeur est retirée des choix futurs mais ses affectations existantes sont conservées ; les Instantanés et Exécutions historiques restent inchangés. La modale de sélection reste ouverte et reflète immédiatement la suppression.

## Calculs transverses

### Calculs et progression

| ID | Règle |
| --- | --- |
| RM-071 | Hors règles propres des formats (RM-FMT-20–27 et RM-FMT-33–38), La Durée estimée d’exécution agrège les étapes contributives du Plan développé complet, Compte à rebours initial et Fin de séance compris. Les durées d’occurrence appliquent chapitre 08, paramètres d’exercice : R positive remplace uniquement la dernière PN ; aucune Pause, Pause entre les côtés ou Récupération n’est comptée deux fois. Les Compte à rebours/Fin propres des Exercices sont toujours exclus du plan de Séance, du total prévu et de la pondération de progression ; aucune option ne les réactive. L’incertitude suit RM-072. |
| RM-072 | Hors règles propres des formats (RM-FMT-20–27 et RM-FMT-33–38), Exercice : exact en Durée, ≈ en Répétitions avec bip, omitted en Répétitions sans bip et À l’échec. Séance : exact si tout exact, ≈ avec estimation sans inconnu, ≥ avec travail inconnu. [Résultats temporels et agrégation du circuit](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#résultats-temporels-et-agrégation-du-circuit) gouverne calculs et périmètres. |
| RM-073 | Le temps total écoulé et la Durée réelle excluent uniquement les Pauses manuelles déclenchées par l’utilisateur. Ils incluent le Compte à rebours initial, les Exercices, les Pauses entre Séries, `SIDE_RECOVERY`, `POST_ACTIVITY_RECOVERY` et la Fin de séance. |
| RM-074 | Le Nombre d’Exercices de la Composition compte les Exercices définies par l’utilisateur une seule fois, sans développer Séries ni Tours et sans compter les Pauses ou les deux types de récupération. |
| RM-075 | Hors règles propres des formats (RM-FMT-20–27 et RM-FMT-33–38), Le Nombre total d’Exercices à exécuter compte les occurrences d’Exercice du plan développé après Séries et Tours, mais ne compte pas `SERIES_PAUSE`, `SIDE_RECOVERY`, `POST_ACTIVITY_RECOVERY`, le Compte à rebours initial ni la Fin de séance comme Exercices. |
| RM-076 | Le Nombre d’Exercices exécutés correspond aux Résultats d’Exercice créés. Un Exercice `Partielle` compte ; un Exercice jamais atteinte ne compte pas. |
| RM-077 | Pour les plans finis à compte borné hors fenêtres de formats, le calcul porte sur le plan développé et conserve la piste existante. M compte les étapes contributives ; R compte toutes les Séries à cible À l’échec et les Séries Répétitions chiffrées sans cadence ; T somme les durées des phases chronométrées positives et les Ri×Ci des Séries Répétitions à cible chiffrée cadencées. Chaque Série sans durée déterminable pèse 1/M ; chaque étape temporelle de durée d pèse(1−R/M)×d/T. Sans R, poids d/T ; sans T, poids 1/M. Phases 0 s, Pause manuelle et attente de point n’ont aucun poids. Les non-cadencées/À l’échec acquièrent leur part à Suivant ; les Répétitions chiffrées avec bip progressent continûment, Suivant acquiert leur reste. À fin nominale, part de Série 100% mais Série active. Pause abandonne la fraction d’intervalle pour la progression, conserve le temps réel ; reprise sur intervalle complet. Aucun100% global publié avant finalisation du plan. Poids figés au départ ; reset remet à zéro son périmètre seulement. Aucun nouveau composant de progression par Série. |
| RM-159 | La Durée synthétique du Catalogue porte sur la durée intrinsèque des Exercices, incluant `sideRecoverySeconds` éventuel. Dans la Composition/Séance, il utilise les durées d’occurrence avec récupération explicite (To=T−PN+R si R>0, sinon To=T pour un travail calculable), puis développe les Tours sans ajouter R une seconde fois ; il exclut toujours le Compte à rebours initial et la Fin de séance. Exprimée en secondes dans le Domaine, elle est affichée en minutes et secondes, sans arrondi à la minute supérieure, selon le [format d'affichage des durées](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#phrases) (D-391). Un total partiel (≥) sur les cartes Catalogue et Composition est affiché en minutes et secondes, sans arrondi : « ≥ 1 min 45 s » pour 105 s (décision PRE-4 Q20 du 16/10, D-385). Elle est distincte de la Durée estimée d’exécution définie par RM-071.  [Remplacé le 06/11/2026 pour la Composition uniquement — D-511 à D-513 : carte 72 pt, photo à 4/rayon 8 ; niveau en ligne 1, prescription en ligne 2 sans chronomètre, récupération conditionnelle en ligne 3 ; chevron de Circuit avant le nom ; placement réservé aux Points d’arrêt. Voir la spec Catalogues, cartes et modales du 06/11 §11.] |
| RM-125 | Hors règles propres des formats (RM-FMT-20–27 et RM-FMT-33–38), la fin du dernier Exercice déclenche `SESSION_END`. La clôture, l’enregistrement et la détermination du statut interviennent après son achèvement. Une durée de `0 s` l’achève immédiatement ; tout arrêt antérieur, y compris pendant cette phase, produit le statut `Interrompue`. L’écran suivant est la fin minimale dans T04, puis la Synthèse dans la tranche qui la livre. |
| RM-126 | Hors règles propres des formats (RM-FMT-20–27 et RM-FMT-33–38), La barre de progression couvre le Plan d’Exécution complet et inclut `INITIAL_COUNTDOWN` et `SESSION_END`. Elle atteint `100 %` uniquement à l’achèvement de `SESSION_END`. Dans T04, les étapes chronométrées sont pondérées proportionnellement à leur durée planifiée ; les occurrences à cible À l’échec (les deux modes), ou Répétitions chiffrées sans cadence acquièrent leur part avec Suivant ; les Répétitions chiffrées cadencées suivent la progression temporelle RM-077 sans fin automatique. Les Pauses manuelles sont exclues de l’avancement. |
| RM-127 | T04 accepte les Exercices en Durée ou Répétitions, avec cible chiffrée ou À l’échec par série, les Séries multiples, les Tours multiples et les passages bilatéraux. Elle refuse avant toute écriture uniquement un Plan invalide ou impossible à développer. |
| RM-128 | Dans T04, Sons et Annonces vocales sont activés par défaut. Aucun réglage utilisateur ni aucune préférence correspondante ne sont lus ou persistés par cette tranche ; la configuration depuis le Profil est hors T04. |

<a id="calculs-durees"></a>
### Calculs des durées et ordre des phases

#### Ordres d’exécution et pauses

La section [Calcul, pauses et périmètres](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#calcul-pauses-et-périmètres) définit la succession des phases. Sans côté : S1→P1→S2→P2→S3→P3. Par côté : côté 1 : S1→P1→S2→P2→S3→PN, puis PC, puis côté 2 : S1→P1→S2→P2→S3→P3. Par paire : série 1 au côté 1→PC→série 1 au côté 2→P1, puis série 2 au côté 1→PC→série 2 au côté 2→P2, puis série 3 au côté 1→PC→série 3 au côté 2→P3. Le côté 1 est celui par lequel l’utilisateur commence (RM-243, D-407).

Pause terminale incluse, même avec une seule Série. À la frontière des deux côtés successifs, PN du premier côté puis PC restent exécutées selon la règle déjà validée. Par paire, Pi après chaque paire, dernière comprise et PC à l’intérieur de chaque paire. N=1 est normalisé par côté. Compte à rebours/Fin propres joués une fois pour l’Exercice complet en exécution autonome uniquement. Dans une Séance, ils ne sont jamais exécutés : seuls ceux de la Séance s’appliquent, sans booléen. Récupération explicite après l’occurrence seulement ; aucune en direct. Phases nulles franchies de façon idempotente.

#### Durées, affichage et inversion

N=Séries par côté ; Ti=travail calculable de la Série ; Pi=Pause configurée ; PC=Pause de changement de côté ; R=Récupération de l’occurrence. Durée : Ti=cible ; Répétitions avec bip b>0 : Ti=Ri×b. Sans bip en Répétitions et en À l’échec : total propre omitted.

| Configuration | Total intrinsèque calculable | Uniforme |
|---|---|---|
| Unilatéral | Σ(Ti+Pi) | N×(d+p) |
| Un côté après l’autre | 2Σ(Ti+Pi)+PC | 2N×(d+p)+PC |
| Les deux côtés à chaque série, N≥2 | 2ΣTi+ΣPi+N×PC | N×(2d+p+PC) |

Occurrence calculable To=T−PN+R si R>0 ; sinon To=T. R remplace uniquement la toute dernière Pause et n’est pas ajouté deux fois. Les totaux de Séance développent les Tours et les phases réellement prévues. Même si le total d’Exercice est omitted, ses pauses connues contribuent au total partiel de Séance selon chapitre 10, résultats temporels. Périmètres Catalogue/Composition/plan complet inchangés ; Compte à rebours et Fin propres restent exclus du total intrinsèque ; ils sont inclus une fois dans le plan autonome de l’Exercice, jamais dans le plan de Séance. Seuls le Compte à rebours initial et la Fin de séance appartiennent au plan complet SESSION. Temps réalisé jamais réécrit.

Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. Séance : exact si tout exact, ≈ si au moins une estimation et aucun inconnu, ≥ si au moins un inconnu. Erreur de cible : validation distincte, aucune fausse valeur. Une Copie en Séance dont une Cible ancienne est à renseigner contribue au total de Séance par son travail connu et ses Pauses, comme un mélange avec échec, et le total de Séance est partiel (≥) : pour 30 s, —, 45 s et des Pauses de 10 s, 30 + 45 + 30 = 105 s (décision PRE-4 Q30 du 16/10, D-385). Cette Copie n’affiche elle-même aucun total (Q30) ; dans la feuille Paramètres, la ligne Durée de l’exercice (D-409) est affichée avec « — » (D-384).

**Inversion réservée à Durée uniforme avec nombre de séries libre.** Sous compte hérité d’un circuit à séries alternées, le total calculé est en lecture seule : aucune inversion ni ajustement implicite de la cible. N dans 1..99 au plus proche, égalité vers le haut. Candidats : unilatéral arrondi(Tv/(d+p)) ; succession des côtés arrondi((Tv−PC)/(2(d+p))) ; par paire arrondi(Tv/(2d+p+PC)). Comparer les candidats réalisables et N=1 calculé avec l’ordre normalisé par côté ; retenir le total le plus proche, égalité N le plus grand. Les bornes du sélecteur suivent les extrêmes réalisables. Si T(N)≠Tv : « Durée ajustée à {T(N)} pour respecter un nombre entier de séries. » Sinon aucun message. [Remplacé le 09/11/2026 — D-515 (Hermann, recette PRE-10, d5) : une Durée de l’exercice saisie qui ne correspond à aucun nombre entier de séries n’est plus ajustée automatiquement ; une alerte native « Arrondir la durée de l’exercice ? » propose « Arrondir à » la durée réalisable inférieure ou supérieure, et le choix s’applique sans message d’ajustement.] Le message porte « Annuler » dans un cadre plus clair que son fond : Annuler restaure les valeurs précédant l’ajustement ; toucher le reste du message le ferme sans annuler . Présentation d’Annuler : capsule sans contour, blanc transparent à 90 %, demi-cercles, marges droite/haut/bas égales . Total variable et Répétitions non éditable.

#### Scénarios de recette normative

| Cas | Paramètres | Résultat courant |
|---|---|---|
| A | Unilatéral ; cibles 30/45/60 s ; Pauses 10/20/30 s | 135+10+20+30=195 s =3 min 15 s |
| B | A avec R120 s | 195−30+120=285 s =4 min 45 s |
| C | A par côté ; PC15 s | 270+120+15=405 s =6 min 45 s |
| D | A par paire ; PC15 s | 270+60+45=375 s =6 min 15 s |
| E | Répétitions 12/10/8 ; bip 0 ; Pauses 30/45/60 s | omitted, aucune durée d’Exercice ; 135 s de pauses connues dans le plan |
| F | À l’échec ; bip 0 ou 4 ; Pauses 30/45/60 s | omitted, même avec bip |
| Uniforme | N3,d90 s,p15 s | 270+45=315 s =5 min 15 s |
| Bilatéral | N3,d90 s,p15 s,PC10 s | Par côté 640 s ; par paire 615 s |
| N1 bilatéral | d90 s,p15 s,PC10 s | Ordre par côté,220 s ; R30 s →235 s |
| Douze séries | Total travail 390 s,Pause 10 s | 390+12×10=510 s =8 min 30 s |
| Répétitions avec bip | N4,Ri15,b4 s,p15 s | 240+60=300 s ; ≈5 min |
| Durée avec bip | N4,Ti60 s,b4 s,p15 s | 300 s exact ; bip sans effet sur total |
| Une Série unilatérale | Ti30 s,p15 s | 45 s, dont 15 s de pause après chaque série |

Tester les deux Ordres des côtés (D-406), p0/PC0 sans repli, R0/positive, N1/99, bascules/annulation/restauration, nouvelle dernière ligne après déplacement, copie et snapshot. Inversion et résultats dérivés de la spécification, pas des exemples Figma ni d’Excel.

<a id="resultats-temporels"></a>
### Résultats temporels et agrégation du circuit

#### Résultats de durée

| Périmètre | Mode / contenu | Bip | Retour | Rendu |
|---|---|---|---|---|
| Exercice | Durée, toutes cibles chiffrées | 0 ou positif | exact | Valeur sans symbole |
| Exercice | Répétitions | 0 | omitted | Ligne absente |
| Exercice | Répétitions, toutes cibles chiffrées | positif | estimated | ≈ valeur |
| Exercice | Toutes cibles À l’échec, les deux modes | 0 ou positif | omitted | Ligne absente |
| Exercice | Mélange chiffré/échec, Durée ou Répétitions avec bip | Selon mode | lowerBound | ≥ travail connu/estimable + pauses prévues |
| Séance | Tous les exercices exacts | Selon exercices | exact | Valeur sans symbole |
| Séance | Au moins une estimation, aucun exercice sans durée | Selon exercices | estimated | ≈ somme |
| Séance | Au moins un exercice sans durée | Selon exercices | lowerBound | ≥ contributions connues |

Les pauses chronométrées changent le montant, jamais la nature. ≥ est autorisé pour un Exercice mixte calculable ; il prime sur ≈. Toutes cibles À l’échec ou Répétitions sans bip restent omitted, même avec pauses ou récupération. omitted signifie absence de ligne, de valeur, de zéro et de tiret. Une erreur de saisie est un état de validation séparé : elle ne devient pas un cinquième résultat temporel valide. En Répétitions sans bip, la ligne reste absente même si une cible est incomplète ; l’erreur reste portée par la cible et interdit ✓. Une cible À l’échec explicitement sélectionnée est valide sans nombre.

Une durée réelle réalisée reste réelle, sans symbole prévisionnel ni réécriture de l’historique. La redondance rédactionnelle d’un total Durée à une seule Série reste distincte du résultat exact calculé.

#### Calcul, pauses et périmètres

Pour une Série i : Durée chiffrée → Ti=durée prescrite ; Répétitions chiffrées avec bip b>0 → Ti=Ri×b ; Répétitions sans bip et À l’échec → durée de travail inconnue. Aucune estimation forfaitaire de répétition n’est utilisée.

Le total intrinsèque exclut Compte à rebours et Fin d’exercice. **Pause après chaque série**, dernière comprise, même avec N=1 et même avec une Pause entre les côtés. Pi=0 ne crée pas de phase positive. Cette clarification explicite du propriétaire remplace les passages contraires du prompt précédent.

| Configuration | Total intrinsèque, si travail calculable | Succession N=3 |
|---|---|---|
| Unilatéral | Σ(Ti+Pi) | S1→P1→S2→P2→S3→P3 |
| Un côté après l’autre | 2Σ(Ti+Pi)+PC | côté 1 : S1→P1→S2→P2→S3→P3, puis PC, puis côté 2 : S1→P1→S2→P2→S3→P3 |
| Les deux côtés à chaque série, N≥2 | 2ΣTi+ΣPi+N×PC | série 1 au côté 1→PC→série 1 au côté 2→P1, puis série 2 au côté 1→PC→série 2 au côté 2→P2, puis série 3 au côté 1→PC→série 3 au côté 2→P3 |

N reste par côté. Au changement de côté en ordre successif, PN et PC se cumulent, même si PC>0. En ordre par paire, Pi suit la paire complète ; aucune PC supplémentaire au retour au premier côté. N=1 est normalisé Un côté après l’autre : T=2(d+p)+PC. PC=0 ne supprime ni ne remplace Pi.

Une Récupération positive explicite de Séance qui suit l’Exercice remplace **uniquement sa toute dernière Pause** : To=T−PN+R. Sans récupération positive : To=T. R=0 ne produit pas de phase et ne supprime pas PN. La Pause du premier côté reste intacte. En direct, aucune Récupération contextuelle : PN reste exécutée. Déplacement des Séries : déterminer la nouvelle dernière ligne avant substitution. Développer les Tours avant sommation ; ne jamais ajouter R une seconde fois. Retirer une récupération rétablit la dernière Pause configurée.

Pour une Séance avec travail inconnu, sommer les phases chronométrées réellement prévues et les travaux estimables, une seule fois ; le travail inconnu n’ajoute aucun montant inventé mais impose lowerBound. Les pauses prévues d’un Exercice dont le total propre est omitted contribuent à cette somme. Une estimation cadencée reste incluse dans les contributions connues : ≥ exprime ici un total prévisionnel partiel, pas une garantie mathématique sur le temps réel si l’utilisateur accélère ou abrège. Ne pas présenter cette estimation comme une mesure.

**Clarification du 12/10/2026 — D-214 :** Dans une Séance, les Compte à rebours d’exercice et Fin d’exercice ne sont jamais exécutés ; seuls le Compte à rebours initial et la Fin de séance s’appliquent, une fois, par substitution. Aucun booléen ni contrôle d’activation n’existe à cet effet. Les valeurs propres restent conservées pour l’exécution de l’Exercice seul. Ces phases propres ne contribuent donc ni au total prévu ni à la progression d’une Séance.

Les métriques Catalogue/Composition conservent leur périmètre de phases structurelles ; le plan complet inclut Compte à rebours/Fin quand applicables. L’omission du total d’Exercice ne supprime ni ses phases, ni ses données, ni leur exécution.

Exemple normatif : 4×15×4+4×15=300 s, soit ≈5 min. Il est justifié par la règle explicite du propriétaire, pas seulement par le texte de la capture. Pour les cibles mixtes : agrégation partielle également à l’Exercice mixte calculable.

#### Extension normative — niveau Circuit

Le Circuit produit exact si tout le travail est exact ; estimated si au moins une estimation et aucun travail inconnu ; lowerBound si au moins un travail inconnu. Répétitions chiffrées avec Bip>0 : estimées ; Répétitions avec Bip 0 ou toute cible À l’échec : travail inconnu. Les pauses et travaux estimables contribuent même si le total propre de l’exercice est omitted. Symbole préfixé au montant de l’en-tête : ≈ ou ≥, aucun symbole en exact. La durée affichée du Circuit est une estimation : au-delà de 3 minutes, elle est arrondie à la minute la plus proche (D-442) ; le calcul lui-même est inchangé. Le complément du 28/10 remplace le masquage de D-443 : durée affichée à droite dans l’en-tête ; calcul inchangé.

Développer d’abord la nature du circuit. En circuit à séries alternées, un passage bilatéral calculable vaut 2Ti+PC+Pi, ou 2Ti+PC+R si R>0 le suit. Pas de Pi avant PC. Cette règle contextuelle unique s’applique aussi à un circuit de compte 1 ; elle ne réécrit pas le réglage propre ni les formules de l’exercice autonome/circuit à séries groupées. Unilatéral : Ti+Pi, ou Ti+R si R>0. Sommer les passages une seule fois. Attentes de points exclues du prévu. Tests normatifs : Ti30,Pi10,PC5 → passage bilatéral 75 s ; R20 →85 s. Trois passages identiques →225 s, ou 255 s avec R20 à chaque passage. PC0 ne supprime pas Pi.

<a id="formats-raccordement"></a>

### Composition d'une séance — Estimation

À chaque modification, l'application recalcule automatiquement :

- la **durée estimée d’exécution** ;
- la **durée synthétique des Exercices** ;
- le **nombre d'Exercices de la Composition**.

#### Durée estimée d’exécution

La durée estimée d’exécution correspond à la somme de toutes les durées déterminables de l'Exécution complète construite à partir de la Composition. Elle est utilisée sur l’écran d’Exécution.

Le calcul tient compte :

- du Compte à rebours initial et de la Fin de séance ;
- de toutes les occurrences d'Exercices chronométrés ;
- des Pauses entre Séries effectivement insérées dans le plan ;
- de `sideRecoverySeconds` dans la durée intrinsèque de chaque Exercice bilatéral ;
- de `postActivityRecoverySeconds` après chaque occurrence de Séance, répété avec l’occurrence lorsqu’elle appartient au Circuit, à chaque Tour ;
- des Séries ;
- des Tours du Circuit ;
- des répétitions du Cycle ;
- de la position structurelle de chaque Exercice dans la Séance.

Durée : exact si toutes les cibles sont chiffrées ; Répétitions avec phases (R × durée du motif) ou, sans phases, avec bip : ≈ si toutes les cibles sont chiffrées. Mélange chiffré/échec calculable : ≥ au niveau Exercice, prioritaire sur ≈, somme du travail connu ou estimable et des pauses prévues. Répétitions sans bip ni phases, ou toutes les cibles À l’échec : aucun total d’Exercice (omitted). Séance/Circuit : agrégation des contributions connues du plan, ≥ si travail inconnu. Travail + pause après chaque série, dernière comprise ; seule la dernière Pause est remplacée par la Récupération positive qui suit. Compte à rebours/Fin exclus du total intrinsèque. Aucun calcul issu de Figma ou d’Excel.

#### Durée synthétique des Exercices

La durée synthétique des Exercices est affichée sur les cartes du Catalogue ; le total affiché sous le titre du Circuit dans la Composition concerne exclusivement ce Circuit (D-382 ; affichage rétabli par le complément du 28/10 après le retrait de D-443). Elle applique les règles de développement des Séries, Pauses entre Séries et, pour un Exercice bilatéral, de `sideRecoverySeconds`. Dans une Composition, la durée de Séance ajoute également les `postActivityRecoverySeconds` des occurrences selon leur développement dans le Circuit. Elle exclut toujours le Compte à rebours initial et la Fin de séance. Sur les cartes Catalogue et Composition, les durées exactes et estimées sont affichées en minutes et secondes, sans arrondi à la minute supérieure, selon le [format d'affichage des durées](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#phrases) ; les règles des durées partielles `≥` sont conservées (D-391). La durée affichée sous le titre du Circuit suit D-442 : au-delà de 3 minutes, elle est arrondie à la minute la plus proche (masquée par D-443 puis rétablie par le complément du 28/10 ; l’arrondi du circuit demeure celui déjà défini, celui du cycle reste à préciser). Depuis D-443, la durée totale de la Séance affichée dans la zone de contexte de la Composition est une estimation arrondie aux 15 secondes les plus proches, précédée de « ≈ » ou de « ≥ » selon les Exercices qui la composent, avec la même règle de choix du préfixe que l’estimation de durée existante ; le calcul est inchangé. [Remplacé le 06/11/2026 pour la Composition uniquement — D-511 à D-513 : carte 72 pt, photo à 4/rayon 8 ; niveau en ligne 1, prescription en ligne 2 sans chronomètre, récupération conditionnelle en ligne 3 ; chevron de Circuit avant le nom ; placement réservé aux Points d’arrêt. Voir la spec Catalogues, cartes et modales du 06/11 §11.]

*Texte identique à celui de la section [« Durée estimée d’exécution »](#durée-estimée-dexécution) ; il n’est pas recopié ici.*

#### Nombre d'Exercices de la Composition

Le nombre d'Exercices de la Composition correspond au nombre de cartes d’Exercice explicitement définies dans la Composition.

Il :

- ne tient pas compte des répétitions liées aux Séries, Tours ou Cycles ;
- ne comptabilise ni les Pauses entre Séries ni les phases de récupération comme Exercices.

Ces informations sont affichées en temps réel.

### Phrase de synthèse des paramètres — Format d'affichage des durées

Une durée x, en secondes, s'écrit :

| Cas | Format | Exemple |
|---|---|---|
| x = 0 | `0 s` | 0 s |
| x < 60 | `{x} s` | 15 s |
| x multiple de 60 | `{x/60} min` | 1 min |
| autre | `{minutes} min {secondes} s` | 1 min 30 s |

[Remplacé le 08/11/2026 au soir — Hermann : « Et tu dois encore modifier le format des durées. » ; « Partout veut bien dire partout » ; « Il y a les heures aussi » ; « 75 minutes doit s’afficher 1h 15´ ». Toute durée affichée, dans toute l'application (phrase de synthèse comprise), s'écrit : x < 60 → `{x}″` (0″, 15″) ; de 60 à 3599 → `{minutes}′{secondes sur 2 chiffres}″` (1′00″, 1′30″, 59′59″) ; à partir d'une heure → `{heures}h {minutes sur 2 chiffres}′` (1h 15′), secondes non nulles à la suite (1h 00′01″) [remplacé le même soir (Hermann : « Non ») : pas de secondes au-delà d’une heure, minute la plus proche]. Prime U+2032, double prime U+2033, espace insécable après « h ». [À CLARIFIER : notation des heures — tranché le 08/11/2026 au soir, ch07.] Les libellés VoiceOver lisent « 1 minute 30 secondes », « 1 heure 15 minutes ». Seul le format change : arrondis et bornes inchangés (D-391, D-443). Registre ch07, « Recette du 08/11/2026 soir — format des durées ».]

### Conventions communes d’interface — Générateur de phrase de synthèse v13

*Texte identique à celui de la section [« Périmètre fonctionnel du MVP — Création et composition »](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#périmètre-fonctionnel-du-mvp--création-et-composition) ; il n’est pas recopié ici.*

## Interface transverse

### Navigation principale et articulation des écrans — Enregistrement automatique

Les modifications d’objets existants sont enregistrées automatiquement lorsque l’écran ne prévoit pas explicitement une action `Continuer`, `Valider`, `Terminer` ou `Enregistrer` ; la Composition conserve toujours un brouillon jusqu’à `Continuer` (CE-T03-08). [Libellé remplacé le 26/11/2026 : « Enregistrer » ; en modification, « Fermer » tant que rien n'est modifié — recette de Hermann, remarques b et g ; voir D-123 au registre.]

Les écrans de création ou les modales comportant une action explicite ne valident les données qu’après cette action.

### Composer une séance / Modifier une séance — Retour haptique des roulettes

Toute roulette numérique de l’application produit un retour haptique léger et bref à chaque franchissement effectif d’un cran, c’est-à-dire à chaque changement de la valeur sélectionnée. Un seul retour haptique est déclenché par changement de valeur. Ce retour est systématique et indépendant des réglages de vibration par événement du Profil, qui ne pilote que les vibrations fonctionnelles de séance.

## Sujets transverses

### Langue, terminologie et accessibilité structurelle

| ID | Règle |
| --- | --- |
| RM-091 | Le MVP est affiché uniquement en français et ne présente aucun sélecteur de langue. [Remplacé le 23/11/2026 par « Gestion des langues — décisions de Hermann du 23/11/2026 » (chapitre 07) : langue du téléphone si prise en charge, sinon anglais ; changement par le réglage iOS depuis Profil › Compte.] |
| RM-092 | Tous les textes applicatifs sont centralisés dans un lexique fondé sur des clés de traduction ; un changement de terme ou l’ajout d’une langue ne doit pas exiger la modification de chaque écran. |
| RM-093 | Les termes `Séance`, `Exercice`, `Circuit`, `Récupération`, `Série`, `Tour`, `Routine` et `Exécution` sont utilisés conformément au glossaire et de manière uniforme. |
| RM-094 | Les écrans respectent les Safe Areas du système, y compris l’inset inférieur sous la navigation fixe. |
| RM-095 | Les cibles tactiles principales respectent une zone commune minimale de 44 × 44 points logiques (RG-7 du 30 septembre ; cibles spécifiques de 48 conservées) sur iOS et Android, même si leur représentation visuelle est plus petite. Un conteneur tactile ou un `hitSlop` étend les contrôles compacts sans agrandir leur pictogramme. |
| RM-154 | Les éléments de navigation restent au premier plan et les contenus défilants ne doivent pas passer visuellement au-dessus d’eux. |
| RM-155 | Un contrôle segmenté répartit sa largeur intérieure également entre ses options ; chaque libellé et le fond sélectionné sont centrés dans la zone de leur option. |
| RM-156 | Un groupe d’actions de carte est ancré au bord droit intérieur de la carte avec une marge constante ; son espacement interne ne dépend pas de la largeur de l’écran. |
| RM-157 | Toute liste placée au-dessus d’une navigation fixe défile dans une zone bornée et conserve au moins `16` points d’espace visuel avant cette navigation. |
| RM-158 | Les cadres de synthèse utilisent la largeur utile et une hauteur déterminée par leur texte multi-ligne ; aucun texte de synthèse ne peut dépasser son cadre. |
| RM-160 | À l’ouverture d’une roulette avec confirmation explicite, le brouillon est initialisé avec la dernière valeur confirmée. Le défilement et le toucher de la bande de sélection ne ferment pas le contrôle et ne modifient pas la donnée persistée. |
| RM-161 | Annuler ferme la roulette et détruit le brouillon ; Confirmer enregistre exactement les valeurs centrées, actualise l’affichage hôte puis ferme. Une réouverture restitue cette dernière valeur confirmée. |
| RM-104 | Tout contrôle historique de type `pull-up`, `pull-down` ou menu numérique ouvre une roulette native OS. Pour une valeur scalaire, elle utilise une seule colonne et la variante DSF `Type=Numeric wheel`; aucune sélection n’est persistée sans action explicite Confirmer. |
| RM-105 | Le Compte à rebours initial et la Fin de séance conservent des valeurs et des brouillons indépendants. Les secondes d’une durée sont sélectionnables de `00` à `59`, par pas de `1`. |
| RM-106 | Les Catégories prédéfinies suivent leur `displayOrder`; les Catégories personnalisées sont affichées ensuite par date de création croissante. Une sélection ne change pas cet ordre et aucune réorganisation manuelle n’est proposée dans le MVP. |
| RM-107 | Une Catégorie personnalisée créée depuis le parcours de création d’une Séance reste dans le brouillon. Son existence temporaire est distincte de sa sélection : elle est sélectionnée automatiquement à la création, demeure visible après désélection et peut être resélectionnée sans doublon. La navigation Catégories ↔ Composition conserve les deux états. `Enregistrer la séance` persiste atomiquement la Séance, sa Composition, les nouvelles Catégories sélectionnées et leurs associations ; un abandon ou un échec ne crée aucune Catégorie orpheline. |
| RM-108 | En cas d’échec de l’enregistrement final, l’écran Catégories reste affiché, le brouillon complet est conservé, l’action est réactivée et le message `La séance n’a pas pu être enregistrée. Réessayez.` est affiché. Une nouvelle tentative est possible et aucune donnée partielle n’est conservée. |
| RM-109 | Le Catalogue sélectionne `Exercices` ou `Séances`. `Séances` est sélectionné par défaut à l’ouverture initiale et après relance complète ; `Exercices` est actif à partir de T03 ; `Parcours` est absent du sélecteur. |
| RM-110 | Sans filtre, toutes les Séances non archivées sont triées par dernière modification décroissante. Les filtres sont Toutes, Planifiées, Non planifiées, Archivées ; les tris initiaux portent uniquement sur dernière modification et nom. |
| RM-111 | Absorbée par RM-033 : À l’échec est une cible par Série dans chacun des deux modes ; aucune valeur numérique prescrite, fin normale par Suivant. |
| RM-112 | Exercice : exact en Durée, ≈ en Répétitions avec bip, omitted en Répétitions sans bip et À l’échec. Séance : exact si tout exact, ≈ avec estimation sans inconnu, ≥ avec travail inconnu. [Résultats temporels et agrégation du circuit](10%20%E2%80%93%20Processus%20m%C3%A9tier%20et%20r%C3%A8gles%20m%C3%A9tier%20transverses.md#résultats-temporels-et-agrégation-du-circuit) gouverne calculs et périmètres. |
| RM-113 | Une référence d’Exercice du MVP T03 est copiée dans une Séance sans lien de propagation et ses copies ne figurent pas au catalogue. |
| RM-114 | Dans le MVP, une carte d’Exercice du Catalogue affiche son média associé dans une gouttière permanente ; sans média, l’icône de nature occupe la même place. Aucun déploiement n’est accessible (D-260/D-261). Cette activation d’affichage n’introduit pas à elle seule d’import ou de capture supplémentaire dans l’éditeur. |
| RM-115 | Une association média est copiée indépendamment mais partage un fichier immuable ; le fichier n’est supprimé que sans aucune référence. |
| RM-116 | **Retirée de la cible par D-328 (08/10).** Ancienne règle autonome : Un Parcours validé exige nom, couleur et au moins deux étapes. Une Séance peut apparaître plusieurs fois ; aucune répétition d’étape n’est définie. |
| RM-117 | **Retirée de la cible par D-328 (08/10).** Ancienne règle autonome : L’écran de transition d’un Parcours est obligatoire. Il attend l’utilisateur en manuel ou passe automatiquement après la durée globale, `30 s` par défaut. |
| RM-118 | **Retirée de la cible par D-328 (08/10).** Ancienne règle autonome : Chaque Séance conserve son compte à rebours initial. Une fin intermédiaire est remplacée par la transition et seule la dernière étape ouvre la fin du Parcours. |
| RM-119 | **Retirée de la cible par D-328 (08/10).** Ancienne règle autonome : L’Exécution de Parcours et ses Exécutions de Séance liées utilisent un instantané immuable ; un arrêt confirmé conserve l’exécution partielle et ne crée rien pour les étapes futures. |
| RM-120 | Exercices et Séances peuvent être archivés ; ancien objet autonome Parcours retiré par D-328. Un élément archivé reste valable dans ses usages existants mais n’est plus proposé à un nouvel usage. |
| RM-143 | Le `Changement de côté` d’un Exercice propose Avec et Sans (RM-242, D-406) ; `UNILATERAL` correspond à Sans, les valeurs historiques `RIGHT_LEFT` et `LEFT_RIGHT` sont lues Avec (RM-244). Aucun réglage de côté n’est exposé au niveau Circuit dans la version actuelle. |
| RM-144 | Un Exercice autonome bilatéral exécute ses Séries par côté selon l’Ordre des côtés (D-247) ; à la frontière des côtés, la Pause de Série est suivie de la Pause entre les côtés (D-248) ; dans une occurrence de Séance, une seule Récupération positive éventuelle remplace la dernière Pause ; aucune Récupération en Exécution directe (D-248, RM-211). |
| RM-145 | Le support technique historique de bilatéralité du Tour est conservé pour non-régression mais reste non exposé et contraint à `UNILATERAL` dans la version actuelle. |
| RM-146 | Le changement de côté effectif provient de l’Exercice ; le Circuit n’impose aucun changement de côté à ses Exercices dans la version actuelle (D-406). |
| RM-147 | Aucun contrôle ni confirmation d’activation bilatérale du Circuit n’est exposé dans la version actuelle. |
| RM-148 | L’Exécution affiche `Côté 1` ou `Côté 2` [libellés affichés « 1er côté » / « 2ème côté » depuis le 13/11/2026 — recette PRE-10, Hermann : « Changer le texte Côté 1 et côté 2 par 1er côté, et 2ème côté »] [« 2ème côté » remplacé le 13/11/2026 par « 2d côté », suffixe ordinal en exposant (« 1ᵉʳ », « 2ᵈ ») — Hermann : « Le "er" de 1er doit être en exposant, pareil pour le "d" de second côté ou le "e" de troisième, quatrième, etc » ; « 2e » (deuxième) quand il y a un troisième] (D-407, RM-243) sous le nom de l’Exercice, sans compteur de côté. La progression `Exercice X/Y` ne change pas de rang entre les deux passages. |
| RM-149 | Réinitialiser ne touche que le côté courant. Confirmer la modale générique de passage anticipé sur le premier côté conserve un résultat partiel et ouvre le second côté. |
| RM-150 | Les résultats sont séparés par côté ; l’état global est partiel dès qu’un côté est partiel ou manquant après avancement. |
| RM-151 | Dans la Composition, une carte affiche un indicateur de changement de côté, sans direction et rendu selon Figma, lorsqu’elle est bilatérale ; aucune indication avec Sans. Le Circuit ne porte pas de changement de côté exposé (D-407). |
| RM-152 | Dans l’écran Créer un exercice ou Modifier un exercice (D-325), la phrase unique suit RM-232/D-298 : cible/cadence, Pause, puis côtés selon le contexte ; deux ordres distingués, côtés désignés côté 1 / côté 2 (D-407, RM-243). La clause de côté est absente avec Sans. Dans une carte de Composition, le petit indicateur de changement de côté, sans direction, porte seul cette information (D-407). |
| RM-153 | **Supersédée par RM-232 / D-298** pour la phrase active v1. |

### Règles RM-213 à RM-221 — consolidation

| ID | Règle |
|---|---|
| RM-213 | Un Circuit est le groupe ordonné d’Exercices interne à une Séance ; un Tour est une répétition complète de ce Circuit. Un élément interne au Circuit est exécuté à chaque Tour sauf règle explicite contraire. |
| RM-214 | Un nouvel Exercice n’est valide qu’avec exactement une Catégorie et au moins une Zone corporelle ; plusieurs Zones corporelles sont autorisées. Une Étiquette de Séance reste facultative. |
| RM-215 | Supprimer une valeur de référentiel la retire des nouvelles sélections mais conserve ses affectations existantes. Une valeur supprimée déjà affectée peut rester lors d’un enregistrement ultérieur ; si elle est remplacée, elle ne peut plus être réaffectée. |
| RM-216 | Modifier la couleur d’une Étiquette/Catégorie modifie le rendu de tous les objets qui la référencent. Une valeur retirée conserve sa dernière couleur sur les objets existants. |
| RM-217 | Les défauts Profil n’ont aucun effet rétroactif sur les Exercices/Séances déjà créés. |
| RM-218 | Dans une Séance, les Compte à rebours d’exercice et Fin d’exercice ne sont jamais exécutés ; seuls le Compte à rebours initial et la Fin de séance s’appliquent, une fois, par substitution. Aucun booléen ni contrôle d’activation n’existe à cet effet. Les valeurs propres restent conservées pour l’exécution de l’Exercice seul. |
| RM-219 | Après un Exercice, la Récupération après exercice est exécutée avant un éventuel Point d’arrêt. Aucun Point d’arrêt juste après le Compte à rebours initial ni juste avant la Fin de séance. Exception (D-442) : lorsque le Circuit est exécuté N ≥ 2 fois, un Point de début ou de fin de Tour reste autorisé même si le Circuit ouvre ou clôt la Séance ; l’exécution omet seulement l’arrêt qui suivrait le Compte à rebours ou précéderait la Fin. À N = 1, la règle s’applique ; un Point devenu interdit par le passage à N = 1 est retiré sans message. Non-consécutivité des Points d’arrêt : RM-251. [31/10/2026, PRE-9 B.6 — ARB-02b : l’exception vaut aussi pour un Cycle répété k ≥ 2 fois (Point de début ou de fin de répétition) ; règles évaluées sur toute la structure, voir RM-251.] |
| RM-220 | Un Point d’arrêt peut être placé avant/après le Circuit, en tête de Circuit (début de Tour, D-442) et entre ses Exercices ; s’il est dans le Circuit, il est rencontré à chaque Tour. [31/10/2026, PRE-9 B.6 — ARB-02a, ARB-06 : de même dans un Cycle — avant, entre et après ses membres (Exercices directs, Circuits) ; un Point interne au Cycle est rencontré à chaque répétition, un Point au niveau Séance une fois.] |
| Ancienne RM-221 (phrase, historique) | Supersédée par RM-232 / D-298 ; la RM-221 active ci-dessous porte sur les Catalogues. |
| RM-221 | Retirée par v5 R06 : recherche des gestes et du sélecteur d’insertion ; champ de recherche des listes Catalogue non réalisé à ce stade. |
| RM-222 | En planification, cases à cocher pour un ou plusieurs contenus ; valider par Ajouter 1 élément / Ajouter n éléments. Le toucher ne ferme pas la modale. La Composition et les référentiels conservent leurs contrats propres.  [Remplacé le 06/11/2026, D-499 : validation de la sélection de planification par la coche de l’en-tête, sans bouton inférieur ; le récapitulatif de planification reste en bas.] |
| RM-223 | Planifier sans contenu ; Planifier une séance ou Planifier un exercice à contenu unique ; Planifier un parcours à plusieurs contenus, de même type ou mixtes. Aucun objet autonome Parcours. |
| RM-231 | **Supersédée par RM-232 / D-298.** |
| RM-232 | [Phrase de synthèse des paramètres](08%20%E2%80%93%20Conception%20fonctionnelle%20d%C3%A9taill%C3%A9e.md#phrase-de-synthèse-des-paramètres) étendue : segments {texte, gras}, sans persistance. Cibles variables énumérées jusqu’à 3 ; au-delà, mélange compacté « de 10 rép. à l’échec » / « de 1 min 30 s à l’échec » selon minimum numérique. Tout échec : formulation existante. Total fourni par le calcul, ≥ pour mélange calculable ; sans bip en Répétitions ou tout échec : omis. Pauses variables non énumérées. Compte à rebours/Fin hors phrase. Excel exclusivement rédactionnel. Voir chapitre 08, Phrase de synthèse. |
| RM-233 | Au changement de mode, conserver les paramètres communs et, pendant l’édition, la dernière valeur spécifique de chaque mode. Après la première sélection, aucun retour à l’état « aucun mode » ; `Terminer` reste désactivé avant cette première sélection. |
| RM-234 | Séries `1..99` ; cibles Répétitions `0..100`, Durée par Série `0..3535 s` depuis le 28/10 ; phases validées ≥ 1 s, somme des phases `1..3535 s` ; pauses `0..300 s` [pause entre les séries : `0..5 400 s` depuis le 07/12/2026, D-666 (4)]. Tiret = manquant, zéro = absence volontaire ; exercice de volume entièrement nul refusé. Étape et pause d’une série nulle sautées. Les valeurs héritées hors bornes non modifiées restent conservables (D-383). |

### Extension validée du modèle — Consolidation du modèle — D-209 à D-217

Une Séance contient un **Circuit** ordonné ; un **Tour** est une répétition de ce Circuit. `parcours` désigne seulement plusieurs contenus liés sur un créneau, sans entité autonome. Un Exercice valide possède exactement une Catégorie et une ou plusieurs Zones corporelles ; une Séance possède zéro ou une Étiquette. Ces référentiels sont classificatoires et n’influencent pas le Plan d’Exécution.

La suppression d’une valeur de référentiel la rend inactive pour les nouvelles affectations mais conserve les références existantes. Les couleurs d’Étiquette/Catégorie restent portées par le référentiel et toute modification de couleur se reflète sur les objets associés.

Les préférences du Profil initialisent les nouveaux objets puis sont découplées. Dans une Séance, les Compte à rebours d’exercice et Fin d’exercice ne sont jamais exécutés ; seuls le Compte à rebours initial et la Fin de séance s’appliquent, une fois, par substitution. Aucun booléen ni contrôle d’activation n’existe à cet effet. Les valeurs propres restent conservées pour l’exécution de l’Exercice seul.

Le Point d’arrêt reste un élément structurel distinct de la Récupération. Lorsqu’ils coexistent après un Exercice, la récupération est exécutée avant le Point d’arrêt. Aucun Point d’arrêt n’est permis juste après le Compte à rebours initial ni juste avant la Fin de séance. Un Point d’arrêt interne au Circuit est rejoué à chaque Tour.

#### Phrase de synthèse des paramètres d’exécution

La phrase est une donnée dérivée, recalculée à chaque modification. Sans mode sélectionné elle est vide ; le mode est affiché séparément. Elle concatène dans l’ordre : nombre de Séries, valeur par Série ou `jusqu'à l'échec`, Pause après chaque série si applicable, changement de côté, puis Durée totale lorsqu’elle s’applique. Le nom de l’Exercice, le Compte à rebours, la Fin d’exercice et la Récupération post-activité n’entrent pas dans cette phrase. Une charge active y est mentionnée selon RM-240, entre parenthèses dans les formes de D-414, après la valeur par série (D-422). Source normative : chapitre 08, paramètres d’exercice, D-247 à D-255 ; classeur v10 historique.

Les bornes fonctionnelles D-232 sont : Séries `1..99`, Répétitions par Série `0..100` (28/10), Durée par Série `0 s..58 min 55 s` (28/10 ; remplace le minimum 1 s) (minimum de 1 s, D-430), Pause après chaque série et Pause entre les côtés `0..5 min`. Dans le Profil, les réglages de durée utilisent un stepper ; dans la feuille de paramètres d’un Exercice, les pauses sont réglées par stepper. Les steppers de pauses utilisent tap 1 s puis maintien accéléré 1/5/10 selon DSF Bip ; ancienne grille dépendante de la valeur abandonnée. La Pause entre les côtés est copiée depuis le Profil lorsqu’elle devient applicable.

### Champs et comportements des fonctionnalités — Règles communes — D-209 à D-217

La Composition présente un **Circuit** interne à la Séance et un nombre de **Tours**. Le mot parcours désigne une planification multi-contenus sans objet autonome (D-328). Dans une Séance, les Compte à rebours d’exercice et Fin d’exercice ne sont jamais exécutés ; seuls le Compte à rebours initial et la Fin de séance s’appliquent, une fois, par substitution. Aucun booléen ni contrôle d’activation n’existe à cet effet. Les valeurs propres restent conservées pour l’exécution de l’Exercice seul.

L’éditeur d’Exercice exige exactement une Catégorie et au moins une Zone corporelle. Dans la phrase de synthèse, `Durée totale` est omise par redondance uniquement en Durée avec une seule Série, sans changement de côté et sans pause. Les valeurs Profil utilisées à la création deviennent propres à l’Exercice après initialisation.

Hors placement, le trait de démarcation reste présent, indépendamment du contenu. Récupération absente/0 : aucune information de récupération ; aucun point : aucune information de point. Pendant le choix des emplacements, le trait est masqué au profit des contrôles de placement (D-303). Placement multiple unifié selon D-304. Si les deux sont actifs : `Exercice → Récupération après exercice → Point d’arrêt → suite`. Les positions immédiatement après le Compte à rebours initial et immédiatement avant la Fin de séance ne sont jamais proposées, sauf début ou fin de Tour d’un Circuit exécuté N ≥ 2 fois (D-442, RM-251). Les positions avant/après Circuit, en tête de Circuit (D-442) et entre Exercices du Circuit sont autorisées ; un Point d’arrêt interne est répété à chaque Tour. Deux Points d’arrêt ne se suivent jamais sans Exercice entre eux (RM-251). [31/10/2026, PRE-9 B.6 — ARB-02a/b : positions étendues à toute la structure (Cycles compris, Point interne à un Cycle répété à chaque répétition), voir RM-251.]

Dans la face Média compacte, le bouton Lecture central est affiché avant lecture et disparaît pendant la lecture vidéo. Le retour à Information met la vidéo en pause.

**Interaction Point d’arrêt (D-217).** L’action dédiée d’ajout affiche les positions autorisées dans la Composition ; l’utilisateur choisit la position et peut quitter ce mode via le snackbar d’annulation. Un appui long sur un Point d’arrêt existant le saisit pour un déplacement par glisser-déposer vers une position autorisée ; son retrait se fait uniquement en mode placement, par désélection du Point existant, affiché sélectionné (D-441, qui remplace la bulle de retrait du Point). Le mode placement montre les emplacements autorisés : puces entre cartes pour les points d’arrêt, zone pointillée de troisième ligne pour la récupération d’une occurrence éligible (D-435). La récupération existante reste réglable depuis sa zone de carte hors du mode placement (remplacé par D-442 : hors placement, la récupération n’est plus une cible ; en placement, elle apparaît sélectionnée et se modifie par la roulette ou se retire par désélection).


## Règles de présentation et réserves du relevé 25/10

**D-445 — décisions validées le 25/10 :** C01–C07 et C09 sont clos ; C08 seul reste différé sur le périmètre MVP. [Spécification consolidée v7](../KODJO-Niveaux-Recherche-Parcours-Regles-v7.md). [bandeau répété dans ce chapitre, sans portée propre : même renvoi à D-445 que celui d’en-tête — annotation du 26/10/2026]

Références : [v6](../KODJO-Niveaux-Recherche-Parcours-Regles-v7.md), [relevé courant, contradictions et couverture](../DSF-NIVEAUX-RECHERCHE-2026-10-25.md).


### Phases — clarification PHC-20261026

Les phases forment un motif cyclique de guidage : un passage complet correspond à une répétition guidée. Chaque phase conserve une durée en secondes. La somme des phases est la durée du motif, jamais la durée cible de la série. [Remplacé le 09/11/2026 pour une série en Durée chiffrée — D-514 (Hermann, recette PRE-10) : la durée de la série doit être au moins égale à la durée du motif et en être un multiple ; plus courte, elle est signalée et bloque l’enregistrement ; non multiple, l’utilisateur choisit l’arrondi au multiple inférieur ou supérieur.] Les modes Durée et Répétitions, avec cible chiffrée ou À l’échec, sont compatibles ; seules les séries variables restent incompatibles avec les phases. [remplacé par D-446 du 26/10/2026 : les phases sont aussi compatibles avec les séries variables ; une seule séquence de phases et de durées, commune à toutes les séries] La condition d’arrêt appartient à la série. En Durée chiffrée, la cible indépendante termine la série à échéance, même au milieu d’une phase. À l’échec, le guidage boucle jusqu’à Suivant. En Répétitions chiffrées, R motifs donnent une durée nominale R × somme des phases ; Suivant conserve la validation manuelle existante. Chaque nouvelle série recommence à la première phase. Les cycles guidés ne prouvent pas les répétitions effectivement réalisées.

Modifier, ajouter ou supprimer une phase ne réécrit pas la cible de série. Toutes les durées de phase sont éditables, y compris sous un format à durée imposée : aucune dernière phase calculée, aucune adaptation proportionnelle pour faire tenir le motif dans la série. Une durée manquante reste à renseigner ; ne pas inventer une durée depuis l’objectif de série. Les bornes existantes des phases restent des bornes du motif, indépendantes de celles de la cible. Le retrait 2 → 1 conserve le passage à Sans mais ne remplace plus la cible par la durée restante. Sans phases conserve également la cible existante.

Référence normative : [PHC-20261026](../KODJO-Phases-Guidage-Cyclique-2026-10-26.md). La règle Répétitions sans bip = non calculable concerne désormais les exercices sans phases : avec phases, R × durée du motif donne une estimation nominale, jamais une mesure. Arrêt mixte et guidage après objectif avant Suivant restent les deux points distincts décrits dans cette référence. [clos par D-446 du 26/10/2026 : l’arrêt mixte se représente par les séries variables, avec phases ; en Répétitions chiffrées, le motif continue de boucler, sans signal, entre la cible et Suivant] Les anciennes captures sont des preuves datées ; alignement Figma et code non revendiqué.


## Carte et catalogue des séances — règles du 27/10/2026

Appliquer les §1 à §7 de la [spécification carte/catalogue](../KODJO-Spec-Carte-et-catalogue-seances-2026-10-27.md) et CE-T03-01. La carte est identique pour une ou plusieurs occurrences ; le chevron est présent sur toutes les cartes (D-504, 06/11/2026). [Remplacé le 25/11/2026 (D-602) pour la carte repliée du catalogue : plus de chevron ; toucher la carte ouvre la composition en modale.] [Antérieur, 03/11/2026 (recette iPhone n° 3, Hermann) : chevron et vue déployée pour toute séance, même d'un seul exercice ; la photo et la zone déployée ouvrent la séance en modification, le reste de la carte (chevron compris) déploie — registre ch07, « Catalogue des séances — chevron pour toute séance — 03/11/2026 ».] Dans le catalogue des séances : toucher la photo ouvre la composition de séance en modification ; Démarrer exécute la séance ; le chevron et toute la zone centrale de la carte déploient/replient la séance ; toucher toute la zone déployée ouvre la séance en modification. Ces cibles sont distinctes. Photo/vignette selon cascade, catégories dédupliquées par première apparition et débordement +N, aucune étiquette/zone/niveau sur la carte. Ligne 3 : « N circuits · N exercices » ; nombre de circuits omis sans circuit ou avec un seul circuit d’un tour ; « 1 exercice » affiché pour une séance à un exercice (D-505, 06/11/2026). La durée commune calculée est en haut à droite, sans sablier ; For time et Death by restent sans durée. Aucun changement du moteur de calcul.

Le déploiement présente l'arbre, les volumes et les récupérations en place. Masquer seulement dans cette lecture un conteneur qui ne se répète pas et ne contient pas plusieurs exercices ; conserver les compteurs dans la Composition. Le nombre d'exercices reste indépendant des répétitions et des récupérations. Les actions glissées sont de hauteur 72 (D-504, 06/11/2026), même sur carte déployée. Archivées : Restaurer puis Supprimer, aucune action directe sur la carte ; confirmation de suppression et historique inchangés.

Les vues Un exercice/Plusieurs sont des filtres de la même collection, aucune active par défaut ; retoucher l'option active rétablit la collection complète. Filtrer : sections à filtre actif ouvertes ; sans filtre, seul Statut ouvert ; Réinitialiser fixe. Les nouvelles catégories/zones sont des critères de séance, sans modifier l'affichage de la carte ni les données des mouvements.

Le §8 de la source et le chapitre 08 définissent séparément les trois états du titre à la création. Le §4 signale également l'ordre Filtre/Tri/Créer pour le catalogue des mouvements ; cela ne réouvre pas ses règles métier.


## Composition simplifiée — règles consolidées du 28/10/2026

[Composition : circuits, cycles et création](../KODJO-Composition-conteneurs-2026-10-28.md) constitue la définition détaillée du rendu, des déplacements G1–G8, du défilement CS-D1–CS-D8 et des séries nulles. Les nouvelles règles remplacent les clauses contraires de D-442/D-443 et les seules bornes de cible de D-232/D-430, sans changer les autres calculs.

| ID | Règle |
|---|---|
| RM-252 | Un exercice directement membre d’un cycle est exécuté une fois, avec ses séries propres, à chaque répétition du cycle. Un exercice au niveau séance est exécuté une fois. Les circuits du cycle conservent leur compte propre ; le cycle répète leur développement complet. |

Une série nulle conserve son indice, saute son étape et sa pause ; elle n’est pas une série manquante. RM-251 conserve la déduplication des arrêts dans le plan développé. Les effets sur récupération contextuelle et tours entièrement nuls sont réservés, voir la revue critique ; ne pas les inventer à partir d’une capture. [29/10/2026, ARB-10b (Hermann, registre ch07 « Arbitrages PRE-9 ») : la réserve sur la récupération est levée — une occurrence sautée en raison d’une cible nulle autorisée n’exécute pas la récupération qui lui est directement associée ; les pauses indépendantes explicitement placées dans la Séance restent conservées selon leurs propres règles ; le volume total de l’Exercice reste non nul. La réserve sur les tours entièrement nuls est maintenue. Développement livré par PRE-9 D.1.]


<a id="creation-formats-20261105"></a>
## Création et Formats — état final du 5 novembre 2026

Le menu Créer propose trois options, dans cet ordre : **Créer un exercice**, **Créer un circuit**, **Créer un cycle**. Créer un exercice ouvre la modale commune « Créer un exercice » : Exercice libre, puis grille Formats d’entraînement. Les mouvements existants se sélectionnent dans la fiche de création ; aucun accès distinct « Utiliser des mouvements existants » ou « Utiliser un format d’entraînement » dans ce menu. Le bouton + devient Annuler, croix grise 34 px au même emplacement ; voile, axe jusqu’à Créer un cycle et fermeture sont conservés. Créer un circuit/un cycle conserve le choix d’emplacement existant.

| Départ | Choix | Suite | Arrivée |
|---|---|---|---|
| Catalogue des séances, Créer | Exercice libre | Fiche de création : mouvement, puis paramètres | Composition d'une **nouvelle** Séance, contenant cet Exercice |
| Catalogue des séances, Créer | Un Format | Questionnaire, récapitulatif, « Enregistrer dans la séance » | Composition d'une **nouvelle** Séance, contenant la structure du Format [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.] |
| Composition, Créer un exercice | Exercice libre | Fiche de création | Retour à la Composition, Exercice ajouté |
| Composition, Créer un exercice | Un Format | Questionnaire, récapitulatif | Retour à la Composition, structure ajoutée |

- **Nouvelle Séance depuis le catalogue** : un nouveau **brouillon** de Séance est ouvert à l’arrivée dans la Composition, avec son contenu déjà en place. La sauvegarde définitive n’intervient qu’à la validation de la Composition ; son nom se saisit dans la Composition (le parcours Format n'affiche plus le nom de la Séance). Quitter la Composition sans enregistrer déclenche la confirmation d'abandon existante.
- **Fermer** la modale de création, le questionnaire (croix) ou la fiche de création sans valider : retour au point de départ, aucune Séance enregistrée créée ni modifiée. Le point de départ du parcours est conservé pour revenir au Catalogue ou à la Composition concernée, sans altérer son état antérieur.
- La modale de création remplace, depuis le catalogue, l'ouverture directe d'une Composition vide.

**Règle.** Le bouton œil « Voir les volumes » de la Composition (zone de contexte, à gauche de Ajouter un arrêt et du +) et la fenêtre en lecture seule qu'il ouvre (« Volumes du circuit », contrat CE-CIR-03) sont **retirés**. Ajouter un arrêt et + gardent leur place, alignés à droite.

**Présentation conservée.** Les volumes restent consultables :
- sur les cartes d'Exercice de la Composition (ligne des volumes, séries variables séparées par un point médian) ;
- dans la Séance déployée du Catalogue des séances (noms à gauche, volumes à droite) ;
- dans les tableaux du récapitulatif, pour un Circuit issu d'un modèle (« Modifier le format »).

La règle « présent dans les deux natures » et la grille des volumes (S1…Sn, colonne d'unité) ne s'appliquent plus à la Composition. La grille des volumes reste une règle de présentation des volumes là où elle est utilisée par ailleurs.

**Écrans Figma :** bouton œil retiré des zones de contexte de Composition du prototype (écrans de Composition et fonds des modales de Format) ; écrans « P-Composition séance — Circuit — Volumes (de séries) » et « Composition séance — Circuit — Volumes (de tours) » supprimés.

**AMRAP dégressif.** Incrément par tour signé en Répétitions/Durée ; barre ± | Précédent | Suivant | Fermer. Objectif calculé borné à 1 répétition ou 1 s (5/3/1/1…), sans arrêt automatique ni réactivation des cibles nulles intentionnelles ; inactif pour Buy-in et À l’échec.

**Charge des modèles — cible du 5 novembre.** Les dix questionnaires proposent Avec charge, Sans par défaut. L’activation globale rend les commandes locales disponibles sans charger tous les mouvements ; (+ kg)/(− kg) pilote chaque Exercice. Charges facultatives : Progression/For time/Superset/EMOM par série ou tour ; autres modèles fixes par mouvement. Affichage entre parenthèses et unité kg. Masquer puis réactiver retrouve états et valeurs dans le même brouillon avant sauvegarde ; vider efface réellement. Une réouverture lit l’état enregistré, sans nouvelle obligation de mémorisation de réponses historiques. Aucun incrément de charge EMOM ; seules les charges effectives par série font référence.

**Superset — cible du 5 novembre.** Exactement deux mouvements à la création, trois tours alternés par défaut, Circuit standard ; chaque membre porte N séries, séquence A1/B1 puis A2/B2, sans rejouer N séries à chaque tour. Réouverture avec les membres actuels, y compris un troisième ; au moins deux, Ajouter désactivé, validation soumise à complétude/cohérence. [08/11/2026 (demande de Hermann, Superset limité, registre ch07) : un troisième Exercice ne peut plus être ajouté depuis la Composition ; la réouverture avec trois membres ne concerne qu'un Superset antérieur à cette règle (À CLARIFIER).] [08/11/2026, réponse de Hermann (« Superset : dans la composition on limite à deux exercices aussi. », registre ch07) : exactement deux Exercices dans la Composition aussi — aucun membre ne sort ni ne se supprime d'un Superset à deux ; un Superset antérieur à trois membres reste tel quel et se réduit jusqu'à deux (tranché).] Tableau Unité | Tour 1…n ; Récupération après le tour lit/écrit le dernier Exercice actuel, sans transfert depuis l’ancien dernier et sans effacer les récupérations intermédiaires ; valeur absente à renseigner, zéro explicite conservé.

**EMOM — tableau et validation du 5 novembre.** Tableau Unité | S1…Sn, quatre colonnes visibles au plus, nom et unité fixes ; chaque série porte sa cible et sa charge. Pas de champ d’incrément d’objectif ni de charge. Création : valeurs de S1 reprises initialement ; nouvelles séries ajoutées après coup à compléter selon les règles existantes ; réouverture sans réinitialisation. Pour chaque rang/fenêtre, travail connu en Durée incluant deux côtés et pause entre côtés applicable ; somme des membres dans un intervalle commun, intervalle local sinon. Atteinte ou dépassement de l’intervalle bloque la validation (message et cadres rouges), y compris après modification en Composition ; aucune durée inventée pour les membres en Répétitions.

**Death by — cible du 5 novembre.** Répétitions ou Durée, Objectif de départ et Incrément ≥ +1 dans l’unité. [Remplacé le 09/12/2026 (D-667) : Incrément signé (« ± » au clavier), jamais nul ; cible jamais sous 1 répétition ou 1 seconde, la séance continue jusqu’à l’échec.] Seul un premier rang dont le travail connu atteint ou dépasse l’intervalle déclenche un avertissement non bloquant ; sauvegarde autorisée si les autres champs sont valides. À l’exécution, ne pas lancer un rang dont ce travail atteint ou dépasse la fenêtre : arrêt après le précédent, résultat « limite de l’intervalle atteinte », aucun échec ni tentative fictifs. En Durée : deux côtés et pause applicable, somme des membres en fenêtre commune ou intervalle du membre en alternance. Rangs acquis et rang courant distincts ; durée partielle renseignée seulement pour une fenêtre réellement tentée et non tenue. Les autres règles de fin et d’achèvement Death by restent applicables ; aucune fenêtre prolongée. Exemple 10 s puis +10 s / 60 s : cinq rangs réussis, arrêt avant le rang 6. La progression future compatible au départ ne déclenche pas d’avertissement.

1. Modale de création commune depuis le Catalogue des séances et la Composition ; nouveau brouillon à l’arrivée dans la Composition, sauvegarde définitive seulement à sa validation ; fermeture vers le point de départ sans mutation.
2. Menu Créer à trois options ; retrait de l’œil et de CE-CIR-03, maintien de l’accès au détail des volumes : une carte tronquée ne suffit pas, les valeurs doivent rester consultables dans les paramètres de l’Exercice, y compris pour un Circuit manuel.
3. Interrupteur Avec charge dans les dix questionnaires du §16 du complément du 5 novembre, Sans par défaut ; activation globale donnant accès aux commandes locales, charges facultatives ; restauration temporaire des états et valeurs dans le même brouillon avant sauvegarde.
4. Boutons locaux (+ kg)/(− kg), charges entre parenthèses ; vidage volontaire distinct du masquage ; tableaux, modales et réouverture utilisant les mêmes paramètres effectifs.
5. AMRAP : incrément signé, bouton ±, objectif calculé borné à 1 répétition/1 s sans fin automatique de la boucle. Aucun incrément EMOM d’objectif ou de charge.
6. EMOM : tableau Unité et séries, objectifs/charges effectifs par série ; validation bloquante de chaque fenêtre, somme des membres dans une fenêtre commune et bilatéralité prises en compte.
7. Death by : Répétitions/Durée, départ et incrément dans l’unité ; avertissement non bloquant seulement si le premier rang ne tient pas ; à l’exécution, arrêt avant un rang dont le travail prévu atteint ou dépasse l’intervalle, résultat « limite de l’intervalle atteinte » ; résultats réels seulement. Le blocage EMOM n’est pas appliqué au Death by.
8. Superset : deux mouvements à la création, trois tours alternés par défaut ; tableau par tour ; « Récupération après le tour » sur le dernier Exercice, sans double comptage ; réouverture conservant les membres actuels et les paramètres, validation toujours soumise à complétude/cohérence.
9. Tabata, 30/30, Renforcement et À l’échec : paramètres et charges par mouvement selon §§15–17, tableaux Objectif/Pause/Charge ; valeurs identiques par série à la création de ces modèles, sans supprimer les possibilités d’édition existantes.
10. Tableaux dans leur propre cadre ; unités, clavier et ordre de navigation cohérents avec le format courant. Les chiffres de démonstration ne définissent pas de nouvelles valeurs initiales.
11. Appui sur la photo en Composition : fiche en lecture seule avec contexte « Dans cette séance » ; appui sur la carte : paramètres d’exécution. [Remplacé le 25/11/2026 (D-606) pour les Exercices issus d'un format : l'appui sur la carte ouvre la page unique du format ; les actions propres à l'Exercice (déplacer, dupliquer, supprimer) restent sur la carte ; l'exercice libre se règle dans une modale de type format.] [Remplacé le 26/11/2026 par D-608 point 1 : l'appui sur la carte ouvre de nouveau la modale « Paramètres d'exécution » allégée (D-604, D-607) ; la ligne « N tours alternés / groupés » et sa durée ouvrent la page du format ; depuis cette page, l'appui sur un mouvement ouvre la même modale.]
12. Propager les changements au registre, glossaire/modèle, périmètre, règles, données, API, architecture, contrats, index et plan PRE-9 selon leurs dépendances réelles. Actualiser la conception du moteur pour les prescriptions variables EMOM, l’AMRAP dégressif et le Death by en Durée, sans lancer son développement dans cette revue. Ne pas modifier les archives OpenSpec.

**Scénarios de contrôle :** annuler depuis chacun des deux points d’entrée ; Progression 10/12/14 conservée ; échelle For time conservée ; AMRAP 5/3/1/1 ; charges Avec→Sans→Avec dans le même brouillon ; sauvegarde puis nouvelle ouverture de l’état effectif ; Superset rouvert avec trois membres et une cible manquante ; EMOM commun 30 s + 30 s pour 60 s bloqué ; EMOM bilatéral dépassant sa fenêtre bloqué ; Death by dont le premier rang dépasse l’intervalle, averti mais enregistrable ; Death by 10 s + 10 s par minute arrêté avant le rang 6, résultat 5 rangs et « limite de l’intervalle atteinte » ; Superset rouvert avec trois membres, récupération lue et écrite sur le troisième.

## Règles transverses — Bibliothèques et partage de Mouvements (post-MVP)

[Précisé le 19/11/2026 — CPT-01 révisée, CPT-07, CPT-20 : partage, relations, espaces et modération minimale entrent dans le MVP par le lot Compte et Communauté ; paiements et commerce restent post-MVP.]

1. **Référencement sans copie :** les Bibliothèques personnelles référencent des Mouvements de toute provenance ; leur affectation, ordre et retrait d'association n'écrivent pas la fiche source. Les Bibliothèques reçues ne sont pas modifiables dans leur composition.
2. **Identité :** deux fiches de sources distinctes peuvent porter le même nom affiché. La fiche source conserve un identifiant stable indépendant du nom et du propriétaire administratif.
3. **Droits (MOUV-D3, A-2) :** une fiche reçue/importée est consultable et utilisable selon l'accès, mais **jamais modifiable, copiable ni duplicable**, même pour un usage personnel. Sa redistribution à l'identique exige une autorisation explicite de la source (lot futur) ; à défaut, elle est interdite. Le propriétaire habilité peut **publier une première fois** sa fiche originale et la modifier, sans autoriser la redistribution à des tiers ; le Mouvement personnel reste éditable et duplicable par son créateur. Les paramètres propres à l'Exercice restent indépendants. Les quatre anciens modes de permissions éditoriales sont supersédés (11/11/2026).
4. **Distribution :** le partage de Bibliothèque comprend les fiches propres publiables et les fiches tierces redistribuables, après autorisation centrale. Aucun élément interdit n'est exposé.
5. **Version active unique (F4-G) :** une seule version de chaque fiche source sur l'appareil. « Mettre à jour » depuis une Bibliothèque actualise cette fiche **dans toutes ses Bibliothèques référentes**, après information préalable ; les compositions des autres ne changent pas.
6. **Composition reçue (F4-A à F4-D) :** mise à jour globale volontaire, comprenant composition et révisions ; Mouvements retirés, Mouvements personnels distincts et **adaptations historiques préexistantes des 60 Mouvements** conservés, aucune adaptation de fiche importée ni écrasement silencieux. Les fiches reçues/importées sont en lecture seule. L'intégrité du lot doit être assurée et vérifiée.
7. **Archivage et arrêt (F4-E/F4-F) :** archive locale sans effet pour les destinataires ; arrêt de partage sans nouvelles livraisons ni mises à jour, installations existantes conservées.
8. **Espace en étoile :** relation individuelle générique et transmission d'un ou plusieurs Mouvements ; aucune prescription numérique dans ce premier lot, ni rôle professionnel dans le modèle.
9. **Modération :** blocage prioritaire d'un média ou d'une fiche, indépendant de l'action « Mettre à jour » ; iOS hors ligne ne garantit pas le retrait immédiat.
10. **Périmètre :** aucun changement imposé au moteur local MVP ; paiements et commerce restent séparés.

**Restent À CLARIFIER :** conflits de données modifiées localement, restriction de droits ultérieure, expiration commerciale, groupes, gestion détaillée de l'Espace, migration de l'index global des noms et intégrité multi-bases. [Conception fonctionnelle](../KODJO-Conception-Bibliotheques-Mouvements-Partage-2026-11-10.md).

## Décisions consolidées du 17 novembre 2026

La suppression ou révocation prime sur les usages : dernière voie d’accès perdue → mouvement indisponible et séances à corriger ; exécution en cours terminée, nouvelles exécutions bloquées. Références et historique préservés. Médias personnalisés conservés chez le destinataire. Un partage public ne rend pas publiques les autres bibliothèques ou les compléments privés.

[Inventaire et règles validées](../KODJO-Mouvements-Etape2-Modele-cible-et-migrations-2026-11-11.md). Les descriptions antérieures de formats et de livraison restent des constats datés, pas des exigences contraires à cette cible.

### Complément du 21/11/2026 — RM-258 / RM-261 et Exécutions de l'Agenda

Les lignes historiques RM-258 et RM-261 ci-dessus sont **supersédées pour les Routines** : le nom est généré par défaut à partir des noms des Séances (séparés par « + » pour plusieurs), peut être personnalisé, et n'est plus soumis à unicité. L'unicité des noms de Séances reste inchangée. Une Exécution directe d'une Séance hors Parcours se rattache à un créneau autonome de la même Séance, du même jour, non commencé et non expiré (plus proche en heure, puis plus ancien à égalité) ; sinon Hors planification. Une Séance appartenant à un Parcours et lancée hors Agenda est Hors planification, sans déclencher ni modifier le Parcours. Le statut est individuel par Séance ; heure réelle et historique conservés. Voir [spécification normative du 21/11/2026](../KODJO-Agenda-seances-journal-filtre-2026-11-21.md). Les cas non arbitrés y sont marqués À CLARIFIER. [Remplacé le 23/11/2026 (D-580) : nom unique parmi les Routines actives, suffixe proposé à la création ; une Routine terminée garde son nom.]

### Complément du 21/11/2026 — Créneau ajouté hors de la répétition (D-554)

| Règle | Énoncé |
|---|---|
| RM-273 | Un créneau ajouté à la main (depuis le Plan) appartient à sa routine et ne modifie pas sa répétition. Il suit les règles des autres créneaux : statut, rattrapage et expiration (D-540), suppression (D-537, D-553), figé une fois commencé (D-536). Sa date et son heure sont protégées d’un changement global de la routine (groupe « date et heure », D-536). Supprimer la routine supprime ses créneaux ajoutés non commencés. Voir [DSF Plan](../DSF-PLAN-2026-11-21.md) § 8. |

### Complément du 22/11/2026 — Modification d'un créneau de parcours depuis l'Agenda (D-556, D-557)

| Règle | Énoncé |
|---|---|
| RM-274 | Dans la modification d'un seul créneau de parcours (Agenda) : toute séance peut être désactivée, même sans pastille sur les autres créneaux, tant qu'au moins une séance reste active ; l'ordre des séances peut être modifié et il est conservé pour ce créneau seulement, l'enchaînement suivant cet ordre. Ces choix appartiennent au groupe « séances » du créneau, protégé d'un changement global de la routine (D-536). La routine et ses autres créneaux ne changent pas. |

### RM-275 — Occurrences d'une routine et période de son programme (D-564, 23/11/2026)

[Remplacé pour la cible le 10/12/2026 par D-635 : bornage strict, plus d'occurrence future hors période pour une routine rattachée ; comportement implémenté inchangé.] Une occurrence appartient au programme de sa routine seulement si sa date est comprise dans la période du programme ; sinon elle est sans programme. La suppression d'un programme avec ses routines ne supprime que les créneaux à venir compris dans sa période. Une routine appartient à un seul programme à la fois. Les dates de la routine suivent D-567 (fin et début ramenés à la période en cas de suppression ; extension = occurrences hors programme). Au rattachement ou à la modification d'une routine qui a des créneaux à venir hors de la période, l'utilisateur choisit de les garder (par défaut, hors programme) ou de les supprimer (D-566) ; les créneaux réalisés ne sont jamais touchés. Voir [compléments du 23/11/2026](../KODJO-Programme-recette-2026-11-23.md) § 4.

### RM-276 — Trace d'une occurrence supprimée (D-568, 23/11/2026)

Une occurrence prévue par la répétition d'une routine et supprimée depuis l'Agenda reste enregistrée à l'état « Supprimée » : affichée en gris dans l'Agenda, rétablissable tant que sa date n'est pas passée, exclue du taux de réalisation. Une suppression qui porte sur la routine ou le programme ne laisse aucune trace ; un créneau ajouté à la main ou un créneau unique supprimé disparaît. Les séances réalisées sont toujours conservées. Voir [compléments du 23/11/2026](../KODJO-Programme-recette-2026-11-23.md) § 6.


## Complément cible — programmes, phases, paliers et repos (09/12/2026)

**Conception en cours, non implémentée — [D-628 à D-635, D-668](07%20%E2%80%93%20Registre%20des%20d%C3%A9cisions%20de%20conception.md).** Règles cibles : exclure les occurrences et rappels du programme pendant les repos ; reprise automatique sans recréation de routine. Une semaine de repos toutes les cinq semaines calendaires = S5, S10, etc., pour l'exemple ancré au début du programme. Le mode A substitue le repos aux périodes actives ; B conserve la durée d'entraînement et prolonge le programme. Recalcul prospectif, pas de réaffectation du passé. Le repos seul ne déclenche pas une transition d'exécution ; la règle de palier est unique par routine. Les règles RM-275/276 actuelles restent distinctes de cette cible ; points temporels détaillés ouverts dans D-629/630/631/632.

[Remplacé pour la cible le 10/12/2026 par D-633 (Revue indépendante du 10/12/2026, B01) : aucune modale D-631 ; le choix intégré aux périodes (par défaut) ou inséré entre les périodes est une valeur de la phrase de réglage, suivie de sa conséquence, avec le contrôle de compatibilité ; périodes calendaires de 7 jours alignées sur la semaine du calendrier de l'appareil, sans jour de référence ni choix du jour ; périodicité du repos tous les X jours ou toutes les N semaines. Les exemples A/B et la règle du multiple de 7 jours (calendaire + inséré) restent valables. Texte d'origine conservé.] [Statut au 10/12/2026 (Revue indépendante du 10/12/2026) : fin manuelle ou conditionnelle de phase supprimée, écart phases / programme (dernière phase étendue, dépassement signalé) et changement de mode (interdit dès qu'une occurrence est passée ou commencée) tranchés par D-633 ; valeur de la règle de transition et dernier palier tranchés par D-668 ; ancrage du repos au début du programme (D-633). Restent ouverts : premier et dernier repos, insertion selon la maille, durée des paliers pendant un repos, période calendaire partielle (arbitrages A02 à A06 de la revue). Texte d'origine conservé.] D-632 : le programme fixe la maille commune des phases (glissant N jours, 7 par défaut ; fixe 7 jours, jour de référence modifiable, lundi par défaut). La phase prescrit un nombre de périodes. Repos par substitution : conservation de la durée, deux modes ; repos par addition : durée libre en glissant, multiple de 7 jours en fixe. A/B restent les choix de la modale D-631, B indisponible si incompatible. La cadence des repos périodiques est calendaire et indépendante de N jours (7 × nombre de semaines entre débuts successifs). La récurrence existante en jours permet un cycle de 9 jours, sans extension des règles RM-253–257 ; 7 créneaux de rotation ne signifient pas 7 jours. Recalcul prospectif, historique protégé. À clarifier : fin manuelle/conditionnelle hors jour de référence en fixe, durée non multiple de la maille, changement du mode/maille en cours. Les règles de durée des paliers pendant repos restent ouvertes (D-629/631).

D-633 : une phase se termine à la fin de sa durée ; [Remplacé le 10/12/2026 par D-670 pour le décalage : choix entre décaler la fin du programme et compenser sur la phase suivante.] « Terminer la phase » avance la transition (fin de semaine en calendaire) et décale en bloc les phases suivantes ; changement de mode interdit dès qu'une occurrence est passée ou commencée ; repos intégré = date de fin inchangée, inséré = date de fin reportée ; un passage de palier qui tombe dans un repos est décalé selon l'intégration choisie ; la périodicité d'un repos ajouté en cours de programme se compte depuis le début du programme.

D-672 : le plan du programme compte en séances ; « réalisées » = séances complétées, « prévues » = séances des occurrences de la période hors supprimées et hors repos ; durée réalisée = durée enregistrée des séances complétées. Le choix de vue du plan est mémorisé par programme et ne modifie pas le programme.

D-635 : bornage strict ; contrôles au rattachement, à la modification des bornes de la routine ou du programme, bornes liées suivies, de la fréquence et de la composition ; ni suppression ni fusion automatiques en cas de recouvrement ; recalcul des seules occurrences futures et rappels.

D-668 : nature « À la transition de phase » : un passage de palier à chaque transition vers la prochaine phase d'exécution (reprise après repos exclue, D-629/D-630) ; un palier aux valeurs identiques permet de franchir une transition sans changement ; une fois le dernier palier atteint, plus aucun passage jusqu'à la fin de la routine.

D-669 : règles de calcul des repos, des phases et des transitions, avec exemples datés : [calendrier d'un programme](../KODJO-Programme-calendrier-repos-phases-2026-12-10.md) (premier repos à la fin du premier intervalle, durée de repos inférieure à la cadence, période calendaire partielle permise, palier en durée suspendu pendant un repos inséré, créneaux complétés comptés).

D-671 : paliers d'une routine, règles retenues de la PR #464 et franchissement adapté : [réconciliation des paliers](../KODJO-Paliers-reconciliation-2026-12-10.md).

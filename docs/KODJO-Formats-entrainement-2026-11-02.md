# Mise à jour des spécifications — Formats d'entraînement et portage du format par le circuit

**D-499 — précision validée par Hermann le 06/11/2026 :** « Valider les paramètres » apparaît uniquement lorsqu’une seconde étape est nécessaire et ouvre le récapitulatif sans enregistrer dans la séance. Dans ce cas, la coche du questionnaire reste grise et inactive. Sans seconde étape, la coche enregistre dans la séance lorsque les données sont complètes et cohérentes. Dans le récapitulatif, elle devient bleue et active lorsque les données sont complètes et cohérentes, puis enregistre dans la séance. Death by à un mouvement : questionnaire → coche → Composition, sans récapitulatif ; à deux mouvements : questionnaire → « Valider les paramètres » → récapitulatif → coche → Composition. L’enregistrement reste un ajout au brouillon de Composition, sans sauvegarde définitive de la Séance. Cette précision supersède la suppression générale du bouton dans les questionnaires ; les autres validations par coche restent applicables.

> **Révision du 05/11/2026 :** validation des modales de Format par la coche de l’en-tête (D-499) et « + Ajouter » en mode catalogue direct (D-500) — [KODJO-Catalogues-cartes-modales-2026-11-06](KODJO-Catalogues-cartes-modales-2026-11-06.md) §1–§2.

**Référence active — mise à jour du 5 novembre 2026.** [Complément final validé du 5 novembre](sources/formats-2026-11-05/KODJO-Complement-Parcours-creation-2026-11-05.md) ; [base du 4 novembre](sources/formats-2026-11-04/KODJO-Mise-a-jour-ecrans-formats-consolidee-2026-11-04_finale.md). Les règles ci-dessous constituent la cible ; elles ne prouvent pas leur réalisation. Les archives OpenSpec restent inchangées.

Figma : fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » (`510:101`). Les noms exacts des frames sont des références ; les paramètres, parcours et règles ci-dessous constituent la cible fonctionnelle. Galerie et statut des exports : chapitre 06, ancre formats-galerie. La configuration appartient à PRE-9 ; le moteur spécialisé reste PRE-10/11.

**Sujet différé B10 :** la représentation et le lancement d’un Format sans Mouvement sélectionné, notamment par un accès direct au minuteur, sont mis de côté. Aucune création d’un Exercice « Mouvement libre », dispense de champs obligatoires ou nouveau parcours de lancement n’est validé ici. Les références graphiques à un état sans mouvement ne suffisent pas à autoriser ce comportement.

## 0. Mise à jour du 30/11/2026 — le Format, objet unique de la composition (D-618 à D-621)

Décisions de Hermann du 30/11/2026, classe B. Cette section est normative : elle remplace en partie §1, §2 (blocs et buy-in de l'AMRAP), §6.1 et §10 ci-dessous, dont le texte d'origine est conservé et annoté. Elle décrit la cible ; elle ne prouve pas sa réalisation (domaine, schéma et écran de Composition restent à développer). Aucune reprise de données n'est prévue : les séances existantes sont supprimées avant le changement. [Remplacé le 02/12/2026 (plan du lot « Format objet », réponses de Hermann, D-625, D-626) : les séances existantes sont migrées (migration 046), avec sauvegarde automatique de la base avant la migration ; les séances non migrables restent intactes et sont listées pour arbitrage.]

### 0.1 Structure (D-618)

- Une séance contient des cycles, des circuits, des exercices et des formats. Un cycle contient des circuits, des exercices et des formats. Un circuit standard contient des exercices et des formats ; un circuit ne contient jamais un autre circuit.
- Un Format (AMRAP, For time, Death by, EMOM « dans chaque intervalle ») est toujours porté par un conteneur de Format de 1 à n mouvements, avec d'éventuels buy-in et buy-out. Il ne contient jamais de circuit. Il n'existe plus d'Exercice formaté autonome distinct du Circuit porteur : passer d'un à deux mouvements ne change ni l'objet ni la façon de l'insérer.
- Un Format se comporte comme un exercice : il s'ajoute, se déplace, se répète et se déplie sur place de la même façon dans une séance, un circuit ou un cycle. Le nombre de mouvements est un détail de son contenu. Les réglages de membre (rôle, incrément, intervalle propre au membre) sont les réglages des lignes du Format.
- Restent des exercices (ou des circuits standards d'exercices) : l'EMOM à un mouvement, l'EMOM « À la suite » et l'EMOM « En alternance » (§10), le Tabata et les Intervalles 30/30. Les modèles Renforcement, Gainage · Mobilité, Superset, Progression, À l'échec et Libre préremplissent une séance libre et ne portent aucun Format.
- Aucun Point d'arrêt à l'intérieur d'un Format.

### 0.2 Formats dans un circuit ou un cycle (D-620)

| Élément | Circuit groupé | Circuit alterné | Cycle |
|---|---|---|---|
| AMRAP, For time, Death by (1 à n mouvements) | Admis ; joué en entier à chaque tour ; la récupération du circuit sépare les passages | Refusé | Admis |
| EMOM « dans chaque intervalle » | Admis, comme ci-dessus | Refusé | Admis |
| EMOM à un mouvement | Admis | Admis, si le circuit alterné ne contient que des exercices EMOM | Admis |

Un circuit alterné contient soit uniquement des exercices EMOM, soit aucun : la cadence à heure fixe de l'EMOM ne tient pas avec un exercice de durée libre. Dans un circuit groupé, chaque passage rejoue le Format depuis ses réglages initiaux et porte son propre résultat.

### 0.3 AMRAP sans blocs (D-619)

- L'AMRAP est une « Durée » imposée, jouée une fois. Il n'y a ni nombre de blocs, ni repos entre deux blocs, ni « Durée de chaque bloc ». Le tour de boucle est le seul niveau de répétition interne ; son résultat reste « tours complets + partiel du tour entamé ».
- Plusieurs AMRAP à la suite s'expriment par un circuit groupé (tours) ou un cycle ; le repos entre deux AMRAP est la récupération du circuit. Exemple : 3 × [AMRAP 5 min], 2 min de repos.
- Un buy-in placé dans l'AMRAP est refait à chaque passage, sur le temps de ce passage. Un buy-in unique se pose comme exercice avant le circuit. [Remplacé le 02/12/2026 (D-626) : le buy-in est joué une seule fois, au premier passage, sur le temps de ce passage ; il reste dans le Format.]
- Le For time suit la même règle de buy-in et de buy-out : refaits à chaque passage ; l'échelle repart du début et le temps est propre à chaque passage. [Remplacé le 02/12/2026 (D-626) : buy-in au premier passage, buy-out au dernier ; l'échelle repart du début et le temps est propre à chaque passage.]
- Death by dans un circuit groupé : chaque passage rejoue le Death by depuis son départ initial ; l'échec met fin à l'exécution de ce Format, puis le circuit continue.

### 0.4 EMOM (D-621)

- Le nombre de séries appartient à l'exercice (une série par intervalle) ; ce n'est pas un tour de circuit. « À la suite » et « En alternance » restent des circuits d'exercices EMOM ; « Dans chaque intervalle » est un Format à plusieurs mouvements, à N intervalles partagés. [Remplacé le 02/12/2026 — D-624 : le Format est un conteneur unique pour les quatre formats, EMOM compris, sans exception ; « À la suite » est une option du Format (mouvements enchaînés, chacun sur son intervalle), et l’enchaînement de plusieurs Formats relève du circuit ou du cycle (D-620) ; plus de « circuit standard portant le format » ni de Formats locaux. Texte d’origine conservé ci-dessus ; réécriture complète de cette section à faire avec le lot du Format objet.]
- Dans un circuit groupé, l'EMOM est admis : « 2 × [EMOM 10 min], 3 min de repos » est un circuit groupé de 2 tours avec une récupération ; sans récupération, c'est un EMOM plus long.


## 1. Règle de portage du format

Le Format est porté par l’Exercice autonome ou par le Circuit qui porte le temps commun ou coordonne la progression et la fin du défi :

- **un exercice autonome** : l’Exercice porte le Format (AMRAP, EMOM, For time, Death by). Un AMRAP à un seul mouvement crée toutefois un Circuit si le nombre de blocs dépasse 1, si le repos après chaque tour est supérieur à 0, ou si un buy-in est présent ; [Remplacé en partie le 30/11/2026 (D-618) : AMRAP, For time, Death by et EMOM « dans chaque intervalle » sont toujours portés par un conteneur de Format de 1 à n mouvements ; plus d'Exercice formaté autonome distinct, plus de conversion à deux mouvements — référence Formats §0.]
- **plusieurs exercices qui partagent un même temps**, ou un Death by coordonné en alternance : le Circuit porte le Format via **Format d’origine**. En Death by alterné, le portage de l’identité et de la fin collective au Circuit ne transfère pas l’intervalle des membres au Circuit.

Cas où le circuit porte le format :

| Format | Cas | Nature du circuit (fixée) | Temps porté par le circuit |
|---|---|---|---|
| AMRAP | Plusieurs exercices, plusieurs blocs, buy-in, ou un seul mouvement avec repos après chaque tour > 0 | Groupées | Durée de chaque bloc (saisie) |
| For time | Plusieurs exercices, ou buy-in / buy-out | Alternées (défaut) ou Groupées (mode « À la suite ») | Temps limite optionnel (section 11) |
| EMOM | Dans chaque intervalle | Groupées | Durée de chaque tour = intervalle |
| Death by | Dans chaque intervalle | Groupées | Intervalle commun ; tours « jusqu’à l’échec » |
| Death by | En alternance | Alternées | Pas de durée dans l’en-tête ; intervalles propres aux Exercices ; tours « jusqu’à l’échec » et arrêt collectif au premier échec |

[Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.] [Remplacé en partie le 30/11/2026 (D-618) : AMRAP, For time, Death by et EMOM « dans chaque intervalle » sont toujours portés par un conteneur de Format de 1 à n mouvements ; plus d'Exercice formaté autonome distinct, plus de conversion à deux mouvements — référence Formats §0.]

Tabata en alternance et EMOM en alternance créent des Circuits standards. Tabata, EMOM et Death by À la suite créent un Circuit standard groupé à un tour dès deux Exercices. Le Death by en alternance est un Circuit porteur du Format, au même titre que le Death by dans chaque intervalle (A2). [Remplacé le 02/12/2026 — D-624 : le Format est un conteneur unique pour les quatre formats, EMOM compris, sans exception ; « À la suite » est une option du Format (mouvements enchaînés, chacun sur son intervalle), et l’enchaînement de plusieurs Formats relève du circuit ou du cycle (D-620) ; plus de « circuit standard portant le format » ni de Formats locaux. Texte d’origine conservé ci-dessus ; réécriture complète de cette section à faire avec le lot du Format objet.]

Le Format est porté selon le partage temporel décrit ci-dessus. L’état du code est vérifié séparément ; aucune conformité applicative n’est déduite de cette spécification. Paramètres du Circuit :

- le paramètre **Format d'origine** : AMRAP | For time | EMOM | Death by, vide pour un circuit standard. Il est hérité du questionnaire à l'enregistrement du format, n’est pas modifiable. Il fixe la nature applicable au Circuit selon le tableau, sans faire apparaître un nouveau type de conteneur. Il ne fait pas du circuit un nouveau type : il indique à l'application le libellé de l'en-tête (« AMRAP », « For time »…), la nature fixée, l’affichage de la ligne Rôle et les paramètres compatibles à reprendre pour un Exercice qui entre ;
- la **Durée de chaque bloc** AMRAP et l’intervalle commun EMOM/Death by **dans chaque intervalle**, saisis et modifiables sur le Circuit porteur. Dans ces organisations groupées, un tour correspond à l’intervalle commun. En Death by **alterné**, chaque Exercice conserve son Intervalle, modifiable dans sa modale ; le Circuit n’affiche pas de durée. Un passage complet par les membres dure la somme de leurs intervalles, sans affichage trompeur d’un intervalle unique comme durée de tour ; [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
- la **nature du circuit**, fixée et non modifiable sur un circuit porteur d'un format (voir le tableau).

**Périmètre des modèles.** Quatre Formats spécialisés : AMRAP, EMOM, For time et Death by. Tabata et les cinq départs rapides (§9.2) sont des préconfigurations standards modifiables. Leur présence dans la même grille utilisateur ne crée pas six identités de Format dans le domaine. D-378 et FMT-01 sont remplacées sur cette classification.

**Identité et réglages.** Seul le paramètre Format d’origine est hérité du questionnaire et non modifiable. Les valeurs effectivement portées par le Circuit — durée de bloc/tour, compte fini applicable, intervalle commun en organisation groupée et temps limite — restent modifiables selon le Format. L’Intervalle du Death by alterné appartient à chaque Exercice et ne fait pas partie de ces valeurs de Circuit. Modifier une de ces valeurs ne retire pas le Format. La nature groupées/alternées reste fixée par le Format. Le régime « jusqu’à l’échec » du Death by ne devient pas un nombre fini de tours.

### 1.1 Regroupement des Exercices créés par un modèle

**Règle.** Dès que l'enregistrement d'un Format crée **au moins deux Exercices**, ces Exercices sont placés dans un **Circuit**. Il n'y a plus d'Exercices successifs posés à plat dans la Séance.

| Cas | Structure créée |
|---|---|
| Circuits porteurs d'un Format (AMRAP, For time, EMOM et Death by dans chaque intervalle, Death by en alternance) | Circuit porteur |
| Circuits standards déjà créés (Tabata et EMOM en alternance, Superset) | Circuit standard |
| **À la suite** (Tabata, EMOM, Death by) et départs rapides à plusieurs mouvements (30/30, Renforcement, Progression, À l'échec) | **Circuit standard, nature « groupées », 1 tour** | [Remplacé le 02/12/2026 — D-624 : le Format est un conteneur unique pour les quatre formats, EMOM compris, sans exception ; « À la suite » est une option du Format (mouvements enchaînés, chacun sur son intervalle), et l’enchaînement de plusieurs Formats relève du circuit ou du cycle (D-620) ; plus de « circuit standard portant le format » ni de Formats locaux. Texte d’origine conservé ci-dessus ; réécriture complète de cette section à faire avec le lot du Format objet.]

**Correspondance « À la suite ».** La nature « groupées » avec 1 tour reproduit exactement l'exécution À la suite : chaque Exercice fait toutes ses séries, puis le suivant démarre. Les paramètres des Exercices sont inchangés :
- la récupération entre les mouvements reste la Récupération de chaque Exercice, 0 s sur le dernier ;
- les durées sont identiques (Tabata À la suite : 8 min 50 s) ;
- les Exercices EMOM et Death by gardent leur propre Format, comme tout Exercice formaté simple dans un Circuit standard groupé : un Death by qui échoue termine ce membre, puis le Circuit passe au suivant ; les résultats restent distincts.

**Pourquoi.** Ce que l'utilisateur a composé en une fois est une unité : on le replie, on le déplace et on le supprime d'un seul geste, et l'en-tête dit comment il s'enchaîne. Le Circuit standard existe déjà et ne demande aucun nouveau paramètre.

**Dans la Séance.** Le Circuit s'affiche comme tout Circuit standard, avec pour titre le nom de son modèle (« Tabata », « Progression », §7.8) et en deuxième ligne « 1 tour · groupées ». Il reste librement modifiable (nombre de tours, nature, ajout ou sortie d'un Exercice) selon les règles des Circuits standards.

**Cas laissé de côté.** Le Format à un seul Exercice n'est pas traité ici : il garde son comportement actuel.

## 2. Correspondance des paramètres AMRAP

| Paramètre | Porté par | Champ / valeur |
|---|---|---|
| Durée | Exercice autonome : Durée de l’exercice — Circuit : Durée de chaque bloc | 12 min par défaut |
| Nombre de blocs AMRAP | Circuit | Nombre de blocs ; au-delà de 1, un Circuit est créé, même avec un seul mouvement |
| Repos entre deux blocs AMRAP | Circuit | Repos entre les blocs |
| Objectif par tour | Exercice | Nombre de répétitions (lu « par tour ») |
| Max | Exercice | Condition d'arrêt = À l'échec ; l’objectif et l’incrément sont grisés et inactifs, sans masquer ; Charge reste modifiable [Remplacé le 26/11/2026 par D-607 point 7 pour l'AMRAP : la Condition d'arrêt se choisit librement, « À l'échec » ou « À l'objectif », l'option n'est plus grisée dans une boucle de plusieurs mouvements ; le terme « Max » disparaît au profit du terme unique « À l'échec ». For time inchangé : toujours à l'objectif, ligne non affichée.] |
| Incrément | Exercice | Nouveau champ **Incrément par tour**, ≥ 0, mode Répétitions uniquement |
| Repos après chaque tour de boucle | Dernier Exercice de la boucle à l’enregistrement | Initialise sa Récupération ; les autres Exercices de boucle sont initialisés à 0 s ; buy-in fixé à 0 s |
| Buy-in | Exercice | **Rôle dans le circuit** : Buy-in, sinon Tour par défaut ; plusieurs buy-in possibles |
| Organisation | — | Sans objet : les exercices s'enchaînent dans l'ordre |

[Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]

### 2.1 Blocs AMRAP et tours de boucle

Deux niveaux sont distincts :
- **bloc AMRAP** : effort complet borné par sa durée configurée ; Nombre de blocs AMRAP / nombre de blocs du Circuit compte ces blocs ;
- **tour de boucle** : passage par les mouvements de la boucle à l’intérieur d’un bloc ; Incrément par tour et Repos après chaque tour concernent ce niveau.

Chaque bloc dispose de sa durée complète et redémarre ses objectifs et incréments aux valeurs initiales. Exemple : 3 blocs de 12 minutes, séparés par 2 minutes de repos ; le résultat est conservé séparément pour chacun des trois blocs. Le Circuit emploie **bloc(s)** : « AMRAP · 3 blocs · groupées ». Le questionnaire affiche **Durée**, **Nombre d’AMRAP** et **Repos entre deux AMRAP** ; ces deux dernières lignes comptent les blocs et leur repos, sans désigner les tours de boucle. « Tour » reste réservé à la boucle et à son résultat. Les noms fonctionnels Nombre de blocs et Repos entre les blocs désignent ces mêmes réglages, sans créer de données supplémentaires. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]

Le buy-in est effectué une seule fois dans tout le Circuit. Il consomme le temps du premier bloc uniquement ; les blocs suivants commencent directement par la boucle. [Remplacé le 30/11/2026 (D-619) : le buy-in placé dans l'AMRAP est refait à chaque passage, sur le temps de ce passage ; un buy-in unique se pose comme exercice avant le circuit — référence Formats §0.]

### 2.2 Repos après un tour de boucle

Un AMRAP à un seul mouvement avec un Repos après chaque tour supérieur à 0 crée un Circuit d’un seul membre, même pour un seul bloc (A3). Exemple : 10 burpees puis 30 s de repos, répétés dans les 12 minutes ; le repos est appliqué à chaque tour de boucle. Un exercice autonome AMRAP n’est donc créé que sans ce repos, sans buy-in et pour un seul bloc. [Remplacé en partie le 30/11/2026 (D-618) : AMRAP, For time, Death by et EMOM « dans chaque intervalle » sont toujours portés par un conteneur de Format de 1 à n mouvements ; plus d'Exercice formaté autonome distinct, plus de conversion à deux mouvements — référence Formats §0.]

Le questionnaire initialise la récupération du dernier Exercice de la boucle à la valeur du Repos après chaque tour. Les autres membres sont initialisés à 0 s et le buy-in reste à 0 s. Exemple : A → B → récupération → A → B.

Cette récupération est comprise dans la durée AMRAP : le chronomètre continue. À l’échéance, le bloc se termine, y compris pendant cette récupération ; le repos entre deux blocs AMRAP s’applique ensuite s’il reste un bloc. Les deux repos ne sont pas confondus.

Après enregistrement, la récupération appartient à cet Exercice et se règle dans sa modale. Elle le suit s’il est réordonné ; elle n’est pas transférée automatiquement au nouveau dernier membre. La préconfiguration « après chaque tour » décrit donc l’organisation produite à l’enregistrement, pas un nouvel objet de repos indépendant de l’Exercice.

## 3. Rôle dans le circuit, modes et incréments

**Rôle dans le circuit.** Dans un Circuit AMRAP ou For time, chaque Exercice porte un **Rôle dans le circuit** (libellé à l'écran : « Rôle »), qui remplace le champ « Passage » (Une fois / À chaque tour). Ce concept est distinct du Format porté par l'Exercice : le Rôle dit sa place dans l'organisation, pas ce qu'il fait.
- **AMRAP** : **Buy-in | Tour**. Pas de buy-out : l'échéance termine le bloc (puis sa clôture, et le bloc suivant ou la suite de la Séance) ; un travail après l'AMRAP n'est pas compté dans son temps et se compose comme l'élément suivant de la Séance ;
- **For time** : **Buy-in | Tour | Buy-out**.

La ligne n'existe que dans ces deux Circuits, et y est toujours présente ; « Tour » par défaut. Le rôle est une donnée explicite : la position en découle, et non l'inverse.

**Le rôle fixe la zone.** Le Circuit est découpé en trois zones dans cet ordre : buy-in, tour (la boucle), buy-out.
- Passer un Exercice en Buy-in le place à la fin de la zone buy-in ; en Buy-out, à la fin de la zone buy-out ; revenir à Tour le place en tête de la boucle. Un Exercice ajouté après coup peut ainsi prendre l'une ou l'autre position.
- Le glisser-déposer réordonne à l'intérieur d'une zone ; changer de zone passe par le Rôle, pour qu'un geste imprécis ne transforme pas un Exercice en buy-in.
- **Plusieurs buy-in sont autorisés** (par exemple 1000 m de rameur puis 50 burpees avant l'AMRAP), ainsi que plusieurs buy-out en For time. Ils s'enchaînent dans l'ordre, une seule fois. En AMRAP, les buy-in consomment le temps du premier bloc uniquement.
- **Au moins un Exercice reste en Tour** : pour le dernier Exercice de la boucle, les options Buy-in et Buy-out sont désactivées ; il ne peut pas non plus être supprimé ni sorti du Circuit tant qu'un buy-in ou un buy-out reste présent (message court invitant à passer d'abord un autre Exercice en Tour).
- **Changer de rôle** ne perd rien : passer en Buy-in ou Buy-out conserve l'Incrément et la Récupération de l'Exercice sans les appliquer (ligne grisée, Récupération à 0 s) ; revenir à Tour les rétablit. En For time, un Exercice à l'échec passé en Buy-in ou Buy-out passe À l'objectif, son objectif « à renseigner ».

**Ce qu'impose un buy-in ou un buy-out.** Pas d'incrément (ligne grisée), une seule exécution, Récupération 0 s verrouillée. [For time — remplacé le 14/11/2026 (règles de Hermann FT-1, FT-4) : la zone buy-in ou buy-out s'exécute une fois, mais chaque exercice y porte ses propres séries (au moins une, identiques ou variables).] Condition d'arrêt :
- **AMRAP** : À l'objectif ou **À l'échec** (par exemple un max de pompes avant l'AMRAP). Le temps passé est pris sur le premier bloc. « Terminé » lance immédiatement la boucle : aucune saisie ne s'intercale pendant que le temps du bloc court. Les répétitions réalisées sur le buy-in se saisissent **à la clôture du bloc**, avec le résultat de l'AMRAP (tours complets et partiel) ; [Remplacé le 30/11/2026 (D-619) : le buy-in placé dans l'AMRAP est refait à chaque passage, sur le temps de ce passage ; un buy-in unique se pose comme exercice avant le circuit — référence Formats §0.]
- **For time** : À l'objectif uniquement. Le résultat est le temps mis pour finir : un buy-in ou buy-out à l'échec le rendrait dépendant de l'effort fourni sur le max, et non comparable d'une séance à l'autre. « For time puis max en 1 min » se compose avec deux éléments successifs.

**Mode.** Un buy-in ou un buy-out peut être en **Répétitions ou en Durée** (par exemple 2 min de rameur) ; la cible est le Nombre de répétitions ou l'Objectif de durée selon le Mode. En For time, une durée fixe s'ajoute au chrono sans fausser le résultat. Revenir à Tour rend l'Incrément et la Récupération modifiables.

La modale d'un buy-in n'a ni ligne Séries ni ligne Pause : aucune modale AMRAP n'a de Séries, le tour en tient lieu, et le temps qui suit le buy-in est sa Récupération.

**Incrément par tour (AMRAP).** Ligne toujours présente, +0 par défaut, signe positif/négatif ; calcul borné à 1 dans l’unité, sans fin automatique de boucle. Inactif pour Buy-in et À l’échec. [« +0 par défaut » remplacé le 26/11/2026 (recette iPhone, après-midi), réponse de Hermann : « fond rouge lorsque la donnée n'est pas renseignée, +0 rép. lorsqu'elle a été renseignée » — aucune valeur par défaut : un incrément jamais saisi reste absent (« — » sur fond rouge dans la modale, ✓ indisponible ; « — » sans fond rouge sur une ligne inactive), un 0 saisi s'affiche « + 0 rép. » ; absent, aucun incrément n'est appliqué à l'exécution. Registre D-607.] [Complété le même jour, Hermann : « "—" veut dire que soit l'information manque si elle est active, soit elle n'est pas pertinente si elle est grisée » ; « Ça ne doit pas être possible, soit il est égal à 0 et c'est voulu, soit il manque et les paramètres doivent être renseignés, l'utilisateur ne peut pas valider. » — l'AMRAP est toujours à volume croissant (interrupteur retiré) ; un exercice de la boucle (hors À l'échec) sans incrément est « Paramètres à compléter » : carte en rouge dans la Composition, séance non lançable, ✓ de la modale indisponible, page du format non validable. Buy-in et À l'échec : jamais requis. « absent, aucun incrément n'est appliqué à l'exécution » ne vaut plus que pour eux.]
- Rôle Buy-in : pas de tour suivant ;
- Condition d'arrêt À l'échec : pas d'objectif chiffré à augmenter.

Le For time n'a pas d'Incrément par tour.

**Modale For time d'un Exercice seul.** Les séries peuvent être **variables** (21 / 15 / 9, cas le plus courant) ou **identiques** (par exemple 5 × 20 burpees) : le For time fixe un travail fait le plus vite possible, sans imposer sa forme. L'écran « For time — Modale exercice, standard » montre l'état initial cohérent avec le questionnaire : « 3 séries variables » sélectionné, 21 / 15 / 9 répétitions, pauses à 0 s.

[Précisé le 25/11/2026 (D-604, § 9.7) : dans la modale, Séries (tableau des répétitions et pauses) ; en buy-in ou buy-out, Nombre de répétitions à la place de Séries ; ni durée maximum, ni Cadence, ni Récupération, ni Pause.] [« en buy-in ou buy-out, Nombre de répétitions à la place de Séries » — remplacé le 29/11/2026 (recette iPhone, classe B, registre D-604) : buy-in et buy-out ont la ligne Séries (identiques ou variables) et son tableau ; le nombre de séries donne les colonnes du bloc sur la page, trois visibles à la fois.]

**Boucle du For time.** Un Exercice de rôle Tour peut être en Répétitions ou en Durée (par exemple « 3 tours : 20 burpees, puis 30 s de gainage » : le chrono mesure toujours la performance). **Au moins un Exercice de la boucle (Rôle Tour) reste en Répétitions** ; les buy-in et buy-out ne comptent pas (décision de Hermann du 16/11/2026, recette mp-duree-refusee : « Les mouvements en buy-in et buy out doivent être exclus de cette vérification. Il faut au moins un exercice en répétition sur les exercices en boucle. ») : le travail de la boucle ne doit pas être entièrement défini par des durées fixes. Pour le dernier Exercice en Répétitions de la boucle, l’option Durée est refusée, avec un message court ; un buy-in ou un buy-out peut toujours passer en Durée. [Remplacé le 16/11/2026 : « Au moins un Exercice de l’ensemble du Circuit reste en Répétitions, buy-in et buy-out compris : le travail du Circuit ne doit pas être entièrement défini par des durées fixes. Pour le dernier Exercice en Répétitions du Circuit, l’option Durée est désactivée, avec un message court. »] [Message court remplacé le 12/12/2026 (D-685) : l’option reste désactivée, sans message.] Ce contrôle s’applique aussi à la suppression, au déplacement hors du Circuit et aux autres modifications de mode. Une boucle entièrement en Durée est possible si un buy-in ou un buy-out reste en Répétitions.

**Données et développement.** Le champ « Passage » (Une fois / À chaque tour) devient « Rôle dans le circuit » (Buy-in / Tour / Buy-out). La règle qui réservait « Une fois » au premier ou au dernier Exercice, la limite à un seul buy-in et l'interdiction de dupliquer isolément un buy-in sont retirées : dupliquer un buy-in crée un second buy-in, exécuté une seule fois, placé juste après l'original dans la zone buy-in ; il en va de même pour un buy-out, dont la copie est placée juste après l'original dans la zone buy-out. Les règles de réordonnancement des buy-in et buy-out (§6, points 4 et suivants) sont remplacées par le découpage en zones ci-dessus.

**Point ouvert, à décider séparément : la distance.** KODJO ne connaît que les Modes Répétitions et Durée. Un Mode Distance (en mètres) toucherait la saisie, l'exécution, les résultats et les records de tous les formats ; il n'est pas introduit par cette règle.

**Écrans :** ligne « Rôle » sur « AMRAP — Modale exercice, buy-in », « … dans un circuit », « … dans un circuit, durée à l'échec », « For time — Modale exercice, dans un circuit » et « … buy-in ou buy-out » ; Durée activable sur les modales de buy-in et buy-out et sur « For time — Modale exercice, dans un circuit », et À l'échec sur « AMRAP — Modale exercice, buy-in » ; ligne Incrément grisée sur « AMRAP — Modale exercice, buy-in », « … simple, à l'échec (Max) » et « … dans un circuit, durée à l'échec ».

**AMRAP simple :** Mode Répétitions ; en Circuit, Répétitions ou Durée. Le guidage de cadence AMRAP/For time reste facultatif et sans incidence sur les durées, cibles, transitions et comptages réels.

## 4. Résultat

- Chaque bloc AMRAP possède son propre résultat : **tours de boucle complets + partiel du tour entamé**. Le rang de boucle et l’incrément redémarrent à chaque bloc. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
- Le total des répétitions est calculé à partir de la séquence (volumes, incréments, buy-in) lorsque tous les exercices sont en répétitions.
- Les répétitions d'un exercice à l'échec sont saisies par l'utilisateur.

## 5. Affichage dans la séance

- En-tête du Circuit AMRAP : « AMRAP · N bloc(s) · groupées », avec la Durée de chaque bloc en bleu, modifiable ; le titre peut être renommé sans modifier cette organisation. « 1 bloc » et « 3 blocs » désignent des efforts chronométrés ; « 7 tours » désigne le résultat de la boucle (§2.1). [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
- Exercice de Rôle Buy-in ou Buy-out : la carte affiche ce Rôle à la place de la récupération, aligné à droite. Le libellé dépend de la donnée Rôle, jamais de la seule position.

## 6. Ajout et retrait d'exercices dans un circuit porteur d'un format

Tout Exercice ajouté ou déplacé dans un Circuit porteur d’un Format suit les règles du Circuit d’arrivée. Il reprend ses paramètres compatibles ; les valeurs incompatibles ou ambiguës restent à renseigner. Aucun calcul de conversion arbitraire et aucune confirmation de perte ne sont ajoutés. [Précisé le 01/12/2026 (Hermann, D-622) : un Format est un conteneur (D-618) ; « Circuit porteur d'un Format » s'entend du conteneur de Format. Un exercice ajouté ou déplacé dans un format, libre ou venant d'un autre format, prend les paramètres d'exécution du format et reprend ses valeurs propres compatibles ; les valeurs incompatibles ou ambiguës sont à renseigner (champ rouge, trait horizontal) et l'exercice reste « Paramètres à compléter » tant qu'il en manque. Les valeurs reprises ne sont pas signalées (le principe actuel est conservé).]

1. **Entrée d’un Exercice libre ou déjà formaté** :
   - conserver les valeurs directement compatibles avec la prescription d’arrivée ;
   - des séries à cible commune permettent de reprendre cette cible ; des séries à cibles différentes ou un mélange chiffré/échec ne donnent lieu ni à une somme, ni à une moyenne, ni au choix automatique d’une série : les champs concernés restent à renseigner ;
   - conserver la charge commune, les phases et les côtés compatibles ; si les charges ou d’autres paramètres varient de façon incompatible, les valeurs concernées restent à compléter ;
   - dans l’AMRAP en Circuit, conserver le mode Durée s’il est applicable et son Objectif de durée par passage ; la Durée globale propre de l’Exercice n’est plus portée localement ;
   - appliquer les valeurs imposées du Format d’arrivée ; initialiser le Rôle à Tour et l’incrément à 0 si aucun incrément compatible n’est repris ;
   - compléter dans la modale existante, avec les contrôles habituels de validation. Pas de questionnaire de conversion supplémentaire et pas de confirmation de perte.
2. **Exercice sorti du Circuit** : choix de la section 13 entre « Conserver le format d’entraînement » et « Adopter un format d’entraînement libre ». Ce choix de destination reste présent ; aucune confirmation de perte supplémentaire. [Remplacé le 01/12/2026 (Hermann, D-622) : plus de choix de sortie ni de confirmation. Un exercice sorti d'un format devient un exercice libre, avec tous ses paramètres : paramètres compatibles repris, autres à compléter (« Paramètres à compléter », rouge, si une valeur manque). Il n'existe plus d'exercice autonome portant un format (D-618). Le dernier exercice sorti supprime le format vide, comme pour un circuit (§6.7). Un buy-in ou buy-out sorti devient libre, inchangé. Les circuits d'exercices EMOM « À la suite » / « En alternance » restent régis par §0.4 (validation en attente).]
3. **Exercice déjà formaté, de même Format ou d’un autre** : entrée autorisée selon le point 1. Les règles d’arrivée remplacent le contexte précédent sans imbriquer deux Formats.
4. **Buy-in et buy-out** : zones, réordonnancement interne, duplication, modes et conditions d’arrêt selon §3. La copie s’insère après l’original dans sa zone et s’exécute une fois. Sortir un buy-in/out le rend libre sans choix de conservation de Format ; son Rôle disparaît, paramètres compatibles conservés et autres à compléter. Les garde-fous du dernier membre Tour et du dernier membre en Répétitions For time s’appliquent aussi aux suppressions et sorties.

5. **Paramètres applicables dans les Circuits porteurs d’un Format** :

| Circuit | Paramètres de l’Exercice | Paramètres portés par le Circuit / retirés de la saisie locale |
|---|---|---|
| AMRAP | Mode Répétitions ou Durée ; cible par passage ou À l’échec ; Incrément par tour signé en Répétitions ou Durée ; Rôle ; Récupération ; autres paramètres standards compatibles | Séries et durée globale ; l’Objectif de durée d’un passage reste local en mode Durée |
| For time | Mode Répétitions ou Durée sous la garde du §3, Condition d’arrêt À l’objectif ; Séries identiques ou variables, nombre = nombre de tours ; Cadence facultative sans incidence sur les durées ; Rôle ; Récupération initiale 0 s ; Durée de l’exercice héritée, grisée | Borne temporelle et compte du Circuit ; la borne reste rappelée en lecture seule, exception explicite au retrait (§11) |
| EMOM dans chaque intervalle | Mode Répétitions par défaut ou Durée, Condition d’arrêt, cible chiffrée propre au mode, Charge, Récupération initiale 0 s ; autres paramètres standards compatibles | Séries, Intervalle, Durée de l’exercice [Remplacé en partie le 26/11/2026 par D-607 point 6 et D-608 point 1 : l'intervalle de chaque tour, porté par le circuit, est affiché dans la modale et modifiable ; le modifier pour un mouvement le modifie pour les autres ; il peut différer d'un tour à l'autre.] |
| Death by dans chaque intervalle | Mode Répétitions ou Durée, Condition d’arrêt À l’échec, objectif de départ, Incrément par intervalle ≥ 1, Cadence Sans, Récupération initiale 0 s | Compte ouvert et intervalle commun du Circuit ; durée globale non portée localement |
| Death by en alternance | Mode Répétitions ou Durée, Condition d’arrêt À l’échec, objectif de départ, Incrément par intervalle ≥ 1, **Intervalle propre modifiable dans la modale**, Cadence Sans, Récupération initiale 0 s | Identité Death by et compte ouvert au Circuit ; aucune durée dans son en-tête |

[Précisé le 25/11/2026 (D-604, § 9.7) : la modale « Paramètres d'exécution » d'un exercice déjà dans la séance n'affiche plus que les champs utiles dans son contexte — Phases du mouvement, Cadence, Durée de l'exercice (ou durée maximum), Récupération et Pause n'y figurent plus pour l'EMOM, l'AMRAP, le Death by et le For time ; les valeurs correspondantes restent celles de l'exercice.]

6. **Déplacement direct entre deux Circuits porteurs de Formats** : seule la règle d’entrée du Circuit d’arrivée s’applique. Les paramètres compatibles sont conservés et les autres à compléter, sans confirmation de perte, sans étape intermédiaire d’Exercice seul et sans choix de sortie du §13. Un Circuit ne se déplace pas à l’intérieur d’un autre Circuit.
7. **Dernier Exercice du Circuit** :
   - un Circuit porteur d’un Format réduit à un Exercice reste un Circuit ; pas de transformation automatique en Exercice formaté simple ;
   - lorsque le dernier Exercice sort, le Circuit vide est supprimé ; le §13 s’applique à cet Exercice, sauf buy-in/buy-out qui deviennent libres ;
   - si le dernier Exercice est supprimé, le Circuit vide disparaît.

### 6.1 Exercice formaté simple dans un Circuit standard (A5)

Cette opération est distincte de l’entrée dans un Circuit porteur d’un Format. D-15/D-16 restent applicables dans leur portée compatible avec A2 et A5 :

| Exercice autonome entrant | Circuit standard groupé | Circuit standard alterné |
|---|---|---|
| AMRAP | Admis ; chaque passage reprend le bloc complet depuis ses réglages initiaux | Refusé |
| For time | Admis ; chaque passage rejoue toute l’échelle depuis le début | Refusé ; le For time à plusieurs mouvements suit le Circuit porteur du §11 |
| EMOM | Admis ; bloc complet à chaque passage | Admis selon le cas du §10 ; compte de séries adapté au Circuit |
| Death by | Admis ; chaque nouvelle exécution repart du départ initial ; son échec termine uniquement l’exécution de ce membre, puis le Circuit poursuit | Refusé ; le Death by coordonné en alternance est créé par le questionnaire avec Format porté par le Circuit (§12) |
| Tabata et 30/30 préconfigurés | Règles des Exercices standards | Règles des Exercices standards ; aucune restriction Tabata N = 8 ni interdiction propre au 30/30 |

[Remplacé en partie le 30/11/2026 (D-620) : la matrice s'applique à tout Format de 1 à n mouvements — groupé : admis ; alterné : refusé ; l'EMOM à un mouvement reste admis en alterné si le circuit alterné ne contient que des exercices EMOM — référence Formats §0.]

A5 conserve explicitement la matrice : il ne supprime donc pas l’admission groupée de l’AMRAP et du For time. La phrase justificative de la contre-revue qui suggère de les exclure ne remplace pas cette décision. Il n’y a pas de temps partagé entre ces blocs autonomes : le Circuit groupé les rejoue successivement.

**Dépose Death by — décision complémentaire d’Hermann :** un Death by autonome ne peut pas entrer dans un Circuit standard alterné. Aucun transfert de Format ni conversion du conteneur n’est réalisé. En Circuit standard groupé, chaque passage rejoue le Death by depuis ses réglages initiaux ; l’échec termine uniquement l’exécution de ce membre, puis l’organisation du Circuit se poursuit. Ce cas reste distinct du Death by alterné coordonné créé par le questionnaire, dont le Circuit porte le Format et s’arrête collectivement au premier échec. Cette décision clôt l’articulation A2/A5.

Une boucle AMRAP ou For time doit conserver au moins un membre de Rôle Tour. [Précisé le 02/12/2026 (Hermann, D-634) : AMRAP, au moins un exercice de la boucle en Répétitions — supprimer ou sortir le dernier est refusé.] Le dernier membre Tour ne peut pas devenir buy-in/out, être supprimé ou sortir tant qu’un buy-in/out subsiste ; message invitant à passer d’abord un autre membre en Tour. For time : au moins un membre en Répétitions dans l’ensemble du Circuit (§3).

## 7. Parcours de composition

Une seule **modale de création** est ouverte depuis deux endroits :
- le bouton **Créer** du **Catalogue des séances** ;
- l'option **Créer un exercice** du menu Créer de la **Composition**.

Elle propose :
- **Exercice libre** : la fiche de création d'un exercice vierge, mouvement puis paramètres d'exécution (parcours existant « Ajouter un exercice ») [Remplacé le 26/11/2026 (D-608 point 5, § 9.10) : écran « Exercice libre — Choix du mouvement », puis page « Exercice libre », dans la même modale ; arrivées inchangées] ;
- **les Formats**, dans la grille à deux colonnes existante : chaque Format ouvre son questionnaire, puis son récapitulatif.

| Départ | Choix | Suite | Arrivée |
|---|---|---|---|
| Catalogue des séances, Créer | Exercice libre | Fiche de création : mouvement, puis paramètres [26/11/2026 : choix du mouvement, puis page « Exercice libre » — § 9.10] | Composition d'une **nouvelle** Séance, contenant cet Exercice |
| Catalogue des séances, Créer | Un Format | Questionnaire, récapitulatif, « Enregistrer dans la séance » | Composition d'une **nouvelle** Séance, contenant la structure du Format [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.] |
| Composition, Créer un exercice | Exercice libre | Fiche de création [26/11/2026 : choix du mouvement, puis page « Exercice libre » — § 9.10] | Retour à la Composition, Exercice ajouté |
| Composition, Créer un exercice | Un Format | Questionnaire, récapitulatif | Retour à la Composition, structure ajoutée |

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[04/11/2026 (essai adopté), Hermann : « Pourquoi la modale des formats ne bénéficie-t-elle pas de cet effet "lumière" qui est appliqué à la modale de présentation de la fiche des mouvements ? » ; « On garde cette modale native pour les questionnaires, les récapitulatifs, les fiches de mouvement. Applique-la aussi à la modale du format d'entraînement » ; « et l'utiliser aussi pour la modale du catalogue des mouvements lorsqu'on l'appelle à partir du bouton Créer » ; « On adopte le native d'iOS ». La fenêtre « Formats d'entraînement », le questionnaire, le récapitulatif et le Catalogue des mouvements ouvert par Créer sont des **feuilles natives iOS** (effet Liquid Glass du système) : la fenêtre Formats monte du bas, pleine largeur, ajustée à ses cartes ; un modèle ouvre son questionnaire **empilé** sur elle ; la croix du questionnaire et « Enregistrer dans la séance » reviennent à la Composition ; le voile est celui d'iOS ; fond blanc sur toute la hauteur de la feuille. Remplace la fenêtre centrée sur un fond voilé, la fermeture par tap sur le voile (non garantie par la feuille native, à constater en recette) et la règle « le voile déjà en place reste et accueille la modale » ; registre ch07, « Recette iPhone du 04/11/2026 ».]


- **Nouvelle Séance depuis le catalogue** : un nouveau **brouillon** de Séance est ouvert à l’arrivée dans la Composition, avec son contenu déjà en place. La sauvegarde définitive n’intervient qu’à la validation de la Composition ; son nom se saisit dans la Composition (le parcours Format n'affiche plus le nom de la Séance). Quitter la Composition sans enregistrer déclenche la confirmation d'abandon existante.
- **Fermer** la modale de création, le questionnaire (croix) ou la fiche de création sans valider : retour au point de départ, aucune Séance enregistrée créée ni modifiée. Le point de départ du parcours est conservé pour revenir au Catalogue ou à la Composition concernée, sans altérer son état antérieur.
- La modale de création remplace, depuis le catalogue, l'ouverture directe d'une Composition vide.

Le menu passe de cinq à **trois** options, dans cet ordre :
1. **Créer un exercice** : ouvre la modale de création (§1) ;
2. **Créer un circuit** : comportement actuel de « Ajouter un circuit » (choix de l'emplacement) ;
3. **Créer un cycle** : comportement actuel de « Ajouter un cycle ».

« Utiliser des mouvements existants » et « Utiliser un format d'entraînement » sont retirés du menu : la sélection d'un mouvement existant se fait dans la fiche de création (suggestions pendant la saisie du nom, ou mode catalogue), et les Formats sont dans la modale de création. Les autres règles du menu sont conservées : bouton + transformé en Annuler, voile, axe vertical (qui s'arrête à Créer un cycle), fermeture.

Questionnaires et récapitulatifs conservent les gabarits modaux, Retour au questionnaire et le contenu du parcours. Depuis le Catalogue, leur fond visuel ne vaut pas création ni sauvegarde d’une Séance vide. Le récapitulatif ajoute au nouveau brouillon ou au brouillon existant selon le point de départ ; la réédition d’un Circuit garde son parcours et son bouton distinct « Enregistrer les modifications » (§7.9). [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]

### 7.1 Questionnaire (« AMRAP — Questionnaire »)

Le questionnaire ne porte que les paramètres indépendants des mouvements.

- **Zone de contexte** : couleur et motif AMRAP, tagline sur deux lignes (« Douze minutes, autant de tours que vous pouvez. Aucun repos prescrit, on compte les tours. »).
- **Mouvements** : titre de section avec « + Ajouter », qui ouvre la saisie locale.
- **Ajout d’un mouvement** (tous Formats) : « + Ajouter » affiche un champ sous le titre, avec focus et clavier, et devient « Ouvrir le mode catalogue ». Le champ propose les Mouvements existants ; quitter une saisie vide referme le champ et rétablit « + Ajouter ». Les suggestions utilisent la petite carte « Carte — Mouvement sélectionné », variante Suppression=Aucune, avec filet des niveaux d’une famille. La carte montre nom et zones corporelles précédées de leur pastille (12 px gris), sans description tronquée. « Ouvrir le mode catalogue » reste dans la même modale de questionnaire : aucune navigation sortante ni modale de catalogue supplémentaire. La recherche reste visible avec le texte saisi et les résultats déjà filtrés ; croix d’effacement dès que le champ contient du texte. Filtrer, Trier et Replier / déplier les piles sont à droite sur la même ligne. Les petites cartes occupent la hauteur disponible jusqu’au bas de la modale, avec le filet des niveaux d’une famille, sans compteur « n familles · n mouvements ». « Ajouter » applique la sélection et referme ce mode ; « Fermer le mode catalogue » revient à la saisie sans ajouter de mouvement. La boucle permet la sélection multiple ; le buy-in, sous « Mouvement du buy-in », une sélection unique. [remplacé le 08/11/2026 : sélection multiple aussi pour le buy-in et le buy-out (For time), « + Ajouter » ajoute sans remplacer — demande de Hermann du 08/11/2026, registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples ».] [06/11/2026 : lien retiré ; « + Ajouter » ouvre directement le mode catalogue — D-500.]
- **Fiche du mouvement** : Dans le questionnaire et le récapitulatif, toucher la **photo** d’une petite carte ouvre la **Fiche du mouvement** en consultation seule, en modale par-dessus celle du Format, sur un second voile. Apparition par le bas, pleine largeur, coins hauts arrondis 24 px ; en-tête croix et titre « Fiche du mouvement », fond blanc et trait conservés. Nom, catégorie, zones corporelles, niveau, média, description et phases habituels ; aucun bouton d’action. Fermer restitue exactement l’état du parcours sous-jacent. Toucher le reste de la carte conserve son comportement existant.
- [Recette iPhone n° 3 et contre-recette n° 3 bis du 03/11/2026, Hermann, toujours applicables : même champ de saisie dans chaque section et à chaque étape (« + Ajouter » et « Changer » du récapitulatif) [« Changer » retiré le 08/11/2026 — registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples »] ; « faire défiler la liste vers le haut puis vers le bas, ou l'inverse, ou appuyer sur entrée, fait disparaître le clavier […] Le clavier ne doit pas disparaître avec ces mouvements » ; « appuyer sur entrer ou sur une autre partie de l'écran ne change rien, le clavier reste ouvert » (un toucher ailleurs ne quitte pas le champ) ; le cadre des suggestions descend jusqu'au clavier ; Fiche du mouvement : « La modale doit remonter au maximum jusqu'à la limite du titre de l'écran, et présenter tout le contenu de la fiche, sans espace blanc inutile en bas », sans bouton d'action. « Un appui court doit ouvrir la fiche du mouvement » (appui sur la carte) — remplacé le 04/11/2026 par l'appui sur la **photo** ci-dessus. Libellé « Ouvrir le catalogue » remplacé par « Ouvrir le mode catalogue » (04/11/2026), mode intégré à la modale au lieu d'une modale de catalogue séparée. Registre ch07, « Contre-recette n° 3 bis — 03/11/2026 ». Fusion du 04/11/2026 de `main` 560f87bd dans `pre9-bmad/dev`.] [05/11/2026, recette iPhone (constats c et d, Hermann) : précisé — « Faire défiler le résultat de la recherche vers le bas jusqu'au rebond de la limite : le clavier reste en place. Il devrait se retirer vers le bas (c'est le comportement dans le mode catalogue), et réapparaître si on met le focus sur la recherche » : un rebond au bout de la liste des suggestions retire le clavier (le texte et les résultats restent), le défilement ordinaire le garde ; le cadre des suggestions s'arrête au-dessus du clavier et laisse atteindre le dernier résultat ; un texte sans résultat garde le cadre, vide (« il faut laisser affichée la zone de recherche vide par-dessus »). Mode catalogue : « appuyer sur "Entrée" / "Bouton de clavier de recherche" devrait afficher le résultat de la recherche, fermer le clavier et enlever le focus de la zone de recherche. Cliquer dans la zone de recherche doit rouvrir le clavier. » Remplace, pour le rebond seul, « Le clavier ne doit pas disparaître avec ces mouvements » ; registre ch07, « Recette iPhone du 05/11/2026 — décisions de Hermann ».]
- **Paramètres d'exécution** : [05/11/2026, Hermann : « Un point à corriger pour tous les écrans questionnaires, récapitulatif : on utilise systématiquement le clavier pour renseigner les valeurs, plus aucun stepper et de roulette. L'appui sur suivant permet de passer d'une valeur à l'autre, aussi entre deux lignes ou d'une ligne à un tableau. » — valable pour tous les questionnaires et récapitulatifs des Formats : chaque valeur des lignes de paramètres se tape dans sa pastille (pavé numérique ; durée « MM:SS » remplie par la droite, comme dans les tableaux) ; la barre du clavier (Précédent, Suivant, Fermer) enchaîne les lignes dans l'ordre affiché puis les cases du tableau ; bornes appliquées à la saisie ; une case vidée garde sa valeur, sauf le Temps limite qui repasse à « Sans limite » ; une valeur « variable » demande la confirmation existante à l'entrée dans la case. Remplace le stepper − / + (« DSF / Forms / Valeur modifiable », stepper révélé au toucher) dans ces écrans ; registre ch07, « Recette iPhone du 05/11/2026 — décisions de Hermann ».]
  - Durée : 12 min ;
  - Nombre d’AMRAP : 1 (nombre de blocs) ;
  - Repos entre deux AMRAP : 2 min, affiché seulement si le Nombre d’AMRAP est supérieur à 1 ;
  - Repos après chaque tour de boucle : 0 s ; initialise la récupération du dernier membre (§2.2) ;
  - Buy-in : interrupteur, désactivé par défaut ;
  - Volume croissant à chaque tour : interrupteur, désactivé par défaut.
  [Remplacé le 26/11/2026 (recette iPhone, après-midi), Hermann : « il n'y a pas d'interrupteur développé, on les a tous abandonnés pour les formats et les paramètres » ; retrait des trois interrupteurs restants du questionnaire AMRAP demandé (« oui ») — Buy-in, Volume croissant et Avec charge retirés. Buy-in : un bloc est actif dès qu'il contient un mouvement (« + Ajouter » du bloc Buy-in, écran unique du 15/11) ; charge : réglée mouvement par mouvement ; Volume croissant : toujours actif, la colonne « Par tour » est toujours présente et l'Incrément de chaque exercice de la boucle (hors À l'échec) est requis. Registre D-607.]
- **Déroulé** générique (cases 1, 2, 3… n), calé en bas de l'écran, au-dessus de « Valider les paramètres » lorsque ce bouton est présent ; sinon l’espace libéré revient au contenu. Il réagit aux réponses.
- **Bouton** « Valider les paramètres » : apparaît uniquement lorsqu’une seconde étape est nécessaire ; la coche du questionnaire reste alors grise et inactive. Il ouvre le récapitulatif avec les réponses conservées, sans ajout à la Composition. « Enregistrer dans la séance » appartient au récapitulatif ; la sauvegarde définitive reste dans la Composition. [06/11/2026 : enregistrement porté par la coche ; bouton « Valider les paramètres » conservé uniquement si une seconde étape est nécessaire, coche du questionnaire alors grise — D-499 précisée le 06/11/2026.]
  [04/11/2026 (recette iPhone), Hermann : « Tabata : Après sélection des mouvements, le bouton d'action doit directement être "Enregistrer dans la séance". » — le Tabata n'a pas de récapitulatif : son questionnaire porte « Enregistrer dans la séance ». Remplace, pour le Tabata seul, « Valider les paramètres » et le récapitulatif ; registre ch07, « Recette iPhone du 04/11/2026 ».] [Étendu le 04/11/2026 (Hermann : « Tous les modèles sans tableau ») : 30/30, Renforcement, À l'échec et Superset aussi.]
- [03/11/2026 (recette n° 3), Hermann : « La sélection d'un mouvement fait directement passer à l'écran suivant du questionnaire (il faut rester sur l'écran et que le bouton d'action soit "Valider ces paramètres". » — toujours applicable, libellé « Valider les paramètres » depuis le 04/11/2026.]
- **Sans mouvement — B10 en attente** : la représentation « Mouvement libre », les conditions de validation sans Mouvement et le lancement direct d’un minuteur ne sont pas validés dans cette révision. Ne pas implémenter la règle antérieure « toujours actif, même sans mouvement » ni une obligation nouvelle déduite de son retrait. Le parcours d’ajout avec des Mouvements et les validations existantes restent la base de travail ; le cas sans mouvement sera traité séparément.

**État plusieurs blocs** : écran « AMRAP — Questionnaire, plusieurs blocs » (`11410:20361`). Trois blocs de 12 min avec deux repos de 2 min : **40 min** au total. Le déroulé affiche Bloc 1, repos, Bloc 2, repos, Bloc 3 ; les repos sont gris et sans libellé dans la frise, les largeurs proportionnelles aux durées. Cet exemple représente les blocs configurés, pas les tours de boucle réalisés. La ligne de repos entre blocs est conditionnelle ; le Repos après chaque tour de boucle demeure un réglage distinct. [Supprimé le 30/11/2026 (D-619) : plus d'état « plusieurs blocs » ; 3 × 12 min avec 2 min de repos s'exprime par un circuit groupé de 3 tours contenant l'AMRAP, avec une récupération de 2 min — référence Formats §0.]

### 7.2 Choix des mouvements (« AMRAP — Choix des mouvements »)

État « mode catalogue » du questionnaire existant, sans modale distincte ; sélection multiple des mouvements de la boucle. « Ouvrir le mode catalogue » reste dans la même modale de questionnaire : aucune navigation sortante ni modale de catalogue supplémentaire. La recherche reste visible avec le texte saisi et les résultats déjà filtrés ; croix d’effacement dès que le champ contient du texte. Filtrer, Trier et Replier / déplier les piles sont à droite sur la même ligne. Les petites cartes occupent la hauteur disponible jusqu’au bas de la modale, avec le filet des niveaux d’une famille, sans compteur « n familles · n mouvements ». « Ajouter » applique la sélection et referme ce mode ; « Fermer le mode catalogue » revient à la saisie sans ajouter de mouvement. La boucle permet la sélection multiple ; le buy-in, sous « Mouvement du buy-in », une sélection unique. [remplacé le 08/11/2026 : sélection multiple aussi pour le buy-in et le buy-out (For time), « + Ajouter » ajoute sans remplacer — demande de Hermann du 08/11/2026, registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples ».] [06/11/2026 : lien retiré ; « + Ajouter » ouvre directement le mode catalogue — D-500.]

### 7.3 Choix du buy-in (« AMRAP — Choix du buy-in »)

Affiché seulement si l’interrupteur Buy-in est activé. Mode catalogue dans la même modale, section « Mouvement du buy-in », sélection unique. « Ajouter » applique ce choix ; « Fermer le mode catalogue » revient sans ajout. [remplacé le 08/11/2026 : sélection multiple, comme pour la boucle ; « Ajouter » ajoute les mouvements choisis après les buy-in déjà présents, sans les remplacer ; de même pour le buy-out du For time — demande de Hermann du 08/11/2026 : « Il faut retirer la limite d'un exercice dans le questionnaire et le récapitulatif, c'est contradictoire avec la composition de séance. » Registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples ».]

[03/11/2026 (recette n° 3), Hermann, toujours applicable : « Activer Buy-in : la section Buy-in apparaît, le nom de l'autre section change (en boucle...) » ; « Il faut sélectionner le mouvement de Buy-in pour que le bouton d'action soit activé » ; désactiver Buy-in retire la section et son mouvement ; « changer de Buy-in doit effacer le mouvement avant de positionner le curseur sur le champ » (contre-recette n° 3 ter) [remplacé le 08/11/2026 : plus de « Changer » ; « + Ajouter » ajoute un buy-in de plus, un buy-in se retire par glissement vers la gauche — registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples »]. Plusieurs buy-in : §3 (décisions du 04/11/2026).]

### 7.4 Récapitulatif (« AMRAP — Récapitulatif, incrément et max » et « AMRAP — Récapitulatif, buy-in et incrément »)

- **En-tête modal** : Retour vers le questionnaire avec réponses conservées, titre = nom du Format ; contexte et tagline selon §7. Aucun bloc ni champ de nom de Séance. Cette règle vaut pour tous les récapitulatifs des Formats et départs rapides.
- **Mouvements** : composant « Carte — Mouvement sélectionné » (photo 44 px, nom puis zones corporelles précédées de leur pastille en 12 px gris, sans description tronquée) ; suppression par glissement vers la gauche (voir ci-dessous).
  - Réordonnancement par appui long (norme de l'application).
  - Variante « Suppression = Bloquée » pour le dernier mouvement de la boucle. [Remplacé le 02/11/2026, recette iPhone n° 3 (f3-questionnaire), décision de Hermann : « Il n'est pas possible de supprimer le dernier mouvement. Il faut pouvoir le faire, mais à ce moment le bouton d'action "Enregistrer dans la séance" doit être grisé. »]
  - Avec buy-in : section « Buy-in · une fois, au départ » avec « Changer », puis section « En boucle · dans le temps restant » avec « + Ajouter ». Sans buy-in : section « Mouvements » avec « + Ajouter ». [remplacé le 08/11/2026 : la section Buy-in porte « + Ajouter » et accepte plusieurs mouvements, réordonnés par appui long à l'intérieur de la section et retirés par glissement, comme ceux de la boucle ; ils s'enchaînent dans l'ordre, une seule fois (§3) — registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples ».]
- **Paramètres d’exécution du récapitulatif** : Durée de chaque bloc (ou Durée de l’exercice si autonome), déjà prévue par la base. Nombre de blocs, Repos entre les blocs et Repos après chaque tour de boucle sont les réglages repris du questionnaire ; cette révision n’ajoute pas silencieusement des contrôles d’édition au récapitulatif. Aucun nouveau contrôle d’édition de ces autres réglages n’est ajouté ici ; le bouton Retour permet de les modifier au questionnaire, avec réponses conservées. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
- **Tableau des mouvements** : colonnes Mouvement | Objectif | Par tour | Charge (si activée) | Max. [Remplacé le 08/11/2026 (spécification de Hermann, B, §9.5) : Mouvement | Objectif | Par tour | Max — plus de colonne Charge, la charge « (12 kg) » s'affiche sous l'Objectif, sans cadre ; étiquette « (rép., +kg) » sous le nom.]
  - Par tour : affichée seulement si le Volume croissant est activé. [Remplacé le 26/11/2026 (Hermann, interrupteurs abandonnés) : toujours affichée ; case vide d'un exercice de la boucle (hors À l'échec) à renseigner. Registre D-607.]
  - Max : grise et désactive Objectif et Par tour, sans les masquer ; Charge reste modifiable. Condition d’arrêt À l’échec. [Terme remplacé le 26/11/2026 par D-607 point 7 : la colonne s'intitule « À l'échec » ; au choix, y compris dans une boucle de plusieurs mouvements.]
  - Lignes des buy-in : Objectif en Répétitions ou Durée, À l’échec possible ; Par tour inactif, Charge facultative. Le résultat à l’échec est saisi à la clôture du premier bloc.
- **Déroulé** : bloc continu AMRAP avec tours illustratifs de durée variable (buy-in, boucle, valeurs croissantes, « max »), calé en bas de l'écran dans l’espace libéré par l’ancien bouton d’enregistrement. Si le contenu dépasse, le contenu de la modale défile ; l’enregistrement est porté par la coche de l’en-tête (D-499).
  - [Contre-recette n° 3 ter du 03/11/2026, Hermann, toujours applicable : « on ne doit pas pouvoir "Ajouter à la séance" si toutes les valeurs des paramètres ne sont pas renseignées » ; « Les champs de valeur du tableau encore à renseigner doivent être avec un fond rouge » ; « Les cellules d'incrément doivent être rouges et avec "+" uniquement (sans le 0). Au focus, il ne doit pas y avoir de 0 déjà renseigné ». Recette n° 3 et contre-recette n° 3 bis : clavier avec Précédent / Suivant / Fermer, « Supprimer le bouton "Next" du clavier ». « Max (bouton radio) : exclusif avec Rép. ; activé, il grise Rép. et Par tour » et « Ligne du buy-in : volume seul, ni Par tour ni Max » — remplacés le 04/11/2026 par les deux lignes ci-dessus. Fusion du 04/11/2026 de `main` 560f87bd dans `pre9-bmad/dev`.]
- **Bouton** « Enregistrer dans la séance » : crée l’Exercice ou le Circuit selon la section 1 dans le brouillon de Composition, sans sauvegarde définitive de la Séance à ce stade. [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]

- **Suppression d'un mouvement** (récapitulatif, règle valable pour tous les formats) : glisser la carte vers la gauche fait apparaître l'action rouge « Supprimer », au format des actions glissées de l'application. Pour le dernier mouvement de la boucle (variante « Suppression = Bloquée »), l'action apparaît grisée et la carte revient en place. [Remplacé le 02/11/2026 (recette n° 3, Hermann) : le dernier mouvement se supprime ; sans mouvement de boucle, « Enregistrer dans la séance » est grisé.] Les résultats de recherche (variante « Suppression = Aucune ») ne se glissent pas. Réordonnancement par appui long. Écran : « AMRAP — Récapitulatif, suppression glissée ».

**Fiche du mouvement au récapitulatif :** Dans le questionnaire et le récapitulatif, toucher la **photo** d’une petite carte ouvre la **Fiche du mouvement** en consultation seule, en modale par-dessus celle du Format, sur un second voile. Apparition par le bas, pleine largeur, coins hauts arrondis 24 px ; en-tête croix et titre « Fiche du mouvement », fond blanc et trait conservés. Nom, catégorie, zones corporelles, niveau, média, description et phases habituels ; aucun bouton d’action. Fermer restitue exactement l’état du parcours sous-jacent. Toucher le reste de la carte conserve son comportement existant.

### 7.5 Dans la séance (« AMRAP — Séance, circuit avec buy-in »)

- Le circuit ou l'exercice AMRAP s'affiche selon la section 5.
- Toucher la Durée de chaque bloc ouvre une roulette de durée ; toucher le nombre de blocs ouvre le choix du nombre de blocs. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
- Toucher un exercice ouvre sa modale des paramètres d'exécution :
  - « AMRAP — Modale exercice, buy-in » ;
  - « AMRAP — Modale exercice, dans un circuit » ;
  - « AMRAP — Modale exercice, dans un circuit, durée à l'échec » ;
  - « AMRAP — Modale exercice simple, à la cible » et « … à l'échec ».

### 7.5 bis Exécution de l'AMRAP (18/11/2026)

Décision de Hermann du 18/11/2026 (« Prends en considération ce qui a été fait pour For Time ») et arbitrages du même jour : registre ch07, « AMRAP — exécution (18/11/2026) ». En résumé : buy-in une fois au début du premier bloc ; boucle des membres de Rôle Tour, objectif recalculé à chaque tour (incrément signé, borné à 1) ; Récupération à chaque tour dans le temps du bloc ; arrêt net à l'échéance, feuille « Fin du bloc » pour l'exercice en cours puis les buy-in À l'échec ; repos entre les blocs ; écran et barre du For time (Arrêt, Pause désactivée, « Suivant » / « + Tour », exercices en durée en temps cumulé) [Remplacé le 02/12/2026 (D-635, réponse de Hermann « Réactiver la Pause ») : « le bouton Pause des formats (Death by, AMRAP, For time, EMOM) redevient actif ; il ouvre l'état En pause (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise ».] ; grand chrono = temps restant du bloc ; bip long au début du bloc, 3 bips avant son échéance.

<a id="formats-formulaire-controles"></a>
### 7.6 Tableaux et données effectives

Les unités proposées restent limitées par le modèle et le contexte de l’Exercice ; le tableau ci-dessous ne généralise pas Durée à l’AMRAP autonome ni à un autre cas qui l’exclut. Le principe du §7.6 de la référence Formats est inchangé : chaque ligne d'un tableau correspond à un Exercice, et chaque case écrit dans un champ standard de cet Exercice, sans second stockage. Correspondances à jour :

| Format et tableau | Case | Champ de l'Exercice alimenté |
|---|---|---|
| Tous les tableaux | Colonne Unité, ou unité choisie au clavier | **Mode d'exécution** = Répétitions / Durée |
| Tous les tableaux | « (+ kg) » / « (− kg) » | **Charge** = Avec / Sans (restauration dans le brouillon seulement, §16 du complément du 5 novembre) |
| Tous les questionnaires | Interrupteur « Avec charge » désactivé | **Charge** = Sans pour tous les Exercices (restauration dans le brouillon seulement, §16 du complément du 5 novembre) |
| Progression — S1…Sn | Objectif et charge de la série k | **Séries variables** : cible et charge de la série k |
| For time — Tour 1…n | Objectif et charge du tour k | **Séries variables** : cible et charge de la série k ; nombre de séries = nombre de tours |
| Superset — Tour 1…n | Objectif et charge du tour k | **Séries variables** : cible et charge de la série k ; nombre de séries = nombre de tours (Circuit standard à séries alternées : A1, B1, récupération, A2, B2…) ; « Récupération après le tour » = **Récupération** du dernier Exercice |
| EMOM — S1…Sn | Objectif et charge de la série k | **Séries variables** : cible et charge de la série k ; nombre de séries = Nombre de séries de l'EMOM [Précisé le 18/11/2026 — D-532 (registre ch07) : EMOM à plusieurs mouvements en « Dans chaque intervalle » ou « En alternance », colonnes T1 … TN, ligne « Nombre de tours » et modale « X tours identiques / variables » ; « À la suite » et un seul mouvement : S1 … Sn inchangé.] |
| Tabata, 30/30 — Objectif \| Pause \| Charge | Objectif | **Objectif de durée** (ou Nombre de répétitions) de chaque série, **séries identiques** |
| | Pause | **Pause** après chaque série |
| | Charge | **Charge** commune de l'Exercice |
| Renforcement — Objectif \| Pause \| Charge | Objectif | **Nombre de répétitions** (ou Objectif de durée) de chaque série, séries identiques |
| | Pause, Charge | **Pause** après chaque série ; **Charge** commune |
| À l'échec — Objectif \| Pause \| Charge | Objectif | **Condition d'arrêt** = À l'échec, dans le Mode choisi ; séries identiques |
| | Pause, Charge | **Pause** après chaque série ; **Charge** commune |
| AMRAP — Objectif \| Par tour \| Charge \| Max | Objectif, Par tour, Max | Inchangé (§7.6 de la référence Formats) |
| | Charge | **Charge** commune |
| Death by — Départ \| Incrément \| Charge | Départ | **Objectif de départ** (répétitions ou durée, §13 du complément du 5 novembre) |
| | Incrément | **Incrément par intervalle** (au minimum + 1 dans l'unité) |
| | Charge | **Charge** commune |
| Un seul mouvement (Tabata, 30/30, Renforcement, À l'échec) | Ligne Charge sous Durée totale | **Charge** commune |

[08/11/2026 (spécification de Hermann, §9.5) : les colonnes « Unité » et « Charge » du tableau ci-dessus n'existent plus à l'écran ; l'unité est choisie au clavier (barre Répétitions | Durée [remplacé le 11/12/2026, D-684 : bouton d’unité, liste m / km (yd / mi), Répétitions, Durée]) et affichée dans l'étiquette sous le nom, la charge est saisie sous la cellule après « +kg ». Les champs de l'Exercice alimentés sont inchangés.]

**Préremplissage et réouverture.** La copie de la valeur de S1 concerne l’EMOM et le Superset décrits ici. Elle ne remplace pas les valeurs initiales propres aux autres modèles : la Progression conserve notamment 10 / 12 / 14 ; une échelle For time explicitement choisie n’est pas uniformisée. Les cases initiales non définies restent à renseigner, sans prendre les chiffres illustratifs Figma comme défauts. L’ajout ultérieur de séries/tours conserve les règles existantes de nouvelles cases à compléter. À la réouverture (« Modifier le format »), les cases affichent les valeurs effectives de chaque série, sans réinitialisation ni changement silencieux Identiques/Variables. Un réglage commun dont les valeurs diffèrent entre Exercices affiche « variable » (§7.9 de la référence Formats).

**EMOM — tableau et validation du 5 novembre.** Tableau Unité | S1…Sn, quatre colonnes visibles au plus, nom et unité fixes ; chaque série porte sa cible et sa charge. Pas de champ d’incrément d’objectif ni de charge. Création : valeurs de S1 reprises initialement ; [Recette du 06/11/2026 (n-emom), Hermann : « Il ne faut pas recopier la saisie d'une colonne vers une autre. Je ne sais pas d'où vient ce besoin. » ; réponse A : « Oui retirée partout (c'est une erreur d'interprétation) » — aucune recopie de S1 (ni du premier tour du Superset) : chaque colonne se saisit à la main ; « valeurs de S1 reprises initialement » remplacé.] nouvelles séries ajoutées après coup à compléter selon les règles existantes ; réouverture sans réinitialisation. Pour chaque rang/fenêtre, travail connu en Durée incluant deux côtés et pause entre côtés applicable ; somme des membres dans un intervalle commun, intervalle local sinon. Atteinte ou dépassement de l’intervalle bloque la validation (message et cadres rouges), y compris après modification en Composition ; aucune durée inventée pour les membres en Répétitions. [Précisé le 18/11/2026 — D-532 (registre ch07) : EMOM à plusieurs mouvements en « Dans chaque intervalle » ou « En alternance », colonnes T1 … TN, ligne « Nombre de tours » et modale « X tours identiques / variables » ; « À la suite » et un seul mouvement : S1 … Sn inchangé.]

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[04/11/2026 (recette iPhone), Hermann : « EMOM : Aucun mode d'exécution par défaut, le champ de valeur a un fond rouge » — à la création, une ligne EMOM n'a pas d'unité : objectif « à renseigner » (fond rouge), l'unité se choisit au clavier (Répétitions | Durée [remplacé le 11/12/2026, D-684 : bouton d’unité, liste m / km (yd / mi), Répétitions, Durée]). Remplace « EMOM en mode Répétitions » / « Répétitions par défaut » ; registre ch07, « Recette iPhone du 04/11/2026 ».]

[04/11/2026 (recette iPhone), Hermann : « remplacer "A renseigner" par un trait horizontal » (EMOM et AMRAP) — une case à renseigner affiche « — » sur fond rouge.]


**Death by — cible du 5 novembre.** Répétitions ou Durée, Objectif de départ et Incrément ≥ +1 dans l’unité. Seul un premier rang dont le travail connu atteint ou dépasse l’intervalle déclenche un avertissement non bloquant ; sauvegarde autorisée si les autres champs sont valides. À l’exécution, ne pas lancer un rang dont ce travail atteint ou dépasse la fenêtre : arrêt après le précédent, résultat « limite de l’intervalle atteinte », aucun échec ni tentative fictifs. En Durée : deux côtés et pause applicable, somme des membres en fenêtre commune ou intervalle du membre en alternance. Rangs acquis et rang courant distincts ; durée partielle renseignée seulement pour une fenêtre réellement tentée et non tenue. Les autres règles de fin et d’achèvement Death by restent applicables ; aucune fenêtre prolongée. Exemple 10 s puis +10 s / 60 s : cinq rangs réussis, arrêt avant le rang 6. La progression future compatible au départ ne déclenche pas d’avertissement.

Les paramètres requis absents ou invalides bloquent l’enregistrement ; l’avertissement temporel Death by du §12 constitue une exception non bloquante. Les défauts Profil réellement repris restent orange avant première validation, sans confondre défauts des modèles et du Profil.

### 7.7 Charges des modèles et restauration temporaire

**Règle.** En Progression et en For time, la charge se décide **mouvement par mouvement**, dans le tableau du récapitulatif. Une même Progression ou un même For time associe souvent un mouvement chargé et un mouvement au poids du corps : la décision se prend par mouvement, une fois l'interrupteur « Avec charge » activé.

- **À la création**, chaque mouvement n’a que sa ligne d’objectif tant qu’aucune charge n’est activée pour lui. À la réouverture, son état effectif et ses valeurs sont repris (§16 du complément du 5 novembre).
- **Un bouton sur chaque ligne**, dans la colonne Unité, en bleu KODJO, qui bascule selon l'état :
  - **« + kg »** (mouvement sans charge, sous « rép. ») : ajoute la ligne de charge de ce mouvement (cases « — ») et ouvre le clavier sur la première série (ou le premier tour) ;
  - **« − kg »** (mouvement avec charge, en face de la ligne de charge) : retire la ligne. Dans le même brouillon non sauvegardé, les valeurs saisies sont conservées sans s’appliquer et reviennent si l’on touche à nouveau « + kg » (§16 du complément du 5 novembre).
- **Ligne de charge** : sous l'objectif, valeurs avec leur unité (« 10 kg »), modifiables au clavier (Précédent, Suivant, Fermer ; pavé décimal avec virgule).
- **Vider toutes les cases** retire la ligne à la fermeture du clavier, et « + kg » revient ; il n’y a rien à restaurer.
- **Présentation** : sur la ligne de charge, les valeurs s'affichent entre parenthèses avec leur unité (« (12 kg) », case vide « (—) »), et le bouton aussi (« (+ kg) », « (− kg) »), pour distinguer la charge de l'objectif. C'est un affichage seulement : la valeur reste un nombre décimal (12,5 kg possible). Même présentation en Progression, For time et Superset.
- **Données** : « + kg » met la Charge de l'Exercice sur « Avec » ; une ligne vidée la remet sur « Sans ».
- **Réouverture** (« Modifier le format ») : chaque mouvement affiche son état effectif ; l’interrupteur global suit la règle du §16.

**Interrupteur du questionnaire.** Progression et For time comportent « Avec charge », désactivé par défaut, selon le §16. Son activation rend disponibles les commandes locales ; la charge reste facultative pour chaque mouvement.

**Écrans Figma :** questionnaires Progression et For time avec interrupteur ; récapitulatifs et états clavier avec « (+ kg) » sur les mouvements sans charge et « (− kg) » sur les mouvements chargés ; « Progression — Récapitulatif, ajout d’une charge (+ kg) ».

**Documentation :** référence Formats (Progression §9.2–9.3, For time §11), ch13 (tableaux des récapitulatifs).

**Règle.** Chaque questionnaire d'un Format où une charge peut s'appliquer comporte l'interrupteur **« Avec charge »**, désactivé par défaut : Progression, For time, Superset, Tabata, 30/30, Renforcement, À l'échec, AMRAP, EMOM, Death by.
- **Activé** : les options de charge apparaissent dans le tableau du récapitulatif : bouton « (+ kg) » / « (− kg) » par mouvement et ligne de charge (Progression, For time, Superset, EMOM), ou colonne Charge (AMRAP, Tabata, 30/30, Renforcement, À l'échec, Death by). La décision reste prise **mouvement par mouvement**. [Remplacé le 08/11/2026 (spécification de Hermann, A et B, §9.5) : plus de colonne Charge ni de colonne Unité ; tableaux des séries et AMRAP : « +kg » / « −kg » dans l'étiquette « (rép., +kg) » sous le nom, charge « (12 kg) » sous la cellule (sous l'Objectif pour l'AMRAP) ; Death by, Tabata, 30/30, Renforcement, À l'échec : charge toujours présente sous la première colonne avec « Avec charge », sans « +kg » (t-coche-direct inchangé).] [Remplacé le 08/11/2026 après-midi (c-tabata-recap, Hermann : « Il manque +kg ou -kg pour choisir ou pas de mettre une charge au mouvement par ligne. ») : Death by, Tabata, 30/30, Renforcement et À l'échec ont aussi « +kg » / « −kg » par mouvement, charge sous la première colonne après « +kg » (t-coche-direct remplacé pour ces tableaux) ; registre ch07, « Recette du 08/11/2026 après-midi — tableaux ».]
- **Renforcement et À l'échec** (structure de séries identiques, comme le 30/30) : un seul mouvement → ligne Charge sous Durée totale ; plusieurs → tableau **Mouvement | Objectif | Pause | Charge** dans son propre cadre (« 15 rép. » / « à l'échec », « 1 min » / « 2 min »), lignes communes « Répétitions par série » ou « Cible par série » et « Pause » retirées des paramètres. Une charge fixe par mouvement ; une charge qui évolue d'une série à l'autre relève de la Progression.
- [Complément 29/11/2026 (Hermann), À l'échec — Récapitulatif `12444:26981`, aligné sur Renforcement (D-610) : plus de ligne « Nombre de séries » ; première colonne « Séries » propre à chaque mouvement en « À la suite » (commune et liée en « En alternance ») ; colonnes Séries · Mouvements · Objectif · Pause ; « à l'échec » en petit pour tenir sur une ligne ; plus de colonne Charge, la charge s'affiche sous « à l'échec », en petit, entre parenthèses ; mouvement bilatéral : paramètre « Pause au changement de côté » ajouté. Remplace la colonne Charge décrite ci-dessus.]
- **Death by** : colonne **Charge** ajoutée au tableau Mouvement | Départ | Incrément, une charge fixe par mouvement (par exemple Death by thrusters à 20 kg).
- **Désactivé** : aucune option de charge n'apparaît ; le tableau reste plus lisible pour une séance au poids du corps.
- **Réouverture** : l'interrupteur reprend l'état effectif (activé si au moins un Exercice a sa Charge sur « Avec », §7.9 de la référence Formats). Dans le même brouillon non sauvegardé, désactiver puis réactiver l’interrupteur retrouve les mouvements précédemment chargés et leurs valeurs ; ceux qui étaient sans charge le restent. La même restauration temporaire s’applique aux boutons locaux. Une première activation globale rend les commandes disponibles sans charger automatiquement tous les mouvements.

**Portée de la restauration.** Elle suit le fonctionnement des Paramètres d’exécution dans la même session d’édition, avant sauvegarde. Elle ne crée aucune nouvelle obligation de mémorisation après sauvegarde : une ouverture ultérieure lit l’état effectif enregistré selon les règles de persistance existantes. Vider volontairement une valeur n’équivaut pas à la masquer : les valeurs effacées ne sont pas restaurées automatiquement.

**Écrans Figma :** interrupteur ajouté, représenté activé pour correspondre aux récapitulatifs, sur « P-Tabata — Questionnaire », « 30/30 — Questionnaire », « Superset — Questionnaire », « For time — Questionnaire », « Progression — Questionnaire », « Renforcement — Questionnaire », « À l'échec — Questionnaire », « Death by — Questionnaire » ; « Renforcement — Récapitulatif » et « À l'échec — Récapitulatif » : tableau Mouvement | Objectif | Pause | Charge ; récapitulatifs Death by : colonne Charge ; « 30/30 — Récapitulatif » : tableau Mouvement | Objectif | Pause | Charge, lignes « Travail par série » et « Pause » retirées des paramètres.

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[05/11/2026, recette iPhone (Hermann) : « L'espace vertical entre les deux lignes (durée / rep et charge) doit être minimum. Suggestion : Une seule zone tactile utile qui est la première, la charge s'atteint avec les boutons suivant / précédent du clavier » — objectif et charge serrés, la charge n'a pas de zone tactile propre (Précédent / Suivant, ordre de Suivant inchangé) [Remplacé pour À l'échec le 01/12/2026 (recette r30-echec-charge, D-632) : toucher la charge ouvre le clavier sur la charge] ; « Une durée de 12 min 28 s ne tient pas dans le tableau, si besoin ne présenter que les deux premières colonnes » — dès qu'une ligne est en durée, colonnes élargies (deux tours visibles environ, défilement au-delà) ; unité calée au plus près des tours ; « Le tableau doit être entouré d'un cadre identique à celui des autres paramètres d'exécution, dédié » — cadre propre, zones de saisie blanches. Remplace « tableau sans cadre » (recette du 04/11) et, pour les lignes en durée, « 4 colonnes visibles au plus » ; registre ch07, « Recette iPhone du 05/11/2026 — décisions de Hermann ».]

[04/11/2026 (recette iPhone), Hermann : « l'incrément de charge peut être négatif » ; saisie par un bouton « ± » de la barre du clavier (pavé numérique iOS sans signe) ; « Arrêter à 0 — Les séries concernées passent sans charge (0), une simple mention en gris sous la ligne, sans alerte ni blocage : "sans charge à partir de la série X" ». Registre ch07, « Recette iPhone du 04/11/2026 ».] [Remplacé le 05/11/2026 par le complément du 5 novembre (EMOM : « Aucun incrément d’objectif ou de charge », charges effectives par série) ; fusion de `main` aab49948.]


<a id="formats-actions-circuit"></a>
### 7.8 Circuit replié : actions et nom

**Règle.** Dans la Composition, un **glissé à gauche sur un Circuit replié** révèle **Renommer | Dupliquer | Supprimer** pour un Circuit composé à la main ou sans Modèle d'origine ; un Circuit issu d’un modèle propose **Renommer | Modifier le format | Dupliquer | Supprimer** (§7.9), sur le modèle du glissé d'un Exercice. Le Circuit déplié ne se glisse pas : le geste déplacerait tout le bloc et entrerait en concurrence avec le glissé des Exercices qu'il contient. Le Cycle n'est pas concerné : il n'est jamais replié.

**Présentation.** Le cadre du Circuit glisse à gauche avec son contenu et s'arrête à 8 px de Renommer. Les boutons ont la hauteur du cadre et forment un seul bloc : Renommer (bleu KODJO) arrondi à gauche, Modifier le format (violet, pour un Circuit issu d’un modèle) et Dupliquer (gris) à coins carrés, Supprimer (rouge) arrondi à droite, avec le rayon du cadre du Circuit. [05/11/2026, recette iPhone (Hermann) : « il faut que le cadre des options apparaisse par glissement de droite à gauche aussi en même temps que le circuit, et qu'il disparaisse de la même manière de gauche à droite par glissement » — le bloc des actions glisse avec le cadre du Circuit, à l'ouverture comme à la fermeture ; registre ch07, « Recette iPhone du 05/11/2026 — décisions de Hermann ».]

- **Nom du Circuit** : nouvel attribut du Circuit. Par défaut : le nom de son **Modèle d'origine** pour tout Circuit créé par un modèle, porteur (« AMRAP », « For time ») ou standard (« Tabata », « Superset ») ; « Circuit » pour un Circuit composé à la main. Le nom ne remplace que le titre : la deuxième ligne garde l'organisation (« AMRAP · 1 bloc · groupées »), et renommer ne modifie ni le Format ni sa nature. L'appui sur le titre et le chevron reste réservé au repli et au dépliage ; le nom ne se modifie que par l'action Renommer.
- **Renommer** : le titre passe en saisie en ligne, avec le clavier ; validation par la touche Retour ; un nom vide reprend le nom par défaut. [Précisé le 04/11/2026, recette iPhone (Hermann : « Renommer : le circuit doit se retrouver au dessus du clavier et être visible ») : pendant la saisie, la Composition défile pour que le Circuit soit visible au-dessus du clavier.]
- **Dupliquer** : la copie est insérée juste après l'original, repliée, avec tous ses Exercices et réglages, y compris le Format porté et le Modèle d’origine ; elle est indépendante de l'original. Son titre passe aussitôt en saisie, prérempli avec le nom d'origine suivi de « (C) » (« Circuit (C) ») et sélectionné : l'utilisateur tape un nouveau nom ou valide. [Précisé le 04/11/2026, recette iPhone (Hermann : « Dupliquer : après la duplication, les options doivent se refermer ») : les actions de l'original se referment.]
- **Supprimer** : confirmation « Supprimer ce circuit ? », « Le circuit et ses N exercices seront supprimés de la séance. », Annuler / Supprimer. La confirmation se justifie parce qu'une erreur de geste fait perdre plusieurs Exercices.

**Écrans :** « Composition séance — Circuit replié, actions glissées » (trois actions), « Composition séance — Circuit issu d'un format, actions glissées » (quatre actions), « Composition séance — Circuit replié, suppression (confirmation) », « Composition séance — Circuit dupliqué, saisie du titre ».

<a id="formats-reedition"></a>
### 7.9 Réédition depuis la Composition

### 7.9.1. Règle

Le glissé à gauche sur un **Circuit replié issu d'un modèle** (Modèle d'origine renseigné) révèle une quatrième action, **« Modifier le format »**, entre Renommer et Dupliquer : **Renommer | Modifier le format | Dupliquer | Supprimer**. Un Circuit composé à la main garde les trois actions.

« Modifier le format » ouvre la **modale du récapitulatif** du modèle, préremplie avec l'état actuel du Circuit. Le bouton Retour mène au questionnaire, pour changer la structure (par exemple l'Exécution) ; « Valider les paramètres » ramène au récapitulatif. Le bouton du récapitulatif s'intitule **« Enregistrer les modifications »** et suit la même règle d'activation que « Enregistrer dans la séance » (§7.6). L'enregistrement met à jour le Circuit existant ; fermer sans enregistrer ne change rien. [06/11/2026 : enregistrement porté par la coche ; bouton « Valider les paramètres » conservé uniquement si une seconde étape est nécessaire, coche du questionnaire alors grise — D-499 précisée le 06/11/2026.]

### 7.9.2. Origine du Circuit

- **Modèle d'origine** : le Circuit garde le modèle qui l'a créé. Ce champ est **distinct** de « Format d'origine », qui reste propre aux Circuits porteurs et gouverne leur exécution (§7.9.7) ; il est renseigné pour tous les Circuits créés par un modèle :
  - Circuits porteurs : AMRAP, For time, EMOM, Death by (déjà connus) ;
  - Circuits standards créés par un Format : Tabata, 30/30, Superset, Renforcement, Progression, À l'échec, et les exécutions « À la suite » (§1.1 du présent document).
- Un Circuit sans Modèle d'origine (composé à la main) n'a pas l'action.
- Le Modèle d'origine n'est pas modifiable et ne change rien à l'exécution du Circuit standard ; il sert uniquement à rouvrir le bon questionnaire.

### 7.9.3. Préremplissage

- Le questionnaire et le récapitulatif sont **reconstruits à partir de l'état actuel** du Circuit et de ses Exercices ; les réponses d'origine ne sont pas stockées.
- Ils montrent donc ce qui sera exécuté, y compris les modifications faites après coup (valeurs, Exercices ajoutés ou retirés, Rôles).
- Les réponses se déduisent des champs : durée et nombre de blocs, nombre de tours, nature, présence d'un buy-in ou buy-out (Rôles), volume croissant (incrément non nul), « Avec charge » (§7.9.7), objectifs et charges des tableaux.

### 7.9.4. Enregistrement

- Le Circuit est **mis à jour en place**, pas recréé : mêmes identifiants d'Exercices, même position dans la Séance, même nom du Circuit.
- Seuls les champs **effectivement modifiés** dans le questionnaire et le récapitulatif sont mis à jour. Les autres sont **conservés** : phases, cadence, côtés, réglages faits dans la modale de l'Exercice.
- **Changement de structure** (par exemple EMOM « dans chaque intervalle » vers « à la suite ») : la règle d'entrée dans un Circuit s'applique (§6). Les paramètres compatibles sont conservés, les autres passent « à renseigner », et « Enregistrer les modifications » reste inactif tant qu'ils manquent. Aucune confirmation de perte supplémentaire. Le Format d'origine suit la nouvelle structure (renseigné pour un Circuit porteur, vide pour un Circuit standard) ; le Modèle d'origine et le nom du Circuit sont conservés. [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]
- **Fermer sans enregistrer** (Retour vers le questionnaire, puis croix) : aucune modification n'est appliquée.

### 7.9.5. Ce qui ne change pas

- Instantanés déjà figés, historique et records existants : aucun effet rétroactif. Les prochains lancements utilisent la configuration modifiée. L'instantané d'une Séance est figé au démarrage.
- Les autres actions glissées (Renommer, Dupliquer, Supprimer) et leurs règles.

### 7.9.6. Écrans Figma

- « Composition séance — Circuit issu d'un format, actions glissées » : quatre actions de 70 px ; « Modifier le format » en violet, coins carrés ; exemple sur un Circuit « Tabata ».
- « Tabata — Récapitulatif rouvert depuis la Composition » : récapitulatif prérempli, bouton « Enregistrer les modifications ». [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]

### 7.9.7. Représentation de l'état courant dans le formulaire

- **Charge des modèles — cible du 5 novembre.** Les dix questionnaires proposent Avec charge, Sans par défaut. L’activation globale rend les commandes locales disponibles sans charger tous les mouvements ; (+ kg)/(− kg) pilote chaque Exercice. [Recette du 06/11/2026 (t-coche-direct), Hermann : « retirer (+kg), mettre les cadres oranges avec un trait sur les champs charge qui ne sont pas renseignés » — tableaux à une ligne par mouvement (Tabata, 30/30, Renforcement, À l'échec, Death by, AMRAP) : plus de (+ kg)/(− kg), la case de charge est toujours présente avec « Avec charge », orange avec un trait tant qu'elle est vide ; tableaux des séries inchangés.] Charges facultatives : Progression/For time/Superset/EMOM par série ou tour ; autres modèles fixes par mouvement. Affichage entre parenthèses et unité kg. Masquer puis réactiver retrouve états et valeurs dans le même brouillon avant sauvegarde ; vider efface réellement. Une réouverture lit l’état enregistré, sans nouvelle obligation de mémorisation de réponses historiques. Aucun incrément de charge EMOM ; seules les charges effectives par série font référence.
- **Réglages hétérogènes.** Quand un réglage commun du questionnaire ou du récapitulatif (nombre de séries, travail par série, pause, intervalle, valeurs par série…) ne correspond pas à une valeur unique parce que les Exercices ont des valeurs différentes :
  - le champ commun affiche **« variable »**, dans le style d'une valeur modifiable ;
  - les valeurs propres à chaque Exercice sont **conservées** à la réouverture et visibles là où le récapitulatif les détaille (tableaux, déroulé) ; elles ne sont jamais uniformisées automatiquement ;
  - seule une **modification explicite** du champ commun (saisie d'une valeur) remplace les valeurs de tous les Exercices concernés ; une confirmation courte l'annonce, puisque des valeurs personnalisées sont écrasées ;
  - « variable » n'est pas une valeur « à renseigner » : il ne bloque pas « Enregistrer les modifications ». [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]
- **Modèle d'origine et Format d'exécution.** Le modèle technique distingue l'information qui permet de rouvrir le parcours (Modèle d'origine) et les paramètres qui gouvernent l'exécution (Format d'origine d'un Circuit porteur, paramètres standards). Un Circuit standard issu d'un modèle conserve son exécution standard ; son origine ne lui attribue aucun Format partagé.

### 7.9.8. Vérifications attendues

- Réouverture avec les valeurs actuelles, y compris après modification individuelle d’un Exercice.
- Enregistrement en place : conservation des identifiants des Exercices conservés, du nom, de la position et des réglages hors périmètre des champs effectivement modifiés.
- Fermeture et retour sans enregistrement : aucune modification de la Composition.
- Changement de structure : conservation des paramètres compatibles, paramètres incompatibles à compléter, validation inactive si des valeurs obligatoires manquent, sans confirmation de perte supplémentaire.
- Circuit manuel ou ancien Circuit sans Modèle d’origine : absence de l’action.
- Avec / Sans charge repris de l'état effectif ; charges conservées en « Sans » sans réactivation.
- Réglage hétérogène affiché « variable », valeurs conservées, remplacement seulement sur saisie explicite.
- Duplication : conservation du Modèle d’origine et indépendance de la copie.

---

## 8. Limite connue

Pas de mode Distance ni Calories pour l'instant. Leur ajout se fera par une valeur supplémentaire du Mode, qui reste exclusif car il pilote l'exécution, avec un impact limité. Les précisions descriptives (Charge, Hauteur, Distance descriptive) seront des attributs cumulables qui ne pilotent pas l'exécution.

## 9. Application de la règle au Tabata

Le Tabata se traduit entièrement en **exercices standards** et, avec plusieurs mouvements, en **circuit standard** : aucun paramètre propre au format n'est nécessaire, ni sur l'exercice ni sur le circuit. Le Tabata est un modèle de départ : le questionnaire et le récapitulatif calculent les valeurs des champs standards, que l'utilisateur peut ensuite modifier librement.

Paramètres du questionnaire : Nombre de séries (8), Travail par série (20 s), Pause (10 s) ; avec plusieurs mouvements, choix de l'Exécution : **À la suite | En alternance**.

Exemple ci-dessous : 2 mouvements, 8 séries, 20 s / 10 s.

| Exécution | Ce qui se passe | Structure créée | Paramétrage de chaque exercice (champs standards) | Durée |
|---|---|---|---|---|
| Un seul mouvement | Un Tabata | 1 exercice | Mode Durée ; Séries « 8 séries identiques » ; Objectif de durée 20 s ; Pause 10 s ; Durée de l'exercice 4 min ; Récupération 0 s | 4 min |
| **À la suite** | Tabata de A, récupération, Tabata de B | Circuit standard groupé, 1 tour | Mode Durée ; Séries « 8 séries identiques » ; Objectif de durée 20 s ; Pause 10 s ; Durée de l'exercice 4 min ; Récupération = récupération entre les mouvements (1 min) sur le premier, 0 s sur le dernier ; elle remplace la dernière Pause du premier Exercice | 8 min 50 s | [Remplacé le 02/12/2026 — D-624 : le Format est un conteneur unique pour les quatre formats, EMOM compris, sans exception ; « À la suite » est une option du Format (mouvements enchaînés, chacun sur son intervalle), et l’enchaînement de plusieurs Formats relève du circuit ou du cycle (D-620) ; plus de « circuit standard portant le format » ni de Formats locaux. Texte d’origine conservé ci-dessus ; réécriture complète de cette section à faire avec le lot du Format objet.]
| **En alternance** | Deux Tabata entrelacés (A, B, A, B… 16 séries), chaque mouvement fait ses 8 séries | Circuit standard : 8 tours, nature « alternées » | Mode Durée ; Séries « 8 séries identiques » ; Objectif de durée 20 s ; Pause 10 s ; Durée de l'exercice 4 min ; Récupération 0 s | 8 min |

[Décision de Hermann du 03/11/2026, recette iPhone n° 3, toujours applicable : « Tabata deux mouvements en alterné : il faut que le nom du circuit soit "Tabata", idem pour tous les formats, remplacer le nom mot "Circuit" par le nom du format. » Tout Circuit créé par un modèle de la fenêtre Formats porte son **modèle d'origine** et l'affiche à la place de « Circuit » (« Tabata · 8 tours · alternées ») ; nom conservé après un changement de tours, de nature ou un déplacement ; un Circuit créé par enveloppe reste « Circuit ». Compteur à position identique et nom tronqué (contre-recette n° 3 bis, f3s-nom). Le Circuit reste standard, sans Format d'origine. Donnée : `tours.origin_model` (migration 020). Le 04/11/2026, « À la suite » crée aussi un Circuit standard groupé à un tour (ligne ci-dessus ; « 2 exercices successifs, sans circuit » remplacé). Fusion du 04/11/2026 de `main` 560f87bd dans `pre9-bmad/dev`.]

Règles :
- Le **Nombre de séries** garde le même libellé et le même sens quelle que soit l'exécution : ce sont les séries de chaque mouvement. L'exécution choisie détermine le résultat (structure créée, durée), affiché par le déroulé et la durée totale. Un Tabata de 4 min alternant deux mouvements se règle à 4 séries en alternance.
- En alternance (séries alternées), le nombre de tours du circuit est égal au nombre de séries de chaque exercice.

Écrans Figma : récapitulatifs « P-Tabata — Récapitulatif, à la suite » et « … en alternance » ; séance « Tabata — Séance, circuit en alternance » et modales « Tabata — Modale exercice, standard » et « Tabata — Modale exercice, en alternance » (identique pour chaque exercice du circuit). Les autres cas n'ont pas d'écran : leur paramétrage, entièrement standard, est décrit ci-dessus.

### 9.1 Pause terminale du Tabata À la suite

La règle générale s’applique : une récupération après l’Exercice remplace sa dernière Pause ; elle ne s’y ajoute pas. Pour deux mouvements à 8 séries de 20 s / 10 s, avec 1 min de récupération après le premier et 0 s après le second : **8 × 20 + 7 × 10 + 60 + 8 × (20 + 10) = 530 s, soit 8 min 50 s**.

A1 remplace B06 : aucune exception liée à l’origine Tabata n’est conservée. Les Exercices restent standards et librement modifiables. Les 4 minutes du premier bloc dans le questionnaire décrivent le 20/10 sans récupération ; sa durée effective avec récupération est de 4 min 50 s ; le second Exercice dure 4 min, soit 8 min 50 s au total.

### 9.2 Départs rapides : 30/30, Renforcement, Superset, Progression, À l’échec

Ces cinq départs sont des **préconfigurations librement modifiables**. Ils créent des Exercices et, si nécessaire, des Circuits standards, sans nouveau paramètre de Format ni verrouillage propre au modèle. Les 30 s d’effort et 30 s de pause du 30/30 sont des valeurs initiales modifiables, au même titre que les 20/10 du Tabata. Son état initial est Mode Durée, 6 séries identiques, Objectif de durée 30 s, Pause 30 s, Durée de l’exercice 6 min, Récupération 0 s ; les 30 s de pause ne sont pas une récupération après Exercice. Aucun verrouillage propre au 30/30 n’est ajouté.

Les réglages et structures initiales déjà définis pour ces départs sont repris depuis leurs sources documentaires actuelles, sauf le Superset corrigé par A4 : deux mouvements choisis dans le questionnaire, puis Circuit standard alterné à trois tours pour le Superset ; aucun emplacement vide. « Aucun Mouvement présélectionné » signifie aucun choix arbitraire avant la sélection de l’utilisateur, pas une création sans Mouvement. Renforcement reste à 3 séries × 15 répétitions ; Progression à 10 / 12 / 14 répétitions ; À l’échec à 3 séries à l’échec (D-24). Les réglages du Superset restent libres ; aucune cible chiffrée nouvelle n’est inventée. Progression utilise les séries variables standards ; À l’échec utilise les cibles à l’échec standards. Les noms d’écran du §16 ne constituent pas, à eux seuls, la définition de leurs paramètres initiaux.

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[précisé le 03/11/2026, recette iPhone n° 3 (f3-depart), Hermann : « Il manque le champ de la Pause » — ligne Pause toujours affichée au questionnaire, valeur initiale = pause des Exercices de base] [Remplacé le 26/11/2026 par D-607 point 2 pour la Progression : plus de pause globale ; la pause se règle par série dans le tableau.]

[précisé le 03/11/2026 (f3-depart), Hermann : « A l'échec : ne pas mettre le champ de la durée totale, retirer la ligne »]


### 9.3 Progression — tableau des séries et saisie au clavier

**Règle.** Le questionnaire Progression comporte un interrupteur **« Avec charge »**, entre Pause et Durée totale. Il n'existe que dans le questionnaire. [Précisé le 26/11/2026 (D-607 point 2) : plus de ligne Pause globale dans la Progression.]
- **Activé** : le tableau des séries du récapitulatif affiche, sous les répétitions de chaque série, une **charge par série** pour chaque mouvement. La charge est facultative par mouvement : laissée vide, ce mouvement est fait sans charge, par exemple un mouvement au poids du corps dans la même Progression. Une charge vide ne bloque donc pas « Enregistrer dans la séance ». [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]
- **Désactivé** : le tableau n'affiche que les répétitions, et aucune charge n'est créée sur les Exercices.
- **Après l'enregistrement**, la charge se modifie dans la modale de l'Exercice, comme pour tout Exercice standard. L'interrupteur n'est pas reporté dans le récapitulatif ni dans la Séance.

**Valeur par défaut.** Désactivé (Sans charge). L'écran « Progression — Questionnaire » le représente activé, pour correspondre au récapitulatif « Progression — Récapitulatif » (charges sur « Fentes avant », aucune sur « Squats sautés »).

**Tableau des séries.** Le tableau affiche au plus **4 colonnes visibles** à côté du nom du mouvement : la première pour l'**unité** de l'objectif (« rép. », ou « durée »), puis une colonne par série (S1, S2, S3). Au-delà de trois séries, les colonnes de séries défilent horizontalement ; le nom et l'unité restent fixes. Les cases de l'objectif ne portent que des nombres (« 12 ») ; la durée s'affiche au format de l'application (« 30 s », « 1 min 30 »). La ligne de charge apparaît sous l'objectif quand l'interrupteur est activé, avec l'unité à côté de la valeur (« 10 kg »), en bleu KODJO comme toute valeur modifiable. Le déroulé garde les nombres seuls. [Remplacé le 08/11/2026 (spécification de Hermann, A, §9.5) : plus de colonne Unité (« rép. » ou « durée » dans l'étiquette sous le nom) ; durées au format M′SS″ (« 30″ », « 1′30″ ») ; colonnes de 44 espacées de 12 ; charge « (12 kg) » en Regular 11 sous la cellule, sans cadre.]

**Saisie au clavier.** Toutes les valeurs du tableau se saisissent avec le clavier numérique déjà développé pour les séries variables (barre au-dessus du clavier, boutons en pastilles, Fermer plein en bleu KODJO). Pas de roulette.
1. **Première case d'une ligne sans unité** : la barre affiche **Répétitions**, **Durée** et **Fermer**. Fermer ferme le clavier sans rien enregistrer. Un chiffre tapé sans choix vaut Répétitions.
2. **Unité choisie** : elle reste affichée dans la barre en état sélectionné (identifiable pendant la frappe), suivie de **Précédent**, **Suivant** et **Fermer** ; l'utilisateur entre les valeurs. Les autres cases de la ligne s'ouvrent directement dans cette configuration. Fermer garde les valeurs saisies.
3. **Nouvel appui sur l'unité** : Précédent et Suivant disparaissent, et la barre propose à nouveau les deux unités, la courante restant sélectionnée. Choisir l'autre unité remet les valeurs de la ligne « à renseigner », sans conversion.
4. **Durée** : les chiffres se remplissent par la droite (3, 0 → 30 s ; 1, 3, 0 → 1 min 30 [affichage remplacé le 08/11/2026 au soir : 30″, 1′30″]). **Charge** : même clavier, avec la virgule, sans choix d'unité (kg).
5. **Ordre de Suivant** : objectif S1 → S3, puis charges S1 → S3, puis ligne suivante.

**Écrans :** « Progression — Récapitulatif » ; « Progression — Récapitulatif, clavier étape 1 (unité) », « … étape 2 (valeurs) », « … étape 3 (changement d'unité) », placés à la suite du récapitulatif.

### 9.4 Superset

[Précisé le 25/11/2026 (D-607) : de deux à cinq mouvements ; le nom suit le nombre (§ 9.9).] **Deux mouvements à la création.** Un superset est une paire : le questionnaire n'accepte que deux mouvements. « + Ajouter » se désactive dès que deux mouvements sont choisis ; « Valider les paramètres » ne s'active qu'avec deux. Après l'enregistrement, le Circuit est un Circuit standard : un troisième Exercice peut y être ajouté depuis la Composition. [06/11/2026 : enregistrement porté par la coche ; bouton « Valider les paramètres » conservé uniquement si une seconde étape est nécessaire, coche du questionnaire alors grise — D-499 précisée le 06/11/2026.] [Remplacé le 08/11/2026 (demande de Hermann : « Superset : il est possible dans le circuit de la composition de séance d'ajouter un troisième exercice, ça ne doit pas être autorisé. » ; registre ch07, « Recette du 08/11/2026 au soir — Superset limité ») : « un troisième Exercice peut y être ajouté depuis la Composition » — un Superset a au plus deux Exercices dans la Composition aussi : une carte venue d'ailleurs n'y est pas déposée, « Monter » / « Descendre » le franchit, « Dupliquer » d'un de ses membres est indisponible.] [08/11/2026, réponse de Hermann (« Superset : dans la composition on limite à deux exercices aussi. », registre ch07) : minimum de deux aussi — un membre d'un Superset à deux ne sort pas (glisser : aucun emplacement hors du Superset, la carte y revient ; « Monter » du premier ou « Descendre » du dernier refusés ; déplacement vers un autre Circuit refusé) et ne se supprime pas (message « Deux exercices au minimum dans un Superset ») ; le réordonnancement des deux membres reste permis.]

**Réouverture** (« Modifier le format ») : le questionnaire et le récapitulatif affichent les Exercices actuels du Circuit, y compris un troisième ajouté depuis la Composition ; la présence de plus de deux Exercices ne bloque pas « Valider les paramètres » ni « Enregistrer les modifications », sous réserve que tous les paramètres requis soient renseignés et cohérents ; « + Ajouter » reste désactivé ; un mouvement peut être retiré tant qu'il en reste au moins deux. [06/11/2026 : enregistrement porté par la coche ; bouton « Valider les paramètres » conservé uniquement si une seconde étape est nécessaire, coche du questionnaire alors grise — D-499 précisée le 06/11/2026.] [08/11/2026 (Superset limité, registre ch07) : un troisième Exercice ne peut plus être ajouté depuis la Composition ; ce paragraphe ne concerne plus qu'un Superset qui en comptait déjà trois avant cette règle — son traitement reste À CLARIFIER.] [Tranché le 08/11/2026 (réponse de Hermann, registre ch07) : un tel Superset reste tel quel ; il se réduit jusqu'à deux, jamais en dessous, et ne s'agrandit pas. « un mouvement peut être retiré tant qu'il en reste au moins deux » vaut aussi dans la Composition.]

**Questionnaire.** La ligne « Répétitions par série » est retirée : l'objectif dépend du mouvement. Le questionnaire garde la structure : Circuit (nombre de tours, **3 tours par défaut**), Récupération après le tour, Durée totale.

**Récapitulatif.** Le tableau reprend celui de la Progression et du For time (§9.3 de la référence Formats, §9 du complément du 5 novembre ci-dessus) : colonne **Unité** (mode Répétitions ou Durée, choisi au clavier), puis une colonne par tour (**Tour 1, Tour 2, Tour 3** ; 4 colonnes visibles au plus, défilement au-delà). [Colonne Unité remplacée le 08/11/2026 (spécification de Hermann, A, §9.5) : unité dans l'étiquette sous le nom.]
- **Aucune progression par défaut** : chaque tour est prérempli avec la valeur du premier ; l'utilisateur modifie les tours qui évoluent (charge montante 40 / 45 / 50 kg, répétitions dégressives 12 / 10 / 8).
- **Charge par tour**, par mouvement : bouton « + kg » / « − kg » sur chaque ligne (§9 du complément du 5 novembre). Présentation des charges : voir §9.
- **Présentation** : trois cadres séparés (Circuit ; tableau ; Récupération après le tour et Durée totale), §12.
- **À l'échec** n'est pas dans le tableau : c'est une condition d'arrêt, pas une unité ; elle se règle dans la modale de l'Exercice.

**Organisation.** Le Superset créé est un Circuit standard à **séries alternées**, trois tours par défaut : A1, B1, récupération, A2, B2… Chaque membre porte autant de séries effectives que de tours. Un tour ne rejoue pas la collection entière des séries de chaque membre. « Récupération après le tour » est la Récupération du **dernier** Exercice du Circuit ; aucun repos supplémentaire n’est ajouté entre les membres par cette préconfiguration. Les règles existantes de Pause terminale et de substitution par la Récupération restent applicables, sans double comptage.

**Troisième membre ajouté depuis la Composition.** Aucun transfert automatique : chaque Exercice garde sa Récupération. À la réouverture, « Récupération après le tour » affiche celle du nouveau dernier Exercice (« à renseigner » s’il n’en a pas) et l’enregistrement l’écrit sur lui ; les membres intermédiaires gardent la leur. [08/11/2026 (Superset limité, registre ch07) : plus aucun troisième membre n'entre depuis la Composition ; règle conservée pour un Superset qui en comptait déjà trois.] [08/11/2026 (réponse de Hermann) : ce Superset se réduit jusqu'à deux membres, jamais en dessous.]

**Écrans Figma :** « Superset — Questionnaire » (ligne retirée, 3 tours) ; « Superset — Récapitulatif » (tableau par tour : Squats sautés 12 / 12 / 12 sans charge, Fentes avant 10 / 10 / 10 à 12 kg ; « + Ajouter » désactivé avec deux mouvements ; déroulé à jour). Le libellé « Récupération après la paire » des écrans devient « Récupération après le tour ».

### 9.5 Tableaux, Tabata, 30/30, Renforcement et À l’échec

[07/11/2026 — présentation de tous les tableaux des Formats (deux formes : unité en colonne, séries en colonne) et des champs de valeur : remarque générale e de Hermann du 06/11/2026, registre ch07 « Homogénéité des tableaux des Formats et convention des champs de valeur » ; colonnes de même largeur, même écart, calées à droite ; champ de valeur standard (blanc / orange / rouge, 24 de haut, sans liseré, valeur centrée).] [08/11/2026 (a-amrap-table, a-emom-table) : tableaux à une ligne par mouvement — écart de 4, colonne à la largeur de son titre ou de son plus large champ, Max à 26 calé à droite ; tableau EMOM sans Pause de la feuille — colonnes à égale distance ; registre ch07, « Recette iPhone du 07/11/2026 au soir ».] [Remplacé le 08/11/2026 : écart de 4, largeurs mesurées sur le titre ou le plus large champ, Max à 26 calé à droite, colonne Unité et colonne Charge — voir « Spécification des tableaux du 08/11/2026 » ci-dessous.]

**Spécification des tableaux du 08/11/2026 (Hermann).** Texte intégral recopié au registre ch07, « Recette du 08/11/2026 — spécifications des tableaux » (A : tableau « séries en colonnes », référence EMOM, Figma `8624:30392` ; B : tableau « paramètres en colonnes », référence AMRAP, Figma `8624:30521`). Périmètre : format et présentation des récapitulatifs ; aucun comportement fonctionnel existant ne change. Valeurs à appliquer exactement :

- **Durées affichées au récapitulatif** : `M′SS″` à partir d'une minute (minutes sans zéro initial, secondes sur 2 chiffres, aucun espace : 1′00″, 6′00″, 22′39″), secondes seules en dessous (30″, 5″) ; prime U+2032, double prime U+2033. Cellules de durée, Intervalle, Durée, Durée totale, repère de fin du Déroulé (le début reste « 0 »). Valeur de dimensionnement : 99′99″.
- **Cadres** : 370 px, marges de 16 à gauche et à droite, fond #F9FAFC, rayon 16, sans bordure, séparés de 8 ; marge intérieure horizontale de 16. Lignes de paramètres de 40 (libellé Inter Regular 13 à y = 12, valeur centrée) ; séparateur de 1 #E0E3E8 entre deux lignes ; hauteur d'un cadre = 40 × n + (n − 1). Valeur modifiable : composant « Valeur modifiable », fond blanc, rayon 10, hauteur 24, marge horizontale 10, bord droit à 16 ; valeur non modifiable : bord droit du texte à 26. Champ à popover « Exécution » : hauteur 26, rayon 5, fond #5F60EE, bord droit à 16.
- **Les deux tableaux** (même grammaire : tout ce qui est commun est identique) : colonnes de valeurs de **44**, **12** entre deux colonnes (pas de 56), placées depuis la droite, la dernière à 16 du bord droit (avec trois colonnes : 198–242, 254–298, 310–354) ; colonne Mouvement de x = 16 jusqu'à 12 avant la première colonne, nom sur une ligne avec points de suspension. Pas de marge haute ; en-tête de **28** (Inter Medium 12, #595E66, texte à y = 6,5) ; lignes de **44** avec un séparateur de 1 #DEE3E5 en haut de chaque ligne ; marge basse 3,5 ; hauteur = 28 + 44 × mouvements + 3,5.
- **Ligne de mouvement** : nom Inter Regular 13 à y = 6,5 ; étiquette « (rép., +kg) », « (durée, −kg) » (Inter Semi Bold 11, parenthèses, virgule et ±kg en #0508E5, mot en #595E66 [parenthèses en #595E66 depuis le 08/11/2026 après-midi, c-tabata-recap : « Mettre les Parenthèse en gris » ; virgule en bleu, à confirmer]) à y = 24,5 ; cellules 44 × 24 à y = 10 sans charge, à y = 2,5 avec charge ; charge « (12 kg) » Inter Regular 11, #0508E5, centrée sous la cellule à y = 24,5, **sans cadre**. La ligne garde 44 dans les deux états ; nom et étiquette ne bougent pas.
- **Cellules** : 44 × 24, rayon 10, marge horizontale 0, texte centré, largeur fixe ; remplie : sans fond, Inter Semi Bold 13, #0508E5 ; vide : « — » en #D92D20 sur #FFF1F0.
- **Séries en colonnes (EMOM, Progression, For time, Superset)** : plus de colonne **Unité** (« rép. » ou « durée » dans l'étiquette). **Paramètres en colonnes (AMRAP)** : Mouvement | Objectif | Par tour | Max ; plus de colonne **Charge**, la charge est sous l'Objectif ; valeurs sans unité (« 10 rép. » → « 10 ») ; Par tour « + 2 » inchangé ; radio Max de 20 centré dans sa colonne, toujours à y = 12 ; ligne cochée en Max : Objectif et Par tour en #BFC2CC.
- **Déroulé** : cadre de 370, marges 8 / 16 / 8 / 16, éléments espacés de 4 (frise 22, repères 13, légende 18 avec 2 de marge haute : pastille + 6 + nom Inter Regular 13, 16 entre deux éléments).

*Mise en œuvre PRE-9 (08/11/2026) :* Death by, Tabata, 30/30, Renforcement et À l'échec prennent la présentation B (plus de colonne Charge, charge sous la première colonne, valeurs sans unité, étiquette « (rép.) » / « (durée) » sous le nom, lignes de 44 dans l'état « charge affichée » dès que « Avec charge » est actif) sans changement de comportement : t-coche-direct (06/11/2026) reste en vigueur — pas de « +kg » par mouvement, charge toujours présente avec « Avec charge », trait dans un cadre orange si elle est vide. « +kg » par mouvement : AMRAP (spécification B), EMOM, Progression, For time, Superset. [Remplacé le 08/11/2026 après-midi (c-tabata-recap) : t-coche-direct est remplacé pour ces cinq tableaux — « +kg » / « −kg » par mouvement, étiquette « (rép., +kg) », charge sous la première colonne seulement après « +kg », seule une charge affichée est parcourue par Suivant ; AMRAP inchangé (« AMRAP : c'est comme c'est développé actuellement. »). Parenthèses des étiquettes en gris #595E66 dans tous les tableaux, virgule en bleu (à confirmer). Titre « Mouvement » du tableau des séries ramené à x = 16 ; champ de la charge de 44, au focus compris (c-emom-recap).] Le format M′SS″ est appliqué au récapitulatif seulement (le questionnaire garde « 1 min », « 30 s ») — à confirmer par Hermann (registre ch07). [Remplacé le 08/11/2026 au soir — Hermann : « Et tu dois encore modifier le format des durées. » ; « Partout veut bien dire partout » ; « Il y a les heures aussi » ; « 75 minutes doit s’afficher 1h 15´ » : M′SS″ / S″ dans toute l'application (questionnaire compris), « Hh MM′ » à partir d'une heure (notation À CLARIFIER) ; libellés VoiceOver en toutes lettres ; registre ch07, « Recette du 08/11/2026 soir — format des durées ».]

**Règle.** Dans les récapitulatifs Progression, For time, Superset, Death by et EMOM, le tableau des mouvements est **isolé dans son propre cadre**, entre le cadre des paramètres qui le précèdent (nombre de séries, de tours, intervalle…) et celui des paramètres qui le suivent (pause, récupération, durée totale, condition d'arrêt, exécution). **Position.** Pour Tabata, 30/30, Renforcement, À l'échec (sous « Nombre de séries ») et For time (sous « Nombre de tours »), le tableau des mouvements est placé **juste sous la ligne du nombre de séries ou de tours**, qui forme son propre cadre ; les autres paramètres (durée totale, exécution, récupération…) suivent dans un troisième cadre. En Death by, le tableau n'a pas de fond blanc propre : il prend la couleur de son cadre. Ses valeurs portent leur unité, à côté de la valeur (« 1 rép. », « + 1 rép. », « 10 s », « + 10 s »). [Remplacé le 08/11/2026 (présentation commune de la spécification de Hermann, B, §9.5) : valeurs sans unité (« 1 », « + 1 », « 10″ », « + 10″ »), unité dans l'étiquette sous le nom.] Les cadres sont séparés de 8 px ; quand la place manque au-dessus du déroulé, l'écart descend à 4 px et le contenu de la modale défile si nécessaire.

**Écrans Figma :** « Progression — Récapitulatif » et ses écrans clavier et d'ajout de charge, « For time — Récapitulatif », « Superset — Récapitulatif », « Death by — Récapitulatif, dans chaque intervalle », « … en alternance », « … à la suite ».

**Progression : aucune.** Tabata et 30/30 sont des protocoles de temps fixe (20 / 10 s, 30 / 30 s) : on progresse par le nombre de répétitions ou la vitesse dans la fenêtre, pas par la durée d'une série à l'autre. Le récapitulatif n'a pas de tableau par série ; les séries variables restent accessibles dans la modale de l'Exercice pour un cas particulier.

**Charge : par mouvement** (interrupteur au questionnaire, §16 du complément du 5 novembre). Ces formats se font souvent au poids du corps, mais aussi au kettlebell ou au wall ball. Une seule valeur de charge par mouvement (charge commune de l'Exercice, identique d'une série à l'autre), saisie au clavier (pavé décimal avec virgule) ; « (+ kg) » sur un mouvement sans charge, « (12 kg) » puis « (− kg) » pour la retirer (restauration temporaire dans le même brouillon selon §16 du complément du 5 novembre). Deux présentations :
- **Un seul mouvement** : une ligne **Charge** dans le cadre des paramètres, sous Durée totale.
- **Plusieurs mouvements** : un tableau par mouvement dans son propre cadre (§12 du complément du 5 novembre), sous les paramètres. L'Objectif est le travail par série de chaque mouvement (20 s en Tabata, 30 s en 30/30 ; modifiable au clavier, Répétitions ou Durée) ; la ligne commune « Travail par série » est retirée des paramètres. **30/30** : trois colonnes de valeurs, **Objectif | Pause | Charge** ; la ligne commune « Pause » est aussi retirée. **Tabata** : **Objectif | Pause | Charge** également (« 20 s », « 10 s ») ; la ligne commune « Pause » est retirée des paramètres. La colonne Charge n'apparaît que si « Avec charge » est activé (§16 du complément du 5 novembre). [Remplacé le 08/11/2026 (présentation commune de la spécification de Hermann, B, §9.5) : Objectif | Pause, sans colonne Charge ; avec « Avec charge », charge toujours présente sous l'Objectif (cadre orange avec un trait si vide, t-coche-direct inchangé), sans « +kg » ; durées « 20″ », « 10″ ».] [Remplacé le 08/11/2026 après-midi (c-tabata-recap) : « +kg » / « −kg » par mouvement ; charge sous l'Objectif seulement après « +kg ».] [Remplacé le 26/11/2026 (recette iPhone de l'après-midi, § 9.9 complément) : Tabata, 30/30, HIIT — **Intervalle | Pause**, charge « (12 kg) » sous l'intervalle, Pause alignée à droite ; Renforcement — **Séries | Objectif | Pause**.]

**Écrans Figma :** « 30/30 — Récapitulatif », « P-Tabata — Récapitulatif, à la suite » et « … en alternance » : tableau Mouvement | Objectif | Pause | Charge, cette dernière colonne étant conditionnelle. Les lignes communes Travail par série et Pause sont retirées au profit des valeurs par mouvement. Le cas à un mouvement suit la règle décrite ci-dessus, même sans frame dédiée.

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[Contre-recette n° 3 bis du 03/11/2026 (f3-depart), Hermann, toujours applicable : « il manque la pause » — Pause toujours affichée au questionnaire, valeur initiale = pause des Exercices de base ; « ne pas calculer de durée total sur l'écran Questionnaire, l'utilisateur ne voit pas les valeur par défaut utilisées » — Durée totale au récapitulatif seulement (l'interrupteur « Avec charge » se place donc après Pause) ; « la ligne du mode d'exécution est la dernière, après la durée totale » ; colonne des noms fixe, colonnes des séries défilant horizontalement ; « clavier : supprimer le bouton "Next" ». « Aucun interrupteur global de charge » (02/11) remplacé le 04/11/2026 par l'interrupteur « Avec charge » du questionnaire (§9.3) ; « Suivant parcourt répétitions S1, charge S1, répétitions S2 » remplacé par l'ordre ci-dessus (objectifs puis charges). Fusion du 04/11/2026 de `main` 560f87bd dans `pre9-bmad/dev`.]


### 9.6 Séquence d'ouverture et modale « Paramètres d'exécution » allégée (25/11/2026, D-603)

- **Séquence.** À l'ouverture du format Tabata, l'écran de choix des mouvements s'affiche en premier ; le questionnaire reste accessible depuis cet écran. Aucun nouvel écran.
- **Modale « Paramètres d'exécution Tabata »** (ouverte en touchant un mouvement du questionnaire, ou depuis la Composition) : seuls **Charge** et **De chaque côté** sont présentés. Mode, Condition d'arrêt, Phases du mouvement, Séries, Objectif de durée, Pause, Cadence, Durée de l'exercice et Récupération n'y figurent plus ; le nombre de séries, la durée de travail, la pause et la récupération se règlent sur l'écran principal du format. Les exercices du Tabata gardent Durée, À l'objectif, sans phases et sans cadence. [Remplacé le 26/11/2026 par D-607 et D-608 : titre de la modale = nom du mouvement (D-608 point 2) ; Cadence rétablie et objectif de répétitions facultatif (D-607 points 2 et 3) ; cadres « Objectif de répétitions » + « Charge », puis « De chaque côté » + « Cadence » (D-608 point 8).]
- [Précisé le 25/11/2026 (D-603) : la règle « Règles des Exercices standards » du § 9 n'ouvre plus, dans cette modale, la modification individuelle de Mode, Phases, Séries, Objectif, Pause, Cadence, Durée de l'exercice et Récupération pour un exercice du Tabata.]
- Figma : « Tabata — Modale exercice, standard » et « Tabata — Modale exercice, en alternance » (modale allégée). L'intégration de la modale sera revue ultérieurement.
- [Précisé le 25/11/2026 (D-604) : règle générale au § 9.7 ; elle remplace la liste fermée « Charge et De chaque côté » pour les formats autres que les départs rapides.]

### 9.7 Modale d'un exercice de la séance : les champs utiles dans le contexte (25/11/2026, D-604)

[Report du 25/11/2026 depuis la branche de documentation `docs/planification-grille-creneaux` (non fusionnée), où ces décisions portent les numéros D-568, D-569 et D-570, déjà pris sur main : renumérotées D-603, D-604 et D-605. Interprétations de l'implémentation à confirmer : voir D-604 au registre (ligne Mode des départs rapides à unité libre, buy-in et buy-out en Nombre de répétitions, valeurs par défaut à la sortie, exercice seul d'un départ rapide, valeurs libres non enregistrées).]

[Précisé le 25/11/2026 (D-606) : pour un Exercice issu d'un format, l'appui sur la carte dans la Composition ouvre la page du format (§ 9.8) ; la modale par contexte ci-dessous n'est plus ouverte depuis la Composition pour ces Exercices. La liste des champs reste la référence de ce que la page du format doit proposer.]

[Remplacé en partie le 26/11/2026 par D-607 (§ 9.9) et D-608 (§ 9.10) : l'appui sur la carte ouvre de nouveau cette modale ; titre = nom du mouvement ; Cadence rétablie pour Tabata, 30/30, Renforcement, Superset et Progression (et HIIT) ; objectif de répétitions facultatif pour Tabata, 30/30 et HIIT ; Renforcement : champ valeur ; Superset : tableau standard par tour ; EMOM : intervalle propre à chaque série et à chaque tour, affiché et partagé « Dans chaque intervalle » ; AMRAP : « À l'échec » au choix et ligne Rôle dans toutes les modales ; For time : ligne Condition d'arrêt non affichée.]

**Règle.** La modale « Paramètres d'exécution » d'un exercice déjà dans la séance n'affiche que les champs dont l'utilisateur a besoin dans son contexte. Un champ déjà réglé par le questionnaire, le récapitulatif ou le circuit du format n'y figure pas ; pour le changer, on rouvre le circuit sur l'écran principal du format (§ 7.9).

| Contexte de l'exercice | Champs affichés |
|---|---|
| Tabata, 30/30, Renforcement, Progression, À l'échec, Superset | Charge, De chaque côté [Complété le 26/11/2026 par D-607 : Cadence (Tabata, 30/30, Renforcement, Superset, Progression) ; Tabata, 30/30 (et HIIT) : objectif de répétitions facultatif ; Renforcement : valeur ; Superset : tableau par tour] |
| EMOM (standard, en alternance) | Mode, Condition d'arrêt, Nombre de répétitions, Intervalle, Charge, De chaque côté |
| EMOM dans chaque intervalle | Mode, Condition d'arrêt, Nombre de répétitions, Charge, De chaque côté [Complété le 26/11/2026 par D-608 point 1 : Intervalle du tour, partagé par les mouvements] |
| AMRAP | Mode, Condition d'arrêt, Rôle (en circuit), Nombre de répétitions, Incrément par tour, Charge, De chaque côté [Remplacé en partie le 26/11/2026 : Rôle dans toutes les modales (D-608 point 9) ; « À l'échec » au choix (D-607 point 7)] |
| Death by (standard) | Mode, Condition d'arrêt, Nombre de répétitions, Incrément par intervalle, Intervalle, Charge, De chaque côté |
| Death by dans chaque intervalle | Les mêmes, sans Intervalle |
| For time | Mode, Condition d'arrêt, Rôle (en circuit), Séries (tableau des répétitions et pauses), Charge, De chaque côté ; en buy-in ou buy-out : Nombre de répétitions à la place de Séries [Remplacé le 26/11/2026 par D-607 point 7 : Condition d'arrêt non affichée] [« en buy-in ou buy-out : Nombre de répétitions à la place de Séries » — remplacé le 29/11/2026 (registre D-604) : Séries (identiques ou variables) et tableau, comme le rôle Tour] |
| Exercice libre | Tous les champs d'un exercice libre |

Retirés dans les quatre derniers formats : Phases du mouvement, Cadence, Durée de l'exercice (ou durée maximum), Récupération, Pause. [Remplacé en partie le 26/11/2026 (recette iPhone de l'après-midi, D-608 point 6, § 9.10) : avec phases, la ligne « n phases » et son tableau figurent dans toutes les modales.]

**Sortie et entrée d'un format.** [Remplacé le 07/12/2026 par D-649 (Hermann : « Ce déplacement ne marche pas bien : décision de ne plus autoriser de déplacement d'un exercice libre dans un format, et inversement, d'un format vers un exercice libre, ou d'un format vers un autre format. ») : dans la Composition, un exercice libre n'entre plus dans un format et un mouvement n'en sort plus ; les deux règles ci-dessous ne s'appliquent plus aux déplacements.]
- Un exercice déplacé hors du format prend les champs d'un exercice libre, avec les valeurs par défaut d'un exercice libre ; aucune valeur du bloc d'origine n'est reprise.
- Un exercice libre qui entre dans un format présente les champs du format ; ses autres valeurs sont conservées, masquées et inactives, et réapparaissent s'il sort du format.

**Séquence d'ouverture.** Étendue à **tous les formats, sans exception** (Tabata, 30/30, Renforcement, Progression, À l'échec, Superset, EMOM, AMRAP, Death by, For time) : à la première ouverture du format, l'écran de choix des mouvements s'affiche en premier, sans nouvel écran. Le lien du haut de cet écran s'intitule **« Paramètres »**.

**Recouvrement (D-605).** À l'ouverture d'un format depuis la modale « Formats d'entraînement », la modale du format la recouvre entièrement : aucune partie de la modale des formats n'est visible derrière. Les écrans Figma du prototype la recouvrent déjà (la fenêtre des formats occupe de 103 à 850 pt, la modale du questionnaire de 95 à 866 pt) ; la correction porte sur l'application.

Figma : modales de « 30/30 — Modale exercice », EMOM (standard, en alternance, dans chaque intervalle), AMRAP (dans un circuit, buy-in, simple à l'échec, durée à l'échec), Death by (standard, dans chaque intervalle) et For time (standard, dans un circuit, buy-in ou buy-out) allégées, hauteur de feuille adaptée. Renforcement, Progression, À l'échec et Superset n'ont pas de modale dédiée dans le prototype : la règle s'y applique par la documentation. « Conception — Hors MVP » non touché.

### 9.8 Appui sur un Exercice, exercice libre et écran des formats (25/11/2026, D-606)

[Report du 25/11/2026 depuis la branche de documentation `docs/planification-grille-creneaux` (non fusionnée), où cette décision porte le numéro D-571, déjà pris sur main : renumérotée D-606.]

- **Appui sur la carte (Composition).** Pour un Exercice issu d'un format, l'appui sur la carte ouvre la **page unique du format** (il n'y a plus de page de récapitulatif distincte du questionnaire) ; la modale « Paramètres d'exécution » n'existe plus pour ces Exercices. Déplacer, dupliquer et supprimer restent des actions de la carte ; l'appui sur la photo ouvre la fiche en lecture seule (inchangé). La Charge et « De chaque côté » doivent être réglables dans la page du format. [Remplace, pour les Exercices issus d'un format, la modale par contexte du § 9.7 ; la liste des champs du § 9.7 reste la référence de ce que la page doit proposer.] [Remplacé le 26/11/2026 par D-608 point 1 (§ 9.10) : l'appui sur la carte ouvre de nouveau la modale « Paramètres d'exécution » allégée (§ 9.7, § 9.9) ; la ligne « N tours alternés / groupés » et sa durée ouvrent la page du format ; depuis cette page, l'appui sur un mouvement ouvre la même modale.]
- **Exercice libre.** Il se règle dans une modale de type format (Figma « Exercice libre — Modale de type format »), mêmes composants que les questionnaires : Mode (Répétitions par défaut), objectif « À l'objectif », Charge par « (+ kg) » dans le tableau, « De chaque côté » en ligne. [Remplacé le 26/11/2026 (§ 9.10) : Charge en ligne Avec | Sans comme les autres écrans de paramètres, et page décrite au § 9.10.]
- **Écran des formats (« Créer un exercice »).** Titre centré, aucun sous-titre ; carte **Libre** de la même taille que les autres, en première position, logo en cadre pointillé, sous-titre « un mouvement, à régler ». [Remplacé le 26/11/2026 par D-608 point 4 (§ 9.10) : 12 formats, sous-titre « Construire son propre exercice ».]
- Figma (Prototype MVP) : écran des formats `9977:19613` ; modale libre `13242:26255`. À valider sur iPhone.
- [Application du 25/11/2026, à confirmer par Hermann : (1) « Exercice issu d'un format » = membre d'un Circuit qui porte son modèle d'origine ; un exercice seul issu d'un format (un seul mouvement, sans Circuit) n'a pas de page de format à rouvrir et garde la modale par contexte du § 9.7 (À CLARIFIER). (2) Charge : déjà réglable dans la page du format (ligne « Charge » d'un seul mouvement, « (+ kg) » dans les tableaux) ; « De chaque côté » : aucun écran Figma de page de format ne le montre — il reste réglable dans la modale du mouvement ouverte depuis la page (§ 9.7), sans nouvelle ligne inventée (À CLARIFIER). (3) Exercice libre : titre « Exercice libre », zone de contexte, accroche et valeurs par défaut (Répétitions, « À l'objectif ») appliqués ; le tableau « Exercice | S1 … Sn » avec « (+ kg) », « Nombre de séries » et une Pause commune, à la place de la ligne Charge et du tableau des séries variables, retirerait la Pause propre à chaque série, le déplacement et la suppression d'une série : en attente de l'accord de Hermann (À CLARIFIER), la saisie des séries reste celle de la feuille.]

### 9.9 Réglages d'exercice par format, catalogue en modification, nom du Superset (25/11/2026, D-607)

[Report du 26/11/2026 depuis la branche de documentation `docs/planification-grille-creneaux` (non fusionnée), où cette décision porte le numéro D-572, déjà pris sur main : renumérotée D-607.]

Ces règles décrivent le contenu de la modale « Paramètres d'exécution » allégée.

**Général.** Le clavier ne masque jamais le champ saisi ; « De chaque côté » : menu natif iOS ; « + Ajouter » devient « + Modifier » dès qu'un mouvement est choisi ; 5 mouvements au plus par format. Catalogue en modification : sélectionnés figés en haut (zone plafonnée à environ 40 % de la hauteur, défilement interne), liste qui défile dessous et disparaît derrière la zone figée, marge sous la dernière carte ; désélectionner une carte la libère. [Étendu le 07/12/2026 (recette cf2-modifier-mvts v4, Hermann : « Les mouvements sont figés lors d'une modification, mais ne le sont pas à la première sélection, ils doivent l'être aussi lors de la première sélection. ») : même zone figée dès la première sélection (format neuf, « + Ajouter »), catalogue du format et modale de sélection.]

| Format | Réglages d'exercice (ajouts à D-604) |
|---|---|
| Tabata, 30/30 | Cadence ; objectif de répétitions facultatif ; s'il est renseigné, résultat (total de répétitions par exercice) saisi après l'exécution, facultatif ; sinon aucun résultat [Remplacé le 10/12/2026 par D-676 : « Résultat mesuré » (Aucun, Nombre de répétitions, Distance parcourue) remplace « Objectif de répétitions » pour Tabata, 30/30, HIIT, juste avant « Charge » ; une valeur déjà enregistrée est conservée, non affichée.] |
| Renforcement | Valeur (répétitions ou durée selon le Mode, validation possible en Durée) ; Cadence |
| Superset | Tableau standard par tour (identiques ou variables), charge si besoin ; Cadence ; « Récupération après le tour » vide : « — » ; validation possible en Durée |
| Progression | Cadence ; pas de pause globale |
| EMOM | Intervalle propre à chaque mouvement et à chaque tour ; plus d'un tour : tableau par série (objectif, intervalle, charge) ; « Dans chaque intervalle » : intervalle de chaque tour partagé, la modification se répercute sur les autres mouvements |
| AMRAP | Condition d'arrêt « À l'échec » ou « À l'objectif » (le terme « Max » disparaît) |
| For time | Condition d'arrêt toujours « À l'objectif » : ligne non affichée |

**Paramètre global « Nombre de Tabata / de 30/30 / d'EMOM / de For time ».** Nombre de tours du circuit en « À la suite », nombre de cycles en « En alternance ». « Repos entre les cycles » n'apparaît que si le nombre est supérieur à 1.

**Nom du Superset.** 2 mouvements : Superset ; 3 : Tri-set ; 4 et plus : Giant set. Le nom de la modale, la proposition de préfixe du nom de séance et le nom du format sur la carte du catalogue suivent la sélection.

[Application du 26/11/2026 (branche `feat/formats-reglages-d607-d608-20261126`), interprétations à confirmer par Hermann : (1) « De chaque côté » : sur iOS, l'Enchaînement se choisit dans le menu natif iOS ; hors iOS, le déroulant Figma de PRE-7 (D-447, B5) est conservé. (2) Catalogue en modification : 5 mouvements au plus pour l'ensemble du format, buy-in et buy-out compris ; zone figée plafonnée à 40 % de la hauteur ; au-delà, message « Cinq mouvements au maximum ». (3) Tabata, 30/30, HIIT : l'objectif de répétitions est une donnée facultative des paramètres d'exécution de l'exercice, enregistrée seulement si elle est renseignée ; la cible de durée n'est ni réutilisée ni modifiée. Le résultat (total de répétitions saisi après l'exécution) n'est pas réalisé : l'exécution est hors du périmètre de cette livraison (À CLARIFIER : écran et moment de la saisie). (4) Progression : la ligne de pause globale est retirée du questionnaire ; la pause de chaque série reste dans le tableau. (5) Superset : la modale retrouve la ligne des séries (identiques ou variables), son tableau et la pause ; le nom Superset / Tri-set / Giant set suit le nombre de mouvements. (6) EMOM : un intervalle par série, enregistré seulement quand les séries diffèrent, et, « Dans chaque intervalle », un intervalle par tour porté par le circuit, enregistré seulement quand les tours diffèrent. L'exécution applique encore à tous les tours l'intervalle du tour 1 (À CLARIFIER ; exécution hors périmètre). (7) AMRAP : « À l'échec » au choix dans la modale et dans la colonne du tableau (ancienne colonne « Max »), y compris pour un mouvement de la boucle ; For time : ligne Condition d'arrêt non affichée. (8) Point 4 (« Nombre de Tabata / de 30/30 / d'EMOM / de For time » et « Repos entre les cycles ») : non réalisé — À CLARIFIER : où enregistrer le repos entre les cycles ; structure produite en « À la suite » et en « En alternance » ; lien avec les nombres de tours ou de séries déjà présents pour le For time et l'EMOM ; valeur par défaut ; le HIIT est-il concerné ?]

**Complément — recette iPhone du 26/11/2026 (après-midi), Hermann (classe B ; registre ch07, compléments de D-607 et D-608).**

- **Général.** « Zone de contexte : la durée totale est alignée à droite, en texte noir. » [Application : durée de séance de la zone de contexte de la Composition, calée au bord droit de la colonne, en `text-primary` (elle suivait la puce Étiquette en gris tertiaire). Les pages des formats affichent déjà la Durée totale à droite, en noir, dans le cadre des paramètres.]
- **Superset.** « A la validation du nombre de mouvements, le titre change (ok), mais le sous-titre doit changer aussi (deux, trois, quatre, ou cinq). » L'accroche suit le nombre de mouvements : « Deux / Trois / Quatre / Cinq exercices enchaînés sans repos, … ». [Application : 3 mouvements et plus, « puis une récupération après le tour » (au lieu de « après la paire ») — À CLARIFIER.]
- **Tabata, 30/30, HIIT (page du format).** Colonne « Objectif » → **« Intervalle »** ; tableau **Intervalle | Pause**, plus de colonne Charge : la charge s'écrit sous la valeur de l'intervalle, en plus petit et entre parenthèses (« (12 kg) ») ; sans charge, rien. Dernière colonne (Pause) alignée à droite. **Durée totale = dernière ligne des paramètres** : après « Récupération entre les mouvements » (Tabata à la suite), sinon après « Exécution ».
- **Renforcement.** Durée totale après « Exécution » ; **ligne globale « Nombre de séries » supprimée** ; tableau **Séries | Objectif | Pause** — « Séries » : nombre de séries de chaque mouvement ; charge sous l'Objectif (« (12 kg) ») ; dernière colonne à droite. Modale « Paramètres d'exécution » en **trois cadres** : (1) Mode ; (2) Nombre de répétitions, Nombre de séries, Pause, Charge ; (3) De chaque côté, Cadence. [Application : le nombre de séries est une donnée propre au mouvement dans le brouillon du format (`seriesCount`, additive ; absente : celle du format), écrite sur l'Exercice produit ; durée totale et Déroulé en tiennent compte. En alternance (circuit à séries alternées, dont les membres héritent du nombre de tours), le nombre reste commun : la case d'une ligne règle tous les mouvements et la modale l'affiche comme imposé — À CLARIFIER.]
- **Death by.** Tableau **Départ | Incrément** : plus de colonne Charge, la charge sous la valeur de « Départ » ; Incrément aligné à droite.
- **Progression.** Durée totale après la ligne « Exécution ».
- **À l'échec, AMRAP, EMOM, Superset, For time** : tableaux inchangés.
- **Écran « Exécution d'un exercice — démarrée ».** « Ajouter la quatrième forme d'angle, en bas à gauche du cadran, symétrique de celle du bas à droite (sans contenu). » [Application : forme vide posée en bas à gauche quand celle du bas à droite est affichée et qu'aucune information (charge) n'occupe ce coin.] [Remplacé le 26/11/2026 (soir), décision de Hermann : « ne mettre l’angle que si une information est affichée » (D-529, coins dynamiques, PR #462) — forme vide retirée.]

[Remplace, pour ces formats, au § 9.5 : « Objectif | Pause | Charge » et « charge sous l'Objectif seulement après « +kg » » (Formats à tableau du 15/11/2026 : colonne Charge), et l'ordre « Durée totale, puis Exécution » des paramètres.]

**Complément — recette iPhone du 26/11/2026 (soir), Hermann (classe B ; registre ch07, complément de D-607).**

- **Death by — titre de colonne.** « remplacer le titre de colonne "incrément" par "+/- /tour" » (« le nom de colonne "incrément" est trop long ») : tableau **Départ | ± / tour** (écrit comme la colonne de l'AMRAP). « Incrément » reste le nom lu par VoiceOver des cases et le titre de la ligne de la modale (« Incrément par intervalle »). [« Départ | Incrément » ci-dessus — remplacé pour le titre de la colonne.]
- **Bouton ± de la barre du clavier.** « quand + est activé, le - est bleu clair, et inversement quand - est activé le + est clair » : le bouton montre « + » au-dessus de « − » ; le signe actif garde la couleur de la barre, l'autre est bleu clair. [Application : le bouton n'existe que pour l'Incrément par tour de l'AMRAP (incrément signé) ; l'incrément du Death by reste positif, au moins + 1 (« Règle » du complément du 5 novembre ci-dessous) — l'ajouter au Death by : À CLARIFIER.]
- **Death by — incrément et phases du mouvement.** « Incrément par tour d'un exercice qui a un mouvement avec des phases : l'incrément doit être un multiple de la somme des phases (message d'information avec proposition inférieure, supérieure, ou annuler). Ce n'est pas une obligation. » Incrément en Durée d'un mouvement à phases, non multiple de la durée du motif (somme des durées des phases) : à la validation de la saisie, sur la page du format comme dans la modale, message natif « Arrondir l'incrément ? » avec le multiple inférieur (proposé s'il reste ≥ 1 s), le multiple supérieur (dans la borne du champ, 1 h) et « Annuler », qui garde la valeur saisie ; aucun blocage. En Répétitions : aucun message. [Recette iPhone du 27/11/2026 (matin) : Hermann, « Lorsque le message sur l'arrondi s'affiche, le clavier disparait et la modale des paramètres se baisse faisant apparaître la modale Death by et modifier une séance (soit 4 écrans affichés par couches sur un même écran). Il ne faut que l'écran reste tel quel pendant le message (le clavier ne disparaît pas). » — pendant le message, la page du format ou la modale des paramètres reste dans sa position ; après le choix, la saisie reprend dans le champ voulu (suivant ou précédent) ; après « Fermer », le clavier reste fermé. Sur la page, « à la validation de la saisie » = à la sortie de la case (Suivant, Précédent, Fermer), jamais à chaque chiffre tapé. Le message natif iOS retire le clavier pendant son affichage : écran figé, clavier rendu après le choix ; clavier visible pendant le message : À CLARIFIER (rapport `.github/orchestration/reports/2026-11-27_RECETTE-28-DEATHBY3.md`).] [« message natif » et « Le message natif iOS retire le clavier » remplacés le 29/11/2026 — Hermann, recette iPhone du lot 24 : « Fermeture du clavier iOS ; tu écris que c'est imposé, mais cela ne me va pas » ; « La partie basse de l'écran est un mixte de la modale des paramètres coupé, et de l'écran de modification de séance » : la proposition d'arrondi est une carte de décision affichée dans la modale ou la page du format, sur un voile, au-dessus du clavier ; le clavier reste ouvert et l'écran ne bouge pas ; mêmes textes et mêmes choix.]

**Page et modale d'À l'échec (29/11/2026).** Hermann, recette iPhone du lot 24 (constat b) : « Supprimer la ligne « Nombre de séries ». Ajouter la colonne « Séries » en première position, avec une valeur par mouvement, commune en « En alternance ». Ecrire "A l'échec" en plus petit pour tenir sur une ligne. Supprimer la colonne « Charge » et afficher la charge sous « à l'échec », en petit, entre parenthèses. Lorsque c'est bilatéral, ajouter le paramètre de la "Pause au changement de côté". » — tableau « Séries | Objectif | Pause » (même règle de nombre de séries que le Renforcement : propre à chaque mouvement « À la suite », commun et lié « En alternance »), « À l'échec » sur une ligne, charge « (12 kg) » dessous, dernière colonne alignée à droite ; mouvement de chaque côté : ligne « Pause entre les côtés » dans sa modale [interprétation : la modale porte les réglages de côté du mouvement]. Remplace pour À l'échec « Objectif | Pause | Charge » et la ligne « Nombre de séries » de la page. Rôle (AMRAP, For time) : options de la largeur de celles de Mode et Condition d'arrêt (constat a, même recette).
- **AMRAP — À l'échec.** « Sélection "à l'échec" dans le tableau : "incrément par tour" dans la modale doit être grisé » : la ligne « Incrément par tour » de la modale a son titre grisé comme sa valeur « — » (« — » gris = non pertinent), y compris quand un autre réglage de la modale est incomplet.

### 9.10 Navigation vers les réglages, titre des modales, HIIT, écran des formats, phases (26/11/2026, D-608)

[Report du 26/11/2026 depuis la branche de documentation `docs/planification-grille-creneaux` (non fusionnée), où cette décision porte le numéro D-573, déjà pris sur main : renumérotée D-608.]

**Navigation.** Appui sur la carte d'un Exercice : modale « Paramètres d'exécution » allégée (§ 9.7, § 9.9) ; fermée (✕ ou ✓), retour à la Composition. [Remplacé le 20/12/2026 (D-713) pour les formats présentés dans le rail : ni page globale ni modale, les paramètres se règlent dans des tiroirs de la carte — voir [Composition — formats dans le rail](KODJO-Composition-formats-dans-le-rail-2026-12-20.md).] Appui sur la ligne « N tours alternés / groupés » et sa durée : page globale du format (récapitulatif), mêmes paramètres, modifiables ; fermée, retour à la Composition ; depuis cette page, l'appui sur un mouvement ouvre la modale allégée, dont la fermeture ramène à la page ; la modale est la même, qu'elle soit ouverte depuis la Composition ou depuis la page. Un Exercice hors circuit (exercice libre, format à un seul mouvement) n'a que la modale. Dans la modale « Dans chaque intervalle », l'intervalle partagé du circuit est affiché et modifiable ; la modification se répercute sur les autres mouvements. Photo (fiche), déplacer, dupliquer, supprimer : inchangés sur la carte. Aucun indice visuel ajouté (la ligne a déjà son chevron) ; à juger au test iPhone.

**Présentation des modales « Paramètres d'exécution ».** En-tête sans trait de séparation ; zone colorée en dégradé (couleur du format ; gris neutre pour les modales génériques) du haut de la modale jusqu'au bas de l'en-tête, sur toute la largeur (386 pt) ; titre à 18. Tabata, 30/30, HIIT : cadre « Objectif de répétitions » + « Charge », cadre « De chaque côté » + « Cadence » (Cadence en dernier). [Remplacé le 10/12/2026 par D-676 : « Résultat mesuré » (Aucun, Nombre de répétitions, Distance parcourue) remplace « Objectif de répétitions » pour Tabata, 30/30, HIIT, juste avant « Charge » ; une valeur déjà enregistrée est conservée, non affichée.] AMRAP : ligne « Rôle » dans toutes les modales ; en « À l'échec », ligne « Nombre de répétitions par tour » ou « Durée par tour » affichée grisée, valeur « — ».

**Titre de la modale.** Nom du mouvement, « … » s'il est trop long (Figma : composant d'en-tête de modale et toutes les modales de paramètres). [Remplacé le 26/11/2026 (après-midi, D-608 point 2) : nom du mouvement sur deux lignes centrées s'il est trop long, sans points de suspension.]

**HIIT.** Format préconfiguré modifiable, sur le modèle du 30/30 : Mode Durée ; 6 séries identiques ; objectif 40 s ; pause 20 s ; Durée de l'exercice 6 min ; Récupération 0 s. Vert lime, logo de deux éclairs, sous-titre « Booster sa dépense énergétique ». Écrans Figma : « HIIT — Récapitulatif » (2 mouvements, 12 min) et « HIIT — Modale exercice » ; les autres écrans (choix des mouvements, exécution) sont ceux du 30/30. Les modales HIIT, 30/30 et Tabata (standard et en alternance) portent les réglages de D-607 en deux cadres : « Objectif de répétitions (facultatif) » et « Charge », puis « De chaque côté » et « Cadence » (Cadence toujours en dernier, comme sur les écrans de paramètres). [Remplacé le 10/12/2026 par D-676 : « Résultat mesuré » (Aucun, Nombre de répétitions, Distance parcourue) remplace « Objectif de répétitions » pour Tabata, 30/30, HIIT, juste avant « Charge » ; une valeur déjà enregistrée est conservée, non affichée.]

**Écran « Créer un exercice ».**

| # | Format | Sous-titre |
|---|---|---|
| 1 | Exercice libre | Construire son propre exercice |
| 2 | Renforcement | Construire et tonifier ses muscles |
| 3 | Superset | Intensifier le travail musculaire |
| 4 | Progression | Développer sa force maximale |
| 5 | À l'échec | Stimuler le muscle et tester ses limites |
| 6 | Death by | Repousser son seuil de fatigue |
| 7 | HIIT | Booster sa dépense énergétique |
| 8 | Tabata | Améliorer son explosivité en quatre minutes |
| 9 | 30/30 | Améliorer son souffle et sa résistance |
| 10 | EMOM | Mieux récupérer entre les efforts |
| 11 | AMRAP | Développer son endurance globale |
| 12 | For time | Gagner en vitesse sous la fatigue |

**Page « Exercice libre »** (Figma « Exercice libre — Modale de type format »). Parcours : Créer un exercice → carte Libre → écran « Exercice libre — Choix du mouvement » (recherche, filtre, tri, catalogue, un seul mouvement [plusieurs mouvements, tous posés ensemble — remplacé le 12/12/2026, D-686] ; ✓ inactif tant qu'aucun mouvement n'est choisi) → page. Coque du format : zone colorée grise, titre centré « Exercice libre », sous-titre sur deux lignes « Réglez librement chaque paramètre de l'exercice. ». Lignes, dans l'ordre : cadre Mouvement (titre « Mouvement » avec lien « Changer » qui ramène au choix du mouvement ; ligne mouvement : photo, nom, famille, niveau ; ligne « Phases du mouvement » avec « n phases » et chevron, seulement si le mouvement a des phases) ; cadre Mode (Durée | Répétitions, Répétitions par défaut) et Condition d'arrêt (À l'échec | À l'objectif, À l'objectif par défaut) ; cadre Séries (Identiques | n séries variables) avec son tableau, puis Charge (Avec | Sans) ; cadre De chaque côté (Avec | Sans), Cadence (Autre | 1 s | Sans) et Récupération (30'' par défaut). Pas de bouton « + Créer un mouvement » : un nom inexistant validé crée le mouvement. Une fois créé, l'exercice se modifie depuis la Composition par la modale « Paramètres d'exécution » allégée, comme tout exercice. Un exercice sorti d'un format prend les champs et valeurs par défaut d'un exercice libre ; un exercice libre qui entre dans un format garde ses autres valeurs masquées et inactives (elles réapparaissent à la sortie). [Texte reporté le 26/11/2026 depuis la branche de documentation (3524f351). Remplace : « **Modale de l'exercice libre (mise en page).** Coque du format : zone colorée grise, titre centré « Exercice libre », sous-titre sur deux lignes, bandes pleine largeur. Mouvement et phases dans un même cadre ; option sélectionnée à droite ; lignes de 38 pt ; trois dernières lignes dans un même cadre ; pas de « + Créer un mouvement » (valider un nom inexistant crée le mouvement). »] [Application du 26/11/2026 : écran de choix et page dans la feuille native de « Créer un exercice » ; un nom inexistant validé (touche Entrée) ouvre la fiche de création d'un mouvement avec ce nom ; l'enregistrement ouvre la page. Récupération 30'' propre à l'exercice créé par la page ; la sortie d'un format sans valeurs libres garde « sans Récupération » (À CLARIFIER).] [Recette iPhone du 26/11/2026 (après-midi), Hermann : « Le mouvement doit être en première ligne et figé par rapport au défilement du catalogue, comme pour les autres formats. » — sur l'écran « Exercice libre — Choix du mouvement », le mouvement choisi est figé en première ligne sous la recherche, en état sélectionné, comme la zone figée du catalogue d'un format en modification (D-572 : fond blanc opaque, mêmes marges et même écart que les cartes) ; il ne figure plus dans la liste qui défile dessous ; le toucher le désélectionne ; après « Changer » ou Retour depuis la page, il reste choisi et figé, y compris un mouvement qui vient d'être créé. Même recette : « Tester » trouvé pour « T » et « Te », pas pour « Tes » — la recherche le trouve (début de mot, R-8) ; la liste gardait sa position de défilement sur des résultats devenus courts (classe A : comme au catalogue des formats, recette du 05/11/2026 s-fond, à chaque recherche ou filtre la liste repart de son début, sous la recherche).] [Recette iPhone du 26/11/2026 (soir) : zone figée recouverte par la liste (« la liste la chevauche ») et recherche « ko » dès qu'il reste au plus deux résultats (« Tes », « bo », « rol », « etirement du m »). Classe A, règles inchangées. La cause « position de défilement » ci-dessus est incomplète — remplacée : en feuille native, react-native-screens retaillait la liste (ou la zone figée) au cadre entier de la feuille ; correction technique et hypothèse à vérifier sur iPhone : registre ch07, D-608 point 5 ; rapport `.github/orchestration/reports/2026-11-27_RECETTE-27-11-LIBRE2.md`.] [Recette iPhone du 27/11/2026 (matin) : « Ajouter ce mouvement » en bas du catalogue (inactif sans mouvement choisi ; valide le choix, referme le catalogue et ouvre la page) ; le ✓ de l'en-tête reste grisé tant que le catalogue est ouvert. [« ✓ inactif tant qu'aucun mouvement n'est choisi » — remplacé le 27/11/2026.] [Réponse de Hermann du 27/11/2026 (lot 24) : sans mouvement choisi, le bouton du bas est actif, s'intitule « Fermer sans sélectionner » et ferme l'écran comme la croix (remplace : « inactif sans mouvement choisi ») ; le ✓ grisé est conservé.] Citation exacte de Hermann : registre ch07, D-608 point 5 ; rapport `.github/orchestration/reports/2026-11-27_RECETTE-28-LIBRE3.md`.] [Recette iPhone du 30/11/2026 (registre D-630 [renuméroté le 02/12/2026, ex-D-625 de la recette], citations de Hermann) : croix (ferme sans ajouter) à la place du retour ; lignes toutes de 44 (remplace « lignes de 38 pt ») ; un seul cadre continu pour toutes les lignes (remplace « bandes » et cadres séparés) ; Charge sous la valeur de la série, puis Pause ; ordre de fin : De chaque côté, Pause entre les côtés, Cadence, Durée de l'exercice, Récupération (remplace « trois dernières lignes dans un même cadre » et la Durée avant le dernier cadre) ; Entrée dans la recherche : nom exact ou résultat unique — le mouvement est validé et la page s'ouvre ; sinon, fiche de création comme avant. Toutes les modales « Paramètres d'exécution » : un seul cadre, lignes de 44 ; À l'échec : « Nombre de séries » sous Mode et « Pause après chaque série ».]

**Phases.** Définies dans la fiche du mouvement. Sans phases : pas de ligne. Avec phases : nombre fixé, ligne « n phases » (chevron) pour modifier la valeur de chaque phase ; sons et images de chaque phase désactivables ; la durée des phases compte toujours dans le temps. Remplace l'option Avec / Sans phases. [Figma : seule la modale de l'exercice libre applique cette règle ; les autres écrans « Création activité — Paramètres » restent à aligner.] [Recette iPhone du 26/11/2026 (soir), ligne d607-phases, Hermann : « Les textes du libellé doivent être noirs, pas en gras. Remettre les symboles de croix inactifs à chaque ligne, ils ont été remplacés par des symboles paramétrage. » — tableau des phases de la modale : libellés noirs en Regular, croix inactive à chaque ligne ; l'interrupteur du son qui remplaçait la croix est retiré ; l'endroit où le son d'une phase se désactive est à clarifier (règle « désactivables » inchangée). Registre D-608.]

[Application du 26/11/2026 (branche `feat/formats-reglages-d607-d608-20261126`), interprétations à confirmer par Hermann : (1) Navigation : dans l'en-tête d'un circuit issu d'un format, le nombre, l'adjectif de nature (« alternés », « groupés ») et la durée ouvrent la page du format ; le chevron et le nom replient toujours le circuit ; un circuit construit à la main est inchangé. (2) En-tête des modales : la zone colorée prend la couleur de fond du format ; gris neutre #F1F2F5 sinon, et pour l'exercice libre. Titre : nom du mouvement sur une ligne, terminé par « … » s'il est trop long ; les titres génériques (sans mouvement) sont inchangés. (3) AMRAP : ligne Rôle dans toutes les modales (AMRAP à un seul mouvement : Tour, Buy-in indisponible) ; en « À l'échec », ligne grisée « Nombre de répétitions par tour » ou « Durée par tour », valeur « — ». (4) HIIT : nouveau format préconfiguré (clés propres, fond #F5F9E2, bande #EAF3C8, logo de deux éclairs) ; ses clés s'enregistrent comme celles des autres formats, ce qui demande une migration de la base (ch. 12).]

[Recette iPhone du 26/11/2026 (après-midi), décisions de Hermann (registre D-607 et D-608, compléments du même jour) — modale « Paramètres d'exécution » (Composition et formats ; page « Exercice libre » inchangée) : (A) pas de barre horizontale au-dessus du titre ; fermeture uniquement par la croix (sans valider) ou la coche (valide), glissé vers le bas désactivé ; hauteur adaptée au contenu, sans espace superflu sous le dernier cadre ; titre sur deux lignes s'il est trop long (puis « … »), centré verticalement entre les bords haut et bas de la zone colorée [remplace « Nom du mouvement, « … » s'il est trop long » sur une ligne] ; (B) au focus d'un champ (cellules des tableaux comprises), le clavier pousse la modale vers le haut en un seul mouvement, synchronisé avec les tableaux, à l'apparition comme à la disparition, sans rebond ; tout le contenu reste visible au-dessus du clavier, autant que possible ; la ligne n'est pas colorée au focus ; le champ et son cadre grossissent légèrement pendant le focus et la frappe ; (C) Cadence « Autre » : même comportement que Charge — aucun champ n'apparaît en dessous, le focus se place sur le champ « Autre », vide, fond rouge, en attente d'une valeur au clavier ; (D) à la sélection du Mode, le nombre de répétitions n'est pas « 1 rép. » par défaut mais « — » sur fond rouge ; AMRAP : l'Incrément par tour n'a pas de valeur par défaut (« — » sur fond rouge) ; (E) Phases : avec phases, la ligne « n phases » et son tableau figurent aussi dans les modales des formats [remplace, pour les phases, la liste des champs retirés du § 9.7]. Application et réserves : rapport `.github/orchestration/reports/2026-11-26_RECETTE-26-11-MODALE.md`.]

[Recette iPhone du 27/11/2026 (matin), décisions de Hermann (registre D-607 et D-608, compléments du même jour) : « Appliquer le même principe d'affichage des champs qui ont le focus, clavier ouvert pour : - Compte à rebours - Fin de séance - les champs des tableaux des formats (la hauteur des lignes du tableau ne doit pas varier). » — standard unique du champ en saisie, dans les modales des formats, la page « Exercice libre » (remplace « page « Exercice libre » inchangée » ci-dessus, pour le focus), les tableaux et lignes de paramètres des formats et la Composition : le champ grossit (× 1,15, sans déplacer la mise en page), porte un liseré bleu fin et le fond bleu pâle de saisie ; la ligne ne change pas de couleur ; la hauteur des lignes d'un tableau ne varie pas. Complète « sans liseré » du champ de valeur standard (07/11/2026) pour le seul état en saisie. Rapport `.github/orchestration/reports/2026-11-27_RECETTE-28-FOCUS.md`.]

[Recette iPhone du 26/11/2026 (soir), remarque a de Hermann (registre D-608, complément du même jour) : « composition de séance : colorer le cadre du circuit de la couleur du format » — dans la Composition, l'aplat d'un Circuit issu d'un format (ou porteur d'un format) prend la couleur de fond du format (celle de la zone de contexte et de l'en-tête des modales, point « Présentation des modales ») ; Circuit composé à la main : gris inchangé ; tonalités « à compléter » / « à vérifier » du Circuit replié prioritaires ; sans liseré. Rapport `.github/orchestration/reports/2026-11-27_RECETTE-27-11-FORMATS2soir), Hermann (registre D-607 et D-608, compléments du même jour) : « La barre d'options du clavier n'est pas synchronisée » ; « Exercice libre, cadence : le clavier n'est pas synchronisé » ; « exercice libre : le clavier doit présenter la barre d'option précédent - suivant - Fermer ». Dans les modales « Paramètres d'exécution » et sur la page « Exercice libre », tout champ saisi au clavier présente la barre « ← Précédent », « Suivant → », « Fermer » (« À l'échec » ou « ± » selon le champ), qui monte et descend avec le clavier. « Ralentir » le clavier : non réalisable (animation imposée par iOS), À CLARIFIER. Rapport `.github/orchestration/reports/2026-11-27_RECETTE-27-11-CLAVIER.md`.]

[Recette iPhone du 27/11/2026 (matin), Hermann (registre D-607, complément du même jour), ligne « Barre du clavier synchronisée » : « L'apparition du clavier n'est plus synchronisée avec le défilement de l'écran (c'est variable d'un format à l'autre) » ; « L'écran se déplace vers le haut en un mouvement saccadé » ; « composition de séance : l'écran saute vers le bas à la fermeture du clavier au lieu de glisser de manière synchronisée. » Dans toutes les modales « Paramètres d'exécution » (tous formats, Composition) et sur la page « Exercice libre », le contenu monte et descend d'un seul mouvement avec le clavier et sa barre, à l'apparition comme à la fermeture ; l'écran du format sous la modale ne bouge pas. Rapport `.github/orchestration/reports/2026-11-27_RECETTE-28-CLAVIER2.md`.]

**Fermeture de la modale « Paramètres d'exécution » (D-609, 26/11/2026).** Pas de poignée au-dessus du titre ; fermeture par la croix (sans valider) ou la coche (valide) ; glissé vers le bas désactivé.

**Pages des formats et modale du Renforcement (D-610, 26/11/2026).** Tabata, 30/30, HIIT : colonne « Intervalle », Durée totale en dernière ligne, charge sous la valeur de l'intervalle (petit, entre parenthèses). Renforcement : Durée totale après Exécution, charge sous l'objectif, première colonne « Séries » (propre à chaque mouvement « À la suite » ; commune et liée « En alternance »), pas de ligne globale « Nombre de séries » ; Death by : charge sous Départ ; dernière colonne des tableaux alignée à droite ; Progression : Durée totale après Exécution ; zone de contexte de la Composition : durée totale à droite, en noir, devant l'illustration ; modale : cadre [Mode], cadre [Nombre de répétitions, Nombre de séries, Pause, Charge], cadre [De chaque côté, Cadence].


## 10. Application de la règle à l'EMOM

Champ propre au format, porté par l'exercice (Type d'exercice = EMOM) : **Intervalle** (1 min par défaut), qui remplace la Pause. Chaque série démarre au début d'un intervalle ; le repos est le temps restant jusqu'à l'intervalle suivant. Les paramètres standards compatibles restent applicables ; **Répétitions par défaut et Durée possible**, par Exercice et dans toutes les organisations. Un EMOM peut associer 10 burpees et 20 s de gainage dans chaque minute, ou un seul gainage de 40 s par minute. Les objectifs en Durée sont soumis au contrôle strict de l’intervalle du §7.6.

Paramètres du questionnaire : Nombre de séries (6), Intervalle (1 min) ; avec plusieurs mouvements, choix de l'Exécution : **Dans chaque intervalle | À la suite | En alternance**.

Exemple chiffré ci-dessous : 2 mouvements, 6 séries, intervalle 1 min, 10 répétitions par mouvement. Le mode et la cible restent propres à chaque Exercice ; les tableaux actuels montrent aussi un mélange 10 répétitions / 30 s.

| Exécution | Ce qui se passe | Structure créée | Paramétrage de chaque exercice | Durée |
|---|---|---|---|---|
| Un seul mouvement | Une série par intervalle | 1 exercice EMOM | Mode Répétitions ; Condition d’arrêt À l’objectif ; Séries « 6 séries identiques » ; Nombre de répétitions 10 ; Intervalle 1 min ; Durée de l'exercice 6 min ; Récupération 0 s | 6 min |
| **À la suite** | EMOM de A, récupération, EMOM de B | Circuit standard groupé, 1 tour ; Formats locaux EMOM | Comme ci-dessus ; Récupération entre les mouvements (1 min) sur le premier | 13 min | [Remplacé le 02/12/2026 — D-624 : le Format est un conteneur unique pour les quatre formats, EMOM compris, sans exception ; « À la suite » est une option du Format (mouvements enchaînés, chacun sur son intervalle), et l’enchaînement de plusieurs Formats relève du circuit ou du cycle (D-620) ; plus de « circuit standard portant le format » ni de Formats locaux. Texte d’origine conservé ci-dessus ; réécriture complète de cette section à faire avec le lot du Format objet.]
| **En alternance** | Intervalle 1 : A, intervalle 2 : B… chacun fait ses 6 séries | Circuit standard : 6 tours, « alternées » | Comme pour un seul mouvement [Précisé le 07/11/2026, Hermann : « Le cas 3 suit la logique du cas 4 : une récupération décalerait le top de la minute suivante. » — Récupération absente ; Séries « N = tours du circuit, non modifiable dans la modale » ; Intervalle propre modifiable ; Durée de l’exercice en lecture seule ; voir ch07 « EMOM — champs de la modale … (Hermann, 07/11/2026) »] | 12 min |
| **Dans chaque intervalle** | A puis B dans le même intervalle, repos jusqu'à l'intervalle suivant | Circuit **porteur du format** (Format d'origine = EMOM) : 6 tours, nature fixée « groupées », **Durée de chaque tour** = intervalle (1 min), modifiable | Mode Répétitions ; Nombre de répétitions 10 ; ni Séries, ni Intervalle, ni Durée de l'exercice (portés par le circuit) ; Récupération 0 s [Remplacé en partie le 26/11/2026 par D-607 point 6 et D-608 point 1 : l'intervalle du tour, porté par le circuit, est affiché dans la modale et modifiable ; le modifier pour un mouvement le modifie pour les autres ; il peut différer d'un tour à l'autre] | 6 min |

[Précisé le 30/11/2026 (D-621) : EMOM admis dans un circuit groupé, avec récupération du circuit entre les passages ; un circuit alterné contient soit uniquement des exercices EMOM, soit aucun — référence Formats §0.]

[07/11/2026, Hermann : « Condition d'arrêt : « À l'objectif » seul. « À l'échec » est affiché mais désactivé (grisé, non sélectionnable) dans tous les cas EMOM. » ; « Jamais de ligne Pause » ; Durée de l’exercice en lecture seule (N × intervalle) placée sous l’Intervalle (cas 1 à 3), absente dans chaque intervalle ; Récupération retirée en alternance et dans chaque intervalle — ch07 du même jour.] [07/11/2026, Hermann, réponses aux points ouverts : en alternance, « la confirmation ne s'affiche que s'il y a plus de séries que de tours. S'il y en a moins, les séries ajoutées sont à renseigner, sans confirmation » ; « Quand un exercice entre dans un circuit alterné ou « dans chaque intervalle », sa Récupération passe à 0 s dans les données » (données existantes normalisées, migration 023) ; dans la Composition, un dépassement d’intervalle teinte le Circuit replié comme ses cartes, et la durée de tour d’un Circuit « dans chaque intervalle » est marquée en rouge. Texte complet : ch07, section EMOM du 07/11/2026.]

[Précisé le 25/11/2026 (D-604, § 9.7) : modale EMOM — Mode, Condition d'arrêt, Nombre de répétitions, Intervalle (absent dans chaque intervalle), Charge, De chaque côté ; Durée de l'exercice en lecture seule et Récupération n'y figurent plus (valeurs inchangées).] [Remplacé en partie le 26/11/2026 par D-607 point 6 et D-608 point 1 : intervalle propre à chaque série ; dès qu'il y a plus d'un tour, tableau par série (objectif, intervalle, charge) ; « Dans chaque intervalle », l'intervalle du tour est affiché et partagé.]

« Dans chaque intervalle » est le seul cas EMOM où le circuit porte le format : l'intervalle englobe plusieurs exercices. Il réutilise le champ « Durée de chaque tour » du circuit, introduit pour l'AMRAP.

Écrans Figma : modales « EMOM — Modale exercice, standard » (valable pour un seul mouvement, à la suite et en alternance) et « EMOM — Modale exercice, dans chaque intervalle » ; séance « EMOM — Séance, circuit dans chaque intervalle ».

Le Nombre de séries garde le même sens qu’au Tabata (séries de chaque mouvement).

**EMOM — tableau et validation du 5 novembre.** Tableau Unité | S1…Sn, quatre colonnes visibles au plus, nom et unité fixes ; chaque série porte sa cible et sa charge. Pas de champ d’incrément d’objectif ni de charge. Création : valeurs de S1 reprises initialement ; [Recette du 06/11/2026 (n-emom), Hermann : « Il ne faut pas recopier la saisie d'une colonne vers une autre. Je ne sais pas d'où vient ce besoin. » ; réponse A : « Oui retirée partout (c'est une erreur d'interprétation) » — aucune recopie de S1 (ni du premier tour du Superset) : chaque colonne se saisit à la main ; « valeurs de S1 reprises initialement » remplacé.] nouvelles séries ajoutées après coup à compléter selon les règles existantes ; réouverture sans réinitialisation. Pour chaque rang/fenêtre, travail connu en Durée incluant deux côtés et pause entre côtés applicable ; somme des membres dans un intervalle commun, intervalle local sinon. Atteinte ou dépassement de l’intervalle bloque la validation (message et cadres rouges), y compris après modification en Composition ; aucune durée inventée pour les membres en Répétitions. [Précisé le 18/11/2026 — D-532 (registre ch07) : EMOM à plusieurs mouvements en « Dans chaque intervalle » ou « En alternance », colonnes T1 … TN, ligne « Nombre de tours » et modale « X tours identiques / variables » ; « À la suite » et un seul mouvement : S1 … Sn inchangé.]

[04/11/2026 (recette iPhone), Hermann : « EMOM : Aucun mode d'exécution par défaut, le champ de valeur a un fond rouge » — à la création, une ligne EMOM n'a pas d'unité : objectif « à renseigner » (fond rouge), l'unité se choisit au clavier (Répétitions | Durée [remplacé le 11/12/2026, D-684 : bouton d’unité, liste m / km (yd / mi), Répétitions, Durée]). Remplace « EMOM en mode Répétitions » / « Répétitions par défaut » ; registre ch07, « Recette iPhone du 04/11/2026 ».]

**Validation du récapitulatif :** « Enregistrer dans la séance » n’est actif que si tous les paramètres requis sont renseignés et la configuration cohérente. Une cible à renseigner est signalée dans son cadre et bloque l’ajout ; un récapitulatif incomplet ne crée pas un Exercice « Paramètres à compléter » dans la Composition. Cet état reste possible après une modification ultérieure de Composition, notamment une entrée/sortie de Circuit ou de Format. Chaque case de tableau et la modale correspondante lisent et écrivent les mêmes champs standards de l’Exercice ; aucun second stockage. [06/11/2026 : action portée par la coche de l’en-tête de la modale, sans bouton en bas — D-499.]

**Contrôle EMOM des durées — seuil inclusif :** le travail prévu d’un Exercice en Durée est sa cible, multipliée par deux s’il est fait de chaque côté, plus la pause entre les côtés applicable. En simple, alternance et À la suite, travail prévu ≥ intervalle propre bloque la validation ; Dans chaque intervalle, somme du travail prévu des membres ≥ intervalle commun bloque la validation. Les membres en Répétitions contribuent pour 0 à ce contrôle de durée connue, sans garantie que le travail total tiendra dans la fenêtre. Message sous le tableau, cadres des valeurs concernées et de l’intervalle rouges ; validation bloquée dans le récapitulatif, la modale et lors de l’édition de l’intervalle du Circuit. À 60 s : 40 s d’un seul côté admis, 40 s de chaque côté refusés ; 30 s + 30 s refusés ; 10 répétitions + 30 s ne déclenche pas ce seul contrôle.

**Règle.** Le récapitulatif EMOM reprend le tableau de la Progression (§9 du complément du 5 novembre, §12 du complément du 5 novembre) : colonne **Unité** (« rép. » ou « durée », choisie au clavier), puis une colonne par série (**S1, S2, S3** ; 4 colonnes visibles au plus, défilement horizontal au-delà, nom et unité fixes). Le tableau est isolé dans son propre cadre. [Colonne Unité remplacée le 08/11/2026 (spécification de Hermann, A, §9.5) : « rép. » ou « durée » dans l'étiquette sous le nom ; colonnes S1…Sn de 44, écart de 12, calées à droite.]
- **Progression de l'EMOM** : chaque série est préremplie avec la valeur de S1 (objectif fixe par défaut) [Remplacé le 07/11/2026, Hermann : « Aucune recopie d'une colonne vers une autre (décision de Hermann du 06/11/2026, « retirée partout ») : la valeur saisie en S1 n'est pas reportée dans S2…Sn. Les séries non saisies restent à renseigner selon les règles existantes. Le §10 de la référence Formats (« valeurs de S1 reprises initialement », « chaque série est préremplie avec la valeur de S1 ») est remplacé. »] ; l'utilisateur modifie les séries qui évoluent (« 3, 4, 5… soulevés de terre », « planche 20 s, 25 s, 30 s… »). Il n'y a pas de champ d'incrément.
- **Charge** : l'interrupteur « Avec charge » du questionnaire EMOM est conservé (il signale consciemment qu'une charge est à renseigner) ; activé, il fait apparaître le bouton « (+ kg) » / « (− kg) » sur chaque ligne ; la charge s'affiche en ligne sous l'objectif, une valeur par série (« (12 kg) »), comme en Progression.
- **Contrôle d’intervalle — bloquant.** Vérifier chaque série/fenêtre : travail prévu en Durée, deux côtés et pause entre côtés applicable compris, comparé à son intervalle. Dans chaque intervalle commun, sommer les travaux connus de tous les membres pour le rang concerné. Si le total atteint ou dépasse l’intervalle, afficher le message, les cadres rouges et bloquer la validation. Les membres en Répétitions ne reçoivent aucune estimation inventée. Ce contrôle s’applique aussi après modification depuis la Composition.

**Données.** Les objectifs et charges de chaque série sont les valeurs effectives de l’Exercice ; aucune formule d’incrément de charge EMOM n’est persistée ni réappliquée. Les diminutions de charge se saisissent directement dans les séries. Aucune mention de charge calculée nulle/négative ne s’applique.

**EMOM et Death by.** Les deux Formats partagent le principe de fenêtres temporelles, mais conservent leurs contrats distincts : compte fini et objectifs prescrits par série pour l’EMOM ; progression par rang, compte ouvert et fin au premier échec pour le Death by. Leur proximité ne justifie pas leur fusion.

**Écrans Figma :** « EMOM — Récapitulatif, dans chaque intervalle » (charge activée : Squats sautés 10 / 10 / 10 rép. « (+ kg) » ; Fentes avant 30 s × 3 à « (12 kg) » « (− kg) ») ; « … en alternance » et « … à la suite » (sans charge). L'écran « EMOM — Récapitulatif, saisie d'un incrément de charge négatif au clavier » est supprimé.

### 10.1 Exécution de l'EMOM (18/11/2026)

Décision de Hermann du 18/11/2026 (« Prends en considération ce qui a été fait pour For Time ») et arbitrages du même jour : registre ch07, « EMOM — exécution (18/11/2026) ». En résumé : une fenêtre par Série (au tour k pour le Circuit « dans chaque intervalle ») ; deux côtés dans la même fenêtre ; « Suivant » termine le travail en Répétitions et révèle le repos ; une Série en Durée démarre à l'ouverture de la fenêtre et finit à son terme ; la fenêtre suivante commence à l'heure ; fenêtre non terminée déclarée dans un bandeau non bloquant pendant la fenêtre suivante, ou à la fin de l'EMOM [bandeau supprimé le 18/11/2026, recette : saisie à la fin de l'EMOM seulement — registre ch07 « EMOM — recette iPhone (18/11/2026) »] ; barre du For time (Arrêt, Pause désactivée) ; [Remplacé le 02/12/2026 (D-635, réponse de Hermann « Réactiver la Pause ») : « le bouton Pause des formats (Death by, AMRAP, For time, EMOM) redevient actif ; il ouvre l'état En pause (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise ».] bip long au début de chaque fenêtre, 3 bips avant son échéance.

## 11. Application de la règle au For time

[04/11/2026 (recette iPhone), Hermann : « For time — Questionnaire : il manque les interrupteurs Buy-in et Buy-out ». Le questionnaire For time porte deux interrupteurs, **Buy-in** et **Buy-out**, désactivés par défaut. Activé, chacun ouvre sa section (« Buy-in · une fois, au départ », « Buy-out · une fois, à la fin ») avec « + Ajouter » / « Changer » [remplacé le 08/11/2026 : « + Ajouter » seul, plusieurs buy-in et plusieurs buy-out — registre ch07, « Recette du 08/11/2026 au soir — buy-in / buy-out multiples »], comme le Buy-in de l'AMRAP (§7.1, §7.3) ; la boucle devient « En boucle · à chaque tour ». Interrupteur activé : son mouvement est requis pour valider ; il faut toujours au moins un mouvement en Tour (§3). Le mouvement choisi prend le Rôle correspondant (§3) ; désactiver l'interrupteur retire la section et son mouvement. Registre ch07, « Recette iPhone du 04/11/2026 ».] [Interrupteurs remplacés le 14/11/2026 (corrections 1 et 2 de Hermann du 14/11/2026, `_bmad-output/pre11/for-time-corrections-1-2-2026-11-14.md`, correction 2) : une ligne Buy-in et une ligne Buy-out, « Sans » ou un nombre de séries (commun au bloc), saisi comme le Temps limite ; un nombre active le bloc ; revenir à « Sans » retire ses exercices après confirmation.]

Principe : un volume fixé, le plus vite possible. Résultat : le temps réalisé ; en cas d'arrêt avant la fin (temps limite atteint ou arrêt par l'athlète), les tours (séries) et répétitions faits.

**Temps limite optionnel**, sans champ supplémentaire : un champ de durée existant devient soit une **borne** (temps limite saisi), soit une durée **mesurée** à l'exécution (pas de temps limite). La durée mesurée appartient au résultat de l'exécution (historique), pas à la composition de la séance.
- **Circuit** : sans temps limite, l'en-tête n'affiche aucune durée, seulement le libellé discret « Sans limite » (gris, tactile, ouvre la roulette de durée [décision de Hermann du 06/11/2026, constat c : « Idem pour la durée d'un circuit formaté dans la composition de séances » — saisie au clavier, roulette remplacée]) ; avec un temps limite, il affiche « ≤ X min », modifiable. [Contre-recette n° 3 ter du 03/11/2026 (f3-duree), Hermann : « sans limite est dans une modale en dehors de la modale de la roulette. Elle doit être dans la modale de la roulette et au dessus de la roulette » ; « la fenêtre de la roulette s'ouvre dans une modale blanche en fond » — option « Sans limite » au-dessus de la roue, roulette sans feuille blanche ; registre ch07, « Contre-recette n° 3 ter — 03/11/2026 ».] Tout exercice du circuit hérite de cette borne : sa Durée de l'exercice est affichée grisée (« Sans limite » ou « ≤ X min »).
- **Exercice seul** : le champ Durée de l'exercice est renommé **« Durée maximum du For time »**, modifiable, « Aucune » par défaut.

**Un seul exercice** — l'exercice porte le format (Type d'exercice = For time), champs standards :

| Champ | Valeur |
|---|---|
| Mode | Répétitions (Durée grisé) |
| Condition d'arrêt | À l’objectif (À l’échec grisé) |
| Séries | Nombre de tours : « 3 séries identiques », ou « Variables » pour le 21-15-9 (tableau standard des séries variables) |
| Nombre de répétitions | Volume de chaque série (21) |
| Pause | Repos entre les tours, 0 s [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] |
| Durée maximum du For time | Champ Durée de l'exercice renommé : temps limite optionnel, « Aucune » par défaut ; s'il est saisi (ex. 15 min), il est lu comme un maximum |
| Cadence | Sans par défaut ; guidage facultatif, sans incidence sur les durées ni sur l’exécution du Format (§3) |
| Charge, De chaque côté | Inchangés |
| Récupération | 0 s [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] |

**Plusieurs exercices, ou buy-in / buy-out** — le circuit porte le format (Format d'origine = For time) :

| Paramètre | Porté par | Champ / valeur |
|---|---|---|
| Nombre de tours | Circuit | Nombre de tours (3) |
| Temps limite | Circuit | Optionnel, porté par la durée du circuit : rien n'est affiché sans temps limite (libellé « Sans limite ») ; avec un temps limite, « ≤ X min », modifiable |
| Organisation | Circuit | Nature fixée à « alternées » : une série de chaque exercice à chaque tour, dans l'ordre ; le nombre de séries de chaque exercice est égal au nombre de tours [« fixée » remplacé le 14/11/2026, Décision de Hermann du 14/11/2026 (« C'est exactement ça, Buy In, tous les tours de A, tous les tours de B..., Buy out » ; « Correction — For time : ajouter le mode d’exécution « En alternance » / « À la suite » » ; règle levée) : Exécution « En alternance » (alternées, défaut) ou « À la suite » (groupées : toutes les séries de A, puis de B) ; nombre de séries = nombre de tours dans les deux modes] |
| 21-15-9 | Exercice | Séries « Variables » : tableau standard des séries variables (21, 15, 9 ; pause 0 s) |
| Repos entre les tours | Circuit | Repos entre les tours, 0 s [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] |
| Buy-in / buy-out | Exercice | Rôle explicite ; plusieurs membres par zone, exécutés une seule fois (§3) |
| Volume | Exercice | Séries identiques ou variables, cible de répétitions ou durée selon le Mode ; buy-in/out une seule exécution [buy-in/out : leurs propres séries — FT-4, 14/11/2026] ; en tour, autant de séries que de tours (FT-5) |
| Buy-in / buy-out : Séries | Exercice | Absentes : une seule exécution [Remplacé le 14/11/2026 (FT-3, FT-4) : ligne Séries présente, nombre libre ≥ 1, identiques ou variables ; ligne Pause toujours absente] [Remplacé le 14/11/2026 (correction 2) : nombre de séries propre au bloc, commun à ses exercices, choisi au questionnaire ; ligne Séries grisée dans la modale de l'exercice] [Remplacé le 14/11/2026 au soir, Hermann : « Pour les exercices en buy in et en buy out, je dois pouvoir ajouter ou supprimer des séries dans la composition de séance » — nombre réglable dans la modale de chaque exercice du bloc, appliqué à tout le bloc ; retrait de valeurs annoncé avant validation] [Remplacé le 14/11/2026 (recette iPhone, m2 et m3), Hermann : « Les exercices de buy in (et de buy out) sont indépendants, changer le nombre de séries de l’un ne doit avoir aucun impact sur l’autre. » — nombre propre à chaque exercice, réglable dans sa modale, sans effet sur les autres] |
| Durée de l'exercice | Exercice | Héritée du circuit, grisée : « Sans limite » ou « ≤ X min » |
| Mode, Condition d’arrêt, Cadence | Exercice | Répétitions ou Durée, sous la garde du §3 ; À l’objectif ; Cadence Sans par défaut, guidage facultatif sans incidence sur les durées |
| Récupération | Exercice | 0 s [Remplacé le 17/11/2026 pour le For time : aucun temps de repos imposé — voir le chapitre 07, « Aucun temps de repos imposé en For time ».] |

**Adaptation à N — A6.** Dans le Circuit For time, les séries variables suivent le nombre de tours : à l’augmentation, conserver les séries existantes et ajouter les lignes manquantes à compléter ; à la diminution, retirer les lignes au-delà du nouveau N. [Contre-recette n° 3 ter du 03/11/2026 (f3-fortime), Hermann : « passage de 3 à 4 séries, entrer les données, puis retour à 3 : les valeurs ont disparues, elles devraient être retrouvées, idem si je repasse à 4 » — au récapitulatif (For time et Progression), les valeurs au-delà de N restent en réserve et réapparaissent ; la structure enregistrée ne contient que N lignes ; registre ch07, « Contre-recette n° 3 ter — 03/11/2026 ».] Aucun volume n’est copié, extrapolé ou converti, et aucune confirmation de perte n’est demandée. Exemple : 21-15-9 passé à 4 tours donne 21-15-9-« à compléter » ; passé à 2 tours, 21-15. [Remplacé le 14/11/2026 — règles de Hermann « For time — Règles de gestion des séries et des tours » (FT-1 à FT-13, `_bmad-output/pre11/for-time-regles-series-tours-2026-11-14.md`), FT-7 : séries identiques répétées ; variables complétées avec la dernière valeur (21-15-9 à 4 tours : 21-15-9-9) ; à la diminution, dernières séries supprimées, sans réserve ; buy-in et buy-out inchangés. S'applique à la Composition et au récapitulatif.] [Remplacé le 15/11/2026 — recette ft-i6, ft-m5 et h1 (Hermann : « La dernière valeur ne doit pas être reprise » ; « Buy In (1 serie) passé en mode Tour (3 tours de circuit) : les valeurs des Nouvelles séries doivent être entrée manuellement, pas de reprise automatique de valeur. ») : toute série ajoutée (nombre de tours augmenté, buy-in ou buy-out passé en Tour, séries identiques comprises) est à renseigner ; aucune valeur reprise.] Les champs manquants sont contrôlés par la validation standard. Cette règle ne change pas l’échelle d’un For time autonome rejoué intégralement dans un Circuit standard groupé (§6.1).

**Pas de choix d'exécution** [remplacé le 14/11/2026, Décision de Hermann du 14/11/2026 (« C'est exactement ça, Buy In, tous les tours de A, tous les tours de B..., Buy out » ; « Correction — For time : ajouter le mode d’exécution « En alternance » / « À la suite » » ; règle levée) : Exécution « En alternance » (défaut) ou « À la suite », dès deux exercices en tour : en alternance A, B, A, B… par tour ; à la suite toutes les séries de A, puis toutes celles de B ; buy-in et buy-out une seule fois, au début et à la fin ; séries de chaque exercice en tour = nombre de tours (de séries) dans les deux modes ; chrono, pauses exclues, résultat inchangés. Figma « For time — Récapitulatif » `8624:30672`, FT-20 à FT-23.] : l'alternance (A, B, puis A, B au tour suivant) est le fonctionnement même du For time à plusieurs tours ; « Dans chaque intervalle » n'a pas de sens (pas d'intervalle) ; « À la suite » revient à un For time d'un seul tour où chaque mouvement porte la somme de ses volumes (« chipper ») et se règle avec Nombre de tours = 1.

Écrans Figma : « For time — Modale exercice, standard », « For time — Séance, circuit avec buy-in et buy-out », « For time — Modale exercice, dans un circuit », « For time — Modale exercice, buy-in ou buy-out ».


### 11.1 Exécution du For time — exercices en durée et « + Tour » (16/11/2026)

[Ajouté le 16/11/2026 — classe B, décisions de Hermann recopiées au registre ch07, « For time — exécution : exercices en durée, « + Tour », sans Pause ».]

**Commandes.** Un For time interrompu est abandonné : à gauche, « Arrêt » (rouge) remplace Réinitialiser ; au centre, Pause reste affiché mais désactivé ; [Remplacé le 02/12/2026 (D-635, réponse de Hermann « Réactiver la Pause ») : « le bouton Pause des formats (Death by, AMRAP, For time, EMOM) redevient actif ; il ouvre l'état En pause (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise ».] à droite, « + Tour » (« + » puis « Tour » sur deux lignes) remplace la coche et compte un tour. « + Tour » est désactivé tant qu’un exercice en durée du tour reste à lancer ou est en cours.

**Exercice en durée.** Dans un For time, un exercice en durée est en temps cumulé : son temps s’ajoute au chrono principal, qui ne s’arrête jamais. Pendant l’exercice, l’objectif en haut à gauche devient le compte à rebours de l’exercice (une seule forme d’angle) ; un anneau fin vert, à l’intérieur de l’anneau gris du chrono global et sans le recouvrir, se vide avec le décompte.

| État | Haut gauche | Fond du cercle | Chrono principal | Mention (cercle) | « + Tour » |
|---|---|---|---|---|---|
| Exercice en répétitions avant une durée | Objectif en rép. | Gris | Noir | « Appuyez pour lancer <exercice> » | Désactivé |
| Durée en cours | Compte à rebours, vert | Vert | Estompé | « Appuyer pour » / « faire une pause » (vert foncé) [« Appuyez pour faire pause » — remplacé le 18/11/2026, décision de Hermann, ch07 « EMOM en durée — précision du 18/11/2026 »] | Désactivé |
| Durée en pause | Compte à rebours figé, orange | Orange | Estompé, continue | « Appuyez pour repartir » (orange foncé) | Désactivé |
| Exercice suivant en répétitions | Objectif en rép. | Blanc | Noir | « Appuyez à chaque tour terminé » | Actif |

Appuyer dans la zone du haut lance l’exercice en durée (après un exercice en répétitions), le met en pause, puis le reprend. À 00:00 l’exercice suivant démarre automatiquement (signal sonore). Un exercice en durée ne se valide pas avant son terme. Sans exercice en durée, l’écran standard du For time reste inchangé.

**Départ et fin (Hermann, 16/11/2026, registre ch07).** Un exercice en durée démarre seul quand le moment est connu (départ du For time, appui sur « + Tour », fin d’un autre exercice en durée) ; après un exercice en répétitions, il se lance par un appui dans la zone du haut. Un exercice en durée en dernier de la boucle compte le tour à 00:00, sans appui sur « + Tour » ; au dernier tour de la dernière série, le For time se termine à 00:00 et affiche le temps final.

**Arrière-plan (Hermann, 16/11/2026, classe A).** Quitter l’écran ou passer l’application en arrière-plan ne met pas le For time en pause et ne l’arrête pas : le chrono continue et le temps est recalculé au retour depuis les horodatages (chapitre 10, « L’Exécution continue à progresser… »). Abandonner reste le rôle du bouton « Arrêt ».

Écrans Figma : « Exécution d’une séance — For time » (`8982:15849`), « … — Exercice en durée — Planche — En cours » (`12514:27223`), « … — En pause » (`12514:27329`), « … — Terminé (exercice suivant) » (`12503:27060`), « … — Sans exercice en durée » (`12519:27177`), « … — Buy-in et buy-out » (`11990:24925`).

**Recettes iPhone des 17 et 18/11/2026 (classe B, registre ch07, « For time — exécution : recettes iPhone des 17 et 18/11/2026 »).** [Remplacé le 17/11/2026 dans le tableau ci-dessus : la mention « Appuyez pour lancer <exercice> » et « Appuyez à chaque tour terminé » ne s'affichent plus (seules « Appuyez pour faire pause » et « Appuyez pour repartir » restent) ; le chrono principal n'est plus estompé et l'anneau ne change pas de couleur pendant une durée.] Arrêt : une seule feuille « Arrêt du For Time » (croix et coche ; coche seule à la Durée maximum), nom de l'exercice, « Objectif », « Résultat » (demi-roulette des répétitions faites, ou durée tenue). Modale laissée ouverte ou Durée maximum atteinte : écran figé sur le dernier exercice à l'instant de sa fin, sans écran « Résultat » ni Fin de séance ; synthèse directe. Les 3 dernières secondes d'une durée font clignoter le coin du compte à rebours. Retenue : double bip de la Pause ; reprise : bip long, réglage « Démarrage d'un exercice ».

## 12. Application de la règle au Death by

Principe : à chaque intervalle (1 min), le nombre de répétitions augmente (1, 2, 3…) ; on continue tant que l'athlète termine dans l'intervalle. Résultat : la dernière minute réussie (et les répétitions faites dans la minute manquée).

Paramètres du questionnaire : Intervalle (1 min), Objectif de départ (1), Incrément par intervalle (+ 1) ; Condition d'arrêt : à l'échec (fixe), avec arrêt avant un rang temporel incompatible. Avec plusieurs mouvements, Exécution : **À la suite | En alternance | Dans chaque intervalle**. À la suite correspond à des tests indépendants successifs ; les deux autres organisations coordonnent plusieurs mouvements dans un Circuit.

**Un seul mouvement** — l'exercice porte le format (Type d'exercice = Death by) :

| Champ | Valeur |
|---|---|
| Mode | Répétitions (Durée grisé) |
| Condition d'arrêt | À l’échec, imposée (À l’objectif grisé) |
| Séries | **« Jusqu'à l'échec »** (Variables grisé) : seule nouveauté, une valeur du champ Séries à la place d'un nombre |
| Nombre de répétitions | 1 (départ) |
| Incrément par intervalle | + 1 rép. par défaut, **au minimum + 1** (0 n'est pas proposé : ce serait un EMOM jusqu'à l'échec) — champ Incrément par tour de l'AMRAP |
| Intervalle | 1 min (champ de l'EMOM) |
| Cadence | « Sans » (autres valeurs grisées) |
| Durée de l'exercice | Absente : mesurée à l'exécution |
| Récupération | 0 s |

**Récapitulatifs Death by à plusieurs mouvements :** tableau « Mouvement | Départ | Incrément » juste sous Intervalle dans les trois organisations. Il remplace les lignes communes Nombre de répétitions et Incrément par intervalle ; chaque Exercice conserve son départ et son incrément ≥ +1 (exemples 1/+1 et 2/+2). Le cas à un mouvement conserve ses lignes. Présentation et alignement identiques au tableau EMOM ; pas de nouveau champ ni de stockage commun concurrent.

[04/11/2026 (recette iPhone), Hermann : « Ajouter un deuxième mouvement ou le supprimer fait directement basculer vers l'affichage ou la disparition du tableau d'objectifs. C'est ok. Il faut que ce soit le cas dès la saisie du deuxième mouvement pour la première fois, pas seulement après la validation des paramètres. » — le tableau « Mouvement | Départ | Incrément » s'affiche aussi au questionnaire dès deux mouvements.]

**Plusieurs mouvements :**
- **À la suite** : Circuit standard groupé à un tour dès deux Exercices Death by indépendants. Chacun porte son propre Format, son intervalle, son objectif initial et son incrément. L’échec termine cet Exercice ; sa récupération configurée s’exécute, puis le suivant démarre depuis ses propres valeurs initiales. Les résultats de ces tests sont distincts.
- **En alternance** : Circuit porteur du Format d’origine Death by, nature fixée « alternées », tours « jusqu’à l’échec ». A occupe un intervalle, puis B le suivant, puis A, B… ; chacun conserve sa progression par passage sur son mouvement, son objectif de départ, son incrément et son **Intervalle propre**, 1 min par défaut, modifiable dans sa modale. Le premier échec arrête le Circuit entier, puis la Séance poursuit les éléments suivants ; il ne met pas fin à toute la Séance ni au Cycle englobant. L’en-tête affiche exactement « Death by · jusqu’à l’échec · alternées », **sans durée** : un tour complet dure la somme des intervalles des membres, pas un intervalle commun. Les cartes montrent « 1 → n rép. » dans l’exemple (`11411:20181`). Les intervalles locaux se succèdent ; ils ne sont pas fusionnés en horloge commune de tour.
- **Dans chaque intervalle** : circuit porteur du format (Format d'origine = Death by), nature fixée « groupées », Durée de chaque tour = intervalle (1 min), tours « jusqu'à l'échec » ; chaque exercice : Mode Répétitions ou Durée, Condition d'arrêt À l'échec, Objectif de départ 1 rép. ou valeur en Durée renseignée, Incrément par intervalle + 1, ni Séries, ni Intervalle, ni Durée de l'exercice ; Récupération 0 s. En-tête du circuit : « Death by · jusqu'à l'échec · groupées », intervalle en bleu, modifiable.

*(Annotations de recette PRE-9 conservées à la fusion de `main` aab49948 le 05/11/2026 : elles restent applicables tant que le complément du 5 novembre ne les remplace pas.)*

[Contre-recette n° 3 ter du 03/11/2026, Hermann, toujours applicable (non repris dans le texte de `main` du 04/11, qui ne le remplace pas explicitement) : « Changer "jusqu'à l'échec" par "à l'échec" » — en-tête « Death by · à l’échec · alternées » (idem « groupées ») ; « l'information du chrono devrait être 1 / +1 rép. » — carte « 1 / +1 rép. » (départ / incrément) au lieu de « 1 → n rép. » ; registre ch07, « Contre-recette n° 3 ter — 03/11/2026 ».]


Écrans Figma : « Death by — Questionnaire », « Death by — Récapitulatif » (un mouvement), « Death by — Récapitulatif, dans chaque intervalle » et « Death by — Récapitulatif, en alternance » (deux mouvements, choix de l'Exécution ; le déroulé montre A et B dans la même minute, ou une minute sur deux), « Death by — Modale exercice, standard », « Death by — Séance, circuit dans chaque intervalle », « Death by — Modale exercice, dans chaque intervalle ». [06/11/2026 : l’écran « Death by — Récapitulatif » à un mouvement est renommé « Death by — Questionnaire, un mouvement » (`8624:30602`), conformément à la précision D-499.]

**Condition d’arrêt Death by.** À l’échec désigne la condition de fin du défi : ne pas accomplir l’objectif croissant dans l’intervalle. Le Objectif de départ et l’Incrément restent visibles et actifs. Ne pas appliquer le masquage de cible de l’Exercice standard à l’échec. Cette combinaison était déjà définie dans la base ; elle n’ajoute pas de nouveau contrôle. La Cadence Death by reste Sans : l’assouplissement du §3 concerne AMRAP et For time seulement.

Le récapitulatif « Death by — Récapitulatif, à la suite » (`11411:20474`) représente désormais les tests indépendants : Exécution À la suite, récupération entre mouvements réglable (1 min dans l’exemple), progression de A jusqu’à l’échec, bloc gris de récupération, puis progression de B depuis son départ initial. Le déroulé montre 1, 2, 3, 4, …, n pour chaque mouvement, avec hauteur croissante et légende Récupération. « Jusqu’à l’échec » est le repère de fin ; ce n’est pas une durée fixe calculée.

**Règle.** Chaque Exercice Death by peut être en Répétitions ou en Durée, sans restriction des mouvements sélectionnables : le Mode appartient à l’Exercice. Départ et Incrément portent cette unité (« 10 s », « + 10 s ») ; l’incrément vaut au minimum +1 répétition ou +1 s. Le changement d’unité ne convertit pas les valeurs et laisse les champs incompatibles à renseigner.

**Travail prévu d’un rang.** Pour un Exercice en Durée, il inclut les deux côtés et la pause entre côtés applicable. Dans un intervalle commun, c’est la somme des travaux connus des membres de la fenêtre ; à intervalles locaux, celui du membre. Les membres en Répétitions n’ont pas de durée déduite.

**À l’enregistrement.** Une progression en Durée finit toujours par atteindre l’intervalle : c’est la fin normale du défi, sans avertissement. Seul le cas où le **premier rang** atteint ou dépasse déjà l’intervalle déclenche un **avertissement non bloquant** : « Le premier intervalle ne peut pas être tenu : le défi s’arrêtera avant de commencer. » L’enregistrement reste possible. Le contrôle EMOM du §14 du complément du 5 novembre reste bloquant.

**À l’exécution.** Un rang dont le travail prévu connu atteint ou dépasse l’intervalle n’est pas lancé : le défi s’arrête à la fin du rang précédent. Même seuil que l’EMOM (atteint ou dépasse), appliqué à l’exécution plutôt qu’à la saisie. Sinon, la fin reste celle du Death by : la première fenêtre non tenue. Aucune fenêtre n’est prolongée.

**Résultat.** Rangs acquis = derniers rangs entièrement tenus. Fin par limite : mention « limite de l’intervalle atteinte », aucun échec ni tentative fictifs. Fin par fenêtre non tenue : pour un membre en Durée, la durée tenue est renseignée à la clôture, jamais déduite de l’objectif prescrit. Unités et côtés du résultat suivent la prescription.

**Documentation :** référence Formats §12 du complément du 5 novembre, règles métier, données/résultats, capacités et conception du moteur. Le libellé « Nombre de répétitions de départ » devient « Objectif de départ » ; la tagline et les textes doivent couvrir les deux modes et les intervalles configurables, sans imposer ici une nouvelle formulation graphique.

**Écrans Figma :** récapitulatifs Death by avec un exemple mixte Répétitions/Durée. L’avertissement du premier rang n’a pas d’écran dédié : il suit la présentation des messages du formulaire.

### 12.1 Exécution du Death by (18/11/2026)

Décision de Hermann du 18/11/2026 (« Prends en considération ce qui a été fait pour For Time ») et arbitrages du même jour : registre ch07, « Death by — exécution (18/11/2026) ». En résumé : rang après rang, objectif départ + incrément × (rang − 1) ; une fenêtre par rang (commune aux membres « dans chaque intervalle », une par membre en alternance) ; écran et barre de l'EMOM (Arrêt, Pause désactivée, « Suivant » qui acquiert le rang et révèle le repos) [Remplacé le 02/12/2026 (D-635, réponse de Hermann « Réactiver la Pause ») : « le bouton Pause des formats (Death by, AMRAP, For time, EMOM) redevient actif ; il ouvre l'état En pause (Arrêt à gauche, Pause grisée, « Abandon format » à droite ou emplacement vide si dernier élément), sans reprise ».] ; Série en Durée lancée à l'ouverture de la fenêtre ; fenêtre manquée : écran figé, feuille « Fin du Death by », puis élément suivant ; limite de l'intervalle : arrêt avant le rang incompatible, sans saisie ; Arrêt : feuille « Arrêt du Death by », puis synthèse ; bip long au début de chaque fenêtre, 3 bips avant l'échéance.

## 13. Sortie d'un format

[Remplacé le 01/12/2026 (Hermann, D-622) : plus de choix de sortie ni de confirmation. Un exercice sorti d'un format devient un exercice libre, avec tous ses paramètres : paramètres compatibles repris, autres à compléter (« Paramètres à compléter », rouge, si une valeur manque). Il n'existe plus d'exercice autonome portant un format (D-618). Le dernier exercice sorti supprime le format vide, comme pour un circuit (§6.7). Un buy-in ou buy-out sorti devient libre, inchangé. Les circuits d'exercices EMOM « À la suite » / « En alternance » restent régis par §0.4 (validation en attente).]

[Complété le 08/12/2026, recette iPhone, Hermann (autres remarques, f) : « Format "Paramètres à compléter" : un liseré rouge doit faire le tour du cadre du format, replié ou déployé. » — la carte d'un format dont un mouvement a des paramètres à compléter (ou dépasse l'intervalle d'un EMOM) porte le liseré rouge de la carte d'exercice à compléter, autour de toute la carte, zone dépliée comprise ; la teinte du format est gardée.]

Lorsqu'un exercice sort d'un circuit qui porte un format (AMRAP, For time, EMOM ou Death by en alternance ou dans chaque intervalle), ou lorsque l'utilisateur veut faire sortir de son format un exercice qui le porte lui-même, une confirmation propose deux options :

1. **« Conserver le format [nom du format] »** (option par défaut) : l’Exercice devient un Exercice formaté simple. Il reprend les paramètres compatibles de l’Exercice et ceux jusque-là portés par le Circuit ; les autres restent à renseigner dans la modale. Aucune conversion de valeur ni confirmation de perte supplémentaire.
   - Sortie d’un Circuit AMRAP → AMRAP simple en Répétitions ; durée d’un bloc reprise du Circuit (ex. 12 min). Si le membre était en Durée, aucune durée n’est convertie en répétitions : l’objectif de répétitions reste à renseigner ; les phases et autres paramètres compatibles sont conservés. Les phases chronométrées ne transforment pas la cible de l’AMRAP simple en Durée. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
   - Sortie d'un circuit For time → For time simple ; Séries = nombre de tours, mêmes volumes.
   - Sortie d'un circuit EMOM « dans chaque intervalle » → EMOM simple ; Intervalle = durée de chaque tour, Séries = nombre de tours.
   - Sortie d’un Circuit Death by → Death by simple ; Séries « Jusqu’à l’échec », Nombre de répétitions et Incrément conservés. Dans chaque intervalle : Intervalle repris du Circuit. En alternance : Intervalle propre de l’Exercice conservé, sans reprise d’une durée de Circuit inexistante.
2. **« Adopter un format libre »** : l'exercice devient un exercice standard. Exception : un buy-in ou un buy-out sorti du circuit devient directement un exercice libre (section 6), sans cette confirmation. Le choix explicite du Format Libre reprend les paramètres compatibles et laisse les autres à compléter ; aucune conversion de durée en répétitions, aucun calcul arbitraire et aucune confirmation supplémentaire de perte. Ne pas promettre « aucune perte » pour tous les changements de prescription. [Précisé le 25/11/2026 (D-604, § 9.7) : il prend les champs et les valeurs par défaut d'un exercice libre, sans rien reprendre du bloc d'origine ; entré libre dans le format, il retrouve ses valeurs libres, conservées et masquées pendant son passage. Même règle à la sortie d'un format à départ rapide (Tabata, 30/30, Renforcement, Progression, À l'échec, Superset).]

**Dialogue représenté** : « AMRAP — Séance, sortie d’un exercice du circuit (confirmation) » (`11410:20123`), composant « DSF / Overlays / Confirmation », variante Trois actions, sur fond voilé. Titre « Sortir du circuit AMRAP ? » ; exemple de message « Fentes avant devient un AMRAP simple de 12 min, ou un exercice libre sans incrément par tour. » Actions : **Conserver le format AMRAP** (principale bleue, choix par défaut), **Adopter un format libre** (secondaire), **Annuler**. Annuler conserve l’emplacement et les paramètres antérieurs. Le message varie selon le mouvement, le Format et les paramètres effectivement repris ; ce texte illustratif ne supprime pas les règles de compatibilité ou de champs à compléter.

Un exercice qui porte lui-même son format (EMOM, For time, AMRAP simple…) ne sort de rien : le passage au format libre est une action volontaire dans sa modale, jamais automatique. Un Circuit standard ne porte pas de Format, mais ses membres peuvent être formatés. Un EMOM en alternance et les Exercices formatés autonomes admis au §6.1 conservent leur Format en sortant d’un tel Circuit. Le Death by alterné porte désormais son Format au Circuit et suit le choix de sortie ci-dessus. La sortie ne les rend pas libres automatiquement ; le passage au Libre est une action volontaire distincte dans leur modale. Les Exercices issus du Tabata et des départs rapides standards sont, eux, déjà libres et ne nécessitent pas de choix de sortie de Format.

## 14. Synthèse des champs nouveaux

| Champ | Porté par | Valeurs | Utilisé par |
|---|---|---|---|
| Format d'origine | Circuit | AMRAP \| For time \| EMOM \| Death by ; vide pour un circuit standard ; hérité du questionnaire, non modifiable | Section 1 |
| Durée de chaque bloc | Circuit AMRAP | Durée, modifiable | AMRAP |
| Intervalle du Circuit / Durée de chaque tour | Circuit porteur EMOM ou Death by, organisation groupée uniquement | Durée commune, modifiable | EMOM et Death by dans chaque intervalle |
| Durée du circuit en borne | Circuit | « Sans limite » ou « ≤ X min » | For time |
| Nombre de tours « jusqu’à l’échec » | Circuit | Régime ouvert à la place d’un nombre fini | Death by dans chaque intervalle et en alternance |
| Incrément par tour (libellé « Incrément par intervalle » en Death by) | Exercice | AMRAP : ≥ 0 ; Death by : ≥ + 1 | AMRAP, Death by |
| Rôle dans le circuit | Exercice | Buy-in \| Tour \| Buy-out (For time) | Circuits AMRAP/For time (§3) |
| Nom du circuit | Circuit | Nom modifiable ; modèle par défaut, sinon Circuit | Tous Circuits (§7.8) |
| Modèle d’origine | Circuit | Modèle de création non modifiable, distinct du Format d’origine | Réouverture du parcours (§7.9) |
| Intervalle | Exercice | Durée (1 min par défaut), modifiable dans sa modale, remplace la Pause | EMOM autonome ou alterné ; Death by autonome ou membre du Circuit Death by alterné |
| Séries « Jusqu'à l'échec » | Exercice | Valeur du champ Séries à la place d'un nombre | Death by |
| Durée maximum du For time | Exercice | Libellé de la Durée de l'exercice pour un For time simple ; « Aucune » par défaut | For time |

[Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]

Champs propres au format qui restent sur un exercice qui porte lui-même son format :
- **Tabata** : aucun (champs standards) ;
- **AMRAP simple** : Incrément par tour ;
- **EMOM** : Intervalle ;
- **For time** : Durée maximum du For time ;
- **Death by** : Intervalle, Incrément par intervalle, Séries « Jusqu'à l'échec ».

Les valeurs imposées par un Format restent visibles et grisées ; les valeurs initiales réglables ne sont pas des constantes imposées. Seuls les paramètres effectivement portés par le Circuit sont retirés de la saisie locale de l’Exercice ; l’Intervalle du Death by alterné reste local. Exception informative : le rappel de la borne For time (« Sans limite » ou « ≤ X min »), conservé grisé. Les préconfigurations Tabata et départs rapides restent modifiables (§9).

### 14.1 Bornes de saisie et valeurs calculées

Les bornes de saisie existantes restent inchangées pour les champs réutilisés de même sens. L’incrément AMRAP reste ≥ 0, celui du Death by ≥ 1. Aucune autorisation nouvelle de saisir un incrément hors borne n’est introduite.

Les objectifs calculés peuvent dépasser une borne de saisie sans plafonnement ni arrêt automatique : avec un départ à 90 et un incrément de 5, les objectifs peuvent être 90, 95, 100, 105… même si le champ manuel est limité à 100. La même distinction vaut pour le nombre ouvert de tours réalisés. Les protections techniques ne doivent ni tronquer silencieusement la progression ni devenir une condition de fin métier.

### 14.2 Points d’arrêt, pauses et horloges

Un Point d’arrêt interne ou une pause volontaire suspend l’exécution et les horloges du Format concerné. La reprise conserve la progression et le temps restant, sans remise à zéro. Une récupération programmée est une étape normale : elle suit les règles temporelles du Format ; en AMRAP, elle consomme le temps du bloc (§2.2).

### 14.3 Défauts de Format et défauts du Profil

Une valeur explicitement fournie ou imposée par le Format est distincte d’un défaut du Profil. Le fond orange avant première validation des paramètres reste réservé aux valeurs effectivement initialisées depuis le Profil. La récupération reste un paramètre de l’Exercice, affiché sans duplication dans la Composition et réglé dans sa modale ; aucun ajout par Pause / Ajouter un arrêt.

## 15. Déroulé

Le déroulé est une illustration dynamique : il n'est pas dessiné à la main mais **calculé à partir des paramètres**, avec les règles ci-dessous. Les écrans Figma cités servent de cas de recette : pour ces réglages, le rendu attendu est celui de l'écran.

**Données d'entrée** : la structure que l'enregistrement va créer (séries ou tours, intervalles, volumes, incrément, buy-in / buy-out, ordre des mouvements). Le déroulé ne définit pas une seconde prescription : il lit les mêmes valeurs que la Séance créée, avec les blocs AMRAP et tours de boucle distingués (§2.1). Le guidage de cadence facultatif ne change aucun calcul temporel.

**Mise à jour** : il se redessine à chaque réponse ou cellule modifiée, dans le questionnaire comme dans le récapitulatif. Le bas du cadre Déroulé se situe à **25 px** au-dessus du haut du bouton d’action sur les écrans de la rangée Formats qui le présentent ; le titre Déroulé suit son cadre. Respecter les Safe Areas et la visibilité sous clavier ; cette cote ne justifie pas de masquer le tableau actif.

**Règles de rendu :**

Pour un AMRAP à plusieurs blocs, le questionnaire représente la séquence des blocs et repos intercalés, avec sa durée totale configurée (3 × 12 min + 2 × 2 min = 40 min). Le déroulé des tours de boucle à l’intérieur d’un bloc reste ouvert et relève des règles suivantes. Ne pas confondre les blocs graphiques élémentaires de la frise et le compteur fonctionnel de blocs AMRAP. [Remplacé le 30/11/2026 (D-619) : plus de blocs AMRAP ; la répétition d'un AMRAP relève du circuit groupé ou du cycle, avec sa récupération ; un résultat par passage — référence Formats §0.]
1. **Un bloc par unité d'exécution** : une série (Tabata, 30/30, Renforcement, À l’échec), un intervalle (EMOM, Death by), un passage de mouvement dans un tour (AMRAP, For time). La représentation d’un For time sans mouvement reste différée avec B10.
2. **Libellé du bloc**, quand il a un sens : volume (« 10 », « 21 »), « max », « échec », « 50 » pour un buy-in [Remplacé le 15/11/2026 : « 50 · buy-in » ; le mot « buy-in » n’apparaît plus dans le Déroulé], numéro d'intervalle ou de tour (« 1 », « n »). Pas de libellé quand la largeur ne le permet pas (Tabata, EMOM à plusieurs mouvements).
3. **Hauteur** : constante lorsque le volume est constant ; proportionnelle au volume lorsqu’il varie d’un bloc à l’autre (Death by, For time 21-15-9, Progression).
4. **Couleur** : la représentation sans mouvement reste différée (B10) ; avec des mouvements, une nuance de la couleur du format par mouvement, et une légende dès deux mouvements. Le buy-in est dans une nuance plus foncée, avec texte blanc ; son bloc est plus large. [Remplacé — AMRAP le 16/11/2026, For time le 01/12/2026 (D-631) [renuméroté le 02/12/2026, ex-D-626 de la recette] : le bloc du buy-in, et celui du buy-out, a la largeur d'une case.]
5. **Récupération entre mouvements** (exécution à la suite) : bloc neutre, dans la légende.
6. **Nombre de blocs** :
   - nombre connu (séries, tours, intervalles) : tous les blocs sont affichés, répartis sur toute la largeur ;
   - nombre ouvert (AMRAP : autant de tours que possible ; Death by : jusqu'à l'échec) : les premiers blocs, puis une case « … », puis le ou les derniers blocs (« n », ou « n-1, n » ; en alternance, un bloc « n » par mouvement). Le dernier bloc est aligné à droite.
7. **Repères de temps** : « 0 » à gauche ; à droite, selon le format :
   - durée totale quand elle est calculable (« 4 min », « 12 min », « 8 min 50 s » pour les deux Tabata À la suite du §9) ;
   - « ≥ X min » quand une partie dépend de l'exécution (temps de série non fixé) ;
   - « jusqu'à l'échec » (Death by) ;
   - « temps mesuré » (For time).

**Cas de recette (écrans Figma) :**

| Format | Écrans |
|---|---|
| Tabata | « P-Tabata — Questionnaire », « P-Tabata — Récapitulatif, à la suite », « P-Tabata — Récapitulatif, en alternance » |
| EMOM | « EMOM — Questionnaire », « EMOM — Récapitulatif, dans chaque intervalle », « … en alternance », « … à la suite » |
| AMRAP | « AMRAP — Questionnaire », « AMRAP — Questionnaire, plusieurs blocs » (`11410:20361`), « AMRAP — Récapitulatif, incrément et max », « AMRAP — Récapitulatif, buy-in et incrément » |
| Death by | « Death by — Questionnaire », « Death by — Questionnaire, un mouvement » (ancien « Death by — Récapitulatif »), « … dans chaque intervalle », « … en alternance », « Death by — Récapitulatif, à la suite » (`11411:20474`) |
| For time | « For time — Questionnaire », « For time — Récapitulatif » |
| Départs rapides | Questionnaires et récapitulatifs : « 30/30 — … », « Renforcement — … », « Superset — … », « Progression — … », « À l'échec — … » |

## 16. Inventaire Figma

Fichier `G6RY5Ebhgwb4AHIOYDwwvg`, page « Prototype MVP » (`510:101`). Inventaire actualisé sur Figma le 3 novembre 2026 ; ce périmètre ne couvre pas les modifications hors du travail sur les Formats.

### 16.1 Écrans

**Rangée des formats (parcours de composition) :**

| Format | Écrans |
|---|---|
| Fenêtre des formats | « P-Formats — Choix du format, deux colonnes » (fenêtre sur fond voilé) |
| Tabata | « P-Tabata — Questionnaire », « … Questionnaire, saisie d'un mouvement », « … Choix des mouvements », « … Récapitulatif, à la suite », « … Récapitulatif, en alternance », « P-Tabata — Récapitulatif, fiche du mouvement (modale) » (`11472:20899`) |
| EMOM | « EMOM — Questionnaire », « … Récapitulatif, dans chaque intervalle », « … en alternance », « … à la suite » |
| AMRAP | « AMRAP — Questionnaire », « … Questionnaire, saisie d'un mouvement », « AMRAP — Questionnaire, plusieurs blocs » (`11410:20361`), « … Choix des mouvements », « … Choix du buy-in », « … Récapitulatif, incrément et max », « … Récapitulatif, suppression glissée », « … Récapitulatif, buy-in et incrément » |
| Death by | « Death by — Questionnaire », « … Récapitulatif », « … Récapitulatif, dans chaque intervalle », « … Récapitulatif, en alternance », « Death by — Récapitulatif, à la suite » (`11411:20474`) |
| For time | « For time — Questionnaire », « … Récapitulatif » |
| Départs rapides | Questionnaire et Récapitulatif de « 30/30 », « Renforcement », « Superset », « Progression », « À l'échec » |

**Rangée des modales et des séances :**

| Format | Écrans |
|---|---|
| Tabata | « Tabata — Modale exercice, standard », « … Séance, circuit en alternance », « … Modale exercice, en alternance » |
| EMOM | « EMOM — Modale exercice, standard », « … Séance, circuit dans chaque intervalle », « … Modale exercice, dans chaque intervalle » |
| AMRAP | « AMRAP — Séance, circuit avec buy-in », « … Modale exercice, buy-in », « … Modale exercice, dans un circuit », « … dans un circuit, durée à l'échec », « … Modale exercice simple, à la cible », « … simple, à l'échec (Max) », « AMRAP — Séance, sortie d’un exercice du circuit (confirmation) » (`11410:20123`) |
| Death by | « Death by — Modale exercice, standard », « … Séance, circuit dans chaque intervalle », « Death by — Séance, circuit en alternance » (`11411:20181`), « … Modale exercice, dans chaque intervalle » |
| For time | « For time — Modale exercice, standard », « … Séance, circuit avec buy-in et buy-out », « … Modale exercice, dans un circuit », « … Modale exercice, buy-in ou buy-out » |
| 30/30 | « 30/30 — Modale exercice » |

**Écran existant modifié :** « Composition séance — Créer (menu) » : option « Utiliser un format d'entraînement » (remplace « Utiliser une séance existante »), avec l'icône du menu « Créer un circuit » de l'écran archivé.

**Écrans retirés lors de la version antérieure :** « Gainage · Mobilité — Questionnaire » et « … Récapitulatif » ; écran de choix du format en trois colonnes.

**Complément du 2 novembre :** quatre écrans ajoutés, aucun écran supprimé à cette occasion. Les écrans suivants ont été décalés horizontalement ; leurs identifiants restent les références. Les suppressions mentionnées ci-dessus appartiennent à l’inventaire antérieur et ne sont pas de nouvelles suppressions du 2 novembre.

### 16.2 Composants

| Composant | Statut | Contenu |
|---|---|---|
| Carte — Mouvement sélectionné (Design system — Fondations) | Ajouté | Variantes Suppression = Possible \| Bloquée \| Aucune ; 370 × 52, photo 44 px ; nom puis zones corporelles précédées de la pastille, 12 px gris, sans description tronquée, dans Possible/Bloquée/Aucune ; pas de croix, suppression par glissement vers la gauche. Utilisé dans les questionnaires (résultats de saisie, variante Aucune) et les récapitulatifs |
| DSF / Navigation / En-tête fixe | Modifié | Variante Retour : halo blanc du bouton et courbure de la zone de contexte visibles (contenu non rogné) |
| DSF / Overlays / En-tête de modale | Réutilisé | Variante Sélection pour questionnaire (croix) et récapitulatif (icon/retour), titre centré Inter Semi Bold 18 ; fond transparent et trait masqué localement dans les Formats, fond blanc et trait conservés pour la Fiche du mouvement. Variantes Classification/Roulette conservées |
| Replier / déplier les piles | Réutilisé / adapté | Contrôle 34 × 34 à droite de la recherche, même gabarit et état inactif que Trier, cible tactile 44 × 44 |
| Effacer la recherche | Réutilisé | Dès qu’un texte est présent : pastille grise 20 px, cible tactile 44 × 44 |
| Valeur modifiable | Réutilisé | Variante État = Grisé pour les champs imposés par le format (Récupération du buy-in / buy-out, Durée de l'exercice héritée…) |
| Action glissée — Supprimer | Réutilisé | Modèle des actions glissées du catalogue des mouvements, appliqué à la suppression d'un mouvement dans le récapitulatif |
| Carte — Mouvement — Résultat | Référence | Rendu des résultats lors de la création d'un mouvement, repris pour la saisie d'un mouvement dans les questionnaires |
| Interrupteur, Radio | Réutilisés | Interrupteurs du questionnaire AMRAP (Buy-in, Volume croissant), colonne Max du récapitulatif |
| DSF / Overlays / Confirmation | Réutilisé | Variante Trois actions pour le choix de sortie AMRAP : Conserver le format AMRAP / Adopter un format libre / Annuler (`11410:20123`) [Remplacé le 01/12/2026 (D-622) : le dialogue de sortie (Conserver le format / Adopter un format libre / Annuler) n'existe plus ; l'exercice sorti devient libre sans confirmation.] |

**État visuel de référence :** questionnaires et récapitulatifs sont présentés en modale sur la Composition ; les trois états de choix des mouvements/buy-in restent dans cette modale. Nouvelle frame de consultation superposée `11472:20899`. Le nom visible derrière le voile appartient à la Composition, jamais au formulaire du Format. Tagline Death by : « Une répétition de plus à chaque minute. On continue tant qu’on termine dans la minute. »

### 16.3 Tokens

Aucun token ajouté. Couleurs saisies en dur, à transformer en tokens si le développement le juge utile :
- nuance foncée du buy-in dans le déroulé AMRAP (#7984C7, texte blanc) ;
- nuances de couleur par mouvement dans les déroulés (une par format, dérivées de la couleur du format) ;
- gris des blocs de récupération dans les déroulés (#D9DBE0).


**Références visuelles du 4 novembre :** nouveaux états de clavier AMRAP `11488:20964`, `11488:21171` ; Progression `11546:21334`, `11546:21502`, `11546:21672` ; actions Circuit `11515:21221`, `11515:21387`, `11515:21558`, `11551:21479` ; réédition Tabata `11551:21673`. Galerie et métadonnées de capture au chapitre 06. Les tours dessinés dans la frise AMRAP sont illustratifs, jamais une estimation de performance. À l’échec : aucune durée totale affichée au questionnaire ni au récapitulatif.

### Complément — incrément AMRAP signé

**Règle.** L’Incrément par tour AMRAP peut être négatif, en Répétitions ou en Durée, pour représenter une échelle descendante. Il s’affiche avec son signe (« − 1 rép. », « − 5 s »). Le Death by conserve un incrément positif, au minimum +1 dans l’unité choisie (§13 du complément du 5 novembre). L’EMOM n’a aucun champ d’incrément de charge ni d’objectif : ses valeurs sont saisies par série (§14 du complément du 5 novembre).

**Borne des objectifs calculés.** Lorsqu’une progression AMRAP descendante atteindrait zéro ou une valeur négative, l’objectif calculé est borné à 1 répétition ou 1 s. La boucle ne se termine pas à cette borne : 5, 3, 1, 1, 1… La borne s’applique aux objectifs de cette progression, sans modifier les règles générales des cibles nulles intentionnelles ni rendre actif un Exercice sauté. Aucun incrément n’est appliqué aux membres pour lesquels il est inactif (Buy-in ou À l’échec).

**Saisie du signe.** Sur le champ Incrément par tour, la barre du clavier natif comporte **± | Précédent | Suivant | Fermer**. ± inverse le signe ; la saisie respecte l’unité et les bornes du champ. Aucun clavier personnalisé n’est introduit.

**Écran Figma :** « AMRAP — Récapitulatif, saisie d’un incrément négatif au clavier ».

**Documentation :** référence Formats (AMRAP), ch10 (bornes des incréments), ch13 (barre du clavier).

### Complément — consultation de l’Exercice en Composition

**Règle.** Dans la Composition, **l'appui sur la carte** d'un Exercice ouvre ses Paramètres d'exécution (inchangé) ; **l'appui sur la photo** ouvre la **fiche de l'exercice**, en modale et **en lecture seule** :
- contenu de la fiche du mouvement : média, nom, catégorie, zones corporelles, niveau, description et phases du mouvement si elles existent ;
- section **« Dans cette séance »** : la synthèse des paramètres de cet Exercice : réutiliser la phrase générée pour les paramètres qu’elle couvre, et présenter la Récupération propre à l’Exercice sans modifier silencieusement les règles de cette phrase ;
- **aucun bouton Modifier** : la croix ramène à la Composition ; pour modifier, l'utilisateur touche la carte.

**Pourquoi.** Un geste, un rôle : la photo pour voir, la carte pour modifier. Un seul chemin de modification, donc un seul chemin de retour. Les phases restent lisibles au moment où l'on relit la séance (important en rééducation), avec ce qui est prévu dans cette séance. Même geste et même fiche que dans le questionnaire et le récapitulatif des Formats (§7.1 de la référence Formats), complétés du contexte de la Séance.

**Écran Figma :** « Composition séance — Fiche de l'exercice (modale) ».

**Documentation :** ch06 (Composition : appui sur la photo), ch13 (contrat de la fiche en lecture seule).

### Écart visuel restant — Death by, contrôle du 5 novembre

**PARTIELLEMENT CONFORME visuel.** Le récapitulatif `11376:20189` représente bien des membres en Répétitions et en Durée ; l’accroche reste formulée en répétitions et minutes. Elle doit couvrir les deux modes et l’intervalle configurable, selon le complément §13. Aucun nouveau texte graphique n’est arbitré ici. Les captures montrent l’état courant ; aucune modification Figma ni recette de l’application n’est déclarée.

### 9.9 Réglages d'exercice par format, catalogue en modification, nom du Superset (25/11/2026, D-607)

Ces règles décrivent le contenu de la modale « Paramètres d'exécution » allégée.

**Général.** Le clavier ne masque jamais le champ saisi ; « De chaque côté » : menu natif iOS ; « + Ajouter » devient « + Modifier » dès qu'un mouvement est choisi ; 5 mouvements au plus par format. Catalogue en modification : sélectionnés figés en haut (zone plafonnée à environ 40 % de la hauteur, défilement interne), liste qui défile dessous et disparaît derrière la zone figée, marge sous la dernière carte ; désélectionner une carte la libère. [Étendu le 07/12/2026 (recette cf2-modifier-mvts v4, Hermann : « Les mouvements sont figés lors d'une modification, mais ne le sont pas à la première sélection, ils doivent l'être aussi lors de la première sélection. ») : même zone figée dès la première sélection (format neuf, « + Ajouter »), catalogue du format et modale de sélection.]

| Format | Réglages d'exercice (ajouts à D-604) |
|---|---|
| Tabata, 30/30 | Cadence ; objectif de répétitions facultatif ; s'il est renseigné, résultat (total de répétitions par exercice) saisi après l'exécution, facultatif ; sinon aucun résultat [Remplacé le 10/12/2026 par D-676 : « Résultat mesuré » (Aucun, Nombre de répétitions, Distance parcourue) remplace « Objectif de répétitions » pour Tabata, 30/30, HIIT, juste avant « Charge » ; une valeur déjà enregistrée est conservée, non affichée.] |
| Renforcement | Valeur (répétitions ou durée selon le Mode, validation possible en Durée) ; Cadence |
| Superset | Tableau standard par tour (identiques ou variables), charge si besoin ; Cadence ; « Récupération après le tour » vide : « — » ; validation possible en Durée |
| Progression | Cadence ; pas de pause globale |
| EMOM | Intervalle propre à chaque mouvement et à chaque tour ; plus d'un tour : tableau par série (objectif, intervalle, charge) ; « Dans chaque intervalle » : intervalle de chaque tour partagé, la modification se répercute sur les autres mouvements |
| AMRAP | Condition d'arrêt « À l'échec » ou « À l'objectif » (le terme « Max » disparaît) |
| For time | Condition d'arrêt toujours « À l'objectif » : ligne non affichée |

**Paramètre global « Nombre de Tabata / de 30/30 / d'EMOM / de For time ».** Nombre de tours du circuit en « À la suite », nombre de cycles en « En alternance ». « Repos entre les cycles » n'apparaît que si le nombre est supérieur à 1.

**Nom du Superset.** 2 mouvements : Superset ; 3 : Tri-set ; 4 et plus : Giant set. Le nom de la modale, la proposition de préfixe du nom de séance et le nom du format sur la carte du catalogue suivent la sélection.

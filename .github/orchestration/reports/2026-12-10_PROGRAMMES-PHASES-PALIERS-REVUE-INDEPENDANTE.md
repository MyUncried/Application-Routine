# KODJO — Revue indépendante de la conception des programmes, phases, repos et paliers

**Date :** 10 décembre 2026  
**Réviseur :** ChatGPT — revue documentaire et Figma, sans intervention applicative  
**Verdict : NON CONFORME pour une mise en développement sans interprétation.** La conception générale et les arbitrages explicites de Hermann sont conservés. Le verdict sanctionne les contradictions documentaires résiduelles et les comportements temporels non définis, non le design retenu.

## 1. Référentiel et portée du verdict

### 1.1. Baseline opposable de cette revue

- Dépôt : `MyUncried/Application-Routine`.
- Comparaison demandée : [db4c02ed…0843c16c](https://github.com/MyUncried/Application-Routine/compare/db4c02ed08eb0bfd0fd79fb4209ad4b3c67f24e1...0843c16cd5f721ffca7c91cbaacfd4a52ec9f8ff).
- Baseline : `db4c02ed08eb0bfd0fd79fb4209ad4b3c67f24e1`.
- Livraison examinée : `0843c16cd5f721ffca7c91cbaacfd4a52ec9f8ff` (ci-après R).
- Comparaison GitHub directe : 9 commits en avance, 0 en retard ; 18 fichiers, dont 17 documents modifiés et un rapport ajouté ; aucun fichier applicatif dans le delta.
- Le nom de branche `docs/programmes-phases-paliers-20261209` n'existe plus lors de cette revue (API GitHub : 404 branche, 422 commit par nom). Le SHA R reste accessible.
- État ultérieur constaté : `main@a0ce32675ec2aa9c9555016fe3d599c4e27c97c7` (ci-après M), 4 commits après R, 0 en retard ; R est ancêtre de M. Le delta R..M comporte 19 fichiers documentaires, dont la spécification de bornage et D-635/D-668.
- Le plan `plan/programmes-phases-paliers-20261210@9dc0d1a4118f74df3e87c768cab47acfa14cd865` est à un commit au-delà de M et contient le rapport de plan `.github/orchestration/reports/2026-12-10_PROGRAMME-PALIERS-PLAN.md`. Il est lu comme contexte de reprise, non comme source d'arbitrages nouveaux, et n'est pas approuvé par cette revue.
- PR #464 : ouverte, non fusionnée, branche `docs/conception-paliers-integ-20261204@e134f079cd78250768e856c84851084a97f2f121`. Lecture ciblée des décisions D-650 à D-666 et du document de conception Markdown de cette branche. Elle ne constitue pas le référentiel cible final tant qu'elle n'a pas été réconciliée.

**Règle pour Claude :** les constats sont ancrés à R, sauf mention M, PR #464 ou Figma actuel. Avant correction, vérifier le HEAD effectivement utilisé et appliquer seulement les écarts encore présents. Ne pas restaurer une ancienne branche, fusionner aveuglément #464, rouvrir D-635/D-668 ou traiter R comme le HEAD courant. La publication du seul présent rapport sur une branche distincte, issue de M, est autorisée par la demande complémentaire de Hermann ; aucun document normatif n'est modifié par la revue.

### 1.2. Sources et méthode

Lecture directe des fichiers demandés à R : registre 07, chapitres 03/04/05/06/08/09/10/11/12/13, DSF Programmes, DSF Bouton flottant, PRODUCT, INDEX, spécifications Programme du 20 et du 23 novembre, rapport de livraison du 10/12. Comparaison des paragraphes cibles avec les prescriptions antérieures ; recherche des formulations remplacées. Contrôle ciblé à M des paragraphes et décisions susceptibles d'avoir déjà résolu un constat. Lecture du rapport de plan et des décisions pertinentes de #464.

Figma : lecture directe du fichier G6RY5Ebhgwb4AHIOYDwwvg, nœuds référencés dans D-633 ; inventaire des textes et composants ; contrôle visuel par captures de PROG 18, 19, 20, 21 et 14. Figma est vivant, non épinglé à une version du 10/12 ; le résultat décrit l'état accessible lors de cette revue, pas une preuve de l'état exact à la date du commit.

**Limite importante :** le Word exact `KODJO_Conception_programmes_phases_paliers_v1.3_2026-12-10.docx` n'a pas été retrouvé dans les fichiers montés ni par recherche du titre dans les fichiers de conversation/bibliothèque. Une lecture de la référence récupérable renvoie la v1.2, 23 pages, et non les pages 24–25 de la v1.3. Les pages 18–19 de la v1.2 ont été consultées comme historique ; les informations sur les modifications de v1.3 proviennent du rapport de livraison et de D-633, et sont **rapportées**, non vérifiées dans le Word. Ne pas reconstruire le Word à partir de ces éléments. La concordance exhaustive Word v1.3 ↔ GitHub est NON VÉRIFIABLE jusqu'à réception du fichier exact.

Les numéros de ligne ci-dessous sont ceux des fichiers à R, sauf mention explicite. Les citations sont des extraits de ces sources, non des reconstitutions. Les corrections proposées ne sont pas de nouveaux arbitrages. Aucun test applicatif n'a été exécuté ; les captures Figma ne prouvent pas le fonctionnement.

## 2. Synthèse de conformité par axe

| Axe | Statut à R | Résultat et action |
|---|---|---|
| Structure du programme, phases consécutives, repos, routines transversales | PARTIELLEMENT CONFORME | D-633 fournit le modèle cible, mais D-628/D-629 et des dépendants conservent les anciennes bornes de routine liées aux phases. |
| Phrase de réglage, calendrier, durée | NON CONFORME | D-631 et plusieurs contrats maintiennent une modale et un jour de référence modifiable ; D-633 les remplace. |
| Bornage strict, historique, changement de période | NON CONFORME | D-633 est en contradiction avec les anciennes règles de débordement ; D-635 sur M résout le principe, abandonne la segmentation et laisse O1/O2/O3/O6. |
| Création, modification et arrêt de phase | PARTIELLEMENT CONFORME | Règles nominales décrites ; cas des programmes trop courts, première période calendaire incomplète, suppression/arrêt en cours et échéances fermes à compléter. |
| Paliers et orchestration | NON CONFORME | Règle de passage présente ; contenu complet et propagation des références non réconciliés avec #464. D-668 sur M clôt ORC-09 et ORC-13. |
| Trois vues du plan et cartes | PARTIELLEMENT CONFORME | Structure et libellés observables largement alignés ; contrats de calcul des volumes, statuts et navigation à préciser. |
| Marges D-634 | PARTIELLEMENT CONFORME | Registre, chapitre 13 et DSF Bouton flottant portent la règle ; empilement des zones d'action à expliciter, comportement de défilement non démontré. |
| Concordance des écrans Figma | PARTIELLEMENT CONFORME | Nœuds retrouvés ; une contradiction certaine sur PROG 18 ; états non représentés à qualifier sans créer de redesign. |
| Word v1.3 | NON VÉRIFIABLE | Fichier exact indisponible. |
| Périmètre MVP et traçabilité | PARTIELLEMENT CONFORME | Classe B et absence de modification applicative explicites ; coexistence de versions cibles et historique non correctement qualifiés dans certains documents. |

**Conclusion :** la cible générale n'est pas à refaire. Corriger les écarts de conformité déterministes, compléter les règles temporelles et réconcilier la matière PAL de #464 avant d'autoriser le développement des parties concernées. Les lots indépendants peuvent être instruits séparément, sans déclarer un PLAN_APPROVED sur l'ensemble.

## 3. Constats bloquants

### B01 — Règle cible et historique mélangés : ancienne modale, jour fixe configurable, périodicité

**Évidence :** registre R, D-633 l.3596–3598 : phrase toujours affichée, périodes calendaires de 7 jours sans choix du jour ; repos X jours/N semaines, choix intégré/inséré dans la phrase. Or :

- ch03 l.737–739 : « afficher la modale D-631 », « jour de référence modifiable », A présélectionnée dans cette modale ;
- ch06 l.3658–3660 : « La modale […] est à dessiner », choix du jour ;
- ch08 l.1055–1057 : « la modale et l'exemple normatifs figurent dans D-631 », périodicité en semaines seulement, jour commun modifiable ;
- ch10 l.2848 : « A/B restent les choix de la modale D-631 », cadence 7 × N seulement ;
- ch13 l.6495–6497 : modale, Valider/Annuler, choix du jour ; le paragraphe D-633 ajouté l.6499 ne supersède pas localement les prescriptions ;
- DSF Programmes l.49, Programme catalogue l.132, PRODUCT l.661 : anciennes prescriptions encore exprimées au présent ;
- registre D-631 l.3571/3573 : « puis Valider / Annuler », « rendu de la nouvelle modale reste à concevoir » non annotés ; D-632 l.3582/3585 : contrôle dans la modale et liste d'écrans anciens non supersédés localement, malgré l'annotation D-631 l.3566.

**Conséquence :** deux parcours de configuration concurrents ; le développeur peut ajouter un contrôle ou une modale interdits, ou restreindre à tort la récurrence aux semaines.

**Correction sans arbitrage :** D-633 fait foi. Dans chacun des passages concernés, conserver le texte d'origine sous annotation datée du 10/12 et préciser la règle active : une seule phrase ; sans/avec ; jours/semaines ; intégré par défaut/inséré ; conséquence et compatibilité dans cette phrase ; pas de modale D-631 ; pas de sélection du jour de semaine. Garder les exemples A/B et la règle du multiple de 7 en calendaire + insertion. Ne pas faire disparaître les confirmations de retrait d'occurrences réellement nécessaires (D-635) sous prétexte que la modale de configuration est supprimée.

**État M :** les anciennes formulations subsistent notamment ch03 l.737–739, ch13 l.6495–6497, DSF Programmes l.49, PRODUCT l.661. Le plan lot 0b en détecte une partie ; étendre à tous les dépendants, pas uniquement ch13.

### B02 — Bornes des routines et phases : contradiction du modèle et du Figma

**Évidence :**

- D-633 l.3612 : « dates de début et de fin d'une routine comprises dans le programme ; les phases n'agissent que sur le passage des paliers ».
- D-628 l.3538 environ : annotation datée, fin/début par transition remplacés. D-629, § nature unique : « […] le passage de palier et les bornes de routine » reste énoncé comme règle.
- ch04 l.672 : « ses bornes peuvent dépendre d'une transition » ; ch09 l.1613 : « bornes de routine et dépendance de transition » ; Programme catalogue l.130 : transition portant les bornes ; ch12 l.2164 : « intégrer les dépendances de transition » sans préciser qu'il s'agit des paliers.
- Figma [PROG 18 — 14171:25857](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=14171-25857), texte de la carte de routine et capture : « du 29 sept. à la transition de phase ». L'écran de planification [14177:25942](https://www.figma.com/design/G6RY5Ebhgwb4AHIOYDwwvg?node-id=14177-25942) affiche, lui, une fin au 12 octobre.
- R, RM-275 ch10 l.2835–2837 ; registre D-564 l.2476, D-566 l.2478, D-567 l.2479, D-576 l.3191, D-583 l.3353, D-587 l.3357 ; Programme recette §4 l.42–52 : garder des occurrences hors programme sur la même routine est toujours décrit comme possible. À R, le renvoi au comportement implémenté n'explicite pas suffisamment le remplacement pour la cible.

**Conséquence :** données et services pourraient créer une dépendance phase–routine interdite, modifier la date de routine au mauvais événement ou conserver des occurrences futures hors période.

**Correction :** distinguer positionnement initial dans une phase (point d'entrée et préremplissage), appartenance unique au programme et participation temporelle calculée ; seules des dates de routine et des bornes liées au programme, pas de borne liée à une phase. Corriger le seul contenu obsolète de PROG 18, sans redesign. Annoter la règle de D-629 et les dépendants concernés ; préciser les opérations qui protègent l'historique.

**État M — arbitrage postérieur déterminant :** D-635 l.3628–3644 et [spécification de bornage B01–B24](https://github.com/MyUncried/Application-Routine/blob/a0ce32675ec2aa9c9555016fe3d599c4e27c97c7/docs/KODJO-Programme-bornage-routines-2026-12-10.md) établissent le bornage, les dates liées ou propres et le dialogue Ajuster/Annuler. **La segmentation PAL-09 est abandonnée par Hermann.** Ne pas la réintroduire, même si les versions Word antérieures la présentent comme actée. O1/O2/O3/O6 de cette spécification restent ouverts. Le modèle fonctionnel M l.672 conserve encore les bornes par transition et ch09 l.1613 conserve la dépendance ancienne malgré les ajouts D-635. Les annotations datées des anciennes règles de débordement sont désormais prévues dans M ; ne pas refaire les annotations présentes, contrôler leur cohérence. Figma PROG 18 reste à aligner sur des dates.

### B03 — Calcul du calendrier de repos : règle nominale, pas de sémantique complète

**Évidence :** D-630 : aucun créneau ni rappel pendant repos ; intervalle entre débuts de repos ; exemple S5/S10/S15. D-631 l.3573 : effets exacts A/B, échéance ferme et repos aux bornes ouverts. D-633 l.3596–3598, l.3610–3612 : X jours ou N semaines, intégré/inséré ; ancrage au début du programme ; passage de palier décalé « selon l'intégration choisie ». Le paragraphe ne décrit pas l'algorithme ou les invariants de projection pour les cas suivants :

1. Premier repos : ancrer au début du programme ne suffit pas à définir le **premier jour** du premier repos (fin du premier intervalle ou début du suivant). Pour début 15/09, repos 2 jours tous les 10 jours, le Figma quotidien montre un repos après 8 jours actifs ; le scénario doit être une règle vérifiable et non déduit du dessin.
2. En mode intégré, préciser si un repos de durée supérieure ou égale à la périodicité est refusé ; sinon le programme peut n'avoir aucune journée d'exécution ou cumuler des repos. Traiter le repos qui déborde de la fin du programme : tronqué ou refusé, sans prolongement implicite en A.
3. En mode inséré, préciser si les nouveaux repos sur la période prolongée sont eux-mêmes calculés à la cadence calendaire. Exemple : 10 jours actifs, repos 2 jours tous les 5 jours : repos aux jours 4–5, 9–10, potentiellement 14–15 ; résultat dépend de la convention terminale. Le calcul doit terminer et conserver les jours actifs prévus, sans ajout de repos après la dernière journée utile sauf décision contraire.
4. La phrase « insérés entre les périodes » n'est pas équivalente à une insertion à toute date de récurrence lorsque la maille des phases et X diffèrent. Par exemple maille 7, X=10, repos inséré 7 jours en calendaire : la durée est compatible, mais la date de début du repos ne coïncide pas nécessairement avec une borne de semaine. Définir où se place réellement le repos et comment l'alignement des transitions reste garanti.
5. Le repos périodique ajouté/modifié/supprimé après démarrage : recalcul ancré au début du programme, appliquer prospectivement uniquement ; préciser traitement d'un repos qui chevauche aujourd'hui/une occurrence commencée et des rappels déjà émis. Interdire toute réécriture du passé.
6. Conversion jours↔semaines : 10 jours ne correspond pas à un nombre entier de semaines. Préserver la durée physique de la récurrence, ne pas arrondir silencieusement ; même vigilance pour la roue Durée du programme.

**Conséquence :** résultats divergents dans la frise, le calendrier, le moteur d'occurrences et les dates de transition. Ce point bloque le moteur de projection, pas le design.

**Correction :** spécifier les règles de calendrier avec exemples datés, y compris les quatre combinaisons A/B et glissant/calendaire, bornes inclusives des dates ou intervalle équivalent, mode de comptage, arrêt du calcul à la fin utile, contrôle de compatibilité et absence de faux créneaux manqués. Les valeurs UI restent celles de D-633. Ne pas imposer de nouvel objet Période ni un second moteur de planification. Soumettre uniquement les choix non déterminés (§6, A02–A04).

### B04 — Création/suppression/arrêt de phase : règles impossibles dans certains cas

**Évidence :** D-633 l.3602–3604 : premier ajout crée deux phases ; coupure au milieu arrondie à la période ; ajout à la fin pris sur la précédente ; suppression à deux = sans phase ; dernière phase étendue ; dépassement signalé ; Terminer immédiat après confirmation, en calendaire fin de semaine.

Les cas suivants ne disposent pas d'un résultat prescrit :

- Programme d'une seule période, ou d'une durée inférieure à deux périodes : impossible de créer deux phases de durée strictement positive sans étendre ou modifier la période. Même problème lorsque la dernière phase ne dispose plus que d'une période et que l'on en prélève une.
- Programme de 15 jours, maille de 7 jours : dernière phase peut porter « 2 sem. + 1 j » alors qu'elle porte un nombre entier de périodes. Définir si cette fraction est une extension calculée, non une nouvelle valeur editable ; éviter une incohérence entre roue et rendu.
- En calendaire, début libre du programme en milieu de semaine : D-633 définit la semaine de l'iPhone, mais pas la première période partielle. Faut-il contraindre le début ou accepter une première phase partielle ? Harmoniser avec les jours du calendrier et la dernière phase.
- Supprimer une phase future parmi trois ou plus : à quelle phase est transférée sa durée, et que deviennent les futures transitions de paliers ? La suppression d'une phase passée ou active ne peut pas réécrire les occurrences, les palier appliqués ou les volumes historiques. Retour à Sans phase depuis un programme commencé : transition de palier devenue impossible, traitement à définir.
- « Terminer la phase » en glissant : date d'effet à préciser (jour/instant, occurrence en cours). En calendaire, fin de semaine est déjà arbitrée ; distinguer fin demandée et transition effectivement survenue, y compris en présence d'un repos. Ne pas déclarer une phase finie immédiatement si la date d'effet est future.
- Une phase terminée par anticipation ou prolongée décale en bloc les phases suivantes ; le raccourcissement d'une phase ne décale pas les bornes propres des routines (D-633/D-635). Fin ferme du programme : conflit à résoudre avant validation. Voir B06.

**Correction :** formaliser une matrice courte des mutations de phase, avec préconditions, prévisualisation, validation, dates effectives, règles de calcul de la dernière phase et protection du passé ; aucun redesign. Les dates indépendantes des routines ne suivent pas la phase. Les variantes impossibles doivent être refusées explicitement ou faire l'objet d'un choix explicite, jamais d'un ajustement silencieux.

### B05 — Réconciliation des paliers : contenu normatif absent ou contradictoire sur le référentiel principal

**Évidence :** D-629 à R fixe la nature unique et les valeurs par palier ; D-633 l.3606/3611/3612 et Figma PROG 14/14b définissent la présentation, pas l'intégralité des règles. PR #464 ouverte :

| Décision #464 | Règle constatée | Traitement |
|---|---|---|
| D-650, registre PR l.3430 | Routine externe créée pour préserver la partie hors programme (segmentation). | Supersédée sur ce point par D-635 à M ; identité et historique de la routine à préserver. |
| D-651, l.3431 ; conception MD §4 l.55–69 | Phases parallèles, bornes liées, fin par date ou à la main, routine dans au plus une phase. | Remplacé par D-628/D-633 ; pas de reprise de ces règles ni de l'ancien écran PROG 15. |
| D-652, l.3432 | Planification par palier, anticipation si date connue, projection du palier actif sinon, protection du passé. | Conserver les acquis non contredits ; exclure l'heure conformément à D-666. Ancrage, exceptions et continuité de rotation à intégrer. |
| D-653, l.3433 | Valeurs explicites prioritaires, références modifiées signalées, historique et incompatibilités. | Réintégrer dans la cible ; important pour une routine de rééducation dont la séance de référence est éditée. |
| D-654, l.3434 | ▲/▼ selon difficulté, état neutre sinon. | Conserver, cohérent avec Figma PROG 14. Ne pas réintroduire automatiquement vert/rouge comme code de variation. |
| D-655, l.3435 | Ancienne règle par palier, confirmation automatique, dernier palier à condition, démarrage différé. | Appliquer les remplacements D-629/D-633/D-668. Réexaminer seulement les dépendances différées qui demeurent hors arbitrage. |
| D-666, l.3436 | Paramètres éligibles/exclus, fréquence, grille et ancrage, règle unique ; semaines seulement, confirmation, découpage/déplacement forcé des routines. | Conserver le référentiel éligible et les règles compatibles ; supprimer confirmation ; réconcilier unité jours/semaines et changements de bornes avec D-635. |

La conception de la PR §10.1 l.248–251 contient même une règle de transition sans valeur, mais maintient la confirmation et la condition du dernier palier. Sa section étapes l.286–288 conserve phases parallèles et démarrage différé. La présence d'un fichier de conception sur une branche non fusionnée n'est pas une preuve de conformité de main.

**Conséquence :** le lot paliers est non spécifié sans la réconciliation. Le risque n'est pas seulement une divergence graphique : application de mauvaises valeurs, changements non voulus de fréquence, impossibilité d'exécuter une séance, altération d'historique.

**Correction :** réconcilier décision par décision, ne pas fusionner mécaniquement la PR. Préserver PAL-04, PAL-10, PAL-12 (iso-structure), les règles K3/K4/K5 compatibles et le référentiel éligible vérifié ; annoter ce qui est remplacé. Vérifier les numéros de décisions occupés sur les autres branches. La Distance, lorsqu'elle sera intégrée, est un objectif éligible selon son mode ; ne pas créer le lot Distance dans ce chantier.

**État M :** D-668 l.3646–3657 tranche : une transition = un palier, sans valeur N ; palier identique pour une transition sans changement ; dernier palier maintenu jusqu'à la fin de la routine. ORC-09 et ORC-13 sont donc clos. D-635 conserve les paliers au détachement, transition convertie en manuel. Le retour arrière ORC-10 et le temps de palier en repos restent ouverts. Le plan actuel lot 0a identifie le préalable : ne pas approuver le lot 5 avant sa fermeture.

### B06 — Fin ferme/indicative, transaction d'édition et arrêt anticipé

**Évidence :** D-633 l.3595 prévoit Début/Durée/Fin liés ; l.3601 « Enregistrer » en bas, abandon par la croix, « Terminer la phase » immédiat après confirmation ; l.3603 « fin de programme indicative suit, fin ferme = conflit signalé ». ORC-06 et les échéances fermes d'ORC-15 sont explicitement ouvertes dans le rapport de livraison.

**Problème :** pas de définition opérationnelle du caractère ferme ou indicatif de la date, de son choix dans les trois blocs, ni de la résolution d'un conflit. Une date saisie peut être interprétée comme ferme, mais ce n'est pas une décision établie. Une action immédiate « Terminer la phase » dans un écran comportant un brouillon non enregistré est également susceptible de créer deux états divergents : l'utilisateur a modifié la durée d'une phase, clique Terminer puis quitte par la croix ; que devient le brouillon ? Le même problème s'applique à la planification d'une routine et à l'édition des paliers via les feuilles.

**Correction :** conserver les contrôles validés, mais définir les transactions et les priorités : ce qui est un brouillon, ce qui est enregistré immédiatement, annulation, validation avant mutation et recalcul atomique des occurrences/rappels. Définir comment une échéance ferme est distinguée d'une date modifiable et comment la contradiction est résolue (ORC-06/15). Ne pas introduire automatiquement de nouveau sélecteur ferme/indicative dans Figma sans décision. Spécifier les effets de confirmation de fin anticipée (phase, dates, paliers, occurrences retirées, date de fin du programme), sans réintroduire le paramètre « Fin de phase à la main ».

## 4. Constats importants

### I01 — Contrat CE-PROG-02 ancien maintenu en parallèle du nouveau contrat

**Évidence :** ch13 l.6407–6410 : « modale iOS au-dessus du catalogue », « coche active », « toucher […] l'objectif », « aucun indicateur de résultat » ; ch13 l.6499 : plein écran, Enregistrer, objectif absent, plan et volumes réalisés. Catalogue/création du 20/11 l.68–72 : coche active, objectif modifiable ; DSF Programmes §1 et §2 décrivent encore les cartes historiques. D-582 est correctement annotée dans le registre l.3352, mais cela ne suffit pas à supprimer l'ambiguïté des contrats dépendants.

**Correction :** annoter CE-PROG-02 et chaque passage propre à cet écran comme remplacé pour la cible le 10/12 ; créer un contrat cible consolidé (ou restructurer le complément existant) avec sous-sections État vide, sans phases, avec phases, phase sélectionnée, routine sélectionnée, programme en cours, calendrier, feuilles associées. Réutiliser les contrôles existants. Maintenir les règles générales de coche/croix pour les autres feuilles, dont PROG 14/14b et consentement. La croix de l'écran programme n'est pas supprimée : c'est la coche de validation qui cède la place au bouton inférieur. Le catalogue et la confirmation de suppression ne sont pas refondus.

Compléter les conditions d'activation de « Enregistrer » (nom et période cohérente, phase et repos valides, aucune incohérence bloquante), comportement à l'annulation, conflits de période et propagation des feuilles. Les valeurs illustrées dans PROG 13 (15 sept., 6 semaines) ne sont pas des valeurs initiales fonctionnelles. Vérifier les valeurs initiales déjà existantes dans les règles de création ; sinon les arbitrer, sans déduire une valeur par défaut d'une date maquettée.

### I02 — États d'exécution et agrégations du plan

**Évidence :** D-633 l.3606–3609 : volume par phase, une marque par séance, « réalisées / prévues » par semaine, couleurs. Références D-599 (R l.3368) et D-615 (R l.3428) : les états Expirée et Supprimée existent ; Partielle/Arrêtée ont une sémantique propre. RM-276 ch10 l.2839–2841 exclut les occurrences supprimées du taux de réalisation et conserve certaines traces. D-633 ne donne pas une table de correspondance exhaustive ni le sens d'un agrégat pour un parcours multi-séances.

**Risque :** la frise au jour, les chiffres hebdomadaires et le calendrier donnent des comptes incompatibles ; un repos ou une occurrence retirée devient une séance manquée. Un parcours complété partiellement est compté comme une séance réalisée alors qu'il comporte plusieurs séances. Une durée estimée ou indéterminée est traitée comme exacte.

**Correction :** réutiliser la sémantique existante et expliciter :
- unité de comptage des marques et des volumes : séance, avec parcours multi-séances, non routine entière ; distinguer le compteur de franchissement défini en occurrences/créneaux de l'affichage en séances ;
- table état → marque et couleur ; règle pour Expirée/manquée, Supprimée, à venir, occurrence en cours ; ne pas inventer un nouveau statut, décider si une trace supprimée apparaît dans le Plan du programme ;
- numérateur/dénominateur « réalisées / prévues », périodes passées et semaine en cours, combinaison complétées/partielles/arrêtées, repos et retraits exclus ; couleur de l'agrégat lorsque les états sont mélangés ; bleu semaine en cours vs rouge/orange ;
- durée prévue : reprendre les estimations existantes et leur qualification, durée réelle : temps enregistré, attribution aux phases historiques selon dates effectives. Ne pas moyenner des valeurs incompatibles ni effacer les exécutions après une modification de dates.

Vérifier sur une routine à plusieurs séances par créneau, une semaine intégralement en repos, une semaine avec 2 complétées + 1 partielle, une occurrence supprimée puis rétablie et une séance exécutée librement hors programme. Pas de nouvel écran de suivi.

### I03 — Navigation, mémorisation des vues et sélection

**Évidence :** D-633 l.3600/3605/3606/3609 ; ch13 l.6499. Le contrôle trois vues et les flèches sont définis. « Vue à l'ouverture » selon durée/état, « ensuite dernière vue choisie mémorisée » : priorité et date d'ancrage à expliciter. En frise au jour, le rapport mentionne un écran de frise précédent/suivant, mais la largeur de fenêtre et le lien entre déplacement horizontal et flèches ne sont pas définis dans un contrat.

**Correction :** expliciter première ouverture vs mémorisation (une vue choisie par l'utilisateur doit rester prévisible), période affichée initiale, navigation précédente/suivante aux bornes, conservation du repère temporel au changement de vue, effet d'une sélection hors fenêtre et invalidation après suppression. Établir le comportement si l'utilisateur ouvre une routine ou une phase passée, future ou en cours ; aucune action destructive proposée hors des règles d'édition. Préciser que « calendrier du programme » n'est pas la vue Plan générale (CE-UI-16), qui conserve son parcours. Pas de pincement ; défilement horizontal prévu pour les cas denses. Un choix de vue n'est pas une mutation métier.

### I04 — D-634 : règle écrite conforme sur le principe, qualification de l'empilement nécessaire

**Évidence :** registre l.3618–3626, ch13 § Bouton flottant (l.6439–6447 environ, annotation D-634), DSF Bouton flottant l.81 : marges hautes et basses et position par défaut. Figma PROG 19/20 : le bouton « + » apparaît devant une partie de la ligne Volume et près de « Terminer la phase ». PROG 18 et 21 : il recouvre une partie de la carte de détail. Les captures statiques ne permettent pas de vérifier la fin effective du défilement.

**Correction :** spécifier le résultat observable commun : au début/à la fin du défilement, le premier/dernier élément peut être affiché et touché intégralement en dehors de **toutes** les zones d'action, y compris Enregistrer + bouton flottant s'ils sont superposés verticalement, en tenant compte des zones système. Utiliser l'encombrement de l'ensemble, pas le seul diamètre du + ni un cumul injustifié de marges redondantes. Le + reste déplaçable ; la marge de référence est calculée sur sa position par défaut, comme décidé. Tester contenu court/long, petit écran, clavier, orientation supportée et feuilles. Règle transverse ; si appliquée initialement au lot Programme, tracer les autres écrans comme reste à faire, ne pas prétendre que D-634 ne concerne que cet écran. Aucune nouvelle maquette nécessaire pour la seule marge.

### I05 — Modèle de données et API incomplets pour D-633

**Évidence :** ch09 l.1613–1617 et ch11 l.668–672 conservent jour de référence et dépendances de bornes anciennes ; le complément D-633 précise surtout périodicité et volume. ch12 l.2164–2168 reconnaît un composant sur mesure. D-633 demande mémorisation de la vue, objectifs existants conservés, ordre des phases, possibilité de décaler des transitions, états historiques.

**Correction :** décrire les besoins fonctionnels (sans imposer de schéma SQLite/endpoint) : dates prévues/effectives de phase, durée prescrite vs extension calculée, ordre stable, règle de repos et unité d'origine, bornes liées/propres D-635, instantané de prescription, événements de passage, état de vue par programme, objectif préexistant conservé mais non éditable, unité de restitution des volumes. Distinguer une action de réglage brouillon d'une mutation validée et garantir le recalcul prospectif. Pour les semaines calendaires, prendre le référentiel calendrier utilisateur défini par les règles de plateforme, y compris Android ; ne pas créer un champ « jour de référence » de programme. Les choix relatifs à un changement de référentiel de calendrier après démarrage restent à qualifier dans le plan technique si ce cas peut déplacer les occurrences. Ne pas transformer une décision visuelle en schéma technique imposé.

### I06 — Paliers : comptage, changement de règle, absence de phase, retour arrière

**Évidence :** D-629 à R prévoit une nature unique ; D-633 supprime la confirmation ; D-655/D-666 de #464 et D-668 à M doivent être rapprochés. D-633 l.3612 « un passage de palier qui tombe dans un repos est décalé selon l'intégration choisie » ne fixe pas le temps de progression. Le Figma PROG 14 montre une matrice à quatre paliers avec « Passage après » et règle Séances ; le cas transition sans nombre ne peut pas être inféré de cette seule capture.

**Correction :** après B05, définir les états de la matrice pour chaque nature : Manuel et Transition sans valeur, Séances et Durée avec valeurs individuelles, dernier palier conforme D-668 ; préciser si la durée est en jours/semaines ou uniquement semaines (D-629 vs D-666). La règle après N occurrences complétées ne compte ni partielles, ni arrêtées, ni manquées, ni supprimées ; préciser le cas d'un parcours (créneau complété vs chacune de ses séances). En l'absence de phases, rendre Transition indisponible à la création ; à la suppression des phases, définir la conversion ou le refus sans perdre les paliers ; le détachement est déjà réglé par D-635 (conversion en Manuel). Définir le changement de nature en cours, la conservation de la configuration historique, le retour arrière ORC-10 et les compteurs d'une nouvelle activation. Ne jamais modifier les valeurs applicables à une occurrence commencée. Ne pas réintroduire une confirmation additionnelle des déclenchements automatiques.

### I07 — Historisation des anciennes formulations et état réel des documents

**Évidence :** rapport `.github/orchestration/reports/2026-12-10_PROGRAMME-ECRAN-PHASES-DOC.md`, § Constats et compléments : « alignés sur l'état final » ; ch05 l.585–589 : v1.2 et modalités de fin/ancrage présentés comme ouverts puis clôturés ; INDEX l.194/196/198 juxtapose v1.2 et v1.3, mention « Figma consulté en lecture, pas modifié » sans qualifier la date alors que le rapport décrit de nombreuses modifications Figma ; D-629 conserve un point sur confirmation non arbitrée sous une annotation globale, D-630/D-632 mentionnent encore ancrage à préciser. DSF Programmes, ch06 et ch13 renvoient à des propositions anciennes à concevoir alors que les nouveaux nœuds sont identifiés.

**Correction :** un document normatif doit donner en premier la règle active et son périmètre (actuel livré vs cible validée), conserver l'ancienne formulation sous une annotation datée et déplacer les justifications chronologiques dans le registre/rapport lorsqu'elles ne sont pas des exigences. Mettre INDEX en cohérence avec v1.3, puis avec la version suivante réellement disponible ; ne pas déclarer le Word mis à jour tant que le fichier exact n'est pas contrôlé. Dans ch05, ne pas confondre cible fonctionnelle, périmètre MVP et lots de réalisation de la PR #464. Règle de priorité : D-633 prévaut sur D-628–632 pour les points remplacés ; D-635 et D-668 prévalent sur les dispositions plus anciennes correspondantes. Un simple ajout « D-633 » à la fin d'un texte contradictoire ne constitue pas une propagation correcte.

### I08 — Fin anticipée et repos : distinguer confirmation de l'action et confirmation du passage

**Évidence :** D-633 l.3601/3603 : confirmation courte de « Terminer la phase » ; l.3612 : « Me demander de confirmer » supprimée. D-629 avait proposé de garder une confirmation. PROG 19/20 montre l'action, mais pas le dialogue. La durée de phase est un paramètre ; aucune fin manuelle n'est une nature de fin.

**Correction :** une seule confirmation liée à l'action exceptionnelle et à ses conséquences, jamais un mode de fin ni un blocage générique du palier automatique. Préciser les événements et la date d'effet ; si une transition est différée par semaine fixe ou repos, distinguer la décision enregistrée du palier effectivement applicable. Montrer les conséquences avec le dialogue existant, sans ajouter de contrôle permanent ni de nouvelle page. En cas d'annulation, aucune modification. Ce point complète B04/B06, ne requiert pas de re-arbitrer la suppression de la fin manuelle.

## 5. Constats mineurs et contrôle ciblé des remplacements

### M01 — Références d'écran et terminologie à nettoyer

CE-PROG-02 l.6406 et DSF Programmes l.47/49 utilisent encore d'anciens identifiants de phase et décrivent des variantes non arbitrées. D-633 l.3614 identifie désormais PROG 13/16–21 et les feuilles. Marquer les références anciennes comme historiques ; conserver les identifiants actuels dans le contrat. Harmoniser « périodes calendaires » vs « semaines fixes » dans les libellés actifs, « intégré/inséré » vs A/B explicites en règles métier. Le terme A/B peut rester dans les exemples, mais ne commande plus une modale.

### M02 — Périmètre documentaire des marges

L'INDEX référence D-634 l.198 ; le complément ch13 et DSF Bouton flottant portent la règle. Vérifier que les contrats spécifiques qui décrivent une zone de défilement sous un bouton d'action renvoient à cette règle commune. Une duplication exhaustive dans chaque écran serait contre-productive ; corriger seulement une contradiction effective. Ne pas annoncer une conformité de tous les écrans sur la base de deux captures.

### Tableau des anciennes règles demandées

| Ancienne disposition | État à R | Traitement |
|---|---|---|
| D-582 « au / pendant » | CONFORME dans le registre : annotation datée l.3352 ; texte conservé. | Incomplète dans CE-PROG-02 et DSF : I01. |
| D-628 bornes de routine liées aux phases | Annotation datée dans le registre ; dépendants non alignés. | B02. |
| D-629 fin/début de phase, confirmation | Annotation datée du 10/12 dans le paragraphe des points ouverts, mais la phrase « bornes de routine » demeure et la confirmation est décrite comme orientation non arbitrée. | B02/I06 ; D-668 ferme la valeur N et le dernier palier. |
| D-630 périodicité | Annotation datée vers X jours/N semaines ; ancrage à préciser persistant malgré D-633. | B03/I07. |
| D-631 modale | Annotation datée l.3566, restes non annotés l.3571/3573. | B01. |
| D-632 jour fixe modifiable | Annotation datée l.3580 ; ancien parcours de modale l.3582, ancien rendu l.3585. | B01, B04. |
| Fin de phase « À la main » | D-633 la supprime, mais plusieurs paragraphes « à clarifier » et #464 restent actifs dans leur contexte. | B04, B05, I07. Ne pas supprimer l'action Terminer. |
| « Me demander de confirmer » | Supprimée dans D-633 et dans la matrice Figma inspectée. | CONFORME pour cet état ; réconciliation #464 obligatoire. |
| Pincement | D-633 l.3600, DSF Programmes l.51 et ch13 l.6499 disent sans pincement. Aucun ordre positif contraire retrouvé dans les passages Programme inspectés à R. | CONFORME sur les sources inspectées ; interaction réelle non vérifiable. |
| Coche / croix | Nouveau gabarit cohérent dans Figma ; ancien contrat CE-PROG-02 prescrit la coche. | I01 ; préserver la croix et les coches des feuilles. |
| Ancien débordement / segmentation | Règles anciennes encore actives pour l'existant ; cible non complètement supersédée à R. | D-635 à M tranche, sans segmentation. Vérifier les annotations et la v1.3/éventuelle version suivante. |

## 6. Arbitrages réellement nécessaires

Les propositions suivantes ne sont pas des décisions acquises. Ne pas demander une nouvelle validation de la structure générale, de la modale supprimée, de la confirmation des paliers, de l'absence de phases parallèles ou de la segmentation abandonnée.

| ID | Question / deux options au plus | Recommandation et critère de choix |
|---|---|---|
| A01 — ORC-06/15 | A : date de fin normalement recalculable, échéance ferme identifiée explicitement ; B : toutes les dates de fin fermes tant que l'utilisateur n'accepte pas leur modification. | A si programmes de durée indicative et échéances de compétition doivent coexister ; B si une période enregistrée ne doit jamais être prolongée sans accord. Dans les deux cas, aucun report silencieux d'une échéance ferme. Définir comment la fermeté est connue, sans présumer un nouveau contrôle. |
| A02 — B03, début/fin des repos | A : premier repos à la fin du premier intervalle, durée strictement inférieure à la cadence, arrêt aux bornes utiles ; B : autoriser un repos dès le début via ancrage explicite. | A : cohérent avec l'exemple S5 et la simplicité ; B seulement si l'utilisateur doit démarrer le programme en repos. Spécifier le premier jour et le dernier jour, refus des valeurs non productives et conversion exacte. |
| A03 — B03, insertion vs maille | A : insertion à la date de récurrence, avec règle explicite qui conserve l'alignement des phases calendaires ; B : insertion uniquement aux bornes de période compatibles, signaler si la cadence demandée ne le permet pas. | Préférer B si « entre les périodes » est une contrainte métier stricte ; A si la cadence calendaire libre prime. Ne pas modifier le choix D-632 sur les multiples de 7. Cas de test : 7 j de repos tous les 10 j en calendaire + insertion. |
| A04 — B03/I06, durée des paliers | A : intégré = temps calendaire continue, inséré = durée active suspendue ; passage arrivé en repos applicable à la reprise ; B : durée de palier toujours calendaire, passage applicable à la reprise. | A respecte davantage la distinction maintien/préservation du temps d'entraînement ; B plus simple si les paliers temporels expriment toujours des jours écoulés. Les compteurs de séances ne progressent pas pendant un repos. Préciser si plusieurs échéances tombent dans un repos : ne pas sauter une prescription silencieusement. |
| A05 — B04, création et suppression | A : désactiver l'ajout si deux phases positives ne peuvent être créées, inviter à étendre/réduire ; B : proposer une extension explicite et conserver la création après accord. Pour la suppression, préserver les phases historiques et définir la réallocation de la durée des phases futures. | A est le choix minimal pour respecter la durée existante. B si l'utilisateur a besoin de prolonger directement depuis l'action +. Ne pas autoriser les phases de durée nulle. L'effet sur la phase active et le retour Sans phase doit être validé avant suppression. |
| A06 — B04, calendrier partiel | A : début en calendaire aligné sur la semaine du calendrier ; B : première période partielle calculée, comme la fraction finale. | A si l'alignement intégral est une contrainte métier ; B si démarrer un mercredi doit rester possible. Ne pas inventer de jours d'attente ou de repos. En glissant, conserver les durées prescrites. La fin anticipée en calendaire à fin de semaine est déjà tranchée. |
| A07 — B06, transaction | A : si brouillon non enregistré, demander Enregistrer/Annuler avant une action immédiate ; B : désactiver l'action immédiate tant qu'un brouillon existe. | A si l'action Terminer doit rester facilement accessible ; B si la simplicité transactionnelle prime. Dans les deux cas, aucune mutation partielle perdue ni annulation trompeuse. |
| A08 — ORC-10, retour arrière | A : permettre retour manuel à un palier antérieur avec nouvelle activation et compteur neuf, historique conservé ; B : pas de retour dans le premier lot, modifier la prescription future. | A utile en rééducation après une douleur/reprise, à condition de conserver les franchissements et de ne pas réactiver une dépendance déjà consommée. B simplifie un premier lot. Aucun conseil médical automatique. |
| A09 — B05/I06, nature Durée et comptage | A : jours ou semaines, N occurrences/créneaux complétés ; B : semaines seulement, comptage des séances complétées. | Réconcilier D-629 avec D-666. Reprendre le sens de la répétition de routine et du parcours déjà établi dans le projet ; ne pas confondre l'étiquette « séances » avec l'objet compté. Si la règle métier existe ailleurs, ne pas soumettre de nouvel arbitrage. |
| A10 — B05/I06, suppression de phases / nature Transition | A : convertir la règle de franchissement en Manuel tout en conservant le palier, comme le détachement D-635 ; B : refuser la suppression tant que des paliers en dépendent. | A si l'utilisateur doit pouvoir revenir à Sans phase, avec information explicite ; B si la cohérence des prescriptions prévaut. La disparition d'une phase historique n'est pas une autorisation d'altérer l'historique. |
| A11 — D-635 O1/O2/O3/O6 | O1 : confirmer le raccourcissement avec nombre de retraits ou annuler ; O2 : dates bornées dans l'éditeur vs dialogue d'ajustement ; O3 : même séance même jour vs même créneau/heure ; O6 : libellés Ajuster les dates/Annuler selon le DSF. | Reprendre les propositions documentées dans la matrice B01–B24. Le seuil O3 doit distinguer une alerte informative d'une collision effective ; même jour est plus sensible, même créneau plus spécifique. Ne pas soumettre à nouveau la segmentation. |
| A12 — I02, agrégats | A : « réalisées » = séances complétées et durée réelle de toutes les exécutions qualifiée séparément ; B : « réalisées » inclut partielles selon une règle explicite de contribution. | A si la mesure d'adhérence doit être comparable à la progression par complétion ; B si l'indicateur existant de réalisation comptabilise déjà le partiel. D'abord vérifier les conventions de suivi existantes et réutiliser la règle validée. |

Les détails de stockage, performance, rendu du composant, limites techniques, stratégies de migration, calcul des dates dans une librairie et noms d'API ne sont pas des arbitrages produit supplémentaires. Les ambiguïtés doivent être résolues dans le plan lorsque les décisions existantes suffisent.

### Points précédemment ouverts : état de clôture

| Point | État et traitement |
|---|---|
| ORC-01/02 | D-633 : pas de borne de routine liée à une phase. D-635 précise les bornes liées au programme. Ne pas rouvrir. |
| ORC-04/05 | D-633 : fin à la durée, action exceptionnelle Terminer. Pas de condition manuelle/conditionnelle dans les paramètres. Cas limites B04. |
| ORC-06 et échéances fermes d'ORC-15 | Ouverts. A01/B06. |
| ORC-09 | Ouvert à R selon rapport ; **clos à M par D-668**, dernier palier maintenu. |
| ORC-10 | Ouvert, A08. |
| ORC-13 | Ouvert à R selon rapport ; **clos à M par D-668**, aucun N transitions. |
| ORC-14, ancrage | D-633 : début du programme. Premier repos et bornes détaillées non déterminés par le seul ancrage, B03. |
| ORC-15, repos et durées | Le choix A/B et la compatibilité sont acquis. Durées des paliers, insertion dans des mailles différentes et échéances fermes à préciser. |
| PR #464 | Bloquante pour les paliers. B05. Ne pas fusionner telle quelle. |
| PAL-09 | **D-635 à M : bornage strict maintenu, segmentation abandonnée.** Les propositions O1/O2/O3/O6 restent ouvertes. |

Les points initialement listés ne sont donc pas les seuls : B03, B04, B06, I02 et I06 couvrent des comportements réellement nécessaires au développement. Les points déjà tranchés ne sont pas ajoutés à la liste.

## 7. Vérification détaillée des documents dépendants

Les lignes de compléments ci-dessous sont relevées à R. Une référence normative commune suffit lorsque la règle n'a pas à être répétée ; une formulation contraire doit toutefois être explicitement remplacée. Ne pas recopier D-633 intégralement dans 16 documents.

| Fichier | Lignes / section | Statut et corrections ciblées |
|---|---|---|
| ch07 Registre des décisions | l.3352 ; § D-628–634 l.3529–3626 | PARTIELLEMENT CONFORME : D-582 correctement supersédée ; compléter D-628/629/630/631/632 (B01/B02/I07) ; réconcilier #464 et D-635/D-668 ultérieurs. |
| ch03 Parcours utilisateur | l.735–741 | NON CONFORME : modale et jour configurable ; préciser parcours par dates et transaction, + trois actions, carte/feuilles. |
| ch04 Modèle fonctionnel | l.670–676 ; l.584 | NON CONFORME : bornes par transition et jour configurable, avertissement ancien ; clarifier la cible, pas de lien de phase propriétaire. |
| ch05 Versions du produit | l.583–589 | PARTIELLEMENT CONFORME : cible/MVP distingués, mais statuts ouverts de v1.2 périmés ; réconcilier l'étagement de #464. |
| ch06 Écrans et navigation | l.3656–3662 | NON CONFORME : modale à dessiner, anciennes références, jour configurable. Nouveau catalogue de nœuds bien listé dans D-633. |
| ch08 Conception fonctionnelle | l.1053–1059 | NON CONFORME : D-631 normatif, ancien jour et questions closes ; compléter cas limites temporels. |
| ch09 Modèle de données | l.1611–1617 | NON CONFORME : jour de référence, dépendance de borne et périodicité anciennes ; I05, paliers après #464. |
| ch10 Processus/règles métier | l.2835–2850 | NON CONFORME : RM-275 et ancien dialogue vs bornage cible, anciens paramètres ; D-635/D-668 sur M règlent le principe ; compléter B03/B04 et agrégats. |
| ch11 API fonctionnelles | l.666–672 | PARTIELLEMENT CONFORME : jour de référence dans le contrat, actions sans sémantique transactionnelle ; éviter de prescrire un endpoint. |
| ch12 Architecture | l.2162–2168 | PARTIELLEMENT CONFORME : composant sur mesure identifié ; dépendances et questions closes à annoter ; calcul de projection et cohérence des rappels. |
| ch13 Contrats d'écran | CE-PROG-02 l.6404–6410 ; l.6493–6499 ; § bouton flottant | NON CONFORME : deux contrats actifs contradictoires. I01/I03/I04 et B01/B06. Marge D-634 présente dans la règle commune. |
| DSF Programmes 23/11 | §1–2 ; l.47–51 | NON CONFORME : anciennes prescriptions et états à concevoir maintenus ; cible D-633/634 présente. |
| DSF Bouton flottant 22/11 | l.81 | CONFORME sur le principe D-634 ; à tester pour l'ensemble des zones d'action superposées, sans modifier la mobilité du bouton. |
| PRODUCT | l.659–663 | NON CONFORME : jour de référence modifiable, D-633 ajouté sans supersession. Conserver résumé produit, lien vers détail. |
| INDEX | l.194–198 | PARTIELLEMENT CONFORME : v1.3 référencée, entrée principale ancienne et statut Figma ambigu ; identifier version exacte et historique. |
| Programme catalogue 20/11 | l.68–72, 125, 130–134 | NON CONFORME : coche, objectif, ancien jour, bornes par transition. Annoter pour la cible. |
| Programme recette 23/11 | §4 l.42–52 ; l.78–82 | PARTIELLEMENT CONFORME : distinction du livré amorcée ; nouvelle recette nominale D-633 sans scénarios limites. D-635/M ajoute B01–B24 ; réutiliser plutôt que réécrire la matrice. |
| Rapport de livraison 10/12 | § Périmètre, Constats, Non traité, compléments, vérification finale | PARTIELLEMENT CONFORME : utile comme traçabilité ; ne pas le transformer en norme ; l'affirmation d'alignement final est contredite par les passages relevés. Ajouter dans le rapport de correction les preuves de fermeture des écarts. |

## 8. Figma — contrôle direct des écrans et composants

Tous les identifiants ci-dessous ont été résolus et leurs textes visibles relevés. Les 5 captures contrôlées sont signalées ; les autres résultats reposent sur la structure et les libellés, non sur un test de prototype interactif.

| Nœud | Résultat | Écart/action |
|---|---|---|
| 12848:47314 — PROG 13 État vide | Nom placeholder, trois blocs, sans repos, Sans phase, invitation, Enregistrer. | CONFORME aux libellés de D-633. Valeurs initiales illustratives, pas preuve de défauts. |
| 14232:25861 — PROG 16 Sans phase | Phrase, sans phase, routines, trois blocs, Enregistrer. | CONFORME sur la structure textuelle. |
| 14068:26247 — PROG 17 Avec phases | 3 phases de 2 semaines, Nom/Durée/Volume, Supprimer, phrase repos 2 jours/10 jours, Enregistrer. | CONFORME aux champs observés ; ne pas ajouter d'objectif ou de fin manuelle. |
| 14171:25857 — PROG 18 Détail routine, **capture** | Carte planification et paliers, deux Modifier ; plein écran. | **NON CONFORME** : fin « à la transition de phase » interdite par D-633 ; corriger le contenu en date. Vérifier marge I04. |
| 14207:25691 — PROG 19 En cours jour, **capture** | Frise, marques colorées, phase sélectionnée, Volume, Terminer, Enregistrer. | CONFORME sur le principe ; qualification du scroll I04, des statuts I02 et confirmation I08. |
| 14227:25776 — PROG 20 En cours semaine, **capture** | 13 semaines, compteurs, phase, Volume et Terminer. | CONFORME sur la structure ; sens des agrégats et couleurs I02 ; scroll I04. |
| 14259:25942 — PROG 21 Calendrier, **capture** | Octobre, jours voisins, bandes, repos hachurés, jour sélectionné et carte des séances/durées, Enregistrer. | CONFORME sur la structure ; scroll et cas de densité, repos et statuts à qualifier. |
| 14177:25942 — Planification routine avec paliers | Début 29 sept., fin 12 oct., Paliers et synthèse. | CONFORME aux dates et à l'accès paliers. Confirme l'écart de libellé de PROG 18. |
| 12848:47353 — PROG 13b Consentement | Feuille avec explication, Annuler / Autoriser. | CONFORME aux libellés observés ; vérifier le parcours et règles de consentement existantes, pas de nouveau choix. |
| 13973:25338 — PROG 14 Matrice, **capture** | Feuille croix/coche, nature Séances, tableau Réf./P1–P4, Passage après, actif et franchi ; aucune ligne « Me demander de confirmer ». | CONFORME pour l'état Séances ; D-668 exige le cas Transition sans saisie de valeur, pas démontré par cet écran. Réutiliser les contrôles communs. |
| 13993:25406 — PROG 14b Paramètres suivis | Sélection des paramètres, Planification et exercices. | CONFORME à la structure ; référentiel exact et paramètres autorisés à contrôler après #464. |
| 14267:26042 / 14328:1329 / 14267:26046 | Trois composants nommés Vue du plan, dimensions 130×38. | Existence et identités confirmées ; fonctionnement, ordre des options et navigation non démontrés par les seuls composants. |

Aucun nœud modifié. Pas de besoin de redesign. Les cas non représentés ne justifient pas automatiquement une nouvelle maquette : compléter le contrat si le composant commun suffit ; ne créer que les états/interactions réellement nécessaires. Les textes et les exemples chiffrés ne constituent pas une preuve du calcul métier.

## 9. Scénarios de recette à compléter avant le développement concerné

Ces scénarios vérifient les écarts ci-dessus ; ils ne sont pas des décisions nouvelles. La matrice B01–B24 de D-635 est la référence pour le bornage, sans segmentation.

| ID | Cas à vérifier | Attendu ou décision nécessaire |
|---|---|---|
| C01 | Programme sans phase, sans repos ; création, annulation, enregistrement | Parcours existant préservé ; phrase affichée, aucun + modifiant le brouillon après annulation. |
| C02 | Premier ajout de phase dans 1 période puis 2 périodes | Impossible de créer deux phases positives dans le premier cas sans résolution ; second cas deux phases valides. A05. |
| C03 | Ajout après une phase finale d'une seule période ; suppression d'une phase future à 3 puis à 2 | Aucun zéro/négatif, redistribution explicite ; à deux, Sans phase selon D-633 ; contrôle paliers. |
| C04 | Durée 15 jours, maille 7 ; début au milieu de semaine calendaire | Extension finale calculée, première période selon A06, aucune perte/ajout arbitraire de jours. |
| C05 | Repos 3 jours : glissant A/B, calendaire A/B ; modifier le mode | B calendaire incompatible, pas de modale de choix A/B ; mode non modifiable dès occurrence passée/commencée. |
| C06 | Repos 2 jours tous les 10 jours, début de programme 15/09 | Premier repos et périodicité vérifiables sur dates ; jours/semaines sans arrondi silencieux. |
| C07 | Insérer repos 7 jours tous les 10 jours, calendaire ; puis repos court en fin de programme | A03, préserver la compatibilité de la maille et borner le calcul. |
| C08 | Repos qui chevauche une transition, intégré puis inséré | Bande de phase selon D-633 ; déclenchement de palier selon D-668 et traitement de l'échéance en repos. |
| C09 | Ajouter/modifier un repos en cours, avec une occurrence commencée | Ancrage début programme ; passé protégé, recalcul des seuls futurs et rappels. |
| C10 | Terminer une phase glissante/calendaire, en milieu de semaine et avant un repos | Confirmation de l'action, date effective explicite ; en calendaire fin de semaine ; préserver les prescriptions commencées. |
| C11 | Modifier une phase, fin de programme ferme vs indicative | Conflit signalé, aucune prolongation silencieuse ; A01. |
| C12 | Brouillon de programme, Terminer puis croix / feuille de routine ou palier | Sémantique de transaction A07 ; aucun enregistrement implicite non documenté. |
| C13 | Rattachement de routine qui déborde, programme raccourci, extension, routine indépendante | D-635 B01–B24 et O1/O2/O3/O6 ; pas de segmentation ni de fusion automatique. |
| C14 | Palier à transition, reprise de même phase après repos, dernier palier, palier aux valeurs identiques | D-668 : une vraie transition = un palier, jamais un passage de plus à la seule sortie du repos, dernier maintenu. |
| C15 | Palier temporel échéant pendant repos, durée de 5 semaines et une semaine de repos | A04 ; préciser date de franchissement et d'application, comptage. |
| C16 | Palier par N complétées, parcours mixte complété/partiel, occurrence supprimée | A09, réutiliser conventions de complétion, ne compter aucune occurrence non éligible. |
| C17 | Modifier séance de référence, valeurs explicites, palier passé/actif/futur | D-653 à réconcilier : conserver les valeurs explicites et l'historique, signaler incompatibilités, pas de perte de prescription. |
| C18 | Routine par palier : changement fréquence, rotation, exception manuelle future | D-652/666 à réconcilier : projection selon connaissance de date, recalcul prospectif, exception incompatible signalée, rotation continue. |
| C19 | Détachement, retour Sans phase, retour à un palier passé | D-635 : détachement conserve paliers et convertit Transition en Manuel ; A08/A10 pour les autres cas. |
| C20 | Semaine dense, plusieurs séances par créneau, états mélangés, changement de vue | I02/I03 : cohérence des comptes, durées et navigation ; pas de pincement, mémoire par programme. |
| C21 | Défilement jusqu'au premier/dernier élément avec + et Enregistrer | D-634 : éléments entièrement visibles et actionnables en dehors des zones d'action à l'extrémité du scroll. |
| C22 | Programme déjà commencé, sans occurrence passée ni commencée ; modification des dates/maille | Vérifier le sens de « passé ou commencé » ; protection de l'historique et aucune modification silencieuse de la règle de progression. Le déclencheur d'interdiction fixé par D-633 ne doit pas être remplacé par une autre condition sans décision. |

## 10. Instructions de correction à Claude

1. Vérifier le HEAD de la branche destinée aux corrections. Utiliser les décisions les plus récentes D-633/D-634/D-635/D-668, sans réintroduire une décision obsolète de R, du Word ou de #464. L'état de travail M est fourni comme point de comparaison, pas comme autorisation de réécrire main.
2. Corriger d'abord les constats déterministes B01/B02, I01/I07/M01 dans les textes concernés. Préserver les formulations d'origine sous annotations datées, distinguer le livré et la cible. Vérifier en particulier ch13 CE-PROG-02 et les textes de D-629/631/632 ; aucun ancien contrôle ne doit être présenté comme requis pour la cible.
3. Réconcilier #464 décision par décision (B05/I06), en préservant les règles éligibles et sans fusion aveugle. Traiter les arbitrages nécessaires avant la réalisation du lot paliers. D-635 et D-668 sont des acquis, pas des questions.
4. Compléter les règles temporelles et transactions B03/B04/B06 et les contrats de restitution I02/I03/I04. Regrouper les seuls arbitrages restants (§6) ; résoudre par les règles déjà validées tout point qui n'exige pas de décision de Hermann.
5. Récupérer le fichier Word v1.3 exact, relire ses pages 24–25 et rechercher transversalement les contradictions avec les autres chapitres et illustrations. Produire une nouvelle version, sans écraser v1.3, uniquement après avoir identifié la baseline exacte ; tenir compte de D-635/D-668 plus récents. Ne pas reconstruire le Word depuis le rapport.
6. Figma : faire corriger le texte obsolète de PROG 18 lors de l'intervention autorisée ; vérifier les autres états manquants si nécessaire. Ne pas redessiner le plan ni créer une maquette pour un simple changement de valeur/unité. Conserver D-634 comme exigence de recette observable.
7. Actualiser le plan et ses préalables, sans commencer le code des tranches bloquées. Vérifier la réconciliation documentaire, les liens, l'Unicode et le périmètre du delta. Produire un tableau par constat : corrigé / non applicable car résolu à un commit ultérieur / restant à arbitrer / non vérifiable, avec preuve exacte. La clôture d'un écart exige une relecture effective, pas seulement une mention dans un rapport.

## 11. Limites et statut de la mission

- Word v1.3 exact non accessible : la concordance des pages 24–25, des tableaux ORC et des illustrations n'est pas certifiée. La version antérieure accessible n'a pas été substituée à la version requise.
- Contrôle Figma effectué sur l'état actuel, pas sur un historique immuable ; lecture des 14 nœuds, 5 captures ; pas d'essai interactif ni de test des marges à l'extrémité du scroll.
- La comparaison demandée est contrôlée, mais le nom de branche d'origine a disparu. Le rapport est publié seul sur une branche indépendante issue de M afin de ne pas modifier la branche de plan ou main. Les nouvelles décisions D-635/D-668 sont prises en compte dans les constats de reprise, sans qualifier tout le delta R..M ni le plan entier.
- Aucune vérification exhaustive du code, des migrations, des appareils, du reste des décisions hors périmètre ou de tous les liens historiques du dépôt n'est revendiquée. Aucun test applicatif applicable à cette revue documentaire.
- Aucun changement de code, Figma ou spécification normative ; aucun merge, aucune PR ouverte. Seul le rapport de revue est ajouté à sa branche de publication. Les recommandations ne constituent pas une approbation de plan ni une nouvelle décision produit.

**Verdict final : NON CONFORME pour une mise en œuvre complète sans interprétation.** Les principes de conception sont solides et plusieurs choix sont déjà tranchés, mais la propagation des remplacements est incomplète, le calendrier des repos et des transitions doit être précisé et la matière normative des paliers doit être réconciliée. La réception du Word exact est nécessaire pour achever la vérification croisée demandée.
